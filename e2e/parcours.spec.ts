import { expect, test } from '@playwright/test';
import { answerCurrent, openWithSave, passGate, playWholeSession, seedSave, testCode } from './helpers';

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
  // Google Play exige la politique de confidentialité dans l'appli (ici, derrière la barrière parentale).
  await expect(page.getByTestId('lien-confidentialite')).toHaveAttribute('href', 'https://yankamkevin.github.io/kevlire/confidentialite.html');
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

test('version gratuite : la suite du chemin renvoie vers les parents, pas vers une leçon', async ({ page }) => {
  await openWithSave(page, seedSave(8, {}, { full: false }));
  await page.getByTestId('lecteur').click();
  // Les leçons offertes restent jouables, la 9 est réservée à la version complète.
  await expect(page.getByTestId('etape-8')).toBeEnabled();
  await expect(page.getByTestId('etape-9')).toHaveAttribute('aria-label', /version complète/);
  await expect(page.getByTestId('porte-complet')).toBeVisible();
  await page.getByTestId('etape-9').click();
  // Un enfant tombe sur la barrière parentale, jamais sur un bouton d'achat.
  await expect(page.getByTestId('barriere')).toBeVisible();
  await expect(page.getByTestId('acheter')).toHaveCount(0);
  await passGate(page);
  await expect(page.getByTestId('complet')).toBeVisible();
  await expect(page.getByTestId('prix')).toContainText('14,99 €');
  // L'histoire de la leçon 7 est offerte, les suivantes non.
  await page.getByRole('button', { name: 'Retour' }).click();
  await page.getByTestId('lecteur').click();
  await page.getByTestId('bouton-histoires').click();
  await expect(page.getByTestId('livre-lili-a-lu')).toBeEnabled();
  await expect(page.locator('.livre--ferme').first()).toContainText('Version complète');
});

test('acheter puis activer un code débloque tout, et l’achat survit au rechargement', async ({ page, context }) => {
  // Semée une seule fois : le rechargement doit relire ce que l'appli a enregistré.
  await page.addInitScript((s) => {
    if (!localStorage.getItem('plume.save')) localStorage.setItem('plume.save', s);
  }, seedSave(8, {}, { full: false }));
  await page.goto('/?e2e=1');
  await page.getByTestId('lecteur').click();
  await page.getByTestId('porte-complet').click();
  await passGate(page);
  // Le bouton d'achat ouvre la page de paiement dans un autre onglet.
  await context.route('https://exemple.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<h1>Paiement</h1>' }));
  const popup = context.waitForEvent('page');
  await page.getByTestId('acheter').click();
  expect((await popup).url()).toBe('https://exemple.test/acheter-plume');
  await expect(page.getByTestId('complet-message')).toContainText('code');
  // Un code faux est refusé avec une explication.
  const code = await testCode(1234);
  // On change un caractère au milieu de la signature : le dernier ne porte en partie que des bits
  // de remplissage (69 octets en base32), et « A » → « B » y donnait parfois le même code.
  const i = code.length - 12;
  await page.getByTestId('champ-code').fill(code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1));
  await page.getByTestId('activer-code').click();
  await expect(page.getByTestId('complet-message')).toHaveAttribute('role', 'alert');
  await expect(page.getByTestId('complet')).toBeVisible();
  // Le bon code, recopié en minuscules et sans tirets, est accepté.
  await page.getByTestId('champ-code').fill(code.toLowerCase().replace(/-/g, ' '));
  await page.getByTestId('activer-code').click();
  await expect(page.getByTestId('complet-acquis')).toBeVisible();
  await expect(page.getByTestId('code-acquis')).toHaveText(code);
  // Après rechargement, la leçon 9 se joue.
  await page.waitForTimeout(400);
  await page.reload();
  await page.getByTestId('lecteur').click();
  await expect(page.getByTestId('porte-complet')).toHaveCount(0);
  await page.getByTestId('etape-9').click();
  await expect(page.getByTestId('seance')).toBeVisible();
});

test('le lien reçu après l’achat débloque l’appli à l’ouverture', async ({ page }) => {
  const code = await testCode(77);
  await page.addInitScript((s) => {
    if (!localStorage.getItem('plume.save')) localStorage.setItem('plume.save', s);
  }, seedSave(8, {}, { full: false }));
  await page.goto(`/?e2e=1#code=${code}`);
  await expect(page.getByRole('alert')).toContainText('Version complète débloquée');
  expect(new URL(page.url()).hash).toBe('');
  await page.getByTestId('lecteur').click();
  await expect(page.getByTestId('porte-complet')).toHaveCount(0);
  await page.getByTestId('etape-9').click();
  await expect(page.getByTestId('seance')).toBeVisible();
});

test('un lien avec un code invalide ne débloque rien', async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem('plume.save', s), seedSave(8, {}, { full: false }));
  await page.goto('/?e2e=1#code=PLUME-AAAAA-BBBBB');
  await expect(page.getByRole('alert')).toContainText('pas valable');
  await page.getByTestId('lecteur').click();
  await expect(page.getByTestId('porte-complet')).toBeVisible();
});

test('Google Play : pas de saisie de code visible, seul un code testeur débloque', async ({ page }) => {
  // L'appli Android fournit le pont d'achat : on le simule, l'appli passe en boutique Google Play.
  await page.addInitScript((s) => {
    if (!localStorage.getItem('plume.save')) localStorage.setItem('plume.save', s);
    const w = window as unknown as { Capacitor: unknown };
    w.Capacitor = {
      Plugins: {
        PlumeAchats: {
          prix: () => Promise.resolve({ prix: '14,99 €' }),
          acheter: () => Promise.resolve({ achete: false }),
          restaurer: () => Promise.resolve({ achete: false }),
        },
      },
    };
  }, seedSave(8, {}, { full: false }));
  await page.goto('/?e2e=1');
  await page.getByTestId('lecteur').click();
  await page.getByTestId('porte-complet').click();
  await passGate(page);
  await expect(page.getByTestId('restaurer')).toBeVisible();
  await expect(page.getByTestId('champ-code')).toHaveCount(0);
  await page.getByTestId('acces-testeur').click();
  // Un code vendu sur le web est valable, mais pas sur Google Play.
  await page.getByTestId('champ-code').fill(await testCode(42));
  await page.getByTestId('activer-code').click();
  await expect(page.getByTestId('complet-message')).toContainText('pas un code testeur');
  await expect(page.getByTestId('complet')).toBeVisible();
  // Le code testeur débloque tout.
  await page.getByTestId('champ-code').fill(await testCode(4_000_000_001));
  await page.getByTestId('activer-code').click();
  await expect(page.getByTestId('complet-acquis')).toBeVisible();
});
