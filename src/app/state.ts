/**
 * État global de l'appli : sauvegarde + navigation, via un réducteur pur.
 */
import type { Licence, Profile, SaveData } from '../save/schema';
import type { WorldId } from '../content/lessons';

export type Route =
  | { readonly name: 'accueil' }
  | { readonly name: 'carte' }
  | { readonly name: 'seance'; readonly kind: 'lecon' | 'revision'; readonly lesson: number }
  | { readonly name: 'bibliotheque' }
  | { readonly name: 'histoire'; readonly id: string }
  | { readonly name: 'album' }
  | { readonly name: 'diplomes'; readonly open?: WorldId }
  | { readonly name: 'parent'; readonly tab?: 'complet' };

export interface AppState {
  readonly save: SaveData;
  readonly route: Route;
}

export type Action =
  | { readonly type: 'naviguer'; readonly route: Route }
  | { readonly type: 'profil'; readonly profile: Profile }
  | { readonly type: 'ajouter-profil'; readonly profile: Profile }
  | { readonly type: 'supprimer-profil'; readonly id: string }
  | { readonly type: 'choisir-profil'; readonly id: string }
  | { readonly type: 'voix'; readonly uri: string | null }
  | { readonly type: 'licence'; readonly licence: Licence }
  | { readonly type: 'remplacer'; readonly save: SaveData };

export function activeProfile(s: SaveData): Profile | null {
  return s.profiles.find((p) => p.id === s.activeId) ?? null;
}

export function reducer(state: AppState, action: Action): AppState {
  const save = state.save;
  switch (action.type) {
    case 'naviguer':
      return { ...state, route: action.route };
    case 'profil':
      return {
        ...state,
        save: { ...save, profiles: save.profiles.map((p) => (p.id === action.profile.id ? action.profile : p)) },
      };
    case 'ajouter-profil':
      return {
        ...state,
        save: { ...save, profiles: [...save.profiles, action.profile], activeId: action.profile.id },
      };
    case 'supprimer-profil': {
      const profiles = save.profiles.filter((p) => p.id !== action.id);
      const activeId = save.activeId === action.id ? (profiles[0]?.id ?? null) : save.activeId;
      return { ...state, save: { ...save, profiles, activeId } };
    }
    case 'choisir-profil':
      return save.profiles.some((p) => p.id === action.id)
        ? { ...state, save: { ...save, activeId: action.id }, route: { name: 'carte' } }
        : state;
    case 'voix':
      return { ...state, save: { ...save, voiceURI: action.uri } };
    case 'licence':
      // Une licence déjà acquise n'est jamais écrasée.
      return save.licence ? state : { ...state, save: { ...save, licence: action.licence } };
    case 'remplacer':
      // Importer une ancienne sauvegarde ne fait pas perdre l'achat fait sur cet appareil.
      return { save: { ...action.save, licence: action.save.licence ?? save.licence }, route: { name: 'accueil' } };
  }
}
