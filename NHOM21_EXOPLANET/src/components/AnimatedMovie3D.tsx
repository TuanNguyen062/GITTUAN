import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Building2,
  Bus,
  Camera,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  Clock,
  Cloud,
  Disc3,
  Download,
  Flame,
  Flower2,
  Footprints,
  Leaf,
  List,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Plane,
  Play,
  RotateCcw,
  Ship,
  Snowflake,
  Sparkles,
  Subtitles,
  Sun,
  TrainFront,
  Users,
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
import { ChatterScene, pickNextChatterScene } from '../services/everydayChatter';
import { AIRPORT_CAMERA_PRESET } from '../services/nexus3dAirport';
import { METROPOLIS_OVERVIEW_PRESET } from '../services/nexus3dGreaterMetropolis';
import { SKY_ISLANDS_PRESET } from '../services/nexus3dSkyIslands';
import {
  CityFleetCategory,
  CityFleetEntry,
  PLAYER_SPAWN_SPOTS,
  PlayerControlMode,
  PlayerController,
  PlayerInputState,
  PlayerSpawnSpot,
  PlayerTelemetry,
  collectCityFleet,
  createPlayerController,
} from '../services/nexus3dPlayerControl';
import { formatTimecodeExact } from '../services/filmDb';
import { useYouTubeBgm } from '../hooks/useYouTubeBgm';
import { extractYouTubeId } from '../services/youtubeApi';
import {
  RealWorldEventState,
  getRealWorldEventState,
} from '../services/realtimeEvents';
import {
  LAST_BUS_DURATION_SEC,
  LAST_BUS_SCENES,
  LAST_BUS_SUBTITLES,
} from '../services/nexusLastBusFilm';
import { LastBusAudioEngine } from '../services/nexusLastBusAudio';
import {
  MIRROR_MOVIE_META,
  MIRROR_VOICE_CUES,
  MovieTimeline,
  getMirrorCutIndex,
} from '../services/nexusMirrorFilm';
import { MirrorMidnightAudioEngine } from '../services/nexusMirrorAudio';
import {
  RIVER_MOVIE_META,
  RIVER_VOICE_CUES,
  getRiverCutIndex,
} from '../services/nexusRiverFilm';
import { RiverWispAudioEngine } from '../services/nexusRiverAudio';

const LAST_BUS_CUT_POINTS = [0, 10, 20, 23.2, 30, 35, 40, 50];

