/**
 * Migrations successives de la sauvegarde. Chaque migration fait passer de la
 * version `from` à `from + 1`. On ne supprime jamais une migration.
 */
import { SAVE_VERSION } from './schema';

type Raw = Record<string, unknown>;
type Migration = (data: Raw) => Raw;

const MIGRATIONS: Readonly<Record<number, Migration>> = {
  /**
   * v1 → v2 : la v1 (préversion) n'avait qu'un seul enfant, à plat, et
   * stockait les étoiles dans `stars: { L01: 3 }`.
   */
  1: (d) => {
    const stars = (typeof d.stars === 'object' && d.stars) || {};
    const lessons: Record<string, unknown> = {};
    for (const [id, s] of Object.entries(stars as Record<string, unknown>)) {
      lessons[id] = { bestStars: s, times: 1, lastDay: 0 };
    }
    const child = {
      id: 'p1',
      name: typeof d.name === 'string' ? d.name : 'Lecteur',
      avatar: 'lapin',
      createdDay: 0,
      lessons,
      mastery: d.mastery ?? {},
      stickers: d.stickers ?? [],
      stories: {},
      practice: {},
      settings: {},
    };
    return { version: 2, profiles: [child], activeId: 'p1', voiceURI: null };
  },
  /** v2 → v3 : arrivée de la version complète ; personne ne l'a encore. */
  2: (d) => ({ ...d, licence: null }),
};

export class MigrationError extends Error {}

export function migrate(input: unknown): unknown {
  if (typeof input !== 'object' || input === null) throw new MigrationError('Sauvegarde illisible');
  let data = input as Raw;
  let version = typeof data.version === 'number' ? data.version : 1;
  if (version > SAVE_VERSION) throw new MigrationError(`Sauvegarde trop récente (v${version})`);
  while (version < SAVE_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) throw new MigrationError(`Pas de migration depuis v${version}`);
    data = step(data);
    version += 1;
    data = { ...data, version };
  }
  return data;
}
