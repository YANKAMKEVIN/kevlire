/** Tableau de bord des progrès de chaque enfant. */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { useApp } from '../../app/context';
import { grapheme } from '../../content/graphemes';
import { LESSONS } from '../../content/lessons';
import { STORIES } from '../../content/stories';
import { statOf, itemKey } from '../../domain/mastery';
import { fragileGraphemes, graphemeMastery, lastCompleted, minutesOn, streak } from '../../domain/progress';
import type { Profile } from '../../save/schema';
import { Illus } from '../components/kit';

const JOURS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];

export function niveau(m: number, seen: number): 'jamais' | 'debut' | 'cours' | 'acquis' {
  if (seen === 0) return 'jamais';
  if (m >= 0.75) return 'acquis';
  if (m >= 0.4) return 'cours';
  return 'debut';
}

export function Progres(): JSX.Element {
  const { state } = useApp();
  const profiles = state.save.profiles;
  const [sel, setSel] = useState(state.save.activeId ?? profiles[0]?.id ?? '');
  const p = profiles.find((x) => x.id === sel) ?? profiles[0];
  if (!p) return <p class="vide">Aucun lecteur pour l’instant. Créez-en un depuis l’accueil.</p>;
  return (
    <div class="progres">
      {profiles.length > 1 && (
        <div class="progres__enfants">
          {profiles.map((x) => (
            <button key={x.id} type="button" class={`puce${x.id === p.id ? ' puce--active' : ''}`} onClick={() => setSel(x.id)}>
              <Illus id={x.avatar} size={28} /> {x.name}
            </button>
          ))}
        </div>
      )}
      <Resume p={p} />
      <Semaine p={p} />
      <Sons p={p} />
    </div>
  );
}

function Resume({ p }: { p: Profile }): JSX.Element {
  const { today } = useApp();
  const done = lastCompleted(p);
  const fragile = fragileGraphemes(p);
  const read = STORIES.filter((s) => (p.stories[s.id] ?? 0) > 0).length;
  const total = Object.values(p.practice).reduce((a, b) => a + b, 0);
  return (
    <div class="resume">
      <div class="chiffre" data-testid="chiffre-lecons">
        <strong>{done}</strong>
        <span>leçons sur {LESSONS.length}</span>
      </div>
      <div class="chiffre">
        <strong>{read}</strong>
        <span>histoires lues</span>
      </div>
      <div class="chiffre">
        <strong>{streak(p, today())}</strong>
        <span>jours d’affilée</span>
      </div>
      <div class="chiffre">
        <strong>{Math.round(total / 60)}</strong>
        <span>minutes en tout</span>
      </div>
      <p class="conseil" data-testid="conseil">
        {fragile.length > 0
          ? `À retravailler : ${fragile.join(', ')}. La révision avec Plume les reprendra en priorité.`
          : done === 0
            ? 'Première étape : la leçon « a ». Accompagnez votre enfant pour les premières minutes.'
            : 'Tout va bien ! 10 minutes par jour suffisent : la régularité compte plus que la durée.'}
      </p>
    </div>
  );
}

function Semaine({ p }: { p: Profile }): JSX.Element {
  const { today } = useApp();
  const t = today();
  const days = Array.from({ length: 7 }, (_, i) => t - 6 + i);
  const max = Math.max(p.settings.dailyGoal, ...days.map((d) => minutesOn(p, d)));
  return (
    <figure class="semaine">
      <figcaption>Minutes de lecture, 7 derniers jours (objectif : {p.settings.dailyGoal} min)</figcaption>
      <div class="semaine__barres" style={{ '--objectif': `${(p.settings.dailyGoal / max) * 100}%` } as JSX.CSSProperties}>
        {days.map((d) => {
          const m = minutesOn(p, d);
          const label = JOURS[new Date(d * 86_400_000).getUTCDay()]!;
          return (
            <div key={d} class="semaine__jour" title={`${m} min`}>
              <div class={`barre${m >= p.settings.dailyGoal ? ' barre--atteint' : ''}`} style={{ height: `${(m / max) * 100}%` }}>
                {m > 0 && <span>{m}</span>}
              </div>
              <small>{label}</small>
            </div>
          );
        })}
      </div>
    </figure>
  );
}

function Sons({ p }: { p: Profile }): JSX.Element {
  return (
    <section class="sons">
      <h3>Maîtrise des sons</h3>
      <div class="sons__legende">
        <span class="pastille pastille--jamais" /> pas encore vu <span class="pastille pastille--debut" /> découvert
        <span class="pastille pastille--cours" /> en cours <span class="pastille pastille--acquis" /> acquis
      </div>
      <div class="sons__grille">
        {LESSONS.flatMap((l) => l.graphemes).map((g) => {
          const seen = statOf(p.mastery, itemKey('g', g)).seen;
          const lvl = niveau(graphemeMastery(p, g), seen);
          return (
            <span key={g} class={`son son--${lvl}`} title={lvl}>
              {grapheme(g).display}
            </span>
          );
        })}
      </div>
    </section>
  );
}
