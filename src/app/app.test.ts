import { describe, expect, it, vi } from 'vitest';
import { createSpeaker, pickVoice, rankVoice } from '../audio/speech';
import { SFX_NOTES } from '../audio/sfx';
import { createRng } from '../domain/rng';
import { emptySave, newProfile } from '../save/schema';
import { checkGate, makeGate } from '../ui/parent/gate';
import { activeProfile, reducer, type AppState } from './state';

const voice = (name: string, lang: string, uri = name, local = true) =>
  ({ name, lang, voiceURI: uri, localService: local, default: false }) as SpeechSynthesisVoice;

describe('choix de la voix', () => {
  it('ignore les voix non françaises', () => {
    expect(rankVoice(voice('Samantha', 'en-US'))).toBe(-1);
    expect(pickVoice([voice('Samantha', 'en-US')], null)).toBeNull();
  });
  it('préfère une voix naturelle de France', () => {
    const voices = [voice('Thomas', 'fr-CA'), voice('Amélie (Premium)', 'fr-FR'), voice('Google français', 'fr-FR')];
    expect(pickVoice(voices, null)?.name).toBe('Amélie (Premium)');
  });
  it('respecte le choix du parent', () => {
    const voices = [voice('A', 'fr-FR'), voice('B', 'fr-BE')];
    expect(pickVoice(voices, 'B')?.name).toBe('B');
    expect(pickVoice(voices, 'inconnue')?.name).toBe('A');
  });
});

describe('voix sans synthèse vocale', () => {
  it('annonce le texte (sous-titres) et se résout', async () => {
    vi.useFakeTimers();
    const sp = createSpeaker(undefined);
    const heard: string[] = [];
    sp.onSpeak((t) => heard.push(t));
    const done = sp.say('Bonjour');
    await vi.runAllTimersAsync();
    await done;
    expect(heard).toEqual(['Bonjour']);
    expect(sp.available).toBe(false);
    vi.useRealTimers();
  });
  it('annule la file d’attente', async () => {
    vi.useFakeTimers();
    const sp = createSpeaker(undefined);
    const heard: string[] = [];
    sp.onSpeak((t) => heard.push(t));
    void sp.say('un');
    void sp.say('deux');
    sp.cancel();
    await vi.runAllTimersAsync();
    expect(heard.length).toBeLessThanOrEqual(1);
    vi.useRealTimers();
  });
});

describe('bruitages', () => {
  it('ont des notes audibles et courtes', () => {
    for (const notes of Object.values(SFX_NOTES))
      for (const [f, start, dur] of notes) {
        expect(f).toBeGreaterThan(100);
        expect(start + dur).toBeLessThan(1.5);
      }
  });
});

describe('barrière parentale', () => {
  it('pose une multiplication et vérifie la réponse', () => {
    const g = makeGate(createRng(9));
    expect(g.answer).toBe(g.a * g.b);
    expect(g.answer).toBeGreaterThanOrEqual(18);
    expect(checkGate(g, String(g.answer))).toBe(true);
    expect(checkGate(g, String(g.answer + 1))).toBe(false);
    expect(checkGate(g, '')).toBe(false);
    expect(checkGate(g, '1e2')).toBe(false);
  });
});

describe('réducteur de l’appli', () => {
  const base: AppState = { save: emptySave(), route: { name: 'accueil' } };
  const lea = newProfile('a', 'Léa', 'chat', 1);
  const noe = newProfile('b', 'Noé', 'lion', 1);
  it('ajoute, choisit et supprime des lecteurs', () => {
    let s = reducer(base, { type: 'ajouter-profil', profile: lea });
    s = reducer(s, { type: 'ajouter-profil', profile: noe });
    expect(activeProfile(s.save)?.id).toBe('b');
    s = reducer(s, { type: 'choisir-profil', id: 'a' });
    expect(s.route).toEqual({ name: 'carte' });
    expect(activeProfile(s.save)?.name).toBe('Léa');
    s = reducer(s, { type: 'supprimer-profil', id: 'a' });
    expect(activeProfile(s.save)?.id).toBe('b');
    s = reducer(s, { type: 'supprimer-profil', id: 'b' });
    expect(activeProfile(s.save)).toBeNull();
  });
  it('ignore le choix d’un lecteur inconnu', () => {
    expect(reducer(base, { type: 'choisir-profil', id: 'x' })).toBe(base);
  });
  it('met à jour un profil et la voix', () => {
    let s = reducer(base, { type: 'ajouter-profil', profile: lea });
    s = reducer(s, { type: 'profil', profile: { ...lea, name: 'Léana' } });
    s = reducer(s, { type: 'voix', uri: 'v1' });
    expect(activeProfile(s.save)?.name).toBe('Léana');
    expect(s.save.voiceURI).toBe('v1');
  });
  it('débloque la version complète, une fois pour toutes', () => {
    let s = reducer(base, { type: 'licence', licence: { source: 'play', day: 5 } });
    expect(s.save.licence).toEqual({ source: 'play', day: 5 });
    const again = reducer(s, { type: 'licence', licence: { source: 'play', day: 9 } });
    expect(again).toBe(s);
    s = reducer(s, { type: 'ajouter-profil', profile: lea });
    s = reducer(s, { type: 'supprimer-profil', id: 'a' });
    expect(s.save.licence).toEqual({ source: 'play', day: 5 });
  });
  it('importer une sauvegarde gratuite ne fait pas perdre l’achat', () => {
    const paid = reducer(base, { type: 'licence', licence: { source: 'play', day: 5 } });
    const s = reducer(paid, { type: 'remplacer', save: { ...emptySave(), profiles: [lea], activeId: 'a' } });
    expect(s.save.licence).toEqual({ source: 'play', day: 5 });
    expect(s.save.profiles).toHaveLength(1);
  });
  it('importer une sauvegarde déjà débloquée apporte sa licence', () => {
    const s = reducer(base, { type: 'remplacer', save: { ...emptySave(), licence: { source: 'play', day: 2 } } });
    expect(s.save.licence).toEqual({ source: 'play', day: 2 });
  });
  it('remplace la sauvegarde (import) et revient à l’accueil', () => {
    const s = reducer({ ...base, route: { name: 'parent' } }, { type: 'remplacer', save: { ...emptySave(), profiles: [lea], activeId: 'a' } });
    expect(s.route.name).toBe('accueil');
    expect(s.save.profiles).toHaveLength(1);
  });
});
