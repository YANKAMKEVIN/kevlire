import { describe, expect, it } from 'vitest';
import { grapheme } from '../content/graphemes';
import { LESSONS } from '../content/lessons';
import { newProfile } from '../save/schema';
import {
  correctAnswer,
  exerciseItem,
  illustratedWord,
  lessonSyllables,
  makeConstruis,
  makeEntendre,
  makeTrouveLettre,
  syllablePairs,
  wordHasGrapheme,
  wordSyllables,
  type Exercise,
} from './exercises';
import {
  choiceCount,
  dayNumber,
  dueItems,
  emptyStat,
  isDue,
  masteryScore,
  record,
  statOf,
  weakestItems,
} from './mastery';
import {
  addPractice,
  applyAnswer,
  completeLesson,
  fragileGraphemes,
  lastCompleted,
  readStory,
  storiesAvailable,
  streak,
  suggestsReview,
  unlockedUpTo,
} from './progress';
import { createRng, sample } from './rng';
import { buildLessonSession, buildReviewSession, scoreSession } from './session';
import { decodabilityIssues, tokenize, wordLesson } from './text';

function options(ex: Exercise): readonly string[] {
  return 'options' in ex ? ex.options : 'tiles' in ex ? ex.tiles : [];
}

describe('rng', () => {
  it('est reproductible', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([a.next(), a.next(), a.int(10)]).toEqual([b.next(), b.next(), b.int(10)]);
  });
  it('mélange sans perdre d’éléments', () => {
    const r = createRng(1);
    expect(r.shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(sample(r, [1, 2, 3], 5)).toHaveLength(3);
  });
  it('refuse pick sur une liste vide', () => {
    expect(() => createRng(1).pick([])).toThrow();
  });
});

describe('maîtrise (Leitner)', () => {
  it('monte d’une boîte à chaque réussite, redescend en cas d’erreur', () => {
    let m = record({}, 'g:a', true, 10);
    m = record(m, 'g:a', true, 10);
    expect(statOf(m, 'g:a').box).toBe(2);
    m = record(m, 'g:a', false, 11);
    expect(statOf(m, 'g:a')).toEqual({ box: 1, seen: 3, correct: 2, lastDay: 11 });
  });
  it('plafonne à la boîte 5', () => {
    let m = {};
    for (let i = 0; i < 10; i++) m = record(m, 'g:a', true, i);
    expect(statOf(m, 'g:a').box).toBe(5);
  });
  it('programme les révisions de plus en plus espacées', () => {
    expect(isDue({ box: 2, seen: 2, correct: 2, lastDay: 10 }, 10)).toBe(false);
    expect(isDue({ box: 2, seen: 2, correct: 2, lastDay: 10 }, 11)).toBe(true);
    expect(isDue({ box: 5, seen: 9, correct: 9, lastDay: 10 }, 20)).toBe(false);
    expect(isDue(emptyStat(), 100)).toBe(false);
  });
  it('classe les éléments dus du plus fragile au plus solide', () => {
    const m = {
      'g:a': { box: 4, seen: 5, correct: 5, lastDay: 0 },
      'g:i': { box: 1, seen: 3, correct: 1, lastDay: 5 },
      'w:rat': { box: 2, seen: 2, correct: 2, lastDay: 1 },
    };
    expect(dueItems(m, 30)).toEqual(['g:i', 'w:rat', 'g:a']);
    expect(dueItems(m, 30, ['w'])).toEqual(['w:rat']);
    expect(weakestItems(m, ['g'], 1)).toEqual(['g:i']);
  });
  it('calcule un score entre 0 et 1', () => {
    expect(masteryScore(emptyStat())).toBe(0);
    expect(masteryScore({ box: 5, seen: 4, correct: 4, lastDay: 0 })).toBe(1);
  });
  it('commence avec peu de choix puis augmente', () => {
    expect(choiceCount(emptyStat(), 1)).toBe(2);
    expect(choiceCount(emptyStat(), 10)).toBe(3);
    expect(choiceCount({ box: 3, seen: 3, correct: 3, lastDay: 0 }, 10)).toBe(4);
  });
  it('compte les jours en heure locale', () => {
    expect(dayNumber(new Date(2026, 0, 2)) - dayNumber(new Date(2026, 0, 1))).toBe(1);
  });
});

