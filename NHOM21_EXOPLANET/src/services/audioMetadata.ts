import { TrackItem } from '../types/nexus';

const ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg'];
const ALLOWED_AUDIO_MIMES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'application/ogg',
];

const ALLOWED_VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.m4v'];
const ALLOWED_VIDEO_MIMES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
];

export function createNeonCoverDataUrl(title: string, artist: string, variant: 'neon' | 'local' = 'neon'): string {
  const safeTitle = title.replace(/[<>&"']/g, '').slice(0, 20) || 'NEXUS TRACK';
  const safeArtist = artist.replace(/[<>&"']/g, '').slice(0, 24) || 'Nexus Audio';

  const gradStart = variant === 'neon' ? '#A855F7' : '#2563EB';
  const gradEnd = variant === 'neon' ? '#00F5FF' : '#FF2DAA';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#07081a"/>
        <stop offset="55%" stop-color="#131033"/>
        <stop offset="100%" stop-color="#061627"/>
      </linearGradient>
      <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${gradStart}"/>
        <stop offset="100%" stop-color="${gradEnd}"/>
      </linearGradient>
    </defs>
    <rect width="320" height="320" fill="url(#bg)"/>
    <circle cx="160" cy="144" r="88" fill="none" stroke="url(#ring)" stroke-width="3" opacity="0.85"/>
    <circle cx="160" cy="144" r="62" fill="none" stroke="#00F5FF" stroke-width="1.5" stroke-dasharray="6 8" opacity="0.55"/>
    <polygon points="160,90 206,170 114,170" fill="none" stroke="url(#ring)" stroke-width="2.5" opacity="0.9"/>
    <circle cx="160" cy="144" r="8" fill="#00F5FF"/>
    <text x="160" y="258" text-anchor="middle" fill="#EAF6FF" font-family="Outfit, sans-serif" font-size="22" font-weight="700" letter-spacing="2">${safeTitle}</text>
    <text x="160" y="284" text-anchor="middle" fill="#94A3B8" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="500">${safeArtist}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_NEON_TRACK: TrackItem = {
  id: 'default-neon-a2o-lite',
  title: 'NEON',
  artist: 'A2O LITE',
  duration: 0,
  source: 'youtube',
  youtubeId: 'D968qfUZMUE',
  youtubeUrl: 'https://www.youtube.com/watch?v=D968qfUZMUE',
  coverDataUrl: createNeonCoverDataUrl('NEON', 'A2O LITE', 'neon'),
  addedAt: 0,
  order: 0,
};

export function isSupportedAudioFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  const extOk = ALLOWED_AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const mimeOk = file.type ? ALLOWED_AUDIO_MIMES.includes(file.type.toLowerCase()) : false;
  return extOk || mimeOk;
}

export function isSupportedVideoFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  const extOk = ALLOWED_VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext));
  const mimeOk = file.type ? ALLOWED_VIDEO_MIMES.includes(file.type.toLowerCase()) : false;
  return extOk || mimeOk;
}

function decodeTextFrame(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  const encoding = bytes[0];
  const payload = bytes.slice(1);
  try {
    if (encoding === 1 || encoding === 2) {
      const decoder = new TextDecoder(encoding === 1 ? 'utf-16' : 'utf-16be');
      return decoder.decode(payload).replace(/\0/g, '').trim();
    }
    if (encoding === 3) {
      return new TextDecoder('utf-8').decode(payload).replace(/\0/g, '').trim();
    }
    return new TextDecoder('iso-8859-1').decode(payload).replace(/\0/g, '').trim();
  } catch {
    return '';
  }
}

function parseApicFrame(bytes: Uint8Array): string | undefined {
  if (bytes.length < 10) return undefined;
  const encoding = bytes[0];
  let idx = 1;
  while (idx < bytes.length && bytes[idx] !== 0) idx++;
  const mime = new TextDecoder('ascii').decode(bytes.slice(1, idx)) || 'image/jpeg';
  idx += 2; // skip null + picture type
  if (encoding === 1 || encoding === 2) {
    while (idx + 1 < bytes.length && !(bytes[idx] === 0 && bytes[idx + 1] === 0)) idx += 2;
    idx += 2;
  } else {
    while (idx < bytes.length && bytes[idx] !== 0) idx++;
    idx += 1;
  }
  if (idx >= bytes.length) return undefined;
  const imgBytes = bytes.slice(idx);
  if (imgBytes.length < 32 || imgBytes.length > 2_500_000) return undefined;

  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < imgBytes.length; i += chunk) {
    binary += String.fromCharCode(...imgBytes.subarray(i, i + chunk));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

async function parseId3v2Metadata(file: File): Promise<{
  title?: string;
  artist?: string;
  coverDataUrl?: string;
}> {
  try {
    const slice = await file.slice(0, 512 * 1024).arrayBuffer();
    const view = new DataView(slice);
    const bytes = new Uint8Array(slice);
    if (bytes.length < 10) return {};
    if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return {};

    const majorVersion = bytes[3];
    const tagSize =
      ((bytes[6] & 0x7f) << 21) |
      ((bytes[7] & 0x7f) << 14) |
      ((bytes[8] & 0x7f) << 7) |
      (bytes[9] & 0x7f);

    let offset = 10;
    const limit = Math.min(bytes.length, 10 + tagSize);
    const result: { title?: string; artist?: string; coverDataUrl?: string } = {};

    while (offset + 10 <= limit) {
      const frameId = String.fromCharCode(
        bytes[offset],
        bytes[offset + 1],
        bytes[offset + 2],
        bytes[offset + 3]
      );
      if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

      let frameSize = 0;
      if (majorVersion === 4) {
        frameSize =
          ((bytes[offset + 4] & 0x7f) << 21) |
          ((bytes[offset + 5] & 0x7f) << 14) |
          ((bytes[offset + 6] & 0x7f) << 7) |
          (bytes[offset + 7] & 0x7f);
      } else {
        frameSize = view.getUint32(offset + 4, false);
      }

      if (frameSize <= 0 || offset + 10 + frameSize > limit) break;
      const frameData = bytes.slice(offset + 10, offset + 10 + frameSize);

      if (frameId === 'TIT2') {
        const val = decodeTextFrame(frameData);
        if (val) result.title = val;
      } else if (frameId === 'TPE1') {
        const val = decodeTextFrame(frameData);
        if (val) result.artist = val;
      } else if (frameId === 'APIC' && !result.coverDataUrl) {
        result.coverDataUrl = parseApicFrame(frameData);
      }

      offset += 10 + frameSize;
    }

    return result;
  } catch {
    return {};
  }
}

function parseFilenameFallback(fileName: string): { title: string; artist: string } {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
  const dashIndex = base.indexOf(' - ');
  if (dashIndex > 0) {
    return {
      artist: base.slice(0, dashIndex).trim(),
      title: base.slice(dashIndex + 3).trim() || base,
    };
  }
  return {
    title: base || 'Bài hát cục bộ',
    artist: 'Nghệ sĩ độc lập',
  };
}

export async function probeAudioFile(file: File): Promise<{
  title: string;
  artist: string;
  duration: number;
  coverDataUrl: string;
}> {
  const fallback = parseFilenameFallback(file.name);
  const id3 = file.name.toLowerCase().endsWith('.mp3') ? await parseId3v2Metadata(file) : {};

  const title = id3.title || fallback.title;
  const artist = id3.artist || fallback.artist;
  const coverDataUrl = id3.coverDataUrl || createNeonCoverDataUrl(title, artist, 'local');

  const objectUrl = URL.createObjectURL(file);
  try {
    const duration = await new Promise<number>((resolve, reject) => {
      const audio = new Audio();
      audio.preload = 'metadata';
      const timer = window.setTimeout(() => {
        cleanup();
        reject(new Error('Quá thời gian đọc thông tin tệp âm thanh.'));
      }, 6000);

      const cleanup = () => {
        window.clearTimeout(timer);
        audio.removeAttribute('src');
        audio.load();
      };

      audio.onloadedmetadata = () => {
        const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
        cleanup();
        resolve(dur);
      };
      audio.onerror = () => {
        cleanup();
        reject(new Error(`Tệp "${file.name}" bị lỗi hoặc trình duyệt không giải mã được.`));
      };
      audio.src = objectUrl;
    });

    return { title, artist, duration, coverDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function probeVideoFile(file: File): Promise<{ duration: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<{ duration: number }>((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      const timer = window.setTimeout(() => {
        cleanup();
        reject(new Error('Quá thời gian kiểm tra video vũ đạo.'));
      }, 8000);

      const cleanup = () => {
        window.clearTimeout(timer);
        video.removeAttribute('src');
        video.load();
      };

      video.onloadedmetadata = () => {
        const dur = Number.isFinite(video.duration) ? video.duration : 0;
        cleanup();
        resolve({ duration: dur });
      };
      video.onerror = () => {
        cleanup();
        reject(new Error(`Video "${file.name}" không đúng định dạng hoặc trình duyệt không phát được.`));
      };
      video.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${Math.round(bytes / 1024)} KB`;
  return `${mb.toFixed(1)} MB`;
}
