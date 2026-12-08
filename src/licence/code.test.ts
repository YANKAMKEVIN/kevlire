import { beforeAll, describe, expect, it } from 'vitest';
import { decodeBase32, encodeBase32 } from './base32';
import { CODE_PREFIX, SERIE_TESTEUR_MIN, codeFromHash, estCodeTesteur, normalizeCode, signCode, verifyCode, type PublicKeyJwk } from './code';
import { PRODUCTION_KEY, PUBLIC_KEY, parsePublicKey } from './publicKey';

let privateKey: CryptoKey;
let publicJwk: PublicKeyJwk;

beforeAll(async () => {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  privateKey = pair.privateKey;
  publicJwk = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as PublicKeyJwk;
});

describe('base32', () => {
  it('fait l’aller-retour pour toutes les longueurs', () => {
    for (let n = 0; n < 80; n++) {
      const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + n) & 255);
      expect([...decodeBase32(encodeBase32(bytes))!]).toEqual([...bytes]);
    }
  });
  it('n’emploie aucune lettre ambiguë', () => {
    const all = encodeBase32(Uint8Array.from({ length: 256 }, (_, i) => i));
    expect(all).not.toMatch(/[ILOU]/);
  });
  it('tolère minuscules, tirets, espaces, O pour 0 et I ou L pour 1', () => {
    const bytes = Uint8Array.from([0, 1, 2, 3, 4, 250, 251, 252, 253, 254]);
    const text = encodeBase32(bytes);
    const sloppy = text.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'l').replace(/(.{4})/g, '$1 -');
    expect([...decodeBase32(sloppy)!]).toEqual([...bytes]);
  });
  it('refuse un remplissage non nul : une seule écriture par suite d’octets', () => {
    // 1 octet = 8 bits = 2 caractères, dont 2 bits de remplissage dans le second.
    expect([...decodeBase32('ZW')!]).toEqual([255]);
    for (const tail of ['X', 'Y', 'Z']) expect(decodeBase32(`Z${tail}`)).toBeNull();
    // Un caractère entier en trop n'est pas non plus accepté.
    expect(decodeBase32('ZW0')).toBeNull();
  });
  it('refuse un caractère étranger', () => {
    expect(decodeBase32('ABC!')).toBeNull();
    expect(decodeBase32('ABCU')).toBeNull();
  });
});

