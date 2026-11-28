/**
 * Les graphèmes enseignés, dans l'ordre de la méthode syllabique.
 *
 * `say` est le texte donné à la synthèse vocale pour faire entendre le SON
 * (et non le nom de la lettre) : les consonnes continues sont prolongées
 * (« mmm »), les consonnes occlusives sont dites avec un « e » très court.
 */
export type GraphemeKind = 'voyelle' | 'consonne' | 'complexe';

export interface Grapheme {
  readonly id: string;
  /** Écriture affichée à l'enfant. */
  readonly display: string;
  readonly kind: GraphemeKind;
  /** Texte prononcé pour faire entendre le son. */
  readonly say: string;
  /** Se prolonge-t-il (fusion facile) ? */
  readonly continuous: boolean;
  /** Mot repère illustré (id du lexique). */
  readonly cue: string;
  /** Lettres que l'on confond facilement avec celle-ci (distracteurs difficiles). */
  readonly confusable: readonly string[];
}

const g = (
  id: string,
  kind: GraphemeKind,
  say: string,
  continuous: boolean,
  cue: string,
  confusable: readonly string[] = [],
  display = id,
): Grapheme => ({ id, display, kind, say, continuous, cue, confusable });

export const GRAPHEMES: readonly Grapheme[] = [
  g('a', 'voyelle', 'a', true, 'ananas', ['o', 'e']),
  g('i', 'voyelle', 'i', true, 'lit', ['l', 'é']),
  g('o', 'voyelle', 'o', true, 'moto', ['a', 'ou']),
  g('u', 'voyelle', 'u', true, 'lune', ['ou', 'i']),
  g('e', 'voyelle', 'eu', true, 'cheval', ['é', 'a']),
  g('é', 'voyelle', 'é', true, 'etoile', ['e', 'è']),
  g('l', 'consonne', 'lll', true, 'lama', ['i', 't']),
  g('m', 'consonne', 'mmm', true, 'mouton', ['n']),
  g('r', 'consonne', 'rrr', true, 'rat', ['n', 'v']),
  g('s', 'consonne', 'sss', true, 'souris', ['ch', 'z']),
  g('f', 'consonne', 'fff', true, 'fee', ['v', 't']),
  g('ch', 'consonne', 'chhh', true, 'chat', ['s', 'j']),
  g('n', 'consonne', 'nnn', true, 'navire', ['m', 'u']),
  g('v', 'consonne', 'vvv', true, 'velo', ['f', 'r']),
  g('j', 'consonne', 'jjj', true, 'jus', ['ch', 'g']),
  g('p', 'consonne', 'pe', false, 'pomme', ['b', 'd']),
  g('t', 'consonne', 'te', false, 'tomate', ['d', 'f']),
  g('ou', 'complexe', 'ou', true, 'loup', ['u', 'on']),
  g('d', 'consonne', 'de', false, 'domino', ['b', 'p', 't']),
  g('b', 'consonne', 'be', false, 'banane', ['d', 'p']),
  g('c', 'consonne', 'ke', false, 'canard', ['g', 'o']),
  g('on', 'complexe', 'on', true, 'bonbon', ['an', 'ou']),
  g('an', 'complexe', 'an', true, 'pantalon', ['on', 'in']),
  g('g', 'consonne', 'gue', false, 'gomme', ['c', 'j']),
  g('oi', 'complexe', 'oi', true, 'roi', ['on', 'o']),
  g('in', 'complexe', 'in', true, 'lapin', ['an', 'un']),
  g('è', 'voyelle', 'è', true, 'chevre', ['é', 'e']),
  g('ê', 'voyelle', 'è', true, 'tete', ['è', 'e']),
  g('ai', 'complexe', 'è', true, 'lait', ['oi', 'au']),
  g('eu', 'complexe', 'eu', true, 'feu', ['ou', 'e']),
  g('au', 'complexe', 'o', true, 'auto', ['eau', 'ou']),
  g('eau', 'complexe', 'o', true, 'bateau', ['au', 'eu']),
  g('z', 'consonne', 'zzz', true, 'zebre', ['s', 'j']),
];

const BY_ID = new Map(GRAPHEMES.map((x) => [x.id, x]));

export function grapheme(id: string): Grapheme {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Graphème inconnu : ${id}`);
  return found;
}

export function isGrapheme(id: string): boolean {
  return BY_ID.has(id);
}

export const VOWEL_IDS: ReadonlySet<string> = new Set(
  GRAPHEMES.filter((x) => x.kind === 'voyelle' || x.kind === 'complexe').map((x) => x.id),
);
