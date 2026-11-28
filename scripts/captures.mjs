// Captures d'écran de présentation (tablette et téléphone). Usage :
//   npm run build && npm run preview &   puis   node scripts/captures.mjs <dossier>
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'captures';
mkdirSync(out, { recursive: true });
const URL = 'http://localhost:4173/?e2e=1';

function save(done, extra = {}) {
  const lessons = {};
  const stickers = [];
  for (let n = 1; n <= done; n++) {
    const id = `L${String(n).padStart(2, '0')}`;
    lessons[id] = { bestStars: n % 4 === 0 ? 2 : 3, times: 1, lastDay: 0 };
    stickers.push(id);
  }
  const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  const practice = {};
  [12, 8, 0, 15, 10, 6, 11].forEach((m, i) => (practice[today - 6 + i] = m * 60));
  const mastery = {};
  const gs = ['a', 'i', 'o', 'u', 'e', 'é', 'l', 'm', 'r', 's', 'f', 'ch', 'n', 'v', 'j', 'p', 't', 'ou', 'd', 'b'];
  gs.slice(0, done).forEach((g, i) => (mastery[`g:${g}`] = { box: i % 5 === 3 ? 1 : 4, seen: 6, correct: i % 5 === 3 ? 2 : 6, lastDay: today - 1 }));
  return JSON.stringify({
    version: 2, activeId: 'p1', voiceURI: null,
    profiles: [
      { id: 'p1', name: 'Léa', avatar: 'chat', createdDay: today - 20, lessons, mastery, stickers, stories: { 'le-chat': 2 }, practice, settings: {}, ...extra },
      { id: 'p2', name: 'Noé', avatar: 'lion', createdDay: today - 3, lessons: { L01: { bestStars: 3, times: 1, lastDay: 0 } }, mastery: {}, stickers: ['L01'], stories: {}, practice: {}, settings: {} },
    ],
  });
}

async function shoot(ctxOpts, prefix) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const ctx = await browser.newContext({ ...ctxOpts, reducedMotion: 'reduce', locale: 'fr-FR' });
  const page = await ctx.newPage();
  const snap = async (name) => {
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/${prefix}${name}.png` });
  };
  const fresh = async (done) => {
    await page.goto('about:blank');
    await ctx.clearCookies();
    await page.goto(URL);
    await page.evaluate((s) => { localStorage.clear(); if (s) localStorage.setItem('plume.save', s); }, done === null ? null : save(done));
    await page.goto(URL);
  };

  await fresh(null);
  await snap('01_accueil_nouveau');
  await fresh(17);
  await snap('02_accueil_lecteurs');
  await page.getByTestId('lecteur').first().click();
  await snap('03_carte');
  // Leçon 18 (ou) : on capture chaque type d'exercice.
  await page.getByTestId('etape-18').click();
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    if (await page.getByTestId('bilan').count()) break;
    const s = page.getByTestId('seance');
    const type = await s.getAttribute('data-type');
    const ans = await s.getAttribute('data-reponse');
    if (!seen.has(type)) {
      seen.add(type);
      if (type === 'fusion') {
        await page.waitForTimeout(3500);
        await snap(`04_exo_fusion_anim`);
        await page.getByTestId('continuer').click();
      }
      await snap(`04_exo_${type}`);
    } else if (type === 'fusion') await page.getByTestId('continuer').click();
    if (type === 'decouverte') await page.getByTestId('continuer').click();
    else if (type === 'construis') for (const syl of ans.split('|')) await page.locator(`[data-testid=etiquette][data-choix="${syl}"]:not([disabled])`).first().click();
    else await page.locator(`[data-testid=choix][data-choix="${ans}"]`).click();
    await page.waitForTimeout(2200);
  }
  await page.waitForTimeout(1500);
  await snap('05_bilan');
  await page.getByTestId('lire-histoire').click();
  await page.getByTestId('page-suivante').click();
  await page.getByTestId('page-suivante').click();
  await snap('06_histoire');
  await page.goto(URL);
  await page.getByTestId('lecteur').first().click();
  await page.getByTestId('bouton-histoires').click();
  await snap('07_bibliotheque');
  await page.getByTestId('retour').click();
  await page.getByTestId('bouton-album').click();
  await snap('08_album');
  await page.goto(URL);
  await page.getByTestId('bouton-parent').click();
  const rep = await page.getByTestId('question').getAttribute('data-reponse');
  await snap('09_barriere');
  for (const d of rep) await page.getByTestId(`touche-${d}`).click();
  await page.getByTestId('valider-barriere').click();
  await snap('10_parent_progres');
  await page.getByTestId('onglet-reglages').click();
  await snap('11_parent_reglages');
  await browser.close();
}

await shoot({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 }, 'tablette_');
await shoot({ ...devices['iPhone 13'] }, 'mobile_');
console.log('ok');
