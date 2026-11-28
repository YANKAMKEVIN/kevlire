/** Explication de la méthode pour les parents. */
import type { JSX } from 'preact';

export function Methode(): JSX.Element {
  return (
    <article class="methode">
      <h3>Une méthode syllabique, pas à pas</h3>
      <p>
        Lire avec Plume suit la progression des méthodes syllabiques utilisées en grande section et au CP : on apprend d’abord le <strong>son</strong> des
        lettres (« mmm », pas « èm »), puis on les <strong>assemble</strong> en syllabes (m + a = ma), puis on lit des <strong>mots</strong> et enfin de
        petites <strong>histoires</strong>.
      </p>
      <h4>Tout ce qui est à lire est déchiffrable</h4>
      <p>
        Chaque mot et chaque histoire n’utilisent que les sons déjà appris. Quelques petits mots très fréquents (et, est, un, les…) sont appris « par
        cœur » : ils sont soulignés en pointillés dans les histoires. Les lettres muettes sont grisées.
      </p>
      <h4>Une progression qui s’adapte</h4>
      <p>
        Chaque son, syllabe et mot a sa « boîte de mémoire » : réussi du premier coup, il monte ; raté, il redescend. L’appli propose plus de choix quand
        c’est bien maîtrisé, oppose les lettres qui se ressemblent (b/d, p/q) au bon moment, et la <strong>Révision avec Plume</strong> reprend en
        priorité ce qui est fragile, à intervalles de plus en plus espacés.
      </p>
      <h4>Conseils</h4>
      <ul>
        <li>10 minutes par jour valent mieux qu’une heure le dimanche.</li>
        <li>Restez à côté pour les premières leçons, et faites répéter les sons à voix haute.</li>
        <li>Une erreur n’est jamais grave : Plume montre la bonne réponse après deux essais.</li>
        <li>Relisez les histoires : la relecture rend la lecture fluide.</li>
      </ul>
      <p class="note">Aucune publicité, aucun achat, aucune donnée collectée. Fonctionne hors connexion une fois installée.</p>
    </article>
  );
}
