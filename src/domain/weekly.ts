/**
 * Bilan hebdomadaire pour les parents (fonctions pures sur le profil).
 *
 * La semaine est glissante : les 7 jours qui se terminent aujourd'hui,
 * comparés aux 7 jours précédents.
 */
import { grapheme } from '../content/graphemes';
import { LESSONS } from '../content/lessons';
import type { Profile } from '../save/schema';
import { statOf, itemKey, masteryScore } from './mastery';
import { fragileGraphemes, lastCompleted, streak } from './progress';

export interface WeeklyReport {
  readonly name: string;
  /** Premier et dernier jour couverts (numéros de jour). */
  readonly from: number;
  readonly to: number;
  readonly minutes: number;
  readonly minutesBefore: number;
  readonly activeDays: number;
  readonly goalDays: number;
  readonly dailyGoal: number;
  /** Leçons travaillées cette semaine (numéros, triés). */
  readonly lessons: readonly number[];
  /** Sons solides travaillés cette semaine (affichage). */
  readonly strongSounds: readonly string[];
  /** Sons à reprendre (affichage). */
  readonly fragileSounds: readonly string[];
  readonly lessonsDone: number;
  readonly streak: number;
  readonly trend: 'hausse' | 'stable' | 'baisse' | 'debut';
  /** Phrase principale, chaleureuse et concrète. */
  readonly headline: string;
  /** Conseil pratique pour la semaine suivante. */
  readonly tip: string;
}

const inWindow = (d: number, from: number, to: number): boolean => d >= from && d <= to;

function secondsBetween(p: Profile, from: number, to: number): number {
  let s = 0;
  for (let d = from; d <= to; d++) s += p.practice[String(d)] ?? 0;
  return s;
}

export function weeklyReport(p: Profile, today: number): WeeklyReport {
  const from = today - 6;
  const minutes = Math.round(secondsBetween(p, from, today) / 60);
  const minutesBefore = Math.round(secondsBetween(p, from - 7, from - 1) / 60);
  let activeDays = 0;
  let goalDays = 0;
  for (let d = from; d <= today; d++) {
    const s = p.practice[String(d)] ?? 0;
    if (s > 0) activeDays++;
    if (s >= p.settings.dailyGoal * 60) goalDays++;
  }
  const lessons = LESSONS.filter((l) => {
    const r = p.lessons[l.id];
    return r !== undefined && inWindow(r.lastDay, from, today);
  }).map((l) => l.n);

  const strongSounds = LESSONS.flatMap((l) => l.graphemes)
    .filter((g) => {
      const st = statOf(p.mastery, itemKey('g', g));
      return st.seen > 0 && inWindow(st.lastDay, from, today) && masteryScore(st) >= 0.75;
    })
    .map((g) => grapheme(g).display);

  const fragileSounds = fragileGraphemes(p, 3);
  const trend: WeeklyReport['trend'] =
    minutesBefore === 0 && minutes === 0
      ? 'debut'
      : minutesBefore === 0
        ? 'hausse'
        : minutes >= minutesBefore * 1.15
          ? 'hausse'
          : minutes <= minutesBefore * 0.85
            ? 'baisse'
            : 'stable';

  const base = {
    name: p.name,
    from,
    to: today,
    minutes,
    minutesBefore,
    activeDays,
    goalDays,
    dailyGoal: p.settings.dailyGoal,
    lessons,
    strongSounds,
    fragileSounds,
    lessonsDone: lastCompleted(p),
    streak: streak(p, today),
    trend,
  };
  return { ...base, headline: headline(base), tip: tip(base) };
}

type Base = Omit<WeeklyReport, 'headline' | 'tip'>;

function plural(n: number, word: string): string {
  return `${n} ${word}${n > 1 ? 's' : ''}`;
}

export function headline(r: Base): string {
  if (r.minutes === 0) {
    return r.lessonsDone === 0
      ? `${r.name} n’a pas encore commencé : la première leçon prend 5 minutes.`
      : `${r.name} n’a pas lu cette semaine. Une petite séance suffit pour reprendre le fil.`;
  }
  const parts = [`${r.name} a lu ${plural(r.minutes, 'minute')} sur ${plural(r.activeDays, 'jour')}`];
  if (r.lessons.length > 0) parts.push(`et travaillé ${plural(r.lessons.length, 'leçon')}`);
  let s = `${parts.join(' ')}.`;
  if (r.strongSounds.length > 0) s += ` Sons bien maîtrisés : ${r.strongSounds.slice(0, 6).join(', ')}.`;
  return s;
}

export function tip(r: Base): string {
  if (r.fragileSounds.length > 0) {
    return `À reprendre ensemble : ${r.fragileSounds.join(', ')}. La « Révision avec Plume » commence par ces sons.`;
  }
  if (r.activeDays < 4) {
    return `Visez ${r.dailyGoal} minutes, 4 jours par semaine : la régularité compte plus que la durée.`;
  }
  if (r.trend === 'baisse') return 'Un peu moins de lecture que la semaine dernière : proposez une histoire le soir.';
  return 'Tout va bien. Demandez-lui de vous lire une histoire de la bibliothèque : c’est sa meilleure récompense.';
}

/** Date lisible (« lun. 24 nov. ») d'un numéro de jour. */
export function dayLabel(day: number): string {
  return new Date(day * 86_400_000).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** Texte à partager (message, courriel) : court et lisible sur téléphone. */
export function weeklyText(r: WeeklyReport): string {
  const lines = [
    `📚 Lire avec Plume — bilan de ${r.name}`,
    `Semaine du ${dayLabel(r.from)} au ${dayLabel(r.to)}`,
    '',
    r.headline,
    `⏱ ${plural(r.minutes, 'minute')} (semaine précédente : ${r.minutesBefore})`,
    `🎯 Objectif de ${r.dailyGoal} min atteint ${plural(r.goalDays, 'jour')} sur 7`,
    `⭐ ${r.lessonsDone} leçon${r.lessonsDone > 1 ? 's' : ''} sur ${LESSONS.length} terminées`,
  ];
  if (r.streak > 1) lines.push(`🔥 ${r.streak} jours d’affilée`);
  lines.push('', r.tip);
  return lines.join('\n');
}
