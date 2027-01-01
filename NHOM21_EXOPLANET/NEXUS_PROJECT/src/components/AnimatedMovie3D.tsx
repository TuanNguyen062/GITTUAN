import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Disc3,
  Flame,
  Flower2,
  Leaf,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Sparkles,
  Subtitles,
  Sun,
  Video,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import {
  MOVIE_3D_CHAPTERS,
  MOVIE_3D_DIALOGUES,
  MOVIE_3D_TOTAL_DURATION,
  SEASON_METADATA,
  SeasonMode,
  buildNexus3DMovieScene,
  resolveActiveSeason,
} from '../services/nexus3dMovieBuilder';
import { film3dAudio } from '../services/film3dAudio';
import {
  VOICE_PROFILES,
  VoiceCharacterKey,
  film3dVoiceActing,
  resolveVoiceCharacter,
} from '../services/film3dVoiceActing';
import { formatTimecodeExact } from '../services/filmDb';
import { useYouTubeBgm } from '../hooks/useYouTubeBgm';
import { extractYouTubeId } from '../services/youtubeApi';

interface AnimatedMovie3DProps {
  onGoHome: () => void;
  onOpenCompany: () => void;
  onOpenDanceStudio: () => void;
  onOpenFilmStudio: () => void;
  onPlaybackStart?: () => void;
}

type CameraMode = 'director' | 'free';

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(raw);
  } catch {
    return false;
  }
}

