export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  destroy: () => void;
}

export interface YTNamespace {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (!navigator.onLine) {
    return Promise.reject(
      new Error('Không có kết nối Internet. Vui lòng kiểm tra mạng hoặc phát nhạc cục bộ từ máy tính.')
    );
  }
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      apiPromise = null;
      reject(
        new Error(
          'Không tải được YouTube IFrame Player API (quá thời gian chờ). Bạn vẫn có thể tải lên tệp MP3/WAV/OGG để phát ngoại tuyến.'
        )
      );
    }, 10000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeoutId);
      if (prevReady) prevReady();
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        apiPromise = null;
        reject(new Error('YouTube API khởi tạo không đầy đủ.'));
      }
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeoutId);
        apiPromise = null;
        reject(
          new Error(
            'Không thể kết nối tới máy chủ YouTube API. Vui lòng kiểm tra kết nối mạng hoặc tường lửa.'
          )
        );
      };
      document.head.appendChild(script);
    }
  });

  return apiPromise;
}

export function describeYouTubeError(code: number): string {
  switch (code) {
    case 2:
      return 'Mã Video YouTube không hợp lệ.';
    case 5:
      return 'Lỗi trình phát HTML5 của YouTube. Hãy thử tải lại hoặc chuyển sang nhạc cục bộ.';
    case 100:
      return 'Không tìm thấy video YouTube (video đã bị xóa hoặc ở chế độ riêng tư).';
    case 101:
    case 150:
      return 'Chủ sở hữu video YouTube không cho phép phát nhúng trên trang web ngoài. Bạn có thể mở trực tiếp trên YouTube hoặc tải nhạc cục bộ (MP3/WAV/OGG) để tiếp tục trình diễn.';
    default:
      return `Trình phát YouTube gặp sự cố (mã lỗi ${code}).`;
  }
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts an 11-character YouTube video ID from common YouTube URL formats
 * (watch, youtu.be, shorts, embed, live, music.youtube.com, m.youtube.com)
 * or a raw video ID.
 */
export function extractYouTubeId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const url = new URL(candidate);
    const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');

    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0] ?? '';
      return YOUTUBE_ID_REGEX.test(seg) ? seg : null;
    }

    const isYouTubeHost =
      host === 'youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com';

    if (!isYouTubeHost) return null;

    const vParam = url.searchParams.get('v');
    if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
      return vParam;
    }

    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
      const seg = parts[1];
      return YOUTUBE_ID_REGEX.test(seg) ? seg : null;
    }
  } catch {
    // Fallback regex for messy pasted strings containing a YouTube link
  }

  const fallbackMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (fallbackMatch && YOUTUBE_ID_REGEX.test(fallbackMatch[1])) {
    return fallbackMatch[1];
  }

  return null;
}

export function buildYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function buildYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export interface YouTubeTrackMeta {
  title: string;
  artist: string;
  thumbnailUrl: string;
}

export async function fetchYouTubeTrackMeta(videoId: string): Promise<YouTubeTrackMeta> {
  const watchUrl = buildYouTubeWatchUrl(videoId);
  const fallback: YouTubeTrackMeta = {
    title: `YouTube (${videoId})`,
    artist: 'YouTube',
    thumbnailUrl: buildYouTubeThumbnailUrl(videoId),
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return fallback;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
      { signal: controller.signal }
    );
    if (!res.ok) return fallback;
    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    return {
      title: data.title?.trim() || fallback.title,
      artist: data.author_name?.trim() || fallback.artist,
      thumbnailUrl: data.thumbnail_url?.trim() || fallback.thumbnailUrl,
    };
  } catch {
    return fallback;
  } finally {
    window.clearTimeout(timeout);
  }
}

