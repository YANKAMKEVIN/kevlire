// Captures téléphone de la fiche Google Play (1080 × 1920, 9:16), prises dans la vraie appli
// puis posées sur papier de couleur avec une légende, comme une vitrine de Store.
// Usage : npm run build && npm run play:captures
// Écrit fastlane/metadata/android/fr-FR/images/phoneScreenshots/1.png … 6.png.
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { navigateur, PALETTE as C, rendre, ROOT } from './vitrine.mjs';

const PORT = Number(process.env.PORT || 4181);
const URL = `http://localhost:${PORT}/?e2e=1`;
const SORTIE = join(ROOT, 'fastlane/metadata/android/fr-FR/images/phoneScreenshots');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Sauvegarde de démonstration : Léa a fini `faites` leçons et lu une histoire. @param {number} faites */
function sauvegarde(faites) {
  const lessons = {}, stickers = [], mastery = {}, practice = {};
  for (let n = 1; n <= faites; n++) {
    const id = `L${String(n).padStart(2, '0')}`;
    lessons[id] = { bestStars: n % 4 === 0 ? 2 : 3, times: 1, lastDay: 0 };
    stickers.push(id);
  }
  const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  [12, 8, 0, 15, 10, 6, 11].forEach((m, i) => (practice[today - 6 + i] = m * 60));
  ['a', 'i', 'o', 'u', 'e', 'é', 'l', 'm', 'r', 's', 'f', 'ch', 'n', 'v', 'j', 'p', 't'].slice(0, faites)
    .forEach((g, i) => (mastery[`g:${g}`] = { box: i % 5 === 3 ? 1 : 4, seen: 6, correct: i % 5 === 3 ? 2 : 6, lastDay: today - 1 }));
  return JSON.stringify({
    version: 3, licence: { source: 'play', day: 0 }, activeId: 'p1', voiceURI: null,
    profiles: [{ id: 'p1', name: 'Léa', avatar: 'chat', createdDay: today - 20, lessons, mastery, stickers, stories: { 'le-chat': 2 }, practice, settings: {} }],
  });
}

/** Légende et fond de chaque capture (palette de l'appli). */
const VITRINE = [
  { fond: C.corail, titre: 'Sa première syllabe', sous: 'lue dès la première minute' },
  { fond: C.menthe, titre: 'Un chemin de 30 leçons', sous: 'des sons aux petites phrases' },
  { fond: C.ciel, titre: 'Les sons se rejoignent', sous: 'pour former des syllabes' },
  { fond: C.prune, titre: 'Lire de vrais mots', sous: 'avec Plume qui encourage' },
  { fond: C.tournesol, titre: 'De petites histoires', sous: 'à lire tout seul' },
  { fond: C.corail, titre: 'Pour les parents', sous: 'les progrès de la semaine' },
];

const serveur = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`http://localhost:${PORT}`)).ok) break; } catch { /* pas encore prêt */ }
    await pause(500);
  }
  const nav = await navigateur();
  const ctx = await nav.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce', locale: 'fr-FR' });
  const p = await ctx.newPage();
  const brutes = [];
  // Sans voix dans Chromium sans écran, l'appli affiche des sous-titres : masqués sur les captures
  // (sur le téléphone, Plume parle).
  const photo = async () => {
    await pause(1200);
    await p.addStyleTag({ content: '.sous-titre{display:none!important}' });
    brutes.push(await p.screenshot({ type: 'png' }));
  };
  const ouvrir = async (faites) => {
    await p.goto(URL);
    await p.evaluate((s) => { localStorage.clear(); if (s) localStorage.setItem('plume.save', s); }, faites === null ? null : sauvegarde(faites));
    await p.goto(URL);
  };

  // 1. Premier lancement : la première syllabe, avant tout formulaire.
  await ouvrir(null);
  await p.getByTestId('premiere-c').click();
  await p.getByTestId('premiere-v').click();
  await p.getByTestId('premiere-ma').waitFor({ timeout: 15000 });
  await photo();
  // 2. La carte des leçons.
  await ouvrir(17);
  await p.getByTestId('lecteur').first().click();
  await photo();
  // 3 et 4. Leçon 18 : la fusion des sons, puis un mot à lire.
  await p.getByTestId('etape-18').click();
  const vus = new Set();
  for (let i = 0; i < 40 && vus.size < 2; i++) {
    if (await p.getByTestId('bilan').count()) break;
    const s = p.getByTestId('seance');
    const type = await s.getAttribute('data-type');
    const rep = (await s.getAttribute('data-reponse')) ?? '';
    if (type === 'fusion' && !vus.has('fusion')) { vus.add('fusion'); await pause(3500); await photo(); }
    if (type === 'lis-mot' && !vus.has('lis-mot')) { vus.add('lis-mot'); await photo(); }
    if (type === 'decouverte' || type === 'fusion') await p.getByTestId('continuer').click();
    if (type === 'construis') for (const syl of rep.split('|')) await p.locator(`[data-testid=etiquette][data-choix="${syl}"]:not([disabled])`).first().click();
    else if (type !== 'decouverte') await p.locator(`[data-testid=choix][data-choix="${rep}"]`).click();
    await pause(2200);
  }
  if (vus.size < 2) throw new Error(`exercices manquants pour les captures (${[...vus].join(', ')})`);
  // 5. Une histoire.
  await ouvrir(17);
  await p.getByTestId('lecteur').first().click();
  await p.getByTestId('bouton-histoires').click();
  await p.getByTestId('livre-le-chat').click();
  await p.getByTestId('page-suivante').click();
  await photo();
  // 6. L'espace parents, derrière sa barrière.
  await ouvrir(17);
  await p.getByTestId('bouton-parent').click();
  const code = (await p.getByTestId('question').getAttribute('data-reponse')) ?? '';
  for (const d of code) await p.getByTestId(`touche-${d}`).click();
  await p.getByTestId('valider-barriere').click();
  await photo();

  mkdirSync(SORTIE, { recursive: true });
  for (const f of readdirSync(SORTIE)) rmSync(join(SORTIE, f));
  for (const [i, brute] of brutes.entries()) {
    const v = VITRINE[i];
    const html = `
<div style="position:relative;width:360px;height:640px;background:${v.fond};overflow:hidden;text-align:center">
  <div style="position:absolute;left:-40px;top:520px;width:170px;height:170px;border-radius:50%;background:#fff;opacity:.14"></div>
  <div style="position:absolute;left:290px;top:-40px;width:130px;height:130px;border-radius:50%;background:#fff;opacity:.14"></div>
  <div style="padding-top:30px;color:${v.fond === C.tournesol ? C.encre : C.creme};font:800 30px/1.05 'Baloo 2'">${v.titre}</div>
  <div style="margin-top:6px;color:${v.fond === C.tournesol ? C.encre : C.creme};font:600 19px/1.1 'Baloo 2';opacity:.92">${v.sous}</div>
  <img src="data:image/png;base64,${brute.toString('base64')}" style="position:absolute;left:46px;top:132px;width:268px;height:476px;border-radius:26px;border:7px solid ${C.encre};box-shadow:8px 12px 0 rgba(43,42,76,.18);background:${C.creme}">
</div>`;
    writeFileSync(join(SORTIE, `${i + 1}.png`), await rendre(nav, html, 360, 640, 3));
  }
  await nav.close();
  console.log(`${brutes.length} captures écrites dans ${SORTIE}`);
} finally {
  serveur.kill();
}
