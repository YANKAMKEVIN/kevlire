/**
 * La progression : une leçon par son (parfois deux écritures d'un même son).
 * L'ordre suit la méthode syllabique : voyelles, consonnes qui se prolongent,
 * consonnes brèves, puis sons complexes.
 */
export interface Lesson {
  /** Numéro de la leçon, à partir de 1. */
  readonly n: number;
  readonly id: string;
  /** Graphèmes introduits par la leçon. */
  readonly graphemes: readonly string[];
  /** Titre court affiché sur la carte. */
  readonly title: string;
  /** Monde de la carte (change la couleur du chemin). */
  readonly world: WorldId;
}

export type WorldId = 'prairie' | 'foret' | 'riviere' | 'montagne' | 'ciel';

export interface World {
  readonly id: WorldId;
  readonly name: string;
  readonly color: string;
}

export const WORLDS: readonly World[] = [
  { id: 'prairie', name: 'La prairie des voyelles', color: '#3DBE9A' },
  { id: 'foret', name: 'La forêt qui chuchote', color: '#23866B' },
  { id: 'riviere', name: 'La rivière qui claque', color: '#4BA3F5' },
  { id: 'montagne', name: 'La montagne des sons doubles', color: '#8E6CEF' },
  { id: 'ciel', name: 'Le ciel des grands lecteurs', color: '#FF6B57' },
];

const ORDER: readonly (readonly [readonly string[], WorldId])[] = [
  [['a'], 'prairie'],
  [['i'], 'prairie'],
  [['o'], 'prairie'],
  [['u'], 'prairie'],
  [['e'], 'prairie'],
  [['é'], 'prairie'],
  [['l'], 'foret'],
  [['m'], 'foret'],
  [['r'], 'foret'],
  [['s'], 'foret'],
  [['f'], 'foret'],
  [['ch'], 'foret'],
  [['n'], 'foret'],
  [['v'], 'foret'],
  [['j'], 'foret'],
  [['p'], 'riviere'],
  [['t'], 'riviere'],
  [['ou'], 'riviere'],
  [['d'], 'riviere'],
  [['b'], 'riviere'],
  [['c'], 'riviere'],
  [['on'], 'montagne'],
  [['an'], 'montagne'],
  [['g'], 'montagne'],
  [['oi'], 'montagne'],
  [['in'], 'montagne'],
  [['è', 'ê', 'ai'], 'ciel'],
  [['eu'], 'ciel'],
  [['au', 'eau'], 'ciel'],
  [['z'], 'ciel'],
];

export const LESSONS: readonly Lesson[] = ORDER.map(([graphemes, world], i) => ({
  n: i + 1,
  id: `L${String(i + 1).padStart(2, '0')}`,
  graphemes,
  title: graphemes.join(' · '),
  world,
}));

const BY_ID = new Map(LESSONS.map((l) => [l.id, l]));

export function lesson(id: string): Lesson {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Leçon inconnue : ${id}`);
  return found;
}

/** Leçon où un graphème est introduit (numéro). */
export const GRAPHEME_LESSON: ReadonlyMap<string, number> = new Map(
  LESSONS.flatMap((l) => l.graphemes.map((g) => [g, l.n] as const)),
);

/** Graphèmes connus à la fin de la leçon `n` (incluse). */
export function knownGraphemes(n: number): Set<string> {
  return new Set(LESSONS.filter((l) => l.n <= n).flatMap((l) => l.graphemes));
}
