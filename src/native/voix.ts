/**
 * Voix de l'appli Android : le moteur de synthèse vocale du téléphone (Google, Samsung…),
 * en français, par le plugin Capacitor text-to-speech. Dans le navigateur, rien : la
 * synthèse du navigateur (src/audio/speech.ts) sert directement.
 */
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import type { NativeVoice } from '../audio/speech';

/** Réglages de la synthèse web (0,6 à 1,2) ramenés à ceux du moteur Android (1 = normal). */
export function vitesseNative(rate: number): number {
  return Math.round(Math.min(1.3, Math.max(0.5, rate)) * 100) / 100;
}

export function voixNative(tts: Pick<typeof TextToSpeech, 'speak' | 'stop'> = TextToSpeech): NativeVoice {
  return {
    async speak(text, rate, pitch) {
      await tts.speak({ text, lang: 'fr-FR', rate: vitesseNative(rate), pitch, volume: 1, category: 'playback' });
    },
    stop() {
      void tts.stop().catch(() => undefined);
    },
  };
}

/** Le moteur natif dans l'appli Android, rien ailleurs. */
export function voixDuTelephone(): NativeVoice | undefined {
  return Capacitor.isNativePlatform() ? voixNative() : undefined;
}
