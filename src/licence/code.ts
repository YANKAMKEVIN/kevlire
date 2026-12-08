/**
 * Codes de déblocage de la version complète.
 *
 * Un code contient un numéro de série signé (ECDSA P-256). L'appli ne connaît
 * que la clé publique : elle vérifie un code hors ligne, sans serveur, et
 * personne ne peut en fabriquer sans la clé privée gardée par le vendeur.
 */
import { decodeBase32, encodeBase32 } from './base32';

export const CODE_PREFIX = 'PLUME';

/**
 * Codes testeurs : numéros de série réservés (à partir de 4 000 000 000), jamais vendus.
 * Ce sont les seuls que la version Google Play accepte, pour l'équipe de validation de Google,
 * qui ne peut pas payer : un code vendu sur le web ne débloque pas l'appli du Play Store.
 */
export const SERIE_TESTEUR_MIN = 4_000_000_000;

export function estCodeTesteur(serial: number): boolean {
  return Number.isInteger(serial) && serial >= SERIE_TESTEUR_MIN && serial <= 0xffffffff;
}
const FORMAT = 1;
const PAYLOAD_BYTES = 5;
const SIGNATURE_BYTES = 64;
const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGNING = { name: 'ECDSA', hash: 'SHA-256' } as const;

export interface PublicKeyJwk {
  readonly kty: 'EC';
  readonly crv: 'P-256';
  readonly x: string;
  readonly y: string;
}

export type CodeCheck =
  | { readonly ok: true; readonly serial: number; readonly code: string }
  | { readonly ok: false; readonly reason: 'format' | 'signature' | 'indisponible' };

function payload(serial: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(PAYLOAD_BYTES);
  bytes[0] = FORMAT;
  new DataView(bytes.buffer).setUint32(1, serial);
  return bytes;
}

/** Met un code en forme lisible : PLUME-XXXXX-XXXXX-… */
export function formatCode(body: string): string {
  return `${CODE_PREFIX}-${body.match(/.{1,5}/g)?.join('-') ?? ''}`;
}

/** Retire le préfixe, les espaces et les tirets d'un code saisi ou collé. */
export function normalizeCode(input: string): string {
  const compact = input.trim().toUpperCase().replace(/[\s-]/g, '');
  return compact.startsWith(CODE_PREFIX) ? compact.slice(CODE_PREFIX.length) : compact;
}

/** Fabrique un code (côté vendeur uniquement : demande la clé privée). */
export async function signCode(serial: number, privateKey: CryptoKey, subtle: SubtleCrypto = crypto.subtle): Promise<string> {
  if (!Number.isInteger(serial) || serial < 0 || serial > 0xffffffff) throw new RangeError('Numéro de série invalide');
  const data = payload(serial);
  const signature = new Uint8Array(await subtle.sign(SIGNING, privateKey, data));
  const bytes = new Uint8Array(PAYLOAD_BYTES + SIGNATURE_BYTES);
  bytes.set(data, 0);
  bytes.set(signature, PAYLOAD_BYTES);
  return formatCode(encodeBase32(bytes));
}

export async function verifyCode(input: string, jwk: PublicKeyJwk, subtle: SubtleCrypto | null = globalThis.crypto?.subtle ?? null): Promise<CodeCheck> {
  const body = normalizeCode(input);
  const bytes = decodeBase32(body);
  if (!bytes || bytes.length !== PAYLOAD_BYTES + SIGNATURE_BYTES || bytes[0] !== FORMAT) return { ok: false, reason: 'format' };
  if (!subtle) return { ok: false, reason: 'indisponible' };
  const data = new Uint8Array(bytes.subarray(0, PAYLOAD_BYTES));
  const signature = new Uint8Array(bytes.subarray(PAYLOAD_BYTES));
  try {
    const key = await subtle.importKey('jwk', { ...jwk }, ALGORITHM, false, ['verify']);
    if (!(await subtle.verify(SIGNING, key, signature, data))) return { ok: false, reason: 'signature' };
  } catch {
    return { ok: false, reason: 'indisponible' };
  }
  return { ok: true, serial: new DataView(data.buffer).getUint32(1), code: formatCode(encodeBase32(bytes)) };
}

/** Cherche un code dans l'adresse (lien reçu après l'achat : …/#code=PLUME-…). */
export function codeFromHash(hash: string): string | null {
  const m = /[#&]code=([^&]+)/.exec(hash);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]!);
  } catch {
    return null;
  }
}
