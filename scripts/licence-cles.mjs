// Génère la paire de clés qui signe les codes de déblocage.
//   node scripts/licence-cles.mjs <dossier-prive>
// Écrit la clé PRIVÉE dans <dossier-prive>/plume-cle-privee.json (à ne jamais
// publier) et la clé publique dans src/licence/publicKey.ts.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) {
  console.error('Usage : node scripts/licence-cles.mjs <dossier-prive>');
  process.exit(1);
}
const file = join(dir, 'plume-cle-privee.json');
if (existsSync(file)) {
  console.error(`${file} existe déjà : une nouvelle clé rendrait invalides tous les codes déjà vendus.`);
  process.exit(1);
}
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const priv = await crypto.subtle.exportKey('jwk', pair.privateKey);
const pub = await crypto.subtle.exportKey('jwk', pair.publicKey);
mkdirSync(dir, { recursive: true });
writeFileSync(file, JSON.stringify(priv, null, 2), { mode: 0o600 });
writeFileSync(
  'src/licence/publicKey.ts',
  `/** Clé publique des codes de déblocage (générée par scripts/licence-cles.mjs). */
import type { PublicKeyJwk } from './code';

export const PUBLIC_KEY: PublicKeyJwk = { kty: 'EC', crv: 'P-256', x: '${pub.x}', y: '${pub.y}' };
`,
);
console.log(`Clé privée : ${file}\nClé publique : src/licence/publicKey.ts`);
