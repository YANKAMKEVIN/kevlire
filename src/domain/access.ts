/**
 * Ce qui est gratuit et ce qui demande la version complète.
 *
 * Gratuit : toutes les voyelles puis « l » et « m », c'est-à-dire assez pour
 * que l'enfant lise ses premières syllabes et ses premiers mots (« la », « ma »,
 * « lama ») et gagne son premier diplôme avant que le parent ne paie quoi que ce soit.
 */
import { LESSONS, type Lesson } from '../content/lessons';
import type { Story } from '../content/stories';
import type { Profile, SaveData } from '../save/schema';

/** Nombre de leçons offertes, depuis le début du parcours. */
export const FREE_LESSONS = 8;

export function hasFullVersion(save: SaveData): boolean {
  return save.licence !== null;
}

export function isFreeLesson(l: Lesson): boolean {
  return l.n <= FREE_LESSONS;
}

/**
 * Une leçon déjà terminée reste toujours rejouable : on ne retire jamais à un
 * enfant ce qu'il a appris.
 */
export function needsFullVersion(save: SaveData, p: Profile, l: Lesson): boolean {
  return !hasFullVersion(save) && !isFreeLesson(l) && !p.lessons[l.id];
}

export function storyNeedsFullVersion(save: SaveData, p: Profile, s: Story): boolean {
  const l = LESSONS[s.lesson - 1];
  return l ? needsFullVersion(save, p, l) : false;
}

/** Ce que la version complète ajoute, pour l'écran de vente. */
export function fullVersionExtras(stories: readonly Story[]): { lessons: number; stories: number; sounds: number } {
  const paid = LESSONS.filter((l) => !isFreeLesson(l));
  return {
    lessons: paid.length,
    stories: stories.filter((s) => s.lesson > FREE_LESSONS).length,
    sounds: paid.reduce((n, l) => n + l.graphemes.length, 0),
  };
}
