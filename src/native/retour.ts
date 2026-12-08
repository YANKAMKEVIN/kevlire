/**
 * Bouton retour du téléphone (appli Android) : chaque écran remonte d'un cran,
 * l'accueil ferme l'appli. Pur, pour être testé sans téléphone.
 */
import type { Route } from '../app/state';

/** Écran précédent, ou `null` pour quitter l'appli. */
export function routeRetour(route: Route, aUnProfil: boolean): Route | null {
  switch (route.name) {
    case 'accueil':
      return null;
    case 'carte':
      return { name: 'accueil' };
    case 'histoire':
      return { name: 'bibliotheque' };
    case 'diplomes':
      return route.open ? { name: 'diplomes' } : { name: 'carte' };
    case 'parent':
      return aUnProfil ? { name: 'carte' } : { name: 'accueil' };
    case 'seance':
    case 'bibliotheque':
    case 'album':
      return { name: 'carte' };
  }
}
