export type DeliverResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Gibt eine Datei an den Nutzer.
 * Am iPhone öffnet sich das Teilen-Menü ("In Dateien sichern", AirDrop …).
 * Wo das nicht geht (z. B. Chrome am Mac), wird die Datei heruntergeladen.
 * Muss direkt aus einem Tipp heraus aufgerufen werden (Browser-Regel für das Teilen-Menü).
 */
export async function deliverFile(file: File): Promise<DeliverResult> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      // Anderer Fehler (z. B. nicht erlaubt): auf Download ausweichen.
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
}