describe('syllabes', () => {
  it('n’existent pas avant la première consonne', () => {
    expect(syllablePairs(6)).toEqual([]);
    expect(syllablePairs(7).map((p) => p.text)).toEqual(['la', 'li', 'lo', 'lu', 'le', 'lé']);
  });
  it('évitent c et g doux (ce, ci, ge, gi)', () => {
    const texts = syllablePairs(30).map((p) => p.text);
    expect(texts).toContain('ca');
    expect(texts).not.toContain('ce');
    expect(texts).not.toContain('gi');
  });
  it('font travailler le son de la leçon', () => {
    const ou = lessonSyllables(18, ['ou']);
    expect(ou.length).toBeGreaterThan(5);
    expect(ou.every((p) => p.vowel === 'ou')).toBe(true);
  });
});

describe('exercices', () => {
  const rng = createRng(7);
  it('« entendre » propose une seule image contenant le son', () => {
    for (let i = 0; i < 30; i++) {
      const ex = makeEntendre(rng, 'ch', 3);
      if (ex.type !== 'entendre') throw new Error();
      const withSound = ex.options.filter((o) => wordHasGrapheme(illustratedWord(o), 'ch'));
      expect(withSound).toEqual([ex.answer]);
      expect(new Set(ex.options).size).toBe(3);
    }
  });
  it('« entendre » n’oppose pas deux écritures du même son', () => {
    for (let i = 0; i < 30; i++) {
      const ex = makeEntendre(rng, 'ai', 4);
      if (ex.type !== 'entendre') throw new Error();
      const others = ex.options.filter((o) => o !== ex.answer).map(illustratedWord);
      expect(others.some((w) => ['è', 'ê', 'ai'].some((g) => wordHasGrapheme(w, g)))).toBe(false);
    }
  });
  it('« trouve la lettre » utilise les confusions classiques quand c’est maîtrisé', () => {
    const ex = makeTrouveLettre(createRng(3), 'b', 20, 4, true);
    expect(options(ex)).toContain('d');
    expect(new Set(options(ex)).size).toBe(4);
  });
  it('« trouve la lettre » fonctionne même à la toute première leçon', () => {
    const ex = makeTrouveLettre(createRng(3), 'a', 1, 2, false);
    expect(options(ex)).toHaveLength(2);
    expect(options(ex)).toContain('a');
  });
  it('« construis » mélange les syllabes', () => {
    const ex = makeConstruis(createRng(5), illustratedWord('tomate'), 17, true);
    if (ex.type !== 'construis') throw new Error();
    expect(ex.tiles).toHaveLength(4);
    expect(correctAnswer(ex)).toBe('to|ma|te');
    expect(ex.tiles.join('|')).not.toBe('to|ma|te');
  });
  it('donnent la bonne réponse et l’élément évalué', () => {
    expect(exerciseItem({ type: 'decouverte', grapheme: 'a' })).toBeNull();
    expect(exerciseItem({ type: 'fusion', consonant: 'l', vowel: 'a', syllable: 'la', options: [] })).toBe('s:la');
    expect(wordSyllables('ananas')).toEqual(['a', 'na', 'nas']);
  });
});

describe('séances', () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))('%s : séance complète et cohérente', (_id, l) => {
    const s = buildLessonSession(l, {}, createRng(l.n));
    expect(s.exercises.length).toBeGreaterThanOrEqual(7);
    expect(s.exercises.length).toBeLessThanOrEqual(18);
    expect(s.exercises[0]!.type).toBe('decouverte');
    for (const ex of s.exercises) {
      const opts = options(ex);
      if (ex.type === 'decouverte') continue;
      expect(new Set(opts).size, JSON.stringify(ex)).toBe(opts.length);
      if (ex.type !== 'construis') expect(opts).toContain(correctAnswer(ex));
      // Les mots à lire sont déchiffrables à ce stade.
      if (ex.type === 'lis-mot' || ex.type === 'ecoute-mot' || ex.type === 'construis') {
        expect(wordLesson(illustratedWord(ex.word))).toBeLessThanOrEqual(l.n);
      }
      if (ex.type === 'ecoute-mot') {
        for (const o of opts) expect(wordLesson(illustratedWord(o))).toBeLessThanOrEqual(l.n);
      }
    }
  });
  it('les leçons de consonnes contiennent fusion et lecture', () => {
    const s = buildLessonSession(LESSONS[16]!, {}, createRng(1));
    const types = new Set(s.exercises.map((e) => e.type));
    expect(types).toContain('fusion');
    expect(types).toContain('lis-mot');
  });
  it('la révision reprend les éléments fragiles', () => {
    const m = { 'g:ch': { box: 1, seen: 4, correct: 1, lastDay: 1 } };
    const s = buildReviewSession(15, m, createRng(2), 10);
    expect(s.kind).toBe('revision');
    expect(s.exercises.some((e) => exerciseItem(e) === 'g:ch')).toBe(true);
  });
  it('la révision sans historique propose quand même des exercices', () => {
    expect(buildReviewSession(3, {}, createRng(2), 10).exercises.length).toBeGreaterThanOrEqual(6);
  });
  it('note de 1 à 3 étoiles', () => {
    const r = (n: number, ok: number) =>
      Array.from({ length: n }, (_, i) => ({ scored: true, firstTry: i < ok }));
    expect(scoreSession(r(10, 10)).stars).toBe(3);
    expect(scoreSession(r(10, 8)).stars).toBe(2);
    expect(scoreSession(r(10, 2)).stars).toBe(1);
    expect(scoreSession([]).stars).toBe(3);
  });
});

