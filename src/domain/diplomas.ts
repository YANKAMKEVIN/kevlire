/**
 * Diplômes : un par monde de la carte, obtenu quand toutes ses leçons sont
 * terminées. La date retenue est celle de la dernière leçon du monde.
 */
import { GRAPHEMES } from '../content/graphemes';
import { LESSONS, WORLDS, type World, type WorldId } from '../content/lessons';
import type { Profile } from '../save/schema';

export interface Diploma {
  readonly world: World;
  /** Rang du monde (1 à 5). */
  readonly rank: number;
  /** Sons appris dans ce monde (affichage). */
  readonly sounds: readonly string[];
  /** Jour d'obtention, ou null si pas encore obtenu. */
  readonly day: number | null;
  /** Leçons terminées sur le total du monde. */
  readonly done: number;
  readonly total: number;
  /** Moyenne d'étoiles (0 à 3) sur les leçons du monde. */
  readonly stars: number;
}

const display = (g: string): string => GRAPHEMES.find((x) => x.id === g)?.display ?? g;

export function diplomas(p: Profile): Diploma[] {
  return WORLDS.map((world, i) => {
    const lessons = LESSONS.filter((l) => l.world === world.id);
    const records = lessons.map((l) => p.lessons[l.id]);
    const done = records.filter((r) => r !== undefined).length;
    const complete = done === lessons.length;
    const stars = done === 0 ? 0 : records.reduce((s, r) => s + (r?.bestStars ?? 0), 0) / lessons.length;
    return {
      world,
      rank: i + 1,
      sounds: lessons.flatMap((l) => l.graphemes).map(display),
      day: complete ? Math.max(...records.map((r) => r?.lastDay ?? 0)) : null,
      done,
      total: lessons.length,
      stars,
    };
  });
}

export function earnedDiplomas(p: Profile): Diploma[] {
  return diplomas(p).filter((d) => d.day !== null);
}

/** Le diplôme qu'une leçon vient de faire gagner (dernière leçon d'un monde). */
export function diplomaUnlockedBy(before: Profile, after: Profile): WorldId | null {
  const had = new Set(earnedDiplomas(before).map((d) => d.world.id));
  return earnedDiplomas(after).find((d) => !had.has(d.world.id))?.world.id ?? null;
}

/** Mention selon les étoiles. */
export function mention(stars: number): string {
  if (stars >= 2.75) return 'avec les félicitations de Plume';
  if (stars >= 2) return 'avec mention très bien';
  if (stars >= 1.5) return 'avec mention bien';
  return 'avec les encouragements de Plume';
}
