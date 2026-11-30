import { describe, expect, it } from 'vitest';
import { LESSONS } from '../content/lessons';
import { newProfile, type Profile } from '../save/schema';
import { diplomaUnlockedBy, diplomas, earnedDiplomas, mention } from './diplomas';
import { headline, weeklyReport, weeklyText } from './weekly';

const T = 20_000;

function withPractice(p: Profile, days: Record<number, number>): Profile {
  const practice: Record<string, number> = {};
  for (const [d, min] of Object.entries(days)) practice[d] = min * 60;
  return { ...p, practice };
}

function withLessons(p: Profile, upTo: number, day = T, stars: 0 | 1 | 2 | 3 = 3): Profile {
  const lessons: Record<string, Profile['lessons'][string]> = {};
  for (const l of LESSONS.slice(0, upTo)) lessons[l.id] = { bestStars: stars, times: 1, lastDay: day };
  return { ...p, lessons };
}

const lea = newProfile('p1', 'Léa', 'chat', T - 30);

describe('bilan hebdomadaire', () => {
  it('compte les minutes et les jours sur 7 jours glissants', () => {
    const p = withPractice(lea, { [T]: 12, [T - 2]: 8, [T - 6]: 5, [T - 7]: 30, [T - 10]: 10 });
    const r = weeklyReport(p, T);
    expect(r.minutes).toBe(25);
    expect(r.activeDays).toBe(3);
    expect(r.goalDays).toBe(1);
    expect(r.minutesBefore).toBe(40);
    expect(r.trend).toBe('baisse');
    expect(r.from).toBe(T - 6);
  });

  it('détecte la hausse et le premier élan', () => {
    expect(weeklyReport(withPractice(lea, { [T]: 20, [T - 8]: 5 }), T).trend).toBe('hausse');
    expect(weeklyReport(withPractice(lea, { [T]: 20 }), T).trend).toBe('hausse');
    expect(weeklyReport(lea, T).trend).toBe('debut');
    expect(weeklyReport(withPractice(lea, { [T]: 10, [T - 8]: 10 }), T).trend).toBe('stable');
  });

  it('liste les leçons travaillées et les sons solides de la semaine', () => {
    let p = withLessons(lea, 3);
    p = { ...p, lessons: { ...p.lessons, L01: { bestStars: 3, times: 2, lastDay: T - 20 } } };
    p = {
      ...p,
      mastery: {
        'g:a': { box: 5, seen: 6, correct: 6, lastDay: T - 1 },
        'g:i': { box: 5, seen: 6, correct: 6, lastDay: T - 20 },
        'g:o': { box: 1, seen: 5, correct: 1, lastDay: T },
      },
    };
    const r = weeklyReport(withPractice(p, { [T]: 10 }), T);
    expect(r.lessons).toEqual([2, 3]);
    expect(r.strongSounds).toEqual(['a']);
    expect(r.fragileSounds).toEqual(['o']);
    expect(r.tip).toContain('o');
    expect(r.headline).toContain('Léa a lu 10 minutes sur 1 jour et travaillé 2 leçons');
    expect(r.headline).toContain('Sons bien maîtrisés : a');
  });

  it('a un message pour chaque situation', () => {
    expect(weeklyReport(lea, T).headline).toContain('pas encore commencé');
    expect(weeklyReport(withLessons(lea, 2, T - 30), T).headline).toContain('n’a pas lu cette semaine');
    const regulier = withPractice(lea, { [T]: 10, [T - 1]: 10, [T - 2]: 10, [T - 3]: 10 });
    expect(weeklyReport(regulier, T).tip).toContain('Tout va bien');
    expect(weeklyReport(withPractice(lea, { [T]: 10 }), T).tip).toContain('4 jours par semaine');
  });

  it('accorde le singulier et le pluriel', () => {
    const base = weeklyReport(withPractice(lea, { [T]: 1 }), T);
    expect(headline(base)).toContain('1 minute sur 1 jour.');
  });

  it('produit un texte à partager complet', () => {
    const p = withPractice(withLessons(lea, 5), { [T]: 10, [T - 1]: 10 });
    const text = weeklyText(weeklyReport(p, T));
    expect(text).toContain('bilan de Léa');
    expect(text).toContain('20 minutes');
    expect(text).toContain('5 leçons sur 30');
    expect(text).toContain('2 jours d’affilée');
    expect(text.split('\n').length).toBeGreaterThan(6);
  });
});

describe('diplômes', () => {
  it('un diplôme par monde, obtenu quand le monde est fini', () => {
    expect(diplomas(lea)).toHaveLength(5);
    expect(earnedDiplomas(lea)).toHaveLength(0);
    const p = withLessons(lea, 6, T);
    const [prairie, foret] = diplomas(p);
    expect(prairie!.day).toBe(T);
    expect(prairie!.sounds).toEqual(['a', 'i', 'o', 'u', 'e', 'é']);
    expect(prairie!.stars).toBe(3);
    expect(foret!.day).toBeNull();
    expect(foret!.done).toBe(0);
    expect(earnedDiplomas(withLessons(lea, 30))).toHaveLength(5);
  });

  it('repère le diplôme gagné par la dernière leçon d’un monde', () => {
    expect(diplomaUnlockedBy(withLessons(lea, 5), withLessons(lea, 6))).toBe('prairie');
    expect(diplomaUnlockedBy(withLessons(lea, 6), withLessons(lea, 7))).toBeNull();
  });

  it('choisit la mention selon les étoiles', () => {
    expect(mention(3)).toContain('félicitations');
    expect(mention(2.2)).toContain('très bien');
    expect(mention(1.6)).toContain('bien');
    expect(mention(1)).toContain('encouragements');
  });
});
