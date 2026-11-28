/**
 * Petits bruitages synthétisés (Web Audio) : aucun fichier à télécharger.
 */
export type Sfx = 'tap' | 'bon' | 'oups' | 'etoile' | 'fanfare' | 'glisse';

type Note = readonly [freq: number, start: number, dur: number, type?: OscillatorType, gain?: number];

export const SFX_NOTES: Readonly<Record<Sfx, readonly Note[]>> = {
  tap: [[660, 0, 0.06, 'sine', 0.12]],
  bon: [
    [784, 0, 0.12, 'triangle'],
    [1047, 0.09, 0.22, 'triangle'],
  ],
  oups: [
    [330, 0, 0.12, 'sine', 0.15],
    [262, 0.1, 0.18, 'sine', 0.15],
  ],
  etoile: [
    [1319, 0, 0.1, 'sine', 0.15],
    [1568, 0.07, 0.1, 'sine', 0.15],
    [2093, 0.14, 0.25, 'sine', 0.15],
  ],
  fanfare: [
    [523, 0, 0.14, 'triangle'],
    [659, 0.12, 0.14, 'triangle'],
    [784, 0.24, 0.14, 'triangle'],
    [1047, 0.36, 0.45, 'triangle'],
    [784, 0.36, 0.45, 'sine', 0.1],
  ],
  glisse: [[440, 0, 0.18, 'sine', 0.1]],
};

let ctx: AudioContext | null = null;
let enabled = true;

export function setSfxEnabled(on: boolean): void {
  enabled = on;
}

export function playSfx(name: Sfx): void {
  if (!enabled) return;
  try {
    const AC = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    for (const [freq, start, dur, type = 'sine', gain = 0.18] of SFX_NOTES[name]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0 + start);
      if (name === 'glisse') osc.frequency.exponentialRampToValueAtTime(freq * 2, t0 + start + dur);
      g.gain.setValueAtTime(0.0001, t0 + start);
      g.gain.exponentialRampToValueAtTime(gain, t0 + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0 + start);
      osc.stop(t0 + start + dur + 0.02);
    }
  } catch {
    /* audio indisponible : silencieux */
  }
}
