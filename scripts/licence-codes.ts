// Fabrique des codes de déblocage à remettre aux acheteurs.
//   npm run licence:codes -- <cle-privee.json> <premier-numero> <nombre> [adresse-de-l-appli]
// Écrit un CSV (numéro, code, lien) sur la sortie standard.
//
//   npm run licence:testeur -- <cle-privee.json>
// Écrit UN code testeur (numéro réservé, jamais vendu), le seul genre de code accepté par la
// version Google Play : à coller dans la Play Console › Contenu de l'appli › Accès à l'appli.
import { readFileSync } from 'node:fs';
import { SERIE_TESTEUR_MIN, signCode } from '../src/licence/code';

const args = process.argv.slice(2).filter((a) => a !== '--');
if (args[0] === '--testeur') {
  const jwk = JSON.parse(readFileSync(args[1] ?? '', 'utf8')) as JsonWebKey;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  process.stdout.write(`${await signCode(SERIE_TESTEUR_MIN + 1, key)}\n`);
  process.exit(0);
}
const [keyFile, firstArg, countArg, url = 'https://yankamkevin.github.io/kevlire/'] = args;
const first = Number(firstArg);
const count = Number(countArg);
if (!keyFile || !Number.isInteger(first) || !Number.isInteger(count) || first < 1 || count < 1 || count > 10_000 || first + count > SERIE_TESTEUR_MIN) {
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
