/**
 * Lecture / écriture de la sauvegarde dans le stockage local, avec :
 *  - une enveloppe { version, somme de contrôle, date } ;
 *  - une copie de secours de la dernière sauvegarde valide ;
 *  - des migrations et une validation réparatrice ;
 *  - export / import en fichier JSON pour l'espace parent.
 */
import { migrate } from './migrations';
import { emptySave, type SaveData } from './schema';
import { validateSave } from './validate';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const MAIN_KEY = 'plume.save';
export const BACKUP_KEY = 'plume.save.backup';

interface Envelope {
  readonly app: 'plume';
  readonly sum: string;
  readonly savedAt: string;
  readonly data: unknown;
}

/** Empreinte FNV-1a 32 bits (détecte les écritures tronquées ou modifiées). */
export function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function serialize(save: SaveData, now = new Date()): string {
  const data = JSON.stringify(save);
  return JSON.stringify({ app: 'plume', sum: checksum(data), savedAt: now.toISOString(), data: JSON.parse(data) });
}

export type LoadSource = 'main' | 'backup' | 'empty';
export interface LoadResult {
  readonly save: SaveData;
  readonly source: LoadSource;
  /** Vrai si une sauvegarde existait mais était abîmée. */
  readonly recovered: boolean;
}

/** Décode une enveloppe (ou un JSON brut d'export ancien). */
export function decode(text: string | null): SaveData | null {
  if (!text) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    let data: unknown = parsed;
    if (typeof parsed === 'object' && parsed !== null && (parsed as Envelope).app === 'plume') {
      const env = parsed as Envelope;
      if (checksum(JSON.stringify(env.data)) !== env.sum) return null;
      data = env.data;
    }
    return validateSave(migrate(data));
  } catch {
    return null;
  }
}

export function load(store: KeyValueStore): LoadResult {
  let mainRaw: string | null = null;
  let backupRaw: string | null = null;
  try {
    mainRaw = store.getItem(MAIN_KEY);
    backupRaw = store.getItem(BACKUP_KEY);
  } catch {
    return { save: emptySave(), source: 'empty', recovered: false };
  }
  const main = decode(mainRaw);
  if (main) return { save: main, source: 'main', recovered: false };
  const backup = decode(backupRaw);
  if (backup) return { save: backup, source: 'backup', recovered: mainRaw !== null };
  return { save: emptySave(), source: 'empty', recovered: mainRaw !== null || backupRaw !== null };
}

export type SaveResult = 'ok' | 'quota' | 'error';

export function persist(store: KeyValueStore, save: SaveData, now = new Date()): SaveResult {
  try {
    const text = serialize(save, now);
    const previous = store.getItem(MAIN_KEY);
    // La sauvegarde précédente devient la copie de secours si elle est saine.
    if (previous && decode(previous)) store.setItem(BACKUP_KEY, previous);
    store.setItem(MAIN_KEY, text);
    return 'ok';
  } catch (e) {
    const name = e instanceof Error ? e.name : '';
    return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' ? 'quota' : 'error';
  }
}

/** Mémoire de secours quand le stockage du navigateur est indisponible. */
export function memoryStore(): KeyValueStore {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

export function browserStore(): KeyValueStore {
  try {
    const ls = globalThis.localStorage;
    const probe = '__plume_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return memoryStore();
  }
}
