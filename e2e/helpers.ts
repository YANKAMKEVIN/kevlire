import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { signCode } from '../src/licence/code';

/** Code de déblocage signé avec la clé d'essai (valable seulement sur le build de test). */
export async function testCode(serial: number): Promise<string> {
  const { privee } = JSON.parse(readFileSync('e2e/fixtures/cle-essai.json', 'utf8')) as { privee: JsonWebKey };
  const key = await crypto.subtle.importKey('jwk', privee, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return signCode(serial, key);
}

/** Passe la barrière parentale (la réponse est lue dans la page). */
export async function passGate(page: Page): Promise<void> {
  const answer = (await page.getByTestId('question').getAttribute('data-reponse')) ?? '';
  for (const d of answer) await page.getByTestId(`touche-${d}`).click();
  await page.getByTestId('valider-barriere').click();
}


/**
 * Sauvegarde brute avec `done` leçons terminées. Par défaut la version complète
 * est débloquée ; `full: false` donne la version gratuite.
 */
export function seedSave(done: number, extra: Record<string, unknown> = {}, { full = true }: { full?: boolean } = {}): string {
  const lessons: Record<string, unknown> = {};
  const stickers: string[] = [];
  for (let n = 1; n <= done; n++) {
    const id = `L${String(n).padStart(2, '0')}`;
    lessons[id] = { bestStars: n % 4 === 0 ? 2 : 3, times: 1, lastDay: 0 };
    stickers.push(id);
  }
  return JSON.stringify({
    version: 3,
    licence: full ? { source: 'play', day: 0 } : null,
    activeId: 'p1',
    voiceURI: null,
    profiles: [
      {
        id: 'p1',
        name: 'Léa',
        avatar: 'chat',
        createdDay: 0,
        lessons,
        mastery: { 'g:b': { box: 1, seen: 4, correct: 1, lastDay: 0 }, 'g:d': { box: 1, seen: 3, correct: 1, lastDay: 0 } },
        stickers,
        stories: {},
        practice: {},
        settings: {},
        ...extra,
      },
    ],
  });
}

export async function openWithSave(page: Page, save: string | null): Promise<void> {
  if (save) await page.addInitScript((s) => localStorage.setItem('plume.save', s), save);
  await page.goto('/?e2e=1');
}

/** Répond juste à l'exercice courant ; renvoie false quand la séance est finie. */
export async function answerCurrent(page: Page, wrongFirst = false): Promise<boolean> {
  const seance = page.getByTestId('seance');
  if ((await seance.count()) === 0) return false;
  const type = await seance.getAttribute('data-type');
  const answer = (await seance.getAttribute('data-reponse')) ?? '';
  const before = `${type}|${answer}|${await page.locator('.seance__compte').textContent()}`;
  if (type === 'decouverte') {
    await page.getByTestId('continuer').click();
  } else if (type === 'fusion') {
    await page.getByTestId('continuer').click();
    if (wrongFirst) await clickWrong(page, answer);
    await page.locator(`[data-testid=choix][data-choix="${answer}"]`).click();
  } else if (type === 'construis') {
    for (const syl of answer.split('|')) {
      await page.locator(`[data-testid=etiquette][data-choix="${syl}"]:not([disabled])`).first().click();
    }
  } else {
    if (wrongFirst) await clickWrong(page, answer);
    await page.locator(`[data-testid=choix][data-choix="${answer}"]`).click();
  }
  // Attendre le passage à l'exercice suivant (ou le bilan).
  await expect
    .poll(async () => {
      if ((await page.getByTestId('bilan').count()) > 0) return 'fin';
      const s = page.getByTestId('seance');
      return `${await s.getAttribute('data-type')}|${await s.getAttribute('data-reponse')}|${await page.locator('.seance__compte').textContent()}`;
    }, { timeout: 8000 })
    .not.toBe(before);
  return true;
}

async function clickWrong(page: Page, answer: string): Promise<void> {
  const wrong = page.locator(`[data-testid=choix]:not([data-choix="${answer}"])`).first();
  if (await wrong.count()) await wrong.click();
}

export async function playWholeSession(page: Page, wrongEvery = 0): Promise<void> {
  for (let i = 0; i < 40; i++) {
    if ((await page.getByTestId('bilan').count()) > 0) return;
    await answerCurrent(page, wrongEvery > 0 && i % wrongEvery === 1);
  }
  throw new Error('La séance ne se termine pas');
}
