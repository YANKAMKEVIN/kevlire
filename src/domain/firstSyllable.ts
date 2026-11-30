/**
 * La première minute : avant même de créer un profil, l'enfant lit sa
 * première syllabe (« m » + « a » = « ma »). Petit automate pur.
 */
export type FirstStep = 'ecoute' | 'assemble' | 'lis' | 'bravo';

export interface FirstState {
  readonly step: FirstStep;
  /** Lettres déjà touchées à l'étape « écoute ». */
  readonly heard: readonly ('c' | 'v')[];
}

export type FirstEvent = { readonly type: 'touche'; readonly letter: 'c' | 'v' } | { readonly type: 'assemble-fini' } | { readonly type: 'lu' };

export const FIRST_SYLLABLE = { consonant: 'm', vowel: 'a', syllable: 'ma' } as const;

export const FIRST_START: FirstState = { step: 'ecoute', heard: [] };

export function firstReducer(s: FirstState, e: FirstEvent): FirstState {
  switch (e.type) {
    case 'touche': {
      if (s.step !== 'ecoute') return s;
      const heard = s.heard.includes(e.letter) ? s.heard : [...s.heard, e.letter];
      return heard.length === 2 ? { step: 'assemble', heard } : { ...s, heard };
    }
    case 'assemble-fini':
      return s.step === 'assemble' ? { ...s, step: 'lis' } : s;
    case 'lu':
      return s.step === 'lis' ? { ...s, step: 'bravo' } : s;
  }
}

/** Phrase de Plume à chaque étape. */
export const FIRST_LINES: Record<FirstStep, string> = {
  ecoute: 'Bonjour, je suis Plume ! Touche les deux lettres pour les entendre.',
  assemble: 'Maintenant, j’assemble les deux sons…',
  lis: 'À toi ! Touche la syllabe et lis-la avec moi.',
  bravo: 'Bravo ! Tu viens de lire ta toute première syllabe !',
};
