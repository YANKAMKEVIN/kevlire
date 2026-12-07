import { describe, expect, it } from 'vitest';
import { MigrationError, migrate } from './migrations';
import { SAVE_VERSION, emptySave, newProfile, type SaveData } from './schema';
import { BACKUP_KEY, MAIN_KEY, checksum, decode, load, memoryStore, persist, serialize, type KeyValueStore } from './storage';
import { validateSave } from './validate';

function sampleSave(): SaveData {
  const p = newProfile('p1', 'Léa', 'lapin', 20000);
  return {
    ...emptySave(),
    profiles: [
      {
        ...p,
        lessons: { L01: { bestStars: 3, times: 2, lastDay: 20001 } },
        mastery: { 'g:a': { box: 2, seen: 3, correct: 2, lastDay: 20001 } },
        stickers: ['L01'],
        practice: { '20001': 300 },
      },
    ],
    activeId: 'p1',
  };
}

describe('somme de contrôle', () => {
  it('est stable et sensible au moindre changement', () => {
    expect(checksum('abc')).toBe(checksum('abc'));
    expect(checksum('abc')).not.toBe(checksum('abd'));
    expect(checksum('')).toHaveLength(8);
  });
});

describe('aller-retour', () => {
  it('sérialise puis relit à l’identique', () => {
    const s = sampleSave();
    expect(decode(serialize(s))).toEqual(s);
  });
  it('refuse une enveloppe modifiée', () => {
    const text = serialize(sampleSave()).replace('"Léa"', '"Tom"');
    expect(decode(text)).toBeNull();
  });
  it('refuse le JSON tronqué', () => {
    const text = serialize(sampleSave());
    expect(decode(text.slice(0, text.length / 2))).toBeNull();
    expect(decode(null)).toBeNull();
    expect(decode('')).toBeNull();
  });
});

describe('chargement robuste', () => {
  it('démarre vide sans sauvegarde', () => {
    expect(load(memoryStore())).toEqual({ save: emptySave(), source: 'empty', recovered: false });
  });
  it('utilise la copie de secours si la principale est abîmée', () => {
    const store = memoryStore();
    const s1 = sampleSave();
    expect(persist(store, s1)).toBe('ok');
    const s2 = { ...s1, voiceURI: 'x' };
    expect(persist(store, s2)).toBe('ok');
    expect(decode(store.getItem(BACKUP_KEY))).toEqual(s1);
    store.setItem(MAIN_KEY, '{"app":"plume","sum":"00000000"');
    const r = load(store);
    expect(r.source).toBe('backup');
    expect(r.recovered).toBe(true);
    expect(r.save).toEqual(s1);
  });
  it('ne remplace pas la copie de secours par une sauvegarde abîmée', () => {
    const store = memoryStore();
    persist(store, sampleSave());
    persist(store, sampleSave());
    store.setItem(MAIN_KEY, 'garbage');
    persist(store, { ...sampleSave(), voiceURI: 'v' });
    expect(decode(store.getItem(BACKUP_KEY))).toEqual(sampleSave());
  });
  it('signale un stockage plein', () => {
    const full: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        const e = new Error('plein');
        e.name = 'QuotaExceededError';
        throw e;
      },
      removeItem: () => undefined,
    };
    expect(persist(full, sampleSave())).toBe('quota');
  });
  it('résiste à un stockage qui lève des exceptions en lecture', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('interdit');
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    };
    expect(load(broken).source).toBe('empty');
  });
});

