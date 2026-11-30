/**
 * Fin de séance : étoiles, autocollant gagné, histoire débloquée.
 */
import type { JSX } from 'preact';
import { useEffect } from 'preact/hooks';
import { useApp } from '../../app/context';
import { grapheme } from '../../content/graphemes';
import { LESSONS, WORLDS, type WorldId } from '../../content/lessons';
import type { CompletionReward } from '../../domain/progress';
import type { LessonOutcome } from '../../domain/session';
import { Bouton, Confettis, Etoiles, Illus, Plume } from '../components/kit';

export function stickerIllus(lessonId: string): string {
  const l = LESSONS.find((x) => x.id === lessonId);
  return l ? grapheme(l.graphemes[0]!).cue : 'etoile';
}

const MESSAGES: Record<1 | 2 | 3, string> = {
  1: 'Tu as fini ! On s’entraîne encore un peu ?',
  2: 'Très bien ! Tu progresses vite.',
  3: 'Extraordinaire ! Trois étoiles !',
};

export function Bilan(props: {
  kind: 'lecon' | 'revision';
  lessonN: number;
  outcome: LessonOutcome;
  reward: CompletionReward | null;
  diploma?: WorldId | null;
}): JSX.Element {
  const { go, speaker } = useApp();
  const { outcome, reward } = props;
  const message = props.kind === 'revision' ? 'Révision terminée ! Ta mémoire est en forme.' : MESSAGES[outcome.stars];
  useEffect(() => {
    speaker.cancel();
    void speaker.say(message);
    if (reward?.sticker) void speaker.say('Tu as gagné un autocollant !');
    if (reward?.story) void speaker.say('Et une nouvelle histoire t’attend !');
    if (props.diploma) void speaker.say('Tu as fini tout un monde ! Voici ton diplôme !');
  }, []);

  return (
    <main class="ecran bilan" data-testid="bilan">
      <Confettis />
      <div class="bilan__carte">
        <Plume pose="joie" size={150} class="saute" />
        <h1 class="bilan__titre">{props.kind === 'lecon' ? `Leçon ${props.lessonN} réussie !` : 'Révision réussie !'}</h1>
        <div class="bilan__etoiles" data-etoiles={outcome.stars}>
          <Etoiles n={outcome.stars} size={56} />
        </div>
        <p class="bilan__message">{message}</p>
        <p class="bilan__score">
          {outcome.firstTry} bonne{outcome.firstTry > 1 ? 's' : ''} réponse{outcome.firstTry > 1 ? 's' : ''} du premier coup sur {outcome.scored}
        </p>
        {reward?.sticker && (
          <div class="bilan__autocollant" data-testid="autocollant-gagne">
            <div class="autocollant autocollant--nouveau">
              <Illus id={stickerIllus(reward.sticker)} size={110} />
            </div>
            <span>Nouvel autocollant !</span>
          </div>
        )}
        {props.diploma && (
          <div class="bilan__diplome" data-testid="diplome-gagne">
            <span>Diplôme gagné : {WORLDS.find((w) => w.id === props.diploma)?.name}</span>
          </div>
        )}
        <div class="bilan__actions">
          {props.diploma && (
            <Bouton tone="tournesol" big icon="diplome" onClick={() => go({ name: 'diplomes', open: props.diploma! })} testid="voir-diplome">
              Voir mon diplôme
            </Bouton>
          )}
          {reward?.story && (
            <Bouton tone="prune" big icon="livre" onClick={() => go({ name: 'histoire', id: reward.story!.id })} testid="lire-histoire">
              Lire « {reward.story.title} »
            </Bouton>
          )}
          <Bouton tone="menthe" big icon="suivant" onClick={() => go({ name: 'carte' })} testid="continuer-carte">
            Continuer
          </Bouton>
        </div>
      </div>
    </main>
  );
}
