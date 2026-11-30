/**
 * Partage natif (feuille de partage du téléphone) avec repli :
 * presse-papiers pour un texte, téléchargement pour une image.
 */
export type ShareResult = 'partage' | 'copie' | 'telecharge' | 'annule' | 'echec';

interface ShareNav {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
  clipboard?: { writeText(t: string): Promise<void> };
}

const nav = (): ShareNav => (typeof navigator === 'undefined' ? {} : (navigator as unknown as ShareNav));

const isAbort = (e: unknown): boolean => e instanceof Error && e.name === 'AbortError';

export async function shareText(title: string, text: string, n: ShareNav = nav()): Promise<ShareResult> {
  if (n.share) {
    try {
      await n.share({ title, text });
      return 'partage';
    } catch (e) {
      if (isAbort(e)) return 'annule';
    }
  }
  try {
    await n.clipboard?.writeText(text);
    return n.clipboard ? 'copie' : 'echec';
  } catch {
    return 'echec';
  }
}

export function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function shareImage(blob: Blob, filename: string, title: string, text: string, n: ShareNav = nav()): Promise<ShareResult> {
  const file = new File([blob], filename, { type: blob.type });
  const data: ShareData = { files: [file], title, text };
  if (n.share && n.canShare?.(data)) {
    try {
      await n.share(data);
      return 'partage';
    } catch (e) {
      if (isAbort(e)) return 'annule';
    }
  }
  download(blob, filename);
  return 'telecharge';
}

export const RESULT_MESSAGE: Record<ShareResult, string | null> = {
  partage: null,
  copie: 'Bilan copié : collez-le dans un message.',
  telecharge: 'Image enregistrée dans vos téléchargements.',
  annule: null,
  echec: 'Le partage n’est pas disponible sur cet appareil.',
};
