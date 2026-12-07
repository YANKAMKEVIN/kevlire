import { describe, expect, it } from 'vitest';
import { LESSONS } from '../content/lessons';
import { STORIES } from '../content/stories';
import { emptySave, newProfile, type Profile, type SaveData } from '../save/schema';
import { FREE_LESSONS, fullVersionExtras, hasFullVersion, isFreeLesson, needsFullVersion, storyNeedsFullVersion } from './access';

const free: SaveData = emptySave();
const full: SaveData = { ...emptySave(), licence: { source: 'play', day: 3 } };
const child = newProfile('a', 'Léa', 'chat', 1);
const withDone = (ids: string[]): Profile => ({ ...child, lessons: Object.fromEntries(ids.map((id) => [id, { bestStars: 3, times: 1, lastDay: 1 }])) });

describe('partie gratuite', () => {
  it('offre toutes les voyelles puis de quoi lire de vraies syllabes', () => {
    const offered = LESSONS.filter(isFreeLesson);
    expect(offered).toHaveLength(FREE_LESSONS);
    expect(offered.filter((l) => l.world === 'prairie')).toHaveLength(LESSONS.filter((l) => l.world === 'prairie').length);
    expect(offered.some((l) => l.world !== 'prairie')).toBe(true);
  });
  it('laisse l’essentiel du parcours à la version complète', () => {
    expect(FREE_LESSONS).toBeLessThan(LESSONS.length / 2);
  });
  it('comprend au moins une histoire à lire gratuitement', () => {
    expect(STORIES.some((s) => s.lesson <= FREE_LESSONS)).toBe(true);
  });
});

describe('accès aux leçons', () => {
  it('sans licence, bloque les leçons après la partie gratuite', () => {
    for (const l of LESSONS) expect(needsFullVersion(free, child, l)).toBe(l.n > FREE_LESSONS);
  });
  it('avec la licence, tout est ouvert', () => {
    expect(hasFullVersion(full)).toBe(true);
    for (const l of LESSONS) expect(needsFullVersion(full, child, l)).toBe(false);
  });
  it('ne reprend jamais une leçon déjà terminée', () => {
    const l12 = LESSONS[11]!;
    expect(needsFullVersion(free, withDone([l12.id]), l12)).toBe(false);
    expect(needsFullVersion(free, withDone([l12.id]), LESSONS[12]!)).toBe(true);
  });
});

describe('accès aux histoires', () => {
  it('suit la leçon qui débloque l’histoire', () => {
    for (const s of STORIES) {
      expect(storyNeedsFullVersion(free, child, s)).toBe(s.lesson > FREE_LESSONS);
      expect(storyNeedsFullVersion(full, child, s)).toBe(false);
    }
  });
});

describe('contenu de la version complète', () => {
  it('compte les leçons, sons et histoires en plus', () => {
    const x = fullVersionExtras(STORIES);
    expect(x.lessons).toBe(LESSONS.length - FREE_LESSONS);
    expect(x.sounds).toBeGreaterThanOrEqual(x.lessons);
    expect(x.stories).toBe(STORIES.filter((s) => s.lesson > FREE_LESSONS).length);
    expect(x.stories).toBeGreaterThan(0);
  });
});
