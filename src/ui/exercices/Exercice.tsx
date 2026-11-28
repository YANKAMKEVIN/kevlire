import type { JSX } from 'preact';
import type { Exercise } from '../../domain/exercises';
import { Construis } from './Construis';
import { Decouverte } from './Decouverte';
import { EcouteMot } from './EcouteMot';
import { Entendre } from './Entendre';
import { Fusion } from './Fusion';
import { LisMot } from './LisMot';
import { TrouveLettre } from './TrouveLettre';

/** Aiguillage vers le bon composant d'exercice. */
export function Exercice({ ex, onDone }: { ex: Exercise; onDone: (firstTry: boolean) => void }): JSX.Element {
  switch (ex.type) {
    case 'decouverte':
      return <Decouverte ex={ex} onDone={onDone} />;
    case 'entendre':
      return <Entendre ex={ex} onDone={onDone} />;
    case 'trouve-lettre':
      return <TrouveLettre ex={ex} onDone={onDone} />;
    case 'fusion':
      return <Fusion ex={ex} onDone={onDone} />;
    case 'lis-mot':
      return <LisMot ex={ex} onDone={onDone} />;
    case 'construis':
      return <Construis ex={ex} onDone={onDone} />;
    case 'ecoute-mot':
      return <EcouteMot ex={ex} onDone={onDone} />;
  }
}
