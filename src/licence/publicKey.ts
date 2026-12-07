/**
 * Clé publique des codes de déblocage (générée par scripts/licence-cles.mjs).
 * La clé privée correspondante n'est jamais dans le dépôt.
 */
import type { PublicKeyJwk } from './code';

const PRODUCTION: PublicKeyJwk = { kty: 'EC', crv: 'P-256', x: 'rUVl2bRAbd9_a4jYO9koUvOOIjYjppiS6-HPUV519hg', y: 'URKeUTUfSrr3LO8Pb4ZwGPYNxss5Ccowt-woXXBwl88' };

/** Lit une clé de remplacement (builds de test uniquement). */
export function parsePublicKey(text: string | undefined): PublicKeyJwk | null {
  if (!text) return null;
  try {
    const k = JSON.parse(text) as Partial<PublicKeyJwk>;
    return k.kty === 'EC' && k.crv === 'P-256' && typeof k.x === 'string' && typeof k.y === 'string' ? { kty: 'EC', crv: 'P-256', x: k.x, y: k.y } : null;
  } catch {
    return null;
  }
}

/**
 * Les parcours automatisés construisent l'appli avec une clé d'essai
 * (`npm run build:e2e`) ; le build publié n'a que la clé de production.
 */
export const PUBLIC_KEY: PublicKeyJwk = parsePublicKey(import.meta.env?.VITE_CLE_PUBLIQUE_ESSAI as string | undefined) ?? PRODUCTION;
export const PRODUCTION_KEY = PRODUCTION;
