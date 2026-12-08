/** Lecteurs (renommer, supprimer) et sauvegarde (exporter, importer). */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { useApp } from '../../app/context';
import { decode, serialize } from '../../save/storage';
import { Bouton, Illus } from '../components/kit';

/** Politique de confidentialité publiée avec le site (public/confidentialite.html), exigée par Google Play. */
export const URL_CONFIDENTIALITE = 'https://yankamkevin.github.io/kevlire/confidentialite.html';

export function Donnees(): JSX.Element {
  const { state, dispatch } = useApp();
  const [confirm, setConfirm] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const exporter = (): void => {
    const blob = new Blob([serialize(state.save)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lire-avec-plume-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMessage('Sauvegarde exportée.');
  };
  const importer = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    if (file.size > 2_000_000) return setMessage('Fichier trop gros.');
    const save = decode(await file.text());
    if (!save) return setMessage('Ce fichier n’est pas une sauvegarde valide de Lire avec Plume.');
    dispatch({ type: 'remplacer', save });
    setMessage(`Sauvegarde importée : ${save.profiles.length} lecteur(s).`);
  };

  return (
    <div class="donnees">
      <h3>Lecteurs</h3>
      <ul class="liste-lecteurs">
        {state.save.profiles.map((p) => (
          <li key={p.id}>
            <Illus id={p.avatar} size={40} />
            <input
              class="liste-lecteurs__nom"
              value={p.name}
              maxLength={20}
              aria-label={`Prénom de ${p.name}`}
              onChange={(e) => {
                const name = (e.target as HTMLInputElement).value.trim();
                if (name) dispatch({ type: 'profil', profile: { ...p, name } });
              }}
            />
            {confirm === p.id ? (
              <span class="confirmer">
                Effacer toute sa progression ?
                <Bouton tone="corail" onClick={() => { dispatch({ type: 'supprimer-profil', id: p.id }); setConfirm(null); }} testid="confirmer-suppression">
                  Oui, supprimer
                </Bouton>
                <Bouton tone="creme" onClick={() => setConfirm(null)}>
                  Non
                </Bouton>
              </span>
            ) : (
              <Bouton tone="creme" onClick={() => setConfirm(p.id)} testid={`supprimer-${p.id}`}>
                Supprimer
              </Bouton>
            )}
          </li>
        ))}
      </ul>
      <h3>Sauvegarde</h3>
      <p class="note">
        La progression est enregistrée uniquement sur cet appareil (aucun compte, aucune donnée envoyée). Exportez-la pour la transférer sur une autre
        tablette.
      </p>
      <div class="donnees__actions">
        <Bouton tone="ciel" onClick={exporter} testid="exporter">
          Exporter
        </Bouton>
        <label class="bouton bouton--creme bouton--fichier">
          <span>Importer…</span>
          <input type="file" accept="application/json,.json" data-testid="importer" onChange={(e) => void importer((e.target as HTMLInputElement).files?.[0])} />
        </label>
      </div>
      {message && (
        <p class="message" role="status" data-testid="message-donnees">
          {message}
        </p>
      )}
      <h3>Confidentialité</h3>
      <p class="note">
        Plume ne collecte aucune donnée : ni compte, ni publicité, ni mesure d’audience.{' '}
        <a class="donnees__lien" href={URL_CONFIDENTIALITE} target="_blank" rel="noopener" data-testid="lien-confidentialite">
          Lire la politique de confidentialité
        </a>
      </p>
    </div>
  );
}
