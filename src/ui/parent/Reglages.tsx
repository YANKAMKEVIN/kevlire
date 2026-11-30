/** Réglages : voix, vitesse, affichage des lettres, bruitages, objectif. */
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../../app/context';
import type { Profile, ProfileSettings } from '../../save/schema';

export function Reglages(): JSX.Element {
  const { state, dispatch, speaker } = useApp();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(speaker.voices());
  useEffect(() => {
    const synth = globalThis.speechSynthesis;
    const update = (): void => setVoices(speaker.voices());
    synth?.addEventListener?.('voiceschanged', update);
    return () => synth?.removeEventListener?.('voiceschanged', update);
  }, []);
  const p = state.save.profiles.find((x) => x.id === state.save.activeId) ?? state.save.profiles[0];
  const set = (patch: Partial<ProfileSettings>): void => {
    if (p) dispatch({ type: 'profil', profile: { ...p, settings: { ...p.settings, ...patch } } as Profile });
  };
  return (
    <div class="reglages">
      <fieldset class="reglage">
        <legend>Voix de Plume</legend>
        {speaker.recorded > 0 && (
          <p class="note" data-testid="voix-enregistree">
            Voix enregistrée : {speaker.recorded} phrases dites par une vraie voix. Les autres utilisent la voix ci-dessous.
          </p>
        )}
        {voices.length === 0 ? (
          <p class="note">
            Aucune voix française n’est installée sur cet appareil : les consignes s’affichent alors en sous-titres. Sur iPhone/iPad : Réglages › Accessibilité › Contenu énoncé › Voix ›
            Français. Sur Android : installez « Synthèse vocale Google ».
          </p>
        ) : (
          <select
            value={state.save.voiceURI ?? ''}
            data-testid="choix-voix"
            onChange={(e) => {
              const uri = (e.target as HTMLSelectElement).value || null;
              dispatch({ type: 'voix', uri });
              speaker.setVoice(uri);
              void speaker.say('Bonjour, je suis Plume !');
            }}
          >
            <option value="">Automatique (la plus naturelle)</option>
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        )}
      </fieldset>
      {p && (
        <>
          <fieldset class="reglage">
            <legend>Vitesse de la voix pour {p.name}</legend>
            <input
              type="range"
              min="0.6"
              max="1.2"
              step="0.05"
              value={p.settings.speechRate}
              data-testid="vitesse"
              onChange={(e) => {
                const r = Number((e.target as HTMLInputElement).value);
                set({ speechRate: r });
                speaker.setRate(r);
                void speaker.say('Le chat a vu un rat.');
              }}
            />
            <div class="reglage__bornes">
              <span>Lente</span>
              <span>Normale</span>
            </div>
          </fieldset>
          <fieldset class="reglage">
            <legend>Lettres</legend>
            <label class="radio">
              <input type="radio" name="style" checked={p.settings.letterStyle === 'script'} onChange={() => set({ letterStyle: 'script' })} />
              minuscules d’imprimerie (recommandé, comme à l’école)
            </label>
            <label class="radio">
              <input type="radio" name="style" checked={p.settings.letterStyle === 'capitales'} onChange={() => set({ letterStyle: 'capitales' })} data-testid="capitales" />
              CAPITALES (pour les tout-petits qui les connaissent déjà)
            </label>
            <label class="case-a-cocher">
              <input type="checkbox" checked={p.settings.greyMute} onChange={(e) => set({ greyMute: (e.target as HTMLInputElement).checked })} />
              Griser les lettres muettes (chat, lit…)
            </label>
          </fieldset>
          <fieldset class="reglage">
            <legend>Séances</legend>
            <label class="case-a-cocher">
              <input type="checkbox" checked={p.settings.sfx} onChange={(e) => set({ sfx: (e.target as HTMLInputElement).checked })} />
              Bruitages
            </label>
            <label class="reglage__ligne">
              Objectif quotidien
              <select value={String(p.settings.dailyGoal)} onChange={(e) => set({ dailyGoal: Number((e.target as HTMLSelectElement).value) })}>
                {[5, 10, 15, 20].map((m) => (
                  <option key={m} value={m}>
                    {m} minutes
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
        </>
      )}
    </div>
  );
}
