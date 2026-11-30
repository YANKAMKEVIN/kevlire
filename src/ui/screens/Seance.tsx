/**
 * Le lecteur de séance : enchaîne les exercices, remet en fin de séance ceux
 * qui ont été ratés (une fois), enregistre la maîtrise, puis affiche le bilan.
 */
import type { JSX } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import { playSfx } from '../../audio/sfx';
import { useApp, useProfile } from '../../app/context';
import { LESSONS, type WorldId } from '../../content/lessons';
import { correctAnswer, exerciseItem, type Exercise } from '../../domain/exercises';
import { diplomaUnlockedBy } from '../../domain/diplomas';
import { addPractice, applyAnswer, completeLesson, type CompletionReward } from '../../domain/progress';
import { createRng } from '../../domain/rng';
import { buildLessonSession, buildReviewSession, scoreSession, type LessonOutcome } from '../../domain/session';
import { Exercice } from '../exercices/Exercice';
import { BoutonRond, Plume } from '../components/kit';
import { Bilan } from './Bilan';

const E2E = typeof location !== 'undefined' && new URLSearchParams(location.search).has('e2e');
const ENCOURAGEMENTS = ['Bravo !', 'Super !', 'Génial !', 'Bien joué !', 'Tu lis comme un grand !', 'Parfait !'];

export function Seance({ kind, lessonN }: { kind: 'lecon' | 'revision'; lessonN: number }): JSX.Element {
  const { go, today, speaker } = useApp();
  const [profile, setProfile] = useProfile();
  const started = useRef(Date.now());
  const session = useMemo(() => {
    const rng = createRng(Date.now() ^ (lessonN * 7919));
    const l = LESSONS[lessonN - 1]!;
    return kind === 'lecon' ? buildLessonSession(l, profile.mastery, rng) : buildReviewSession(lessonN, profile.mastery, rng, today());
    // La séance est figée à l'ouverture de l'écran.
  }, [kind, lessonN]);

  const [queue, setQueue] = useState<readonly Exercise[]>(session.exercises);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<{ scored: boolean; firstTry: boolean }[]>([]);
  const [retried, setRetried] = useState<ReadonlySet<number>>(new Set());
  const [cheer, setCheer] = useState<string | null>(null);
  const [end, setEnd] = useState<{ outcome: LessonOutcome; reward: CompletionReward | null; diploma: WorldId | null } | null>(null);
  const current = queue[index];

  const finish = (all: { scored: boolean; firstTry: boolean }[], p: typeof profile): void => {
    const outcome = scoreSession(all);
    const seconds = Math.min(1800, (Date.now() - started.current) / 1000);
    let next = addPractice(p, today(), seconds);
    let reward: CompletionReward | null = null;
    let diploma: WorldId | null = null;
    if (kind === 'lecon') {
      reward = completeLesson(next, LESSONS[lessonN - 1]!, outcome, today());
      diploma = diplomaUnlockedBy(next, reward.profile);
      next = reward.profile;
    }
    setProfile(next);
    playSfx('fanfare');
    setEnd({ outcome, reward, diploma });
  };

  const onDone = (firstTry: boolean): void => {
    if (!current) return;
    const item = exerciseItem(current);
    // Seule la première rencontre d'un exercice compte dans la note.
    const isRetry = retried.has(index);
    let p = profile;
    if (item) p = applyAnswer(p, item, firstTry, today());
    const res = isRetry ? results : [...results, { scored: item !== null, firstTry }];
    let nextQueue = queue;
    let nextRetried = retried;
    if (item && !firstTry && !isRetry) {
      nextQueue = [...queue, current];
      nextRetried = new Set([...retried, queue.length]);
    }
    if (item && firstTry) setCheer(ENCOURAGEMENTS[(index * 3 + res.length) % ENCOURAGEMENTS.length]!);
    else setCheer(null);
    setResults(res);
    setQueue(nextQueue);
    setRetried(nextRetried);
    if (index + 1 >= nextQueue.length) {
      finish(res, p);
    } else {
      if (item) setProfile(p);
      setIndex(index + 1);
    }
  };

  const quit = (): void => {
    speaker.cancel();
    go({ name: 'carte' });
  };

  if (end) {
    return <Bilan kind={kind} lessonN={lessonN} outcome={end.outcome} reward={end.reward} diploma={end.diploma} />;
  }
  const progress = queue.length === 0 ? 0 : index / queue.length;
  return (
    <main class="ecran seance" data-testid="seance" data-type={current?.type} data-reponse={E2E && current ? correctAnswer(current) : undefined}>
      <header class="seance__haut">
        <BoutonRond icon="fermer" label="Quitter la séance" onClick={quit} testid="quitter" />
        <div class="progression" role="progressbar" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={index}>
          <div class="progression__remplie" style={{ width: `${Math.max(4, progress * 100)}%` }} />
        </div>
        <span class="seance__compte">
          {index + 1}/{queue.length}
        </span>
      </header>
      <section class="seance__corps">{current && <Exercice key={`${index}-${current.type}`} ex={current} onDone={onDone} />}</section>
      <footer class="seance__plume" aria-hidden="true">
        <Plume pose={cheer ? 'joie' : 'idle'} size={86} class={cheer ? 'saute' : ''} />
        {cheer && (
          <span class="seance__bravo" key={index}>
            {cheer}
          </span>
        )}
      </footer>
    </main>
  );
}
