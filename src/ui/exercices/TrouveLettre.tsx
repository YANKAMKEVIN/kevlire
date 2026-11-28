import type { JSX } from 'preact';
import { grapheme } from '../../content/graphemes';
import type { Exercise } from '../../domain/exercises';
import { CarteLettre } from '../components/Mot';
import { Consigne, useAttempts, useConsigne, type ExerciceProps } from './common';

/** On entend un son, on touche la lettre. */
export function TrouveLettre({ ex, onDone }: ExerciceProps<Extract<Exercise, { type: 'trouve-lettre' }>>): JSX.Element {
  const g = grapheme(ex.grapheme);
  const { choose, stateOf, solved } = useAttempts(ex.grapheme, onDone);
  const replay = useConsigne([['Touche la lettre qui fait'], [g.say, { sound: true }]], `lettre-${ex.grapheme}-${ex.options.join()}`);
  return (
    <div class="exo">
      <Consigne onReplay={replay}>Quelle lettre fait ce son ?</Consigne>
      <div class={`choix choix--lettres choix--${ex.options.length}`}>
        {ex.options.map((o) => (
          <CarteLettre key={o} g={grapheme(o).display} state={stateOf(o)} disabled={solved} testid="choix" onClick={() => choose(o)} />
        ))}
      </div>
    </div>
  );
}
