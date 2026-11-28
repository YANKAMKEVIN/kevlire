/**
 * Adresses des illustrations (fichiers SVG mis en cache par le service worker).
 */
const ILLUS = import.meta.glob<string>('../assets/illus/*.svg', { eager: true, query: '?url', import: 'default' });
const SCENES = import.meta.glob<string>('../assets/scenes/*.svg', { eager: true, query: '?url', import: 'default' });
const PLUME = import.meta.glob<string>('../assets/plume/*.svg', { eager: true, query: '?url', import: 'default' });

const byName = (files: Record<string, string>): Map<string, string> =>
  new Map(Object.entries(files).map(([path, url]) => [path.replace(/^.*\/(.+)\.svg$/, '$1'), url]));

const ILLUS_URL = byName(ILLUS);
const SCENE_URL = byName(SCENES);
const PLUME_URL = byName(PLUME);

export type PlumePose = 'idle' | 'joie' | 'reflechit' | 'lit' | 'dort' | 'parle';

export function illusUrl(id: string): string | undefined {
  if (id === 'plume') return PLUME_URL.get('plume-idle');
  return ILLUS_URL.get(id);
}

export function sceneUrl(id: string): string | undefined {
  return SCENE_URL.get(id);
}

export function plumeUrl(pose: PlumePose): string {
  return PLUME_URL.get(`plume-${pose}`) ?? '';
}

/** Contenu brut de plume-idle (inséré dans la page pour l'animer en CSS). */
export const PLUME_IDLE_RAW = Object.values(
  import.meta.glob<string>('../assets/plume/plume-idle.svg', { eager: true, query: '?raw', import: 'default' }),
)[0] ?? '';
