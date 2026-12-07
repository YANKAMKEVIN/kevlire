import { describe, expect, it, vi } from 'vitest';
import { createSpeaker } from '../audio/speech';
import { routeRetour } from './retour';
import { vitesseNative, voixNative } from './voix';

describe('bouton retour du téléphone', () => {
  it('remonte d’un cran à chaque écran et ferme l’appli depuis l’accueil', () => {
    expect(routeRetour({ name: 'accueil' }, true)).toBeNull();
    expect(routeRetour({ name: 'carte' }, true)).toEqual({ name: 'accueil' });
    expect(routeRetour({ name: 'seance', kind: 'lecon', lesson: 3 }, true)).toEqual({ name: 'carte' });
    expect(routeRetour({ name: 'histoire', id: 'le-chat' }, true)).toEqual({ name: 'bibliotheque' });
    expect(routeRetour({ name: 'bibliotheque' }, true)).toEqual({ name: 'carte' });
    expect(routeRetour({ name: 'album' }, true)).toEqual({ name: 'carte' });
    expect(routeRetour({ name: 'diplomes', open: 'prairie' }, true)).toEqual({ name: 'diplomes' });
    expect(routeRetour({ name: 'diplomes' }, true)).toEqual({ name: 'carte' });
  });

  it('l’espace parents revient à la carte, ou à l’accueil sans enfant inscrit', () => {
    expect(routeRetour({ name: 'parent' }, true)).toEqual({ name: 'carte' });
    expect(routeRetour({ name: 'parent' }, false)).toEqual({ name: 'accueil' });
  });
});

describe('voix du téléphone (appli Android)', () => {
  it('borne la vitesse pour le moteur Android', () => {
    expect(vitesseNative(0.85)).toBe(0.85);
    expect(vitesseNative(0.2)).toBe(0.5);
    expect(vitesseNative(3)).toBe(1.3);
  });

  it('parle en français avec la vitesse et la hauteur demandées', async () => {
    const speak = vi.fn(() => Promise.resolve());
    const stop = vi.fn(() => Promise.resolve());
    const v = voixNative({ speak, stop } as never);
    await v.speak('la', 0.8, 1.1);
    expect(speak).toHaveBeenCalledWith(expect.objectContaining({ text: 'la', lang: 'fr-FR', rate: 0.8, pitch: 1.1 }));
    v.stop();
    expect(stop).toHaveBeenCalled();
  });

  it('remplace la synthèse du navigateur : disponible, file d’attente gardée, arrêt transmis', async () => {
    const dites: string[] = [];
    const stop = vi.fn();
    const native = { speak: (t: string) => (dites.push(t), Promise.resolve()), stop };
    const sp = createSpeaker(undefined, undefined, native);
    expect(sp.available).toBe(true);
    await Promise.all([sp.say('ma'), sp.say('la')]);
    expect(dites).toEqual(['ma', 'la']);
    sp.cancel();
    expect(stop).toHaveBeenCalled();
  });

  it('un moteur natif qui ne répond jamais ne bloque pas la séance', async () => {
    vi.useFakeTimers();
    const sp = createSpeaker(undefined, undefined, { speak: () => new Promise<void>(() => undefined), stop: () => undefined });
    const fini = sp.say('chat');
    await vi.advanceTimersByTimeAsync(4000);
    await expect(fini).resolves.toBeUndefined();
    vi.useRealTimers();
  });
});
