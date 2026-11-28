/**
 * Affichage d'un mot « méthode syllabique » : syllabes de couleurs alternées,
 * lettres muettes en gris, et graphème étudié mis en valeur.
 */
import type { JSX } from 'preact';
import type { LexiconEntry } from '../../content/lexicon';
import { parsedEntry } from '../../domain/text';

export function Mot(props: {
  entry: LexiconEntry;
  /** Graphème à surligner. */
  highlight?: string;
  /** Couleurs de syllabes (désactivées pour la lecture d'histoire). */
  syllables?: boolean;
  greyMute?: boolean;
  class?: string;
  /** Mettre une majuscule initiale (début de phrase). */
  capital?: boolean;
}): JSX.Element {
  const { entry, highlight, syllables = true, greyMute = true } = props;
  const parsed = parsedEntry(entry);
  let first = true;
  return (
    <span class={`mot lettre ${props.class ?? ''}`} aria-label={entry.text} data-mot={entry.id}>
      {parsed.syllables.map((syl, i) => (
        <span key={i} class={syllables ? `syl syl--${i % 2}` : 'syl'} aria-hidden="true">
          {syl.pieces.map((pc, j) => {
            let text = pc.written;
            if (first && (entry.name || props.capital)) text = text.charAt(0).toUpperCase() + text.slice(1);
            first = false;
            const cls = [
              pc.grapheme === null && greyMute ? 'muette' : '',
              highlight && pc.grapheme === highlight ? 'cible' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <span key={j} class={cls || undefined}>
                {text}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

/** Une carte-lettre géante (graphème). */
export function CarteLettre(props: {
  g: string;
  onClick?: () => void;
  state?: 'neutre' | 'juste' | 'faux' | 'indice';
  disabled?: boolean;
  testid?: string;
  small?: boolean;
}): JSX.Element {
  const st = props.state ?? 'neutre';
  return (
    <button
      type="button"
      class={`carte-lettre carte-lettre--${st}${props.g.length > 2 ? ' carte-lettre--longue' : ''}${props.small ? ' carte-lettre--petite' : ''}`}
      onClick={props.onClick}
      disabled={props.disabled}
      data-testid={props.testid}
      data-choix={props.g}
      aria-label={`lettre ${props.g}`}
    >
      <span class="lettre">{props.g}</span>
    </button>
  );
}
