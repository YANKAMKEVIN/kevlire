/**
 * Le lexique : chaque mot est découpé à la main en graphèmes et en syllabes.
 *
 * Notation de `seg` :
 *  - `.` sépare les graphèmes, `-` sépare les syllabes (orales) ;
 *  - `(t)` est une lettre muette (affichée en gris) ;
 *  - `mm:m` est une écriture (« mm ») qui se lit comme le graphème `m`.
 *
 * `img: true` signifie que le mot possède une illustration
 * `src/assets/illus/<id>.svg`.
 */
export interface LexiconEntry {
  readonly id: string;
  readonly text: string;
  readonly seg: string;
  readonly img: boolean;
  /** Prénom (majuscule à l'affichage). */
  readonly name?: boolean;
}

const w = (id: string, text: string, seg: string, img = true): LexiconEntry => ({
  id,
  text,
  seg,
  img,
});
const n = (id: string, text: string, seg: string): LexiconEntry => ({
  id,
  text,
  seg,
  img: false,
  name: true,
});
const x = (text: string, seg: string): LexiconEntry => w(`mot:${text}`, text, seg, false);

export function slug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
}

export const LEXICON: readonly LexiconEntry[] = [
  // --- Mots illustrés -------------------------------------------------
  w('ananas', 'ananas', 'a-n.a-n.a.(s)'),
  w('lit', 'lit', 'l.i.(t)'),
  w('moto', 'moto', 'm.o-t.o'),
  w('lune', 'lune', 'l.u-n.(e)'),
  w('cheval', 'cheval', 'ch.e-v.a.l'),
  w('etoile', 'étoile', 'é-t.oi-l.(e)'),
  w('lama', 'lama', 'l.a-m.a'),
  w('mouton', 'mouton', 'm.ou-t.on'),
  w('rat', 'rat', 'r.a.(t)'),
  w('souris', 'souris', 's.ou-r.i.(s)'),
  w('fee', 'fée', 'f.é.(e)'),
  w('chat', 'chat', 'ch.a.(t)'),
  w('navire', 'navire', 'n.a-v.i-r.(e)'),
  w('velo', 'vélo', 'v.é-l.o'),
  w('jus', 'jus', 'j.u.(s)'),
  w('pomme', 'pomme', 'p.o-mm:m.(e)'),
  w('tomate', 'tomate', 't.o-m.a-t.(e)'),
  w('loup', 'loup', 'l.ou.(p)'),
  w('domino', 'domino', 'd.o-m.i-n.o'),
  w('banane', 'banane', 'b.a-n.a-n.(e)'),
  w('canard', 'canard', 'c.a-n.a.r.(d)'),
  w('bonbon', 'bonbon', 'b.on-b.on'),
  w('pantalon', 'pantalon', 'p.an-t.a-l.on'),
  w('gomme', 'gomme', 'g.o-mm:m.(e)'),
  w('roi', 'roi', 'r.oi'),
  w('lapin', 'lapin', 'l.a-p.in'),
  w('chevre', 'chèvre', 'ch.è-v.r.(e)'),
  w('tete', 'tête', 't.ê-t.(e)'),
  w('lait', 'lait', 'l.ai.(t)'),
  w('feu', 'feu', 'f.eu'),
  w('auto', 'auto', 'au-t.o'),
  w('bateau', 'bateau', 'b.a-t.eau'),
  w('zebre', 'zèbre', 'z.è-b.r.(e)'),
  w('mamie', 'mamie', 'm.a-m.i.(e)'),
  w('momie', 'momie', 'm.o-m.i.(e)'),
  w('riz', 'riz', 'r.i.(z)'),
  w('mur', 'mur', 'm.u.r'),
  w('rame', 'rame', 'r.a-m.(e)'),
  w('sirop', 'sirop', 's.i-r.o.(p)'),
  w('sofa', 'sofa', 's.o-f.a'),
  w('fil', 'fil', 'f.i.l'),
  w('farine', 'farine', 'f.a-r.i-n.(e)'),
  w('niche', 'niche', 'n.i-ch.(e)'),
  w('olive', 'olive', 'o-l.i-v.(e)'),
  w('pile', 'pile', 'p.i-l.(e)'),
  w('tapis', 'tapis', 't.a-p.i.(s)'),
  w('tortue', 'tortue', 't.o.r-t.u.(e)'),
  w('tipi', 'tipi', 't.i-p.i'),
  w('poule', 'poule', 'p.ou-l.(e)'),
  w('roue', 'roue', 'r.ou.(e)'),
  w('four', 'four', 'f.ou.r'),
  w('de', 'dé', 'd.é'),
  w('radis', 'radis', 'r.a-d.i.(s)'),
  w('robe', 'robe', 'r.o-b.(e)'),
  w('bulle', 'bulle', 'b.u-ll:l.(e)'),
  w('lavabo', 'lavabo', 'l.a-v.a-b.o'),
  w('bebe', 'bébé', 'b.é-b.é'),
  w('cube', 'cube', 'c.u-b.(e)'),
  w('cafe', 'café', 'c.a-f.é'),
  w('carotte', 'carotte', 'c.a-r.o-tt:t.(e)'),
  w('melon', 'melon', 'm.e-l.on'),
  w('pont', 'pont', 'p.on.(t)'),
  w('ballon', 'ballon', 'b.a-ll:l.on'),
  w('savon', 'savon', 's.a-v.on'),
  w('maman', 'maman', 'm.a-m.an'),
  w('banc', 'banc', 'b.an.(c)'),
  w('legume', 'légume', 'l.é-g.u-m.(e)'),
  w('gare', 'gare', 'g.a-r.(e)'),
  w('poisson', 'poisson', 'p.oi-ss:s.on'),
  w('noix', 'noix', 'n.oi.(x)'),
  w('sapin', 'sapin', 's.a-p.in'),
  w('moulin', 'moulin', 'm.ou-l.in'),
  w('fleche', 'flèche', 'f.l.è-ch.(e)'),
  w('foret', 'forêt', 'f.o-r.ê.(t)'),
  w('taupe', 'taupe', 't.au-p.(e)'),
  w('chapeau', 'chapeau', 'ch.a-p.eau'),
  w('seau', 'seau', 's.eau'),
  w('rose', 'rose', 'r.o-s:z.(e)'),
  w('valise', 'valise', 'v.a-l.i-s:z.(e)'),
  w('chemise', 'chemise', 'ch.e-m.i-s:z.(e)'),
  w('vase', 'vase', 'v.a-s:z.(e)'),
  w('balai', 'balai', 'b.a-l.ai'),
  w('pirate', 'pirate', 'p.i-r.a-t.(e)'),
  w('lion', 'lion', 'l.i-on'),
  w('ours', 'ours', 'ou.r.s'),
  w('camion', 'camion', 'c.a-m.i-on'),
  w('lampe', 'lampe', 'l.am:an-p.(e)'),
  w('dragon', 'dragon', 'd.r.a-g.on'),
  w('cadeau', 'cadeau', 'c.a-d.eau'),
  w('nid', 'nid', 'n.i.(d)'),
  w('pull', 'pull', 'p.u.ll:l'),
  w('mare', 'mare', 'm.a-r.(e)'),
  w('soupe', 'soupe', 's.ou-p.(e)'),
  w('fusee', 'fusée', 'f.u-s:z.é.(e)'),

  // --- Mots non illustrés (petits mots, verbes, prénoms) ---------------
  x('a', 'a'),
  x('il', 'i.l'),
  x('la', 'l.a'),
  x('le', 'l.e'),
  x('lu', 'l.u'),
  x('ma', 'm.a'),
  x('sa', 's.a'),
  x('ta', 't.a'),
  x('mi', 'm.i'),
  x('amie', 'a-m.i.(e)'),
  x('ami', 'a-m.i'),
  x('rit', 'r.i.(t)'),
  x('sur', 's.u.r'),
  x('salut', 's.a-l.u.(t)'),
  x('si', 's.i'),
  x('fini', 'f.i-n.i'),
  x('finie', 'f.i-n.i.(e)'),
  x('ne', 'n.e'),
  x('vole', 'v.o-l.(e)'),
  x('vite', 'v.i-t.(e)'),
  x('joli', 'j.o-l.i'),
  x('jolie', 'j.o-l.i.(e)'),
  x('pas', 'p.a.(s)'),
  x('papa', 'p.a-p.a'),
  x('petit', 'p.e-t.i.(t)'),
  x('petite', 'p.e-t.i-t.(e)'),
  x('tout', 't.ou.(t)'),
  x('tous', 't.ou.(s)'),
  x('sous', 's.ou.(s)'),
  x('nous', 'n.ou.(s)'),
  x('vous', 'v.ou.(s)'),
  x('roule', 'r.ou-l.(e)'),
  x('de', 'd.e'),
  x('dodo', 'd.o-d.o'),
  x('dort', 'd.o.r.(t)'),
  x('midi', 'm.i-d.i'),
  x('dit', 'd.i.(t)'),
  x('bravo', 'b.r.a-v.o'),
  x('bu', 'b.u'),
  x('bel', 'b.e:è.l'),
  x('bulles', 'b.u-ll:l.(e).(s)'),
  x('court', 'c.ou.r.(t)'),
  x('cours', 'c.ou.r.(s)'),
  x('copain', 'c.o-p.ain:in'),
  x('bon', 'b.on'),
  x('bonne', 'b.o-nn:n.(e)'),
  x('son', 's.on'),
  x('mon', 'm.on'),
  x('ton', 't.on'),
  x('maison', 'm.ai-s:z.on'),
  x('grand', 'g.r.an.(d)'),
  x('grande', 'g.r.an-d.(e)'),
  x('dans', 'd.an.(s)'),
  x('chante', 'ch.an-t.(e)'),
  x('gentil', 'g:j.en:an-t.i.(l)'),
  x('moi', 'm.oi'),
  x('toi', 't.oi'),
  x('voit', 'v.oi.(t)'),
  x('soir', 's.oi.r'),
  x('noir', 'n.oi.r'),
  x('fin', 'f.in'),
  x('jardin', 'j.a.r-d.in'),
  x('matin', 'm.a-t.in'),
  x('fait', 'f.ai.(t)'),
  x('mais', 'm.ai.(s)'),
  x('elle', 'e:è-ll:l.(e)'),
  x('peu', 'p.eu'),
  x('bleu', 'b.l.eu'),
  x('veut', 'v.eu.(t)'),
  x('peur', 'p.eu.r'),
  x('fleur', 'f.l.eu.r'),
  x('beau', 'b.eau'),
  x('belle', 'b.e:è-ll:l.(e)'),
  x('chaud', 'ch.au.(d)'),
  x('haut', '(h).au.(t)'),
  x('zoo', 'z.oo:o'),
  x('rose', 'r.o-s:z.(e)'),
  x('mot', 'm.o.(t)'),
  x('lis', 'l.i.(s)'),
  x('lire', 'l.i-r.(e)'),
  x('lune', 'l.u-n.(e)'),
  x('nuit', 'n.u-i.(t)'),
  x('puis', 'p.u-i.(s)'),
  x('pour', 'p.ou.r'),
  x('tombe', 't.om:on-b.(e)'),
  x('salade', 's.a-l.a-d.(e)'),
  x('limonade', 'l.i-m.o-n.a-d.(e)'),
  x('regarde', 'r.e-g.a.r-d.(e)'),
  x('ballons', 'b.a-ll:l.on.(s)'),
  x('bateaux', 'b.a-t.eau.(x)'),
  x('animal', 'a-n.i-m.a.l'),
  x('rame', 'r.a-m.(e)'),
  x('lave', 'l.a-v.(e)'),
  x('fume', 'f.u-m.(e)'),
  x('mare', 'm.a-r.(e)'),
  x('file', 'f.i-l.(e)'),
  x('mule', 'm.u-l.(e)'),
  x('rire', 'r.i-r.(e)'),
  x('ira', 'i-r.a'),
  x('va', 'v.a'),
  x('vu', 'v.u'),
  x('avion', 'a-v.i-on'),
  x('chou', 'ch.ou'),
  x('loupe', 'l.ou-p.(e)'),
  x('pépé', 'p.é-p.é'),
  x('mamie', 'm.a-m.i.(e)'),
  x('route', 'r.ou-t.(e)'),
  x('ils', 'i.l.(s)'),
  x('filent', 'f.i-l.(ent)'),
  x('volent', 'v.o-l.(ent)'),
  x('rapporte', 'r.a-pp:p.o.r-t.(e)'),
  x('soif', 's.oi.f'),
  x('boit', 'b.oi.(t)'),
  x('toute', 't.ou-t.(e)'),
  x('gros', 'g.r.o.(s)'),
  x('non', 'n.on'),
  x('eau', 'eau'),
  x('saute', 's.au-t.(e)'),
  x('met', 'm.e:è.(t)'),
  x('donne', 'd.o-nn:n.(e)'),
  x('du', 'd.u'),
  x('mal', 'm.a.l'),
  x('filé', 'f.i-l.é'),
  x('arrive', 'a-rr:r.i-v.(e)'),
  x('tire', 't.i-r.(e)'),
  x('sonne', 's.o-nn:n.(e)'),
  n('lili', 'Lili', 'l.i-l.i'),
  n('lola', 'Lola', 'l.o-l.a'),
  n('lulu', 'Lulu', 'l.u-l.u'),
  n('remi', 'Rémi', 'r.é-m.i'),
  n('samir', 'Samir', 's.a-m.i.r'),
  n('nina', 'Nina', 'n.i-n.a'),
  n('timo', 'Timo', 't.i-m.o'),
  n('plume', 'Plume', 'p.l.u-m.(e)'),
];

/**
 * Index par texte en minuscules (sert au découpage des histoires).
 * Les doublons de texte sont tolérés tant que leur découpage est identique.
 */
export function buildLexiconIndex(entries: readonly LexiconEntry[]): Map<string, LexiconEntry> {
  const index = new Map<string, LexiconEntry>();
  for (const e of entries) {
    const key = e.text.toLowerCase();
    const prev = index.get(key);
    if (prev && prev.seg !== e.seg) {
      throw new Error(`Découpages différents pour « ${e.text} » : ${prev.seg} / ${e.seg}`);
    }
    if (!prev || e.img) index.set(key, e);
  }
  return index;
}

export const LEXICON_INDEX = buildLexiconIndex(LEXICON);

export const ILLUSTRATED: readonly LexiconEntry[] = LEXICON.filter((e) => e.img);
