import type { Timesheet } from "./types";

const DB_NAME = "timesheet-db";
const STORE = "timesheets";
const VERSION = 1;

/** Open (and migrate) the IndexedDB database. Browser-only. */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt");
        store.createIndex("weekStart", "weekStart");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const store = transaction.objectStore(STORE);
        const request = run(store);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        transaction.oncomplete = () => db.close();
      })
  );
}

export async function saveTimesheet(sheet: Timesheet): Promise<void> {
  await tx("readwrite", (store) => store.put(sheet));
}

export async function deleteTimesheet(id: string): Promise<void> {
  await tx("readwrite", (store) => store.delete(id));
}

/** All saved sheets, newest first. */
export async function listTimesheets(): Promise<Timesheet[]> {
  const all = await tx<Timesheet[]>("readonly", (store) => store.getAll());
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function clearTimesheets(): Promise<void> {
  await tx("readwrite", (store) => store.clear());
}
