import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../content/lessons';
import { diplomas } from '../../domain/diplomas';
import { newProfile, type Profile } from '../../save/schema';
import { diplomaFilename, drawDiploma, fitFont, type Ctx } from './dessin';

/** Faux contexte qui enregistre les textes et refuse les dessins hors cadre. */
function fakeCtx(): { ctx: Ctx; texts: string[]; outside: number[] } {
  const texts: string[] = [];
  const outside: number[] = [];
  const noop = (): void => undefined;
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    fillRect: noop,
    fillText: (t: string, x: number, y: number) => {
      texts.push(t);
      if (x < 0 || x > 1080 || y < 0 || y > 1350) outside.push(y);
    },
    beginPath: noop,
    arc: noop,
    fill: noop,
    stroke: noop,
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    roundRect: noop,
    setLineDash: noop,
    drawImage: noop,
    measureText(t: string) {
      const size = Number(/(\d+)px/.exec(this.font)?.[1] ?? 10);
      return { width: t.length * size * 0.55 } as TextMetrics;
    },
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
  };
  return { ctx: ctx as unknown as Ctx, texts, outside };
}

function finished(upTo: number): Profile {
  const p = newProfile('p', 'Léa', 'chat', 0);
  const lessons: Record<string, Profile['lessons'][string]> = {};
  for (const l of LESSONS.slice(0, upTo)) lessons[l.id] = { bestStars: 3, times: 1, lastDay: 100 };
  return { ...p, lessons };
}

describe('dessin du diplôme', () => {
  it('écrit le prénom, le monde, chaque son et la mention', () => {
    const p = finished(30);
    for (const d of diplomas(p)) {
      const { ctx, texts, outside } = fakeCtx();
      drawDiploma(ctx, { name: 'Léa', diploma: d, date: '30 novembre 2026' }, {});
      expect(texts).toContain('Léa');
      expect(texts).toContain(d.world.name);
      for (const s of d.sounds) expect(texts).toContain(s);
      expect(texts).toContain('Le 30 novembre 2026');
      expect(texts.some((t) => t.includes('félicitations'))).toBe(true);
      expect(outside).toEqual([]);
    }
  });

  it('réduit la police d’un prénom trop long', () => {
    const { ctx } = fakeCtx();
    const size = fitFont(ctx, 'Maximilien-Alexandre', '800', 'x', 136, 840);
    expect(size).toBeLessThan(136);
    expect(ctx.measureText('Maximilien-Alexandre').width).toBeLessThanOrEqual(840);
  });

  it('donne un nom de fichier propre', () => {
    expect(diplomaFilename('Léa Ève', 2)).toBe('diplome-plume-lea-eve-monde-2.png');
    expect(diplomaFilename('!!!', 1)).toBe('diplome-plume-lecteur-monde-1.png');
  });
});
