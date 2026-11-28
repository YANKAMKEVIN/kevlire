import { expect, test } from '@playwright/test';
import { answerCurrent, openWithSave, playWholeSession, seedSave } from './helpers';

test.use({ reducedMotion: 'reduce' });

test('premier lancement : créer un lecteur et réussir la leçon 1', async ({ page }) => {
  await openWithSave(page, null);
  await expect(page.getByTestId('nouveau-lecteur')).toBeVisible();
  await expect(page.getByTestId('creer')).toBeDisabled();
  await page.getByTestId('prenom').fill('Léa');
  await page.getByTestId('avatar-chat').click();
  await page.getByTestId('creer').click();
  await expect(page.getByTestId('carte')).toBeVisible();
  await expect(page.getByTestId('etape-2')).toBeDisabled();
  await page.getByTestId('etape-1').click();
  await playWholeSession(page);
  await expect(page.getByTestId('bilan')).toBeVisible();
  await expect(page.getByTestId('autocollant-gagne')).toBeVisible();
  await page.getByTestId('continuer-carte').click();
  await expect(page.getByTestId('etape-2')).toBeEnabled();

  // La progression survit au rechargement.
  await page.waitForTimeout(400);
  await page.reload();
  await page.getByTestId('lecteur').first().click();
  await expect(page.getByTestId('etape-2')).toBeEnabled();
  await page.getByTestId('bouton-album').click();
  await expect(page.locator('.emplacement--plein')).toHaveCount(1);
});

test('leçon de consonne : fusion, lecture, construction, avec erreurs', async ({ page }) => {
  await openWithSave(page, seedSave(16));
  await page.getByTestId('lecteur').click();
  await page.getByTestId('etape-17').click();
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    if ((await page.getByTestId('bilan').count()) > 0) break;
    seen.add((await page.getByTestId('seance').getAttribute('data-type')) ?? '');
    await answerCurrent(page, i % 3 === 1);
  }
  for (const t of ['decouverte', 'entendre', 'trouve-lettre', 'fusion', 'lis-mot']) expect(seen).toContain(t);
  await expect(page.getByTestId('bilan')).toBeVisible();
  // Avec des erreurs, on n'a pas 3 étoiles.
  await expect(page.locator('.bilan__etoiles')).not.toHaveAttribute('data-etoiles', '3');
  // La leçon 17 débloque l'histoire de la tortue.
  await page.getByTestId('lire-histoire').click();
  await expect(page.getByTestId('histoire')).toBeVisible();
});

test('lire une histoire jusqu’au bout', async ({ page }) => {
  await openWithSave(page, seedSave(12));
  await page.getByTestId('lecteur').click();
  await page.getByTestId('bouton-histoires').click();
  await expect(page.getByTestId('livre-le-chat')).toBeEnabled();
  await expect(page.getByTestId('livre-le-velo')).toBeDisabled();
  await page.getByTestId('livre-le-chat').click();
  await expect(page.getByTestId('texte-histoire')).toContainText('Lili a un chat.');
  await page.getByTestId('lis-moi').click();
  for (let i = 0; i < 4; i++) await page.getByTestId('page-suivante').click();
  await expect(page.getByTestId('histoire-fin')).toBeVisible();
  await page.getByTestId('retour-bibliotheque').click();
  await expect(page.getByTestId('livre-le-chat')).toContainText('Lu 1 fois');
});

test('révision adaptative proposée quand des sons sont fragiles', async ({ page }) => {
  await openWithSave(page, seedSave(20));
  await page.getByTestId('lecteur').click();
  await page.getByTestId('bouton-revision').click();
  await playWholeSession(page);
  await expect(page.getByTestId('bilan')).toContainText('Révision réussie');
});

test('espace parents : barrière, progrès, réglages, export', async ({ page }) => {
  await openWithSave(page, seedSave(5));
  await page.getByTestId('bouton-parent').click();
  const answer = (await page.getByTestId('question').getAttribute('data-reponse'))!;
  await page.getByTestId('touche-1').click();
  await page.getByTestId('valider-barriere').click();
  await expect(page.getByTestId('barriere')).toBeVisible();
  for (const d of answer) await page.getByTestId(`touche-${d}`).click();
  await page.getByTestId('valider-barriere').click();
  await expect(page.getByTestId('parent')).toBeVisible();
  await expect(page.getByTestId('chiffre-lecons')).toContainText('5');
  await expect(page.getByTestId('conseil')).toContainText('b');
  await page.getByTestId('onglet-reglages').click();
  await page.getByTestId('capitales').check();
  await expect(page.locator('html')).toHaveClass(/capitales/);
  await page.getByTestId('onglet-donnees').click();
  const download = page.waitForEvent('download');
  await page.getByTestId('exporter').click();
  expect((await download).suggestedFilename()).toMatch(/^lire-avec-plume-.*\.json$/);
});

test('une sauvegarde abîmée ne bloque pas l’appli', async ({ page }) => {
  await openWithSave(page, '{"pas":"une sauvegarde"');
  await expect(page.getByTestId('nouveau-lecteur')).toBeVisible();
});

test('toutes les leçons sont jouables d’un bout à l’autre', async ({ page }) => {
  test.slow();
  await openWithSave(page, seedSave(25));
  await page.getByTestId('lecteur').click();
  for (const n of [26, 27, 28, 29, 30]) {
    await page.getByTestId(`etape-${n}`).click();
    await playWholeSession(page);
    await page.getByTestId('continuer-carte').click();
  }
  await page.getByTestId('bouton-album').click();
  await expect(page.locator('.emplacement--plein')).toHaveCount(30);
});
