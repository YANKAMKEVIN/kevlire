// Liste les fichiers de public/voix dans public/voix/manifest.json (lancé avant chaque build).
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';

const DIR = 'public/voix';
const EXT = /^([a-z0-9-]{1,80})\.(m4a|mp3|ogg|wav|webm)$/;
mkdirSync(DIR, { recursive: true });
const clips = {};
for (const f of readdirSync(DIR).sort()) {
  const m = EXT.exec(f);
  if (m && !clips[m[1]]) clips[m[1]] = f;
}
writeFileSync(`${DIR}/manifest.json`, `${JSON.stringify({ version: 1, clips }, null, 2)}\n`);
console.log(`voix : ${Object.keys(clips).length} enregistrement(s)`);
