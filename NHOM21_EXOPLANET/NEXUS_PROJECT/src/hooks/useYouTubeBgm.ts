import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildYouTubeWatchUrl,
  describeYouTubeError,
  extractYouTubeId,
  fetchYouTubeTrackMeta,
  loadYouTubeIframeApi,
  YTPlayerInstance,
} from '../services/youtubeApi';

const STORAGE_KEY = 'nexus_3d_movie_youtube_bgm_v1';

export interface YouTubeBgmTrack {
  videoId: string;
  url: string;
  title: string;
  artist: string;
}

export type YouTubeBgmStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

interface UseYouTubeBgmOptions {
  volume: number; // 0..100
  muted: boolean;
  ducked: boolean;
}

function readStoredTrack(): YouTubeBgmTrack | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<YouTubeBgmTrack>;
    if (typeof parsed.videoId === 'string' && extractYouTubeId(parsed.videoId)) {
      return {
        videoId: parsed.videoId,
        url: typeof parsed.url === 'string' ? parsed.url : buildYouTubeWatchUrl(parsed.videoId),
        title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : `YouTube (${parsed.videoId})`,
        artist: typeof parsed.artist === 'string' && parsed.artist.trim() ? parsed.artist : 'YouTube',
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeStoredTrack(track: YouTubeBgmTrack | null): void {
  try {
    if (!track) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(track));
    }
  } catch {
    // Ignore quota or private-mode errors
  }
}

