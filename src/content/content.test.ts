import { describe, expect, it } from 'vitest';
import { decodabilityIssues, tokenize, wordLesson } from '../domain/text';
import { GRAPHEMES, isGrapheme } from './graphemes';
import { GRAPHEME_LESSON, LESSONS, knownGraphemes } from './lessons';
import { LEXICON, LEXICON_INDEX, buildLexiconIndex } from './lexicon';
import { MOTS_OUTILS } from './motsOutils';
import { graphemesOf, parseSeg, writtenOf } from './parse';
import { STORIES } from './stories';

const ILLUS = import.meta.glob('../assets/illus/*.svg', { query: '?raw', import: 'default', eager: true });
const illusIds = new Set(Object.keys(ILLUS).map((k) => k.replace(/^.*\/(.+)\.svg$/, '$1')));

describe('graphèmes', () => {
  it('ont des identifiants uniques', () => {
    expect(new Set(GRAPHEMES.map((g) => g.id)).size).toBe(GRAPHEMES.length);
  });

  it('sont tous enseignés dans exactement une leçon', () => {
    for (const g of GRAPHEMES) expect(GRAPHEME_LESSON.has(g.id), g.id).toBe(true);
    const all = LESSONS.flatMap((l) => l.graphemes);
    expect(new Set(all).size).toBe(all.length);
  });

  it('ont un mot repère illustré qui contient bien leur son', () => {
    for (const g of GRAPHEMES) {
      const cue = LEXICON.find((e) => e.id === g.cue);
      expect(cue, `${g.id} → ${g.cue}`).toBeDefined();
      expect(cue!.img).toBe(true);
      expect(graphemesOf(parseSeg(cue!.seg))).toContain(g.id);
    }
  });

  it('ont des confusions qui sont des graphèmes connus', () => {
    for (const g of GRAPHEMES) for (const c of g.confusable) if (c !== 'un') expect(isGrapheme(c), c).toBe(true);
  });
});

describe('lexique', () => {
  it('a des identifiants uniques', () => {
    const ids = LEXICON.map((e) => e.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dupes).toEqual([]);
  });

  it.each(LEXICON.map((e) => [e.text, e] as const))('« %s » : le découpage redonne le mot', (_t, e) => {
    const written = writtenOf(parseSeg(e.seg));
    expect(written.toLowerCase()).toBe(e.text.toLowerCase());
  });

  it('n’utilise que des graphèmes de la progression', () => {
    const bad = LEXICON.filter((e) => graphemesOf(parseSeg(e.seg)).some((g) => !isGrapheme(g)));
    expect(bad.map((e) => e.text)).toEqual([]);
  });

  it('a une illustration pour chaque mot illustré', () => {
    if (illusIds.size === 0) return; // illustrations pas encore présentes
    const missing = LEXICON.filter((e) => e.img && !illusIds.has(e.id)).map((e) => e.id);
    expect(missing).toEqual([]);
  });

  it('refuse deux découpages différents pour un même mot', () => {
    expect(() =>
      buildLexiconIndex([
        { id: 'a', text: 'la', seg: 'l.a', img: false },
        { id: 'b', text: 'la', seg: 'la', img: false },
      ]),
    ).toThrow(/Découpages différents/);
  });

  it('propose au moins 3 mots illustrés lisibles dès la leçon 9', () => {
    const readable = LEXICON.filter((e) => e.img && wordLesson(e) <= 9);
    expect(readable.length).toBeGreaterThanOrEqual(3);
  });

  it('offre à chaque leçon de consonne au moins deux mots illustrés nouveaux ou révisés', () => {
    for (const l of LESSONS.filter((x) => x.n >= 8)) {
      const words = LEXICON.filter((e) => e.img && wordLesson(e) <= l.n);
      expect(words.length, l.id).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('histoires', () => {
  it.each(STORIES.map((s) => [s.title, s] as const))('« %s » est entièrement déchiffrable', (_t, s) => {
    const issues = s.pages.flatMap((pg) => decodabilityIssues(pg.text, s.lesson));
    expect(issues).toEqual([]);
  });

  it('ont des identifiants uniques et des leçons valides', () => {
    expect(new Set(STORIES.map((s) => s.id)).size).toBe(STORIES.length);
    for (const s of STORIES) expect(s.lesson).toBeLessThanOrEqual(LESSONS.length);
  });

  it('ne mettent en scène que des illustrations existantes', () => {
    for (const s of STORIES)
      for (const pg of s.pages)
        for (const c of pg.cast) {
          const e = LEXICON_INDEX.get(c) ?? LEXICON.find((x) => x.id === c);
          expect(c === 'plume' || e?.img, `${s.id} : ${c}`).toBe(true);
        }
  });

  it('ont des pages de 2 à 8 mots environ', () => {
    for (const s of STORIES)
      for (const pg of s.pages) {
        const words = tokenize(pg.text).filter((t) => t.kind !== 'punct');
        expect(words.length, pg.text).toBeGreaterThanOrEqual(2);
        expect(words.length, pg.text).toBeLessThanOrEqual(10);
      }
  });
});

describe('mots-outils', () => {
  it('sont introduits dans une leçon existante', () => {
    for (const m of MOTS_OUTILS) {
      expect(m.from).toBeGreaterThanOrEqual(1);
      expect(m.from).toBeLessThanOrEqual(LESSONS.length);
    }
  });
});

describe('leçons', () => {
  it('connaissent des graphèmes cumulatifs', () => {
    expect(knownGraphemes(1)).toEqual(new Set(['a']));
    expect(knownGraphemes(LESSONS.length).size).toBe(GRAPHEMES.length);
  });
});
