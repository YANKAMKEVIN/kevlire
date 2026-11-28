/**
 * Logique commune aux exercices à choix : erreurs, indice, réussite.
 */
import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { playSfx } from '../../audio/sfx';
import { useApp } from '../../app/context';
import type { SpeechOptions } from '../../audio/speech';
import { Icon } from '../components/icons';

export type ChoiceState = 'neutre' | 'juste' | 'faux' | 'indice';

export interface ExerciceProps<E> {
  readonly ex: E;
  /** Appelé une fois l'exercice réussi ; `firstTry` = sans erreur. */
  readonly onDone: (firstTry: boolean) => void;
}

/** Délai avant de passer à la suite après une bonne réponse. */
export const SUCCESS_DELAY = 1100;

export function useAttempts(correct: string, onDone: (firstTry: boolean) => void, onSuccess?: () => Promise<void> | void) {
  const [wrong, setWrong] = useState<ReadonlySet<string>>(new Set());
  const [solved, setSolved] = useState(false);
  const errors = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const choose = (opt: string): boolean => {
    if (solved || wrong.has(opt)) return false;
    if (opt === correct) {
      setSolved(true);
      playSfx('bon');
      const first = errors.current === 0;
      void Promise.all([Promise.resolve(onSuccess?.()), new Promise((r) => setTimeout(r, SUCCESS_DELAY))]).then(() =>
        doneRef.current(first),
      );
      return true;
    }
    errors.current += 1;
    playSfx('oups');
    setWrong(new Set([...wrong, opt]));
    return false;
  };

  const stateOf = (opt: string): ChoiceState => {
    if (opt === correct && solved) return 'juste';
    if (wrong.has(opt)) return 'faux';
    if (opt === correct && errors.current >= 2) return 'indice';
    return 'neutre';
  };

  return { choose, stateOf, solved, errors: errors.current };
}

/** Parler, en tenant compte des réglages de l'enfant. */
export function useSay(): (text: string, opts?: SpeechOptions) => Promise<void> {
  const { speaker } = useApp();
  return (text, opts) => speaker.say(text, opts);
}

/** Dit une consigne à l'apparition de l'exercice. */
export function useConsigne(lines: readonly (readonly [string, SpeechOptions?])[], key: string): () => void {
  const { speaker } = useApp();
  const play = (): void => {
    speaker.cancel();
    for (const [text, opts] of lines) void speaker.say(text, opts);
  };
  useEffect(() => {
    play();
    return () => speaker.cancel();
  }, [key]);
  return play;
}

export function Consigne(props: { children: string; onReplay: () => void }): JSX.Element {
  return (
    <div class="consigne">
      <button type="button" class="consigne__son" aria-label="Réécouter la consigne" data-testid="reecouter" onClick={props.onReplay}>
        <Icon name="son" size={30} />
      </button>
      <p class="consigne__texte">{props.children}</p>
    </div>
  );
}