describe('codes de déblocage', () => {
  it('accepte un code signé et rend son numéro de série', async () => {
    const code = await signCode(4242, privateKey);
    expect(code.startsWith(`${CODE_PREFIX}-`)).toBe(true);
    expect(await verifyCode(code, publicJwk)).toEqual({ ok: true, serial: 4242, code });
  });
  it('accepte le code recopié sans tirets, en minuscules, avec des espaces', async () => {
    const code = await signCode(7, privateKey);
    const sloppy = `  ${code.toLowerCase().replace(/-/g, ' ')}\n`;
    expect(await verifyCode(sloppy, publicJwk)).toEqual({ ok: true, serial: 7, code });
  });
  it('donne des codes différents à des numéros différents', async () => {
    expect(await signCode(1, privateKey)).not.toBe(await signCode(2, privateKey));
  });
  it('refuse un code dont un caractère a changé', async () => {
    const code = await signCode(99, privateKey);
    const body = normalizeCode(code);
    for (const at of [0, 3, 8, 40, body.length - 2]) {
      const swapped = body.slice(0, at) + (body[at] === 'A' ? 'B' : 'A') + body.slice(at + 1);
      const check = await verifyCode(swapped, publicJwk);
      expect(check.ok).toBe(false);
    }
  });
  it('refuse toute autre écriture du dernier caractère (bits de remplissage)', async () => {
    const code = await signCode(5, privateKey);
    const body = normalizeCode(code);
    const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    let accepted = 0;
    for (const ch of alphabet) if ((await verifyCode(body.slice(0, -1) + ch, publicJwk)).ok) accepted++;
    expect(accepted).toBe(1);
  });
  it('refuse un code signé par une autre clé', async () => {
    const other = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const code = await signCode(1, other.privateKey);
    expect(await verifyCode(code, publicJwk)).toEqual({ ok: false, reason: 'signature' });
    expect(await verifyCode(code, PUBLIC_KEY)).toEqual({ ok: false, reason: 'signature' });
  });
  it('refuse ce qui n’a pas la forme d’un code', async () => {
    for (const bad of ['', 'PLUME', 'bonjour', 'PLUME-12345', `${await signCode(1, privateKey)}AAAA`, 'PLUME-!!!!!']) {
      expect(await verifyCode(bad, publicJwk)).toEqual({ ok: false, reason: 'format' });
    }
  });
  it('signale un navigateur sans cryptographie plutôt que de planter', async () => {
    const code = await signCode(1, privateKey);
    expect(await verifyCode(code, publicJwk, null)).toEqual({ ok: false, reason: 'indisponible' });
    const broken = { importKey: () => Promise.reject(new Error('non')) } as unknown as SubtleCrypto;
    expect(await verifyCode(code, publicJwk, broken)).toEqual({ ok: false, reason: 'indisponible' });
  });
  it('refuse un numéro de série hors bornes', async () => {
    await expect(signCode(-1, privateKey)).rejects.toThrow(RangeError);
    await expect(signCode(2 ** 32, privateKey)).rejects.toThrow(RangeError);
    await expect(signCode(1.5, privateKey)).rejects.toThrow(RangeError);
    expect(await verifyCode(await signCode(0xffffffff, privateKey), publicJwk)).toMatchObject({ ok: true, serial: 0xffffffff });
  });
  it('la clé publique embarquée est une clé P-256 valide', async () => {
    const key = await crypto.subtle.importKey('jwk', { ...PUBLIC_KEY }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    expect(key.type).toBe('public');
  });
});

describe('clé publique', () => {
  it('sans réglage de test, c’est la clé de production', () => {
    expect(PUBLIC_KEY).toEqual(PRODUCTION_KEY);
  });
  it('n’accepte une clé de remplacement que bien formée', () => {
    expect(parsePublicKey(undefined)).toBeNull();
    expect(parsePublicKey('pas du json')).toBeNull();
    expect(parsePublicKey('{"kty":"RSA"}')).toBeNull();
    expect(parsePublicKey('{"kty":"EC","crv":"P-256","x":"a","y":"b","d":"secret"}')).toEqual({ kty: 'EC', crv: 'P-256', x: 'a', y: 'b' });
  });
  it('la clé d’essai des parcours n’est pas la clé de production', async () => {
    const { readFileSync } = await import('node:fs');
    const essai = JSON.parse(readFileSync('e2e/fixtures/cle-essai.json', 'utf8')) as { publique: PublicKeyJwk };
    expect(essai.publique.x).not.toBe(PRODUCTION_KEY.x);
  });
});

describe('code dans le lien', () => {
  it('lit le code après le #', () => {
    expect(codeFromHash('#code=PLUME-ABCDE-12345')).toBe('PLUME-ABCDE-12345');
    expect(codeFromHash('#x=1&code=PLUME%2DABC')).toBe('PLUME-ABC');
  });
  it('ignore une adresse sans code ou mal encodée', () => {
    expect(codeFromHash('')).toBeNull();
    expect(codeFromHash('#autre=1')).toBeNull();
    expect(codeFromHash('#code=%E0%A4%A')).toBeNull();
  });
});

describe('codes testeurs (équipe de validation de Google Play)', () => {
  it('réservés aux numéros à partir de 4 000 000 000, hors de la plage vendue', () => {
    expect(estCodeTesteur(SERIE_TESTEUR_MIN)).toBe(true);
    expect(estCodeTesteur(0xffffffff)).toBe(true);
    expect(estCodeTesteur(1)).toBe(false);
    expect(estCodeTesteur(SERIE_TESTEUR_MIN - 1)).toBe(false);
    expect(estCodeTesteur(1.5)).toBe(false);
  });
  it('un code testeur signé se vérifie et garde son numéro', async () => {
    const check = await verifyCode(await signCode(SERIE_TESTEUR_MIN + 1, privateKey), publicJwk);
    expect(check.ok && estCodeTesteur(check.serial)).toBe(true);
  });
});
