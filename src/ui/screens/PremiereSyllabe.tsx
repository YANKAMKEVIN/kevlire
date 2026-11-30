/**
 * La première minute avec Plume : l'enfant lit sa première syllabe avant
 * même de dire son prénom. Le résultat d'abord, le formulaire ensuite.
 */
import type { JSX } from 'preact';
import { useEffect, useReducer } from 'preact/hooks';
import { playSfx } from '../../audio/sfx';
import { useApp } from '../../app/context';
import { grapheme } from '../../content/graphemes';
import { FIRST_LINES, FIRST_START, FIRST_SYLLABLE, firstReducer } from '../../domain/firstSyllable';
import { Bouton, Confettis, Etoiles, Plume } from '../components/kit';

export function PremiereSyllabe({ onDone }: { onDone: () => void }): JSX.Element {
  const { speaker } = useApp();
  const [s, send] = useReducer(firstReducer, FIRST_START);
  const c = grapheme(FIRST_SYLLABLE.consonant);
  const v = grapheme(FIRST_SYLLABLE.vowel);

  useEffect(() => {
    let alive = true;
    speaker.cancel();
    void speaker.say(FIRST_LINES[s.step]);
    if (s.step === 'assemble') {
      void (async () => {
        await speaker.say(c.say, { sound: true });
        await speaker.say(v.say, { sound: true });
        if (alive) playSfx('glisse');
        await speaker.say(FIRST_SYLLABLE.syllable);
        if (alive) send({ type: 'assemble-fini' });
      })();
    }
    if (s.step === 'bravo') playSfx('fanfare');
    return () => {
      alive = false;
    };
  }, [s.step]);

  const touche = (letter: 'c' | 'v'): void => {
    playSfx('tap');
    void speaker.say((letter === 'c' ? c : v).say, { sound: true });
    send({ type: 'touche', letter });
  };

  const fused = s.step !== 'ecoute';
  return (
    <section class={`premiere premiere--${s.step}`} data-testid="premiere-syllabe" data-etape={s.step}>
      {s.step === 'bravo' && <Confettis />}
      <div class="premiere__plume">
        <Plume pose={s.step === 'bravo' ? 'joie' : 'parle'} size={110} class={s.step === 'bravo' ? 'saute' : ''} />
        <p class="bulle-dialogue premiere__bulle" aria-live="polite">
          {FIRST_LINES[s.step]}
        </p>
      </div>

      {s.step === 'bravo' ? (
        <div class="premiere__bravo">
          <span class="premiere__syllabe premiere__syllabe--lue lettre">{FIRST_SYLLABLE.syllable}</span>
          <Etoiles n={3} size={44} />
          <Bouton tone="menthe" big icon="suivant" onClick={onDone} testid="premiere-suite">
            Je veux continuer !
          </Bouton>
        </div>
      ) : s.step === 'lis' ? (
        <button
          type="button"
          class="premiere__syllabe lettre"
          data-testid="premiere-ma"
          onClick={() => {
            playSfx('bon');
            speaker.cancel();
            void speaker.say(FIRST_SYLLABLE.syllable);
            send({ type: 'lu' });
          }}
        >
          <span class="fusion__c">{c.display}</span>
          <span class="fusion__v">{v.display}</span>
        </button>
      ) : (
        <div class={`fusion premiere__fusion${fused ? ' fusion--glisse' : ''}`}>
          <button
            type="button"
            class={`fusion__c lettre${s.heard.includes('c') ? ' premiere__lettre--ok' : ' premiere__lettre--appel'}`}
            disabled={fused}
            aria-label={`Lettre ${c.display}`}
            data-testid="premiere-c"
            onClick={() => touche('c')}
          >
            {c.display}
          </button>
          <button
            type="button"
            class={`fusion__v lettre${s.heard.includes('v') ? ' premiere__lettre--ok' : ' premiere__lettre--appel'}`}
            disabled={fused}
            aria-label={`Lettre ${v.display}`}
            data-testid="premiere-v"
            onClick={() => touche('v')}
          >
            {v.display}
          </button>
        </div>
      )}
      {s.step !== 'bravo' && (
        <button type="button" class="premiere__passer" onClick={onDone} data-testid="premiere-passer">
          Passer
        </button>
      )}
    </section>
  );
}
