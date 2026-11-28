/** Barrière parentale : une multiplication qu'un enfant de 4-7 ans ne sait pas faire. */
import type { Rng } from '../../domain/rng';

export interface Gate {
  readonly a: number;
  readonly b: number;
  readonly answer: number;
}

export function makeGate(rng: Rng): Gate {
  const a = 3 + rng.int(7);
  const b = 6 + rng.int(4);
  return { a, b, answer: a * b };
}

export function checkGate(g: Gate, input: string): boolean {
  return /^\d{1,3}$/.test(input) && Number(input) === g.answer;
}
