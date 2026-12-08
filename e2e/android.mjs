/**
 * Parcours complet de Plume sur un vrai Android (émulateur de la CI ou téléphone branché en USB) :
 * installation, démarrage, polices embarquées, pont natif (voix du téléphone, achats Google Play),
 * première syllabe au doigt, création d'un lecteur, leçon 1 jusqu'au bilan, bouton retour (leçon,
 * carte, accueil), arrière-plan (sauvegarde), paysage, puis sortie de l'appli depuis l'accueil.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { back, check, diag, finish, homeAndBack, inForeground, launch, rotate, sh, shot, sleep, tapOn, until, VERSION } from './android-kit.mjs';

const APK = process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk';
const visible = (page, id) => page.evaluate((t) => !!document.querySelector(`[data-testid="${t}"]`)?.getClientRects().length, id);

/** Répond juste à chaque exercice de la séance (réponse exposée par ?e2e=1) jusqu'au bilan. */
async function jouerSeance(page) {
  for (let i = 0; i < 80; i++) {
    if (await visible(page, 'bilan')) return true;
    const s = await page.evaluate(() => {
      const el = document.querySelector('[data-testid=seance]');
      return el ? { type: el.getAttribute('data-type'), rep: el.getAttribute('data-reponse') ?? '', compte: document.querySelector('.seance__compte')?.textContent ?? '' } : null;
    });
    if (!s) { await sleep(500); continue; }
    const cible = await page.evaluate(({ type, rep }) => {
      const vis = (e) => !!e && !e.disabled && e.getClientRects().length > 0;
      const cont = document.querySelector('[data-testid=continuer]');
      if (vis(cont) && (type === 'decouverte' || !document.querySelector('[data-testid=choix]'))) return '[data-testid=continuer]';
      if (type === 'construis') {
        const deja = [...document.querySelectorAll('[data-testid=etiquette][disabled]')].length;
        const syl = rep.split('|')[deja];
        return syl ? `[data-testid=etiquette][data-choix="${syl}"]:not([disabled])` : null;
      }
      const c = document.querySelector(`[data-testid=choix][data-choix="${rep}"]`);
      return vis(c) ? `[data-testid=choix][data-choix="${rep}"]` : null;
    }, s);
    if (!cible) { await sleep(400); continue; }
    // Les premiers au vrai doigt ; ensuite clic direct (l'émulateur logiciel est lent).
    if (i < 4) await tapOn(page, cible);
    else await page.evaluate((sel) => document.querySelector(sel)?.click(), cible);
    await sleep(700);
  }
  return visible(page, 'bilan');
}

