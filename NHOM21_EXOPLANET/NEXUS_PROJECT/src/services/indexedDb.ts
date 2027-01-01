import { DanceVideoMeta, TrackItem } from '../types/nexus';

const DB_NAME = 'nexus_dance_studio_db';
const DB_VERSION = 1;

const STORE_TRACKS = 'tracks_meta';
const STORE_AUDIO_BLOBS = 'audio_blobs';
const STORE_VIDEOS = 'dance_videos';

export const DEFAULT_VIDEO_KEY = 'primary_dance_video';

interface StoredVideoRecord {
  id: string;
  meta: DanceVideoMeta;
  blob: Blob;
}

interface StoredAudioRecord {
  id: string;
  blob: Blob;
}

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_AUDIO_BLOBS)) {
        db.createObjectStore(STORE_AUDIO_BLOBS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        db.createObjectStore(STORE_VIDEOS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Không thể mở cơ sở dữ liệu IndexedDB.'));
  });
}

export async function checkStorageHeadroom(requiredBytes: number): Promise<{
  ok: boolean;
  availableBytes?: number;
  message?: string;
}> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const estimate = await navigator.storage.estimate();
      if (typeof estimate.quota === 'number' && typeof estimate.usage === 'number') {
        const available = estimate.quota - estimate.usage;
        if (requiredBytes > available * 0.92) {
          return {
            ok: false,
            availableBytes: available,
            message:
              'Dung lượng lưu trữ trình duyệt không đủ để lưu tệp này lâu dài. Tệp vẫn có thể phát tạm trong phiên làm việc hiện tại.',
          };
        }
        return { ok: true, availableBytes: available };
      }
    }
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function loadAllTracks(): Promise<TrackItem[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readonly');
    const store = tx.objectStore(STORE_TRACKS);
    const req = store.getAll();
    req.onsuccess = () => {
      const items = (req.result as TrackItem[]) ?? [];
      items.sort((a, b) => a.order - b.order);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveTracksMeta(tracks: TrackItem[]): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    const store = tx.objectStore(STORE_TRACKS);
    store.clear();
    tracks.forEach((track, index) => {
      store.put({ ...track, order: index });
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Không thể lưu danh sách phát vào IndexedDB.'));
  });
}

export async function saveLocalAudioTrack(track: TrackItem, blob: Blob): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_TRACKS, STORE_AUDIO_BLOBS], 'readwrite');
    tx.objectStore(STORE_TRACKS).put(track);
    tx.objectStore(STORE_AUDIO_BLOBS).put({ id: track.id, blob } satisfies StoredAudioRecord);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Không đủ dung lượng hoặc lỗi khi lưu tệp nhạc.'));
  });
}

export async function loadAudioBlob(trackId: string): Promise<Blob | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_AUDIO_BLOBS, 'readonly');
    const req = tx.objectStore(STORE_AUDIO_BLOBS).get(trackId);
    req.onsuccess = () => {
      const rec = req.result as StoredAudioRecord | undefined;
      resolve(rec?.blob ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteLocalTrackFromDb(trackId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_TRACKS, STORE_AUDIO_BLOBS], 'readwrite');
    tx.objectStore(STORE_TRACKS).delete(trackId);
    tx.objectStore(STORE_AUDIO_BLOBS).delete(trackId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveDanceVideo(meta: DanceVideoMeta, blob: Blob): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, 'readwrite');
    tx.objectStore(STORE_VIDEOS).put({
      id: DEFAULT_VIDEO_KEY,
      meta,
      blob,
    } satisfies StoredVideoRecord);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Không đủ dung lượng IndexedDB để lưu video.'));
  });
}

export async function loadDanceVideo(): Promise<{ meta: DanceVideoMeta; blob: Blob } | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, 'readonly');
    const req = tx.objectStore(STORE_VIDEOS).get(DEFAULT_VIDEO_KEY);
    req.onsuccess = () => {
      const rec = req.result as StoredVideoRecord | undefined;
      resolve(rec ? { meta: rec.meta, blob: rec.blob } : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteDanceVideo(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VIDEOS, 'readwrite');
    tx.objectStore(STORE_VIDEOS).delete(DEFAULT_VIDEO_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
