import {
  DEFAULT_EXOPLANET_SETTINGS,
  ExoplanetSaveData,
  ExoplanetSettings,
} from './types';

const DB_NAME = 'exoplanet_lost_frontier_db';
const DB_VERSION = 1;
const SAVE_STORE = 'saves';
const SETTINGS_KEY = 'exoplanet_settings_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không được hỗ trợ trên trình duyệt này.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SAVE_STORE)) {
        db.createObjectStore(SAVE_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Không thể mở IndexedDB.'));
  });
}

export function loadExoplanetSettings(): ExoplanetSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_EXOPLANET_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ExoplanetSettings>;
    return {
      ...DEFAULT_EXOPLANET_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_EXOPLANET_SETTINGS };
  }
}

export function saveExoplanetSettings(settings: ExoplanetSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveExoplanetWorld(data: ExoplanetSaveData): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SAVE_STORE, 'readwrite');
    tx.objectStore(SAVE_STORE).put(data);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Lưu thế giới thất bại.'));
  });
}

export async function listExoplanetSaves(): Promise<ExoplanetSaveData[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(SAVE_STORE, 'readonly');
      const req = tx.objectStore(SAVE_STORE).getAll();
      req.onsuccess = () => {
        const rows = (req.result as ExoplanetSaveData[]) || [];
        rows.sort((a, b) => b.savedAt - a.savedAt);
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteExoplanetSave(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SAVE_STORE, 'readwrite');
    tx.objectStore(SAVE_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Xóa bản lưu thất bại.'));
  });
}
