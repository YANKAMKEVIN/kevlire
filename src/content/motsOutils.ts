/**
 * Les « mots-outils » : petits mots très fréquents que l'on apprend à
 * reconnaître globalement avant de savoir les déchiffrer.
 * Ils sont soulignés en pointillés dans les histoires.
 */
export interface MotOutil {
  readonly text: string;
  /** Leçon à partir de laquelle il peut apparaître. */
  readonly from: number;
  /** Ce que dit la voix (si différent du texte). */
  readonly say?: string;
}

export const MOTS_OUTILS: readonly MotOutil[] = [
  { text: "l'", from: 7, say: 'l' },
  { text: 'un', from: 8 },
  { text: 'une', from: 8 },
  { text: 'et', from: 8 },
  { text: 'est', from: 9 },
  { text: 'les', from: 10 },
  { text: 'à', from: 10 },
  { text: 'elle', from: 12 },
  { text: 'au', from: 17 },
  { text: 'des', from: 19 },
  { text: "d'", from: 19, say: 'd' },
  { text: 'y', from: 21 },
  { text: "c'", from: 21, say: 'c' },
  { text: 'avec', from: 21 },
];

export const MOTS_OUTILS_INDEX: ReadonlyMap<string, MotOutil> = new Map(
  MOTS_OUTILS.map((m) => [m.text, m]),
);
