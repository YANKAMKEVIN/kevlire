import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { clipBank, clipKey, EMPTY_BANK, loadClipBank, parseManifest, type ClipPlayer } from './clips';
import { createSpeaker } from './speech';
import { voiceDoc, voiceGroups } from './voiceScript';

describe('clés de la voix enregistrée', () => {
  it('sont stables, sans accents ni ponctuation', () => {
    expect(clipKey('Bravo !')).toBe('bravo');
    expect(clipKey('Bonjour ! Qui lit aujourd’hui ?')).toBe('bonjour-qui-lit-aujourd-hui');
    expect(clipKey('Écoute bien, et touche le mot :')).toMatch(/^ecoute-bien-et-touche-le-mot-[a-z0-9]{4}$/);
    expect(clipKey('mmm')).toBe('mmm');
    expect(clipKey('x'.repeat(200)).length).toBeLessThanOrEqual(80);
  });

  it('distinguent les sons accentués', () => {
    const keys = ['e', 'é', 'è', 'ê'].map(clipKey);
    expect(new Set(keys).size).toBe(4);
    expect(clipKey('É')).toBe(clipKey('é'));
    expect(clipKey('Bravo !')).toBe(clipKey('bravo'));
  });
});

describe('manifeste', () => {
  it('ne garde que des entrées sûres', () => {
    const m = parseManifest({ version: 1, clips: { bravo: 'bravo.m4a', '../x': 'x.mp3', mmm: '../../etc', a: 3 } });
    expect(m?.clips).toEqual({ bravo: 'bravo.m4a' });
    expect(parseManifest({ version: 2, clips: {} })).toBeNull();
    expect(parseManifest(null)).toBeNull();
  });

  it('trouve le fichier d’une phrase', () => {
    const bank = clipBank({ version: 1, clips: { bravo: 'bravo.m4a' } }, '/kevlire/');
    expect(bank.url('Bravo !')).toBe('/kevlire/voix/bravo.m4a');
    expect(bank.url('Super !')).toBeUndefined();
    expect(bank.size).toBe(1);
  });

  it('se charge, ou reste vide si absent ou abîmé', async () => {
    const ok = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ version: 1, clips: { a: 'a.mp3' } }) });
    expect((await loadClipBank('/', ok as unknown as typeof fetch)).size).toBe(1);
    expect(ok.mock.calls[0]![0]).toBe('/voix/manifest.json');
    const missing = vi.fn().mockResolvedValue({ ok: false });
    expect(await loadClipBank('/', missing as unknown as typeof fetch)).toBe(EMPTY_BANK);
    const broken = vi.fn().mockRejectedValue(new Error('hors ligne'));
    expect(await loadClipBank('/', broken as unknown as typeof fetch)).toBe(EMPTY_BANK);
    const empty = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ version: 1, clips: {} }) });
    expect(await loadClipBank('/', empty as unknown as typeof fetch)).toBe(EMPTY_BANK);
  });
});

describe('Plume parle avec la voix enregistrée', () => {
  const bank = clipBank({ version: 1, clips: { bravo: 'bravo.m4a', super: 'super.m4a' } }, '/');

  it('joue le fichier quand il existe, sinon la synthèse', async () => {
    vi.useFakeTimers();
    const played: string[] = [];
    const player: ClipPlayer = (url) => {
      played.push(url);
      return { done: Promise.resolve(true), stop: () => undefined };
    };
    const sp = createSpeaker(undefined, player);
    sp.setClips(bank);
    const heard: string[] = [];
    sp.onSpeak((t) => heard.push(t));
    expect(sp.recorded).toBe(2);
    expect(sp.available).toBe(true);
    const done = Promise.all([sp.say('Bravo !'), sp.say('Génial !')]);
    await vi.runAllTimersAsync();
    await done;
    expect(played).toEqual(['/voix/bravo.m4a']);
    expect(heard).toEqual(['Bravo !', 'Génial !']);
    vi.useRealTimers();
  });

  it('se replie sur la synthèse si le fichier ne se lit pas', async () => {
    vi.useFakeTimers();
    const sp = createSpeaker(undefined, () => ({ done: Promise.resolve(false), stop: () => undefined }));
    sp.setClips(bank);
    const heard: string[] = [];
    sp.onSpeak((t) => heard.push(t));
    const done = sp.say('Super !');
    await vi.runAllTimersAsync();
    await done;
    expect(heard).toEqual(['Super !']);
    vi.useRealTimers();
  });

  it('arrête le fichier en cours quand on annule', () => {
    const stop = vi.fn();
    const sp = createSpeaker(undefined, () => ({ done: new Promise<boolean>(() => undefined), stop }));
    sp.setClips(bank);
    void sp.say('Bravo !');
    return Promise.resolve().then(() => {
      sp.cancel();
      expect(stop).toHaveBeenCalled();
    });
  });
});

describe('script de la voix', () => {
  it('couvre les sons, phrases, syllabes et mots sans doublon', () => {
    const groups = voiceGroups();
    const keys = groups.flatMap((g) => g.lines.map((l) => l.key));
    expect(new Set(keys).size).toBe(keys.length);
    expect(groups[0]!.lines.length).toBeGreaterThanOrEqual(25);
    expect(keys).toContain('mmm');
    expect(keys).toContain('ma');
    expect(keys).toContain('bravo');
    expect(keys.every((k) => /^[a-z0-9-]+$/.test(k))).toBe(true);
  });

  it('docs/VOIX-A-ENREGISTRER.md est à jour (npm run voix:liste)', () => {
    expect(readFileSync('docs/VOIX-A-ENREGISTRER.md', 'utf8')).toBe(voiceDoc());
  });
});
