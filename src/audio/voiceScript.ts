/**
 * Le « script » de la voix enregistrée : toutes les phrases que Plume peut
 * dire, regroupées par priorité, avec le nom du fichier attendu.
 * `docs/VOIX-A-ENREGISTRER.md` est généré à partir d'ici (et vérifié par
 * les tests, pour rester à jour).
 */
import { GRAPHEMES } from '../content/graphemes';
import { LESSONS } from '../content/lessons';
import { LEXICON } from '../content/lexicon';
import { STORIES } from '../content/stories';
import { FIRST_LINES } from '../domain/firstSyllable';
import { syllablePairs } from '../domain/exercises';
import { clipKey } from './clips';

export interface VoiceLine {
  readonly key: string;
  readonly text: string;
  /** Conseil de diction (son isolé, etc.). */
  readonly hint?: string;
}

export interface VoiceGroup {
  readonly title: string;
  readonly why: string;
  readonly lines: readonly VoiceLine[];
}

/** Phrases fixes de Plume (consignes, encouragements, bilans). */
export const PHRASES: readonly string[] = [
  ...Object.values(FIRST_LINES),
  'Bonjour ! Qui lit aujourd’hui ?',
  'Bonjour, je suis Plume !',
  'Voici un nouveau son !',
  'comme dans…',
  'Touche la lettre pour l’entendre.',
  'Où entends-tu le son',
  'Touche la lettre qui fait',
  'Touche la syllabe que tu entends :',
  'Lis le mot, et touche la bonne image.',
  'Écoute bien, et touche le mot :',
  'Construis le mot :',
  'Bravo !',
  'Super !',
  'Génial !',
  'Bien joué !',
  'Tu lis comme un grand !',
  'Parfait !',
  'Tu as fini ! On s’entraîne encore un peu ?',
  'Très bien ! Tu progresses vite.',
  'Extraordinaire ! Trois étoiles !',
  'Révision terminée ! Ta mémoire est en forme.',
  'Tu as gagné un autocollant !',
  'Et une nouvelle histoire t’attend !',
  'Tu as fini tout un monde ! Voici ton diplôme !',
  'Bravo ! Tu as lu toute l’histoire !',
  'Termine un monde de la carte pour gagner ton premier diplôme !',
];

function unique(lines: VoiceLine[], seen: Set<string>): VoiceLine[] {
  const out: VoiceLine[] = [];
  for (const l of lines) {
    if (!l.key || seen.has(l.key)) continue;
    seen.add(l.key);
    out.push(l);
  }
  return out;
}

const line = (text: string, hint?: string): VoiceLine => (hint ? { key: clipKey(text), text, hint } : { key: clipKey(text), text });

export function voiceGroups(): VoiceGroup[] {
  const seen = new Set<string>();
  const sounds = unique(
    GRAPHEMES.map((g) => line(g.say, g.continuous ? `son « ${g.display} » prolongé, sans dire le nom de la lettre` : `son « ${g.display} » bref, avec un « e » à peine audible`)),
    seen,
  );
  const phrases = unique(PHRASES.map((t) => line(t)), seen);
  const syllables = unique(syllablePairs(LESSONS.length).map((p) => line(p.text, 'syllabe, bien détachée')), seen);
  const titles = unique(STORIES.map((s) => line(s.title, 'titre d’histoire')), seen);
  const words = unique(LEXICON.map((w) => line(w.text)), seen);
  return [
    { title: 'Les sons', why: 'Entendus dans toutes les leçons : le plus important.', lines: sounds },
    { title: 'Les phrases de Plume', why: 'Consignes et encouragements, entendus à chaque séance.', lines: phrases },
    { title: 'Les syllabes', why: 'Pour la fusion « m + a = ma ».', lines: syllables },
    { title: 'Les titres des histoires', why: 'Lus à l’ouverture de chaque livre.', lines: titles },
    { title: 'Les mots', why: 'Mots des exercices et des histoires.', lines: words },
  ];
}

export function voiceDoc(groups: readonly VoiceGroup[] = voiceGroups()): string {
  const total = groups.reduce((n, g) => n + g.lines.length, 0);
  const out: string[] = [
    '# La voix de Plume : phrases à enregistrer',
    '',
    '<!-- Fichier généré par `npm run voix:liste` à partir de src/audio/voiceScript.ts. Ne pas modifier à la main. -->',
    '',
    `${total} enregistrements, du plus utile au moins utile. Chaque phrase enregistrée remplace la voix de synthèse ;`,
    'les autres restent dites par la synthèse, on peut donc enregistrer petit à petit (les deux premières parties',
    'suffisent pour que l’enfant entende surtout ta voix).',
    '',
    '## Comment faire',
    '',
    '1. Enregistre chaque phrase seule, dans une pièce calme, téléphone à 20 cm, avec une voix souriante et posée',
    '   (Dictaphone sur iPhone, Enregistreur sur Android). Laisse un court silence avant et après.',
    '2. Nomme le fichier avec le nom indiqué (colonne « Fichier ») : `.m4a`, `.mp3`, `.ogg`, `.wav` ou `.webm`.',
    '3. Dépose les fichiers dans `public/voix/` : le manifeste est généré automatiquement au build.',
    '',
  ];
  for (const g of groups) {
    out.push(`## ${g.title} (${g.lines.length})`, '', g.why, '', '| Fichier | À dire | Conseil |', '|---|---|---|');
    for (const l of g.lines) out.push(`| \`${l.key}\` | ${l.text.replace(/\|/g, '\\|')} | ${l.hint ?? ''} |`);
    out.push('');
  }
  return out.join('\n');
}
