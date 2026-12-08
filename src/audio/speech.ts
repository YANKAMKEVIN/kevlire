/**
 * La voix de Plume : synthèse vocale du navigateur, en français (ou moteur natif du
 * téléphone dans l'appli Android, dont la WebView n'a pas de synthèse vocale).
 * Tout passe par une file d'attente pour ne jamais superposer deux phrases,
 * et l'appli fonctionne sans voix (sous-titres) si aucune n'est disponible.
 */
export interface SpeechOptions {
  readonly rate?: number;
  /** Plus lent et plus aigu pour un son isolé. */
  readonly sound?: boolean;
}

import { EMPTY_BANK, htmlAudioPlayer, type ClipBank, type ClipPlayer } from './clips';

/** Moteur de synthèse natif (appli Android : moteur TTS du téléphone, voir src/native/voix.ts). */
export interface NativeVoice {
  /** Se résout quand la phrase est dite (ou abandonnée). */
  speak(text: string, rate: number, pitch: number): Promise<void>;
  stop(): void;
}

export interface Speaker {
  say(text: string, opts?: SpeechOptions): Promise<void>;
  cancel(): void;
  readonly available: boolean;
  voices(): SpeechSynthesisVoice[];
  setVoice(uri: string | null): void;
  setRate(rate: number): void;
  /** Voix enregistrée : les phrases présentes sont jouées à la place de la synthèse. */
  setClips(bank: ClipBank): void;
  /** Nombre de phrases enregistrées disponibles. */
  readonly recorded: number;
  /** Dernier texte prononcé (affiché en sous-titre). */
  onSpeak(listener: (text: string) => void): () => void;
}

const FRENCH = /^fr(-|_|$)/i;

/** Classement des voix : français de France, puis voix « naturelles » / premium. */
export function rankVoice(v: Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'localService'>): number {
  if (!FRENCH.test(v.lang)) return -1;
  let score = 10;
  if (/fr[-_]FR/i.test(v.lang)) score += 5;
  if (/natural|premium|enhanced|neural|amélioré/i.test(v.name)) score += 8;
  if (/google/i.test(v.name)) score += 4;
  if (/amélie|thomas|audrey|aurélie|marie|denise|henri/i.test(v.name)) score += 2;
  if (v.localService) score += 1;
  return score;
}

export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  preferred: string | null,
): SpeechSynthesisVoice | null {
  const chosen = preferred ? voices.find((v) => v.voiceURI === preferred) : undefined;
  if (chosen) return chosen;
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const v of voices) {
    const s = rankVoice(v);
    if (s > bestScore) {
      best = v;
      bestScore = s;
    }
  }
  return bestScore >= 0 ? best : null;
}

export function createSpeaker(
  synth: SpeechSynthesis | undefined = globalThis.speechSynthesis,
  player: ClipPlayer = htmlAudioPlayer,
  native?: NativeVoice,
): Speaker {
  const listeners = new Set<(t: string) => void>();
  let clips: ClipBank = EMPTY_BANK;
  let playing: { stop(): void } | null = null;
  let preferred: string | null = null;
  let rate = 0.85;
  let chain: Promise<void> = Promise.resolve();
  let generation = 0;

  const voices = (): SpeechSynthesisVoice[] => {
    try {
      return synth ? synth.getVoices().filter((v) => FRENCH.test(v.lang)) : [];
    } catch {
      return [];
    }
  };

  const speakNow = async (text: string, opts: SpeechOptions): Promise<void> => {
    const url = clips.url(text);
    if (url) {
      listeners.forEach((l) => l(text));
      const playback = player(url, opts.rate ?? rate);
      playing = playback;
      const ok = await playback.done;
      if (playing === playback) playing = null;
      if (ok) return;
    }
    return synthesize(text, opts, url === undefined);
  };

  const synthesize = (text: string, opts: SpeechOptions, notify: boolean): Promise<void> =>
    new Promise((resolve) => {
      if (notify) listeners.forEach((l) => l(text));
      const r = (opts.rate ?? rate) * (opts.sound ? 0.8 : 1);
      const pitch = opts.sound ? 1.15 : 1.05;
      if (native) {
        let done = false;
        const finish = (): void => {
          if (done) return;
          done = true;
          resolve();
        };
        native.speak(text, r, pitch).then(finish, finish);
        // Garde-fou : un moteur natif muet ne doit jamais bloquer la séance.
        setTimeout(finish, 2500 + text.length * 220);
        return;
      }
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
        // Sans voix : on laisse le temps de lire le sous-titre.
        setTimeout(resolve, Math.min(1800, 400 + text.length * 60));
        return;
      }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      const voice = pickVoice(synth.getVoices(), preferred);
      if (voice) u.voice = voice;
      u.rate = r;
      u.pitch = pitch;
      let done = false;
      const finish = (): void => {
        if (done) return;
        done = true;
        resolve();
      };
      u.onend = finish;
      u.onerror = finish;
      // Certains navigateurs n'émettent jamais « end » : garde-fou.
      setTimeout(finish, 1500 + text.length * 180);
      synth.speak(u);
    });

  return {
    get available() {
      return clips.size > 0 || native !== undefined || voices().length > 0;
    },
    get recorded() {
      return clips.size;
    },
    setClips(bank) {
      clips = bank;
    },
    voices,
    setVoice(uri) {
      preferred = uri;
    },
    setRate(r) {
      rate = Math.min(1.2, Math.max(0.6, r));
    },
    say(text, opts = {}) {
      const gen = generation;
      chain = chain.then(() => (gen === generation ? speakNow(text, opts) : undefined));
      return chain;
    },
    cancel() {
      generation++;
      chain = Promise.resolve();
      playing?.stop();
      playing = null;
      native?.stop();
      try {
        synth?.cancel();
      } catch {
        /* rien */
      }
    },
    onSpeak(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}
