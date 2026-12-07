/**
 * La bibliothèque et le lecteur d'histoires.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { playSfx } from '../../audio/sfx';
import { useApp, useProfile } from '../../app/context';
import { STORIES, type Story } from '../../content/stories';
import { storyNeedsFullVersion } from '../../domain/access';
import { addPractice, lastCompleted, readStory } from '../../domain/progress';
import { spokenText, tokenize, type Token } from '../../domain/text';
import { Bouton, BoutonRond, Confettis, EnTete, Illus, Plume, Scene } from '../components/kit';
import { Icon } from '../components/icons';
import { Mot } from '../components/Mot';

export function Bibliotheque(): JSX.Element {
  const { go, state } = useApp();
  const [profile] = useProfile();
  const done = lastCompleted(profile);
  return (
    <main class="ecran bibliotheque" data-testid="bibliotheque">
      <EnTete titre="Mes histoires" onRetour={() => go({ name: 'carte' })} />
      <div class="livres">
        {STORIES.map((s) => {
          const open = s.lesson <= done;
          const reads = profile.stories[s.id] ?? 0;
          return (
            <button
              key={s.id}
              type="button"
              class={`livre${open ? '' : ' livre--ferme'}`}
              disabled={!open}
              data-testid={`livre-${s.id}`}
              onClick={() => go({ name: 'histoire', id: s.id })}
            >
              <Scene id={s.scene}>
                <div class="livre__cast">
                  {s.pages[0]!.cast.slice(0, 2).map((c) => (
                    <Illus key={c} id={c} size={70} />
                  ))}
                </div>
                {!open && (
                  <span class="livre__verrou">
                    <Icon name="cadenas" size={34} />
                    <small>{storyNeedsFullVersion(state.save, profile, s) ? 'Version complète' : `Leçon ${s.lesson}`}</small>
                  </span>
                )}
                {reads === 0 && open && <span class="livre__nouveau">Nouveau !</span>}
              </Scene>
              <span class="livre__titre">{open ? s.title : '?'}</span>
              {reads > 0 && <span class="livre__lu">Lu {reads} fois</span>}
            </button>
          );
        })}
      </div>
    </main>
  );
}

export function Histoire({ id }: { id: string }): JSX.Element {
  const story = STORIES.find((s) => s.id === id);
  if (!story) return <Bibliotheque />;
  return <Lecteur story={story} />;
}

function Lecteur({ story }: { story: Story }): JSX.Element {
  const { go, speaker, today } = useApp();
  const [profile, setProfile] = useProfile();
  const [page, setPage] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const started = useRef(Date.now());
  const current = story.pages[page];
  const tokens = useMemo(() => (current ? tokenize(current.text) : []), [current]);
  const reading = useRef(0);

  useEffect(() => {
    speaker.cancel();
    setLit(null);
    if (page === 0) void speaker.say(story.title);
    return () => speaker.cancel();
  }, [page]);

  const readPage = async (): Promise<void> => {
    const run = ++reading.current;
    speaker.cancel();
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i]!;
      if (t.kind === 'punct') continue;
      if (run !== reading.current) return;
      setLit(i);
      await speaker.say(spokenText(t));
    }
    if (run === reading.current) setLit(null);
  };

  const next = (): void => {
    reading.current++;
    if (page + 1 < story.pages.length) {
      playSfx('glisse');
      setPage(page + 1);
      return;
    }
    const seconds = Math.min(1200, (Date.now() - started.current) / 1000);
    setProfile(addPractice(readStory(profile, story.id), today(), seconds));
    playSfx('fanfare');
    setFinished(true);
    void speaker.say('Bravo ! Tu as lu toute l’histoire !');
  };

  if (finished) {
    return (
      <main class="ecran histoire histoire--fin" data-testid="histoire-fin">
        <Confettis />
        <div class="bilan__carte">
          <Plume pose="lit" size={160} />
          <h1 class="bilan__titre">Tu as lu « {story.title} » !</h1>
          <div class="bilan__actions">
            <Bouton tone="creme" icon="revision" onClick={() => { setFinished(false); setPage(0); }}>
              Relire
            </Bouton>
            <Bouton tone="menthe" big icon="livre" onClick={() => go({ name: 'bibliotheque' })} testid="retour-bibliotheque">
              Autres histoires
            </Bouton>
          </div>
        </div>
      </main>
    );
  }
  if (!current) return <Bibliotheque />;
  return (
    <main class="ecran histoire" data-testid="histoire">
      <EnTete titre={story.title} onRetour={() => go({ name: 'bibliotheque' })}>
        <span class="histoire__page">
          {page + 1} / {story.pages.length}
        </span>
      </EnTete>
      <div class="histoire__illus" key={page}>
        <Scene id={current.scene ?? story.scene}>
          <div class={`histoire__cast histoire__cast--${current.cast.length}`}>
            {current.cast.map((c, i) => (
              <span key={c} class="histoire__perso" style={{ animationDelay: `${i * 0.12}s` }}>
                <Illus id={c} size={150} />
              </span>
            ))}
          </div>
        </Scene>
      </div>
      <p class="histoire__texte lettre" data-testid="texte-histoire">
        {tokens.map((t, i) => (
          <TokenView key={i} t={t} lit={lit === i} greyMute={profile.settings.greyMute} onTap={() => void speaker.say(spokenText(t))} />
        ))}
      </p>
      <footer class="histoire__bas">
        <BoutonRond icon="precedent" label="Page précédente" onClick={() => page > 0 && setPage(page - 1)} />
        <Bouton tone="ciel" icon="son" onClick={() => void readPage()} testid="lis-moi">
          Lis-moi la page
        </Bouton>
        <BoutonRond icon="suivant" label="Page suivante" tone="menthe" onClick={next} testid="page-suivante" pulse />
      </footer>
    </main>
  );
}

function TokenView({ t, lit, greyMute, onTap }: { t: Token; lit: boolean; greyMute: boolean; onTap: () => void }): JSX.Element {
  if (t.kind === 'punct') return <span class="ponct">{t.text}</span>;
  const cls = `jeton${lit ? ' jeton--lu' : ''}${t.kind === 'outil' ? ' jeton--outil' : ''}`;
  return (
    <button type="button" class={cls} onClick={onTap}>
      {t.kind === 'word' ? <Mot entry={t.entry} capital={/^[A-ZÀ-Ý]/.test(t.text)} syllables={false} greyMute={greyMute} /> : t.text}
    </button>
  );
}
