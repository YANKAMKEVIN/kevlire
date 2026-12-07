/**
 * Validation « réparatrice » : on garde tout ce qui est valide et on remplace
 * le reste par des valeurs par défaut, pour ne jamais perdre une progression
 * entière à cause d'un champ abîmé.
 */
import type { ItemStat, MasteryMap } from '../domain/mastery';
import {
  AVATARS,
  DEFAULT_SETTINGS,
  SAVE_VERSION,
  type AvatarId,
  type LessonRecord,
  type Licence,
  type Profile,
  type ProfileSettings,
  type SaveData,
} from './schema';

type Unknown = Record<string, unknown>;

const isObj = (v: unknown): v is Unknown => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, def: number, min = -Infinity, max = Infinity): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
const int = (v: unknown, def: number, min = -Infinity, max = Infinity): number => Math.round(num(v, def, min, max));
const str = (v: unknown, def: string, maxLen = 40): string => (typeof v === 'string' ? v.slice(0, maxLen) : def);
const bool = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);

function record<T>(v: unknown, item: (x: unknown) => T | null, maxKeys = 5000): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isObj(v)) return out;
  for (const [k, x] of Object.entries(v).slice(0, maxKeys)) {
    if (k.length > 60 || k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const parsed = item(x);
    if (parsed !== null) out[k] = parsed;
  }
  return out;
}

function itemStat(v: unknown): ItemStat | null {
  if (!isObj(v)) return null;
  const seen = int(v.seen, 0, 0);
  return {
    box: int(v.box, 0, 0, 5),
    seen,
    correct: int(v.correct, 0, 0, seen),
    lastDay: int(v.lastDay, 0, 0),
  };
}

function lessonRecord(v: unknown): LessonRecord | null {
  if (!isObj(v)) return null;
  return {
    bestStars: int(v.bestStars, 0, 0, 3) as LessonRecord['bestStars'],
    times: int(v.times, 1, 0),
    lastDay: int(v.lastDay, 0, 0),
  };
}

function settings(v: unknown): ProfileSettings {
  if (!isObj(v)) return DEFAULT_SETTINGS;
  return {
    speechRate: num(v.speechRate, DEFAULT_SETTINGS.speechRate, 0.6, 1.2),
    letterStyle: v.letterStyle === 'capitales' ? 'capitales' : 'script',
    sfx: bool(v.sfx, DEFAULT_SETTINGS.sfx),
    dailyGoal: int(v.dailyGoal, DEFAULT_SETTINGS.dailyGoal, 5, 30),
    greyMute: bool(v.greyMute, DEFAULT_SETTINGS.greyMute),
  };
}

export function profile(v: unknown): Profile | null {
  if (!isObj(v) || typeof v.id !== 'string' || v.id.length === 0) return null;
  const avatar = AVATARS.includes(v.avatar as AvatarId) ? (v.avatar as AvatarId) : 'lapin';
  return {
    id: str(v.id, '', 40),
    name: str(v.name, 'Lecteur', 20).trim() || 'Lecteur',
    avatar,
    createdDay: int(v.createdDay, 0, 0),
    lessons: record(v.lessons, lessonRecord, 200),
    mastery: record(v.mastery, itemStat) as MasteryMap,
    stickers: Array.isArray(v.stickers)
      ? [...new Set(v.stickers.filter((s): s is string => typeof s === 'string' && s.length <= 40))].slice(0, 500)
      : [],
    stories: record(v.stories, (x) => (typeof x === 'number' && x >= 0 ? Math.round(x) : null), 200),
    practice: record(v.practice, (x) => (typeof x === 'number' && x >= 0 ? Math.min(86_400, Math.round(x)) : null), 3000),
    settings: settings(v.settings),
  };
}

/**
 * La signature d'un code est vérifiée au moment de l'activation ; ici on ne
 * garde qu'une licence bien formée.
 */
export function licence(v: unknown): Licence | null {
  if (!isObj(v)) return null;
  const day = int(v.day, 0, 0);
  if (v.source === 'play') return { source: 'play', day };
  if (v.source === 'code' && typeof v.code === 'string' && /^PLUME(-[0-9A-HJKMNP-TV-Z]{1,5}){23}$/.test(v.code)) {
    return { source: 'code', code: v.code, serial: int(v.serial, 0, 0, 0xffffffff), day };
  }
  return null;
}

/** Valide une sauvegarde déjà migrée à la version courante. */
export function validateSave(v: unknown): SaveData | null {
  if (!isObj(v) || v.version !== SAVE_VERSION || !Array.isArray(v.profiles)) return null;
  const profiles: Profile[] = [];
  const ids = new Set<string>();
  for (const raw of v.profiles.slice(0, 8)) {
    const p = profile(raw);
    if (p && !ids.has(p.id)) {
      ids.add(p.id);
      profiles.push(p);
    }
  }
  const activeId = typeof v.activeId === 'string' && ids.has(v.activeId) ? v.activeId : (profiles[0]?.id ?? null);
  return {
    version: SAVE_VERSION,
    profiles,
    activeId,
    voiceURI: typeof v.voiceURI === 'string' ? v.voiceURI.slice(0, 200) : null,
    licence: licence(v.licence),
  };
}
