/**
 * Version complète : ce qu'elle ajoute, l'achat, et l'activation par code.
 * Toujours derrière la barrière parentale : un enfant ne peut pas acheter.
 */
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { useApp } from '../../app/context';
import { STORIES } from '../../content/stories';
import { FREE_LESSONS, fullVersionExtras, hasFullVersion } from '../../domain/access';
import { estCodeTesteur, verifyCode } from '../../licence/code';
import { PUBLIC_KEY } from '../../licence/publicKey';
import { Bouton, Plume } from '../components/kit';

const REFUS: Record<'format' | 'signature' | 'indisponible' | 'pas-testeur', string> = {
  format: 'Ce code est incomplet ou mal recopié. Collez-le en entier, tel que reçu.',
  signature: 'Ce code n’est pas valable pour Lire avec Plume.',
  indisponible: 'Ce navigateur ne peut pas vérifier le code. Essayez avec un navigateur à jour.',
  'pas-testeur': 'Ce code n’est pas un code testeur. Sur Google Play, la version complète s’obtient par l’achat ci-dessus.',
};

export function Complet(): JSX.Element {
  const { state, dispatch, shop, today } = useApp();
  const [price, setPrice] = useState<string | null>(null);
  const [code, setCode] = useState('');
  // Version Google Play : la saisie de code n'existe que pour l'équipe de validation de Google
  // (code testeur), derrière un lien discret ; sur le web elle est toujours visible.
  const [testeur, setTesteur] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'erreur' | 'info'; text: string } | null>(null);
  const extras = fullVersionExtras(STORIES);

  useEffect(() => {
    let alive = true;
    void shop.price().then((p) => alive && setPrice(p));
    return () => {
      alive = false;
    };
  }, [shop]);

  if (hasFullVersion(state.save)) {
    const l = state.save.licence;
    return (
      <div class="complet complet--acquis" data-testid="complet-acquis">
        <Plume pose="joie" size={120} />
        <h3>Version complète débloquée</h3>
        <p>Toutes les leçons et toutes les histoires sont ouvertes, pour tous les lecteurs de cet appareil. Merci !</p>
        {l?.source === 'code' && (
          <p class="complet__code-garde">
            Gardez votre code pour un autre appareil : <code data-testid="code-acquis">{l.code}</code>
          </p>
        )}
      </div>
    );
  }

  const run = async (work: () => Promise<void>): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
    } finally {
      setBusy(false);
    }
  };
  const unlockPlay = (): void => dispatch({ type: 'licence', licence: { source: 'play', day: today() } });

  const acheter = (): Promise<void> =>
    run(async () => {
      const r = await shop.buy();
      if (r === 'achete') unlockPlay();
      else if (r === 'ouvert') setMessage({ tone: 'info', text: 'La page de paiement est ouverte. Après l’achat, vous recevez un code : collez-le ci-dessous.' });
      else if (r === 'indisponible') setMessage({ tone: 'erreur', text: 'L’achat n’a pas pu démarrer. Réessayez dans un instant.' });
    });
  const restaurer = (): Promise<void> =>
    run(async () => {
      if (await shop.restore()) unlockPlay();
      else setMessage({ tone: 'erreur', text: 'Aucun achat trouvé sur ce compte Google.' });
    });
  const activer = (): Promise<void> =>
    run(async () => {
      const check = await verifyCode(code, PUBLIC_KEY);
      if (check.ok && shop.kind === 'play' && !estCodeTesteur(check.serial)) setMessage({ tone: 'erreur', text: REFUS['pas-testeur'] });
      else if (check.ok) dispatch({ type: 'licence', licence: { source: 'code', code: check.code, serial: check.serial, day: today() } });
      else setMessage({ tone: 'erreur', text: REFUS[check.reason] });
    });

  return (
    <div class="complet" data-testid="complet">
      <header class="complet__tete">
        <Plume pose="lit" size={110} />
        <div>
          <h3>La suite de l’aventure</h3>
          <p>
            Les {FREE_LESSONS} premières leçons sont offertes. La version complète ouvre tout le chemin, jusqu’au ciel des grands lecteurs.
          </p>
        </div>
      </header>
      <ul class="complet__liste">
        <li>
          <strong>{extras.lessons} leçons de plus</strong>, soit {extras.sounds} nouveaux sons et écritures : ch, ou, on, an, oi, in, eau…
        </li>
        <li>
          <strong>{extras.stories} histoires</strong> à lire seul, débloquées au fil des leçons
        </li>
        <li>
          <strong>4 diplômes</strong> à imprimer et à partager
        </li>
        <li>
          <strong>Un seul paiement</strong> pour tous les lecteurs de la famille : pas d’abonnement, pas de publicité, hors ligne
        </li>
      </ul>

      <div class="complet__achat">
        <p class="complet__prix" data-testid="prix">
          {price ?? '…'} <small>une seule fois</small>
        </p>
        {shop.open ? (
          <Bouton tone="corail" big icon="etoile" disabled={busy} onClick={() => void acheter()} testid="acheter">
            Débloquer la version complète
          </Bouton>
        ) : (
          <p class="complet__bientot" data-testid="vente-fermee">
            La vente ouvre bientôt. Si vous avez déjà un code, activez-le ci-dessous.
          </p>
        )}
        {shop.kind === 'play' && (
          <button type="button" class="lien" disabled={busy} onClick={() => void restaurer()} data-testid="restaurer">
            J’ai déjà acheté : restaurer mon achat
          </button>
        )}
      </div>

      {shop.kind === 'play' && !testeur && (
        <button type="button" class="lien complet__testeur" onClick={() => setTesteur(true)} data-testid="acces-testeur">
          Accès testeur
        </button>
      )}
      {(shop.kind === 'web' || testeur) && (
        <form
          class="complet__code"
          onSubmit={(e) => {
            e.preventDefault();
            void activer();
          }}
        >
          <label for="code-plume">{shop.kind === 'play' ? 'Code testeur' : 'J’ai un code de déblocage'}</label>
          <textarea
            id="code-plume"
            rows={3}
            value={code}
            placeholder="PLUME-…"
            autocapitalize="characters"
            autocomplete="off"
            spellcheck={false}
            data-testid="champ-code"
            onInput={(e) => setCode((e.target as HTMLTextAreaElement).value)}
          />
          <Bouton tone="menthe" icon="coche" disabled={busy || code.trim().length < 10} onClick={() => void activer()} testid="activer-code">
            Activer
          </Bouton>
        </form>
      )}
      {message && (
        <p class={`complet__message complet__message--${message.tone}`} role={message.tone === 'erreur' ? 'alert' : 'status'} data-testid="complet-message">
          {message.text}
        </p>
      )}
    </div>
  );
}
