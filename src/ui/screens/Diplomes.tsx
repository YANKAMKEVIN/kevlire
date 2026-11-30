/**
 * Mes diplômes : un par monde de la carte. Le diplôme obtenu s'affiche en
 * grand et se partage (feuille de partage du téléphone) ou s'enregistre.
 */
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { illusUrl, plumeUrl } from '../../app/assets';
import { useApp, useProfile } from '../../app/context';
import type { WorldId } from '../../content/lessons';
import { diplomas, type Diploma } from '../../domain/diplomas';
import { Bouton, Confettis, EnTete, Etoiles } from '../components/kit';
import { Icon } from '../components/icons';
import { diplomaFilename, renderDiploma } from '../diplome/dessin';
import { download, RESULT_MESSAGE, shareImage } from '../partage/partage';

export function dateLongue(day: number): string {
  return new Date(day * 86_400_000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function Diplomes({ open }: { open?: WorldId | undefined }): JSX.Element {
  const { go, speaker } = useApp();
  const [profile] = useProfile();
  const all = diplomas(profile);
  const [sel, setSel] = useState<Diploma | null>(all.find((d) => d.world.id === open && d.day !== null) ?? null);
  const earned = all.filter((d) => d.day !== null).length;

  useEffect(() => {
    void speaker.say(earned === 0 ? 'Termine un monde de la carte pour gagner ton premier diplôme !' : `Bravo ${profile.name} ! Voici tes diplômes.`);
    return () => speaker.cancel();
  }, []);

  if (sel) return <Apercu d={sel} onBack={() => setSel(null)} fresh={open === sel.world.id} />;
  return (
    <main class="ecran diplomes" data-testid="diplomes">
      <EnTete titre="Mes diplômes" onRetour={() => go({ name: 'album' })}>
        <span class="album__compte">{earned} / 5</span>
      </EnTete>
      <div class="diplomes__liste">
        {all.map((d) => {
          const ok = d.day !== null;
          return (
            <button
              key={d.world.id}
              type="button"
              class={`diplome-carte${ok ? ' diplome-carte--obtenu' : ''}`}
              style={{ '--c': d.world.color } as JSX.CSSProperties}
              disabled={!ok}
              data-testid={`diplome-${d.world.id}`}
              onClick={() => setSel(d)}
            >
              <span class="diplome-carte__sceau" aria-hidden="true">
                {ok ? <Icon name="diplome" size={40} /> : <Icon name="cadenas" size={32} />}
              </span>
              <span class="diplome-carte__texte">
                <strong>{d.world.name}</strong>
                {ok ? (
                  <span>
                    <Etoiles n={Math.round(d.stars)} size={16} /> Obtenu le {dateLongue(d.day!)}
                  </span>
                ) : (
                  <span class="diplome-carte__progression">
                    <span class="mini-barre">
                      <span style={{ width: `${(d.done / d.total) * 100}%` }} />
                    </span>
                    {d.done} / {d.total} leçons
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
}

function Apercu({ d, onBack, fresh }: { d: Diploma; onBack: () => void; fresh: boolean }): JSX.Element {
  const [profile] = useProfile();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const filename = diplomaFilename(profile.name, d.rank);

  useEffect(() => {
    let alive = true;
    let made: string | null = null;
    renderDiploma({ name: profile.name, diploma: d, date: dateLongue(d.day ?? 0) }, plumeUrl('joie'), illusUrl(profile.avatar))
      .then((b) => {
        if (!alive) return;
        made = URL.createObjectURL(b);
        setBlob(b);
        setUrl(made);
      })
      .catch(() => alive && setNotice('Le diplôme n’a pas pu être dessiné sur cet appareil.'));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [d.world.id]);

  const partager = async (): Promise<void> => {
    if (!blob) return;
    const r = await shareImage(blob, filename, `Le diplôme de ${profile.name}`, `${profile.name} a terminé « ${d.world.name} » avec Lire avec Plume !`);
    setNotice(RESULT_MESSAGE[r]);
  };

  return (
    <main class="ecran diplome-apercu" data-testid="diplome-apercu">
      {fresh && <Confettis />}
      <EnTete titre={d.world.name} onRetour={onBack} />
      <figure class="diplome-apercu__cadre" style={{ '--c': d.world.color } as JSX.CSSProperties}>
        {url ? (
          <img src={url} alt={`Diplôme de ${profile.name} : ${d.world.name}`} width={1080} height={1350} data-testid="diplome-image" />
        ) : (
          <div class="diplome-apercu__attente" aria-busy="true" />
        )}
      </figure>
      <div class="diplome-apercu__actions">
        <Bouton tone="menthe" big icon="partager" disabled={!blob} onClick={() => void partager()} testid="partager-diplome">
          Partager
        </Bouton>
        <Bouton tone="creme" icon="telecharger" disabled={!blob} onClick={() => blob && download(blob, filename)} testid="enregistrer-diplome">
          Enregistrer
        </Bouton>
      </div>
      {notice && (
        <p class="diplome-apercu__notice" role="status">
          {notice}
        </p>
      )}
    </main>
  );
}
