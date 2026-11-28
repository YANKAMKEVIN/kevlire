/**
 * Briques d'interface partagées : boutons, cartes, illustrations, étoiles.
 */
import type { ComponentChildren, JSX } from 'preact';
import { playSfx } from '../../audio/sfx';
import { illusUrl, plumeUrl, sceneUrl, type PlumePose } from '../../app/assets';
import { Icon, type IconName } from './icons';

type Tone = 'corail' | 'menthe' | 'ciel' | 'prune' | 'tournesol' | 'creme';

export function Bouton(props: {
  children: ComponentChildren;
  onClick: () => void;
  tone?: Tone;
  icon?: IconName;
  big?: boolean;
  disabled?: boolean;
  testid?: string;
  label?: string;
}): JSX.Element {
  const { tone = 'corail', big, icon } = props;
  return (
    <button
      type="button"
      class={`bouton bouton--${tone}${big ? ' bouton--grand' : ''}`}
      disabled={props.disabled}
      data-testid={props.testid}
      aria-label={props.label}
      onClick={() => {
        playSfx('tap');
        props.onClick();
      }}
    >
      {icon && <Icon name={icon} size={big ? 30 : 24} />}
      <span>{props.children}</span>
    </button>
  );
}

export function BoutonRond(props: {
  icon: IconName;
  label: string;
  onClick: () => void;
  tone?: Tone;
  testid?: string;
  pulse?: boolean;
}): JSX.Element {
  return (
    <button
      type="button"
      class={`rond rond--${props.tone ?? 'creme'}${props.pulse ? ' rond--pulse' : ''}`}
      aria-label={props.label}
      title={props.label}
      data-testid={props.testid}
      onClick={() => {
        playSfx('tap');
        props.onClick();
      }}
    >
      <Icon name={props.icon} />
    </button>
  );
}

export function Illus({ id, size, alt = '' }: { id: string; size?: number; alt?: string }): JSX.Element {
  const src = illusUrl(id);
  return (
    <img
      class="illus"
      src={src}
      alt={alt}
      width={size ?? 200}
      height={size ?? 200}
      draggable={false}
      decoding="async"
      loading="lazy"
    />
  );
}

export function Scene({ id, children }: { id: string; children?: ComponentChildren }): JSX.Element {
  return (
    <div class="scene" style={{ backgroundImage: `url(${sceneUrl(id) ?? ''})` }}>
      {children}
    </div>
  );
}

export function Plume({ pose = 'idle', size = 120, class: cls = '' }: { pose?: PlumePose; size?: number; class?: string }): JSX.Element {
  return <img class={`plume plume--${pose} ${cls}`} src={plumeUrl(pose)} alt="Plume" width={size} height={size} draggable={false} />;
}

export function Etoiles({ n, max = 3, size = 22 }: { n: number; max?: number; size?: number }): JSX.Element {
  return (
    <span class="etoiles" role="img" aria-label={`${n} étoile${n > 1 ? 's' : ''} sur ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} class={i < n ? 'etoile etoile--on' : 'etoile'}>
          <Icon name="etoile" size={size} />
        </span>
      ))}
    </span>
  );
}

export function Bulle({ children }: { children: ComponentChildren }): JSX.Element {
  return (
    <div class="bulle-dialogue" role="status" aria-live="polite">
      {children}
    </div>
  );
}

export function EnTete(props: { titre: string; onRetour: () => void; children?: ComponentChildren }): JSX.Element {
  return (
    <header class="entete">
      <BoutonRond icon="retour" label="Retour" onClick={props.onRetour} testid="retour" />
      <h1 class="entete__titre">{props.titre}</h1>
      <div class="entete__droite">{props.children}</div>
    </header>
  );
}

export function Confettis({ count = 28 }: { count?: number }): JSX.Element {
  const colors = ['#FF6B57', '#FFC145', '#3DBE9A', '#4BA3F5', '#8E6CEF', '#FF8FA3'];
  return (
    <div class="confettis" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 7) * 0.09}s`,
            animationDuration: `${1.6 + (i % 5) * 0.25}s`,
            transform: `rotate(${i * 47}deg)`,
          }}
        />
      ))}
    </div>
  );
}
