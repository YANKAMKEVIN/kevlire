/**
 * Pont avec l'appli Android (Capacitor) : bouton retour et mise en arrière-plan.
 * MainActivity envoie au document « plumeretour » (bouton ou geste retour) et
 * « plumepause » (appel, verrouillage, autre appli). Sans effet dans le navigateur.
 */
import { App as Appli } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type { Route } from '../app/state';
import { routeRetour } from './retour';

export interface Navigation {
  route(): Route;
  aUnProfil(): boolean;
  go(route: Route): void;
  /** Coupe la voix quand l'appli passe en arrière-plan. */
  pause(): void;
}

export function brancherNatif(nav: Navigation): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;
  document.documentElement.classList.add('natif');
  const retour = (): void => {
    const cible = routeRetour(nav.route(), nav.aUnProfil());
    if (cible) nav.go(cible);
    else void Appli.exitApp();
  };
  const pause = (): void => nav.pause();
  document.addEventListener('plumeretour', retour);
  document.addEventListener('plumepause', pause);
  // eslint-disable-next-line no-console -- repère lu par le parcours sur émulateur (journal logcat)
  console.info(`PLUME natif prêt v${__VERSION__}`);
  return () => {
    document.removeEventListener('plumeretour', retour);
    document.removeEventListener('plumepause', pause);
  };
}