describe('migrations', () => {
  it('migre la préversion v1 (un seul enfant, étoiles à plat)', () => {
    const v1 = { version: 1, name: 'Zoé', stars: { L01: 2, L02: 3 }, stickers: ['L01'] };
    const out = validateSave(migrate(v1));
    expect(out?.version).toBe(SAVE_VERSION);
    expect(out?.profiles[0]?.name).toBe('Zoé');
    expect(out?.profiles[0]?.lessons.L02?.bestStars).toBe(3);
    expect(out?.activeId).toBe('p1');
  });
  it('migre la v2 : la progression est gardée, sans version complète', () => {
    const v2 = { version: 2, activeId: 'a', voiceURI: 'v', profiles: [{ id: 'a', name: 'Léa', lessons: { L09: { bestStars: 2, times: 1, lastDay: 4 } } }] };
    const out = validateSave(migrate(v2))!;
    expect(out.version).toBe(SAVE_VERSION);
    expect(out.licence).toBeNull();
    expect(out.voiceURI).toBe('v');
    expect(out.profiles[0]?.lessons.L09?.bestStars).toBe(2);
  });
  it('enchaîne v1 → v3', () => {
    expect(validateSave(migrate({ version: 1, name: 'Zoé' }))?.licence).toBeNull();
  });
  it('accepte une sauvegarde sans numéro de version comme v1', () => {
    expect(validateSave(migrate({ name: 'Al' }))?.profiles[0]?.name).toBe('Al');
  });
  it('refuse une sauvegarde venant du futur', () => {
    expect(() => migrate({ version: 99 })).toThrow(MigrationError);
    expect(() => migrate(null)).toThrow(MigrationError);
  });
  it('lit un export JSON brut (sans enveloppe)', () => {
    expect(decode(JSON.stringify(sampleSave()))).toEqual(sampleSave());
  });
});

describe('validation réparatrice', () => {
  it('borne les valeurs et remplace les champs invalides', () => {
    const raw = {
      version: SAVE_VERSION,
      activeId: 'inconnu',
      voiceURI: 12,
      profiles: [
        {
          id: 'a',
          name: '   ',
          avatar: 'licorne',
          lessons: { L01: { bestStars: 9, times: -3 }, L02: 'x' },
          mastery: { 'g:a': { box: 12, seen: 2, correct: 7 }, __proto__: { box: 1 } },
          stickers: ['L01', 'L01', 4],
          settings: { speechRate: 5, letterStyle: 'gothique', dailyGoal: 1000 },
        },
        { id: 'a', name: 'doublon' },
        { name: 'sans id' },
      ],
    };
    const v = validateSave(raw)!;
    expect(v.profiles).toHaveLength(1);
    const p = v.profiles[0]!;
    expect(p.name).toBe('Lecteur');
    expect(p.avatar).toBe('lapin');
    expect(p.lessons).toEqual({ L01: { bestStars: 3, times: 0, lastDay: 0 } });
    expect(p.mastery['g:a']).toEqual({ box: 5, seen: 2, correct: 2, lastDay: 0 });
    expect(p.stickers).toEqual(['L01']);
    expect(p.settings).toEqual({ speechRate: 1.2, letterStyle: 'script', sfx: true, dailyGoal: 30, greyMute: true });
    expect(v.activeId).toBe('a');
    expect(v.voiceURI).toBeNull();
  });
  it('garde une licence bien formée et écarte le reste', () => {
    const code = `PLUME${'-ABCDE'.repeat(22)}-G`;
    const keep = (l: unknown) => validateSave({ version: SAVE_VERSION, profiles: [], licence: l })!.licence;
    expect(keep({ source: 'play', day: 12 })).toEqual({ source: 'play', day: 12 });
    expect(keep({ source: 'code', code, serial: 7, day: 3 })).toEqual({ source: 'code', code, serial: 7, day: 3 });
    expect(keep({ source: 'play', day: -4 })).toEqual({ source: 'play', day: 0 });
    for (const bad of [undefined, null, true, 'oui', {}, { source: 'cadeau' }, { source: 'code', code: 'PLUME-ABC' }, { source: 'code', code: 42 }, { source: 'code', code: code.toLowerCase() }]) {
      expect(keep(bad)).toBeNull();
    }
  });
  it('la licence survit à l’enregistrement et à la relecture', () => {
    const save = { ...sampleSave(), licence: { source: 'play', day: 9 } as const };
    expect(decode(serialize(save))?.licence).toEqual({ source: 'play', day: 9 });
  });
  it('refuse ce qui n’est pas une sauvegarde', () => {
    expect(validateSave(null)).toBeNull();
    expect(validateSave({ version: SAVE_VERSION })).toBeNull();
    expect(validateSave([])).toBeNull();
  });
});
