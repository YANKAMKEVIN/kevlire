/**
 * Suivi de la maîtrise par « boîtes » (méthode de Leitner) : chaque élément
 * appris (son, syllabe, mot) monte d'une boîte quand il est réussi du premier
 * coup et redescend en cas d'erreur. Plus la boîte est haute, plus la
 * révision suivante est espacée.
 */
export type ItemKind = 'g' | 's' | 'w';
export type ItemKey = `${ItemKind}:${string}`;

export interface ItemStat {
  /** 0 = jamais vu, 5 = acquis durablement. */
  readonly box: number;
  readonly seen: number;
  readonly correct: number;
  /** Jour (nombre de jours depuis l'époque Unix) de la dernière rencontre. */
  readonly lastDay: number;
}

export type MasteryMap = Readonly<Record<string, ItemStat>>;

export const MAX_BOX = 5;
/** Délai en jours avant révision, par boîte. */
export const REVIEW_DELAY: readonly number[] = [0, 0, 1, 3, 7, 14];

export const itemKey = (kind: ItemKind, id: string): ItemKey => `${kind}:${id}`;

export function dayNumber(date: Date): number {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
}

export function emptyStat(): ItemStat {
  return { box: 0, seen: 0, correct: 0, lastDay: 0 };
}

export function statOf(map: MasteryMap, key: ItemKey): ItemStat {
  return map[key] ?? emptyStat();
}

/** Applique une réponse. `firstTry` = réussi sans erreur. */
export function record(map: MasteryMap, key: ItemKey, firstTry: boolean, day: number): MasteryMap {
  const s = statOf(map, key);
  const box = firstTry ? Math.min(MAX_BOX, s.box + 1) : Math.max(1, s.box - 2);
  return {
    ...map,
    [key]: { box, seen: s.seen + 1, correct: s.correct + (firstTry ? 1 : 0), lastDay: day },
  };
}

export function isDue(stat: ItemStat, day: number): boolean {
  if (stat.seen === 0) return false;
  return day - stat.lastDay >= (REVIEW_DELAY[stat.box] ?? 14);
}

/** Score de maîtrise entre 0 et 1 (boîte et taux de réussite). */
export function masteryScore(stat: ItemStat): number {
  if (stat.seen === 0) return 0;
  const accuracy = stat.correct / stat.seen;
  return Math.min(1, 0.6 * (stat.box / MAX_BOX) + 0.4 * accuracy);
}

/** Éléments à réviser, les plus fragiles d'abord. */
export function dueItems(map: MasteryMap, day: number, kinds?: readonly ItemKind[]): ItemKey[] {
  return (Object.entries(map) as [ItemKey, ItemStat][])
    .filter(([k, s]) => isDue(s, day) && (!kinds || kinds.includes(k[0] as ItemKind)))
    .sort(([, a], [, b]) => a.box - b.box || a.lastDay - b.lastDay)
    .map(([k]) => k);
}

/** Les éléments les plus fragiles déjà vus (même s'ils ne sont pas dus). */
export function weakestItems(map: MasteryMap, kinds: readonly ItemKind[], limit: number): ItemKey[] {
  return (Object.entries(map) as [ItemKey, ItemStat][])
    .filter(([k, s]) => s.seen > 0 && kinds.includes(k[0] as ItemKind))
    .sort(([, a], [, b]) => masteryScore(a) - masteryScore(b))
    .slice(0, limit)
    .map(([k]) => k);
}

/** Nombre de choix proposés selon la maîtrise : on commence facile. */
export function choiceCount(stat: ItemStat, lessonN: number): number {
  if (lessonN <= 2 && stat.box <= 1) return 2;
  if (stat.box <= 1) return 3;
  return 4;
}
