/**
 * La carte du parcours : un chemin sinueux à travers cinq mondes, une étape
 * par son. Plume attend l'enfant sur l'étape à jouer.
 */
import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { sceneUrl } from '../../app/assets';
import { useApp, useProfile } from '../../app/context';
import { grapheme } from '../../content/graphemes';
import { LESSONS, WORLDS } from '../../content/lessons';
import { FREE_LESSONS, hasFullVersion, needsFullVersion } from '../../domain/access';
import { dueItems } from '../../domain/mastery';
import { lastCompleted, minutesOn, storiesAvailable, streak, suggestsReview, unlockedUpTo } from '../../domain/progress';
import { BoutonRond, Etoiles, Illus, Plume } from '../components/kit';
import { Icon } from '../components/icons';

/** Position d'une étape (en % de largeur, en px de hauteur). */
export function nodePosition(i: number): { x: number; y: number } {
  return { x: 50 + Math.sin(i * 0.95) * 28, y: 150 + i * 118 + Math.floor(i / 6) * 70 };
}

function pathD(count: number, width: number): string {
  const pts = Array.from({ length: count }, (_, i) => nodePosition(i));
  return pts
    .map((p, i) => {
      const x = (p.x / 100) * width;
      if (i === 0) return `M${x} ${p.y}`;
      const prev = pts[i - 1]!;
      const px = (prev.x / 100) * width;
      const my = (prev.y + p.y) / 2;
      return `C${px} ${my} ${x} ${my} ${x} ${p.y}`;
    })
    .join(' ');
}

export function Carte(): JSX.Element {
  const { go, today, speaker, state } = useApp();
  const [profile] = useProfile();
  const unlocked = unlockedUpTo(profile);
  const done = lastCompleted(profile);
  const currentRef = useRef<HTMLButtonElement>(null);
  const review = done >= 2 && (suggestsReview(profile) || dueItems(profile.mastery, today()).length >= 6);
  const height = nodePosition(LESSONS.length - 1).y + 200;
  const W = 400;
  const full = hasFullVersion(state.save);
  const askGrownUp = (): void => {
    void speaker.say('La suite de l’aventure est dans la version complète. Demande à un grand !');
    go({ name: 'parent', tab: 'complet' });
  };

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    void speaker.say(done === 0 ? `Bienvenue ${profile.name} ! Touche la première étape.` : `Re-bonjour ${profile.name} !`);
    return () => speaker.cancel();
  }, []);

  const goal = profile.settings.dailyGoal;
  const minutes = minutesOn(profile, today());

  return (
    <main class="ecran carte" data-testid="carte">
      <header class="carte__barre">
        <button type="button" class="carte__profil" onClick={() => go({ name: 'accueil' })} aria-label="Changer de lecteur" data-testid="changer-lecteur">
          <Illus id={profile.avatar} size={44} />
          <span>{profile.name}</span>
        </button>
        <div class="carte__objectif" title="Objectif du jour">
          <div class="anneau" style={{ '--p': Math.min(1, minutes / goal) } as JSX.CSSProperties}>
            <span>{minutes}′</span>
          </div>
          <span class="carte__serie">{streak(profile, today())} j</span>
        </div>
        <nav class="carte__nav">
          <BoutonRond icon="livre" label="Histoires" tone="prune" onClick={() => go({ name: 'bibliotheque' })} testid="bouton-histoires" pulse={storiesAvailable(profile).some((s) => !profile.stories[s.id])} />
          <BoutonRond icon="album" label="Album d’autocollants" tone="tournesol" onClick={() => go({ name: 'album' })} testid="bouton-album" />
        </nav>
      </header>

      <div class="carte__defilement">
        <div class="carte__monde" style={{ height: `${height}px`, backgroundImage: `url(${sceneUrl('carte-tuile') ?? ''})` }}>
          <svg class="carte__chemin" viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" aria-hidden="true">
            <path d={pathD(LESSONS.length, W)} class="chemin-ombre" />
            <path d={pathD(LESSONS.length, W)} class="chemin" />
            <path d={pathD(Math.max(1, done + 1), W)} class="chemin-fait" />
          </svg>
          {WORLDS.map((w) => {
            const first = LESSONS.findIndex((l) => l.world === w.id);
            const y = nodePosition(first).y - 95;
            return (
              <div key={w.id} class="monde-banniere" style={{ top: `${y}px`, '--c': w.color } as JSX.CSSProperties}>
                {w.name}
              </div>
            );
          })}
          {!full && FREE_LESSONS < LESSONS.length && (
            <button type="button" class="carte__porte" style={{ top: `${(nodePosition(FREE_LESSONS - 1).y + nodePosition(FREE_LESSONS).y) / 2}px` }} onClick={askGrownUp} data-testid="porte-complet">
              <Icon name="etoile" size={22} />
              <span>La suite : version complète</span>
            </button>
          )}
          {LESSONS.map((l, i) => {
            const pos = nodePosition(i);
            const rec = profile.lessons[l.id];
            const paid = needsFullVersion(state.save, profile, l);
            const locked = l.n > unlocked && !paid;
            const isCurrent = l.n === unlocked && !rec && !paid;
            const world = WORLDS.find((w) => w.id === l.world)!;
            return (
              <div key={l.id} class="etape-wrap" style={{ left: `${pos.x}%`, top: `${pos.y}px` }}>
                {isCurrent && <Plume pose="parle" size={88} class="etape__plume" />}
                <button
                  ref={l.n === unlocked ? currentRef : null}
                  type="button"
                  class={`etape${locked ? ' etape--verrou' : ''}${paid ? ' etape--complet' : ''}${rec ? ' etape--faite' : ''}${isCurrent ? ' etape--courante' : ''}`}
                  style={{ '--c': world.color } as JSX.CSSProperties}
                  disabled={locked}
                  data-testid={`etape-${l.n}`}
                  aria-label={paid ? `Leçon ${l.n}, dans la version complète` : locked ? `Leçon ${l.n}, verrouillée` : `Leçon ${l.n} : ${l.graphemes.join(', ')}`}
                  onClick={() => (paid ? askGrownUp() : go({ name: 'seance', kind: 'lecon', lesson: l.n }))}
                >
                  {paid ? <Icon name="etoile" size={30} /> : locked ? <Icon name="cadenas" size={30} /> : <span class="lettre">{l.graphemes.map((g) => grapheme(g).display).join(' ')}</span>}
                </button>
                {rec && <Etoiles n={rec.bestStars} size={18} />}
              </div>
            );
          })}
        </div>
      </div>

      {review && (
        <button type="button" class="carte__revision" onClick={() => go({ name: 'seance', kind: 'revision', lesson: done })} data-testid="bouton-revision">
          <Icon name="revision" size={26} />
          <span>Révision avec Plume</span>
        </button>
      )}
    </main>
  );
}
