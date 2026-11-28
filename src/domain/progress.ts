/**
 * Évolution de la progression d'un enfant (fonctions pures sur le profil).
 */
import { grapheme } from '../content/graphemes';
import { LESSONS, type Lesson } from '../content/lessons';
import { STORIES, type Story } from '../content/stories';
import type { LessonRecord, Profile } from '../save/schema';
import { masteryScore, record, statOf, itemKey, type ItemKey } from './mastery';
import type { LessonOutcome } from './session';

/** Plus haute leçon jouable (la suivante de la dernière terminée). */
export function unlockedUpTo(p: Profile): number {
  let n = 1;
  for (const l of LESSONS) {
    if (p.lessons[l.id]) n = Math.max(n, Math.min(LESSONS.length, l.n + 1));
  }
  return n;
}

export function lastCompleted(p: Profile): number {
  return LESSONS.reduce((m, l) => (p.lessons[l.id] ? Math.max(m, l.n) : m), 0);
}

export function isUnlocked(p: Profile, l: Lesson): boolean {
  return l.n <= unlockedUpTo(p);
}

export function applyAnswer(p: Profile, key: ItemKey, firstTry: boolean, day: number): Profile {
  return { ...p, mastery: record(p.mastery, key, firstTry, day) };
}

export interface CompletionReward {
  readonly profile: Profile;
  /** Nouvel autocollant (id de leçon), si première réussite. */
  readonly sticker: string | null;
  /** Histoire débloquée par cette leçon. */
  readonly story: Story | null;
  readonly improved: boolean;
}

export function completeLesson(p: Profile, l: Lesson, outcome: LessonOutcome, day: number): CompletionReward {
  const prev = p.lessons[l.id];
  const rec: LessonRecord = {
    bestStars: Math.max(prev?.bestStars ?? 0, outcome.stars) as LessonRecord['bestStars'],
    times: (prev?.times ?? 0) + 1,
    lastDay: day,
  };
  const first = !prev;
  const sticker = first && !p.stickers.includes(l.id) ? l.id : null;
  const profile: Profile = {
    ...p,
    lessons: { ...p.lessons, [l.id]: rec },
    stickers: sticker ? [...p.stickers, sticker] : p.stickers,
  };
  const story = first ? (STORIES.find((s) => s.lesson === l.n) ?? null) : null;
  return { profile, sticker, story, improved: rec.bestStars > (prev?.bestStars ?? 0) };
}

export function readStory(p: Profile, storyId: string): Profile {
  return { ...p, stories: { ...p.stories, [storyId]: (p.stories[storyId] ?? 0) + 1 } };
}

export function addPractice(p: Profile, day: number, seconds: number): Profile {
  if (seconds <= 0) return p;
  const key = String(day);
  return { ...p, practice: { ...p.practice, [key]: Math.min(86_400, (p.practice[key] ?? 0) + Math.round(seconds)) } };
}

export function storiesAvailable(p: Profile): Story[] {
  const done = lastCompleted(p);
  return STORIES.filter((s) => s.lesson <= done);
}

/** Maîtrise d'un graphème (0..1), pour l'espace parent. */
export function graphemeMastery(p: Profile, g: string): number {
  return masteryScore(statOf(p.mastery, itemKey('g', g)));
}

/** Jours consécutifs de pratique jusqu'à aujourd'hui (ou hier). */
export function streak(p: Profile, today: number): number {
  const has = (d: number): boolean => (p.practice[String(d)] ?? 0) > 0;
  let d = has(today) ? today : today - 1;
  let count = 0;
  while (has(d)) {
    count++;
    d--;
  }
  return count;
}

export function minutesOn(p: Profile, day: number): number {
  return Math.round((p.practice[String(day)] ?? 0) / 60);
}

/** Sons à travailler en priorité (vus, mais fragiles). */
export function fragileGraphemes(p: Profile, limit = 5): string[] {
  return LESSONS.flatMap((l) => l.graphemes)
    .filter((g) => statOf(p.mastery, itemKey('g', g)).seen > 0)
    .map((g) => [g, graphemeMastery(p, g)] as const)
    .filter(([, m]) => m < 0.6)
    .sort((a, b) => a[1] - b[1])
    .slice(0, limit)
    .map(([g]) => grapheme(g).display);
}

/** Faut-il proposer une révision avant d'avancer ? */
export function suggestsReview(p: Profile): boolean {
  return fragileGraphemes(p, 3).length >= 2;
}
