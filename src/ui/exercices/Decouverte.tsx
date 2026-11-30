import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { grapheme } from '../../content/graphemes';
import { illustratedWord } from '../../domain/exercises';
import { Bouton, Illus } from '../components/kit';
import { Mot } from '../components/Mot';
import { Consigne, useConsigne, useSay, type ExerciceProps } from './common';

/** Présentation d'un nouveau son. */
export function Decouverte({ ex, onDone }: ExerciceProps<{ type: 'decouverte'; grapheme: string }>): JSX.Element {
  const g = grapheme(ex.grapheme);
  const cue = illustratedWord(g.cue);
  const say = useSay();
  const [taps, setTaps] = useState(0);
  const replay = useConsigne(
    [
      ['Voici un nouveau son !'],
      [g.say, { sound: true }],
      ['comme dans…'],
      [cue.text],
      ['Touche la lettre pour l’entendre.'],
    ],
    `decouverte-${g.id}`,
  );
  const hear = (): void => {
    setTaps((t) => t + 1);
    void say(g.say, { sound: true });
  };
  return (
    <div class="exo exo--decouverte">
      <Consigne onReplay={replay}>Un nouveau son !</Consigne>
      <div class="decouverte">
        <button type="button" class="decouverte__lettre lettre" onClick={hear} data-testid="lettre-geante" aria-label={`Écouter le son ${g.display}`}>
          {g.display}
          <span class="decouverte__onde" key={taps} aria-hidden="true" />
        </button>
        <button type="button" class="decouverte__repere" onClick={() => void say(cue.text)} aria-label={`Écouter ${cue.text}`}>
          <Illus id={cue.id} size={150} />
          <Mot entry={cue} highlight={g.id} syllables={false} />
        </button>
      </div>
      <div class="exo__actions">
        <Bouton tone="menthe" big icon="suivant" onClick={() => onDone(true)} testid="continuer">
          J’ai compris
        </Bouton>
      </div>
    </div>
  );
}
