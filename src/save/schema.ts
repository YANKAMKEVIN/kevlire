/**
 * Format de la sauvegarde (version courante) et valeurs par défaut.
 */
import type { MasteryMap } from '../domain/mastery';

export const SAVE_VERSION = 3;

/** Les avatars sont des illustrations du lexique. */
export type AvatarId = 'lapin' | 'chat' | 'ours' | 'lion' | 'tortue' | 'canard' | 'zebre' | 'dragon';
export const AVATARS: readonly AvatarId[] = ['lapin', 'chat', 'ours', 'lion', 'tortue', 'canard', 'zebre', 'dragon'];

export type LetterStyle = 'script' | 'capitales';

export interface LessonRecord {
  readonly bestStars: 0 | 1 | 2 | 3;
  readonly times: number;
  readonly lastDay: number;
}

export interface ProfileSettings {
  /** Vitesse de la voix (0.6 – 1.2). */
  readonly speechRate: number;
  readonly letterStyle: LetterStyle;
  readonly sfx: boolean;
  /** Objectif quotidien en minutes. */
  readonly dailyGoal: number;
  /** Afficher les lettres muettes en gris. */
  readonly greyMute: boolean;
}

export interface Profile {
  readonly id: string;
  readonly name: string;
  readonly avatar: AvatarId;
  readonly createdDay: number;
  /** Leçons terminées, par id. */
  readonly lessons: Readonly<Record<string, LessonRecord>>;
  readonly mastery: MasteryMap;
  /** Autocollants gagnés (ids d'illustrations), dans l'ordre d'obtention. */
  readonly stickers: readonly string[];
  /** Nombre de lectures de chaque histoire. */
  readonly stories: Readonly<Record<string, number>>;
  /** Secondes de pratique par jour. */
  readonly practice: Readonly<Record<string, number>>;
  readonly settings: ProfileSettings;
}

/** Preuve d'achat de la version complète (une par appareil, pour tous les lecteurs). */
export type Licence =
  | { readonly source: 'code'; readonly code: string; readonly serial: number; readonly day: number }
  | { readonly source: 'play'; readonly day: number };

export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  readonly profiles: readonly Profile[];
  readonly activeId: string | null;
  /** Voix choisie par le parent (identifiant navigateur). */
  readonly voiceURI: string | null;
  /** Version complète débloquée, ou null pour la version gratuite. */
  readonly licence: Licence | null;
}

export const DEFAULT_SETTINGS: ProfileSettings = {
  speechRate: 0.85,
  letterStyle: 'script',
  sfx: true,
  dailyGoal: 10,
  greyMute: true,
};

export function emptySave(): SaveData {
  return { version: SAVE_VERSION, profiles: [], activeId: null, voiceURI: null, licence: null };
}

export function newProfile(id: string, name: string, avatar: AvatarId, day: number): Profile {
  return {
    id,
    name,
    avatar,
    createdDay: day,
    lessons: {},
    mastery: {},
    stickers: [],
    stories: {},
    practice: {},
    settings: DEFAULT_SETTINGS,
  };
}
