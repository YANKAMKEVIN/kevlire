import { expect, test } from '@playwright/test';
import { answerCurrent, openWithSave, playWholeSession, seedSave } from './helpers';

test.use({ reducedMotion: 'reduce' });

test('premier lancement : lire sa première syllabe, créer un lecteur, réussir la leçon 1', async ({ page }) => {
  await openWithSave(page, null);
  // La première minute : l'enfant lit « ma » avant tout formulaire.
  await expect(page.getByTestId('premiere-syllabe')).toHaveAttribute('data-etape', 'ecoute');
  await expect(page.getByTestId('nouveau-lecteur')).toHaveCount(0);
  await page.getByTestId('premiere-c').click();
  await page.getByTestId('premiere-v').click();
  await expect(page.getByTestId('premiere-ma')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('premiere-ma').click();
  await expect(page.getByTestId('premiere-syllabe')).toHaveAttribute('data-etape', 'bravo');
  await page.getByTestId('premiere-suite').click();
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
  await page.getByTestId('onglet-progres').click();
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
  await expect(page.getByTestId('premiere-syllabe')).toBeVisible();
  await page.getByTestId('premiere-passer').click();
  await expect(page.getByTestId('nouveau-lecteur')).toBeVisible();
});

test('finir un monde donne un diplôme à partager', async ({ page }) => {
  await openWithSave(page, seedSave(5));
  await page.getByTestId('lecteur').click();
  await page.getByTestId('etape-6').click();
  await playWholeSession(page);
  await expect(page.getByTestId('diplome-gagne')).toContainText('La prairie des voyelles');
  await page.getByTestId('voir-diplome').click();
  await expect(page.getByTestId('diplome-image')).toBeVisible();
  // L'image est un vrai PNG au format portrait.
  const size = await page.getByTestId('diplome-image').evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
  expect(size).toEqual([1080, 1350]);
  await expect(page.getByTestId('partager-diplome')).toBeEnabled();
  const download = page.waitForEvent('download');
  await page.getByTestId('enregistrer-diplome').click();
  expect((await download).suggestedFilename()).toBe('diplome-plume-lea-monde-1.png');
  await page.getByTestId('retour').click();
  await expect(page.getByTestId('diplome-prairie')).toBeEnabled();
  await expect(page.getByTestId('diplome-foret')).toBeDisabled();
});

test('bilan de la semaine pour les parents, prêt à envoyer', async ({ page, context }) => {
  const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000);
  await openWithSave(page, seedSave(6, { practice: { [today]: 720, [today - 1]: 600 } }));
  await page.getByTestId('bouton-parent').click();
  const answer = (await page.getByTestId('question').getAttribute('data-reponse'))!;
  for (const d of answer) await page.getByTestId(`touche-${d}`).click();
  await page.getByTestId('valider-barriere').click();
  await expect(page.getByTestId('bilan-semaine')).toBeVisible();
  await expect(page.getByTestId('hebdo-minutes')).toHaveText('22');
  await expect(page.getByTestId('hebdo-phrase')).toContainText('Léa a lu 22 minutes sur 2 jours');
  await expect(page.getByTestId('hebdo-conseil')).toContainText('b');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => undefined);
  await page.evaluate(() => {
    // Feuille de partage simulée : on garde le texte envoyé.
    (navigator as unknown as { share: (d: ShareData) => Promise<void> }).share = async (d) => {
      (window as unknown as { partage: string }).partage = d.text ?? '';
    };
  });
  await page.getByTestId('partager-bilan').click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { partage?: string }).partage ?? '')).toContain('bilan de Léa');
  await page.getByTestId('voir-diplomes').click();
  await expect(page.getByTestId('diplome-prairie')).toBeEnabled();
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
  await page.getByTestId('bouton-diplomes').click();
  for (const w of ['prairie', 'foret', 'riviere', 'montagne', 'ciel']) await expect(page.getByTestId(`diplome-${w}`)).toBeEnabled();
});
