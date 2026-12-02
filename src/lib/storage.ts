/*
 * Dauerhafter Speicher: Wir bitten den Browser, die Daten nicht von selbst zu löschen
 * (z. B. wenn das Gerät knapp an Speicher ist).
 */

export interface StorageStatus {
  /** true = Browser hat dauerhaften Speicher zugesagt, null = Browser unterstützt die Abfrage nicht. */
  persisted: boolean | null;
  usageBytes: number | null;
  quotaBytes: number | null;
}

export async function requestPersistentStorage(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

export async function getStorageStatus(): Promise<StorageStatus> {
  const status: StorageStatus = { persisted: null, usageBytes: null, quotaBytes: null };
  try {
    if (navigator.storage?.persisted) status.persisted = await navigator.storage.persisted();
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      status.usageBytes = est.usage ?? null;
      status.quotaBytes = est.quota ?? null;
    }
  } catch {
    // Manche Browser verweigern die Abfrage – dann zeigen wir "unbekannt".
  }
  return status;
}

/** 1,2 MB */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toLocaleString('de-DE', { maximumFractionDigits: value < 10 ? 1 : 0 })} ${units[unit]}`;
}
