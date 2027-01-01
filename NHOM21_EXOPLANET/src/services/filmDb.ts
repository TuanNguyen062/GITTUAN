import { FilmAssetMeta, FilmProjectState } from '../types/film';
import {
  createInitialFilmProjectState,
  hydrateFilmProjectDefaults,
} from './nexusFilmData';

const FILM_DB_NAME = 'nexus_ai_film_studio_db';
const FILM_DB_VERSION = 1;
const STORE_PROJECT = 'film_project';
const STORE_ASSET_META = 'film_asset_meta';
const STORE_ASSET_BLOBS = 'film_asset_blobs';
const PROJECT_KEY = 'primary_film_project';

interface StoredProjectRecord {
  id: string;
  state: FilmProjectState;
}

interface StoredAssetBlobRecord {
  id: string;
  blob: Blob;
}

function openFilmDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));
      return;
    }
    const req = window.indexedDB.open(FILM_DB_NAME, FILM_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECT)) {
        db.createObjectStore(STORE_PROJECT, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ASSET_META)) {
        db.createObjectStore(STORE_ASSET_META, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ASSET_BLOBS)) {
        db.createObjectStore(STORE_ASSET_BLOBS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Không thể mở cơ sở dữ liệu Film Studio.'));
  });
}

export async function loadFilmProject(): Promise<FilmProjectState> {
  try {
    const db = await openFilmDb();
    const loaded = await new Promise<FilmProjectState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECT, 'readonly');
      const req = tx.objectStore(STORE_PROJECT).get(PROJECT_KEY);
      req.onsuccess = () => {
        const rec = req.result as StoredProjectRecord | undefined;
        resolve(rec?.state ?? null);
      };
      req.onerror = () => reject(req.error);
    });
    if (loaded && Array.isArray(loaded.scenes) && loaded.scenes.length === 12) {
      const hydrated = hydrateFilmProjectDefaults(loaded);
      if (hydrated !== loaded) {
        await saveFilmProject(hydrated).catch(() => {});
      }
      return hydrated;
    }
  } catch {
    // Fallback to initial PDF baseline
  }
  const fresh = createInitialFilmProjectState();
  await saveFilmProject(fresh).catch(() => {});
  return fresh;
}

export async function saveFilmProject(state: FilmProjectState): Promise<void> {
  const db = await openFilmDb();
  const payload: StoredProjectRecord = {
    id: PROJECT_KEY,
    state: { ...state, updatedAt: Date.now() },
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECT, 'readwrite');
    tx.objectStore(STORE_PROJECT).put(payload);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Không thể lưu dự án phim vào IndexedDB.'));
  });
}

export async function saveFilmAsset(meta: FilmAssetMeta, blob: Blob): Promise<void> {
  const db = await openFilmDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_ASSET_META, STORE_ASSET_BLOBS], 'readwrite');
    tx.objectStore(STORE_ASSET_META).put(meta);
    tx.objectStore(STORE_ASSET_BLOBS).put({ id: meta.id, blob } satisfies StoredAssetBlobRecord);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Không thể lưu tài nguyên đa phương tiện vào IndexedDB.'));
  });
}

export async function listFilmAssets(): Promise<FilmAssetMeta[]> {
  const db = await openFilmDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ASSET_META, 'readonly');
    const req = tx.objectStore(STORE_ASSET_META).getAll();
    req.onsuccess = () => {
      const items = (req.result as FilmAssetMeta[]) ?? [];
      items.sort((a, b) => b.createdAt - a.createdAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export function resolveBuiltinAssetUrl(assetId: string): string | null {
  if (assetId.startsWith('builtin:')) {
    return assetId.slice('builtin:'.length);
  }
  return null;
}

export async function loadFilmAssetBlob(assetId: string): Promise<Blob | null> {
  const builtinUrl = resolveBuiltinAssetUrl(assetId);
  if (builtinUrl) {
    try {
      const resp = await fetch(builtinUrl);
      return resp.ok ? await resp.blob() : null;
    } catch {
      return null;
    }
  }
  const db = await openFilmDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ASSET_BLOBS, 'readonly');
    const req = tx.objectStore(STORE_ASSET_BLOBS).get(assetId);
    req.onsuccess = () => {
      const rec = req.result as StoredAssetBlobRecord | undefined;
      resolve(rec?.blob ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteFilmAsset(assetId: string): Promise<void> {
  const db = await openFilmDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_ASSET_META, STORE_ASSET_BLOBS], 'readwrite');
    tx.objectStore(STORE_ASSET_META).delete(assetId);
    tx.objectStore(STORE_ASSET_BLOBS).delete(assetId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function resetFilmDatabaseToPdf(): Promise<FilmProjectState> {
  const db = await openFilmDb();
  const fresh = createInitialFilmProjectState();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_PROJECT, STORE_ASSET_META, STORE_ASSET_BLOBS], 'readwrite');
    tx.objectStore(STORE_PROJECT).put({ id: PROJECT_KEY, state: fresh });
    tx.objectStore(STORE_ASSET_META).clear();
    tx.objectStore(STORE_ASSET_BLOBS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return fresh;
}

export async function probeVideoMetadata(
  file: Blob
): Promise<{ durationSec: number; width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.muted = true;
    const done = (durationSec: number, width: number, height: number) => {
      URL.revokeObjectURL(url);
      resolve({ durationSec, width, height });
    };
    v.onloadedmetadata = () => {
      const d = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 8;
      done(d, v.videoWidth || 1920, v.videoHeight || 1080);
    };
    v.onerror = () => done(8, 1920, 1080);
    v.src = url;
  });
}

export async function probeAudioDuration(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const a = document.createElement('audio');
    a.preload = 'metadata';
    a.onloadedmetadata = () => {
      const d = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 5;
      URL.revokeObjectURL(url);
      resolve(d);
    };
    a.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(5);
    };
    a.src = url;
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, b64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function formatTimecodeExact(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function buildSrtContent(
  cues: Array<{ startSec: number; endSec: number; speaker: string; text: string }>
): string {
  const toSrtTime = (sec: number) => {
    const clamped = Math.max(0, sec);
    const h = Math.floor(clamped / 3600);
    const m = Math.floor((clamped % 3600) / 60);
    const s = Math.floor(clamped % 60);
    const ms = Math.round((clamped - Math.floor(clamped)) * 1000);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  };
  return cues
    .map(
      (cue, idx) =>
        `${idx + 1}\n${toSrtTime(cue.startSec)} --> ${toSrtTime(cue.endSec)}\n[${cue.speaker}] ${cue.text}\n`
    )
    .join('\n');
}