describe('progression', () => {
  const base = newProfile('p', 'Léa', 'lapin', 100);
  it('débloque la leçon suivante', () => {
    expect(unlockedUpTo(base)).toBe(1);
    const { profile, sticker, story } = completeLesson(base, LESSONS[0]!, { scored: 8, firstTry: 8, stars: 3 }, 100);
    expect(unlockedUpTo(profile)).toBe(2);
    expect(sticker).toBe('L01');
    expect(story).toBeNull();
    expect(lastCompleted(profile)).toBe(1);
  });
  it('garde la meilleure note et ne redonne pas d’autocollant', () => {
    let p = completeLesson(base, LESSONS[6]!, { scored: 8, firstTry: 8, stars: 3 }, 100);
    expect(p.story?.id).toBe('lili-a-lu');
    p = completeLesson(p.profile, LESSONS[6]!, { scored: 8, firstTry: 2, stars: 1 }, 101);
    expect(p.profile.lessons.L07!.bestStars).toBe(3);
    expect(p.profile.lessons.L07!.times).toBe(2);
    expect(p.sticker).toBeNull();
    expect(storiesAvailable(p.profile).map((s) => s.id)).toEqual(['lili-a-lu']);
  });
  it('compte la pratique et la série de jours', () => {
    let p = addPractice(base, 100, 120);
    p = addPractice(p, 101, 60);
    p = addPractice(p, 102, 30);
    p = addPractice(p, 102, 0);
    expect(streak(p, 102)).toBe(3);
    expect(streak(p, 103)).toBe(3);
    expect(streak(p, 105)).toBe(0);
  });
  it('repère les sons fragiles et conseille une révision', () => {
    let p = base;
    for (const g of ['b', 'd', 'p']) p = applyAnswer(applyAnswer(p, `g:${g}`, false, 1), `g:${g}`, false, 1);
    expect(fragileGraphemes(p)).toEqual(expect.arrayContaining(['b', 'd', 'p']));
    expect(suggestsReview(p)).toBe(true);
    expect(suggestsReview(base)).toBe(false);
  });
  it('compte les lectures d’histoires', () => {
    expect(readStory(readStory(base, 'x'), 'x').stories.x).toBe(2);
  });
});

describe('texte', () => {
  it('reconnaît mots, mots-outils, ponctuation et élisions', () => {
    const t = tokenize("Plume saute dans l'eau !");
    expect(t.map((x) => x.kind)).toEqual(['word', 'punct', 'word', 'punct', 'word', 'punct', 'outil', 'word', 'punct']);
  });
  it('signale les mots non déchiffrables', () => {
    expect(decodabilityIssues('Le chat', 7)).toEqual([{ word: 'chat', reason: 'déchiffrable en leçon 12' }]);
    expect(decodabilityIssues('xylophone', 30)[0]!.reason).toBe('absent du lexique');
    expect(decodabilityIssues('Lili est là', 8).map((i) => i.word)).toEqual(['est', 'là']);
  });
  it('connaît le son de chaque graphème', () => {
    expect(grapheme('ch').say).toBe('chhh');
    expect(() => grapheme('zz')).toThrow();
  });
});
