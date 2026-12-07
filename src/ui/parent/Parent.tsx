/**
 * Espace parents : protégé par une barrière, avec progrès, réglages et données.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useApp } from '../../app/context';
import { createRng } from '../../domain/rng';
import { Bouton, EnTete } from '../components/kit';
import { hasFullVersion } from '../../domain/access';
import { BilanSemaine } from './BilanSemaine';
import { Complet } from './Complet';
import { Donnees } from './Donnees';
import { checkGate, makeGate } from './gate';
import { Methode } from './Methode';
import { Progres } from './Progres';
import { Reglages } from './Reglages';

type Onglet = 'semaine' | 'progres' | 'complet' | 'reglages' | 'donnees' | 'methode';
const ONGLETS: readonly [Onglet, string][] = [
  ['semaine', 'Cette semaine'],
  ['progres', 'Progrès'],
  ['complet', 'Version complète'],
  ['reglages', 'Réglages'],
  ['donnees', 'Lecteurs et données'],
  ['methode', 'La méthode'],
];

export function Parent({ tab: initial }: { tab?: 'complet' | undefined }): JSX.Element {
  const { go, state } = useApp();
  const [ok, setOk] = useState(false);
  const [tab, setTab] = useState<Onglet>(initial ?? 'semaine');
  const complete = hasFullVersion(state.save);
  // Sur téléphone la rangée d'onglets défile : l'onglet ouvert doit rester visible.
  useEffect(() => {
    if (ok) document.querySelector('.onglet--actif')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [ok, tab]);
  const back = (): void => go({ name: 'accueil' });
  if (!ok) return <Barriere onOk={() => setOk(true)} onBack={back} />;
  return (
    <main class="ecran parent" data-testid="parent">
      <EnTete titre="Espace parents" onRetour={back} />
      <nav class="onglets" role="tablist">
        {ONGLETS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} class={`onglet${tab === id ? ' onglet--actif' : ''}${id === 'complet' && !complete ? ' onglet--offre' : ''}`} data-testid={`onglet-${id}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>
      <section class="parent__corps" role="tabpanel">
        {tab === 'semaine' && <BilanSemaine />}
        {tab === 'progres' && <Progres />}
        {tab === 'complet' && <Complet />}
        {tab === 'reglages' && <Reglages />}
        {tab === 'donnees' && <Donnees />}
        {tab === 'methode' && <Methode />}
      </section>
    </main>
  );
}

function Barriere({ onOk, onBack }: { onOk: () => void; onBack: () => void }): JSX.Element {
  const gate = useMemo(() => makeGate(createRng(Date.now())), []);
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const press = (d: string): void => {
    setError(false);
    setInput((v) => (v + d).slice(0, 3));
  };
  const submit = (): void => {
    if (checkGate(gate, input)) onOk();
    else {
      setError(true);
      setInput('');
    }
  };
  return (
    <main class="ecran barriere" data-testid="barriere">
      <EnTete titre="Pour les grands" onRetour={onBack} />
      <div class="barriere__carte carte-papier">
        <p>Pour entrer, réponds à cette question :</p>
        <p class="barriere__question" data-testid="question" data-reponse={gate.answer}>
          Combien font {gate.a} × {gate.b} ?
        </p>
        <output class={`barriere__saisie${error ? ' barriere__saisie--faux' : ''}`} data-testid="saisie">
          {input || '…'}
        </output>
        <div class="pave">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
            <button key={d} type="button" class="pave__touche" data-testid={`touche-${d}`} onClick={() => press(d)}>
              {d}
            </button>
          ))}
          <button type="button" class="pave__touche pave__touche--effacer" aria-label="Effacer" onClick={() => setInput('')}>
            ⌫
          </button>
        </div>
        <Bouton tone="menthe" big icon="coche" onClick={submit} testid="valider-barriere">
          Valider
        </Bouton>
      </div>
    </main>
  );
}
