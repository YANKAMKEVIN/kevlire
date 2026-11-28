/**
 * Construction des séances : une leçon (nouveau son) ou une révision
 * (éléments fragiles ou à revoir, choisis par la maîtrise).
 */
import { grapheme as getGrapheme } from '../content/graphemes';
import { LESSONS, type Lesson } from '../content/lessons';
import { ILLUSTRATED } from '../content/lexicon';
import {
  type Exercise,
  lessonSyllables,
  makeConstruis,
  makeEcouteMot,
  makeEntendre,
  makeFusion,
  makeLisMot,
  makeTrouveLettre,
  readableWords,
  syllablePairs,
  wordHasGrapheme,
  wordSyllables,
} from './exercises';
import { choiceCount, dueItems, itemKey, statOf, weakestItems, type ItemKey, type MasteryMap } from './mastery';
import { sample, type Rng } from './rng';

export interface Session {
  readonly kind: 'lecon' | 'revision';
  readonly lesson: number;
  readonly exercises: readonly Exercise[];
}

const TARGET_LENGTH = 10;

function choicesFor(m: MasteryMap, key: ItemKey, n: number): number {
  return choiceCount(statOf(m, key), n);
}

export function buildLessonSession(lesson: Lesson, mastery: MasteryMap, rng: Rng): Session {
  const n = lesson.n;
  const ex: Exercise[] = [];
  const news = lesson.graphemes;

  for (const g of news) ex.push({ type: 'decouverte', grapheme: g });

  // 1. Entendre et reconnaître le son.
  for (const g of news) {
    const gk = itemKey('g', g);
    const c = choicesFor(mastery, gk, n);
    ex.push(makeEntendre(rng, g, c, new Set([getGrapheme(g).cue])));
    ex.push(makeTrouveLettre(rng, g, n, c, statOf(mastery, gk).box >= 2));
  }

  // 2. Fusion syllabique (dès qu'il y a consonne + voyelle).
  const syllables = sample(rng, lessonSyllables(n, news), news.length > 1 ? 4 : 3);
  for (const s of syllables) ex.push(makeFusion(rng, s, n, choicesFor(mastery, itemKey('s', s.text), n)));

  // 3. Lecture de mots contenant le nouveau son, sinon mots déjà lisibles.
  const readable = readableWords(n);
  const withNew = readable.filter((w) => news.some((g) => wordHasGrapheme(w, g)));
  const words = [...sample(rng, withNew, 3), ...sample(rng, readable.filter((w) => !withNew.includes(w)), 2)].slice(0, 3);
  words.forEach((w, i) => {
    const c = choicesFor(mastery, itemKey('w', w.id), n);
    if (i === 0) ex.push(makeLisMot(rng, w, n, c));
    else if (i === 1 && wordSyllables(w.id).length >= 2) ex.push(makeConstruis(rng, w, n, statOf(mastery, itemKey('w', w.id)).box >= 2));
    else ex.push(makeEcouteMot(rng, w, n, c));
  });

  // 4. Révision : un ou deux sons plus anciens et fragiles.
  if (n > 1) {
    const prev = weakestItems(mastery, ['g'], 2).map((k) => k.slice(2)).filter((g) => !news.includes(g));
    const fallback = LESSONS.filter((l) => l.n < n).flatMap((l) => l.graphemes);
    const toReview = prev.length > 0 ? prev : sample(rng, fallback, 1);
    for (const g of toReview.slice(0, Math.max(1, TARGET_LENGTH - ex.length))) {
      ex.push(makeTrouveLettre(rng, g, n, choicesFor(mastery, itemKey('g', g), n), true));
    }
  }

  // Pour les premières voyelles, on complète par des jeux d'écoute.
  while (ex.length < 7) {
    const g = rng.pick(news);
    ex.push(makeEntendre(rng, g, choicesFor(mastery, itemKey('g', g), n)));
  }

  return { kind: 'lecon', lesson: n, exercises: ex };
}

/** Révision adaptative : les éléments dus ou fragiles parmi tout ce qui est appris. */
export function buildReviewSession(maxLesson: number, mastery: MasteryMap, rng: Rng, day: number): Session {
  const n = Math.max(1, maxLesson);
  const due = dueItems(mastery, day);
  const weak = weakestItems(mastery, ['g', 's', 'w'], TARGET_LENGTH);
  const keys = [...new Set([...due, ...weak])].slice(0, TARGET_LENGTH);
  const ex: Exercise[] = [];
  const readable = new Set(readableWords(n).map((w) => w.id));
  const pairs = new Map(syllablePairs(n).map((p) => [p.text, p]));
  for (const key of keys) {
    const id = key.slice(2);
    const c = choicesFor(mastery, key, n);
    if (key.startsWith('g:')) {
      ex.push(rng.next() < 0.5 ? makeTrouveLettre(rng, id, n, c, true) : makeEntendre(rng, id, c));
    } else if (key.startsWith('s:')) {
      const pair = pairs.get(id);
      if (pair) ex.push(makeFusion(rng, pair, n, c));
    } else if (readable.has(id)) {
      const w = ILLUSTRATED.find((e) => e.id === id)!;
      ex.push(rng.next() < 0.5 ? makeLisMot(rng, w, n, c) : makeEcouteMot(rng, w, n, c));
    }
  }
  // Rien à réviser ? On pioche dans tout ce qui est connu.
  const known = LESSONS.filter((l) => l.n <= n).flatMap((l) => l.graphemes);
  while (ex.length < 6) {
    const g = rng.pick(known);
    ex.push(makeTrouveLettre(rng, g, n, 3, true));
  }
  return { kind: 'revision', lesson: n, exercises: rng.shuffle(ex) };
}

export interface LessonOutcome {
  readonly scored: number;
  readonly firstTry: number;
  readonly stars: 1 | 2 | 3;
}

export function scoreSession(results: readonly { readonly scored: boolean; readonly firstTry: boolean }[]): LessonOutcome {
  const scored = results.filter((r) => r.scored);
  const firstTry = scored.filter((r) => r.firstTry).length;
  const ratio = scored.length === 0 ? 1 : firstTry / scored.length;
  const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1;
  return { scored: scored.length, firstTry, stars };
}
