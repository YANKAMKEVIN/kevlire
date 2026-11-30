/**
 * Voix enregistrée : des fichiers audio (voix humaine) remplacent la synthèse
 * vocale phrase par phrase. Chaque phrase a une clé stable tirée de son texte ;
 * le fichier `public/voix/<clé>.<ext>` est listé dans `voix/manifest.json`
 * (généré au build par `scripts/voix-manifest.mjs`). Une phrase sans fichier
 * reste dite par la synthèse : on peut enregistrer petit à petit.
 */
export const CLIP_EXTENSIONS = ['m4a', 'mp3', 'ogg', 'wav', 'webm'] as const;

function fnv4(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36).padStart(4, '0').slice(-4);
}

/**
 * Clé de fichier d'une phrase : sans accents ni ponctuation. Quand la phrase
 * contient des lettres accentuées, une courte empreinte est ajoutée pour que
 * « é » et « è » (sons différents) n'aient pas le même fichier.
 */
export function clipKey(text: string): string {
  const lower = text.toLowerCase();
  const base = lower
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  const letters = lower.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '');
  return /[^a-z0-9]/.test(letters) ? `${base}-${fnv4(letters)}` : base;
}

export interface ClipBank {
  /** Adresse du fichier de la phrase, s'il a été enregistré. */
  url(text: string): string | undefined;
  readonly size: number;
}

export const EMPTY_BANK: ClipBank = { url: () => undefined, size: 0 };

export interface Manifest {
  readonly version: 1;
  /** clé → nom de fichier. */
  readonly clips: Readonly<Record<string, string>>;
}

export function parseManifest(v: unknown): Manifest | null {
  if (typeof v !== 'object' || v === null) return null;
  const m = v as { version?: unknown; clips?: unknown };
  if (m.version !== 1 || typeof m.clips !== 'object' || m.clips === null) return null;
  const clips: Record<string, string> = {};
  for (const [k, f] of Object.entries(m.clips as Record<string, unknown>)) {
    if (typeof f === 'string' && /^[a-z0-9-]{1,80}$/.test(k) && /^[a-z0-9-]{1,80}\.[a-z0-9]{2,4}$/.test(f)) clips[k] = f;
  }
  return { version: 1, clips };
}

export function clipBank(manifest: Manifest, base: string): ClipBank {
  const dir = `${base.replace(/\/?$/, '/')}voix/`;
  const keys = new Map(Object.entries(manifest.clips));
  return {
    size: keys.size,
    url(text) {
      const f = keys.get(clipKey(text));
      return f ? dir + f : undefined;
    },
  };
}

/** Charge le manifeste ; en cas d'absence ou d'erreur, banque vide. */
export async function loadClipBank(base: string, fetchFn: typeof fetch = fetch): Promise<ClipBank> {
  try {
    const res = await fetchFn(`${base.replace(/\/?$/, '/')}voix/manifest.json`, { cache: 'no-cache' });
    if (!res.ok) return EMPTY_BANK;
    const m = parseManifest(await res.json());
    return m && Object.keys(m.clips).length > 0 ? clipBank(m, base) : EMPTY_BANK;
  } catch {
    return EMPTY_BANK;
  }
}

/** Lecture d'un fichier : `done` vaut false s'il n'a pas pu être lu (repli sur la synthèse). */
export interface ClipPlayback {
  readonly done: Promise<boolean>;
  stop(): void;
}
export type ClipPlayer = (url: string, rate: number) => ClipPlayback;

export const htmlAudioPlayer: ClipPlayer = (url, rate) => {
  let audio: HTMLAudioElement | null = null;
  let finish: (ok: boolean) => void = () => undefined;
  const done = new Promise<boolean>((resolve) => {
    let settled = false;
    finish = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    try {
      audio = new Audio(url);
      audio.playbackRate = Math.min(1.15, Math.max(0.8, rate / 0.85));
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.play().catch(() => finish(false));
      setTimeout(() => finish(true), 12_000);
    } catch {
      finish(false);
    }
  });
  return {
    done,
    stop() {
      audio?.pause();
      finish(true);
    },
  };
};
