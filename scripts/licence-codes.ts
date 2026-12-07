// Fabrique des codes de déblocage à remettre aux acheteurs.
//   npm run licence:codes -- <cle-privee.json> <premier-numero> <nombre> [adresse-de-l-appli]
// Écrit un CSV (numéro, code, lien) sur la sortie standard.
import { readFileSync } from 'node:fs';
import { signCode } from '../src/licence/code';

const [keyFile, firstArg, countArg, url = 'https://yankamkevin.github.io/kevlire/'] = process.argv.slice(2);
const first = Number(firstArg);
const count = Number(countArg);
if (!keyFile || !Number.isInteger(first) || !Number.isInteger(count) || first < 1 || count < 1 || count > 10_000) {
  console.error('Usage : npm run licence:codes -- <cle-privee.json> <premier-numero> <nombre> [adresse]');
  process.exit(1);
}
const jwk = JSON.parse(readFileSync(keyFile, 'utf8')) as JsonWebKey;
const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
process.stdout.write('numero,code,lien\n');
for (let serial = first; serial < first + count; serial++) {
  const code = await signCode(serial, key);
  process.stdout.write(`${serial},${code},${url}#code=${code}\n`);
}
