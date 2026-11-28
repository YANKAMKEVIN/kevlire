/**
 * Les types d'exercices et leurs générateurs (fonctions pures).
 */
import { GRAPHEMES, grapheme as getGrapheme, type Grapheme } from '../content/graphemes';
import { knownGraphemes } from '../content/lessons';
import { ILLUSTRATED, type LexiconEntry } from '../content/lexicon';
import { graphemesOf, syllableTexts } from '../content/parse';
import { itemKey, type ItemKey } from './mastery';
import { sample, type Rng } from './rng';
import { parsedEntry, wordLesson } from './text';

export type Exercise =
  /** Présentation d'un son : lettre, son, mot repère. */
  | { readonly type: 'decouverte'; readonly grapheme: string }
  /** « Touche l'image où tu entends [son] ». */
  | { readonly type: 'entendre'; readonly grapheme: string; readonly answer: string; readonly options: readonly string[] }
  /** On entend un son, on touche la bonne lettre. */
  | { readonly type: 'trouve-lettre'; readonly grapheme: string; readonly options: readonly string[] }
  /** Deux lettres glissent l'une vers l'autre, puis on touche la syllabe entendue. */
  | {
      readonly type: 'fusion';
      readonly consonant: string;
      readonly vowel: string;
      readonly syllable: string;
      readonly options: readonly string[];
    }
  /** On lit un mot, on touche la bonne image. */
  | { readonly type: 'lis-mot'; readonly word: string; readonly options: readonly string[] }
  /** On entend un mot, on remet les syllabes dans l'ordre. */
  | { readonly type: 'construis'; readonly word: string; readonly tiles: readonly string[] }
  /** On entend un mot, on touche le mot écrit. */
  | { readonly type: 'ecoute-mot'; readonly word: string; readonly options: readonly string[] };

export type ExerciseType = Exercise['type'];

/** L'élément de maîtrise évalué par un exercice (aucun pour la découverte). */
export function exerciseItem(ex: Exercise): ItemKey | null {
  switch (ex.type) {
    case 'decouverte':
      return null;
    case 'entendre':
    case 'trouve-lettre':
      return itemKey('g', ex.grapheme);
    case 'fusion':
      return itemKey('s', ex.syllable);
    case 'lis-mot':
    case 'construis':
    case 'ecoute-mot':
      return itemKey('w', ex.word);
  }
}

/** La bonne réponse attendue (pour les tests et le parcours automatisé). */
export function correctAnswer(ex: Exercise): string {
  switch (ex.type) {
    case 'decouverte':
      return '';
    case 'entendre':
      return ex.answer;
    case 'trouve-lettre':
      return ex.grapheme;
    case 'fusion':
      return ex.syllable;
    case 'lis-mot':
    case 'ecoute-mot':
      return ex.word;
    case 'construis':
      return wordSyllables(ex.word).join('|');
  }
}

const WORD_BY_ID = new Map(ILLUSTRATED.map((e) => [e.id, e]));
export function illustratedWord(id: string): LexiconEntry {
  const w = WORD_BY_ID.get(id);
  if (!w) throw new Error(`Mot illustré inconnu : ${id}`);
  return w;
}

export function wordSyllables(id: string): string[] {
  return syllableTexts(parsedEntry(illustratedWord(id)));
}

export function wordHasGrapheme(entry: LexiconEntry, g: string): boolean {
  return graphemesOf(parsedEntry(entry)).includes(g);
}

/** Graphèmes qui font le même son (è, ê, ai ; au, eau ; o…) : à ne pas opposer. */
function sameSound(a: Grapheme, b: Grapheme): boolean {
  return a.say === b.say;
}

/** Mots illustrés lisibles à la leçon n, du plus récent au plus ancien. */
export function readableWords(n: number): LexiconEntry[] {
  return ILLUSTRATED.filter((e) => wordLesson(e) <= n).sort((a, b) => wordLesson(b) - wordLesson(a));
}

export function makeEntendre(rng: Rng, g: string, choices: number, exclude: ReadonlySet<string> = new Set()): Exercise {
  const target = getGrapheme(g);
  const homophones = GRAPHEMES.filter((x) => sameSound(x, target)).map((x) => x.id);
  const withSound = ILLUSTRATED.filter((e) => wordHasGrapheme(e, g) && !exclude.has(e.id));
  const without = ILLUSTRATED.filter((e) => !homophones.some((h) => wordHasGrapheme(e, h)));
  const answer = rng.pick(withSound.length > 0 ? withSound : ILLUSTRATED.filter((e) => wordHasGrapheme(e, g)));
  const distractors = sample(rng, without, choices - 1).map((e) => e.id);
  return { type: 'entendre', grapheme: g, answer: answer.id, options: rng.shuffle([answer.id, ...distractors]) };
}