function getLastBusCutIndex(t: number): number {
  let idx = 0;
  for (let i = 0; i < LAST_BUS_CUT_POINTS.length; i++) {
    if (t >= LAST_BUS_CUT_POINTS[i]) idx = i;
  }
  return idx;
}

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
  const [playerMode, setPlayerMode] = useState<PlayerControlMode>('off');
  const [fleetList, setFleetList] = useState<CityFleetEntry[]>([]);
  const [fleetOpen, setFleetOpen] = useState(false);
  const [fleetFilter, setFleetFilter] = useState<'all' | 'air' | 'bus' | 'car' | 'transit'>('all');
  const [playerTelemetry, setPlayerTelemetry] = useState<PlayerTelemetry>({
    mode: 'off',
    autopilot: false,
    insideView: false,
    speedKmh: 0,
    altitudeM: 0,
    zoneLabel: 'Trung tâm NEXUS',
    vehicleLabel: '',
    vehicleCategory: 'walk',
    ridingRealVehicle: false,
    activeFleetId: null,
  });
  const [seasonMode, setSeasonMode] = useState<SeasonMode>('realtime');
  const [realEvent, setRealEvent] = useState<RealWorldEventState>(() =>
    getRealWorldEventState()
  );
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [chatterEnabled, setChatterEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('nexus_movie3d_chatter_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [chatterCaption, setChatterCaption] = useState<{
    speaker: string;
    text: string;
    district: string;
    accent: string;
  } | null>(null);
  const chatterLastIdRef = useRef('');
  const activeChatterSceneRef = useRef<ChatterScene | null>(null);
  const [speakingKey, setSpeakingKey] = useState<VoiceCharacterKey | null>(null);
  const [volume, setVolume] = useState(75);
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [filmMode, setFilmMode] = useState<'nexus' | 'last_bus' | 'mirror_02' | 'river_03'>('nexus');
  const [lastBusUiTime, setLastBusUiTime] = useState(0);
  const [mirrorUiTime, setMirrorUiTime] = useState(0);
  const [riverUiTime, setRiverUiTime] = useState(0);
  const [isExporting1080p, setIsExporting1080p] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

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
  const playerModeRef = useRef<PlayerControlMode>('off');
  const playerCtrlRef = useRef<PlayerController | null>(null);
  const fleetRef = useRef<CityFleetEntry[]>([]);
  const fleetIdxRef = useRef<number>(-1);
  const playerInputRef = useRef<PlayerInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
    boost: false,
    brake: false,
  });
  const cameraJumpRef = useRef<{
    pos: [number, number, number];
    target: [number, number, number];
  } | null>(null);
  const seasonModeRef = useRef<SeasonMode>('realtime');
  const realEventRef = useRef<RealWorldEventState>(realEvent);
  const audioOnRef = useRef(false);
  const voiceOnRef = useRef(false);
  const speakingKeyRef = useRef<VoiceCharacterKey | null>(null);
  const lastSpokenCueIdxRef = useRef(-1);
  const lastChapterRef = useRef(-1);
  const filmModeRef = useRef<'nexus' | 'last_bus' | 'mirror_02' | 'river_03'>('nexus');
  const lastBusTimeRef = useRef(0);
  const lastBusPrevCutRef = useRef(-1);
  const lastBusAudioRef = useRef<LastBusAudioEngine | null>(null);
  const mirrorTimelineRef = useRef<MovieTimeline>(new MovieTimeline(MIRROR_MOVIE_META));
  const mirrorPrevCutRef = useRef(-1);
  const mirrorLastCrowdRef = useRef(-1);
  const mirrorAudioRef = useRef<MirrorMidnightAudioEngine | null>(null);
  const riverTimelineRef = useRef<MovieTimeline>(new MovieTimeline(RIVER_MOVIE_META));
  const riverPrevCutRef = useRef(-1);
  const riverLastCrowdRef = useRef(-1);
  const riverAudioRef = useRef<RiverWispAudioEngine | null>(null);
  const lastBusBlackoutDivRef = useRef<HTMLDivElement | null>(null);
  const lastBusFlashDivRef = useRef<HTMLDivElement | null>(null);
  const mutedRef = useRef(false);
  const volumeRef = useRef(75);
  const sceneApiRef = useRef<{
    movieCtrl: ReturnType<typeof buildNexus3DMovieScene>;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    renderer: THREE.WebGLRenderer;
    host: HTMLDivElement;
    isSoftwareGl: boolean;
  } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const exportChunksRef = useRef<Blob[]>([]);
  const isExportingRef = useRef(false);

  playRef.current = isPlaying;
  speedRef.current = speed;
  camModeRef.current = cameraMode;
  seasonModeRef.current = seasonMode;
  realEventRef.current = realEvent;
  filmModeRef.current = filmMode;
  audioOnRef.current = audioEnabled;
  voiceOnRef.current = voiceEnabled;
  mutedRef.current = muted;
  volumeRef.current = volume;

  // Keep real-world date, hour, day/night & holiday events ticking live every second
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = getRealWorldEventState();
      realEventRef.current = next;
      setRealEvent(next);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentChapter = useMemo(() => {
    return (
      MOVIE_3D_CHAPTERS.find(
        (ch) => uiTime >= ch.startSec && uiTime < ch.endSec
      ) ?? MOVIE_3D_CHAPTERS[MOVIE_3D_CHAPTERS.length - 1]
    );
  }, [uiTime]);

  const activeSeason = useMemo(
    () => resolveActiveSeason(uiTime, seasonMode, realEvent),
    [uiTime, seasonMode, realEvent]
  );

  const activeSeasonInfo = SEASON_METADATA[activeSeason];

  const activeDialogue = useMemo(() => {
    if (!subtitlesEnabled || filmMode !== 'nexus') return null;
    return (
      MOVIE_3D_DIALOGUES.find(
        (d) => uiTime >= d.startSec && uiTime <= d.endSec
      ) ?? null
    );
  }, [subtitlesEnabled, uiTime, filmMode]);

  const currentLastBusScene = useMemo(() => {
    return (
      LAST_BUS_SCENES.find(
        (sc) => lastBusUiTime >= sc.startSec && lastBusUiTime < sc.endSec
      ) ?? LAST_BUS_SCENES[LAST_BUS_SCENES.length - 1]
    );
  }, [lastBusUiTime]);

  const activeLastBusSubtitle = useMemo(() => {
    if (!subtitlesEnabled || filmMode !== 'last_bus') return null;
    return (
      LAST_BUS_SUBTITLES.find(
        (s) => lastBusUiTime >= s.startSec && lastBusUiTime <= s.endSec
      ) ?? null
    );
  }, [subtitlesEnabled, filmMode, lastBusUiTime]);

  const currentMirrorScene = useMemo(() => {
    return (
      MIRROR_MOVIE_META.scenes.find(
        (sc) => mirrorUiTime >= sc.start && mirrorUiTime < sc.end
      ) ?? MIRROR_MOVIE_META.scenes[MIRROR_MOVIE_META.scenes.length - 1]
    );
  }, [mirrorUiTime]);

  const activeMirrorSubtitle = useMemo(() => {
    if (!subtitlesEnabled || filmMode !== 'mirror_02') return null;
    return (
      MIRROR_VOICE_CUES.find(
        (c) => mirrorUiTime >= c.startSec && mirrorUiTime <= c.endSec
      ) ?? null
    );
  }, [subtitlesEnabled, filmMode, mirrorUiTime]);

  const currentRiverScene = useMemo(() => {
    return (
      RIVER_MOVIE_META.scenes.find(
        (sc) => riverUiTime >= sc.start && riverUiTime < sc.end
      ) ?? RIVER_MOVIE_META.scenes[RIVER_MOVIE_META.scenes.length - 1]
    );
  }, [riverUiTime]);

  const activeRiverSubtitle = useMemo(() => {
    if (!subtitlesEnabled || filmMode !== 'river_03') return null;
    return (
      RIVER_VOICE_CUES.find(
        (c) => riverUiTime >= c.startSec && riverUiTime <= c.endSec
      ) ?? null
    );
  }, [subtitlesEnabled, filmMode, riverUiTime]);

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
    film3dVoiceActing.setCueListener((cue) => {
      if (!cue || cue.channel !== 'chatter') {
        if (!cue) setChatterCaption(null);
        return;
      }
      const sc = activeChatterSceneRef.current;
      setChatterCaption({
        speaker: cue.label || cue.speaker,
        text: cue.text,
        district: sc?.district ?? 'Thành phố NEXUS',
        accent: sc?.accent ?? '#34d399',
      });
    });
    return () => {
      film3dVoiceActing.setSpeakingListener(null);
      film3dVoiceActing.setCueListener(null);
      film3dVoiceActing.stop();
      film3dAudio.setDucking(false);
    };
  }, []);

  useEffect(() => {
    film3dVoiceActing.setChannelEnabled('chatter', chatterEnabled && !muted);
  }, [chatterEnabled, muted]);

  const playCityChatter = useCallback(
    (forceNow = false) => {
      if (!chatterEnabled || muted) return;
      if (!forceNow && film3dVoiceActing.isBusy()) return;
      const resolvedSeason = resolveActiveSeason(
        uiTime,
        seasonModeRef.current,
        realEventRef.current
      );
      const scene = pickNextChatterScene({
        scope: 'city',
        season: resolvedSeason,
        isNight: realEventRef.current.dayPhase === 'night',
        lastId: chatterLastIdRef.current,
        includeSeasonal: Math.random() < 0.25,
      });
      chatterLastIdRef.current = scene.id;
      activeChatterSceneRef.current = scene;
      const lines = scene.lines.map((l) => ({
        speaker: l.speaker,
        text: l.text,
        label: l.speakerLabel,
      }));
      if (forceNow) {
        film3dVoiceActing.speakSequenceOnChannel('chatter', lines, 380);
      } else {
        film3dVoiceActing.queueIfIdleOnChannel('chatter', lines, 420);
      }
    },
    [chatterEnabled, muted, uiTime]
  );

  useEffect(() => {
    if (!chatterEnabled || muted || filmMode !== 'nexus') return;
    const t = window.setTimeout(() => playCityChatter(false), 7500);
    const id = window.setInterval(() => playCityChatter(false), 14500);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, [chatterEnabled, muted, filmMode, playCityChatter]);

  const handleToggleChatter = useCallback(() => {
    setChatterEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('nexus_movie3d_chatter_enabled', String(next));
      } catch {
        // ignore storage errors
      }
      film3dVoiceActing.setChannelEnabled('chatter', next && !muted);
      if (!next) {
        setChatterCaption(null);
        film3dVoiceActing.stopChannel('chatter');
      }
      return next;
    });
  }, [muted]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const unlockAndStart = () => {
      if (mutedRef.current) return;
      if (filmModeRef.current === 'nexus') {
        if (audioOnRef.current) {
          film3dAudio.start(currentChapter.mood);
        }
        if (voiceOnRef.current) {
          film3dVoiceActing.setEnabled(true);
          film3dVoiceActing.setMuted(false);
        }
      }
    };

    unlockAndStart();
    window.addEventListener('pointerdown', unlockAndStart, { once: true });
    window.addEventListener('keydown', unlockAndStart, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAndStart);
      window.removeEventListener('keydown', unlockAndStart);
    };
  }, [currentChapter.mood]);

  useEffect(() => {
    film3dAudio.setVolume(volume / 100);
    film3dAudio.setMuted(muted);
    film3dVoiceActing.setVolume(Math.min(1, (volume / 100) * 1.15));
    film3dVoiceActing.setMuted(muted);
    lastBusAudioRef.current?.setVolume(volume / 100);
    lastBusAudioRef.current?.setMuted(muted);
    mirrorAudioRef.current?.setVolume(volume / 100);
    mirrorAudioRef.current?.setMuted(muted);
    riverAudioRef.current?.setVolume(volume / 100);
    riverAudioRef.current?.setMuted(muted);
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

    const camera = new THREE.PerspectiveCamera(48, width / height, 1.5, 1850);
    camera.position.set(76, 42, 98);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5;
    controls.maxDistance = 600;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 8, -10);
    controls.update();

    // If viewer drags mouse/touch manually, switch cleanly to free 3D exploration mode
    const handleControlsStart = () => {
      cameraJumpRef.current = null;
      if (camModeRef.current === 'director') {
        camModeRef.current = 'free';
        setCameraMode('free');
      }
    };
    controls.addEventListener('start', handleControlsStart);

    const movieCtrl = buildNexus3DMovieScene(scene, renderer, isSoftwareGl);
    const playerCtrl = createPlayerController();
    scene.add(playerCtrl.root);
    playerCtrlRef.current = playerCtrl;
    const discoveredFleet = collectCityFleet(scene);
    fleetRef.current = discoveredFleet;
    fleetIdxRef.current = -1;
    setFleetList(discoveredFleet);
    const lastBusAudio = new LastBusAudioEngine();
    lastBusAudio.setVolume(volumeRef.current / 100);
    lastBusAudio.setMuted(mutedRef.current);
    lastBusAudioRef.current = lastBusAudio;
    const mirrorAudio = new MirrorMidnightAudioEngine();
    mirrorAudio.setVolume(volumeRef.current / 100);
    mirrorAudio.setMuted(mutedRef.current);
    mirrorAudioRef.current = mirrorAudio;
    const riverAudio = new RiverWispAudioEngine();
    riverAudio.setVolume(volumeRef.current / 100);
    riverAudio.setMuted(mutedRef.current);
    riverAudioRef.current = riverAudio;
    sceneApiRef.current = {
      movieCtrl,
      camera,
      controls,
      renderer,
      host,
      isSoftwareGl,
    };

    // Keyboard controls for Walk / Drive Car / Drive Bus / Fly Plane (skipped while typing in inputs)
    const applyKey = (e: KeyboardEvent, down: boolean) => {
      if (filmModeRef.current !== 'nexus') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const code = e.code;
      if (down && code === 'Escape' && playerModeRef.current !== 'off') {
        playerModeRef.current = 'off';
        playerCtrl.setMode('off');
        setPlayerMode('off');
        return;
      }
      // Instant 1-4 vehicle switching (works both when driving and from overview)
      if (down && (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4')) {
        const next: PlayerControlMode =
          code === 'Digit1' ? 'walk' : code === 'Digit2' ? 'car' : code === 'Digit3' ? 'bus' : 'plane';
        if (playerModeRef.current === 'off') {
          playerCtrl.setMode(next, next === 'plane' ? 'airport' : 'city', next !== 'walk');
        } else {
          playerCtrl.switchVehicleKeepingPosition(next);
        }
        fleetIdxRef.current = -1;
        playerModeRef.current = next;
        camModeRef.current = 'free';
        cameraJumpRef.current = null;
        setCameraMode('free');
        setPlayerMode(next);
        setPlayerTelemetry(playerCtrl.getTelemetry());
        return;
      }
      // Instant Cycle Prev/Next through EVERY vehicle & airplane in the city (Tab / ] / [)
      if (down && (code === 'Tab' || code === 'BracketRight' || code === 'BracketLeft')) {
        const list = fleetRef.current;
        if (list.length > 0) {
          e.preventDefault();
          const delta = code === 'BracketLeft' ? -1 : 1;
          const nextIdx = (fleetIdxRef.current + delta + list.length) % list.length;
          fleetIdxRef.current = nextIdx;
          const entry = list[nextIdx];
          playerCtrl.boardFleetEntry(entry);
          playerModeRef.current = entry.controlKind;
          camModeRef.current = 'free';
          cameraJumpRef.current = null;
          setCameraMode('free');
          setPlayerMode(entry.controlKind);
          setPlayerTelemetry(playerCtrl.getTelemetry());
        }
        return;
      }
      if (playerModeRef.current === 'off') return;
      if (down && code === 'KeyT' && playerModeRef.current !== 'walk') {
        const cur = playerCtrl.getTelemetry();
        const nextAuto = !cur.autopilot;
        playerCtrl.setAutopilot(nextAuto);
        setPlayerTelemetry((prev) => ({ ...prev, autopilot: nextAuto }));
        return;
      }
      if (down && code === 'KeyV' && playerModeRef.current !== 'walk') {
        const cur = playerCtrl.getTelemetry();
        const nextView = !cur.insideView;
        playerCtrl.setInsideView(nextView);
        setPlayerTelemetry((prev) => ({ ...prev, insideView: nextView }));
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      const inp = playerInputRef.current;
      if (code === 'KeyW' || code === 'ArrowUp') inp.forward = down;
      if (code === 'KeyS' || code === 'ArrowDown') inp.backward = down;
      if (code === 'KeyA' || code === 'ArrowLeft') inp.left = down;
      if (code === 'KeyD' || code === 'ArrowRight') inp.right = down;
      if (code === 'KeyE' || code === 'KeyQ' || code === 'KeyR') inp.up = down;
      if (code === 'KeyC' || code === 'KeyF') inp.down = down;
      if (code === 'ShiftLeft' || code === 'ShiftRight') inp.boost = down;
      if (code === 'Space') inp.brake = down;
    };
    const onKeyDown = (e: KeyboardEvent) => applyKey(e, true);
    const onKeyUp = (e: KeyboardEvent) => applyKey(e, false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Click directly on ANY 3D car, bus, airplane, helicopter, blimp, train, ship, fire truck, police car!
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const worldPosTmp = new THREE.Vector3();
    const worldDirTmp = new THREE.Vector3();
    const instMatTmp = new THREE.Matrix4();
    const instScaleTmp = new THREE.Vector3();
    const instQuatTmp = new THREE.Quaternion();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (filmModeRef.current !== 'nexus') return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return; // ignore orbit drags
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (let i = 0; i < Math.min(hits.length, 24); i++) {
        const hit = hits[i];
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (obj.userData?.isPlayerControllerRoot) {
            obj = null;
            break;
          }
          const rawKind = obj.userData?.nexusVehicle as
            | 'car'
            | 'bus'
            | 'plane'
            | 'instanced_traffic'
            | undefined;
          if (
            rawKind &&
            obj instanceof THREE.InstancedMesh &&
            hit.instanceId !== undefined &&
            (rawKind === 'instanced_traffic' || rawKind === 'car')
          ) {
            const instId = hit.instanceId;
            obj.getMatrixAt(instId, instMatTmp);
            instMatTmp.premultiply(obj.matrixWorld);
            instMatTmp.decompose(worldPosTmp, instQuatTmp, instScaleTmp);
            const isBusFlags = obj.userData?.isBusFlags as boolean[] | undefined;
            const colors = obj.userData?.nexusColors as number[] | undefined;
            const yaws = obj.userData?.nexusYaws as number[] | undefined;
            const isMoving = Boolean(obj.userData?.nexusMoving);
            const prefix = (obj.userData?.nexusLabelPrefix as string | undefined) || 'Xe';
            const kind: 'car' | 'bus' =
              rawKind === 'instanced_traffic' && isBusFlags?.[instId] ? 'bus' : 'car';
            const colorHex = colors?.[instId];
            let yaw = yaws?.[instId];
            if (yaw === undefined) {
              worldDirTmp.set(0, 0, 1).applyQuaternion(instQuatTmp);
              yaw =
                instScaleTmp.x > instScaleTmp.z * 1.15
                  ? Math.PI / 2
                  : Math.atan2(worldDirTmp.x, worldDirTmp.z);
            }
            const entry: CityFleetEntry = {
              id: `click_inst_${obj.id}_${instId}`,
              label: kind === 'bus' ? `Xe buýt đại lộ #${instId + 1}` : `${prefix} #${instId + 1}`,
              category: kind,
              controlKind: kind,
              isMoving,
              colorHex,
              instanced: { mesh: obj, instanceId: instId, yaw },
            };
            const existingIdx = fleetRef.current.findIndex(
              (f) => f.instanced?.mesh === obj && f.instanced?.instanceId === instId
            );
            if (existingIdx >= 0) fleetIdxRef.current = existingIdx;
            playerCtrl.boardFleetEntry(entry);
            playerModeRef.current = kind;
            camModeRef.current = 'free';
            cameraJumpRef.current = null;
            setCameraMode('free');
            setPlayerMode(kind);
            setPlayerTelemetry(playerCtrl.getTelemetry());
            return;
          }
          if (rawKind === 'car' || rawKind === 'bus' || rawKind === 'plane') {
            const existingIdx = fleetRef.current.findIndex((f) => f.object === obj);
            if (existingIdx >= 0) {
              fleetIdxRef.current = existingIdx;
              const entry = fleetRef.current[existingIdx];
              playerCtrl.boardFleetEntry(entry);
              playerModeRef.current = entry.controlKind;
              setPlayerMode(entry.controlKind);
            } else {
              const cat = (obj.userData?.nexusCategory as CityFleetCategory | undefined) || rawKind;
              const entry: CityFleetEntry = {
                id: `obj_${obj.id}`,
                label: (obj.userData?.nexusLabel as string | undefined) || (
                  rawKind === 'plane' ? 'Máy bay NEXUS' : rawKind === 'bus' ? 'Xe buýt thành phố' : 'Ô tô thành phố'
                ),
                category: cat,
                controlKind: rawKind,
                isMoving: Boolean(obj.userData?.nexusMoving),
                colorHex: obj.userData?.nexusColor as number | undefined,
                tailColorHex: obj.userData?.nexusTailColor as number | undefined,
                object: obj,
              };
              playerCtrl.boardFleetEntry(entry);
              playerModeRef.current = rawKind;
              setPlayerMode(rawKind);
            }
            camModeRef.current = 'free';
            cameraJumpRef.current = null;
            setCameraMode('free');
            setPlayerTelemetry(playerCtrl.getTelemetry());
            return;
          }
          obj = obj.parent;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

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

      const modeNow = filmModeRef.current;
      const isLastBus = modeNow === 'last_bus';
      const isMirror = modeNow === 'mirror_02';
      const isRiver = modeNow === 'river_03';
      const isShortFilm = isLastBus || isMirror || isRiver;
      if (playRef.current) {
        wallElapsed += dt * (isShortFilm ? 1 : speedRef.current);
        if (isLastBus) {
          let nextLb = lastBusTimeRef.current + dt;
          if (nextLb >= LAST_BUS_DURATION_SEC) {
            nextLb = LAST_BUS_DURATION_SEC;
            playRef.current = false;
            setIsPlaying(false);
            lastBusAudio.update(nextLb, false, false, false);
            if (isExportingRef.current && mediaRecorderRef.current?.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }
          lastBusTimeRef.current = nextLb;
        } else if (isMirror) {
          mirrorTimelineRef.current.playing = true;
          const sceneDef = mirrorTimelineRef.current.update(dt);
          if (sceneDef.crowd !== mirrorLastCrowdRef.current) {
            mirrorLastCrowdRef.current = sceneDef.crowd;
            movieCtrl.setCrowdVisibleCount(sceneDef.crowd);
          }
          if (!mirrorTimelineRef.current.playing) {
            playRef.current = false;
            setIsPlaying(false);
            mirrorAudio.update(mirrorTimelineRef.current.time, false, false, false, null);
            if (isExportingRef.current && mediaRecorderRef.current?.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }
        } else if (isRiver) {
          riverTimelineRef.current.playing = true;
          const sceneDef = riverTimelineRef.current.update(dt);
          if (sceneDef.crowd !== riverLastCrowdRef.current) {
            riverLastCrowdRef.current = sceneDef.crowd;
            movieCtrl.setCrowdVisibleCount(sceneDef.crowd);
          }
          if (!riverTimelineRef.current.playing) {
            playRef.current = false;
            setIsPlaying(false);
            riverAudio.update(riverTimelineRef.current.time, false, false, false, null);
            if (isExportingRef.current && mediaRecorderRef.current?.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }
        } else {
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
        }
      } else {
        mirrorTimelineRef.current.playing = false;
        riverTimelineRef.current.playing = false;
        // Subtle idle drift even when paused so hologram/lights stay alive
        wallElapsed += dt * 0.25;
      }

      if (!isShortFilm) {
        syncAudioMood(timeRef.current);
      }

      if (isMirror) {
        const mT = mirrorTimelineRef.current.time;
        movieCtrl.setMirrorAtmosphere(movieCtrl.mirrorFilm.getAtmosphere(mT));
      } else if (isRiver) {
        const rT = riverTimelineRef.current.time;
        movieCtrl.setRiverAtmosphere(movieCtrl.riverFilm.getAtmosphere(rT));
      }

      movieCtrl.update(
        timeRef.current,
        dt,
        wallElapsed,
        seasonModeRef.current,
        isShortFilm ? null : speakingKeyRef.current,
        realEventRef.current
      );

      if (isLastBus) {
        const lbT = lastBusTimeRef.current;
        movieCtrl.lastBusFilm.update(lbT, wallElapsed);
        lastBusAudio.update(
          lbT,
          playRef.current,
          audioOnRef.current && !mutedRef.current,
          voiceOnRef.current && !mutedRef.current
        );
        if (lastBusBlackoutDivRef.current) {
          lastBusBlackoutDivRef.current.style.opacity = String(
            movieCtrl.lastBusFilm.getBlackoutOpacity(lbT)
          );
        }
        if (lastBusFlashDivRef.current) {
          lastBusFlashDivRef.current.style.opacity = String(
            movieCtrl.lastBusFilm.getFlashOpacity(lbT)
          );
        }
      } else if (isMirror) {
        const mT = mirrorTimelineRef.current.time;
        movieCtrl.mirrorFilm.update(mT, wallElapsed);
        mirrorAudio.update(
          mT,
          playRef.current,
          audioOnRef.current && !mutedRef.current,
          voiceOnRef.current && !mutedRef.current,
          movieCtrl.mirrorFilm.getActiveCue(mT)
        );
        if (lastBusBlackoutDivRef.current) {
          lastBusBlackoutDivRef.current.style.opacity = String(
            movieCtrl.mirrorFilm.getBlackoutOpacity(mT)
          );
        }
        if (lastBusFlashDivRef.current) lastBusFlashDivRef.current.style.opacity = '0';
      } else if (isRiver) {
        const rT = riverTimelineRef.current.time;
        movieCtrl.riverFilm.update(rT, wallElapsed);
        riverAudio.update(
          rT,
          playRef.current,
          audioOnRef.current && !mutedRef.current,
          voiceOnRef.current && !mutedRef.current,
          movieCtrl.riverFilm.getActiveCue(rT)
        );
        if (lastBusBlackoutDivRef.current) {
          lastBusBlackoutDivRef.current.style.opacity = String(
            movieCtrl.riverFilm.getBlackoutOpacity(rT)
          );
        }
        if (lastBusFlashDivRef.current) lastBusFlashDivRef.current.style.opacity = '0';
      } else {
        if (lastBusBlackoutDivRef.current) lastBusBlackoutDivRef.current.style.opacity = '0';
        if (lastBusFlashDivRef.current) lastBusFlashDivRef.current.style.opacity = '0';
      }

      const playerActive =
        !isShortFilm &&
        playerModeRef.current !== 'off' &&
        playerCtrl.update(dt, wallElapsed, playerInputRef.current, camera, controls.target);

      if (isLastBus && camModeRef.current === 'director') {
        const lbT = lastBusTimeRef.current;
        const cutIdx = getLastBusCutIndex(lbT);
        movieCtrl.lastBusFilm.getCameraPose(lbT, desiredCamPos, desiredCamTarget);
        if (cutIdx !== lastBusPrevCutRef.current) {
          lastBusPrevCutRef.current = cutIdx;
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredCamTarget);
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 6.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 6.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 6.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredCamTarget.x, 7.2, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredCamTarget.y, 7.2, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredCamTarget.z, 7.2, dt);
        }
      } else if (isMirror && camModeRef.current === 'director') {
        const mT = mirrorTimelineRef.current.time;
        const cutIdx = getMirrorCutIndex(mT);
        movieCtrl.mirrorFilm.getCameraPose(mT, desiredCamPos, desiredCamTarget);
        if (cutIdx !== mirrorPrevCutRef.current) {
          mirrorPrevCutRef.current = cutIdx;
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredCamTarget);
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 5.2, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 5.2, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 5.2, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredCamTarget.x, 5.8, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredCamTarget.y, 5.8, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredCamTarget.z, 5.8, dt);
        }
      } else if (isRiver && camModeRef.current === 'director') {
        const rT = riverTimelineRef.current.time;
        const cutIdx = getRiverCutIndex(rT);
        movieCtrl.riverFilm.getCameraPose(rT, desiredCamPos, desiredCamTarget);
        if (cutIdx !== riverPrevCutRef.current) {
          riverPrevCutRef.current = cutIdx;
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredCamTarget);
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 4.8, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 4.8, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 4.8, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredCamTarget.x, 5.2, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredCamTarget.y, 5.2, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredCamTarget.z, 5.2, dt);
        }
      } else if (!playerActive && camModeRef.current === 'director') {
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
      } else if (!playerActive && cameraJumpRef.current) {
        const jump = cameraJumpRef.current;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, jump.pos[0], 4.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, jump.pos[1], 4.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, jump.pos[2], 4.2, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, jump.target[0], 4.6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, jump.target[1], 4.6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, jump.target[2], 4.6, dt);
        const posDistSq =
          (camera.position.x - jump.pos[0]) ** 2 +
          (camera.position.y - jump.pos[1]) ** 2 +
          (camera.position.z - jump.pos[2]) ** 2;
        const tgtDistSq =
          (controls.target.x - jump.target[0]) ** 2 +
          (controls.target.y - jump.target[1]) ** 2 +
          (controls.target.z - jump.target[2]) ** 2;
        if (posDistSq < 0.8 && tgtDistSq < 0.8) {
          cameraJumpRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (now - lastUiSyncMs > 100) {
        lastUiSyncMs = now;
        if (isLastBus) {
          setLastBusUiTime(lastBusTimeRef.current);
          if (isExportingRef.current) {
            setExportProgress(
              Math.min(100, Math.round((lastBusTimeRef.current / LAST_BUS_DURATION_SEC) * 100))
            );
          }
        } else if (isMirror) {
          setMirrorUiTime(mirrorTimelineRef.current.time);
          if (isExportingRef.current) {
            setExportProgress(
              Math.min(100, Math.round((mirrorTimelineRef.current.time / MIRROR_MOVIE_META.duration) * 100))
            );
          }
        } else if (isRiver) {
          setRiverUiTime(riverTimelineRef.current.time);
          if (isExportingRef.current) {
            setExportProgress(
              Math.min(100, Math.round((riverTimelineRef.current.time / RIVER_MOVIE_META.duration) * 100))
            );
          }
        } else {
          setUiTime(timeRef.current);
          if (playerModeRef.current !== 'off') {
            setPlayerTelemetry(playerCtrl.getTelemetry());
          }
        }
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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('start', handleControlsStart);
      controls.dispose();
      playerCtrl.dispose();
      playerCtrlRef.current = null;
      movieCtrl.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      if (mediaRecorderRef.current?.state === 'recording') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      lastBusAudio.dispose();
      lastBusAudioRef.current = null;
      mirrorAudio.dispose();
      mirrorAudioRef.current = null;
      riverAudio.dispose();
      riverAudioRef.current = null;
      sceneApiRef.current = null;
      film3dAudio.stop();
      film3dVoiceActing.stop();
    };
  }, [syncAudioMood]);

  const handleTogglePlay = () => {
    if (filmModeRef.current === 'last_bus') {
      if (!isPlaying) {
        onPlaybackStart?.();
        if (lastBusTimeRef.current >= LAST_BUS_DURATION_SEC - 0.25) {
          lastBusTimeRef.current = 0;
          setLastBusUiTime(0);
          lastBusPrevCutRef.current = -1;
        }
        setIsPlaying(true);
      } else {
        setIsPlaying(false);
        lastBusAudioRef.current?.update(lastBusTimeRef.current, false, false, false);
      }
      return;
    }
    if (filmModeRef.current === 'mirror_02') {
      if (!isPlaying) {
        onPlaybackStart?.();
        mirrorTimelineRef.current.play();
        setMirrorUiTime(mirrorTimelineRef.current.time);
        setIsPlaying(true);
      } else {
        mirrorTimelineRef.current.pause();
        setIsPlaying(false);
        mirrorAudioRef.current?.update(mirrorTimelineRef.current.time, false, false, false, null);
      }
      return;
    }
    if (filmModeRef.current === 'river_03') {
      if (!isPlaying) {
        onPlaybackStart?.();
        riverTimelineRef.current.play();
        setRiverUiTime(riverTimelineRef.current.time);
        setIsPlaying(true);
      } else {
        riverTimelineRef.current.pause();
        setIsPlaying(false);
        riverAudioRef.current?.update(riverTimelineRef.current.time, false, false, false, null);
      }
      return;
    }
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
      mutedRef.current = false;
      setVoiceEnabled(true);
      setMuted(false);
      film3dVoiceActing.setEnabled(true);
      film3dVoiceActing.setMuted(false);
      film3dVoiceActing.setVolume(Math.min(1, (volume / 100) * 1.15));
      film3dVoiceActing.setSpeed(speed);
      lastSpokenCueIdxRef.current = -1;
      if (filmModeRef.current === 'last_bus') {
        lastBusAudioRef.current?.setMuted(false);
        lastBusAudioRef.current?.unlockVoice();
        lastBusAudioRef.current?.clearLastSpoken();
        return;
      }
      if (filmModeRef.current === 'mirror_02') {
        mirrorAudioRef.current?.setMuted(false);
        mirrorAudioRef.current?.unlockVoice();
        mirrorAudioRef.current?.clearLastSpoken();
        return;
      }
      if (filmModeRef.current === 'river_03') {
        riverAudioRef.current?.setMuted(false);
        riverAudioRef.current?.unlockVoice();
        riverAudioRef.current?.clearLastSpoken();
        return;
      }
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
      lastBusAudioRef.current?.stopVoice();
      mirrorAudioRef.current?.stopVoice();
      riverAudioRef.current?.stopVoice();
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

  const filteredFleet = useMemo(() => {
    if (fleetFilter === 'all') return fleetList;
    if (fleetFilter === 'air') {
      return fleetList.filter(
        (f) => f.category === 'plane' || f.category === 'heli' || f.category === 'blimp'
      );
    }
    if (fleetFilter === 'transit') {
      return fleetList.filter((f) => f.category === 'train' || f.category === 'ship');
    }
    return fleetList.filter((f) => f.category === fleetFilter);
  }, [fleetList, fleetFilter]);

  const handleBoardFleetEntry = useCallback((entry: CityFleetEntry) => {
    const ctrl = playerCtrlRef.current;
    if (!ctrl) return;
    const idx = fleetRef.current.findIndex((f) => f.id === entry.id);
    fleetIdxRef.current = idx;
    ctrl.boardFleetEntry(entry);
    playerModeRef.current = entry.controlKind;
    camModeRef.current = 'free';
    cameraJumpRef.current = null;
    setCameraMode('free');
    setPlayerMode(entry.controlKind);
    setPlayerTelemetry(ctrl.getTelemetry());
  }, []);

  const handleCycleFleet = useCallback(
    (delta: number) => {
      const list = filteredFleet.length > 0 ? filteredFleet : fleetRef.current;
      if (list.length === 0) return;
      const curId = playerCtrlRef.current?.getTelemetry().activeFleetId;
      const curIdx = curId ? list.findIndex((f) => f.id === curId) : -1;
      const nextIdx = (curIdx + delta + list.length) % list.length;
      handleBoardFleetEntry(list[nextIdx]);
    },
    [filteredFleet, handleBoardFleetEntry]
  );

  const handleSwitchFilmMode = (nextMode: 'nexus' | 'last_bus' | 'mirror_02' | 'river_03') => {
    const api = sceneApiRef.current;
    if (nextMode === filmModeRef.current) return;

    if (isExportingRef.current && mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setExportNotice(null);

    // Cleanly stop previous short-film audio & overlays
    lastBusAudioRef.current?.update(0, false, false, false);
    mirrorAudioRef.current?.update(0, false, false, false, null);
    mirrorTimelineRef.current.pause();
    riverAudioRef.current?.update(0, false, false, false, null);
    riverTimelineRef.current.pause();
    if (lastBusBlackoutDivRef.current) lastBusBlackoutDivRef.current.style.opacity = '0';
    if (lastBusFlashDivRef.current) lastBusFlashDivRef.current.style.opacity = '0';

    if (nextMode === 'last_bus' || nextMode === 'mirror_02' || nextMode === 'river_03') {
      onPlaybackStart?.();
      film3dAudio.stop();
      film3dVoiceActing.stop();
      ytBgm.pause();
      setChatterCaption(null);
      playerModeRef.current = 'off';
      playerCtrlRef.current?.setMode('off');
      setPlayerMode('off');
      setFleetOpen(false);
      cameraJumpRef.current = null;

      filmModeRef.current = nextMode;
      setFilmMode(nextMode);
      camModeRef.current = 'director';
      setCameraMode('director');
      playRef.current = true;
      mutedRef.current = false;
      audioOnRef.current = true;
      voiceOnRef.current = true;
      setIsPlaying(true);
      setMuted(false);
      setAudioEnabled(true);
      setVoiceEnabled(true);
      film3dVoiceActing.setEnabled(true);
      film3dVoiceActing.setMuted(false);
      film3dVoiceActing.setVolume(Math.min(1, (volumeRef.current / 100) * 1.15));
      lastBusAudioRef.current?.setMuted(false);
      mirrorAudioRef.current?.setMuted(false);
      riverAudioRef.current?.setMuted(false);
      if (nextMode === 'last_bus') {
        lastBusAudioRef.current?.clearLastSpoken();
        lastBusAudioRef.current?.unlockVoice();
      } else if (nextMode === 'mirror_02') {
        mirrorAudioRef.current?.clearLastSpoken();
        mirrorAudioRef.current?.unlockVoice();
      } else {
        riverAudioRef.current?.clearLastSpoken();
        riverAudioRef.current?.unlockVoice();
      }

      if (nextMode === 'last_bus') {
        lastBusTimeRef.current = 0;
        setLastBusUiTime(0);
        lastBusPrevCutRef.current = -1;
        if (api) {
          api.movieCtrl.setMirrorHorrorOverride(false);
          api.movieCtrl.setRiverHorrorOverride(false);
          api.movieCtrl.setMidnightHorrorOverride(true);
          api.camera.near = 0.2;
          api.camera.updateProjectionMatrix();
          api.controls.minDistance = 0.6;
          api.movieCtrl.lastBusFilm.update(0, 0);
          const p = new THREE.Vector3();
          const t = new THREE.Vector3();
          api.movieCtrl.lastBusFilm.getCameraPose(0, p, t);
          api.camera.position.copy(p);
          api.controls.target.copy(t);
          api.controls.update();
          lastBusPrevCutRef.current = 0;
        }
      } else if (nextMode === 'mirror_02') {
        mirrorTimelineRef.current.reset();
        mirrorTimelineRef.current.play();
        mirrorAudioRef.current?.resetTriggers();
        setMirrorUiTime(0);
        mirrorPrevCutRef.current = -1;
        mirrorLastCrowdRef.current = -1;
        if (api) {
          api.movieCtrl.setMidnightHorrorOverride(false);
          api.movieCtrl.setRiverHorrorOverride(false);
          api.movieCtrl.setMirrorHorrorOverride(true);
          api.movieCtrl.setMirrorAtmosphere(api.movieCtrl.mirrorFilm.getAtmosphere(0));
          api.movieCtrl.setCrowdVisibleCount(MIRROR_MOVIE_META.scenes[0].crowd);
          mirrorLastCrowdRef.current = MIRROR_MOVIE_META.scenes[0].crowd;
          api.camera.near = 0.2;
          api.camera.updateProjectionMatrix();
          api.controls.minDistance = 0.6;
          api.movieCtrl.mirrorFilm.update(0, 0);
          const p = new THREE.Vector3();
          const t = new THREE.Vector3();
          api.movieCtrl.mirrorFilm.getCameraPose(0, p, t);
          api.camera.position.copy(p);
          api.controls.target.copy(t);
          api.controls.update();
          mirrorPrevCutRef.current = 0;
        }
      } else {
        riverTimelineRef.current.reset();
        riverTimelineRef.current.play();
        riverAudioRef.current?.resetTriggers();
        setRiverUiTime(0);
        riverPrevCutRef.current = -1;
        riverLastCrowdRef.current = -1;
        if (api) {
          api.movieCtrl.setMidnightHorrorOverride(false);
          api.movieCtrl.setMirrorHorrorOverride(false);
          api.movieCtrl.setRiverHorrorOverride(true);
          api.movieCtrl.setRiverAtmosphere(api.movieCtrl.riverFilm.getAtmosphere(0));
          api.movieCtrl.setCrowdVisibleCount(RIVER_MOVIE_META.scenes[0].crowd);
          riverLastCrowdRef.current = RIVER_MOVIE_META.scenes[0].crowd;
          api.camera.near = 0.2;
          api.camera.updateProjectionMatrix();
          api.controls.minDistance = 0.6;
          api.movieCtrl.riverFilm.update(0, 0);
          const p = new THREE.Vector3();
          const t = new THREE.Vector3();
          api.movieCtrl.riverFilm.getCameraPose(0, p, t);
          api.camera.position.copy(p);
          api.controls.target.copy(t);
          api.controls.update();
          riverPrevCutRef.current = 0;
        }
      }
    } else {
      filmModeRef.current = 'nexus';
      setFilmMode('nexus');
      if (api) {
        api.movieCtrl.setMidnightHorrorOverride(false);
        api.movieCtrl.setMirrorHorrorOverride(false);
        api.movieCtrl.setRiverHorrorOverride(false);
        api.camera.near = 1.5;
        api.camera.updateProjectionMatrix();
        api.controls.minDistance = 5;
      }
      setAudioEnabled(false);
      setVoiceEnabled(false);
      setCameraMode('director');
    }
  };

  const handleLastBusSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(LAST_BUS_DURATION_SEC, sec));
    lastBusTimeRef.current = clamped;
    setLastBusUiTime(clamped);
    lastBusPrevCutRef.current = -1;
    lastBusAudioRef.current?.stopVoice();
  };

  const handleLastBusReplay = () => {
    onPlaybackStart?.();
    handleLastBusSeek(0);
    setCameraMode('director');
    setIsPlaying(true);
  };

  const handleMirrorSeek = (sec: number) => {
    mirrorTimelineRef.current.seek(sec);
    const clamped = mirrorTimelineRef.current.time;
    setMirrorUiTime(clamped);
    mirrorPrevCutRef.current = -1;
    mirrorLastCrowdRef.current = -1;
    mirrorAudioRef.current?.resetTriggers();
    mirrorAudioRef.current?.stopVoice();
    const sc = mirrorTimelineRef.current.getCurrentScene();
    sceneApiRef.current?.movieCtrl.setCrowdVisibleCount(sc.crowd);
  };

  const handleMirrorReplay = () => {
    onPlaybackStart?.();
    handleMirrorSeek(0);
    mirrorTimelineRef.current.play();
    setCameraMode('director');
    setIsPlaying(true);
  };

  const handleRiverSeek = (sec: number) => {
    riverTimelineRef.current.seek(sec);
    const clamped = riverTimelineRef.current.time;
    setRiverUiTime(clamped);
    riverPrevCutRef.current = -1;
    riverLastCrowdRef.current = -1;
    riverAudioRef.current?.resetTriggers();
    riverAudioRef.current?.stopVoice();
    const sc = riverTimelineRef.current.getCurrentScene();
    sceneApiRef.current?.movieCtrl.setCrowdVisibleCount(sc.crowd);
  };

  const handleRiverReplay = () => {
    onPlaybackStart?.();
    handleRiverSeek(0);
    riverTimelineRef.current.play();
    setCameraMode('director');
    setIsPlaying(true);
  };

  const handleExport1080p = () => {
    const api = sceneApiRef.current;
    if (!api) return;

    if (isExportingRef.current && mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
      return;
    }

    if (typeof MediaRecorder === 'undefined' || !api.renderer.domElement.captureStream) {
      setExportNotice('Trình duyệt này chưa hỗ trợ xuất video trực tiếp từ canvas.');
      return;
    }

    setExportNotice(null);
    const isMirrorExport = filmModeRef.current === 'mirror_02';
    const isRiverExport = filmModeRef.current === 'river_03';
    const prevW = Math.max(api.host.clientWidth, 320);
    const prevH = Math.max(api.host.clientHeight, 240);
    const prevPr = api.renderer.getPixelRatio();

    try {
      api.renderer.setPixelRatio(1);
      api.renderer.setSize(1920, 1080, false);
      api.camera.aspect = 16 / 9;
      api.camera.updateProjectionMatrix();

      const stream = api.renderer.domElement.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 })
        : new MediaRecorder(stream);

      exportChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) exportChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        isExportingRef.current = false;
        setIsExporting1080p(false);
        setExportProgress(0);
        api.renderer.setPixelRatio(prevPr);
        api.renderer.setSize(prevW, prevH, true);
        api.renderer.domElement.style.width = '100%';
        api.renderer.domElement.style.height = '100%';
        api.camera.aspect = prevW / prevH;
        api.camera.updateProjectionMatrix();
        stream.getTracks().forEach((tr) => tr.stop());

        if (exportChunksRef.current.length > 0) {
          const blob = new Blob(exportChunksRef.current, { type: mimeType || 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = isRiverExport
            ? 'ma-troi-ben-bo-song-1080p.webm'
            : isMirrorExport
              ? 'bi-mat-chiec-guong-luc-nua-dem-1080p.webm'
              : 'chuyen-xe-buyt-cuoi-cung-1080p.webm';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
          setExportNotice('Đã tải về clip Full HD 1920×1080 (.webm).');
        }
      };

      mediaRecorderRef.current = recorder;
      isExportingRef.current = true;
      setIsExporting1080p(true);
      setExportProgress(0);
      if (isRiverExport) {
        handleRiverSeek(0);
        riverTimelineRef.current.play();
      } else if (isMirrorExport) {
        handleMirrorSeek(0);
        mirrorTimelineRef.current.play();
      } else {
        lastBusTimeRef.current = 0;
        setLastBusUiTime(0);
        lastBusPrevCutRef.current = -1;
      }
      setCameraMode('director');
      setIsPlaying(true);
      recorder.start(500);
    } catch {
      isExportingRef.current = false;
      setIsExporting1080p(false);
      api.renderer.setPixelRatio(prevPr);
      api.renderer.setSize(prevW, prevH, true);
      api.renderer.domElement.style.width = '100%';
      api.renderer.domElement.style.height = '100%';
      api.camera.aspect = prevW / prevH;
      api.camera.updateProjectionMatrix();
      setExportNotice('Không thể khởi tạo bộ ghi hình 1080p trên thiết bị này.');
    }
  };

  const handleLeave = (cb: () => void) => {
    if (isExportingRef.current && mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    mirrorAudioRef.current?.update(0, false, false, false, null);
    riverAudioRef.current?.update(0, false, false, false, null);
    lastBusAudioRef.current?.update(0, false, false, false);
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

      {/* Cinematic Blackout & Flicker Overlays for "Chuyến xe buýt cuối cùng" */}
      <div
        ref={lastBusBlackoutDivRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 z-10 bg-black transition-opacity duration-75"
      />
      <div
        ref={lastBusFlashDivRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 z-10 bg-[#b8eaff] transition-opacity duration-75"
      />

      {/* Ending Title Card for "Chuyến xe buýt cuối cùng" */}
      {filmMode === 'last_bus' && lastBusUiTime >= 56.8 && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/55 p-6 text-center">
          <div>
            <p className="font-mono text-xs tracking-[0.35em] text-cyan-300/85">
              TUYẾN 09 · 14 / 08 / 1996
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-wide text-[#EAF6FF] drop-shadow-lg sm:text-5xl">
              CHUYẾN XE BUÝT CUỐI CÙNG
            </h2>
            <p className="mt-2 text-xs text-slate-300 sm:text-sm">
              “Chuyến xe ấy đã ngừng chạy từ 30 năm trước.”
            </p>
          </div>
        </div>
      )}

      {/* Ending Title Card for Film 02: "Bí mật chiếc gương lúc nửa đêm" */}
      {filmMode === 'mirror_02' && mirrorUiTime >= 411.5 && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6 text-center">
          <div>
            <p className="font-mono text-xs tracking-[0.35em] text-amber-300/85">
              PHIM SỐ 02 · TIỆM CẮT TÓC NĂM 1996
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-wide text-[#fef3c7] drop-shadow-lg sm:text-5xl">
              Câu chuyện vẫn chưa kết thúc...
            </h2>
            <p className="mt-2 text-xs text-slate-300 sm:text-sm">
              Bí mật chiếc gương lúc nửa đêm
            </p>
          </div>
        </div>
      )}

      {/* Ending Title Card for Film 03: "Ma trơi bên bờ sông" */}
      {filmMode === 'river_03' && riverUiTime >= 411.5 && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6 text-center">
          <div>
            <p className="font-mono text-xs tracking-[0.35em] text-teal-300/90">
              PHIM SỐ 03 · KHU PHỐ HƯNG YÊN
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-wide text-[#e0f9ff] drop-shadow-lg sm:text-5xl">
              MA TRƠI BÊN BỜ SÔNG
            </h2>
            <p className="mt-2 text-xs text-amber-200/90 sm:text-sm">
              “Cảm ơn cậu.”
            </p>
          </div>
        </div>
      )}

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
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold tracking-tight text-[#EAF6FF] sm:text-base">
                {filmMode === 'last_bus'
                  ? 'CHUYẾN XE BUÝT CUỐI CÙNG'
                  : filmMode === 'mirror_02'
                    ? 'BÍ MẬT CHIẾC GƯƠNG LÚC NỬA ĐÊM'
                    : filmMode === 'river_03'
                      ? 'MA TRƠI BÊN BỜ SÔNG'
                      : 'NEXUS: KỶ NGUYÊN ÁNH SÁNG 3D'}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                  filmMode === 'last_bus'
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                    : filmMode === 'mirror_02'
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                      : filmMode === 'river_03'
                        ? 'border-teal-400/50 bg-teal-500/20 text-teal-200'
                        : 'border-[#00F5FF]/40 bg-[#00F5FF]/15 text-[#00F5FF]'
                }`}
              >
                {filmMode === 'last_bus'
                  ? 'PHIM 01 · 60S · 1080P'
                  : filmMode === 'mirror_02'
                    ? 'PHIM 02 · 7 PHÚT · 1080P'
                    : filmMode === 'river_03'
                      ? 'PHIM 03 · 7 PHÚT · 1080P'
                      : '3D REAL-TIME'}
              </span>
              {filmMode !== 'nexus' && (
                <button
                  type="button"
                  onClick={() => handleSwitchFilmMode('nexus')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#e9c78c]/55 bg-[#e9c78c]/20 px-2.5 py-1 text-[11px] font-bold text-[#fef3c7] hover:bg-[#e9c78c]/30 whitespace-nowrap"
                >
                  <span>NEXUS 3D</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  handleSwitchFilmMode(filmMode === 'last_bus' ? 'nexus' : 'last_bus')
                }
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition whitespace-nowrap ${
                  filmMode === 'last_bus'
                    ? 'border-cyan-300 bg-cyan-400 text-[#04131c]'
                    : 'border-cyan-400/50 bg-cyan-950/75 text-cyan-200 hover:bg-cyan-900/90'
                }`}
              >
                <Bus className="h-3.5 w-3.5" />
                <span>Chuyến xe buýt cuối cùng (60s)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSwitchFilmMode(filmMode === 'mirror_02' ? 'nexus' : 'mirror_02')
                }
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition whitespace-nowrap ${
                  filmMode === 'mirror_02'
                    ? 'border-amber-300 bg-amber-400 text-[#1c1204]'
                    : 'border-amber-400/50 bg-amber-950/75 text-amber-200 hover:bg-amber-900/90'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Bí mật chiếc gương (7p)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSwitchFilmMode(filmMode === 'river_03' ? 'nexus' : 'river_03')
                }
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition whitespace-nowrap ${
                  filmMode === 'river_03'
                    ? 'border-teal-300 bg-teal-400 text-[#041a1d]'
                    : 'border-teal-400/50 bg-teal-950/75 text-teal-200 hover:bg-teal-900/90'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Phim 03: Ma trơi (7p)</span>
              </button>
            </div>
            {filmMode === 'last_bus' ? (
              <p className="mt-0.5 text-[11px] text-cyan-200/90">
                Cảnh {currentLastBusScene.sceneNumber}/6: {currentLastBusScene.title} ·{' '}
                {formatTimecodeExact(lastBusUiTime)} / {formatTimecodeExact(LAST_BUS_DURATION_SEC)}
              </p>
            ) : filmMode === 'mirror_02' ? (
              <p className="mt-0.5 text-[11px] text-amber-200/90">
                Cảnh {currentMirrorScene.sceneNumber}/9: {currentMirrorScene.name} ·{' '}
                {formatTimecodeExact(mirrorUiTime)} / {formatTimecodeExact(MIRROR_MOVIE_META.duration)}
              </p>
            ) : filmMode === 'river_03' ? (
              <p className="mt-0.5 text-[11px] text-teal-200/90">
                Cảnh {currentRiverScene.sceneNumber}/8: {currentRiverScene.name} ·{' '}
                {formatTimecodeExact(riverUiTime)} / {formatTimecodeExact(RIVER_MOVIE_META.duration)}
              </p>
            ) : (
              <>
                <p className="text-[11px] text-[#e9c78c]">
                  {currentChapter.subtitleLabel} · {formatTimecodeExact(uiTime)} /{' '}
                  {formatTimecodeExact(MOVIE_3D_TOTAL_DURATION)} ·{' '}
                  <span style={{ color: activeSeasonInfo.accentHex }}>
                    {activeSeasonInfo.name} ·{' '}
                    {seasonMode === 'realtime' && realEvent.eventSubtitle
                      ? realEvent.eventSubtitle
                      : activeSeasonInfo.weatherLabel}
                  </span>
                </p>
                {seasonMode === 'realtime' && (
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#00F5FF]/35 bg-[#00F5FF]/12 px-1.5 py-0.5 font-mono font-semibold text-[#00F5FF]">
                      <Clock className="h-3 w-3" />
                      <span>
                        {realEvent.timeLabel} · {realEvent.dateLabel}
                        {realEvent.lunarLabel ? ` (${realEvent.lunarLabel})` : ''}
                      </span>
                    </span>
                    <span className="text-slate-300">{realEvent.dayPhaseLabel}</span>
                    {realEvent.eventLabel && (
                      <span
                        className="rounded-md border px-1.5 py-0.5 font-semibold"
                        style={{
                          borderColor: `${realEvent.eventAccentHex ?? '#00F5FF'}66`,
                          backgroundColor: `${realEvent.eventAccentHex ?? '#00F5FF'}22`,
                          color: realEvent.eventAccentHex ?? '#00F5FF',
                        }}
                      >
                        {realEvent.eventLabel}
                      </span>
                    )}
                  </div>
                )}
              </>
            )}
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

      {/* Interactive Walk / Drive Car / Drive Bus / Fly Plane Mini HUD + On-Screen Control Pad */}
      {filmMode === 'nexus' && playerMode !== 'off' && (
        <div
          className={`pointer-events-auto absolute left-3 z-30 w-68 rounded-2xl border border-[#00F5FF]/40 bg-[#040814]/92 p-3 text-xs text-[#EAF6FF] shadow-2xl backdrop-blur-md transition-all ${
            dockCollapsed ? 'bottom-16' : 'bottom-56 sm:bottom-52'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold text-[#00F5FF]">
              {playerMode === 'walk' && <Footprints className="h-4 w-4" />}
              {playerMode === 'car' && <Car className="h-4 w-4 text-rose-400" />}
              {playerMode === 'bus' && <Bus className="h-4 w-4 text-amber-400" />}
              {playerMode === 'plane' && <Plane className="h-4 w-4 text-sky-400" />}
              <span>
                {playerMode === 'walk'
                  ? 'Đang đi bộ'
                  : playerMode === 'car'
                  ? 'Đang lái ô tô'
                  : playerMode === 'bus'
                  ? 'Đang lái xe buýt'
                  : 'Đang lái máy bay'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                playerModeRef.current = 'off';
                playerCtrlRef.current?.setMode('off');
                setPlayerMode('off');
              }}
              className="rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-rose-500/40"
            >
              Thoát
            </button>
          </div>

          <div className="mt-1.5 flex items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-[11px]">
            <span className="font-mono font-bold text-amber-300">
              {playerTelemetry.speedKmh} km/h
            </span>
            <span className="font-mono font-bold text-sky-300">
              Cao {playerTelemetry.altitudeM} m
            </span>
          </div>
          {playerTelemetry.vehicleLabel && (
            <p className="mt-1 truncate text-[11px] font-semibold text-[#00F5FF]">
              Phương tiện: {playerTelemetry.vehicleLabel}
            </p>
          )}
          <p className="mt-0.5 truncate text-[10px] text-slate-300">
            Vị trí: <span className="font-semibold text-emerald-300">{playerTelemetry.zoneLabel}</span>
          </p>

          {/* Cycle & Open All City Vehicles / Airplanes Picker */}
          {fleetList.length > 0 && (
            <div className="mt-2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleCycleFleet(-1)}
                className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-[#00F5FF]/60 hover:bg-white/10"
                title="Chuyển sang xe/máy bay trước ([)"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                onClick={() => setFleetOpen((v) => !v)}
                className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                  fleetOpen
                    ? 'bg-[#00F5FF] text-[#050510]'
                    : 'border border-[#00F5FF]/40 bg-[#00F5FF]/15 text-[#00F5FF] hover:bg-[#00F5FF]/25'
                }`}
              >
                <List className="h-3 w-3" />
                <span>Đổi xe / Máy bay ({fleetList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => handleCycleFleet(1)}
                className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-[#00F5FF]/60 hover:bg-white/10"
                title="Chuyển sang xe/máy bay tiếp theo (Tab hoặc ])"
              >
                <span>Tiếp</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* 1-Click In-Place Vehicle Quick-Switch (Plane <-> Car <-> Bus <-> Walk) */}
          <div className="mt-2 grid grid-cols-4 gap-1">
            {(
              [
                { id: 'walk', label: 'Đi bộ', active: 'bg-[#00F5FF] text-[#050510]' },
                { id: 'car', label: 'Ô tô', active: 'bg-rose-500 text-white' },
                { id: 'bus', label: 'Xe buýt', active: 'bg-amber-400 text-[#1a1403]' },
                { id: 'plane', label: 'Máy bay', active: 'bg-sky-400 text-[#051829]' },
              ] as Array<{ id: 'walk' | 'car' | 'bus' | 'plane'; label: string; active: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  playerCtrlRef.current?.switchVehicleKeepingPosition(opt.id);
                  playerModeRef.current = opt.id;
                  setPlayerMode(opt.id);
                  const tel = playerCtrlRef.current?.getTelemetry();
                  if (tel) setPlayerTelemetry(tel);
                }}
                className={`rounded-lg px-1 py-1 text-[10px] font-bold transition ${
                  playerMode === opt.id
                    ? opt.active
                    : 'border border-white/10 bg-white/5 text-slate-200 hover:bg-white/15'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Autopilot & Inside Cockpit / Cabin View Toggles */}
          {(playerMode === 'car' || playerMode === 'bus' || playerMode === 'plane') && (
            <div className="mt-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !playerTelemetry.autopilot;
                  playerCtrlRef.current?.setAutopilot(next);
                  setPlayerTelemetry((prev) => ({ ...prev, autopilot: next }));
                }}
                className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                  playerTelemetry.autopilot
                    ? 'bg-emerald-400 text-[#041b12]'
                    : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                {playerTelemetry.autopilot ? 'Tự lái: Bật (T)' : 'Tự lái: Tắt (T)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !playerTelemetry.insideView;
                  playerCtrlRef.current?.setInsideView(next);
                  setPlayerTelemetry((prev) => ({ ...prev, insideView: next }));
                }}
                className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                  playerTelemetry.insideView
                    ? 'bg-[#A855F7] text-white'
                    : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                {playerTelemetry.insideView
                  ? playerMode === 'plane'
                    ? 'Buồng lái (V)'
                    : 'Trong xe (V)'
                  : 'Bên ngoài (V)'}
              </button>
            </div>
          )}

          {/* 1-Click Teleport Destinations */}
          <div className="mt-2 flex items-center gap-1">
            {(Object.keys(PLAYER_SPAWN_SPOTS) as Array<PlayerSpawnSpot['id']>).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => playerCtrlRef.current?.teleport(id)}
                className="flex-1 rounded-lg border border-white/10 bg-white/5 px-1.5 py-1 text-[10px] font-semibold text-slate-200 hover:border-[#00F5FF]/60 hover:text-white"
              >
                {PLAYER_SPAWN_SPOTS[id].label}
              </button>
            ))}
          </div>

          {/* Touch / Click Hold-to-Move Control Pad */}
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="grid grid-cols-3 gap-1">
              <div />
              <button
                type="button"
                onPointerDown={() => { playerInputRef.current.forward = true; }}
                onPointerUp={() => { playerInputRef.current.forward = false; }}
                onPointerLeave={() => { playerInputRef.current.forward = false; }}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 font-bold hover:bg-[#00F5FF]/30"
                aria-label="Tiến tới"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => { playerInputRef.current.left = true; }}
                onPointerUp={() => { playerInputRef.current.left = false; }}
                onPointerLeave={() => { playerInputRef.current.left = false; }}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 font-bold hover:bg-[#00F5FF]/30"
                aria-label="Rẽ trái"
              >
                ◄
              </button>
              <button
                type="button"
                onPointerDown={() => { playerInputRef.current.backward = true; }}
                onPointerUp={() => { playerInputRef.current.backward = false; }}
                onPointerLeave={() => { playerInputRef.current.backward = false; }}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 font-bold hover:bg-[#00F5FF]/30"
                aria-label="Lùi lại"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onPointerDown={() => { playerInputRef.current.right = true; }}
                onPointerUp={() => { playerInputRef.current.right = false; }}
                onPointerLeave={() => { playerInputRef.current.right = false; }}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 font-bold hover:bg-[#00F5FF]/30"
                aria-label="Rẽ phải"
              >
                ►
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-1">
              {playerMode === 'plane' && (
                <>
                  <button
                    type="button"
                    onPointerDown={() => { playerInputRef.current.up = true; }}
                    onPointerUp={() => { playerInputRef.current.up = false; }}
                    onPointerLeave={() => { playerInputRef.current.up = false; }}
                    className="rounded-lg bg-sky-500/30 px-2 py-1 text-[10px] font-bold text-sky-100 hover:bg-sky-500/50"
                  >
                    ▲ Lên cao (Q/E)
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => { playerInputRef.current.down = true; }}
                    onPointerUp={() => { playerInputRef.current.down = false; }}
                    onPointerLeave={() => { playerInputRef.current.down = false; }}
                    className="rounded-lg bg-indigo-500/30 px-2 py-1 text-[10px] font-bold text-indigo-100 hover:bg-indigo-500/50"
                  >
                    ▼ Hạ độ cao (F)
                  </button>
                </>
              )}
              <button
                type="button"
                onPointerDown={() => { playerInputRef.current.boost = true; }}
                onPointerUp={() => { playerInputRef.current.boost = false; }}
                onPointerLeave={() => { playerInputRef.current.boost = false; }}
                className="rounded-lg bg-amber-500/30 px-2 py-1 text-[10px] font-bold text-amber-100 hover:bg-amber-500/50"
              >
                ⚡ Tăng tốc (Shift)
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-[9px] text-slate-400">
            Bấm trực tiếp mọi ô tô / xe buýt / máy bay / trực thăng · Phím 1-4 hoặc Tab đổi xe · WASD/T tự lái · V đổi góc nhìn
          </p>
        </div>
      )}

      {/* City-Wide Fleet & Aircraft Picker Drawer */}
      {filmMode === 'nexus' && fleetOpen && (
        <div
          className={`pointer-events-auto absolute right-3 z-30 flex max-h-[58vh] w-80 flex-col rounded-2xl border border-[#00F5FF]/45 bg-[#040814]/95 p-3 text-xs text-[#EAF6FF] shadow-2xl backdrop-blur-md transition-all ${
            dockCollapsed ? 'bottom-16' : 'bottom-56 sm:bottom-52'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold text-[#00F5FF]">
              <Plane className="h-4 w-4" />
              <span>Đội xe & Máy bay ({filteredFleet.length})</span>
            </div>
            <button
              type="button"
              onClick={() => setFleetOpen(false)}
              className="rounded-lg bg-white/10 p-1 text-slate-300 hover:bg-rose-500/40 hover:text-white"
              aria-label="Đóng danh sách xe"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2 grid grid-cols-5 gap-1">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'air', label: 'Máy bay' },
                { id: 'bus', label: 'Xe buýt' },
                { id: 'car', label: 'Ô tô' },
                { id: 'transit', label: 'Tàu/Thuyền' },
              ] as Array<{ id: 'all' | 'air' | 'bus' | 'car' | 'transit'; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFleetFilter(tab.id)}
                className={`rounded-lg px-1 py-1 text-[10px] font-bold transition ${
                  fleetFilter === tab.id
                    ? 'bg-[#00F5FF] text-[#050510]'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-2 flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleCycleFleet(-1)}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:border-[#00F5FF]/60"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Xe trước ([)</span>
            </button>
            <button
              type="button"
              onClick={() => handleCycleFleet(1)}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:border-[#00F5FF]/60"
            >
              <span>Xe tiếp (Tab)</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2 flex-1 space-y-1 overflow-y-auto pr-1">
            {filteredFleet.map((entry) => {
              const isActive = playerTelemetry.activeFleetId === entry.id;
              const isAir =
                entry.category === 'plane' || entry.category === 'heli' || entry.category === 'blimp';
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleBoardFleetEntry(entry)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left transition ${
                    isActive
                      ? 'border-[#00F5FF] bg-[#00F5FF]/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-200 hover:border-[#00F5FF]/50 hover:bg-white/10'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {isAir ? (
                      <Plane className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    ) : entry.category === 'bus' ? (
                      <Bus className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    ) : entry.category === 'train' ? (
                      <TrainFront className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : entry.category === 'ship' ? (
                      <Ship className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                    ) : (
                      <Car className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                    )}
                    {entry.colorHex !== undefined && (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/30"
                        style={{ backgroundColor: `#${entry.colorHex.toString(16).padStart(6, '0')}` }}
                      />
                    )}
                    <span className="truncate text-[11px] font-semibold">{entry.label}</span>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                      entry.isMoving
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-500/20 text-slate-300'
                    }`}
                  >
                    {entry.isMoving ? (isAir ? 'Đang bay' : 'Đang chạy') : 'Đang đỗ'}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-2 text-[9px] text-slate-400">
            Bấm vào bất kỳ xe/máy bay nào để lên lái ngay · Nhấn WASD hoặc T để tự cầm lái, V để vào buồng lái.
          </p>
        </div>
      )}

      {/* Everyday City Resident Chatter Caption Pill */}
      {filmMode === 'nexus' && chatterCaption && !activeDialogue && (
        <div
          className={`pointer-events-none absolute inset-x-4 z-20 mx-auto max-w-2xl text-center transition-all ${
            dockCollapsed ? 'bottom-16' : 'bottom-56 sm:bottom-52'
          }`}
        >
          <div
            className="inline-flex flex-col items-center rounded-2xl border bg-[#040814]/90 px-4 py-2 shadow-2xl"
            style={{ borderColor: `${chatterCaption.accent}aa` }}
          >
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: chatterCaption.accent }}
              />
              <span style={{ color: chatterCaption.accent }}>{chatterCaption.speaker}</span>
              <span className="text-slate-400">· {chatterCaption.district}</span>
            </div>
            <p className="mt-0.5 text-sm font-semibold text-[#fefce8]">
              “{chatterCaption.text}”
            </p>
          </div>
        </div>
      )}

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

      {/* Synchronized Vietnamese Subtitle Overlay for "Chuyến xe buýt cuối cùng" */}
      {activeLastBusSubtitle && (
        <div
          className={`pointer-events-none absolute inset-x-4 z-20 mx-auto max-w-3xl text-center transition-all ${
            dockCollapsed ? 'bottom-16' : 'bottom-44 sm:bottom-40'
          }`}
        >
          <div className="inline-block rounded-2xl border border-cyan-400/45 bg-[#040a14]/92 px-5 py-3 shadow-2xl">
            <p className="text-[11px] font-bold tracking-wider text-cyan-300">
              {activeLastBusSubtitle.speaker}
            </p>
            <p className="mt-1 text-sm font-medium leading-snug text-white sm:text-base">
              {activeLastBusSubtitle.text}
            </p>
          </div>
        </div>
      )}

      {/* Synchronized Vietnamese Subtitle Overlay for Film 02 */}
      {activeMirrorSubtitle && (
        <div
          className={`pointer-events-none absolute inset-x-4 z-20 mx-auto max-w-3xl text-center transition-all ${
            dockCollapsed ? 'bottom-16' : 'bottom-44 sm:bottom-40'
          }`}
        >
          <div className="inline-block rounded-2xl border border-amber-400/45 bg-[#0a0806]/92 px-5 py-3 shadow-2xl">
            <p className="text-[11px] font-bold tracking-wider text-amber-300">
              {activeMirrorSubtitle.speaker}
            </p>
            <p className="mt-1 text-sm font-medium leading-snug text-white sm:text-base">
              {activeMirrorSubtitle.text}
            </p>
          </div>
        </div>
      )}

      {/* Synchronized Vietnamese Subtitle Overlay for Film 03 */}
      {activeRiverSubtitle && (
        <div
          className={`pointer-events-none absolute inset-x-4 z-20 mx-auto max-w-3xl text-center transition-all ${
            dockCollapsed ? 'bottom-16' : 'bottom-44 sm:bottom-40'
          }`}
        >
          <div className="inline-block rounded-2xl border border-teal-400/45 bg-[#041016]/92 px-5 py-3 shadow-2xl">
            <p className="text-[11px] font-bold tracking-wider text-teal-300">
              {activeRiverSubtitle.speaker}
            </p>
            <p className="mt-1 text-sm font-medium leading-snug text-white sm:text-base">
              {activeRiverSubtitle.text}
            </p>
          </div>
        </div>
      )}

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
        ) : filmMode === 'river_03' ? (
          <div className="pointer-events-auto w-full max-w-6xl space-y-2.5 rounded-2xl border border-teal-400/25 bg-[#040d14]/92 p-3.5 shadow-2xl">
            {/* 8-Scene Quick Jump Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {RIVER_MOVIE_META.scenes.map((sc) => {
                const active = sc.sceneNumber === currentRiverScene.sceneNumber;
                return (
                  <button
                    key={sc.sceneNumber}
                    type="button"
                    onClick={() => {
                      onPlaybackStart?.();
                      handleRiverSeek(sc.start);
                      riverTimelineRef.current.play();
                      setCameraMode('director');
                      setIsPlaying(true);
                    }}
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-teal-400 bg-teal-400/20 text-teal-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    Cảnh {sc.sceneNumber}: {sc.name}
                  </button>
                );
              })}
            </div>

            {/* 420-Second (7-minute) Timeline Scrubber */}
            <input
              type="range"
              min={0}
              max={RIVER_MOVIE_META.duration}
              step={0.2}
              value={Math.min(riverUiTime, RIVER_MOVIE_META.duration)}
              onChange={(e) => handleRiverSeek(Number(e.target.value))}
              aria-label="Thanh tua phim Ma trơi bên bờ sông"
              className="nexus-slider w-full"
            />

            {exportNotice && (
              <p className="text-[11px] font-medium text-teal-200">{exportNotice}</p>
            )}

            {/* Transport, Audio & 1080p Export Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-400 px-3.5 py-2 text-xs font-bold text-[#041a1d] hover:brightness-110 whitespace-nowrap"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? 'Tạm dừng' : 'Phát tiếp'}</span>
              </button>

              <button
                type="button"
                onClick={handleRiverReplay}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-teal-400/50 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Xem lại</span>
              </button>

              <div className="flex items-center rounded-xl border border-white/15 bg-[#0a1017] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    riverPrevCutRef.current = -1;
                    setCameraMode('director');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    cameraMode === 'director'
                      ? 'bg-[#e9c78c] text-[#1a150e]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Đạo diễn</span>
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
                  <span>Tự do 360°</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMuted(false);
                  setVoiceEnabled((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  voiceEnabled && !muted
                    ? 'border-[#ff9ecf]/70 bg-[#ff9ecf]/20 text-[#ffd3e8]'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {voiceEnabled && !muted ? (
                  <Mic className="h-3.5 w-3.5" />
                ) : (
                  <MicOff className="h-3.5 w-3.5" />
                )}
                <span>Lồng tiếng</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMuted(false);
                  setAudioEnabled((a) => !a);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  audioEnabled && !muted
                    ? 'border-teal-400/60 bg-teal-400/15 text-teal-200'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {audioEnabled && !muted ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                <span>Sông & Gió</span>
              </button>

              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="Âm lượng phim Ma trơi bên bờ sông"
                className="nexus-slider hidden w-16 md:block"
              />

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
                <span>Phụ đề</span>
              </button>

              <button
                type="button"
                onClick={handleExport1080p}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition whitespace-nowrap ${
                  isExporting1080p
                    ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                    : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {isExporting1080p ? `Đang xuất ${exportProgress}% (Dừng)` : 'Xuất clip 1080p'}
                </span>
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
                  className="rounded-xl border border-white/15 bg-white/5 p-2 text-slate-200 hover:border-teal-400/50"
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
        ) : filmMode === 'mirror_02' ? (
          <div className="pointer-events-auto w-full max-w-6xl space-y-2.5 rounded-2xl border border-amber-400/25 bg-[#08070a]/92 p-3.5 shadow-2xl">
            {/* 9-Scene Quick Jump Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {MIRROR_MOVIE_META.scenes.map((sc) => {
                const active = sc.sceneNumber === currentMirrorScene.sceneNumber;
                return (
                  <button
                    key={sc.sceneNumber}
                    type="button"
                    onClick={() => {
                      onPlaybackStart?.();
                      handleMirrorSeek(sc.start);
                      mirrorTimelineRef.current.play();
                      setCameraMode('director');
                      setIsPlaying(true);
                    }}
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    Cảnh {sc.sceneNumber}: {sc.name}
                  </button>
                );
              })}
            </div>

            {/* 420-Second (7-minute) Timeline Scrubber */}
            <input
              type="range"
              min={0}
              max={MIRROR_MOVIE_META.duration}
              step={0.2}
              value={Math.min(mirrorUiTime, MIRROR_MOVIE_META.duration)}
              onChange={(e) => handleMirrorSeek(Number(e.target.value))}
              aria-label="Thanh tua phim Bí mật chiếc gương lúc nửa đêm"
              className="nexus-slider w-full"
            />

            {exportNotice && (
              <p className="text-[11px] font-medium text-amber-200">{exportNotice}</p>
            )}

            {/* Transport, Audio & 1080p Export Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-[#1c1204] hover:brightness-110 whitespace-nowrap"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? 'Tạm dừng' : 'Phát tiếp'}</span>
              </button>

              <button
                type="button"
                onClick={handleMirrorReplay}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/50 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Xem lại</span>
              </button>

              <div className="flex items-center rounded-xl border border-white/15 bg-[#0e0c12] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    mirrorPrevCutRef.current = -1;
                    setCameraMode('director');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    cameraMode === 'director'
                      ? 'bg-[#e9c78c] text-[#1a150e]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Đạo diễn</span>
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
                  <span>Tự do 360°</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMuted(false);
                  setVoiceEnabled((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  voiceEnabled && !muted
                    ? 'border-[#ff9ecf]/70 bg-[#ff9ecf]/20 text-[#ffd3e8]'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {voiceEnabled && !muted ? (
                  <Mic className="h-3.5 w-3.5" />
                ) : (
                  <MicOff className="h-3.5 w-3.5" />
                )}
                <span>Lồng tiếng</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMuted(false);
                  setAudioEnabled((a) => !a);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  audioEnabled && !muted
                    ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {audioEnabled && !muted ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                <span>Mưa & Âm thanh</span>
              </button>

              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="Âm lượng phim Bí mật chiếc gương lúc nửa đêm"
                className="nexus-slider hidden w-16 md:block"
              />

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
                <span>Phụ đề</span>
              </button>

              <button
                type="button"
                onClick={handleExport1080p}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition whitespace-nowrap ${
                  isExporting1080p
                    ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                    : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {isExporting1080p ? `Đang xuất ${exportProgress}% (Dừng)` : 'Xuất clip 1080p'}
                </span>
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
                  className="rounded-xl border border-white/15 bg-white/5 p-2 text-slate-200 hover:border-amber-400/50"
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
        ) : filmMode === 'last_bus' ? (
          <div className="pointer-events-auto w-full max-w-5xl space-y-2.5 rounded-2xl border border-cyan-400/25 bg-[#040a14]/92 p-3.5 shadow-2xl">
            {/* 6-Scene Quick Jump Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {LAST_BUS_SCENES.map((sc) => {
                const active = sc.sceneNumber === currentLastBusScene.sceneNumber;
                return (
                  <button
                    key={sc.sceneNumber}
                    type="button"
                    onClick={() => {
                      onPlaybackStart?.();
                      handleLastBusSeek(sc.startSec);
                      setCameraMode('director');
                      setIsPlaying(true);
                    }}
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    Cảnh {sc.sceneNumber}: {sc.title} ({sc.startSec}–{sc.endSec}s)
                  </button>
                );
              })}
            </div>

            {/* 60-Second Timeline Scrubber */}
            <input
              type="range"
              min={0}
              max={LAST_BUS_DURATION_SEC}
              step={0.1}
              value={Math.min(lastBusUiTime, LAST_BUS_DURATION_SEC)}
              onChange={(e) => handleLastBusSeek(Number(e.target.value))}
              aria-label="Thanh tua phim Chuyến xe buýt cuối cùng"
              className="nexus-slider w-full"
            />

            {exportNotice && (
              <p className="text-[11px] font-medium text-cyan-200">{exportNotice}</p>
            )}

            {/* Transport, Audio & 1080p Export Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-bold text-[#04121a] hover:brightness-110 whitespace-nowrap"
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
                onClick={handleLastBusReplay}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Xem lại</span>
              </button>

              <div className="flex items-center rounded-xl border border-white/15 bg-[#080f22] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    lastBusPrevCutRef.current = -1;
                    setCameraMode('director');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    cameraMode === 'director'
                      ? 'bg-[#e9c78c] text-[#1a150e]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Đạo diễn</span>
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
                  <span>Tự do 360°</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMuted(false);
                  setVoiceEnabled((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  voiceEnabled && !muted
                    ? 'border-[#ff9ecf]/70 bg-[#ff9ecf]/20 text-[#ffd3e8]'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {voiceEnabled && !muted ? (
                  <Mic className="h-3.5 w-3.5" />
                ) : (
                  <MicOff className="h-3.5 w-3.5" />
                )}
                <span>Lồng tiếng</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMuted(false);
                  setAudioEnabled((a) => !a);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  audioEnabled && !muted
                    ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {audioEnabled && !muted ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                <span>Âm thanh kinh dị</span>
              </button>

              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="Âm lượng phim Chuyến xe buýt cuối cùng"
                className="nexus-slider hidden w-16 md:block"
              />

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
                <span>Phụ đề</span>
              </button>

              <button
                type="button"
                onClick={handleExport1080p}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition whitespace-nowrap ${
                  isExporting1080p
                    ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                    : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {isExporting1080p ? `Đang xuất ${exportProgress}% (Dừng)` : 'Xuất clip 1080p'}
                </span>
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
                  className="rounded-xl border border-white/15 bg-white/5 p-2 text-slate-200 hover:border-cyan-400/50"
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
                  onClick={() => {
                    playerModeRef.current = 'off';
                    playerCtrlRef.current?.setMode('off');
                    setPlayerMode('off');
                    cameraJumpRef.current = null;
                    setCameraMode('director');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    cameraMode === 'director' && playerMode === 'off'
                      ? 'bg-[#e9c78c] text-[#1a150e]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Góc máy Đạo diễn</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playerModeRef.current = 'off';
                    playerCtrlRef.current?.setMode('off');
                    setPlayerMode('off');
                    cameraJumpRef.current = null;
                    setCameraMode('free');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    cameraMode === 'free' && playerMode === 'off'
                      ? 'bg-[#A855F7] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Tự do 3D (Xoay/Zoom)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playerModeRef.current = 'off';
                    playerCtrlRef.current?.setMode('off');
                    setPlayerMode('off');
                    camModeRef.current = 'free';
                    setCameraMode('free');
                    cameraJumpRef.current = {
                      pos: [...AIRPORT_CAMERA_PRESET.pos],
                      target: [...AIRPORT_CAMERA_PRESET.target],
                    };
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-sky-300 transition hover:bg-sky-500/20 hover:text-sky-100 whitespace-nowrap"
                >
                  <Plane className="h-3.5 w-3.5" />
                  <span>Sân bay Quốc tế</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playerModeRef.current = 'off';
                    playerCtrlRef.current?.setMode('off');
                    setPlayerMode('off');
                    camModeRef.current = 'free';
                    setCameraMode('free');
                    cameraJumpRef.current = {
                      pos: [...METROPOLIS_OVERVIEW_PRESET.pos],
                      target: [...METROPOLIS_OVERVIEW_PRESET.target],
                    };
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-emerald-300 transition hover:bg-emerald-500/20 hover:text-emerald-100 whitespace-nowrap"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Đại đô thị</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playerModeRef.current = 'off';
                    playerCtrlRef.current?.setMode('off');
                    setPlayerMode('off');
                    camModeRef.current = 'free';
                    setCameraMode('free');
                    cameraJumpRef.current = {
                      pos: [...SKY_ISLANDS_PRESET.pos],
                      target: [...SKY_ISLANDS_PRESET.target],
                    };
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-fuchsia-300 transition hover:bg-fuchsia-500/20 hover:text-fuchsia-100 whitespace-nowrap"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  <span>Đảo trên trời</span>
                </button>
              </div>

              {/* Interactive Enter-World Controls: Walk / Drive Car / Drive Bus / Fly Plane */}
              <div className="flex items-center rounded-xl border border-[#00F5FF]/30 bg-[#080f22] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const next: PlayerControlMode = playerMode === 'walk' ? 'off' : 'walk';
                    if (next === 'off') {
                      playerCtrlRef.current?.setMode('off');
                    } else if (playerMode !== 'off') {
                      playerCtrlRef.current?.switchVehicleKeepingPosition('walk');
                    } else {
                      playerCtrlRef.current?.setMode('walk', 'city', false);
                    }
                    playerModeRef.current = next;
                    setPlayerMode(next);
                    const tel = playerCtrlRef.current?.getTelemetry();
                    if (tel) setPlayerTelemetry(tel);
                    cameraJumpRef.current = null;
                    camModeRef.current = 'free';
                    setCameraMode('free');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap transition ${
                    playerMode === 'walk'
                      ? 'bg-[#00F5FF] text-[#050510]'
                      : 'text-cyan-300 hover:bg-cyan-500/20 hover:text-white'
                  }`}
                >
                  <Footprints className="h-3.5 w-3.5" />
                  <span>Đi bộ</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next: PlayerControlMode = playerMode === 'car' ? 'off' : 'car';
                    if (next === 'off') {
                      playerCtrlRef.current?.setMode('off');
                    } else if (playerMode !== 'off') {
                      playerCtrlRef.current?.switchVehicleKeepingPosition('car');
                    } else {
                      playerCtrlRef.current?.setMode('car', 'city', true);
                    }
                    playerModeRef.current = next;
                    setPlayerMode(next);
                    const tel = playerCtrlRef.current?.getTelemetry();
                    if (tel) setPlayerTelemetry(tel);
                    cameraJumpRef.current = null;
                    camModeRef.current = 'free';
                    setCameraMode('free');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap transition ${
                    playerMode === 'car'
                      ? 'bg-rose-500 text-white'
                      : 'text-rose-300 hover:bg-rose-500/20 hover:text-white'
                  }`}
                >
                  <Car className="h-3.5 w-3.5" />
                  <span>Lái ô tô</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next: PlayerControlMode = playerMode === 'bus' ? 'off' : 'bus';
                    if (next === 'off') {
                      playerCtrlRef.current?.setMode('off');
                    } else if (playerMode !== 'off') {
                      playerCtrlRef.current?.switchVehicleKeepingPosition('bus');
                    } else {
                      playerCtrlRef.current?.setMode('bus', 'city', true);
                    }
                    playerModeRef.current = next;
                    setPlayerMode(next);
                    const tel = playerCtrlRef.current?.getTelemetry();
                    if (tel) setPlayerTelemetry(tel);
                    cameraJumpRef.current = null;
                    camModeRef.current = 'free';
                    setCameraMode('free');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap transition ${
                    playerMode === 'bus'
                      ? 'bg-amber-400 text-[#1a1403]'
                      : 'text-amber-300 hover:bg-amber-500/20 hover:text-white'
                  }`}
                >
                  <Bus className="h-3.5 w-3.5" />
                  <span>Lái xe buýt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next: PlayerControlMode = playerMode === 'plane' ? 'off' : 'plane';
                    if (next === 'off') {
                      playerCtrlRef.current?.setMode('off');
                    } else if (playerMode !== 'off') {
                      playerCtrlRef.current?.switchVehicleKeepingPosition('plane');
                    } else {
                      playerCtrlRef.current?.setMode('plane', 'airport', true);
                    }
                    playerModeRef.current = next;
                    setPlayerMode(next);
                    const tel = playerCtrlRef.current?.getTelemetry();
                    if (tel) setPlayerTelemetry(tel);
                    cameraJumpRef.current = null;
                    camModeRef.current = 'free';
                    setCameraMode('free');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap transition ${
                    playerMode === 'plane'
                      ? 'bg-sky-400 text-[#051829]'
                      : 'text-sky-300 hover:bg-sky-500/20 hover:text-white'
                  }`}
                >
                  <Plane className="h-3.5 w-3.5" />
                  <span>Lái máy bay</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFleetOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap transition ${
                    fleetOpen
                      ? 'bg-[#00F5FF] text-[#050510]'
                      : 'text-emerald-300 hover:bg-emerald-500/20 hover:text-white'
                  }`}
                  title="Mở danh sách toàn bộ xe & máy bay trong thành phố"
                >
                  <List className="h-3.5 w-3.5" />
                  <span>Chọn xe/Máy bay ({fleetList.length})</span>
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
                    { id: 'realtime', label: 'Thực tế', Icon: Clock, activeClass: 'bg-emerald-400 text-[#041b12]' },
                    { id: 'auto', label: 'Theo phim', Icon: Sparkles, activeClass: 'bg-[#00F5FF] text-[#050510]' },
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
                  onClick={handleToggleChatter}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                    chatterEnabled && !muted
                      ? 'border-[#34d399]/70 bg-[#34d399]/20 text-[#d1fae5]'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>{chatterEnabled ? 'Đời thường: Bật' : 'Đời thường'}</span>
                </button>
                {chatterEnabled && !muted && (
                  <button
                    type="button"
                    onClick={() => playCityChatter(true)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#34d399]/40 bg-[#0a2e24] px-2.5 py-2 text-xs font-semibold text-[#a7f3d0] hover:bg-[#114234] whitespace-nowrap"
                  >
                    <span>Nghe chuyện</span>
                  </button>
                )}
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
