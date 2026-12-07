import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { Speaker } from '../audio/speech';
import type { Shop } from '../shop/shop';
import type { Profile } from '../save/schema';
import type { Action, AppState, Route } from './state';

export interface AppContextValue {
  readonly state: AppState;
  readonly dispatch: (a: Action) => void;
  readonly speaker: Speaker;
  readonly shop: Shop;
  /** Jour courant (injectable pour les tests). */
  readonly today: () => number;
  readonly go: (r: Route) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const v = useContext(AppContext);
  if (!v) throw new Error('AppContext manquant');
  return v;
}

/** Le profil actif (les écrans enfant ne s'affichent que s'il existe). */
export function useProfile(): [Profile, (p: Profile) => void] {
  const { state, dispatch } = useApp();
  const p = state.save.profiles.find((x) => x.id === state.save.activeId);
  if (!p) throw new Error('Aucun profil actif');
  return [p, (profile) => dispatch({ type: 'profil', profile })];
}
