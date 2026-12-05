import type { BmiLogEntry } from './types';

const IDB_NAME = 'vz_fit_health_idb_v1';
const IDB_VERSION = 1;
const STORE_BMI = 'bmi_records';

export interface StoredBmiRecord extends BmiLogEntry {
  recordKey: string;
  ownerKey: string;
  ownerSub?: string;
  boundFromGuest?: boolean;
  boundAt?: string;
}

function makeRecordKey(ownerKey: string, id: string): string {
  return `${ownerKey}::${id}`;
}

export function sortBmiLogsNewestFirst(entries: BmiLogEntry[]): BmiLogEntry[] {
  return [...entries].sort((a, b) => {
    const byDate = b.recordedAt.localeCompare(a.recordedAt);
    if (byDate !== 0) return byDate;
    return b.id.localeCompare(a.id);
  });
}

/**
 * Pure merge helper (unit-tested) for automatic guest -> Auth0 account binding,
 * mirroring the VZ Green carbon data migration pattern.
 * Deduplicates by entry ID while tagging migrated records with ownerSub & boundAt.
 */
export function mergeGuestBmiIntoAccount(
  guestLogs: BmiLogEntry[],
  accountLogs: BmiLogEntry[],
  ownerSub: string,
  boundAtIso: string
): { merged: StoredBmiRecord[]; migratedCount: number } {
  const byId = new Map<string, StoredBmiRecord>();

  for (const entry of accountLogs) {
    byId.set(entry.id, {
      ...entry,
      recordKey: makeRecordKey(ownerSub, entry.id),
      ownerKey: ownerSub,
      ownerSub,
    });
  }

  let migratedCount = 0;
  for (const guestEntry of guestLogs) {
    if (!byId.has(guestEntry.id)) {
      byId.set(guestEntry.id, {
        ...guestEntry,
        recordKey: makeRecordKey(ownerSub, guestEntry.id),
        ownerKey: ownerSub,
        ownerSub,
        boundFromGuest: true,
        boundAt: boundAtIso,
      });
      migratedCount += 1;
    }
  }

  const sorted = [...byId.values()].sort((a, b) => {
    const byDate = b.recordedAt.localeCompare(a.recordedAt);
    if (byDate !== 0) return byDate;
    return b.id.localeCompare(a.id);
  });

  return { merged: sorted, migratedCount };
}

function stripStorageMeta(rec: StoredBmiRecord): BmiLogEntry {
  return {
    id: rec.id,
    recordedAt: rec.recordedAt,
    weightKg: rec.weightKg,
    heightCm: rec.heightCm,
    bmi: rec.bmi,
    standard: rec.standard,
    category: rec.category,
    waistCm: rec.waistCm,
    note: rec.note,
  };
}

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openVzIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BMI)) {
        const store = db.createObjectStore(STORE_BMI, { keyPath: 'recordKey' });
        store.createIndex('by_owner', 'ownerKey', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
}

function fallbackKey(ownerKey: string): string {
  return `vz_bmi_fallback_${ownerKey}`;
}

function readFallback(ownerKey: string): BmiLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(fallbackKey(ownerKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? sortBmiLogsNewestFirst(parsed as BmiLogEntry[]) : [];
  } catch {
    return [];
  }
}

function writeFallback(ownerKey: string, entries: BmiLogEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(fallbackKey(ownerKey), JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

export async function readBmiLogsFromIdb(ownerKey: string): Promise<BmiLogEntry[]> {
  if (!hasIndexedDb()) {
    return readFallback(ownerKey);
  }
  try {
    const db = await openVzIdb();
    const records = await new Promise<StoredBmiRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_BMI, 'readonly');
      const index = tx.objectStore(STORE_BMI).index('by_owner');
      const req = index.getAll(IDBKeyRange.only(ownerKey));
      req.onsuccess = () => resolve((req.result as StoredBmiRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return sortBmiLogsNewestFirst(records.map(stripStorageMeta));
  } catch {
    return readFallback(ownerKey);
  }
}

export async function saveBmiLogToIdb(
  ownerKey: string,
  entry: BmiLogEntry,
  ownerSub?: string
): Promise<void> {
  if (!hasIndexedDb()) {
    const existing = readFallback(ownerKey).filter((item) => item.id !== entry.id);
    writeFallback(ownerKey, sortBmiLogsNewestFirst([entry, ...existing]));
    return;
  }
  try {
    const db = await openVzIdb();
    const record: StoredBmiRecord = {
      ...entry,
      recordKey: makeRecordKey(ownerKey, entry.id),
      ownerKey,
      ...(ownerSub ? { ownerSub } : {}),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BMI, 'readwrite');
      tx.objectStore(STORE_BMI).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const existing = readFallback(ownerKey).filter((item) => item.id !== entry.id);
    writeFallback(ownerKey, sortBmiLogsNewestFirst([entry, ...existing]));
  }
}

export async function deleteBmiLogFromIdb(ownerKey: string, id: string): Promise<void> {
  if (!hasIndexedDb()) {
    const next = readFallback(ownerKey).filter((item) => item.id !== id);
    writeFallback(ownerKey, next);
    return;
  }
  try {
    const db = await openVzIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BMI, 'readwrite');
      tx.objectStore(STORE_BMI).delete(makeRecordKey(ownerKey, id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const next = readFallback(ownerKey).filter((item) => item.id !== id);
    writeFallback(ownerKey, next);
  }
}

export async function clearOwnerBmiLogsFromIdb(ownerKey: string): Promise<void> {
  if (!hasIndexedDb()) {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(fallbackKey(ownerKey));
      } catch {
        // ignore
      }
    }
    return;
  }
  try {
    const db = await openVzIdb();
    const existing = await new Promise<StoredBmiRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_BMI, 'readonly');
      const req = tx.objectStore(STORE_BMI).index('by_owner').getAll(IDBKeyRange.only(ownerKey));
      req.onsuccess = () => resolve((req.result as StoredBmiRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    if (existing.length > 0) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_BMI, 'readwrite');
        const store = tx.objectStore(STORE_BMI);
        for (const rec of existing) {
          store.delete(rec.recordKey);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
    db.close();
  } catch {
    // ignore cleanup error
  }
}

/**
 * Automatically binds all local guest BMI entries stored in IndexedDB to the
 * authenticated Auth0 account's ownerKey and clears the guest queue.
 */
export async function bindGuestBmiLogsToAccount(
  guestOwnerKey: string,
  accountOwnerKey: string,
  ownerSub: string
): Promise<{ merged: BmiLogEntry[]; migratedCount: number }> {
  const [guestLogs, accountLogs] = await Promise.all([
    readBmiLogsFromIdb(guestOwnerKey),
    readBmiLogsFromIdb(accountOwnerKey),
  ]);

  if (guestLogs.length === 0) {
    return { merged: accountLogs, migratedCount: 0 };
  }

  const boundAtIso = new Date().toISOString();
  const { merged, migratedCount } = mergeGuestBmiIntoAccount(
    guestLogs,
    accountLogs,
    ownerSub,
    boundAtIso
  );

  // Persist every merged record under the authenticated account ownerKey
  for (const rec of merged) {
    await saveBmiLogToIdb(accountOwnerKey, stripStorageMeta(rec), ownerSub);
  }

  // Clear guest queue once bound so entries are not double-migrated
  await clearOwnerBmiLogsFromIdb(guestOwnerKey);

  return {
    merged: merged.map(stripStorageMeta),
    migratedCount,
  };
}
