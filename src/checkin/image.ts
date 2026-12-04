import { useEffect, useState } from 'react';
import type { NewPhoto } from './repo';
import type { PhotoView } from './model';

/*
 * Fotos verkleinern und als JPEG speichern – alles im Browser, nichts wird hochgeladen.
 * Lange Seite höchstens 1600 Pixel (gute Qualität, aber nicht 5 MB pro Foto),
 * dazu ein kleines Vorschaubild für Listen.
 */

const MAX_EDGE = 1600;
const THUMB_EDGE = 360;

function scaledSize(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Foto konnte nicht gespeichert werden.'))), 'image/jpeg', quality),
  );
}

function draw(source: CanvasImageSource, srcW: number, srcH: number, maxEdge: number): HTMLCanvasElement {
  const { width, height } = scaledSize(srcW, srcH, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Foto konnte nicht verarbeitet werden.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

/** Bild (Kamera-Bild oder geladene Datei) -> verkleinertes Foto + Vorschaubild. */
export async function processImage(source: CanvasImageSource, srcW: number, srcH: number, view: PhotoView, now = Date.now()): Promise<NewPhoto> {
  const full = draw(source, srcW, srcH, MAX_EDGE);
  const image = await toJpeg(full, 0.85);
  const thumb = await toJpeg(draw(full, full.width, full.height, THUMB_EDGE), 0.75);
  return { view, image, thumb, width: full.width, height: full.height, takenAt: now };
}

/** Datei aus der Galerie/Kamera öffnen. Der Browser dreht das Bild dabei nach der Kamera-Angabe (EXIF) richtig herum. */
export async function processFile(file: File, view: PhotoView, now = Date.now()): Promise<NewPhoto> {
  if (!file.type.startsWith('image/')) throw new Error('Das ist kein Foto.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return await processImage(img, img.naturalWidth, img.naturalHeight, view, now);
  } catch (err) {
    throw err instanceof Error && err.message.startsWith('Foto') ? err : new Error('Das Foto konnte nicht geöffnet werden. Versuch ein anderes.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Blob als Bild-Adresse anzeigen; die Adresse wird beim Verlassen wieder freigegeben. */
export function useObjectUrl(blob: Blob | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) {
      setUrl(undefined);
      return;
    }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}
