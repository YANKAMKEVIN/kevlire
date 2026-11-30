/**
 * L'album d'autocollants : un autocollant par leçon réussie.
 */
import type { JSX } from 'preact';
import { useApp, useProfile } from '../../app/context';
import { grapheme } from '../../content/graphemes';
import { LESSONS } from '../../content/lessons';
import { illustratedWord } from '../../domain/exercises';
import { BoutonRond, EnTete, Illus } from '../components/kit';
import { stickerIllus } from './Bilan';

export function Album(): JSX.Element {
  const { go, speaker } = useApp();
  const [profile] = useProfile();
  const count = profile.stickers.length;
  return (
    <main class="ecran album" data-testid="album">
      <EnTete titre="Mon album" onRetour={() => go({ name: 'carte' })}>
        <span class="album__compte">
          {count} / {LESSONS.length}
        </span>
        <BoutonRond icon="diplome" label="Mes diplômes" tone="menthe" onClick={() => go({ name: 'diplomes' })} testid="bouton-diplomes" />
      </EnTete>
      <div class="album__page">
        {LESSONS.map((l, i) => {
          const has = profile.stickers.includes(l.id);
          const cue = stickerIllus(l.id);
          const gold = profile.lessons[l.id]?.bestStars === 3;
          return (
            <button
              key={l.id}
              type="button"
              class={`emplacement${has ? ' emplacement--plein' : ''}`}
              disabled={!has}
              style={{ '--r': `${((i * 37) % 11) - 5}deg` } as JSX.CSSProperties}
              onClick={() => void speaker.say(illustratedWord(cue).text)}
              aria-label={has ? `Autocollant ${illustratedWord(cue).text}` : `Emplacement ${l.n} vide`}
            >
              {has ? (
                <span class={`autocollant${gold ? ' autocollant--or' : ''}`}>
                  <Illus id={cue} size={84} />
                </span>
              ) : (
                <span class="emplacement__vide lettre">{grapheme(l.graphemes[0]!).display}</span>
              )}
            </button>
          );
        })}
      </div>
    </main>
  );
}