export function makeTrouveLettre(rng: Rng, g: string, n: number, choices: number, hard: boolean): Exercise {
  const target = getGrapheme(g);
  const known = [...knownGraphemes(Math.max(n, 3))].filter((x) => x !== g && !sameSound(getGrapheme(x), target));
  const confusable = hard ? target.confusable.filter((c) => known.includes(c)) : [];
  const pool = known.filter((x) => !confusable.includes(x));
  const fallback = GRAPHEMES.map((x) => x.id).filter((x) => x !== g && !sameSound(getGrapheme(x), target));
  let distractors = [...confusable.slice(0, choices - 1), ...sample(rng, pool, choices - 1)].slice(0, choices - 1);
  if (distractors.length < choices - 1) distractors = [...distractors, ...sample(rng, fallback.filter((x) => !distractors.includes(x)), choices - 1 - distractors.length)];
  return { type: 'trouve-lettre', grapheme: g, options: rng.shuffle([g, ...distractors]) };
}

const SOFT_BEFORE = new Set(['e', 'é', 'è', 'ê', 'i']);
const SYLLABLE_VOWELS = new Set(['a', 'i', 'o', 'u', 'e', 'é', 'è', 'ou', 'on', 'an', 'oi', 'in', 'eu', 'au', 'eau', 'ai']);

export interface SyllablePair {
  readonly consonant: string;
  readonly vowel: string;
  readonly text: string;
}

/** Syllabes consonne + voyelle lisibles à la leçon n. */
export function syllablePairs(n: number): SyllablePair[] {
  const known = knownGraphemes(n);
  const consonants = GRAPHEMES.filter((x) => x.kind === 'consonne' && known.has(x.id));
  const vowels = GRAPHEMES.filter((x) => SYLLABLE_VOWELS.has(x.id) && known.has(x.id));
  const out: SyllablePair[] = [];
  for (const c of consonants)
    for (const v of vowels) {
      if ((c.id === 'c' || c.id === 'g') && SOFT_BEFORE.has(v.id)) continue;
      out.push({ consonant: c.id, vowel: v.id, text: c.id + v.id });
    }
  return out;
}

/** Syllabes qui font travailler le(s) graphème(s) nouveau(x) de la leçon. */
export function lessonSyllables(n: number, graphemes: readonly string[]): SyllablePair[] {
  return syllablePairs(n).filter((p) => graphemes.includes(p.consonant) || graphemes.includes(p.vowel));
}

export function makeFusion(rng: Rng, pair: SyllablePair, n: number, choices: number): Exercise {
  const all = syllablePairs(n).filter((p) => p.text !== pair.text);
  const close = all.filter((p) => p.consonant === pair.consonant || p.vowel === pair.vowel);
  const distractors = sample(rng, close.length >= choices - 1 ? close : all, choices - 1).map((p) => p.text);
  return {
    type: 'fusion',
    consonant: pair.consonant,
    vowel: pair.vowel,
    syllable: pair.text,
    options: rng.shuffle([pair.text, ...distractors]),
  };
}

function wordDistractors(rng: Rng, word: LexiconEntry, pool: readonly LexiconEntry[], count: number): string[] {
  const first = graphemesOf(parsedEntry(word))[0];
  const others = pool.filter((e) => e.id !== word.id && e.text !== word.text);
  // Distracteurs « proches » (même début) d'abord, pour obliger à lire tout le mot.
  const close = others.filter((e) => graphemesOf(parsedEntry(e))[0] === first);
  const picked = sample(rng, close, Math.min(1, count));
  const rest = sample(
    rng,
    others.filter((e) => !picked.includes(e)),
    count - picked.length,
  );
  return [...picked, ...rest].map((e) => e.id);
}

export function makeLisMot(rng: Rng, word: LexiconEntry, n: number, choices: number): Exercise {
  const pool = ILLUSTRATED.filter((e) => wordLesson(e) <= Math.max(n, 12));
  return { type: 'lis-mot', word: word.id, options: rng.shuffle([word.id, ...wordDistractors(rng, word, pool, choices - 1)]) };
}

export function makeEcouteMot(rng: Rng, word: LexiconEntry, n: number, choices: number): Exercise {
  const pool = readableWords(n);
  return { type: 'ecoute-mot', word: word.id, options: rng.shuffle([word.id, ...wordDistractors(rng, word, pool, choices - 1)]) };
}

export function makeConstruis(rng: Rng, word: LexiconEntry, n: number, withDistractor: boolean): Exercise {
  const syllables = syllableTexts(parsedEntry(word));
  let tiles = [...syllables];
  if (withDistractor) {
    const extra = syllablePairs(n)
      .map((p) => p.text)
      .filter((s) => !syllables.includes(s));
    if (extra.length > 0) tiles = [...tiles, rng.pick(extra)];
  }
  // On mélange jusqu'à obtenir un ordre différent de la solution (si possible).
  let shuffled = rng.shuffle(tiles);
  for (let i = 0; i < 5 && tiles.length > 1 && shuffled.join('|') === tiles.join('|'); i++) shuffled = rng.shuffle(tiles);
  return { type: 'construis', word: word.id, tiles: shuffled };
}
