import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { playSfx } from '../../audio/sfx';
import type { Exercise } from '../../domain/exercises';
import { illustratedWord, wordSyllables } from '../../domain/exercises';
import { Illus } from '../components/kit';
import { Consigne, SUCCESS_DELAY, useConsigne, useSay, type ExerciceProps } from './common';

/** Remettre les syllabes dans l'ordre (en touchant les étiquettes). */
export function Construis({ ex, onDone }: ExerciceProps<Extract<Exercise, { type: 'construis' }>>): JSX.Element {
  const word = illustratedWord(ex.word);
  const target = wordSyllables(ex.word);
  const say = useSay();
  /** Indices des étiquettes placées, dans l'ordre. */
  const [placed, setPlaced] = useState<number[]>([]);
  const [errors, setErrors] = useState(0);
  const [state, setState] = useState<'jeu' | 'faux' | 'juste'>('jeu');
  const replay = useConsigne([['Construis le mot :'], [word.text]], `construis-${ex.word}-${ex.tiles.join()}`);

  const place = (i: number): void => {
    if (state !== 'jeu' || placed.includes(i)) return;
    playSfx('tap');
    void say(ex.tiles[i]!);
    const next = [...placed, i];
    setPlaced(next);
    if (next.length < target.length) return;
    const built = next.map((k) => ex.tiles[k]);
    if (built.join('|') === target.join('|')) {
      setState('juste');
      playSfx('bon');
      void say(word.text);
      setTimeout(() => onDone(errors === 0), SUCCESS_DELAY + 300);
    } else {
      setState('faux');
      playSfx('oups');
      setErrors((e) => e + 1);
      setTimeout(() => {
        setPlaced([]);
        setState('jeu');
      }, 900);
    }
  };
  const unplace = (pos: number): void => {
    if (state !== 'jeu') return;
    setPlaced(placed.slice(0, pos));
  };
  // Indice après deux erreurs : la première syllabe est montrée.
  const hint = errors >= 2 ? target[placed.length] : undefined;

  return (
    <div class="exo">
      <Consigne onReplay={replay}>Construis le mot !</Consigne>
      <div class="construis">
        <Illus id={ex.word} size={130} />
        <div class={`construis__cases construis__cases--${state}`} data-testid="cases">
          {target.map((_, pos) => {
            const k = placed[pos];
            return (
              <button key={pos} type="button" class={`case${k !== undefined ? ' case--pleine' : ''}`} onClick={() => unplace(pos)} aria-label={`case ${pos + 1}`}>
                <span class="lettre">{k !== undefined ? ex.tiles[k] : ''}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div class="choix choix--etiquettes">
        {ex.tiles.map((t, i) => (
          <button
            key={i}
            type="button"
            class={`etiquette${placed.includes(i) ? ' etiquette--utilisee' : ''}${hint === t && !placed.includes(i) ? ' etiquette--indice' : ''}`}
            data-choix={t}
            data-testid="etiquette"
            disabled={placed.includes(i) || state !== 'jeu'}
            onClick={() => place(i)}
          >
            <span class="lettre">{t}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
