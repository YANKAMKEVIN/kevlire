/**
 * Écran d'accueil : « Qui lit aujourd'hui ? » et création d'un lecteur.
 */
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { PLUME_IDLE_RAW } from '../../app/assets';
import { useApp } from '../../app/context';
import { lastCompleted } from '../../domain/progress';
import { AVATARS, newProfile, type AvatarId } from '../../save/schema';
import { Bouton, BoutonRond, Etoiles, Illus } from '../components/kit';
import { PremiereSyllabe } from './PremiereSyllabe';

export function Accueil(): JSX.Element {
  const { state, dispatch, go, today, speaker } = useApp();
  const profiles = state.save.profiles;
  const [creating, setCreating] = useState(profiles.length === 0);
  const [intro, setIntro] = useState(profiles.length === 0);
  useEffect(() => {
    if (profiles.length > 0) void speaker.say('Bonjour ! Qui lit aujourd’hui ?');
    return () => speaker.cancel();
  }, []);

  if (intro) {
    return (
      <main class="ecran accueil accueil--intro" data-testid="accueil">
        <PremiereSyllabe onDone={() => setIntro(false)} />
      </main>
    );
  }
  return (
    <main class="ecran accueil" data-testid="accueil">
      <div class="accueil__coin">
        <BoutonRond icon="parent" label="Espace parents" onClick={() => go({ name: 'parent' })} testid="bouton-parent" />
      </div>
      <header class="accueil__titre">
        <div class="plume-anim" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PLUME_IDLE_RAW }} />
        <h1>
          <span class="titre-lire">Lire</span> <span class="titre-avec">avec</span> <span class="titre-plume">Plume</span>
        </h1>
        <p class="accueil__sous">Les sons, les syllabes, les mots… et les histoires !</p>
      </header>
      {creating ? (
        <NouveauLecteur
          onCancel={profiles.length > 0 ? () => setCreating(false) : null}
          onCreate={(name, avatar) => {
            const id = `p${Date.now().toString(36)}`;
            dispatch({ type: 'ajouter-profil', profile: newProfile(id, name, avatar, today()) });
            dispatch({ type: 'choisir-profil', id });
          }}
        />
      ) : (
        <section class="lecteurs" aria-label="Qui lit aujourd’hui ?">
          <h2 class="lecteurs__titre">Qui lit aujourd’hui ?</h2>
          <div class="lecteurs__liste">
            {profiles.map((p) => {
              const done = lastCompleted(p);
              return (
                <button key={p.id} type="button" class="lecteur" data-testid="lecteur" onClick={() => dispatch({ type: 'choisir-profil', id: p.id })}>
                  <span class="lecteur__avatar">
                    <Illus id={p.avatar} size={96} />
                  </span>
                  <span class="lecteur__nom">{p.name}</span>
                  <span class="lecteur__niveau">
                    <Etoiles n={Math.min(3, Math.ceil(done / 10))} size={16} /> {done} leçon{done > 1 ? 's' : ''}
                  </span>
                </button>
              );
            })}
            {profiles.length < 8 && (
              <button type="button" class="lecteur lecteur--ajout" onClick={() => setCreating(true)} data-testid="ajouter-lecteur">
                <span class="lecteur__plus">+</span>
                <span class="lecteur__nom">Ajouter</span>
              </button>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

function NouveauLecteur(props: { onCreate: (name: string, a: AvatarId) => void; onCancel: (() => void) | null }): JSX.Element {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<AvatarId>('lapin');
  const valid = name.trim().length > 0;
  return (
    <form
      class="nouveau carte-papier"
      data-testid="nouveau-lecteur"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) props.onCreate(name.trim().slice(0, 20), avatar);
      }}
    >
      <h2>Un nouveau lecteur</h2>
      <label class="nouveau__champ">
        <span>Prénom</span>
        <input
          value={name}
          maxLength={20}
          autoComplete="off"
          enterKeyHint="done"
          placeholder="Prénom de l’enfant"
          data-testid="prenom"
          onInput={(e) => setName((e.target as HTMLInputElement).value)}
        />
      </label>
      <fieldset class="nouveau__avatars">
        <legend>Choisis ton compagnon</legend>
        {AVATARS.map((a) => (
          <button
            key={a}
            type="button"
            class={`avatar${a === avatar ? ' avatar--choisi' : ''}`}
            aria-pressed={a === avatar}
            aria-label={a}
            data-testid={`avatar-${a}`}
            onClick={() => setAvatar(a)}
          >
            <Illus id={a} size={72} />
          </button>
        ))}
      </fieldset>
      <div class="nouveau__actions">
        {props.onCancel && (
          <Bouton tone="creme" onClick={props.onCancel}>
            Annuler
          </Bouton>
        )}
        <Bouton tone="menthe" big icon="coche" disabled={!valid} onClick={() => valid && props.onCreate(name.trim(), avatar)} testid="creer">
          C’est parti !
        </Bouton>
      </div>
    </form>
  );
}