export function useYouTubeBgm({ volume, muted, ducked }: UseYouTubeBgmOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const mountedRef = useRef(true);
  const loadSeqRef = useRef(0);
  const loadedVideoIdRef = useRef<string | null>(null);
  const wantPlayRef = useRef(false);

  const [track, setTrack] = useState<YouTubeBgmTrack | null>(() =>
    typeof window !== 'undefined' ? readStoredTrack() : null
  );
  const [status, setStatus] = useState<YouTubeBgmStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const duckedRef = useRef(ducked);
  volumeRef.current = volume;
  mutedRef.current = muted;
  duckedRef.current = ducked;

  const applyVolumeToPlayer = useCallback((player: YTPlayerInstance | null) => {
    if (!player) return;
    try {
      const effective = mutedRef.current
        ? 0
        : Math.max(0, Math.min(100, Math.round(volumeRef.current * (duckedRef.current ? 0.28 : 1))));
      if (effective === 0) {
        player.mute();
      } else {
        player.unMute();
        player.setVolume(effective);
      }
    } catch {
      // Ignore player state timing errors
    }
  }, []);

  // Live volume, mute & voice-acting ducking updates
  useEffect(() => {
    if (readyRef.current) {
      applyVolumeToPlayer(playerRef.current);
    }
  }, [volume, muted, ducked, applyVolumeToPlayer]);

  // Dispose player cleanly on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      wantPlayRef.current = false;
      readyRef.current = false;
      loadedVideoIdRef.current = null;
      if (playerRef.current) {
        try {
          playerRef.current.stopVideo();
          playerRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
        playerRef.current = null;
      }
    };
  }, []);

  const ensurePlayerAndLoad = useCallback(
    async (videoId: string): Promise<boolean> => {
      const seq = ++loadSeqRef.current;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setError('Không có kết nối Internet để phát nhạc YouTube.');
        setStatus('error');
        return false;
      }

      setStatus('loading');
      setError(null);
      wantPlayRef.current = true;

      try {
        const YT = await loadYouTubeIframeApi();
        if (!mountedRef.current || seq !== loadSeqRef.current) return false;

        if (playerRef.current && readyRef.current) {
          applyVolumeToPlayer(playerRef.current);
          if (loadedVideoIdRef.current === videoId) {
            playerRef.current.playVideo();
          } else {
            loadedVideoIdRef.current = videoId;
            playerRef.current.loadVideoById(videoId);
          }
          return true;
        }

        const host = containerRef.current;
        if (!host) {
          setError('Không khởi tạo được vùng phát YouTube.');
          setStatus('error');
          return false;
        }

        // Destroy any stale player instance before creating a fresh one
        if (playerRef.current) {
          try {
            playerRef.current.destroy();
          } catch {
            // Ignore
          }
          playerRef.current = null;
        }

        host.innerHTML = '';
        const target = document.createElement('div');
        host.appendChild(target);
        loadedVideoIdRef.current = videoId;

        const player = new YT.Player(target, {
          videoId,
          width: 320,
          height: 200,
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              if (!mountedRef.current) return;
              readyRef.current = true;
              applyVolumeToPlayer(ev.target);
              if (wantPlayRef.current) {
                ev.target.playVideo();
              }
            },
            onStateChange: (ev) => {
              if (!mountedRef.current) return;
              if (ev.data === YT.PlayerState.PLAYING) {
                setStatus('playing');
                setError(null);
              } else if (ev.data === YT.PlayerState.PAUSED) {
                if (wantPlayRef.current) {
                  setStatus('paused');
                }
              } else if (ev.data === YT.PlayerState.BUFFERING) {
                setStatus('loading');
              } else if (ev.data === YT.PlayerState.ENDED) {
                // Loop seamlessly across the 3D animated movie
                if (wantPlayRef.current) {
                  try {
                    ev.target.seekTo(0, true);
                    ev.target.playVideo();
                  } catch {
                    setStatus('paused');
                  }
                } else {
                  setStatus('paused');
                }
              }
            },
            onError: (ev) => {
              if (!mountedRef.current) return;
              wantPlayRef.current = false;
              setStatus('error');
              setError(describeYouTubeError(ev.data));
            },
          },
        });

        playerRef.current = player;
        return true;
      } catch (err) {
        if (!mountedRef.current || seq !== loadSeqRef.current) return false;
        wantPlayRef.current = false;
        setStatus('error');
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể kết nối tới trình phát YouTube.'
        );
        return false;
      }
    },
    [applyVolumeToPlayer]
  );

  const playFromUrl = useCallback(
    async (rawUrl: string): Promise<boolean> => {
      const videoId = extractYouTubeId(rawUrl);
      if (!videoId) {
        setError('Link YouTube chưa hợp lệ (hỗ trợ watch, youtu.be, shorts, music).');
        setStatus('error');
        return false;
      }

      const watchUrl = buildYouTubeWatchUrl(videoId);
      const initialTrack: YouTubeBgmTrack = {
        videoId,
        url: watchUrl,
        title: `YouTube (${videoId})`,
        artist: 'YouTube',
      };

      setTrack(initialTrack);
      writeStoredTrack(initialTrack);

      const started = await ensurePlayerAndLoad(videoId);

      // Fetch real title & author in background without delaying autoplay
      void fetchYouTubeTrackMeta(videoId).then((meta) => {
        if (!mountedRef.current) return;
        setTrack((prev) => {
          if (!prev || prev.videoId !== videoId) return prev;
          const updated: YouTubeBgmTrack = {
            videoId,
            url: watchUrl,
            title: meta.title,
            artist: meta.artist,
          };
          writeStoredTrack(updated);
          return updated;
        });
      });

      return started;
    },
    [ensurePlayerAndLoad]
  );

  const resume = useCallback(() => {
    if (!track) return;
    wantPlayRef.current = true;
    if (playerRef.current && readyRef.current && loadedVideoIdRef.current === track.videoId) {
      try {
        applyVolumeToPlayer(playerRef.current);
        playerRef.current.playVideo();
        setStatus('playing');
        setError(null);
      } catch {
        void ensurePlayerAndLoad(track.videoId);
      }
    } else {
      void ensurePlayerAndLoad(track.videoId);
    }
  }, [applyVolumeToPlayer, ensurePlayerAndLoad, track]);

  const pause = useCallback(() => {
    wantPlayRef.current = false;
    if (playerRef.current && readyRef.current) {
      try {
        playerRef.current.pauseVideo();
      } catch {
        // Ignore
      }
    }
    setStatus((prev) => (prev === 'playing' || prev === 'loading' ? 'paused' : prev));
  }, []);

  const stop = useCallback(() => {
    wantPlayRef.current = false;
    if (playerRef.current && readyRef.current) {
      try {
        playerRef.current.stopVideo();
      } catch {
        // Ignore
      }
    }
    setStatus('idle');
  }, []);

  const clear = useCallback(() => {
    loadSeqRef.current++;
    wantPlayRef.current = false;
    loadedVideoIdRef.current = null;
    if (playerRef.current && readyRef.current) {
      try {
        playerRef.current.stopVideo();
      } catch {
        // Ignore
      }
    }
    setTrack(null);
    setStatus('idle');
    setError(null);
    writeStoredTrack(null);
  }, []);

  return {
    containerRef,
    track,
    status,
    error,
    setError,
    playFromUrl,
    resume,
    pause,
    stop,
    clear,
  };
}
