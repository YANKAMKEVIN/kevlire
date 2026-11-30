// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { shareImage, shareText } from './partage';

describe('partage', () => {
  it('utilise la feuille de partage native quand elle existe', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareText('t', 'x', { share })).toBe('partage');
    expect(share).toHaveBeenCalledWith({ title: 't', text: 'x' });
  });

  it('respecte l’annulation de l’utilisateur', async () => {
    const abort = Object.assign(new Error('non'), { name: 'AbortError' });
    expect(await shareText('t', 'x', { share: vi.fn().mockRejectedValue(abort) })).toBe('annule');
  });

  it('copie le texte quand le partage échoue ou manque', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await shareText('t', 'x', { clipboard: { writeText } })).toBe('copie');
    expect(await shareText('t', 'x', { share: vi.fn().mockRejectedValue(new Error('x')), clipboard: { writeText } })).toBe('copie');
    expect(await shareText('t', 'x', {})).toBe('echec');
    expect(await shareText('t', 'x', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('refus')) } })).toBe('echec');
  });

  it('partage une image en fichier, sinon la télécharge', async () => {
    const blob = new Blob(['x'], { type: 'image/png' });
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareImage(blob, 'd.png', 't', 'x', { share, canShare: () => true })).toBe('partage');
    const files = (share.mock.calls[0]![0] as ShareData).files!;
    expect(files[0]!.name).toBe('d.png');

    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    expect(await shareImage(blob, 'd.png', 't', 'x', { share, canShare: () => false })).toBe('telecharge');
    expect(click).toHaveBeenCalled();
  });
});
