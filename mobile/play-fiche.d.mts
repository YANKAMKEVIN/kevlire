/** Types du contrôle de la fiche Google Play (play-fiche.mjs). */
export const LIMITES: { 'title.txt': number; 'short_description.txt': number; 'full_description.txt': number; changelog: number };
export function longueur(s: string): number;
export function dimensions(b: Buffer): { format: 'png' | 'jpeg'; w: number; h: number; alpha: boolean } | null;
export function verifierImage(sorte: 'icon' | 'featureGraphic' | 'screenshot', b: Buffer): string | null;
export function verifierFiche(racine: string, versionCode?: number): { erreurs: string[]; avertissements: string[] };
