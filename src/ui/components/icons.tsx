/** Icônes de l'interface (traits arrondis, couleur héritée). */
import type { JSX } from 'preact';

type IconName =
  | 'son'
  | 'retour'
  | 'fermer'
  | 'maison'
  | 'etoile'
  | 'cadenas'
  | 'livre'
  | 'album'
  | 'parent'
  | 'suivant'
  | 'precedent'
  | 'plus'
  | 'coche'
  | 'revision'
  | 'lecture'
  | 'partager'
  | 'diplome'
  | 'telecharger';

const PATHS: Record<IconName, JSX.Element> = {
  son: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
      <path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" />
    </>
  ),
  retour: <path d="M15 5l-7 7 7 7" />,
  precedent: <path d="M15 5l-7 7 7 7" />,
  suivant: <path d="M9 5l7 7-7 7" />,
  fermer: <path d="M6 6l12 12M18 6L6 18" />,
  maison: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  etoile: (
    <path
      d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"
      fill="currentColor"
      stroke="none"
    />
  ),
  cadenas: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="3" fill="currentColor" stroke="none" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  livre: <path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5zm0 0v14" />,
  album: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <circle cx="10" cy="10" r="2.5" fill="currentColor" stroke="none" />
      <path d="M4 16l5-4 4 3 3-2 4 3" />
    </>
  ),
  parent: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  coche: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  revision: <path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5" />,
  lecture: <path d="M8 5l11 7-11 7z" fill="currentColor" />,
  partager: (
    <>
      <circle cx="18" cy="5.5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1" />
    </>
  ),
  diplome: (
    <>
      <rect x="3.5" y="4" width="17" height="12" rx="2" />
      <path d="M7 8h10M7 11.5h6" />
      <circle cx="16.5" cy="16" r="3" fill="currentColor" stroke="none" />
      <path d="M15 18.5l-1 3.5 2.5-1.2L19 22l-1-3.5" />
    </>
  ),
  telecharger: <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
};

export function Icon({ name, size = 28, label }: { name: IconName; size?: number; label?: string }): JSX.Element {
  return (
    <svg
      class="icone"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {PATHS[name]}
    </svg>
  );
}

export type { IconName };
