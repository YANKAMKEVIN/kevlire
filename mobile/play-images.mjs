// Images de la fiche Google Play de Plume :
//   icon.png (512 × 512, PNG 32 bits, depuis mobile/icone-512.png, voir mobile/icones.mjs)
//   featureGraphic.jpg (1024 × 500, sans transparence) : Plume et le titre sur papier corail.
// Lancer : npm run play:images   (les images produites sont versionnées dans fastlane/metadata)
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { navigateur, PALETTE as C, rendre, ROOT, svg } from './vitrine.mjs';

const OUT = join(ROOT, 'fastlane/metadata/android/fr-FR/images');
mkdirSync(OUT, { recursive: true });

await sharp(join(ROOT, 'mobile/icone-512.png')).ensureAlpha().png({ palette: false, compressionLevel: 9 }).toFile(join(OUT, 'icon.png'));

// Étiquettes de syllabes en papier découpé, comme dans les exercices.
const etiquette = (txt, fond, x, y, r) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;transform:rotate(${r}deg);background:${fond};color:${C.encre};font:700 46px Andika;padding:4px 22px 10px;border-radius:18px;box-shadow:4px 6px 0 rgba(43,42,76,.12)">${txt}</div>`;
const html = `
<div style="position:relative;width:1024px;height:500px;background:${C.corail};overflow:hidden">
  <div style="position:absolute;left:-60px;top:330px;width:260px;height:260px;border-radius:50%;background:${C.corailClair};opacity:.6"></div>
  <div style="position:absolute;left:900px;top:-70px;width:200px;height:200px;border-radius:50%;background:${C.corailClair};opacity:.6"></div>
  <div style="position:absolute;left:70px;top:50px;width:400px;height:400px;border-radius:72px;background:${C.creme};transform:rotate(-5deg);box-shadow:10px 14px 0 rgba(43,42,76,.16)"></div>
  <img src="${svg('src/assets/plume/plume-lit.svg')}" style="position:absolute;left:80px;top:50px;width:380px;height:380px">
  <div style="position:absolute;left:520px;top:92px;color:${C.creme};font:800 118px/1 'Baloo 2';text-shadow:5px 7px 0 rgba(43,42,76,.16)">Plume</div>
  <div style="position:absolute;left:526px;top:222px;color:${C.creme};font:600 40px/1.15 'Baloo 2'">J’apprends à lire,<br>une syllabe à la fois</div>
  ${etiquette('ma', C.tournesol, 530, 350, -6)}${etiquette('pa', C.creme, 660, 362, 4)}${etiquette('lu', C.lavande, 790, 346, -3)}
</div>`;
const nav = await navigateur();
const png = await rendre(nav, html, 1024, 500);
await nav.close();
await sharp(png).removeAlpha().jpeg({ quality: 92, mozjpeg: true }).toFile(join(OUT, 'featureGraphic.jpg'));
console.log(`Images de la fiche écrites dans ${OUT}`);
