/**
 * Racine de l'appli : état, sauvegarde automatique, voix et navigation.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { setSfxEnabled } from '../audio/sfx';
import { htmlAudioPlayer, loadClipBank } from '../audio/clips';
import { createSpeaker, type Speaker } from '../audio/speech';
import { LESSONS } from '../content/lessons';
import { needsFullVersion } from '../domain/access';
import { dayNumber } from '../domain/mastery';
import { brancherNatif } from '../native/natif';
import { voixDuTelephone } from '../native/voix';
import { codeFromHash, verifyCode } from '../licence/code';
import { PUBLIC_KEY } from '../licence/publicKey';
import { persist, type KeyValueStore, type LoadResult } from '../save/storage';
import { createShop, type Shop } from '../shop/shop';
import { Accueil } from '../ui/screens/Accueil';
import { Album } from '../ui/screens/Album';
import { Carte } from '../ui/screens/Carte';
import { Diplomes } from '../ui/screens/Diplomes';
import { Bibliotheque, Histoire } from '../ui/screens/Histoires';
import { Seance } from '../ui/screens/Seance';
import { Parent } from '../ui/parent/Parent';
import { AppContext, type AppContextValue } from './context';
import { activeProfile, reducer, type AppState, type Route } from './state';

const CHILD_ROUTES: ReadonlySet<Route['name']> = new Set(['carte', 'seance', 'bibliotheque', 'histoire', 'album', 'diplomes']);

export function App({ store, initial, speaker: injected, shop: injectedShop }: { store: KeyValueStore; initial: LoadResult; speaker?: Speaker; shop?: Shop }): JSX.Element {
  const [state, dispatch] = useReducer(reducer, null, (): AppState => ({ save: initial.save, route: { name: 'accueil' } }));
  const speaker = useMemo(() => injected ?? createSpeaker(globalThis.speechSynthesis, htmlAudioPlayer, voixDuTelephone()), []);
  const shop = useMemo(() => injectedShop ?? createShop(window, import.meta.env.VITE_ACHAT_URL as string | undefined, (url) => window.open(url, '_blank', 'noopener')), []);
  const [subtitle, setSubtitle] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(initial.recovered ? 'La dernière sauvegarde était abîmée : la copie de secours a été restaurée.' : null);
  const profile = activeProfile(state.save);

  // Sauvegarde automatique (regroupée) à chaque changement.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const r = persist(store, state.save);
      if (r !== 'ok') setWarning(r === 'quota' ? 'Plus de place pour sauvegarder sur cet appareil.' : 'La sauvegarde a échoué.');
    }, 250);
    return () => clearTimeout(t);
  }, [state.save]);

  // Réglages de voix et d'affichage du lecteur actif.
  useEffect(() => {
    speaker.setVoice(state.save.voiceURI);
    if (profile) {
      speaker.setRate(profile.settings.speechRate);
      setSfxEnabled(profile.settings.sfx);
    }
    document.documentElement.classList.toggle('capitales', profile?.settings.letterStyle === 'capitales');
  }, [state.save.voiceURI, profile?.settings]);

  // Voix enregistrée (si des fichiers ont été ajoutés dans public/voix).
  const [, setRecorded] = useState(0);
  useEffect(() => {
    if (injected) return;
    void loadClipBank(import.meta.env.BASE_URL).then((bank) => {
      speaker.setClips(bank);
      setRecorded(bank.size);
    });
  }, []);

  // Lien reçu après l'achat (…/#code=PLUME-…) : on active puis on nettoie l'adresse.
  useEffect(() => {
    const code = shop.kind === 'web' ? codeFromHash(window.location.hash) : null;
    if (!code) return;
    history.replaceState(null, '', window.location.pathname + window.location.search);
    void verifyCode(code, PUBLIC_KEY).then((check) => {
      if (check.ok) {
        dispatch({ type: 'licence', licence: { source: 'code', code: check.code, serial: check.serial, day: dayNumber(new Date()) } });
        setWarning('Version complète débloquée. Bonne lecture !');
      } else setWarning('Le code de déblocage du lien n’est pas valable. Vous pouvez le coller dans l’espace parents.');
    });
  }, []);

  // Sous-titres quand aucune voix n'est disponible.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = speaker.onSpeak((text) => {
      if (speaker.available) return;
      setSubtitle(text);
      clearTimeout(timer);
      timer = setTimeout(() => setSubtitle(null), 2500);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);

  const ctx: AppContextValue = useMemo(
    () => ({
      state,
      dispatch,
      speaker,
      shop,
      today: () => dayNumber(new Date()),
      go: (route: Route) => {
        speaker.cancel();
        setSubtitle(null);
        dispatch({ type: 'naviguer', route });
        window.scrollTo(0, 0);
      },
    }),
    [state],
  );

  // Appli Android : bouton retour du téléphone et mise en arrière-plan.
  const live = useRef(ctx);
  live.current = ctx;
  useEffect(
    () =>
      brancherNatif({
        route: () => live.current.state.route,
        aUnProfil: () => activeProfile(live.current.state.save) !== null,
        go: (r) => live.current.go(r),
        pause: () => live.current.speaker.cancel(),
      }),
    [],
  );

  const route = guard(state, profile);
  return (
    <AppContext.Provider value={ctx}>
      {screen(route)}
      {subtitle && (
        <div class="sous-titre" role="status" data-testid="sous-titre">
          {subtitle}
        </div>
      )}
      {warning && (
        <div class="alerte" role="alert">
          <span>{warning}</span>
          <button type="button" onClick={() => setWarning(null)} aria-label="Fermer">
            ×
          </button>
        </div>
      )}
    </AppContext.Provider>
  );
}

/** Écarte les écrans impossibles : pas de lecteur, ou leçon réservée à la version complète. */
function guard(state: AppState, profile: ReturnType<typeof activeProfile>): Route {
  const route = state.route;
  if (!CHILD_ROUTES.has(route.name)) return route;
  if (!profile) return { name: 'accueil' };
  if (route.name === 'seance' && route.kind === 'lecon') {
    const l = LESSONS[route.lesson - 1];
    if (l && needsFullVersion(state.save, profile, l)) return { name: 'carte' };
  }
  return route;
}

function screen(route: Route): JSX.Element {
  switch (route.name) {
    case 'accueil':
      return <Accueil />;
    case 'carte':
      return <Carte />;
    case 'seance':
      return <Seance key={`${route.kind}-${route.lesson}`} kind={route.kind} lessonN={route.lesson} />;
    case 'bibliotheque':
      return <Bibliotheque />;
    case 'histoire':
      return <Histoire key={route.id} id={route.id} />;
    case 'album':
      return <Album />;
    case 'diplomes':
      return <Diplomes key={route.open ?? 'liste'} open={route.open} />;
    case 'parent':
      return <Parent key={route.tab ?? 'defaut'} tab={route.tab} />;
  }
}
