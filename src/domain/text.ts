/**
 * Découpage d'un texte d'histoire en jetons affichables et cliquables, et
 * calcul de la « déchiffrabilité » de chaque mot.
 */
import { GRAPHEME_LESSON } from '../content/lessons';
import { LEXICON_INDEX, type LexiconEntry } from '../content/lexicon';
import { MOTS_OUTILS_INDEX, type MotOutil } from '../content/motsOutils';
import { graphemesOf, parseSeg, type ParsedWord } from '../content/parse';

export type Token =
  | { readonly kind: 'word'; readonly text: string; readonly entry: LexiconEntry; readonly parsed: ParsedWord }
  | { readonly kind: 'outil'; readonly text: string; readonly outil: MotOutil }
  | { readonly kind: 'unknown'; readonly text: string }
  | { readonly kind: 'punct'; readonly text: string };

const parsedCache = new Map<string, ParsedWord>();
export function parsedEntry(entry: LexiconEntry): ParsedWord {
  let parsed = parsedCache.get(entry.id);
  if (!parsed) {
    parsed = parseSeg(entry.seg);
    parsedCache.set(entry.id, parsed);
  }
  return parsed;
}

/** Leçon à partir de laquelle un mot est entièrement déchiffrable. */
export function wordLesson(entry: LexiconEntry): number {
  let max = 0;
  for (const g of graphemesOf(parsedEntry(entry))) {
    const n = GRAPHEME_LESSON.get(g);
    if (n === undefined) return Number.POSITIVE_INFINITY;
    max = Math.max(max, n);
  }
  return max;
}

// Un mot = lettres (avec accents) éventuellement suivies d'une apostrophe élidée.
const TOKEN_RE = /([A-Za-zÀ-ÖØ-öø-ÿœŒ]+['’]?)|([^A-Za-zÀ-ÖØ-öø-ÿœŒ]+)/g;

export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  for (const m of text.matchAll(TOKEN_RE)) {
    const [raw, word, other] = m;
    if (other !== undefined) {
      tokens.push({ kind: 'punct', text: other });
      continue;
    }
    const display = (word ?? raw).replace('’', "'");
    const key = display.toLowerCase();
    const outil = MOTS_OUTILS_INDEX.get(key);
    const entry = LEXICON_INDEX.get(key);
    if (outil) {
      tokens.push({ kind: 'outil', text: display, outil });
    } else if (entry) {
      tokens.push({ kind: 'word', text: display, entry, parsed: parsedEntry(entry) });
    } else {
      tokens.push({ kind: 'unknown', text: display });
    }
  }
  return tokens;
}

export interface DecodabilityIssue {
  readonly word: string;
  readonly reason: string;
}

/** Vérifie qu'un texte est lisible à la fin de la leçon `n`. */
export function decodabilityIssues(text: string, n: number): DecodabilityIssue[] {
  const issues: DecodabilityIssue[] = [];
  for (const t of tokenize(text)) {
    if (t.kind === 'unknown') issues.push({ word: t.text, reason: 'absent du lexique' });
    if (t.kind === 'outil' && t.outil.from > n) {
      issues.push({ word: t.text, reason: `mot-outil vu en leçon ${t.outil.from}` });
    }
    if (t.kind === 'word') {
      const need = wordLesson(t.entry);
      if (need > n) issues.push({ word: t.text, reason: `déchiffrable en leçon ${need}` });
    }
  }
  return issues;
}

/** Texte à faire dire par la voix pour un jeton. */
export function spokenText(t: Token): string {
  if (t.kind === 'outil') return t.outil.say ?? t.text;
  return t.text;
}
