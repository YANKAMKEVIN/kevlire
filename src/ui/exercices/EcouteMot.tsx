import type { JSX } from 'preact';
import type { Exercise } from '../../domain/exercises';
import { illustratedWord } from '../../domain/exercises';
import { useProfile } from '../../app/context';
import { Mot } from '../components/Mot';
import { Consigne, useAttempts, useConsigne, type ExerciceProps } from './common';

/** Entendre un mot, toucher le mot écrit. */
export function EcouteMot({ ex, onDone }: ExerciceProps<Extract<Exercise, { type: 'ecoute-mot' }>>): JSX.Element {
  const [profile] = useProfile();
  const word = illustratedWord(ex.word);
  const { choose, stateOf, solved } = useAttempts(ex.word, onDone);
  const replay = useConsigne([['Écoute bien, et touche le mot :'], [word.text]], `ecoute-${ex.word}-${ex.options.join()}`);
  return (
    <div class="exo">
      <Consigne onReplay={replay}>Quel mot entends-tu ?</Consigne>
      <div class="choix choix--mots">
        {ex.options.map((id) => (
          <button
            key={id}
            type="button"
            class={`carte-mot carte-mot--${stateOf(id)}`}
            data-choix={id}
            data-testid="choix"
            disabled={solved}
            onClick={() => choose(id)}
          >
            <Mot entry={illustratedWord(id)} greyMute={profile.settings.greyMute} />
          </button>
        ))}
      </div>
    </div>
  );
}
