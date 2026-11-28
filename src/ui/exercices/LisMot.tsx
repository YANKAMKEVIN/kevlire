import type { JSX } from 'preact';
import type { Exercise } from '../../domain/exercises';
import { illustratedWord } from '../../domain/exercises';
import { useProfile } from '../../app/context';
import { Illus } from '../components/kit';
import { Mot } from '../components/Mot';
import { Consigne, useAttempts, useConsigne, useSay, type ExerciceProps } from './common';

/** Lire un mot, toucher l'image correspondante. */
export function LisMot({ ex, onDone }: ExerciceProps<Extract<Exercise, { type: 'lis-mot' }>>): JSX.Element {
  const [profile] = useProfile();
  const word = illustratedWord(ex.word);
  const say = useSay();
  const { choose, stateOf, solved } = useAttempts(ex.word, onDone, () => say(word.text));
  const replay = useConsigne([['Lis le mot, et touche la bonne image.']], `lis-${ex.word}-${ex.options.join()}`);
  return (
    <div class="exo">
      <Consigne onReplay={replay}>Lis le mot !</Consigne>
      <div class="mot-a-lire" data-testid="mot-a-lire">
        <Mot entry={word} greyMute={profile.settings.greyMute} />
      </div>
      <div class={`choix choix--images choix--${ex.options.length}`}>
        {ex.options.map((id) => (
          <button
            key={id}
            type="button"
            class={`carte-image carte-image--${stateOf(id)}`}
            data-choix={id}
            data-testid="choix"
            disabled={solved}
            aria-label={`image ${id}`}
            onClick={() => choose(id)}
          >
            <Illus id={id} size={130} />
          </button>
        ))}
      </div>
    </div>
  );
}
