import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioReactiveMetrics, RepeatMode, TrackItem } from '../types/nexus';
import { loadAudioBlob } from '../services/indexedDb';
import {
  describeYouTubeError,
  loadYouTubeIframeApi,
  YTPlayerInstance,
} from '../services/youtubeApi';

const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000];

interface UseAudioEngineOptions {
  tracks: TrackItem[];
  activeTrackId: string | null;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  eqBands: [number, number, number, number, number];
  localSessionBlobs: Map<string, Blob>;
  onSelectTrack: (trackId: string) => void;
  onTrackDurationDiscovered: (trackId: string, duration: number) => void;
  onPlaybackStart: () => void;
  onError: (title: string, message: string) => void;
}

export interface AudioEngineState {
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  activeTrack: TrackItem | null;
  youtubeContainerRef: React.RefObject<HTMLDivElement | null>;
  audioElementRef: React.RefObject<HTMLAudioElement | null>;
  analyserRef: React.RefObject<AnalyserNode | null>;
  getMetrics: () => AudioReactiveMetrics;
  togglePlayPause: () => Promise<void>;
  playTrack: (track: TrackItem) => Promise<void>;
  pause: () => void;
  seekTo: (seconds: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  stopAll: () => void;
}

export function useAudioEngine({
  tracks,
  activeTrackId,
  volume,
  muted,
  shuffle,
  repeat,
  eqBands,
  localSessionBlobs,
  onSelectTrack,
  onTrackDurationDiscovered,
  onPlaybackStart,
  onError,
}: UseAudioEngineOptions): AudioEngineState {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const youtubeContainerRef = useRef<HTMLDivElement | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const eqFiltersRef = useRef<BiquadFilterNode[]>([]);
  const gainNodeRef = useRef<GainNode | null>(null);
  const currentObjectUrlRef = useRef<string | null>(null);

  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const ytLoadedVideoIdRef = useRef<string | null>(null);
  const pendingYtPlayRef = useRef(false);

  const freqBufferRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const simPhaseRef = useRef(0);

  const activeTrack =
    tracks.find((t) => t.id === activeTrackId) ?? tracks[0] ?? null;

  // Refs for latest values inside event callbacks
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  const activeTrackRef = useRef(activeTrack);
  activeTrackRef.current = activeTrack;
  const shuffleRef = useRef(shuffle);
  shuffleRef.current = shuffle;
  const repeatRef = useRef(repeat);
  repeatRef.current = repeat;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Initialize HTML5 Audio element + Web Audio Graph lazily
  const ensureLocalAudioGraph = useCallback(() => {
    if (!audioElementRef.current) {
      const audio = new Audio();
      audio.preload = 'metadata';
      audio.crossOrigin = 'anonymous';
      audioElementRef.current = audio;
    }

    const audio = audioElementRef.current;

    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const source = ctx.createMediaElementSource(audio);
        const filters = EQ_FREQUENCIES.map((freq, idx) => {
          const bq = ctx.createBiquadFilter();
          bq.type =
            idx === 0
              ? 'lowshelf'
              : idx === EQ_FREQUENCIES.length - 1
                ? 'highshelf'
                : 'peaking';
          bq.frequency.value = freq;
          bq.Q.value = 1.1;
          bq.gain.value = eqBands[idx] ?? 0;
          return bq;
        });

        const gainNode = ctx.createGain();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.82;

        // Connect: source -> filters -> gain -> analyser -> destination
        let node: AudioNode = source;
        filters.forEach((f) => {
          node.connect(f);
          node = f;
        });
        node.connect(gainNode);
        gainNode.connect(analyser);
        analyser.connect(ctx.destination);

        audioCtxRef.current = ctx;
        sourceNodeRef.current = source;
        eqFiltersRef.current = filters;
        gainNodeRef.current = gainNode;
        analyserRef.current = analyser;
        freqBufferRef.current = new Uint8Array(analyser.frequencyBinCount);
      }
    }

    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
  }, [eqBands]);

  // Apply volume & mute to both engines
  useEffect(() => {
    const normalized = muted ? 0 : Math.max(0, Math.min(1, volume / 100));
    if (audioElementRef.current) {
      audioElementRef.current.volume = normalized;
      audioElementRef.current.muted = muted;
    }
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(
        normalized,
        audioCtxRef.current.currentTime,
        0.02
      );
    }
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.setVolume(volume);
        if (muted) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      } catch {
        // ignore YT not ready
      }
    }
  }, [volume, muted]);

  // Apply Equalizer bands in real time
  useEffect(() => {
    eqFiltersRef.current.forEach((filter, idx) => {
      if (audioCtxRef.current) {
        filter.gain.setTargetAtTime(
          eqBands[idx] ?? 0,
          audioCtxRef.current.currentTime,
          0.04
        );
      }
    });
  }, [eqBands]);

  const pauseYouTube = useCallback(() => {
    pendingYtPlayRef.current = false;
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // ignore
      }
    }
  }, []);

  const pauseLocal = useCallback(() => {
    if (audioElementRef.current && !audioElementRef.current.paused) {
      audioElementRef.current.pause();
    }
  }, []);

  const getNextTrack = useCallback((direction: 1 | -1): TrackItem | null => {
    const list = tracksRef.current;
    if (list.length === 0) return null;
    const current = activeTrackRef.current;
    if (!current) return list[0];
    if (shuffleRef.current && list.length > 1) {
      const candidates = list.filter((t) => t.id !== current.id);
      return candidates[Math.floor(Math.random() * candidates.length)] ?? list[0];
    }
    const idx = list.findIndex((t) => t.id === current.id);
    if (idx === -1) return list[0];
    const nextIdx = (idx + direction + list.length) % list.length;
    return list[nextIdx] ?? list[0];
  }, []);

  const playTrackRef = useRef<(track: TrackItem) => Promise<void>>(async () => {});

  const handleTrackEnded = useCallback(() => {
    const current = activeTrackRef.current;
    if (!current) return;
    if (repeatRef.current === 'one') {
      if (current.source === 'local' && audioElementRef.current) {
        audioElementRef.current.currentTime = 0;
        void audioElementRef.current.play().catch(() => {});
      } else if (current.source === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.seekTo(0, true);
        ytPlayerRef.current.playVideo();
      }
      return;
    }

    const list = tracksRef.current;
    const currentIdx = list.findIndex((t) => t.id === current.id);
    const isLast = currentIdx === list.length - 1;
    if (repeatRef.current === 'off' && isLast && !shuffleRef.current) {
      setIsPlaying(false);
      return;
    }

    const next = getNextTrack(1);
    if (next) {
      onSelectTrack(next.id);
      void playTrackRef.current(next);
    } else {
      setIsPlaying(false);
    }
  }, [getNextTrack, onSelectTrack]);

  // Setup local HTMLAudioElement event listeners
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioElementRef.current = audio;

    const onTimeUpdate = () => {
      if (activeTrackRef.current?.source === 'local') {
        setCurrentTime(audio.currentTime || 0);
      }
    };
    const onLoadedMetadata = () => {
      const track = activeTrackRef.current;
      if (track?.source === 'local' && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
        if (Math.abs((track.duration || 0) - audio.duration) > 1) {
          onTrackDurationDiscovered(track.id, audio.duration);
        }
      }
    };
    const onPlay = () => {
      if (activeTrackRef.current?.source === 'local') {
        setIsPlaying(true);
        setIsLoading(false);
        onPlaybackStart();
      }
    };
    const onPause = () => {
      if (activeTrackRef.current?.source === 'local') {
        setIsPlaying(false);
      }
    };
    const onEnded = () => {
      if (activeTrackRef.current?.source === 'local') {
        handleTrackEnded();
      }
    };
    const onErrorEvent = () => {
      if (activeTrackRef.current?.source === 'local') {
        setIsPlaying(false);
        setIsLoading(false);
        onError(
          'Không thể phát tệp nhạc cục bộ',
          'Tệp âm thanh bị lỗi, không được trình duyệt hỗ trợ hoặc đã bị xóa khỏi bộ nhớ.'
        );
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onErrorEvent);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onErrorEvent);
      if (currentObjectUrlRef.current) {
        URL.revokeObjectURL(currentObjectUrlRef.current);
        currentObjectUrlRef.current = null;
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
        ytReadyRef.current = false;
      }
    };
  }, [handleTrackEnded, onError, onPlaybackStart, onTrackDurationDiscovered]);

  // Initialize / cue YouTube Player when active track is YouTube
  const ensureYouTubePlayer = useCallback(
    async (videoId: string, autoplay: boolean) => {
      if (!youtubeContainerRef.current) return;
      if (!navigator.onLine) {
        onError(
          'Mất kết nối Internet',
          'Không thể phát bài hát YouTube khi ngoại tuyến. Bạn vẫn có thể phát các bài hát cục bộ đã tải lên.'
        );
        setIsLoading(false);
        setIsPlaying(false);
        return;
      }

      setIsLoading(true);
      try {
        const YT = await loadYouTubeIframeApi();
        if (!youtubeContainerRef.current) return;

        if (!ytPlayerRef.current) {
          pendingYtPlayRef.current = autoplay;
          ytLoadedVideoIdRef.current = videoId;
          const mountNode = document.createElement('div');
          youtubeContainerRef.current.innerHTML = '';
          youtubeContainerRef.current.appendChild(mountNode);

          ytPlayerRef.current = new YT.Player(mountNode, {
            videoId,
            width: '100%',
            height: '100%',
            playerVars: {
              autoplay: autoplay ? 1 : 0,
              controls: 1,
              modestbranding: 1,
              rel: 0,
              playsinline: 1,
              enablejsapi: 1,
              origin: window.location.origin,
            },
            events: {
              onReady: (ev) => {
                ytReadyRef.current = true;
                setIsLoading(false);
                ev.target.setVolume(volumeRef.current);
                if (mutedRef.current) ev.target.mute();
                else ev.target.unMute();
                const d = ev.target.getDuration();
                if (d > 0 && activeTrackRef.current?.source === 'youtube') {
                  setDuration(d);
                  onTrackDurationDiscovered(activeTrackRef.current.id, d);
                }
                if (pendingYtPlayRef.current) {
                  ev.target.playVideo();
                }
              },
              onStateChange: (ev) => {
                if (activeTrackRef.current?.source !== 'youtube') return;
                const st = ev.data;
                if (st === YT.PlayerState.PLAYING) {
                  pauseLocal();
                  setIsPlaying(true);
                  setIsLoading(false);
                  onPlaybackStart();
                  const d = ev.target.getDuration();
                  if (d > 0) {
                    setDuration(d);
                    if (activeTrackRef.current) {
                      onTrackDurationDiscovered(activeTrackRef.current.id, d);
                    }
                  }
                } else if (st === YT.PlayerState.PAUSED) {
                  setIsPlaying(false);
                  setIsLoading(false);
                } else if (st === YT.PlayerState.BUFFERING) {
                  setIsLoading(true);
                } else if (st === YT.PlayerState.ENDED) {
                  setIsPlaying(false);
                  setIsLoading(false);
                  handleTrackEnded();
                }
              },
              onError: (ev) => {
                setIsPlaying(false);
                setIsLoading(false);
                onError('Lỗi phát nhạc YouTube', describeYouTubeError(ev.data));
              },
            },
          });
        } else if (ytReadyRef.current) {
          if (ytLoadedVideoIdRef.current !== videoId) {
            ytLoadedVideoIdRef.current = videoId;
            if (autoplay) {
              ytPlayerRef.current.loadVideoById(videoId);
            } else {
              ytPlayerRef.current.cueVideoById(videoId);
              setIsLoading(false);
            }
          } else if (autoplay) {
            ytPlayerRef.current.playVideo();
          } else {
            setIsLoading(false);
          }
        }
      } catch (err) {
        setIsLoading(false);
        setIsPlaying(false);
        onError(
          'Không tải được YouTube Player API',
          err instanceof Error
            ? err.message
            : 'Không thể khởi tạo trình phát YouTube chính thức.'
        );
      }
    },
    [handleTrackEnded, onError, onPlaybackStart, onTrackDurationDiscovered, pauseLocal]
  );

  // Poll YouTube progress while playing
  useEffect(() => {
    if (activeTrack?.source !== 'youtube') return;
    const timer = window.setInterval(() => {
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          const t = ytPlayerRef.current.getCurrentTime();
          const d = ytPlayerRef.current.getDuration();
          if (Number.isFinite(t)) setCurrentTime(t);
          if (Number.isFinite(d) && d > 0) setDuration(d);
        } catch {
          // ignore
        }
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [activeTrack?.source, activeTrack?.id]);

  // Cue YouTube or clear time when activeTrack changes without auto-playing if user hasn't clicked play
  useEffect(() => {
    if (!activeTrack) {
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      return;
    }
    if (activeTrack.source === 'youtube' && activeTrack.youtubeId && navigator.onLine) {
      void ensureYouTubePlayer(activeTrack.youtubeId, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTrack?.id]);

  const playTrack = useCallback(
    async (track: TrackItem) => {
      setCurrentTime(0);
      setDuration(track.duration || 0);

      if (track.source === 'youtube') {
        pauseLocal();
        if (!track.youtubeId) {
          onError('Thiếu mã Video YouTube', 'Bài hát không có Video ID hợp lệ.');
          return;
        }
        await ensureYouTubePlayer(track.youtubeId, true);
        return;
      }

      // Local track
      pauseYouTube();
      setIsLoading(true);
      ensureLocalAudioGraph();

      try {
        let blob = localSessionBlobs.get(track.id) ?? null;
        if (!blob) {
          blob = await loadAudioBlob(track.id);
        }
        if (!blob) {
          setIsLoading(false);
          setIsPlaying(false);
          onError(
            'Không tìm thấy tệp âm thanh',
            `Tệp "${track.title}" không còn trong IndexedDB. Vui lòng tải lên lại tệp nhạc từ thiết bị.`
          );
          return;
        }

        const audio = audioElementRef.current;
        if (!audio) return;

        if (currentObjectUrlRef.current) {
          URL.revokeObjectURL(currentObjectUrlRef.current);
        }
        const url = URL.createObjectURL(blob);
        currentObjectUrlRef.current = url;

        audio.src = url;
        audio.currentTime = 0;
        const normalized = mutedRef.current ? 0 : Math.max(0, Math.min(1, volumeRef.current / 100));
        audio.volume = normalized;
        audio.muted = mutedRef.current;

        await audio.play();
        setIsLoading(false);
        setIsPlaying(true);
        onPlaybackStart();
      } catch (err) {
        setIsLoading(false);
        setIsPlaying(false);
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Trình duyệt đã chặn tự động phát âm thanh. Vui lòng bấm nút Phát một lần nữa.'
            : err instanceof Error
              ? err.message
              : 'Không thể phát tệp âm thanh này.';
        onError('Không thể phát nhạc', msg);
      }
    },
    [
      ensureLocalAudioGraph,
      ensureYouTubePlayer,
      localSessionBlobs,
      onError,
      onPlaybackStart,
      pauseLocal,
      pauseYouTube,
    ]
  );

  playTrackRef.current = playTrack;

  const pause = useCallback(() => {
    pauseLocal();
    pauseYouTube();
    setIsPlaying(false);
  }, [pauseLocal, pauseYouTube]);

  const togglePlayPause = useCallback(async () => {
    const track = activeTrackRef.current;
    if (!track) {
      onError('Danh sách phát trống', 'Hãy thêm bài hát MP3/WAV/OGG hoặc chọn một bài hát để phát.');
      return;
    }

    if (isPlayingRef.current) {
      pause();
      return;
    }

    if (track.source === 'youtube') {
      pauseLocal();
      if (ytPlayerRef.current && ytReadyRef.current && ytLoadedVideoIdRef.current === track.youtubeId) {
        try {
          ytPlayerRef.current.playVideo();
          onPlaybackStart();
          return;
        } catch {
          // fallback to playTrack
        }
      }
      await playTrack(track);
      return;
    }

    // Local track resume or load
    pauseYouTube();
    const audio = audioElementRef.current;
    if (audio && audio.src && currentObjectUrlRef.current) {
      ensureLocalAudioGraph();
      try {
        await audio.play();
        setIsPlaying(true);
        onPlaybackStart();
      } catch {
        onError(
          'Trình duyệt chặn tự động phát',
          'Vui lòng bấm lại nút Phát để kích hoạt âm thanh.'
        );
      }
    } else {
      await playTrack(track);
    }
  }, [ensureLocalAudioGraph, onError, onPlaybackStart, pause, pauseLocal, pauseYouTube, playTrack]);

  const seekTo = useCallback((seconds: number) => {
    const track = activeTrackRef.current;
    if (!track) return;
    const clamped = Math.max(0, seconds);
    setCurrentTime(clamped);

    if (track.source === 'local' && audioElementRef.current) {
      audioElementRef.current.currentTime = clamped;
    } else if (track.source === 'youtube' && ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.seekTo(clamped, true);
      } catch {
        // ignore
      }
    }
  }, []);

  const nextTrack = useCallback(() => {
    const next = getNextTrack(1);
    if (!next) return;
    onSelectTrack(next.id);
    void playTrack(next);
  }, [getNextTrack, onSelectTrack, playTrack]);

  const prevTrack = useCallback(() => {
    if (currentTime > 4) {
      seekTo(0);
      return;
    }
    const prev = getNextTrack(-1);
    if (!prev) return;
    onSelectTrack(prev.id);
    void playTrack(prev);
  }, [currentTime, getNextTrack, onSelectTrack, playTrack, seekTo]);

  const stopAll = useCallback(() => {
    pause();
    setCurrentTime(0);
  }, [pause]);

  // Media Session API integration
  useEffect(() => {
    if (!('mediaSession' in navigator) || !activeTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeTrack.title,
        artist: activeTrack.artist,
        album: 'Nexus Dance Studio · NHOM21_DETAI',
        artwork: activeTrack.coverDataUrl
          ? [{ src: activeTrack.coverDataUrl, sizes: '320x320', type: 'image/svg+xml' }]
          : [],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => void togglePlayPause());
      navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('previoustrack', () => prevTrack());
      navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          seekTo(details.seekTime);
        }
      });
    } catch {
      // Một số trình duyệt không hỗ trợ đủ action
    }
  }, [activeTrack, isPlaying, nextTrack, pause, prevTrack, seekTo, togglePlayPause]);

  // Real-time Web Audio metrics or smooth simulated metrics for YouTube
  const getMetrics = useCallback((): AudioReactiveMetrics => {
    const track = activeTrackRef.current;
    if (track?.source === 'local' && analyserRef.current && freqBufferRef.current) {
      const analyser = analyserRef.current;
      const data = freqBufferRef.current;
      analyser.getByteFrequencyData(data);

      const len = data.length || 1;
      const bassBins = Math.max(1, Math.floor(len * 0.14));
      const midBins = Math.max(1, Math.floor(len * 0.48));

      let bassSum = 0;
      let midSum = 0;
      let trebleSum = 0;

      for (let i = 0; i < len; i++) {
        if (i < bassBins) bassSum += data[i];
        else if (i < midBins) midSum += data[i];
        else trebleSum += data[i];
      }

      const bass = bassSum / (bassBins * 255);
      const mid = midSum / (Math.max(1, midBins - bassBins) * 255);
      const treble = trebleSum / (Math.max(1, len - midBins) * 255);
      const energy = bass * 0.5 + mid * 0.35 + treble * 0.15;

      return { bass, mid, treble, energy, isSimulated: false };
    }

    // Simulated lighting envelope for YouTube (cannot read cross-origin audio samples)
    if (!isPlayingRef.current) {
      return { bass: 0.06, mid: 0.05, treble: 0.04, energy: 0.05, isSimulated: true };
    }

    simPhaseRef.current += 0.085;
    const t = simPhaseRef.current;
    const beat = Math.pow(Math.max(0, Math.sin(t * 1.45)), 3);
    const bass = Math.min(1, 0.25 + beat * 0.65);
    const mid = Math.min(1, 0.22 + (Math.sin(t * 2.3) * 0.5 + 0.5) * 0.48);
    const treble = Math.min(1, 0.18 + (Math.cos(t * 3.7) * 0.5 + 0.5) * 0.42);
    const energy = bass * 0.5 + mid * 0.35 + treble * 0.15;

    return { bass, mid, treble, energy, isSimulated: true };
  }, []);

  return {
    isPlaying,
    isLoading,
    currentTime,
    duration,
    activeTrack,
    youtubeContainerRef,
    audioElementRef,
    analyserRef,
    getMetrics,
    togglePlayPause,
    playTrack,
    pause,
    seekTo,
    nextTrack,
    prevTrack,
    stopAll,
  };
}