let error = null;
/** Erreurs JavaScript provoquées exprès (refus d'achat sur l'émulateur). */
const attendues = [];
try {
  const t0 = Date.now();
  const page = await launch(APK);
  await until(page, "l'appli démarre sur la première syllabe", () => document.querySelector('[data-testid=premiere-syllabe]') !== null, 30000);
  check(true, `appli ouverte, première syllabe affichée en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  await sleep(1000);
  const polices = await page.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')))].sort());
  check(polices.includes('Andika') && polices.includes('Baloo 2'), `polices embarquées chargées hors ligne (${polices.join(', ') || 'aucune'})`);
  check(await page.evaluate(() => window.Capacitor?.isNativePlatform() && document.documentElement.classList.contains('natif')), 'pont natif Capacitor actif');
  check((await sh('logcat -d -s Capacitor/Console:*')).includes(`PLUME natif prêt v${VERSION}`), `retour et pause branchés (journal : « natif prêt v${VERSION} »)`);
  check(await page.evaluate(() => window.Capacitor.isPluginAvailable('TextToSpeech') && window.Capacitor.isPluginAvailable('PlumeAchats')), 'plugins voix du téléphone et achats Google Play présents');
  // Achats : sur l'émulateur, le produit n'existe pas : Google Play refuse proprement, sans planter
  // l'appli. Capacitor journalise ce refus en erreur : ces lignes-là sont attendues.
  const erreursJs = async () => (await sh('logcat -d -s Capacitor/Console:E')).split('\n').map((l) => l.trim()).filter((l) => /\sE\s/.test(l));
  const avantAchat = new Set(await erreursJs());
  const achat = await page.evaluate(() => Promise.race([
    window.Capacitor.Plugins.PlumeAchats.prix().then((r) => `prix ${r.prix}`, (e) => `refus propre : ${e.message}`),
    new Promise((r) => setTimeout(() => r('pas de réponse'), 20000)),
  ]));
  check(achat !== 'pas de réponse', `pont d'achat Google Play joignable (${achat})`);
  await sleep(1000);
  attendues.push(...(await erreursJs()).filter((l) => !avantAchat.has(l)));
  console.log(`      erreurs journalisées par ce refus voulu : ${attendues.length}`);
  const langues = await page.evaluate(() => window.Capacitor.Plugins.TextToSpeech.getSupportedLanguages().then((r) => r.languages.filter((l) => l.startsWith('fr')).join(' '), (e) => `erreur ${e.message}`));
  console.log(`      voix françaises du moteur Android : ${langues || 'aucune (sous-titres à l’écran)'}`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait : aucun débordement horizontal');
  await shot('1-premiere-syllabe');

  // La première minute : l'enfant lit « ma » au doigt, puis on crée son lecteur.
  await tapOn(page, '[data-testid=premiere-c]');
  await tapOn(page, '[data-testid=premiere-v]');
  await until(page, 'la syllabe « ma » apparaît', () => !!document.querySelector('[data-testid=premiere-ma]')?.getClientRects().length, 20000);
  await sleep(500);
  await tapOn(page, '[data-testid=premiere-ma]');
  await until(page, 'bravo après « ma »', () => document.querySelector('[data-testid=premiere-syllabe]')?.getAttribute('data-etape') === 'bravo', 15000);
  check(true, 'première syllabe lue au doigt');
  await tapOn(page, '[data-testid=premiere-suite]');
  await until(page, 'formulaire du nouveau lecteur', () => !!document.querySelector('[data-testid=nouveau-lecteur]'), 10000);
  await page.fill('[data-testid=prenom]', 'Léa');
  await tapOn(page, '[data-testid=avatar-chat]');
  await tapOn(page, '[data-testid=creer]');
  await until(page, 'carte des leçons après création du lecteur', () => !!document.querySelector('[data-testid=carte]'), 10000);
  check(true, 'lecteur « Léa » créé au doigt, carte affichée');
  await shot('2-carte');

  // Bouton retour du téléphone sur la carte : retour à l'accueil (l'appli reste ouverte).
  await sleep(600);
  await back();
  if (await until(page, 'retour depuis la carte : accueil', () => !!document.querySelector('[data-testid=lecteur]'), 8000)) check(true, 'retour depuis la carte : accueil avec le lecteur');
  else await diag('retour depuis la carte');

  // Leçon 1 en entier (réponses lues grâce à ?e2e=1), jusqu'au bilan.
  await page.evaluate(() => location.assign('/?e2e=1'));
  await until(page, 'accueil rechargé', () => !!document.querySelector('[data-testid=lecteur]'), 20000);
  await tapOn(page, '[data-testid=lecteur]');
  await until(page, 'carte', () => !!document.querySelector('[data-testid=etape-1]'), 10000);
  await tapOn(page, '[data-testid=etape-1]');
  await until(page, 'séance de la leçon 1', () => !!document.querySelector('[data-testid=seance]'), 10000);
  await shot('3-seance');
  const fini = await jouerSeance(page);
  if (!check(fini, 'leçon 1 jouée jusqu’au bilan')) await diag('séance');
  await shot('4-bilan');
  check(await visible(page, 'autocollant-gagne'), 'autocollant gagné au bilan');
  await tapOn(page, '[data-testid=continuer-carte]');
  await until(page, 'étape 2 débloquée', () => document.querySelector('[data-testid=etape-2]')?.disabled === false, 10000);
  check(true, 'leçon 2 débloquée sur la carte');

  // Retour pendant une leçon : on revient à la carte.
  await tapOn(page, '[data-testid=etape-2]');
  await until(page, 'séance de la leçon 2', () => !!document.querySelector('[data-testid=seance]'), 10000);
  await sleep(800);
  await back();
  if (await until(page, 'retour pendant la leçon : carte', () => !!document.querySelector('[data-testid=carte]'), 8000)) check(true, 'retour pendant une leçon : retour à la carte');
  else await diag('retour pendant la leçon');

  // Arrière-plan (bouton accueil) : la progression est sauvegardée et l'écran retrouvé.
  await homeAndBack();
  await sleep(1500);
  // Sauvegarde en enveloppe { app, sum, data } (src/save/storage.ts).
  const sauve = await page.evaluate(() => { try { const e = JSON.parse(localStorage.getItem('plume.save') ?? 'null'); return !!(e?.data ?? e)?.profiles?.[0]?.lessons?.L01; } catch { return false; } });
  if (!check(sauve && (await visible(page, 'carte')), 'après un passage en arrière-plan : leçon 1 sauvegardée, carte retrouvée')) await diag('après accueil');

  // Paysage (tablette ou téléphone tenu à l'horizontale)
  await rotate(page, 1);
  const pays = await page.evaluate(() => ({ w: innerWidth, h: innerHeight, paysage: innerWidth > innerHeight, debord: document.documentElement.scrollWidth > innerWidth + 1, carte: !!document.querySelector('[data-testid=carte]') }));
  check(pays.paysage && !pays.debord && pays.carte, `paysage : carte sans débordement (${JSON.stringify(pays)})`);
  await shot('5-paysage');
  await rotate(page, 0);

  // Retour jusqu'à l'accueil, puis sortie de l'appli.
  await back();
  await until(page, 'accueil', () => !!document.querySelector('[data-testid=lecteur]'), 8000);
  await sleep(800);
  await back();
  await sleep(2500);
  if (!check(!(await inForeground()), "retour depuis l'accueil : l'appli se ferme")) await diag("retour depuis l'accueil");
} catch (e) {
  error = e;
}
await finish(error, { attendues });
