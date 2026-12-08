// Icônes et écran de démarrage Android de Plume, fabriqués à partir des dessins vectoriels de l'appli
// (public/icon.svg, public/icon-maskable.svg, src/assets/plume/plume-idle.svg).
// Lancer : npm run mobile:icones   (les images produites sont versionnées dans android/ et mobile/)
//
// - icône adaptative (Android 8+) : fond corail plein, premier plan = la carte crème avec Plume
// - icône classique et ronde (anciens lanceurs)
// - icône de l'écran de démarrage (Android 12+) : Plume seule, sur le fond crème de l'appli
// - mobile/icone-512.png (fiche Google Play, README)
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const RES = join(ROOT, 'android/app/src/main/res');
const lire = (p) => readFileSync(join(ROOT, p), 'utf8');
export const CORAIL = '#FF6B57';
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
// WebP (Android 7+, transparence comprise) : bien plus léger que le PNG.
const WEBP = { quality: 92, alphaQuality: 100, effort: 6 };

const ICONE = lire('public/icon.svg');
// Premier plan adaptatif : l'icône « maskable » sans son fond (la carte tient dans la zone sûre).
const PREMIER_PLAN = lire('public/icon-maskable.svg').replace(/<rect width="512" height="512" fill="[^"]+"\/>/, '');
if (PREMIER_PLAN === lire('public/icon-maskable.svg')) throw new Error('fond de icon-maskable.svg introuvable');
const PLUME = lire('src/assets/plume/plume-idle.svg');

/** SVG rendu en PNG carré de `s` px. @param {string} svg @param {number} s */
const rendre = (svg, s) => sharp(Buffer.from(svg), { density: Math.max(72, Math.ceil((72 * s) / 200)) }).resize(s, s).png().toBuffer();
/** Masque arrondi (carré à coins ronds ou cercle). @param {number} s @param {boolean} rond */
const masque = (s, rond) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}">${rond
  ? `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}"/>` : `<rect width="${s}" height="${s}" rx="${s * 0.18}"/>`}</svg>`);
/** Fichier WebP de sortie ; supprime l'ancien PNG du même nom (gabarit Capacitor). @param {string} dir @param {string} nom */
function sortie(dir, nom) { const png = join(dir, `${nom}.png`); if (existsSync(png)) rmSync(png); return join(dir, `${nom}.webp`); }

/** Icône classique : dessin complet découpé en carré arrondi ou en rond. @param {number} s @param {boolean} rond */
async function classique(s, rond) {
  const grand = await rendre(ICONE, s * 4);
  const coupe = await sharp(grand).composite([{ input: masque(s * 4, rond), blend: 'dest-in' }]).png().toBuffer();
  return sharp(coupe).resize(s, s).png().toBuffer();
}

/** Plume centrée sur un carré transparent, occupant `part` du côté. @param {number} s @param {number} part */
async function plumeSeule(s, part) {
  const n = Math.round(s * part), off = Math.round((s - n) / 2);
  return sharp({ create: { width: s, height: s, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: await rendre(PLUME, n), left: off, top: off }]).png().toBuffer();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [d, k] of Object.entries(DENSITIES)) {
    const dir = join(RES, `mipmap-${d}`); mkdirSync(dir, { recursive: true });
    const fs = Math.round(108 * k); // 108 dp, zone sûre = cercle de 66 dp au centre
    await sharp(await rendre(PREMIER_PLAN, fs * 2)).resize(fs, fs).webp(WEBP).toFile(sortie(dir, 'ic_launcher_foreground'));
    const ls = Math.round(48 * k);
    await sharp(await classique(ls, false)).webp(WEBP).toFile(sortie(dir, 'ic_launcher'));
    await sharp(await classique(ls, true)).webp(WEBP).toFile(sortie(dir, 'ic_launcher_round'));
    // Écran de démarrage Android 12+ : icône de 288 dp, visible dans le cercle central de 192 dp
    const sd = join(RES, `drawable-${d}`); mkdirSync(sd, { recursive: true });
    const ss = Math.round(288 * k);
    await sharp(await plumeSeule(ss * 2, 0.6)).resize(ss, ss).webp(WEBP).toFile(sortie(sd, 'splash_icon'));
  }
  // Fond de l'icône adaptative : couleur pleine (res/values/ic_launcher_background.xml).
  for (const d of Object.keys(DENSITIES)) { const f = join(RES, `mipmap-${d}`, 'ic_launcher_background.png'); if (existsSync(f)) rmSync(f); }
  // Anciens écrans de démarrage de Capacitor : remplacés par l'icône ci-dessus.
  for (const d of ['drawable', ...Object.keys(DENSITIES).flatMap((x) => [`drawable-port-${x}`, `drawable-land-${x}`])]) {
    const f = join(RES, d, 'splash.png'); if (existsSync(f)) rmSync(f);
    if (d !== 'drawable' && existsSync(join(RES, d)) && !readdirSync(join(RES, d)).length) rmdirSync(join(RES, d));
  }
  writeFileSync(join(ROOT, 'mobile/icone-512.png'), await sharp(await classique(512, false)).png({ compressionLevel: 9 }).toBuffer());
  console.log('Icônes Android de Plume générées.');
}