export const AnimatedMovie3D: React.FC<AnimatedMovie3DProps> = ({
  onGoHome,
  onOpenCompany,
  onOpenDanceStudio,
  onOpenFilmStudio,
  onPlaybackStart,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [uiTime, setUiTime] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [cameraMode, setCameraMode] = useState<CameraMode>('director');
  const [seasonMode, setSeasonMode] = useState<SeasonMode>('auto');
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [speakingKey, setSpeakingKey] = useState<VoiceCharacterKey | null>(null);
  const [volume, setVolume] = useState(75);
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const ytBgm = useYouTubeBgm({
    volume,
    muted,
    ducked: voiceEnabled && Boolean(speakingKey),
  });
  const [ytInput, setYtInput] = useState(() => ytBgm.track?.url ?? '');
  const ytActiveRef = useRef(false);
  ytActiveRef.current = ytBgm.status === 'playing' || ytBgm.status === 'loading';

  // Mutable refs shared with single WebGL animation loop so React never tears down canvas
  const playRef = useRef(true);
  const timeRef = useRef(0);
  const speedRef = useRef(1);
  const camModeRef = useRef<CameraMode>('director');
  const seasonModeRef = useRef<SeasonMode>('auto');
  const audioOnRef = useRef(false);
  const voiceOnRef = useRef(false);
  const speakingKeyRef = useRef<VoiceCharacterKey | null>(null);
  const lastSpokenCueIdxRef = useRef(-1);
  const lastChapterRef = useRef(-1);

  playRef.current = isPlaying;
  speedRef.current = speed;
  camModeRef.current = cameraMode;
  seasonModeRef.current = seasonMode;

  const currentChapter = useMemo(() => {
    return (
      MOVIE_3D_CHAPTERS.find(
        (ch) => uiTime >= ch.startSec && uiTime < ch.endSec
      ) ?? MOVIE_3D_CHAPTERS[MOVIE_3D_CHAPTERS.length - 1]
    );
  }, [uiTime]);

  const activeSeason = useMemo(
    () => resolveActiveSeason(uiTime, seasonMode),
    [uiTime, seasonMode]
  );

  const activeSeasonInfo = SEASON_METADATA[activeSeason];

  const activeDialogue = useMemo(() => {
    if (!subtitlesEnabled) return null;
    return (
      MOVIE_3D_DIALOGUES.find(
        (d) => uiTime >= d.startSec && uiTime <= d.endSec
      ) ?? null
    );
  }, [subtitlesEnabled, uiTime]);

  const syncAudioMood = useCallback((t: number) => {
    const ch =
      MOVIE_3D_CHAPTERS.find((c) => t >= c.startSec && t < c.endSec) ??
      MOVIE_3D_CHAPTERS[MOVIE_3D_CHAPTERS.length - 1];
    if (ch.index !== lastChapterRef.current) {
      const prevIdx = lastChapterRef.current;
      lastChapterRef.current = ch.index;
      if (audioOnRef.current) {
        film3dAudio.setMood(ch.mood);
        if (prevIdx !== -1) {
          if (ch.index === 3) film3dAudio.triggerCue('activate');
          else if (ch.index === 4) film3dAudio.triggerCue('alert');
          else if (ch.index === 6) film3dAudio.triggerCue('restore');
          else if (ch.index === 7) film3dAudio.triggerCue('fanfare');
        }
      }
    }

    // Sync character voice acting to exact active dialogue line
    if (voiceOnRef.current && playRef.current) {
      const cueIdx = MOVIE_3D_DIALOGUES.findIndex(
        (d) => t >= d.startSec && t <= d.endSec
      );
      if (cueIdx !== -1 && cueIdx !== lastSpokenCueIdxRef.current) {
        lastSpokenCueIdxRef.current = cueIdx;
        const cue = MOVIE_3D_DIALOGUES[cueIdx];
        film3dVoiceActing.speakCue(cue.speaker, cue.text);
      } else if (cueIdx === -1 && lastSpokenCueIdxRef.current !== -1) {
        lastSpokenCueIdxRef.current = -1;
        film3dVoiceActing.stop();
      }
    }
  }, []);

  useEffect(() => {
    film3dVoiceActing.setSpeakingListener((key) => {
      speakingKeyRef.current = key;
      setSpeakingKey(key);
      film3dAudio.setDucking(Boolean(key));
    });
    return () => {
      film3dVoiceActing.setSpeakingListener(null);
      film3dVoiceActing.stop();
      film3dAudio.setDucking(false);
    };
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    film3dAudio.setVolume(volume / 100);
    film3dAudio.setMuted(muted);
    film3dVoiceActing.setVolume(Math.min(1, (volume / 100) * 1.15));
    film3dVoiceActing.setMuted(muted);
  }, [volume, muted]);

  useEffect(() => {
    film3dVoiceActing.setSpeed(speed);
  }, [speed]);

  // Mount Three.js 3D Animated Movie once
  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;

    const width = Math.max(host.clientWidth, 320);
    const height = Math.max(host.clientHeight, 240);

    // Probe context to detect software renderer before configuring WebGLRenderer
    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!probeGl) {
      setWebglError('Trình duyệt hiện tại không hỗ trợ WebGL để hiển thị phim 3D.');
      return;
    }
    const isSoftwareGl = detectSoftwareWebGL(probeGl);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Không thể khởi tạo bộ dựng hình WebGL 3D.');
      return;
    }

    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.65;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.25, 680);
    camera.position.set(76, 42, 98);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5;
    controls.maxDistance = 265;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 8, -10);
    controls.update();

    // If viewer drags mouse/touch manually, switch cleanly to free 3D exploration mode
    const handleControlsStart = () => {
      if (camModeRef.current === 'director') {
        camModeRef.current = 'free';
        setCameraMode('free');
      }
    };
    controls.addEventListener('start', handleControlsStart);

    const movieCtrl = buildNexus3DMovieScene(scene, renderer, isSoftwareGl);

    // Pre-allocated camera vectors
    const desiredCamPos = new THREE.Vector3();
    const desiredCamTarget = new THREE.Vector3();
    let wallElapsed = 0;
    let lastFrameMs = performance.now();
    let lastUiSyncMs = 0;
    let disposed = false;
    let rafId = 0;
    let frameTimerId = 0;

    const glCtx = renderer.getContext();
    const gl2 =
      typeof WebGL2RenderingContext !== 'undefined' &&
      glCtx instanceof WebGL2RenderingContext
        ? glCtx
        : null;

    function scheduleNext(fn: () => void) {
      if (disposed) return;
      if (isSoftwareGl && gl2) {
        // Software-WebGL fence pacing to avoid overwhelming llvmpipe/SwiftShader
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl2.flush();
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(sync);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              frameTimerId = window.setTimeout(poll, 4);
            } else {
              gl2.deleteSync(sync);
              rafId = requestAnimationFrame(fn);
            }
          };
          frameTimerId = window.setTimeout(poll, 16);
          return;
        }
      }
      rafId = requestAnimationFrame(fn);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastFrameMs) / 1000;
      lastFrameMs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (playRef.current) {
        wallElapsed += dt * speedRef.current;
        let nextTime = timeRef.current + dt * speedRef.current;
        if (nextTime >= MOVIE_3D_TOTAL_DURATION) {
          nextTime = MOVIE_3D_TOTAL_DURATION;
          playRef.current = false;
          setIsPlaying(false);
          if (audioOnRef.current) {
            film3dAudio.stop();
            audioOnRef.current = false;
            setAudioEnabled(false);
          }
          if (voiceOnRef.current) {
            film3dVoiceActing.stop();
            lastSpokenCueIdxRef.current = -1;
          }
        }
        timeRef.current = nextTime;
      } else {
        // Subtle idle drift even when paused so hologram/lights stay alive
        wallElapsed += dt * 0.25;
      }

      syncAudioMood(timeRef.current);
      movieCtrl.update(
        timeRef.current,
        dt,
        wallElapsed,
        seasonModeRef.current,
        speakingKeyRef.current
      );

      if (camModeRef.current === 'director') {
        movieCtrl.getDirectorCameraPose(
          timeRef.current,
          desiredCamPos,
          desiredCamTarget
        );
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          desiredCamPos.x,
          3.4,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          desiredCamPos.y,
          3.4,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          desiredCamPos.z,
          3.4,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          desiredCamTarget.x,
          3.8,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          desiredCamTarget.y,
          3.8,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          desiredCamTarget.z,
          3.8,
          dt
        );
      }

      controls.update();
      renderer.render(scene, camera);

      if (now - lastUiSyncMs > 100) {
        lastUiSyncMs = now;
        setUiTime(timeRef.current);
      }

      scheduleNext(tick);
    };

    rafId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!host) return;
      const w = Math.max(host.clientWidth, 320);
      const h = Math.max(host.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(frameTimerId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlsStart);
      controls.dispose();
      movieCtrl.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      film3dAudio.stop();
      film3dVoiceActing.stop();
    };
  }, [syncAudioMood]);

  const handleTogglePlay = () => {
    if (!isPlaying) {
      onPlaybackStart?.();
      if (timeRef.current >= MOVIE_3D_TOTAL_DURATION - 0.3) {
        timeRef.current = 0;
        setUiTime(0);
        lastSpokenCueIdxRef.current = -1;
      }
      setIsPlaying(true);
      if (audioEnabled) {
        film3dAudio.start(currentChapter.mood);
      } else if (ytBgm.track && ytBgm.status === 'paused') {
        ytBgm.resume();
      }
      if (voiceOnRef.current) {
        lastSpokenCueIdxRef.current = -1;
      }
    } else {
      setIsPlaying(false);
      film3dAudio.stop();
      film3dVoiceActing.stop();
      if (ytActiveRef.current) {
        ytBgm.pause();
      }
      lastSpokenCueIdxRef.current = -1;
    }
  };

  const handleToggleAudio = () => {
    if (!audioEnabled) {
      onPlaybackStart?.();
      if (ytBgm.status === 'playing' || ytBgm.status === 'loading') {
        ytBgm.pause();
      }
      audioOnRef.current = true;
      setAudioEnabled(true);
      setMuted(false);
      film3dAudio.start(currentChapter.mood);
    } else {
      audioOnRef.current = false;
      setAudioEnabled(false);
      film3dAudio.stop();
    }
  };

  const handlePlayYoutube = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ytInput.trim();
    if (!trimmed) {
      if (ytBgm.track) {
        onPlaybackStart?.();
        audioOnRef.current = false;
        setAudioEnabled(false);
        film3dAudio.stop();
        setMuted(false);
        if (ytBgm.status === 'playing') {
          ytBgm.pause();
        } else {
          ytBgm.resume();
        }
      } else {
        ytBgm.setError('Hãy dán link YouTube hoặc mã video 11 ký tự.');
      }
      return;
    }

    const parsedId = extractYouTubeId(trimmed);
    if (!parsedId) {
      ytBgm.setError('Link YouTube chưa hợp lệ (hỗ trợ watch, youtu.be, shorts, music).');
      return;
    }

    onPlaybackStart?.();
    audioOnRef.current = false;
    setAudioEnabled(false);
    film3dAudio.stop();
    setMuted(false);

    if (ytBgm.track?.videoId === parsedId && ytBgm.status === 'playing') {
      ytBgm.pause();
      return;
    }

    await ytBgm.playFromUrl(trimmed);
  };

  const handleClearYoutube = () => {
    ytBgm.clear();
    setYtInput('');
  };

  const handleToggleVoice = () => {
    if (!voiceEnabled) {
      onPlaybackStart?.();
      voiceOnRef.current = true;
      setVoiceEnabled(true);
      setMuted(false);
      film3dVoiceActing.setEnabled(true);
      film3dVoiceActing.setMuted(false);
      film3dVoiceActing.setVolume(Math.min(1, (volume / 100) * 1.15));
      film3dVoiceActing.setSpeed(speed);
      lastSpokenCueIdxRef.current = -1;
      // Immediately speak current cue if one is active, or play a friendly NEXUS AI greeting chirp!
      const cueIdx = MOVIE_3D_DIALOGUES.findIndex(
        (d) => timeRef.current >= d.startSec && timeRef.current <= d.endSec
      );
      if (cueIdx !== -1 && playRef.current) {
        lastSpokenCueIdxRef.current = cueIdx;
        const cue = MOVIE_3D_DIALOGUES[cueIdx];
        film3dVoiceActing.speakCue(cue.speaker, cue.text);
      } else {
        film3dVoiceActing.playCharacterChirp('nexus_ai', 1.1);
      }
    } else {
      voiceOnRef.current = false;
      setVoiceEnabled(false);
      film3dVoiceActing.setEnabled(false);
      lastSpokenCueIdxRef.current = -1;
    }
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(MOVIE_3D_TOTAL_DURATION, sec));
    timeRef.current = clamped;
    setUiTime(clamped);
    lastSpokenCueIdxRef.current = -1;
    film3dVoiceActing.stop();
    syncAudioMood(clamped);
  };

  const handleJumpChapter = (startSec: number) => {
    onPlaybackStart?.();
    handleSeek(startSec);
    setCameraMode('director');
    setIsPlaying(true);
    if (audioOnRef.current) {
      film3dAudio.start(
        MOVIE_3D_CHAPTERS.find((c) => c.startSec === startSec)?.mood ?? 'dawn'
      );
    }
  };

  const handleReplay = () => {
    onPlaybackStart?.();
    handleSeek(0);
    setCameraMode('director');
    setIsPlaying(true);
    if (audioOnRef.current) {
      film3dAudio.start('dawn');
    }
  };

  const handleToggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  };

  const handleLeave = (cb: () => void) => {
    film3dAudio.stop();
    film3dVoiceActing.setEnabled(false);
    ytBgm.stop();
    audioOnRef.current = false;
    voiceOnRef.current = false;
    setIsPlaying(false);
    cb();
  };

  return (
    <div
      ref={containerRef}
      className="relative h-screen w-screen overflow-hidden bg-[#040814] text-[#EAF6FF] select-none"
    >
      {/* Dedicated Off-screen Audio-Only YouTube IFrame Mount */}
      <div
        ref={ytBgm.containerRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[320px] opacity-0"
      />

      {/* Dedicated WebGL Mount Layer - Completely Isolated from React Overlays */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Sân khấu phim hoạt hình 3D thời gian thực"
      />

      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#040814] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-rose-400/40 bg-[#0b1328] p-6">
            <p className="font-display text-lg font-bold text-rose-200">
              Không thể khởi chạy bộ dựng phim 3D
            </p>
            <p className="mt-2 text-xs text-slate-300">{webglError}</p>
            <button
              type="button"
              onClick={() => handleLeave(onGoHome)}
              className="mt-4 rounded-xl bg-[#00F5FF] px-4 py-2 text-xs font-bold text-[#050510]"
            >
              Quay về Trang chủ
            </button>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Cinema Header */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-2xl border border-white/15 bg-[#050916]/90 px-3.5 py-2.5 shadow-lg">
          <button
            type="button"
            onClick={() => handleLeave(onGoHome)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-[#EAF6FF] hover:border-[#00F5FF]/50 hover:text-[#00F5FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Trang chủ</span>
          </button>

          <div className="h-5 w-px bg-white/15" />

          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold tracking-tight text-[#EAF6FF] sm:text-base">
                NEXUS: KỶ NGUYÊN ÁNH SÁNG 3D
              </span>
              <span className="rounded-md border border-[#00F5FF]/40 bg-[#00F5FF]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#00F5FF]">
                3D REAL-TIME
              </span>
            </div>
            <p className="text-[11px] text-[#e9c78c]">
              {currentChapter.subtitleLabel} · {formatTimecodeExact(uiTime)} /{' '}
              {formatTimecodeExact(MOVIE_3D_TOTAL_DURATION)} ·{' '}
              <span style={{ color: activeSeasonInfo.accentHex }}>
                {activeSeasonInfo.name} · {activeSeasonInfo.weatherLabel}
              </span>
            </p>
          </div>
        </div>

        {/* Minimal Top-Right Quick Navigation */}
        <div className="pointer-events-auto hidden items-center gap-2 rounded-2xl border border-white/15 bg-[#050916]/90 px-3 py-2 md:flex">
          <button
            type="button"
            onClick={() => handleLeave(onOpenCompany)}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-[#e9c78c]"
          >
            Trụ sở 3D
          </button>
          <button
            type="button"
            onClick={() => handleLeave(onOpenFilmStudio)}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-[#00F5FF]"
          >
            <Clapperboard className="h-3.5 w-3.5" />
            <span>Xưởng phim AI</span>
          </button>
          <button
            type="button"
            onClick={() => handleLeave(onOpenDanceStudio)}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-[#A855F7]"
          >
            <Disc3 className="h-3.5 w-3.5" />
            <span>Dance Studio</span>
          </button>
        </div>
      </div>

      {/* Synchronized Vietnamese Subtitle Overlay with Character Voice Badge */}
      {activeDialogue && (() => {
        const speakerProfile = VOICE_PROFILES[resolveVoiceCharacter(activeDialogue.speaker)];
        const isCurrentlyVoicing =
          voiceEnabled && !muted && speakingKey === speakerProfile.key;
        return (
          <div
            className={`pointer-events-none absolute inset-x-4 z-20 mx-auto max-w-3xl text-center transition-all ${
              dockCollapsed ? 'bottom-16' : 'bottom-56 sm:bottom-52'
            }`}
          >
            <div
              className="inline-block rounded-2xl border bg-[#040814]/92 px-5 py-3 shadow-2xl"
              style={{
                borderColor: isCurrentlyVoicing
                  ? speakerProfile.accentHex
                  : 'rgba(255,255,255,0.16)',
              }}
            >
              <div className="flex items-center justify-center gap-2">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: speakerProfile.accentHex }}
                />
                <p
                  className="text-[11px] font-bold tracking-wider"
                  style={{ color: speakerProfile.accentHex }}
                >
                  {activeDialogue.speaker}
                </p>
                {isCurrentlyVoicing && (
                  <span
                    className="inline-flex items-end gap-0.5 h-3"
                    aria-label="Đang lồng tiếng"
                  >
                    <span
                      className="w-0.5 h-2 rounded-full"
                      style={{ backgroundColor: speakerProfile.accentHex }}
                    />
                    <span
                      className="w-0.5 h-3 rounded-full"
                      style={{ backgroundColor: speakerProfile.accentHex }}
                    />
                    <span
                      className="w-0.5 h-1.5 rounded-full"
                      style={{ backgroundColor: speakerProfile.accentHex }}
                    />
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-medium leading-snug text-white sm:text-base">
                {activeDialogue.text}
              </p>
            </div>
          </div>
        );
      })()}

      {/* Collapsible Bottom Cinema Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center p-3 sm:p-4">
        {dockCollapsed ? (
          <button
            type="button"
            onClick={() => setDockCollapsed(false)}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-white/20 bg-[#050916]/92 px-4 py-2 text-xs font-semibold text-[#EAF6FF] shadow-lg hover:border-[#00F5FF]/60"
          >
            <ChevronUp className="h-4 w-4 text-[#00F5FF]" />
            <span>Hiện thanh điều khiển phim 3D</span>
          </button>
        ) : (
          <div className="pointer-events-auto w-full max-w-6xl space-y-2.5 rounded-2xl border border-white/15 bg-[#050916]/92 p-3.5 shadow-2xl">
            {/* Chapter Pills Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {MOVIE_3D_CHAPTERS.map((ch) => {
                const active = ch.index === currentChapter.index;
                return (
                  <button
                    key={ch.index}
                    type="button"
                    onClick={() => handleJumpChapter(ch.startSec)}
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#00F5FF] bg-[#00F5FF]/20 text-[#00F5FF]'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {String(ch.index + 1).padStart(2, '0')}. {ch.title}
                  </button>
                );
              })}
            </div>

            {/* Scrubber */}
            <input
              type="range"
              min={0}
              max={MOVIE_3D_TOTAL_DURATION}
              step={0.1}
              value={Math.min(uiTime, MOVIE_3D_TOTAL_DURATION)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Thanh tua phim hoạt hình 3D"
              className="nexus-slider w-full"
            />

            {/* Single Auto-Playing YouTube Music Strip */}
            <form
              onSubmit={(e) => void handlePlayYoutube(e)}
              className="rounded-xl border border-[#FF2DAA]/25 bg-[#080f22]/90 px-2.5 py-1.5"
            >
              <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <label
                  htmlFor="movie-3d-youtube-input"
                  className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-[#EAF6FF]"
                >
                  <Youtube className="h-3.5 w-3.5 text-[#FF2DAA]" />
                  <span className="whitespace-nowrap">Nhạc YouTube</span>
                </label>

                <div className="relative min-w-[180px] flex-1">
                  <input
                    id="movie-3d-youtube-input"
                    type="text"
                    inputMode="url"
                    autoComplete="off"
                    spellCheck={false}
                    value={ytInput}
                    onChange={(e) => {
                      setYtInput(e.target.value);
                      if (ytBgm.error) ytBgm.setError(null);
                    }}
                    onPaste={(e) => {
                      const pasted = e.clipboardData?.getData('text')?.trim() ?? '';
                      if (pasted && extractYouTubeId(pasted)) {
                        e.preventDefault();
                        setYtInput(pasted);
                        ytBgm.setError(null);
                        onPlaybackStart?.();
                        audioOnRef.current = false;
                        setAudioEnabled(false);
                        film3dAudio.stop();
                        setMuted(false);
                        void ytBgm.playFromUrl(pasted);
                      }
                    }}
                    placeholder="Dán link YouTube để tự chạy nhạc nền (watch, youtu.be, shorts...)"
                    aria-label="Dán đường dẫn nhạc YouTube cho phim 3D"
                    className="w-full rounded-lg border border-white/10 bg-[#050916] py-1 pl-2.5 pr-7 text-xs text-[#EAF6FF] placeholder:text-slate-500 focus:border-[#FF2DAA]/70 focus:outline-none select-text"
                  />
                  {(ytInput || ytBgm.track) && (
                    <button
                      type="button"
                      onClick={handleClearYoutube}
                      title="Tắt và xóa link YouTube"
                      aria-label="Tắt và xóa link YouTube"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {ytBgm.track && (
                  <div
                    className="hidden max-w-[200px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#050916]/80 px-2 py-1 text-[11px] lg:flex"
                    title={`${ytBgm.track.title} — ${ytBgm.track.artist}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        ytBgm.status === 'playing'
                          ? 'animate-pulse bg-[#00F5FF]'
                          : ytBgm.status === 'loading'
                            ? 'animate-pulse bg-amber-300'
                            : ytBgm.status === 'error'
                              ? 'bg-rose-400'
                              : 'bg-slate-500'
                      }`}
                    />
                    <span className="truncate text-slate-200">{ytBgm.track.title}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={ytBgm.status === 'loading'}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-white transition whitespace-nowrap disabled:opacity-60 ${
                    ytBgm.status === 'playing' &&
                    (!ytInput.trim() || extractYouTubeId(ytInput) === ytBgm.track?.videoId)
                      ? 'bg-white/15 hover:bg-white/25'
                      : 'bg-gradient-to-r from-[#FF2DAA] to-[#A855F7] hover:brightness-110'
                  }`}
                >
                  {ytBgm.status === 'loading' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : ytBgm.status === 'playing' &&
                    (!ytInput.trim() || extractYouTubeId(ytInput) === ytBgm.track?.videoId) ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {ytBgm.status === 'loading'
                      ? 'Đang tải'
                      : ytBgm.status === 'playing' &&
                          (!ytInput.trim() || extractYouTubeId(ytInput) === ytBgm.track?.videoId)
                        ? 'Tạm dừng'
                        : 'Phát nhạc'}
                  </span>
                </button>
              </div>
              {ytBgm.error && (
                <p className="mt-1 text-[11px] leading-snug text-rose-300">{ytBgm.error}</p>
              )}
            </form>

            {/* Transport & Camera Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00F5FF] px-3.5 py-2 text-xs font-bold text-[#050510] hover:brightness-110 whitespace-nowrap"
              >
                {isPlaying ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>{isPlaying ? 'Tạm dừng' : 'Phát tiếp'}</span>
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-[#00F5FF]/50 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Xem lại</span>
              </button>

              {/* Camera Mode Switcher */}
              <div className="flex items-center rounded-xl border border-white/15 bg-[#080f22] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setCameraMode('director')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    cameraMode === 'director'
                      ? 'bg-[#e9c78c] text-[#1a150e]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Góc máy Đạo diễn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCameraMode('free')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    cameraMode === 'free'
                      ? 'bg-[#A855F7] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Tự do 3D (Xoay/Zoom)</span>
                </button>
              </div>

              {/* 4 Seasons & Tết Weather Selector */}
              <div
                className="flex items-center rounded-xl border border-white/15 bg-[#080f22] p-0.5 text-xs"
                role="group"
                aria-label="Chọn thời tiết 4 mùa và Tết"
              >
                {(
                  [
                    { id: 'auto', label: 'Tự động', Icon: Sparkles, activeClass: 'bg-[#00F5FF] text-[#050510]' },
                    { id: 'spring', label: 'Xuân', Icon: Flower2, activeClass: 'bg-[#FF9ECF] text-[#280b1c]' },
                    { id: 'summer', label: 'Hạ', Icon: Sun, activeClass: 'bg-[#FACC15] text-[#1f1602]' },
                    { id: 'fall', label: 'Thu', Icon: Leaf, activeClass: 'bg-[#FB923C] text-[#220e03]' },
                    { id: 'winter', label: 'Đông', Icon: Snowflake, activeClass: 'bg-[#BAE6FD] text-[#061c2c]' },
                    { id: 'tet', label: 'Tết', Icon: Flame, activeClass: 'bg-[#E11D48] text-[#FEF08A]' },
                  ] as const
                ).map(({ id, label, Icon, activeClass }) => {
                  const selected = seasonMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSeasonMode(id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 font-semibold whitespace-nowrap transition ${
                        selected
                          ? activeClass
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Speed Switcher */}
              <div className="hidden items-center rounded-xl border border-white/15 bg-[#080f22] p-0.5 text-[11px] sm:flex">
                {[0.75, 1, 1.5].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`rounded-lg px-2 py-1 font-mono font-semibold ${
                      speed === sp
                        ? 'bg-[#00F5FF]/25 text-[#00F5FF]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>

              {/* Sound Score + Character Voice Acting Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                    voiceEnabled && !muted
                      ? 'border-[#ff9ecf]/70 bg-[#ff9ecf]/20 text-[#ffd3e8]'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30'
                  }`}
                >
                  {voiceEnabled && !muted ? (
                    <Mic className="h-3.5 w-3.5" />
                  ) : (
                    <MicOff className="h-3.5 w-3.5" />
                  )}
                  <span>{voiceEnabled ? 'Lồng tiếng: Bật' : 'Lồng tiếng 3D'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                    audioEnabled && !muted
                      ? 'border-[#00F5FF]/60 bg-[#00F5FF]/15 text-[#00F5FF]'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30'
                  }`}
                >
                  {audioEnabled && !muted ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span>{audioEnabled ? 'Nhạc phim: Bật' : 'Nhạc phim'}</span>
                </button>
                {(audioEnabled || voiceEnabled || ytBgm.track !== null) && (
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      setMuted(false);
                      setVolume(Number(e.target.value));
                    }}
                    aria-label="Âm lượng phim và lồng tiếng 3D"
                    className="nexus-slider hidden w-16 md:block"
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => setSubtitlesEnabled((s) => !s)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  subtitlesEnabled
                    ? 'border-[#e9c78c]/55 bg-[#e9c78c]/15 text-[#e9c78c]'
                    : 'border-white/15 bg-white/5 text-slate-400'
                }`}
              >
                <Subtitles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Phụ đề</span>
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
                  className="rounded-xl border border-white/15 bg-white/5 p-2 text-slate-200 hover:border-[#00F5FF]/50"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDockCollapsed(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-semibold text-slate-300 hover:border-white/30"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Thu gọn</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
