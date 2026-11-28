import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { grapheme } from '../../content/graphemes';
import type { Exercise } from '../../domain/exercises';
import { playSfx } from '../../audio/sfx';
import { useApp } from '../../app/context';
import { Bouton } from '../components/kit';
import { CarteLettre } from '../components/Mot';
import { Consigne, useAttempts, useSay, type ExerciceProps } from './common';

/**
 * Fusion syllabique : la consonne glisse vers la voyelle (« lll… a… la ! »),
 * puis l'enfant retrouve la syllabe entendue parmi d'autres.
 */
export function Fusion({ ex, onDone }: ExerciceProps<Extract<Exercise, { type: 'fusion' }>>): JSX.Element {
  const c = grapheme(ex.consonant);
  const v = grapheme(ex.vowel);
  const say = useSay();
  const { speaker } = useApp();
  const [phase, setPhase] = useState<'avant' | 'glisse' | 'choix'>('avant');
  const { choose, stateOf, solved } = useAttempts(ex.syllable, onDone);

  const demo = async (): Promise<void> => {
    speaker.cancel();
    setPhase('avant');
    await say(c.say, { sound: true });
    await say(v.say, { sound: true });
    setPhase('glisse');
    playSfx('glisse');
    await say(ex.syllable);
  };
  useEffect(() => {
    void demo();
    return () => speaker.cancel();
  }, [ex.syllable]);

  const ask = (): void => {
    setPhase('choix');
    speaker.cancel();
    void say('Touche la syllabe que tu entends :').then(() => say(ex.syllable));
  };

  if (phase !== 'choix') {
    return (
      <div class="exo">
        <Consigne onReplay={() => void demo()}>J’assemble les sons…</Consigne>
        <div class={`fusion fusion--${phase}`} aria-live="polite">
          <span class="fusion__c lettre">{c.display}</span>
          <span class="fusion__v lettre">{v.display}</span>
        </div>
        <div class="exo__actions">
          <Bouton tone="menthe" big icon="suivant" onClick={ask} testid="continuer">
            À moi !
          </Bouton>
        </div>
      </div>
    );
  }
  return (
    <div class="exo">
      <Consigne onReplay={() => void say(ex.syllable)}>Quelle syllabe entends-tu ?</Consigne>
      <div class={`choix choix--lettres choix--${ex.options.length}`}>
        {ex.options.map((o) => (
          <CarteLettre key={o} g={o} state={stateOf(o)} disabled={solved} testid="choix" onClick={() => choose(o)} />
        ))}
      </div>
    </div>
  );
}
