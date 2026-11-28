/**
 * Petites histoires entièrement déchiffrables : chaque mot n'utilise que des
 * sons déjà appris (ou des mots-outils déjà vus). Les tests le vérifient.
 */
export type SceneId =
  | 'foret'
  | 'jardin'
  | 'chambre'
  | 'plage'
  | 'ferme'
  | 'rue'
  | 'mare'
  | 'ciel'
  | 'cuisine'
  | 'parc';

export interface StoryPage {
  readonly text: string;
  /** Personnages ou objets posés au premier plan (ids d'illustrations). */
  readonly cast: readonly string[];
  /** Décor de la page (par défaut celui de l'histoire). */
  readonly scene?: SceneId;
}

export interface Story {
  readonly id: string;
  /** Leçon après laquelle l'histoire est débloquée. */
  readonly lesson: number;
  readonly title: string;
  readonly scene: SceneId;
  readonly pages: readonly StoryPage[];
}

const p = (text: string, cast: readonly string[], scene?: SceneId): StoryPage =>
  scene ? { text, cast, scene } : { text, cast };

export const STORIES: readonly Story[] = [
  {
    id: 'lili-a-lu',
    lesson: 7,
    title: 'Lili a lu',
    scene: 'chambre',
    pages: [p('Lili a lu.', ['lit']), p('Lola a lu.', ['lit']), p('Lulu a lu.', ['lit', 'lune'])],
  },
  {
    id: 'le-lama',
    lesson: 8,
    title: 'Lili et le lama',
    scene: 'ferme',
    pages: [
      p('Lili a un lama.', ['lama']),
      p('Lola a une momie !', ['momie']),
      p('Le lama a lu.', ['lama']),
      p('Mamie a la momie et le lama !', ['mamie', 'momie', 'lama']),
    ],
  },
  {
    id: 'le-rat',
    lesson: 9,
    title: 'Rémi et le rat',
    scene: 'mare',
    pages: [
      p('Rémi a un rat.', ['rat']),
      p('Le rat rame.', ['rat', 'rame']),
      p('Le rat rame et rame.', ['rat', 'rame']),
      p('Rémi rit.', ['rat']),
    ],
  },
  {
    id: 'la-fee',
    lesson: 11,
    title: 'La fée sur le sofa',
    scene: 'chambre',
    pages: [
      p('Samir a un sofa.', ['sofa']),
      p('Sur le sofa : une fée !', ['sofa', 'fee']),
      p('La fée a un sirop.', ['fee', 'sirop']),
      p('Samir rit. La fée file !', ['fee']),
    ],
  },
  {
    id: 'le-chat',
    lesson: 12,
    title: 'Lili et le chat',
    scene: 'rue',
    pages: [
      p('Lili a un chat.', ['chat']),
      p('Le chat file sur le mur.', ['chat', 'mur']),
      p('Il a un ami : le rat !', ['chat', 'rat']),
      p('Lili rit. Elle a le chat sur le sofa.', ['chat', 'sofa'], 'chambre'),
    ],
  },
  {
    id: 'le-velo',
    lesson: 14,
    title: 'Nina a un vélo',
    scene: 'parc',
    pages: [
      p('Nina a un vélo.', ['velo']),
      p('Elle file sur le vélo.', ['velo']),
      p('Nina a vu un navire.', ['navire'], 'plage'),
      p('Le navire a une rame.', ['navire', 'rame'], 'plage'),
    ],
  },
  {
    id: 'le-pull',
    lesson: 16,
    title: 'Le joli pull',
    scene: 'chambre',
    pages: [
      p('Papa a un joli pull.', ['pull']),
      p('Le pull a un fil.', ['pull', 'fil']),
      p('Le chat a le fil !', ['chat', 'fil']),
      p('Le pull a filé ! Papa rit.', ['chat', 'pull']),
    ],
  },
  {
    id: 'la-tortue',
    lesson: 17,
    title: 'Timo et la tortue',
    scene: 'jardin',
    pages: [
      p('Timo a une tortue.', ['tortue']),
      p('La tortue ne va pas vite.', ['tortue']),
      p('Elle a une tomate.', ['tortue', 'tomate']),
      p('Timo file à moto !', ['moto'], 'rue'),
      p('La tortue a fini la tomate !', ['tortue', 'tomate']),
    ],
  },
  {
    id: 'le-loup',
    lesson: 18,
    title: 'Le loup à vélo',
    scene: 'foret',
    pages: [
      p('Le petit loup a un vélo.', ['loup', 'velo']),
      p('Il roule, il roule, sur la route.', ['loup', 'velo']),
      p('Il a vu une poule.', ['loup', 'poule']),
      p('« Salut, la poule ! » La poule rit.', ['poule']),
      p('La poule et le loup filent sur le vélo.', ['poule', 'loup', 'velo']),
    ],
  },
  {
    id: 'le-bebe',
    lesson: 20,
    title: 'Le bébé et les bulles',
    scene: 'parc',
    pages: [
      p('Le bébé a des bulles.', ['bebe', 'bulle']),
      p('Les bulles volent.', ['bulle']),
      p('Papa dit : « Bravo, bébé ! »', ['bebe']),
      p('Le bébé dort.', ['bebe', 'lit'], 'chambre'),
    ],
  },
  {
    id: 'le-canard',
    lesson: 22,
    title: 'Le canard et le ballon',
    scene: 'mare',
    pages: [
      p('Le canard a un ballon.', ['canard', 'ballon']),
      p('Le ballon tombe sur la mare.', ['ballon', 'mare']),
      p('Le mouton a vu le ballon.', ['mouton', 'ballon']),
      p('Le mouton rapporte le ballon.', ['mouton', 'ballon']),
      p('« Bravo ! » dit le canard.', ['canard', 'mouton']),
    ],
  },
  {
    id: 'la-lampe',
    lesson: 23,
    title: 'La lampe de maman',
    scene: 'chambre',
    pages: [
      p('Maman a une lampe.', ['maman', 'lampe']),
      p('La nuit tombe.', ['lampe', 'lune']),
      p('Maman chante.', ['maman']),
      p('Timo dort dans son lit.', ['lit']),
    ],
  },
  {
    id: 'le-dragon',
    lesson: 25,
    title: 'Le roi et le dragon',
    scene: 'foret',
    pages: [
      p('Le roi a un dragon.', ['roi', 'dragon']),
      p('Le dragon a soif.', ['dragon']),
      p('Il boit toute la mare !', ['dragon', 'mare'], 'mare'),
      p('Le roi rit : « Bravo, mon gros dragon ! »', ['roi', 'dragon']),
    ],
  },
  {
    id: 'le-lapin',
    lesson: 26,
    title: 'Le lapin au jardin',
    scene: 'jardin',
    pages: [
      p('Dans le jardin, il y a un lapin.', ['lapin']),
      p('Le lapin voit une carotte.', ['lapin', 'carotte']),
      p('Le lapin a fini la carotte.', ['lapin']),
      p('Puis il dort sous le sapin.', ['lapin', 'sapin'], 'foret'),
    ],
  },
  {
    id: 'la-chevre',
    lesson: 28,
    title: 'La chèvre et le loup',
    scene: 'ferme',
    pages: [
      p('La chèvre a un pull bleu.', ['chevre', 'pull']),
      p('Le soir, elle fait un petit feu.', ['chevre', 'feu']),
      p('Elle a peur du loup ? Non !', ['chevre', 'loup']),
      p('Le loup est son ami. Il a du lait.', ['loup', 'lait']),
    ],
  },
  {
    id: 'le-bateau',
    lesson: 29,
    title: 'Le bateau de Plume',
    scene: 'plage',
    pages: [
      p('Plume a un beau bateau.', ['bateau']),
      p('Elle a un chapeau et un seau.', ['chapeau', 'seau']),
      p("Le bateau va sur l'eau.", ['bateau']),
      p("Il fait chaud ! Plume saute dans l'eau.", ['seau']),
    ],
  },
  {
    id: 'le-zebre',
    lesson: 30,
    title: 'Le zèbre au zoo',
    scene: 'parc',
    pages: [
      p('Au zoo, il y a un zèbre.', ['zebre']),
      p('Il a une rose.', ['zebre', 'rose']),
      p('Il donne la rose à Nina.', ['rose']),
      p('Nina met la rose dans un vase.', ['vase']),
      p('Bravo, le zèbre !', ['zebre']),
    ],
  },
];
