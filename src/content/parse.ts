/**
 * Analyse de la notation de découpage du lexique (voir lexicon.ts).
 */
export interface Piece {
  /** Lettres écrites. */
  readonly written: string;
  /** Graphème lu, ou `null` pour une lettre muette. */
  readonly grapheme: string | null;
}

export interface Syllable {
  readonly pieces: readonly Piece[];
}

export interface ParsedWord {
  readonly syllables: readonly Syllable[];
}

export function parseSeg(seg: string): ParsedWord {
  if (seg.trim() !== seg || seg.length === 0) throw new Error(`Découpage vide ou mal formé : « ${seg} »`);
  const syllables = seg.split('-').map((syl): Syllable => {
    if (!syl) throw new Error(`Syllabe vide dans « ${seg} »`);
    const pieces = syl.split('.').map((tok): Piece => {
      if (!tok) throw new Error(`Graphème vide dans « ${seg} »`);
      const mute = /^\((.+)\)$/.exec(tok);
      if (mute) return { written: mute[1]!, grapheme: null };
      const [written, grapheme, extra] = tok.split(':');
      if (extra !== undefined || !written) throw new Error(`Jeton invalide « ${tok} » dans « ${seg} »`);
      return { written, grapheme: grapheme ?? written };
    });
    return { pieces };
  });
  return { syllables };
}

/** Toutes les pièces du mot, dans l'ordre. */
export function pieces(word: ParsedWord): Piece[] {
  return word.syllables.flatMap((s) => s.pieces);
}

/** Le mot écrit reconstitué à partir du découpage. */
export function writtenOf(word: ParsedWord): string {
  return pieces(word)
    .map((p) => p.written)
    .join('');
}

/** Graphèmes lus (sans les lettres muettes), avec répétitions. */
export function graphemesOf(word: ParsedWord): string[] {
  return pieces(word)
    .map((p) => p.grapheme)
    .filter((g): g is string => g !== null);
}

/** Texte écrit de chaque syllabe (lettres muettes comprises). */
export function syllableTexts(word: ParsedWord): string[] {
  return word.syllables.map((s) => s.pieces.map((p) => p.written).join(''));
}

/**
 * Une syllabe « orale » prononçable par la synthèse vocale : on retire les
 * lettres muettes finales pour ne pas les faire prononcer.
 */
export function syllableSpoken(s: Syllable): string {
  return s.pieces
    .filter((p) => p.grapheme !== null)
    .map((p) => p.written)
    .join('');
}
