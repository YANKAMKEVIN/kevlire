import { describe, expect, it } from 'vitest';
import { grapheme } from '../content/graphemes';
import { FIRST_START, FIRST_SYLLABLE, firstReducer, type FirstEvent } from './firstSyllable';

const run = (events: FirstEvent[]) => events.reduce(firstReducer, FIRST_START);

describe('première syllabe', () => {
  it('passe par écoute, assemblage, lecture, bravo', () => {
    expect(run([{ type: 'touche', letter: 'c' }]).step).toBe('ecoute');
    expect(run([{ type: 'touche', letter: 'c' }, { type: 'touche', letter: 'c' }]).heard).toEqual(['c']);
    const assemble = run([{ type: 'touche', letter: 'v' }, { type: 'touche', letter: 'c' }]);
    expect(assemble.step).toBe('assemble');
    const lis = firstReducer(assemble, { type: 'assemble-fini' });
    expect(lis.step).toBe('lis');
    expect(firstReducer(lis, { type: 'lu' }).step).toBe('bravo');
  });

  it('ignore les événements hors étape', () => {
    expect(run([{ type: 'lu' }])).toEqual(FIRST_START);
    expect(run([{ type: 'assemble-fini' }])).toEqual(FIRST_START);
    const lis = run([{ type: 'touche', letter: 'v' }, { type: 'touche', letter: 'c' }, { type: 'assemble-fini' }]);
    expect(firstReducer(lis, { type: 'touche', letter: 'c' })).toBe(lis);
  });

  it('utilise des sons de la première leçon de consonne, qui se prolongent', () => {
    expect(grapheme(FIRST_SYLLABLE.consonant).continuous).toBe(true);
    expect(grapheme(FIRST_SYLLABLE.vowel).kind).toBe('voyelle');
  });
});
