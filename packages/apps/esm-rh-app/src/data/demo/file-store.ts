// Fichiers de la démonstration : IndexedDB, ou la mémoire quand il est absent.
import { validation, notFound } from '../../domain/errors';

export interface StoredFile {
  fileId: string;
  fileName: string;
}

const ACCEPTED = ['pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx', 'odt', 'xls', 'xlsx', 'txt'];
const memory = new Map<string, Blob>();
const STORE = 'files';

const database = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('@egen/esm-rh-app/files', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await database();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => {
      db.close();
      resolve(request.result as T);
    };
    transaction.onerror = transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function putFile(file: File, maxMb: number): Promise<StoredFile> {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ACCEPTED.includes(extension)) throw validation(`Format non accepté. Formats : ${ACCEPTED.join(', ')}`);
  if (!file.size) throw validation('Le fichier est vide');
  if (file.size > maxMb * 1_000_000) throw validation(`Le fichier dépasse ${maxMb} Mo`);
  const fileId = `file-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  if (typeof indexedDB === 'undefined') memory.set(fileId, file);
  else await run('readwrite', (store) => store.put(file, fileId));
  return { fileId, fileName: file.name };
}

export async function readFile(fileId: string): Promise<Blob> {
  const blob =
    typeof indexedDB === 'undefined' ? memory.get(fileId) : await run<Blob>('readonly', (s) => s.get(fileId));
  if (!blob) throw notFound('Fichier', fileId);
  return blob;
}
