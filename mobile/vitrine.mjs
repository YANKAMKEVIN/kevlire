// Outils communs aux images de la fiche Google Play : polices de l'appli embarquées en data:
// (rendu identique sur toute machine) et rendu d'une page HTML en image par Chromium.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

export const ROOT = new URL('..', import.meta.url).pathname;
export const PALETTE = { encre: '#2B2A4C', creme: '#FFF6E9', corail: '#FF6B57', corailClair: '#FF9E8A', tournesol: '#FFC145', menthe: '#3DBE9A', ciel: '#4BA3F5', prune: '#8E6CEF', lavande: '#C9B8FF' };

const police = (pkg, fichier, famille, graisse) => {
  const b64 = readFileSync(join(ROOT, 'node_modules/@fontsource', pkg, 'files', fichier)).toString('base64');
  return `@font-face{font-family:'${famille}';font-weight:${graisse};src:url(data:font/woff2;base64,${b64}) format('woff2')}`;
};
/** Baloo 2 (titres) et Andika (texte de lecture), comme dans l'appli. */
export const POLICES = [
  police('baloo-2', 'baloo-2-latin-800-normal.woff2', 'Baloo 2', 800),
  police('baloo-2', 'baloo-2-latin-600-normal.woff2', 'Baloo 2', 600),
  police('andika', 'andika-latin-700-normal.woff2', 'Andika', 700),
].join('\n');

/** Dessin SVG de l'appli en data: URI. @param {string} chemin relatif à la racine */
export const svg = (chemin) => `data:image/svg+xml;base64,${readFileSync(join(ROOT, chemin)).toString('base64')}`;

/** Ouvre Chromium (PW_CHROMIUM : binaire imposé). */
export const navigateur = () => chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});

/**
 * Rend une page HTML en PNG de `w` × `h` CSS px (× `echelle`).
 * @param {import('playwright').Browser} nav @param {string} html @param {number} w @param {number} h @param {number} [echelle]
 */
export async function rendre(nav, html, w, h, echelle = 1) {
  const p = await nav.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: echelle });
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>${POLICES}*{margin:0;box-sizing:border-box}html,body{width:${w}px;height:${h}px;overflow:hidden}</style>${html}`);
  await p.evaluate(() => document.fonts.ready);
  const png = await p.screenshot({ type: 'png' });
  await p.close();
  return png;
}
