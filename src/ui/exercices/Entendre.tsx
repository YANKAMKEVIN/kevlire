import type { JSX } from 'preact';
import { grapheme } from '../../content/graphemes';
import type { Exercise } from '../../domain/exercises';
import { illustratedWord } from '../../domain/exercises';
import { Illus } from '../components/kit';
import { Consigne, useAttempts, useConsigne, useSay, type ExerciceProps } from './common';

/** « Touche l'image où tu entends le son. » */
export function Entendre({ ex, onDone }: ExerciceProps<Extract<Exercise, { type: 'entendre' }>>): JSX.Element {
  const g = grapheme(ex.grapheme);
  const say = useSay();
  const { choose, stateOf, solved } = useAttempts(ex.answer, onDone);
  const replay = useConsigne([['Où entends-tu le son'], [g.say, { sound: true }]], `entendre-${ex.answer}-${ex.options.join()}`);
  return (
    <div class="exo">
      <Consigne onReplay={replay}>{`Où entends-tu « ${g.display} » ?`}</Consigne>
      <div class={`choix choix--images choix--${ex.options.length}`}>
        {ex.options.map((id) => {
          const w = illustratedWord(id);
          return (
            <button
              key={id}
              type="button"
              class={`carte-image carte-image--${stateOf(id)}`}
              data-choix={id}
              data-testid="choix"
              disabled={solved}
              aria-label={w.text}
              onClick={() => {
                void say(w.text);
                choose(id);
              }}
            >
              <Illus id={id} size={150} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
