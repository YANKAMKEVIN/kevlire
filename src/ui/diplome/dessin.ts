/**
 * Dessin du diplôme sur un canevas (1080 × 1350, format portrait des
 * réseaux et messageries), puis export en PNG à partager.
 *
 * Le dessin passe par une interface de contexte minimale pour pouvoir être
 * testé sans navigateur.
 */
import type { Diploma } from '../../domain/diplomas';
import { mention } from '../../domain/diplomas';

export const W = 1080;
export const H = 1350;

export interface DiplomaData {
  readonly name: string;
  readonly diploma: Diploma;
  /** Date affichée (déjà mise en forme). */
  readonly date: string;
}

/** Sous-ensemble du contexte 2D utilisé (testable avec un faux). */
export type Ctx = Pick<
  CanvasRenderingContext2D,
  | 'fillStyle'
  | 'strokeStyle'
  | 'lineWidth'
  | 'font'
  | 'textAlign'
  | 'textBaseline'
  | 'globalAlpha'
  | 'fillRect'
  | 'fillText'
  | 'beginPath'
  | 'arc'
  | 'fill'
  | 'stroke'
  | 'moveTo'
  | 'lineTo'
  | 'closePath'
  | 'roundRect'
  | 'setLineDash'
  | 'drawImage'
  | 'measureText'
  | 'save'
  | 'restore'
  | 'translate'
  | 'rotate'
>;

const ENCRE = '#2b2a4c';
const ENCRE_DOUCE = '#5a5878';
const CREME = '#fff6e9';
const PAPIER = '#fffdf8';
const OR = '#ffc145';
const OR_FONCE = '#d99a1e';
const TITRE = "'Baloo 2', 'Avenir Next Rounded', system-ui, sans-serif";
const LECTURE = "'Andika', system-ui, sans-serif";

export const FONTS = [`800 80px ${TITRE}`, `600 40px ${TITRE}`, `400 40px ${LECTURE}`, `700 40px ${LECTURE}`];

function star(ctx: Ctx, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/** Ajuste la taille de police pour que le texte tienne dans `max` pixels. */
export function fitFont(ctx: Ctx, text: string, weight: string, family: string, size: number, max: number): number {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > 24 && ctx.measureText(text).width > max) {
    s -= 4;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}

export function drawDiploma(ctx: Ctx, data: DiplomaData, images: { plume?: CanvasImageSource | undefined; avatar?: CanvasImageSource | undefined }): void {
  const { diploma: d } = data;
  const c = d.world.color;

  // Papier et trame de points.
  ctx.fillStyle = CREME;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(43, 42, 76, 0.05)';
  for (let y = 12; y < H; y += 26) for (let x = 12; x < W; x += 26) ctx.fillRect(x, y, 3, 3);

  // Feuille intérieure, bordure du monde et pointillés.
  ctx.fillStyle = PAPIER;
  ctx.beginPath();
  ctx.roundRect(44, 44, W - 88, H - 88, 48);
  ctx.fill();
  ctx.strokeStyle = c;
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.setLineDash([2, 18]);
  ctx.lineWidth = 6;
  ctx.strokeStyle = OR;
  ctx.beginPath();
  ctx.roundRect(78, 78, W - 156, H - 156, 30);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Bandeau du monde.
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.roundRect(W / 2 - 230, 120, 460, 64, 32);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `600 32px ${TITRE}`;
  ctx.fillText(`MONDE ${d.rank} SUR 5`, W / 2, 164);

  ctx.fillStyle = ENCRE;
  ctx.font = `800 92px ${TITRE}`;
  ctx.fillText('Diplôme de lecture', W / 2, 280);

  // Plume et l'avatar de l'enfant.
  if (images.plume) ctx.drawImage(images.plume, W / 2 - 160, 304, 230, 230);
  if (images.avatar) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(W / 2 + 140, 462, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.drawImage(images.avatar, W / 2 + 86, 408, 108, 108);
  }

  ctx.fillStyle = ENCRE_DOUCE;
  ctx.font = `400 40px ${LECTURE}`;
  ctx.fillText('décerné à', W / 2, 598);

  ctx.fillStyle = c;
  fitFont(ctx, data.name, '800', TITRE, 136, W - 240);
  ctx.fillText(data.name, W / 2, 712);

  ctx.fillStyle = ENCRE;
  ctx.font = `400 40px ${LECTURE}`;
  ctx.fillText('pour avoir appris à lire tous les sons de', W / 2, 782);
  fitFont(ctx, d.world.name, '700', LECTURE, 50, W - 220);
  ctx.fillText(d.world.name, W / 2, 842);

  // Les sons appris, en pastilles.
  const sounds = d.sounds;
  const size = 76;
  const gap = 14;
  const perRow = Math.min(sounds.length, 9);
  sounds.forEach((s, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, sounds.length - row * perRow);
    const col = i % perRow;
    const x = W / 2 - (inRow * size + (inRow - 1) * gap) / 2 + col * (size + gap) + size / 2;
    const y = 924 + row * (size + gap);
    ctx.fillStyle = i % 2 === 0 ? c : OR;
    ctx.beginPath();
    ctx.arc(x, y, size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    fitFont(ctx, s, '700', LECTURE, 44, size - 18);
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y + 2);
    ctx.textBaseline = 'alphabetic';
  });
  const rows = Math.ceil(sounds.length / perRow);
  const after = 924 + (rows - 1) * (size + gap) + size / 2;

  // Étoiles et mention.
  const full = Math.round(d.stars);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < full ? OR : '#e8e3f2';
    star(ctx, W / 2 - 64 + i * 64, after + 58, 26);
  }
  ctx.fillStyle = ENCRE_DOUCE;
  ctx.font = `700 34px ${LECTURE}`;
  ctx.fillText(mention(d.stars), W / 2, after + 124);

  // Pied : date, sceau et signature.
  ctx.textAlign = 'left';
  ctx.fillStyle = ENCRE_DOUCE;
  ctx.font = `400 30px ${LECTURE}`;
  ctx.fillText(`Le ${data.date}`, 130, H - 128);
  ctx.textAlign = 'right';
  ctx.font = `600 44px ${TITRE}`;
  ctx.fillStyle = ENCRE;
  ctx.fillText('Plume', W - 130, H - 128);
  ctx.fillStyle = ENCRE_DOUCE;
  ctx.font = `400 24px ${LECTURE}`;
  ctx.fillText('la chouette maîtresse', W - 130, H - 96);

  ctx.save();
  ctx.translate(W / 2, H - 150);
  ctx.rotate(-0.12);
  ctx.fillStyle = OR;
  ctx.beginPath();
  ctx.arc(0, 0, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OR_FONCE;
  ctx.lineWidth = 5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fff';
  star(ctx, 0, 0, 34);
  ctx.restore();
}

function loadImage(src: string | undefined): Promise<HTMLImageElement | undefined> {
  if (!src) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(undefined);
    img.src = src;
  });
}

/** Dessine le diplôme et le renvoie en PNG. */
export async function renderDiploma(data: DiplomaData, plumeSrc: string, avatarSrc: string | undefined): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canevas indisponible');
  try {
    await Promise.all(FONTS.map((f) => document.fonts.load(f)));
  } catch {
    /* polices système en repli */
  }
  const [plume, avatar] = await Promise.all([loadImage(plumeSrc), loadImage(avatarSrc)]);
  drawDiploma(ctx, data, { plume, avatar });
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export impossible'))), 'image/png'));
}

export function diplomaFilename(name: string, rank: number): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `diplome-plume-${slug || 'lecteur'}-monde-${rank}.png`;
}
