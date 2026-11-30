/**
 * Bilan de la semaine pour les parents : l'essentiel en un coup d'œil,
 * un conseil concret, et un bouton pour l'envoyer (message, courriel).
 */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { useApp } from '../../app/context';
import { LESSONS } from '../../content/lessons';
import { earnedDiplomas } from '../../domain/diplomas';
import { dayLabel, weeklyReport, weeklyText, type WeeklyReport } from '../../domain/weekly';
import type { Profile } from '../../save/schema';
import { Bouton, Illus } from '../components/kit';
import { RESULT_MESSAGE, shareText } from '../partage/partage';

const TREND: Record<WeeklyReport['trend'], string> = {
  hausse: '↗ en hausse',
  stable: '→ stable',
  baisse: '↘ en baisse',
  debut: 'première semaine',
};

export function BilanSemaine(): JSX.Element {
  const { state, today, go, dispatch } = useApp();
  const profiles = state.save.profiles;
  const [sel, setSel] = useState(state.save.activeId ?? profiles[0]?.id ?? '');
  const [notice, setNotice] = useState<string | null>(null);
  const p: Profile | undefined = profiles.find((x) => x.id === sel) ?? profiles[0];
  if (!p) return <p class="vide">Aucun lecteur pour l’instant. Créez-en un depuis l’accueil.</p>;
  const r = weeklyReport(p, today());
  const diplomes = earnedDiplomas(p).length;

  const partager = async (): Promise<void> => {
    const res = await shareText(`Bilan de lecture de ${p.name}`, weeklyText(r));
    setNotice(RESULT_MESSAGE[res]);
  };

  return (
    <div class="hebdo" data-testid="bilan-semaine">
      {profiles.length > 1 && (
        <div class="progres__enfants">
          {profiles.map((x) => (
            <button key={x.id} type="button" class={`puce${x.id === p.id ? ' puce--active' : ''}`} onClick={() => setSel(x.id)}>
              <Illus id={x.avatar} size={28} /> {x.name}
            </button>
          ))}
        </div>
      )}
      <article class="hebdo__carte">
        <header class="hebdo__tete">
          <Illus id={p.avatar} size={64} />
          <div>
            <p class="hebdo__periode">
              Du {dayLabel(r.from)} au {dayLabel(r.to)}
            </p>
            <h3 class="hebdo__titre">La semaine de {p.name}</h3>
          </div>
        </header>
        <p class="hebdo__phrase" data-testid="hebdo-phrase">
          {r.headline}
        </p>
        <div class="hebdo__chiffres">
          <div class="hebdo__chiffre">
            <strong data-testid="hebdo-minutes">{r.minutes}</strong>
            <span>minutes</span>
            <small class={`tendance tendance--${r.trend}`}>{TREND[r.trend]}</small>
          </div>
          <div class="hebdo__chiffre">
            <strong>
              {r.goalDays}
              <em>/7</em>
            </strong>
            <span>jours à l’objectif</span>
            <small>{r.dailyGoal} min par jour</small>
          </div>
          <div class="hebdo__chiffre">
            <strong>
              {r.lessonsDone}
              <em>/{LESSONS.length}</em>
            </strong>
            <span>leçons</span>
            <small>{r.lessons.length > 0 ? `${r.lessons.length} cette semaine` : 'aucune cette semaine'}</small>
          </div>
          <div class="hebdo__chiffre">
            <strong>{r.streak}</strong>
            <span>jours d’affilée</span>
            <small>
              {diplomes} diplôme{diplomes > 1 ? 's' : ''}
            </small>
          </div>
        </div>
        {(r.strongSounds.length > 0 || r.fragileSounds.length > 0) && (
          <div class="hebdo__sons">
            {r.strongSounds.length > 0 && (
              <p>
                <span class="hebdo__etiquette hebdo__etiquette--ok">Maîtrisés</span>
                {r.strongSounds.map((s) => (
                  <span key={s} class="son son--acquis">
                    {s}
                  </span>
                ))}
              </p>
            )}
            {r.fragileSounds.length > 0 && (
              <p>
                <span class="hebdo__etiquette hebdo__etiquette--revoir">À revoir</span>
                {r.fragileSounds.map((s) => (
                  <span key={s} class="son son--debut">
                    {s}
                  </span>
                ))}
              </p>
            )}
          </div>
        )}
        <p class="hebdo__conseil" data-testid="hebdo-conseil">
          <strong>Le conseil de la semaine.</strong> {r.tip}
        </p>
        <div class="hebdo__actions">
          <Bouton tone="ciel" icon="partager" onClick={() => void partager()} testid="partager-bilan">
            Envoyer le bilan
          </Bouton>
          {diplomes > 0 && (
            <Bouton
              tone="tournesol"
              icon="diplome"
              onClick={() => {
                dispatch({ type: 'choisir-profil', id: p.id });
                go({ name: 'diplomes' });
              }}
              testid="voir-diplomes"
            >
              Ses diplômes
            </Bouton>
          )}
        </div>
        {notice && (
          <p class="hebdo__notice" role="status" data-testid="hebdo-notice">
            {notice}
          </p>
        )}
      </article>
    </div>
  );
}
