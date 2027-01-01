import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Disc3,
  Film,
  Volume2,
  VolumeX,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Sun,
  Moon,
  Utensils,
  LayoutDashboard,
  FileCheck2,
  Download,
  History,
  Send,
  Trash2,
  Edit3,
  X,
  Server,
  Clapperboard,
  Cpu,
  Sparkles,
  Clock,
  Flower2,
  Leaf,
  Flame,
  Snowflake,
  Mic,
  MicOff,
  MessageSquare,
  MessageSquareOff,
  Building2,
  MapPin,
  PersonStanding,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  DoorOpen,
  Navigation,
  Users,
} from 'lucide-react';
import {
  HqActorRole,
  HqBriefReport,
  HqBriefSnapshot,
  HqProposal,
  HqProposalStatus,
  HqSimState,
} from '../types/nexus';
import {
  ASSIGNMENT_LABELS,
  DECISION_LABELS,
  DIRECTOR_FLOOR,
  FLOORS,
  PRODUCTION_STAGES,
  PROPOSAL_TYPES,
  QUICK_COMMANDS,
  STAFF,
  answerStudioAssistant,
  appendHqEvent,
  askHqServerAi,
  buildExecutiveReport,
  collectHqMetrics,
  createFreshHqState,
  dispatchHqPhase,
  exportHqCsv,
  fetchHqHostStats,
  fetchHqStateFromServer,
  loadHqBriefData,
  loadHqState,
  pushHqStateToServer,
  queueHqAssignment,
  saveHqBriefData,
  saveHqState,
  setHqAssignmentStatus,
  startHqProduction,
  taskTitle,
  tickHqSim,
} from '../services/hqEngine';
import { HqCameraState, HqCanvas3D } from './HqCanvas3D';
import {
  RealTimeSeason,
  RealWorldEventState,
  getRealWorldEventState,
} from '../services/realtimeEvents';
import { SEASON_METADATA } from '../services/nexus3dMovieBuilder';
import { film3dVoiceActing, getStaffVoiceSpeakerTag } from '../services/film3dVoiceActing';
import {
  CITY_LANDMARKS,
  ImmersionPersona,
  NearbyPrompt,
  PERSONA_META,
  PlayerAvatarState,
  createInitialPlayerState,
} from '../services/hqImmersion';
import { ChatterScene, pickNextChatterScene } from '../services/everydayChatter';

const HQ_SEASON_BUTTONS: Array<{
  mode: 'realtime' | RealTimeSeason;
  label: string;
}> = [
  { mode: 'realtime', label: 'Thực tế' },
  { mode: 'spring', label: 'Xuân' },
  { mode: 'summer', label: 'Hạ' },
  { mode: 'fall', label: 'Thu' },
  { mode: 'winter', label: 'Đông' },
  { mode: 'tet', label: 'Tết' },
];

function buildAllStaffChorusLines(
  leader: HqActorRole
): Array<{ speaker: string; text: string }> {
  const isDir = leader === 'Giám đốc';
  const leaderName = isDir ? 'Giám đốc Đào Anh Tuấn' : 'Chủ tịch Phạm Đức Việt';
  const shortLeader = isDir ? 'Giám đốc Tuấn' : 'Chủ tịch Việt';

  return [
    { speaker: 'GIA LINH', text: `Kính chào ${leaderName} đã đến văn phòng ạ!` },
    {
      speaker: isDir ? 'NV_NU:Trâm' : 'NV_NU:Ngọc',
      text: `Toàn thể anh chị em các phòng ban kính chào ${leaderName} ạ!`,
    },
    {
      speaker: isDir ? 'NV_NAM:Tùng' : 'NV_NAM:Minh',
      text: isDir
        ? `Tụi em chào ${shortLeader}, chúc Giám đốc một ngày nhiều năng lượng ạ!`
        : `Tụi em chào ${shortLeader}, chúc Chủ tịch một ngày thật vui vẻ và thành công ạ!`,
    },
    {
      speaker: 'NHÀ ĂN',
      text: `Đội nhà ăn xin chào đón ${shortLeader} ạ!`,
    },
  ];
}

interface CompanyHQProps {
  ambientEnabled: boolean;
  onToggleAmbient: () => void;
  onGoHome: () => void;
  onOpenDirectorHq: () => void;
  onOpenChairmanHq: () => void;
  onOpenDanceStudio: () => void;
  onOpenFilmStudio: () => void;
  onOpenTheaterPlayer: () => void;
  onOpenAnimatedMovie3D: () => void;
  onRequestConnectionModal: (name: string, url: string) => void;
}

const MEETING_MEMBERS = [8, 12, 16, 20];

export const CompanyHQ: React.FC<CompanyHQProps> = ({
  ambientEnabled,
  onToggleAmbient,
  onGoHome,
  onOpenDirectorHq,
  onOpenChairmanHq,
  onOpenDanceStudio,
  onOpenFilmStudio,
  onOpenTheaterPlayer,
  onOpenAnimatedMovie3D,
  onRequestConnectionModal,
}) => {
  const initialLoaded = useMemo(() => loadHqState(), []);
  const initialBrief = useMemo(() => loadHqBriefData(), []);

  const simRef = useRef<HqSimState>(initialLoaded.state);
  const versionRef = useRef<number>(initialLoaded.version);
  const serverVersionRef = useRef<number | null>(null);
  const syncInFlightRef = useRef(false);
  const syncDirtyRef = useRef(false);
  const [, setRenderTick] = useState(0);
  const [syncText, setSyncText] = useState('Đang kết nối dữ liệu chung máy chủ...');
  const [hostSummary, setHostSummary] = useState('Đang đọc thông số máy...');

  const [role, setRole] = useState<HqActorRole>('Chủ tịch');
  const [selected, setSelected] = useState(0);
  const [team, setTeam] = useState(0);
  const [view, setView] = useState(-1);
  const [night, setNight] = useState(false);
  const [seasonMode, setSeasonMode] = useState<'realtime' | RealTimeSeason>('realtime');
  const [realEvent, setRealEvent] = useState<RealWorldEventState>(() => getRealWorldEventState());
  const [nightOverride, setNightOverride] = useState<boolean | null>(null);
  const [greetingEnabled, setGreetingEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('nexus_hq_greetings_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('nexus_hq_voice_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [chatterEnabled, setChatterEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('nexus_hq_chatter_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [chatterBanner, setChatterBanner] = useState<string>('');
  const chatterLastIdRef = useRef<string>('');
  const activeChatterSceneRef = useRef<ChatterScene | null>(null);
  const ambientBubbleRef = useRef<{
    speakerLabel: string;
    text: string;
    x: number;
    z: number;
    floor: number;
    scope: 'city' | 'office';
    accent: string;
    until: number;
  } | null>(null);
  const welcomeSpokenRef = useRef(false);

  const activeSeason: RealTimeSeason =
    seasonMode === 'realtime' ? realEvent.season : seasonMode;
  const effectiveNight =
    nightOverride !== null
      ? nightOverride
      : seasonMode === 'realtime'
        ? realEvent.dayPhase === 'night'
        : night;

  const [staffSearch, setStaffSearch] = useState('');
  const [staffStatus, setStaffStatus] = useState<'all' | 'working' | 'queued' | 'ready'>('all');
  const [taskInput, setTaskInput] = useState('');
  const [priorityInput, setPriorityInput] = useState<'Bình thường' | 'Gấp'>('Bình thường');
  const [deadlineInput, setDeadlineInput] = useState('');
  const [notice, setNotice] = useState('');

  const [activeProjectId, setActiveProjectId] = useState<number | null>(
    () => simRef.current.production[0]?.id ?? null
  );

  // Assistant & Daily Brief
  const [briefHistory, setBriefHistory] = useState<HqBriefReport[]>(initialBrief.history);
  const [briefSnapshots, setBriefSnapshots] = useState<HqBriefSnapshot[]>(initialBrief.snapshots);
  const [topAiInput, setTopAiInput] = useState('');
  const [topAiResult, setTopAiResult] = useState('');
  const [topAiLoading, setTopAiLoading] = useState(false);
  const [briefQuery, setBriefQuery] = useState('');
  const [briefAnswer, setBriefAnswer] = useState('');

  // Dialogs
  const [boardOpen, setBoardOpen] = useState(false);
  const [boardFilter, setBoardFilter] = useState('');
  const [boardNotice, setBoardNotice] = useState('');

  const [reviewOpen, setReviewOpen] = useState(false);
  const [proposalId, setProposalId] = useState<number | null>(
    () => simRef.current.proposals[0]?.id ?? null
  );
  const [decisionNote, setDecisionNote] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');

  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [editingProposalId, setEditingProposalId] = useState<number | null>(null);
  const [propType, setPropType] = useState(0);
  const [propTeam, setPropTeam] = useState(2);
  const [propTitle, setPropTitle] = useState('');
  const [propDetail, setPropDetail] = useState('');

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyPage, setHistoryPage] = useState(0);
  const [briefingOpen, setBriefingOpen] = useState(false);

  const [editTaskModal, setEditTaskModal] = useState<{
    open: boolean;
    index: number;
    value: string;
  }>({ open: false, index: -1, value: '' });

  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    message: string;
    danger: boolean;
    onConfirm: (() => void) | null;
  }>({ open: false, message: '', danger: false, onConfirm: null });

  // 3D Canvas Refs
  const cameraRef = useRef<HqCameraState>({
    angle: 0.62,
    tilt: 0.47,
    zoom: 1,
    chairFocus: false,
  });
  const mealStartRef = useRef<number | null>(null);
  const meetingUntilRef = useRef<number>(0);
  const awayMapRef = useRef<Map<number, string>>(new Map());
  const greetingWaveRef = useRef<{ until: number; leader: HqActorRole } | null>(null);
  const [greetingBanner, setGreetingBanner] = useState<string>('');
  const greetingClearTimerRef = useRef<number | null>(null);
  const [narrationBanner, setNarrationBanner] = useState<string>('');
  const narrationClearTimerRef = useRef<number | null>(null);
  const [immersionActive, setImmersionActive] = useState(false);
  const [immersionPersona, setImmersionPersona] = useState<ImmersionPersona>('Chủ tịch');
  const [nearbyPrompt, setNearbyPrompt] = useState<NearbyPrompt | null>(null);
  const nearbyPromptRef = useRef<NearbyPrompt | null>(null);
  nearbyPromptRef.current = nearbyPrompt;
  const playerStateRef = useRef<PlayerAvatarState>(createInitialPlayerState(-1));
  const dpadVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dayStartRef = useRef<number>(performance.now());
  const lunchStartedRef = useRef<boolean>(false);

  const triggerRerender = useCallback(() => {
    setRenderTick((t) => (t + 1) % 100000);
  }, []);

  const flushServerSync = useCallback(async () => {
    if (syncInFlightRef.current || serverVersionRef.current === null) return;
    syncInFlightRef.current = true;
    try {
      while (syncDirtyRef.current && serverVersionRef.current !== null) {
        syncDirtyRef.current = false;
        const result = await pushHqStateToServer(serverVersionRef.current, simRef.current);
        if (result.ok) {
          serverVersionRef.current = result.version;
          saveHqState(result.version, simRef.current);
          setSyncText(`Dữ liệu chung máy chủ · phiên bản ${result.version}`);
        } else if (result.conflict) {
          serverVersionRef.current = result.version;
          simRef.current = result.state;
          saveHqState(result.version, result.state);
          setSyncText(`Đã cập nhật theo máy chủ · phiên bản ${result.version}`);
          triggerRerender();
          break;
        } else {
          setSyncText(`Đồng bộ cục bộ · phiên bản ${versionRef.current}`);
          break;
        }
      }
    } finally {
      syncInFlightRef.current = false;
    }
  }, [triggerRerender]);

  const persistSim = useCallback(() => {
    versionRef.current += 1;
    saveHqState(versionRef.current, simRef.current);
    if (serverVersionRef.current !== null) {
      syncDirtyRef.current = true;
      void flushServerSync();
    } else {
      setSyncText(`Đồng bộ cục bộ · phiên bản ${versionRef.current}`);
    }
  }, [flushServerSync]);

  // Live 1-second real-world clock & season/event sync
  useEffect(() => {
    const timer = window.setInterval(() => {
      setRealEvent(getRealWorldEventState());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Keep independent audio channels synced: greeting vs narration/dubbing
  useEffect(() => {
    film3dVoiceActing.setChannelEnabled('greeting', greetingEnabled);
  }, [greetingEnabled]);

  useEffect(() => {
    film3dVoiceActing.setChannelEnabled('narration', voiceEnabled);
  }, [voiceEnabled]);

  const roleRef = useRef<HqActorRole>(role);
  roleRef.current = role;

  const triggerAllStaffGreeting = useCallback(
    (
      targetRole: HqActorRole,
      opts?: { includeClock?: boolean; floorOnly?: number; forceGreeting?: boolean }
    ) => {
      const canGreet = opts?.forceGreeting || greetingEnabled;
      if (!canGreet) {
        greetingWaveRef.current = null;
        setGreetingBanner('');
        if (greetingClearTimerRef.current !== null) {
          window.clearTimeout(greetingClearTimerRef.current);
          greetingClearTimerRef.current = null;
        }
        return;
      }

      greetingWaveRef.current = { until: performance.now() + 10000, leader: targetRole };
      const bannerMsg =
        targetRole === 'Giám đốc'
          ? 'Chào hỏi: Toàn thể nhân viên kính chào Giám đốc Đào Anh Tuấn!'
          : 'Chào hỏi: Toàn thể nhân viên kính chào Chủ tịch Phạm Đức Việt!';
      setGreetingBanner(bannerMsg);
      if (greetingClearTimerRef.current !== null) {
        window.clearTimeout(greetingClearTimerRef.current);
      }
      greetingClearTimerRef.current = window.setTimeout(() => {
        setGreetingBanner('');
      }, 10000);

      // Greeting ALWAYS has its own dedicated spoken voice, completely independent of Lồng tiếng!
      film3dVoiceActing.setChannelEnabled('greeting', true);

      if (typeof opts?.floorOnly === 'number' && opts.floorOnly >= 0) {
        const floorInfo = FLOORS[opts.floorOnly];
        const leaderShort =
          targetRole === 'Giám đốc' ? 'Giám đốc Đào Anh Tuấn' : 'Chủ tịch Phạm Đức Việt';
        const firstMember = floorInfo.staff[0];
        const secondMember = floorInfo.staff[1] ?? floorInfo.staff[0];
        film3dVoiceActing.speakSequenceOnChannel(
          'greeting',
          [
            {
              speaker: getStaffVoiceSpeakerTag(firstMember, opts.floorOnly),
              text: `${floorInfo.name} kính chào ${leaderShort} ạ!`,
            },
            {
              speaker: getStaffVoiceSpeakerTag(secondMember, opts.floorOnly),
              text: `Em ${secondMember} và cả nhóm chào ${targetRole === 'Giám đốc' ? 'anh Tuấn' : 'Chủ tịch'} ạ!`,
            },
          ],
          180
        );
        return;
      }

      film3dVoiceActing.speakSequenceOnChannel('greeting', buildAllStaffChorusLines(targetRole), 240);
    },
    [greetingEnabled]
  );

  // Auto full-company welcome greeting when entering Trụ sở Nexus 3D (only when greetingEnabled)
  useEffect(() => {
    film3dVoiceActing.setChannelEnabled('greeting', greetingEnabled);
    film3dVoiceActing.setChannelEnabled('narration', voiceEnabled);
    const greetTimer = window.setTimeout(() => {
      if (!welcomeSpokenRef.current && greetingEnabled) {
        welcomeSpokenRef.current = true;
        triggerAllStaffGreeting(roleRef.current, { includeClock: true });
      }
    }, 350);
    return () => {
      window.clearTimeout(greetTimer);
      if (greetingClearTimerRef.current !== null) {
        window.clearTimeout(greetingClearTimerRef.current);
      }
      if (narrationClearTimerRef.current !== null) {
        window.clearTimeout(narrationClearTimerRef.current);
      }
      film3dVoiceActing.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectSeasonMode = useCallback(
    (mode: 'realtime' | RealTimeSeason) => {
      setSeasonMode(mode);
      if (mode === 'realtime') {
        setNightOverride(null);
      }
      if (voiceEnabled) {
        const targetSeason = mode === 'realtime' ? realEvent.season : mode;
        const msg =
          mode === 'realtime'
            ? `Cảnh quan đã đồng bộ theo thời gian thực ngoài đời, hiện là ${SEASON_METADATA[targetSeason].name}.`
            : `Thời tiết chuyển sang ${SEASON_METADATA[targetSeason].name}: ${SEASON_METADATA[targetSeason].weatherLabel}.`;
        film3dVoiceActing.speakCueOnChannel('narration', 'NEXUS AI', msg);
      }
    },
    [realEvent.season, voiceEnabled]
  );

  const handleToggleGreetings = useCallback(() => {
    setGreetingEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('nexus_hq_greetings_enabled', String(next));
      } catch {
        // ignore storage errors
      }
      film3dVoiceActing.setChannelEnabled('greeting', next);
      if (next) {
        window.setTimeout(() => {
          triggerAllStaffGreeting(roleRef.current, { includeClock: true, forceGreeting: true });
        }, 60);
      } else {
        greetingWaveRef.current = null;
        setGreetingBanner('');
        if (greetingClearTimerRef.current !== null) {
          window.clearTimeout(greetingClearTimerRef.current);
          greetingClearTimerRef.current = null;
        }
        film3dVoiceActing.stopChannel('greeting');
      }
      return next;
    });
  }, [triggerAllStaffGreeting]);

  const showNarrationCaption = useCallback((text: string, durationMs = 15000) => {
    setNarrationBanner(text);
    if (narrationClearTimerRef.current !== null) {
      window.clearTimeout(narrationClearTimerRef.current);
    }
    narrationClearTimerRef.current = window.setTimeout(() => {
      setNarrationBanner('');
      narrationClearTimerRef.current = null;
    }, durationMs);
  }, []);

  const handleToggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('nexus_hq_voice_enabled', String(next));
      } catch {
        // ignore storage errors
      }
      film3dVoiceActing.setChannelEnabled('narration', next);
      if (next) {
        showNarrationCaption('Đã bật thuyết minh lồng tiếng riêng cho công ty và thành phố.', 5000);
        window.setTimeout(() => {
          film3dVoiceActing.speakCueOnChannel(
            'narration',
            'NEXUS AI',
            'Đã bật chế độ thuyết minh lồng tiếng. Bạn có thể chọn nghe giới thiệu riêng về trụ sở công ty hoặc toàn cảnh thành phố.'
          );
        }, 60);
      } else {
        setNarrationBanner('');
        if (narrationClearTimerRef.current !== null) {
          window.clearTimeout(narrationClearTimerRef.current);
          narrationClearTimerRef.current = null;
        }
        film3dVoiceActing.stopChannel('narration');
      }
      return next;
    });
  }, [showNarrationCaption]);

  useEffect(() => {
    film3dVoiceActing.setChannelEnabled('chatter', chatterEnabled);
  }, [chatterEnabled]);

  useEffect(() => {
    film3dVoiceActing.setCueListener((cue) => {
      if (!cue || cue.channel !== 'chatter') {
        if (!cue) {
          setChatterBanner('');
        }
        return;
      }
      const sc = activeChatterSceneRef.current;
      const speakerLabel = cue.label || cue.speaker;
      const districtText = sc ? ` · ${sc.district}` : '';
      setChatterBanner(`${speakerLabel}: "${cue.text}"${districtText}`);
      if (sc) {
        ambientBubbleRef.current = {
          speakerLabel,
          text: cue.text,
          x: sc.x,
          z: sc.z,
          floor: sc.floor ?? -1,
          scope: sc.scope,
          accent: sc.accent,
          until: performance.now() + 6200,
        };
      }
    });
    return () => {
      film3dVoiceActing.setCueListener(null);
    };
  }, []);

  const playEverydayConversation = useCallback(
    (forceNow = false) => {
      if (!chatterEnabled) return;
      if (!forceNow && film3dVoiceActing.isBusy()) return;
      const scope: 'city' | 'office' = view === -1 ? 'city' : 'office';
      const scene = pickNextChatterScene({
        scope,
        floor: view >= 0 ? view : undefined,
        season: activeSeason,
        isNight: effectiveNight,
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
        film3dVoiceActing.speakSequenceOnChannel('chatter', lines, 360);
      } else {
        film3dVoiceActing.queueIfIdleOnChannel('chatter', lines, 420);
      }
    },
    [activeSeason, chatterEnabled, effectiveNight, view]
  );

  // Automatic ambient everyday conversations across company floors & city streets
  useEffect(() => {
    if (!chatterEnabled) return;
    const initialTimer = window.setTimeout(() => {
      playEverydayConversation(false);
    }, 6500);
    const interval = window.setInterval(() => {
      playEverydayConversation(false);
    }, 13500);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [chatterEnabled, playEverydayConversation]);

  const handleToggleChatter = useCallback(() => {
    setChatterEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('nexus_hq_chatter_enabled', String(next));
      } catch {
        // ignore storage errors
      }
      film3dVoiceActing.setChannelEnabled('chatter', next);
      if (!next) {
        setChatterBanner('');
        ambientBubbleRef.current = null;
        film3dVoiceActing.stopChannel('chatter');
      }
      return next;
    });
  }, []);

  const speakCompanyIntro = useCallback(() => {
    if (!voiceEnabled) return;
    const nowEvt = getRealWorldEventState();
    const targetSeason = seasonMode === 'realtime' ? nowEvt.season : activeSeason;
    const seasonName = SEASON_METADATA[targetSeason].name;
    setView(-1);
    cameraRef.current = { angle: 0.62, tilt: 0.45, zoom: 1.25, chairFocus: false };
    film3dVoiceActing.setChannelEnabled('narration', true);
    showNarrationCaption(
      'Lồng tiếng Công ty: Tòa nhà Nexus Game Studio 7 tầng, 28 nhân sự · Tầng 6 Chủ tịch Phạm Đức Việt & Giám đốc Đào Anh Tuấn',
      17000
    );
    film3dVoiceActing.speakSequenceOnChannel(
      'narration',
      [
        {
          speaker: 'NEXUS AI',
          text: 'Hệ thống đang hiển thị tòa nhà Trụ sở Nexus Game Studio cao 7 tầng với 28 nhân sự. Tầng trệt bố trí khu lễ tân, tầng 1 là nhà ăn trung tâm, tầng 2 đến tầng 5 lần lượt là các khối Thiết kế, Mỹ thuật, Lập trình và Kiểm thử phát hành.',
        },
        {
          speaker: 'NARRATOR',
          text: `Tầng 6 là văn phòng điều hành chiến lược của Chủ tịch Phạm Đức Việt và Giám đốc Đào Anh Tuấn. Thời điểm hiện tại là ${nowEvt.timeLabel}, ${nowEvt.dayPhaseLabel.toLowerCase()}, ${seasonName}.`,
        },
      ],
      260
    );
  }, [activeSeason, seasonMode, showNarrationCaption, voiceEnabled]);

  const speakCityIntro = useCallback(() => {
    if (!voiceEnabled) return;
    const nowEvt = getRealWorldEventState();
    const targetSeason = seasonMode === 'realtime' ? nowEvt.season : activeSeason;
    const seasonName = SEASON_METADATA[targetSeason].name;
    setView(-1);
    cameraRef.current = { angle: 0.62, tilt: 0.49, zoom: 0.85, chairFocus: false };
    film3dVoiceActing.setChannelEnabled('narration', true);
    showNarrationCaption(
      `Lồng tiếng Thành phố: Đại đô thị Nexus 360° · Rạp phim, Siêu thị, Trường học, Bệnh viện, Công viên & Vòng quay · ${seasonName}`,
      22000
    );
    film3dVoiceActing.speakSequenceOnChannel(
      'narration',
      [
        {
          speaker: 'NEXUS AI',
          text: 'Toàn cảnh bên ngoài là khu đô thị Nexus 360 độ với hơn 50 công trình gồm tháp Tài Chính chọc trời, khu chung cư hiện đại và các dãy nhà phố nhiều màu sắc.',
        },
        {
          speaker: 'NARRATOR',
          text: 'Khu phía tây tập trung Rạp chiếu phim Nexus màn poster, Siêu thị Nexus Mart và quán cà phê sân vườn. Khu phía đông là Trường học Nexus, Bệnh viện đa khoa, cùng Công viên trung tâm nổi bật với đài phun nước và vòng quay mặt trời xoay liên tục.',
        },
        {
          speaker: 'NEXUS AI',
          text: `Giao thông toàn thành phố gồm xe buýt, taxi, ô tô, xe máy và hơn 60 người dân di chuyển nhộn nhịp. Cây xanh, tuyết rơi, đèn lồng và sự kiện đều chạy theo đúng ${seasonName}${nowEvt.eventLabel ? ` và dịp ${nowEvt.eventLabel}` : ''} ngoài đời thực.`,
        },
      ],
      260
    );
  }, [activeSeason, seasonMode, showNarrationCaption, voiceEnabled]);

  // Initial backend HQ state sync (/api/state)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const serverData = await fetchHqStateFromServer();
      if (cancelled) return;
      if (!serverData) {
        setSyncText(`Đồng bộ cục bộ · phiên bản ${versionRef.current}`);
        return;
      }
      if (serverData.state) {
        simRef.current = serverData.state;
        serverVersionRef.current = serverData.version;
        versionRef.current = Math.max(versionRef.current, serverData.version);
        saveHqState(serverData.version, serverData.state);
        setProposalId((prev) =>
          serverData.state!.proposals.some((p) => p.id === prev)
            ? prev
            : (serverData.state!.proposals[0]?.id ?? null)
        );
        setActiveProjectId((prev) =>
          serverData.state!.production.some((p) => p.id === prev)
            ? prev
            : (serverData.state!.production[0]?.id ?? null)
        );
        setSyncText(`Dữ liệu chung máy chủ · phiên bản ${serverData.version}`);
        triggerRerender();
      } else {
        const seeded = await pushHqStateToServer(serverData.version, simRef.current);
        if (cancelled) return;
        if (seeded.ok) {
          serverVersionRef.current = seeded.version;
          versionRef.current = seeded.version;
          saveHqState(seeded.version, simRef.current);
          setSyncText(`Dữ liệu chung máy chủ · phiên bản ${seeded.version}`);
        } else if (seeded.conflict) {
          serverVersionRef.current = seeded.version;
          simRef.current = seeded.state;
          saveHqState(seeded.version, seeded.state);
          setSyncText(`Dữ liệu chung máy chủ · phiên bản ${seeded.version}`);
          triggerRerender();
        } else {
          setSyncText(`Đồng bộ cục bộ · phiên bản ${versionRef.current}`);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [triggerRerender]);

  // Live host hardware monitor (/api/host every 5s)
  useEffect(() => {
    let cancelled = false;
    const pollHost = async () => {
      const stats = await fetchHqHostStats();
      if (cancelled) return;
      if (stats) {
        setHostSummary(
          `ONLINE | CPU ${stats.cpu}% | RAM ${stats.ram} | Disk ${stats.disk} | GPU ${stats.gpu}`
        );
      } else {
        setHostSummary('OFFLINE · Không đọc được backend');
      }
    };
    void pollHost();
    const timer = window.setInterval(() => {
      void pollHost();
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  // Simulation heartbeat (300ms)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const changed = tickHqSim(simRef.current);
      if (changed) {
        persistSim();
      }
      const elapsed = Math.max(0, performance.now() - dayStartRef.current);
      const totalMinutes = 510 + Math.floor(elapsed / 1400);
      if (!lunchStartedRef.current && totalMinutes >= 720) {
        lunchStartedRef.current = true;
        mealStartRef.current = performance.now();
        appendHqEvent(simRef.current, 'Nhà ăn mở ca trưa.');
        persistSim();
      }
      triggerRerender();
    }, 300);

    return () => window.clearInterval(timer);
  }, [persistSim, triggerRerender]);

  // Brief snapshot sampler (60s)
  useEffect(() => {
    const sample = () => {
      const m = collectHqMetrics(simRef.current);
      setBriefSnapshots((prev) => {
        if (prev.length > 0 && m.now - prev[prev.length - 1].now < 60000) return prev;
        const next = [
          ...prev.filter((x) => x.now >= m.now - 49 * 3600000),
          { now: m.now, working: m.working, waiting: m.waiting, done: m.done },
        ];
        saveHqBriefData(briefHistory, next);
        return next;
      });
    };
    sample();
    const timer = window.setInterval(sample, 15000);
    return () => window.clearInterval(timer);
  }, [briefHistory]);

  const sim = simRef.current;

  // Derived clock
  const clockLabel = (() => {
    const elapsed = Math.max(0, performance.now() - dayStartRef.current);
    const total = 510 + Math.floor(elapsed / 1400);
    const minutes = total % 1440;
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(
      minutes % 60
    ).padStart(2, '0')}`;
  })();

  const showView = useCallback((n: number) => {
    setView(n);
    cameraRef.current.zoom = immersionActive ? (n >= 0 ? 1.25 : 1.48) : 1;
    cameraRef.current.chairFocus = false;
    if (immersionActive) {
      const next = createInitialPlayerState(n);
      playerStateRef.current = next;
    }
    if (n === 1 && mealStartRef.current === null) {
      mealStartRef.current = performance.now();
    }
    if (n >= 0 && n !== team) {
      setSelected(n * 4);
      setTeam(n);
    }
    if (n >= 0) {
      triggerAllStaffGreeting(roleRef.current, { includeClock: false, floorOnly: n });
    } else if (n === -2 && greetingEnabled) {
      greetingWaveRef.current = { until: performance.now() + 9000, leader: roleRef.current };
    }
  }, [greetingEnabled, immersionActive, team, triggerAllStaffGreeting]);

  const showPlayerBubble = useCallback((text: string, ms = 4200) => {
    playerStateRef.current.bubbleText = text;
    playerStateRef.current.bubbleUntil = performance.now() + ms;
  }, []);

  const handleToggleImmersion = useCallback(() => {
    setImmersionActive((prev) => {
      const next = !prev;
      if (next) {
        const targetView = view === -2 ? -1 : view;
        if (view === -2) setView(-1);
        setImmersionPersona(roleRef.current);
        playerStateRef.current = createInitialPlayerState(targetView);
        cameraRef.current.chairFocus = false;
        cameraRef.current.zoom = targetView >= 0 ? 1.28 : 1.52;
        showPlayerBubble(
          targetView >= 0
            ? `Xin chào! Đang hòa nhập tại ${FLOORS[targetView].short}`
            : 'Bắt đầu dạo quanh thành phố & trụ sở NEXUS!',
          4500
        );
      } else {
        dpadVecRef.current = { x: 0, y: 0 };
        setNearbyPrompt(null);
        cameraRef.current.zoom = 1;
      }
      return next;
    });
  }, [showPlayerBubble, view]);

  const teleportToCityLandmark = useCallback((landmarkId: string) => {
    const lm = CITY_LANDMARKS.find((item) => item.id === landmarkId);
    if (!lm) return;
    setView(-1);
    cameraRef.current.chairFocus = false;
    cameraRef.current.zoom = 1.52;
    playerStateRef.current = {
      ...playerStateRef.current,
      x: lm.x,
      z: lm.z + 1.2,
      camX: lm.x,
      camZ: lm.z + 1.2,
      targetX: null,
      targetZ: null,
      heading: 0,
      walking: false,
      running: false,
      bubbleText: lm.bubbleText,
      bubbleUntil: performance.now() + 4200,
    };
    if (voiceEnabled) {
      film3dVoiceActing.speakCueOnChannel('narration', 'NEXUS AI', lm.narrationText);
    }
  }, [voiceEnabled]);

  const teleportToFloor = useCallback((floorIndex: number) => {
    setView(floorIndex);
    setTeam(floorIndex);
    setSelected(floorIndex * 4);
    cameraRef.current.chairFocus = false;
    cameraRef.current.zoom = 1.28;
    const spawn = createInitialPlayerState(floorIndex);
    spawn.bubbleText = `Đang có mặt tại ${FLOORS[floorIndex].short}!`;
    spawn.bubbleUntil = performance.now() + 3800;
    playerStateRef.current = spawn;
    if (floorIndex === 1 && mealStartRef.current === null) {
      mealStartRef.current = performance.now();
    }
    triggerAllStaffGreeting(roleRef.current, { includeClock: false, floorOnly: floorIndex });
  }, [triggerAllStaffGreeting]);

  const handleImmersionInteract = useCallback(() => {
    const prompt = nearbyPromptRef.current;
    if (!prompt) return;

    if (prompt.kind === 'door') {
      if (prompt.enterFloor !== undefined) {
        teleportToFloor(prompt.enterFloor);
        if (voiceEnabled && prompt.narrationText) {
          film3dVoiceActing.speakCueOnChannel('narration', 'NEXUS AI', prompt.narrationText);
        }
        return;
      }
      if (prompt.exitToCity) {
        teleportToCityLandmark('hq_door');
        return;
      }
    }

    if (prompt.kind === 'staff' && prompt.staffIndex !== undefined) {
      const idx = prompt.staffIndex;
      const isChairmanSpot = prompt.id.endsWith(':ch');
      const speakerName = isChairmanSpot ? 'CHỦ TỊCH' : getStaffVoiceSpeakerTag(STAFF[idx].name, STAFF[idx].floor);
      const reply = isChairmanSpot
        ? `Chủ tịch Phạm Đức Việt: Chào mừng bạn đến thăm trụ sở NEXUS!`
        : immersionPersona === 'Giám đốc'
          ? `Em chào Giám đốc Đào Anh Tuấn ạ!`
          : immersionPersona === 'Chủ tịch'
            ? `Em chào Chủ tịch Phạm Đức Việt ạ!`
            : `Xin chào quý khách đến với ${FLOORS[STAFF[idx].floor].short} ạ!`;
      showPlayerBubble(isChairmanSpot ? 'Chào Chủ tịch Phạm Đức Việt ạ!' : `Chào ${STAFF[idx].name}!`, 3800);
      if (greetingEnabled) {
        film3dVoiceActing.speakCueOnChannel('greeting', speakerName, reply);
      }
      if (!isChairmanSpot) {
        setSelected(idx);
      }
      return;
    }

    if (prompt.bubbleText) {
      showPlayerBubble(prompt.bubbleText, 4400);
    }
    if (prompt.triggerMeal) {
      mealStartRef.current = performance.now();
      appendHqEvent(simRef.current, 'Nhà ăn bắt đầu phục vụ cơm trưa (tương tác nhập vai).');
      triggerRerender();
    }
    if (prompt.triggerMeeting) {
      meetingUntilRef.current = performance.now() + 30000;
      appendHqEvent(simRef.current, 'Bắt đầu họp tiến độ tại tầng 6 (tương tác nhập vai).');
      triggerRerender();
    }
    if (voiceEnabled && prompt.narrationText) {
      film3dVoiceActing.speakCueOnChannel('narration', 'NEXUS AI', prompt.narrationText);
    }
  }, [greetingEnabled, immersionPersona, showPlayerBubble, teleportToCityLandmark, teleportToFloor, triggerRerender, voiceEnabled]);

  const setDpad = useCallback((x: number, y: number) => {
    dpadVecRef.current = { x, y };
  }, []);

  const selectStaff = (idx: number) => {
    setSelected(idx);
    if (team !== STAFF[idx].floor) {
      setTeam(STAFF[idx].floor);
    }
    if (voiceEnabled) {
      const member = STAFF[idx];
      const floorInfo = FLOORS[member.floor];
      const job = simRef.current.people[idx]?.job;
      const speakerTag = getStaffVoiceSpeakerTag(member.name, member.floor);
      let line = '';
      if (member.name.includes('Giám đốc') || member.name.includes('Đào Anh Tuấn')) {
        line = 'Đào Anh Tuấn, Giám đốc điều hành tại tầng 6, đang phụ trách tiến độ toàn bộ dự án của Nexus.';
      } else if (member.floor === 1) {
        line = `${member.name}, nhân sự nhà ăn tầng 1, phụ trách chuẩn bị và phục vụ suất ăn trưa.`;
      } else if (job) {
        line = `${member.name}, ${floorInfo.name}. Hiện đang thực hiện ${taskTitle(job)}.`;
      } else {
        line = `${member.name}, ${floorInfo.name}. Hiện đang trống việc và sẵn sàng nhận nhiệm vụ mới.`;
      }
      film3dVoiceActing.speakCueOnChannel('narration', speakerTag, line);
    }
  };

  const goToDirector = () => {
    showView(DIRECTOR_FLOOR);
    setSelected(STAFF.length - 1);
    setTeam(DIRECTOR_FLOOR);
  };

  const goToChair = () => {
    setView(DIRECTOR_FLOOR);
    cameraRef.current.chairFocus = true;
    cameraRef.current.angle = 0.51;
    cameraRef.current.tilt = 0.63;
    cameraRef.current.zoom = 1.32;
  };

  const handleRoleChange = (nextRole: HqActorRole) => {
    setRole(nextRole);
    roleRef.current = nextRole;
    if (nextRole === 'Giám đốc') goToDirector();
    else goToChair();
    triggerAllStaffGreeting(nextRole, { includeClock: false });
  };

  // Filtered roster
  const staffStatusOf = (index: number) => {
    const p = sim.people[index];
    if (p.job) return 'working';
    if (p.queue.length) return 'queued';
    return 'ready';
  };

  const keyword = staffSearch.trim().toLocaleLowerCase('vi');
  const filteringAll = Boolean(keyword) || staffStatus !== 'all';
  const visibleRoster = STAFF.map((s, idx) => ({ ...s, idx })).filter((s) => {
    if (!filteringAll && s.floor !== team) return false;
    if (keyword && !s.name.toLocaleLowerCase('vi').includes(keyword)) return false;
    if (staffStatus !== 'all' && staffStatusOf(s.idx) !== staffStatus) return false;
    return true;
  });

  // Selected person metrics
  const selectedPerson = sim.people[selected];
  const nowRef = sim.paused ? sim.pausedAt || Date.now() : Date.now();
  const jobSpan = selectedPerson.job
    ? Math.max(1, selectedPerson.job.end - selectedPerson.job.start)
    : 1;
  const selectedPercent = selectedPerson.job
    ? Math.round(100 * Math.max(0, Math.min(1, (nowRef - selectedPerson.job.start) / jobSpan)))
    : 0;

  const busyCount = sim.people.filter((p) => p.job).length;
  const queuedCount = sim.people.reduce((sum, p) => sum + p.queue.length, 0);
  const completedCount = sim.people.reduce((sum, p) => sum + p.done, 0);
  const pendingProposalsCount = sim.proposals.filter((p) => p.status === 'pending').length;

  // Current production project
  const currentProject =
    sim.production.find((p) => p.id === activeProjectId) ?? sim.production[0] ?? null;
  const currentProjectTask = sim.assignments.find(
    (a) => a.id === currentProject?.assignmentId
  );
  const currentProjectRelease = sim.proposals.find(
    (p) => p.id === currentProject?.releaseId
  );
  const canRetryStage = Boolean(
    currentProject &&
      currentProject.stage < 4 &&
      (!currentProjectTask || currentProjectTask.status === 'cancelled')
  );
  const productionSummary = !currentProject
    ? 'Duyệt đề xuất game để bắt đầu.'
    : currentProject.stage >= 5
      ? 'Đã duyệt phát hành'
      : currentProjectRelease
        ? currentProjectRelease.status === 'revision'
          ? 'Hồ sơ phát hành cần chỉnh sửa'
          : 'Chờ duyệt phát hành'
        : canRetryStage
          ? 'Đang vướng · Cần giao lại giai đoạn'
          : `${STAFF[currentProjectTask!.person]?.name || ''} · ${
              ASSIGNMENT_LABELS[currentProjectTask!.status] || currentProjectTask!.status
            }`;

  // Actions
  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = taskInput.trim();
    if (!title) return;
    queueHqAssignment(sim, selected, title, priorityInput, deadlineInput);
    appendHqEvent(sim, `${role} giao việc cho ${STAFF[selected].name} · ${title}`);
    setTaskInput('');
    setDeadlineInput('');
    setPriorityInput('Bình thường');
    setNotice(`Đã thêm vào hàng đợi của ${STAFF[selected].name}.`);
    tickHqSim(sim);
    persistSim();
    triggerRerender();
  };

  const handleToggleAuto = () => {
    sim.auto = !sim.auto;
    appendHqEvent(sim, sim.auto ? 'Bật chế độ tự giao việc.' : 'Tắt chế độ tự giao việc.');
    persistSim();
    triggerRerender();
  };

  const handleTogglePause = () => {
    const now = Date.now();
    if (sim.paused) {
      const duration = now - (sim.pausedAt || now);
      for (const p of sim.people) {
        if (p.job) {
          p.job.start += duration;
          p.job.end += duration;
        }
      }
      sim.paused = false;
      appendHqEvent(sim, 'Tiếp tục ca làm việc.');
    } else {
      sim.paused = true;
      sim.pausedAt = now;
      appendHqEvent(sim, 'Tạm dừng ca làm việc.');
    }
    persistSim();
    triggerRerender();
  };

  const handleResetData = () => {
    setConfirmModal({
      open: true,
      danger: true,
      message:
        'Đặt lại toàn bộ dữ liệu mô phỏng? Công việc, tiến độ, nhật ký và lịch sử hồ sơ hiện tại sẽ được đưa về mặc định.',
      onConfirm: () => {
        const fresh = createFreshHqState('Project Aurora');
        startHqProduction(fresh, fresh.name);
        appendHqEvent(fresh, 'Đặt lại dữ liệu hệ thống về trạng thái mặc định.');
        simRef.current = fresh;
        setSelected(0);
        setTeam(0);
        setProposalId(fresh.proposals[0]?.id ?? null);
        setActiveProjectId(fresh.production[0]?.id ?? null);
        mealStartRef.current = null;
        awayMapRef.current.clear();
        setNight(false);
        setNightOverride(null);
        setSeasonMode('realtime');
        setStaffSearch('');
        setStaffStatus('all');
        setTaskInput('');
        setNotice('Đã đặt lại dữ liệu về trạng thái ban đầu.');
        setBriefHistory([]);
        setBriefSnapshots([]);
        saveHqBriefData([], []);
        persistSim();
        showView(-1);
        triggerRerender();
      },
    });
  };

  const openProposalEditor = (item?: HqProposal | null) => {
    setEditingProposalId(item?.id ?? null);
    setPropType(item?.type ?? 0);
    setPropTeam(item?.team ?? (team === DIRECTOR_FLOOR ? 2 : team));
    setPropTitle(item?.title ?? '');
    setPropDetail(item?.detail ?? '');
    setProposalModalOpen(true);
  };

  const handleProposalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = propTitle.trim();
    const detail = propDetail.trim();
    if (!title || !detail) return;
    const existing = sim.proposals.find(
      (item) => item.id === editingProposalId && item.status === 'revision'
    );
    let targetId: number;
    if (existing) {
      Object.assign(existing, {
        title,
        detail,
        type: propType,
        team: propTeam,
        status: 'pending' as HqProposalStatus,
        note: '',
        decidedAt: null,
      });
      targetId = existing.id;
    } else {
      targetId = Math.max(0, ...sim.proposals.map((item) => item.id)) + 1;
      sim.proposals.unshift({
        id: targetId,
        type: propType,
        team: propTeam,
        title,
        detail,
        status: 'pending',
        note: '',
        decidedAt: null,
      });
    }
    const at = new Date().toISOString();
    sim.reviewHistory.unshift({
      proposalId: targetId,
      title,
      status: existing ? 'resubmitted' : 'submitted',
      note: '',
      actor: role,
      at,
    });
    sim.reviewHistory = sim.reviewHistory.slice(0, 500);
    appendHqEvent(
      sim,
      `${existing ? `${role} gửi lại hồ sơ: ` : `${role} trình hồ sơ: `}${title}`
    );
    setProposalId(targetId);
    setProposalModalOpen(false);
    setReviewNotice('Đã gửi hồ sơ chờ duyệt.');
    persistSim();
    triggerRerender();
    setReviewOpen(true);
  };

  const currentProposal =
    sim.proposals.find((p) => p.id === proposalId) ?? sim.proposals[0] ?? null;

  const handleProposalDecision = (decision: 'approved' | 'revision' | 'rejected') => {
    if (!currentProposal || currentProposal.status !== 'pending') return;
    const note = decisionNote.trim();
    if ((decision === 'revision' || decision === 'rejected') && !note) {
      setReviewNotice(
        decision === 'rejected'
          ? 'Vui lòng nhập lý do từ chối hồ sơ.'
          : 'Vui lòng nhập nội dung cần chỉnh sửa.'
      );
      return;
    }
    currentProposal.status = decision;
    currentProposal.note = note;
    currentProposal.decidedAt = new Date().toISOString();
    sim.reviewHistory.unshift({
      proposalId: currentProposal.id,
      title: currentProposal.title,
      status: decision,
      note,
      actor: role,
      at: currentProposal.decidedAt,
    });
    sim.reviewHistory = sim.reviewHistory.slice(0, 500);

    if (decision === 'approved') {
      const first = currentProposal.team * 4;
      const members = sim.people.slice(first, first + 4);
      const workload = (p: (typeof members)[number]) => p.queue.length + Number(Boolean(p.job));
      const recipient = members.reduce(
        (best, person, i) => (workload(person) < workload(members[best]) ? i : best),
        0
      );
      const index = first + recipient;

      if (currentProposal.releaseProject) {
        const project = sim.production.find((p) => p.id === currentProposal.releaseProject);
        if (project) {
          project.stage = PRODUCTION_STAGES.length;
          project.releaseId = null;
        }
        queueHqAssignment(sim, index, `Chuẩn bị phát hành bản dựng · ${currentProposal.title}`);
      } else if (currentProposal.type === 0) {
        const newProjId = startHqProduction(sim, currentProposal.title);
        setActiveProjectId(newProjId);
      } else {
        queueHqAssignment(sim, index, `Thực hiện hồ sơ · ${currentProposal.title}`);
      }
      setReviewNotice(`Đã duyệt và giao cho ${STAFF[index].name}.`);
    } else {
      if (currentProposal.releaseProject && decision === 'rejected') {
        const project = sim.production.find((p) => p.id === currentProposal.releaseProject);
        if (project) {
          project.releaseId = null;
          project.stage = 3;
          project.assignmentId = null;
        }
      }
      setReviewNotice(`${DECISION_LABELS[decision]}.`);
    }

    appendHqEvent(
      sim,
      `${role} ${DECISION_LABELS[decision].toLowerCase()}: ${currentProposal.title}`
    );
    setDecisionNote('');
    tickHqSim(sim);
    persistSim();
    triggerRerender();
  };

  const handleAskTopAi = async () => {
    const question = topAiInput.trim();
    if (!question) {
      setTopAiResult('Vui lòng nhập câu hỏi.');
      return;
    }
    setTopAiLoading(true);
    setTopAiResult('Đang phân tích dữ liệu studio...');
    const res = await askHqServerAi(question, sim);
    setTopAiLoading(false);
    if (res.answer) {
      setTopAiResult(res.answer);
    } else {
      const fallback = answerStudioAssistant(question, sim, briefSnapshots);
      setTopAiResult(`${res.error || 'Không gọi được AI máy chủ.'}\n\n${fallback}`);
    }
  };

  const executiveReportText = buildExecutiveReport(sim, role, briefSnapshots, hostSummary);

  const handleGenerateManualBrief = () => {
    const now = Date.now();
    const rep: HqBriefReport = { slot: 'thủ công', body: executiveReportText, now };
    const nextHistory = [rep, ...briefHistory].slice(0, 60);
    setBriefHistory(nextHistory);
    saveHqBriefData(nextHistory, briefSnapshots);
    setBriefAnswer('Đã lưu báo cáo hiện tại vào lịch sử.');
  };

  const handleDownloadBriefTxt = () => {
    const blob = new Blob([executiveReportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Bao_cao_Nexus_Brief.txt';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const locationLabel = cameraRef.current.chairFocus
    ? 'Tầng 6 · Phòng Chủ tịch'
    : view === -1
      ? 'Nexus · Toàn cảnh trụ sở'
      : view === -2
        ? 'Nexus · Mặt cắt 7 tầng'
        : `${FLOORS[view].short} · ${FLOORS[view].name}`;

  const historyPageSize = 30;
  const totalHistoryPages = Math.max(1, Math.ceil(sim.events.length / historyPageSize));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages - 1);
  const pagedEvents = sim.events.slice(
    safeHistoryPage * historyPageSize,
    (safeHistoryPage + 1) * historyPageSize
  );

  return (
    <div className="min-h-screen bg-[#050510] text-[#EAF6FF]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070a18]/92 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#e9c78c] to-[#b88940] font-display text-lg font-extrabold text-[#1a1610]">
              N
            </div>
            <div>
              <strong className="block font-display text-base font-bold text-[#EAF6FF]">
                Nexus Game Studio
              </strong>
              <span className="block text-xs text-slate-400">
                Hệ thống điều hành hợp nhất · Chủ tịch &amp; Giám đốc
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Trang chủ</span>
            </button>

            <button
              type="button"
              onClick={onOpenAnimatedMovie3D}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FF2DAA]/55 bg-[#FF2DAA]/18 px-3 py-2 text-xs font-bold text-[#ff85cb] transition hover:bg-[#FF2DAA]/30"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Phim Hoạt Hình 3D Mới</span>
            </button>

            <button
              type="button"
              onClick={onOpenTheaterPlayer}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/60"
            >
              <Film className="h-3.5 w-3.5 text-[#00F5FF]" />
              <span>Rạp phim 12 chương</span>
            </button>

            <button
              type="button"
              onClick={onOpenFilmStudio}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#00F5FF]/45 bg-[#00F5FF]/15 px-3 py-2 text-xs font-semibold text-[#00F5FF] transition hover:bg-[#00F5FF]/25"
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span>Film Studio</span>
            </button>

            <button
              type="button"
              onClick={onOpenDanceStudio}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#A855F7] via-[#2563EB] to-[#00F5FF] px-3.5 py-2 text-xs font-bold text-[#050510] shadow-[0_0_20px_rgba(168,85,247,0.35)] transition hover:brightness-110"
            >
              <Disc3 className="h-3.5 w-3.5" />
              <span>Nexus Dance Studio</span>
            </button>

            <button
              type="button"
              onClick={onToggleAmbient}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                ambientEnabled
                  ? 'border-[#00F5FF]/50 bg-[#00F5FF]/15 text-[#00F5FF]'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              {ambientEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{ambientEnabled ? 'Nhạc nền · Bật' : 'Nhạc nền · Tắt'}</span>
            </button>

            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0b1022] px-2.5 py-1.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#39483f] text-xs font-bold text-[#f4dba8]">
                {role === 'Giám đốc' ? 'T' : 'V'}
              </span>
              <div className="leading-tight">
                <span className="block text-xs font-bold text-[#EAF6FF]">
                  {role === 'Giám đốc' ? 'Đào Anh Tuấn' : 'Phạm Đức Việt'}
                </span>
                <select
                  aria-label="Chế độ điều hành"
                  value={role}
                  onChange={(e) => handleRoleChange(e.target.value as HqActorRole)}
                  className="bg-transparent text-[11px] font-medium text-[#e9c78c] focus:outline-none"
                >
                  <option value="Chủ tịch" className="bg-[#0b1022]">
                    Chủ tịch
                  </option>
                  <option value="Giám đốc" className="bg-[#0b1022]">
                    Giám đốc
                  </option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6">
        {/* Status Strip */}
        <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#0b1022]/85 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-xs font-semibold text-[#e9c78c]">
                Đồng bộ dữ liệu trụ sở
              </strong>
              <button
                type="button"
                onClick={() =>
                  onRequestConnectionModal('Máy chủ dữ liệu Nexus', '/api/state')
                }
                className="inline-flex items-center gap-1 text-[11px] text-[#00F5FF] hover:underline"
              >
                <Server className="h-3 w-3" />
                <span>API /state</span>
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-300">{syncText}</p>
            <p className="mt-1.5 font-mono-tabular text-[11px] text-slate-400">
              {busyCount}/{STAFF.length} nhân sự đang làm · {queuedCount} việc chờ ·{' '}
              {pendingProposalsCount} hồ sơ chờ duyệt
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0b1022]/85 p-3.5">
            <div className="flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-[#a6f2d1]" />
              <strong className="block text-xs font-semibold text-[#e9c78c]">
                Giám sát máy chạy Nexus
              </strong>
            </div>
            <pre className="mt-1.5 whitespace-pre-wrap font-mono-tabular text-xs leading-relaxed text-[#a6f2d1]">
              {hostSummary}
            </pre>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0b1022]/85 p-3.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#00F5FF]" />
              <strong className="block text-xs font-semibold text-[#e9c78c]">
                Hỏi AI về tình trạng studio
              </strong>
            </div>
            <div className="mt-1.5 flex gap-2">
              <input
                value={topAiInput}
                onChange={(e) => setTopAiInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAskTopAi();
                  }
                }}
                placeholder="VD: Tình trạng việc gấp, tiến độ và máy chủ?"
                className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1.5 text-xs text-[#EAF6FF]"
              />
              <button
                type="button"
                disabled={topAiLoading}
                onClick={() => void handleAskTopAi()}
                className="rounded-lg bg-[#e9c78c] px-3 py-1.5 text-xs font-bold text-[#1f1c16] hover:bg-[#f3d49d] disabled:opacity-50"
              >
                {topAiLoading ? 'Đang hỏi...' : 'Gửi AI'}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Dữ liệu nhiệm vụ, hồ sơ và thông số máy được gửi tới trợ lý AI máy chủ; không nhập thông tin bí mật.
            </p>
            {topAiResult && (
              <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/10 bg-[#050510]/80 p-2.5 text-[11px] leading-relaxed text-slate-200">
                {topAiResult}
              </pre>
            )}
          </div>
        </section>

        {/* Intro Row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#EAF6FF] sm:text-4xl">
              Trụ sở Nexus
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              7 tầng · 28 nhân viên ·{' '}
              <span className="font-mono-tabular font-semibold text-[#e9c78c]">{clockLabel}</span> ·
              Dự án <strong className="text-[#EAF6FF]">{sim.name}</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenDirectorHq}
              className="inline-flex items-center gap-2 rounded-xl border border-[#a6f2d1]/45 bg-[#a6f2d1]/12 px-4 py-2 text-xs font-semibold text-[#a6f2d1] transition hover:bg-[#a6f2d1]/22 whitespace-nowrap"
            >
              <span>Bản Giám đốc</span>
            </button>
            <button
              type="button"
              onClick={onOpenChairmanHq}
              className="inline-flex items-center gap-2 rounded-xl border border-[#e9c78c]/45 bg-[#e9c78c]/12 px-4 py-2 text-xs font-semibold text-[#e9c78c] transition hover:bg-[#e9c78c]/22 whitespace-nowrap"
            >
              <span>Bản Chủ tịch</span>
            </button>
            <button
              type="button"
              onClick={onOpenDanceStudio}
              className="inline-flex items-center gap-2 rounded-xl border border-[#A855F7]/50 bg-[#A855F7]/15 px-4 py-2 text-xs font-semibold text-[#00F5FF] transition hover:bg-[#A855F7]/25 whitespace-nowrap"
            >
              <Disc3 className="h-4 w-4" />
              <span>Sân khấu Nexus Dance Studio</span>
            </button>
            <button
              type="button"
              onClick={() => setBoardOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#e9c78c] px-4 py-2 text-xs font-bold text-[#1f1c16] transition hover:bg-[#f4d7a1] whitespace-nowrap"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Bảng điều hành</span>
            </button>
          </div>
        </div>

        {/* Collapsible 7 Departments */}
        <details className="rounded-xl border border-white/10 bg-[#0b1022]/80 px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-[#EAF6FF]">
            Giới thiệu 7 phòng ban &amp; sơ đồ trụ sở
          </summary>
          <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs font-bold text-[#e9c78c]">Tầng trệt · Lễ tân và vận hành</dt>
              <dd className="mt-0.5 text-xs text-slate-400">
                Đón khách, sắp xếp lịch họp và tiếp nhận yêu cầu nội bộ.
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[#e9c78c]">Tầng 1 · Nhà ăn</dt>
              <dd className="mt-0.5 text-xs text-slate-400">
                Chuẩn bị và phục vụ bữa trưa cho nhân viên.
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[#e9c78c]">Tầng 2 · Thiết kế game</dt>
              <dd className="mt-0.5 text-xs text-slate-400">
                Thiết kế màn chơi, cơ chế và cân bằng nhân vật.
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[#e9c78c]">Tầng 3 · Mỹ thuật và âm thanh</dt>
              <dd className="mt-0.5 text-xs text-slate-400">
                Dựng mô hình, làm hoạt ảnh và sản xuất âm thanh.
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[#e9c78c]">Tầng 4 · Lập trình</dt>
              <dd className="mt-0.5 text-xs text-slate-400">
                Tích hợp tài nguyên, sửa lỗi và tối ưu bản dựng.
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[#e9c78c]">Tầng 5 · Kiểm thử và phát hành</dt>
              <dd className="mt-0.5 text-xs text-slate-400">
                Kiểm tra bản dựng, xác nhận lỗi đã sửa và chuẩn bị hồ sơ phát hành.
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-[#e9c78c]">Tầng 6 · Ban điều hành</dt>
              <dd className="mt-0.5 text-xs text-slate-400">
                Chủ tịch và Giám đốc theo dõi tiến độ, tổ chức họp và duyệt đề xuất.
              </dd>
            </div>
          </dl>
        </details>

        {/* Main 3D HQ + Side Control Layout */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
          {/* Left: 3D Stage + Production Pipeline */}
          <section className="rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4">
            <nav className="flex flex-wrap gap-1.5 pb-3" aria-label="Góc nhìn trụ sở">
              {(
                [
                  ['Tòa nhà', -1],
                  ['Mở toàn bộ', -2],
                  ...FLOORS.map((f, i): [string, number] => [
                    i === 1 ? 'Tầng 1 · Nhà ăn' : f.short,
                    i,
                  ]),
                ] as Array<[string, number]>
              ).map(([label, n]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => showView(n)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    view === n
                      ? 'border-[#e9c78c] bg-[#e9c78c] text-[#1f1c16]'
                      : 'border-white/15 bg-[#050510]/70 text-slate-300 hover:border-white/30 hover:text-[#EAF6FF]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            <div className="relative overflow-hidden rounded-xl border border-white/15 bg-[#1b3243]">
              <HqCanvas3D
                simRef={simRef}
                view={view}
                selected={selected}
                night={effectiveNight}
                season={activeSeason}
                realEvent={realEvent}
                cameraRef={cameraRef}
                mealStartRef={mealStartRef}
                meetingUntilRef={meetingUntilRef}
                awayMapRef={awayMapRef}
                greetingWaveRef={greetingWaveRef}
                onSelectStaff={selectStaff}
                immersionActive={immersionActive}
                immersionPersona={immersionPersona}
                playerStateRef={playerStateRef}
                dpadVecRef={dpadVecRef}
                onNearbyChange={setNearbyPrompt}
                onInteractTrigger={handleImmersionInteract}
                ambientBubbleRef={ambientBubbleRef}
              />
              <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                <div className="rounded-lg border border-white/25 bg-[#0e1d2ae8] px-3 py-1.5 text-xs font-semibold text-[#fff8df]">
                  {locationLabel}
                </div>
                {immersionActive && (
                  <div
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-bold backdrop-blur-sm"
                    style={{
                      borderColor: `${PERSONA_META[immersionPersona].aura}99`,
                      backgroundColor: '#091522eb',
                      color: PERSONA_META[immersionPersona].accentHex,
                    }}
                  >
                    Đang hòa nhập · {PERSONA_META[immersionPersona].badge}
                  </div>
                )}
              </div>
              {immersionActive && (
                <>
                  {/* Compact On-Screen D-Pad (Bottom Left) */}
                  <div className="absolute bottom-3 left-3 grid grid-cols-3 gap-1 rounded-xl border border-white/20 bg-[#091522d8] p-1.5 backdrop-blur-sm">
                    <div />
                    <button
                      type="button"
                      aria-label="Đi lên"
                      onPointerDown={() => setDpad(0, -1)}
                      onPointerUp={() => setDpad(0, 0)}
                      onPointerLeave={() => setDpad(0, 0)}
                      onPointerCancel={() => setDpad(0, 0)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[#EAF6FF] active:bg-[#00F5FF]/35"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <div />
                    <button
                      type="button"
                      aria-label="Đi trái"
                      onPointerDown={() => setDpad(-1, 0)}
                      onPointerUp={() => setDpad(0, 0)}
                      onPointerLeave={() => setDpad(0, 0)}
                      onPointerCancel={() => setDpad(0, 0)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[#EAF6FF] active:bg-[#00F5FF]/35"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Đi xuống"
                      onPointerDown={() => setDpad(0, 1)}
                      onPointerUp={() => setDpad(0, 0)}
                      onPointerLeave={() => setDpad(0, 0)}
                      onPointerCancel={() => setDpad(0, 0)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[#EAF6FF] active:bg-[#00F5FF]/35"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Đi phải"
                      onPointerDown={() => setDpad(1, 0)}
                      onPointerUp={() => setDpad(0, 0)}
                      onPointerLeave={() => setDpad(0, 0)}
                      onPointerCancel={() => setDpad(0, 0)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[#EAF6FF] active:bg-[#00F5FF]/35"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Contextual Interaction Prompt (Bottom Center) */}
                  {nearbyPrompt && (
                    <button
                      type="button"
                      onClick={handleImmersionInteract}
                      style={{ borderColor: nearbyPrompt.accent }}
                      className="absolute bottom-3 left-1/2 flex max-w-[60%] -translate-x-1/2 items-center gap-2 rounded-xl border-2 bg-[#0b1926f2] px-4 py-2 text-xs font-bold text-[#fff8df] shadow-xl backdrop-blur-sm transition hover:scale-105"
                    >
                      <span
                        className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                        style={{ borderColor: nearbyPrompt.accent, color: nearbyPrompt.accent }}
                      >
                        E
                      </span>
                      <span className="truncate">{nearbyPrompt.actionLabel}</span>
                    </button>
                  )}

                  {/* Quick Floor / City Exit Buttons (Bottom Right) */}
                  <div className="absolute bottom-3 right-3 flex flex-col items-end gap-1.5">
                    {view >= 0 ? (
                      <>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={view >= FLOORS.length - 1}
                            onClick={() => teleportToFloor(Math.min(FLOORS.length - 1, view + 1))}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-[#091522e8] px-2.5 py-1.5 text-[11px] font-semibold text-[#EAF6FF] hover:border-[#00F5FF]/60 disabled:opacity-40"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                            <span>Lên T{Math.min(FLOORS.length - 1, view + 1)}</span>
                          </button>
                          <button
                            type="button"
                            disabled={view <= 0}
                            onClick={() => teleportToFloor(Math.max(0, view - 1))}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-[#091522e8] px-2.5 py-1.5 text-[11px] font-semibold text-[#EAF6FF] hover:border-[#00F5FF]/60 disabled:opacity-40"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                            <span>Xuống T{Math.max(0, view - 1)}</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => teleportToCityLandmark('hq_door')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#00F5FF]/60 bg-[#072638f0] px-3 py-1.5 text-[11px] font-bold text-[#bae6fd] hover:bg-[#0d3852]"
                        >
                          <DoorOpen className="h-3.5 w-3.5" />
                          <span>Ra thành phố</span>
                        </button>
                      </>
                    ) : (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => teleportToFloor(0)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e9c78c]/70 bg-[#3a2b14f0] px-3 py-1.5 text-[11px] font-bold text-[#fef3c7] hover:bg-[#4e391b]"
                        >
                          <DoorOpen className="h-3.5 w-3.5" />
                          <span>Vào công ty (T0)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => teleportToFloor(6)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#00F5FF]/50 bg-[#072638f0] px-2.5 py-1.5 text-[11px] font-bold text-[#bae6fd] hover:bg-[#0d3852]"
                        >
                          <Building2 className="h-3.5 w-3.5" />
                          <span>Lên T6</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
              {(greetingBanner || narrationBanner || chatterBanner) && !nearbyPrompt && (
                <div className="pointer-events-none absolute bottom-3 left-1/2 max-w-[92%] -translate-x-1/2 truncate rounded-lg border border-[#f5cd82]/80 bg-[#1a2634f2] px-4 py-1.5 text-xs font-bold text-[#fef3c7] shadow-lg backdrop-blur-sm">
                  {narrationBanner || greetingBanner || chatterBanner}
                </div>
              )}
              <div className="pointer-events-none absolute right-3 top-3 flex max-w-[66%] flex-col items-end gap-1.5 text-right">
                <div className="inline-flex flex-wrap items-center justify-end gap-1.5 rounded-lg border border-white/25 bg-[#0e1d2ae8] px-2.5 py-1 text-[11px] font-medium text-[#EAF6FF] backdrop-blur-sm">
                  <Clock className="h-3.5 w-3.5 text-[#00F5FF]" />
                  <span className="font-mono font-semibold text-[#fff8df]">
                    {realEvent.timeLabel}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span>{realEvent.dateLabel}</span>
                  {realEvent.lunarLabel && (
                    <>
                      <span className="text-slate-400">·</span>
                      <span className="text-[#e9c78c]">({realEvent.lunarLabel})</span>
                    </>
                  )}
                  <span className="text-slate-400">·</span>
                  <span>{realEvent.dayPhaseLabel}</span>
                  <span className="text-slate-400">·</span>
                  <span
                    className="font-semibold"
                    style={{ color: SEASON_METADATA[activeSeason].accentHex }}
                  >
                    {SEASON_METADATA[activeSeason].name}
                    {seasonMode === 'realtime' ? ' (Thực tế)' : ''}
                  </span>
                </div>
                {realEvent.eventLabel && (
                  <div
                    className="inline-flex items-center gap-1.5 rounded-lg border bg-[#0e1d2af0] px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm"
                    style={{
                      borderColor: `${realEvent.eventAccentHex ?? '#e9c78c'}88`,
                      color: realEvent.eventAccentHex ?? '#ffdfa4',
                    }}
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>{realEvent.eventLabel}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Camera & Environment Toolbar */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  cameraRef.current.angle -= 0.26;
                }}
                aria-label="Xoay trái"
                className="rounded-lg border border-white/15 bg-white/5 p-2 text-xs hover:border-[#00F5FF]/50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  cameraRef.current.angle += 0.26;
                }}
                aria-label="Xoay phải"
                className="rounded-lg border border-white/15 bg-white/5 p-2 text-xs hover:border-[#00F5FF]/50"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  cameraRef.current.zoom = Math.min(2.8, cameraRef.current.zoom * 1.17);
                }}
                aria-label="Phóng to"
                className="rounded-lg border border-white/15 bg-white/5 p-2 text-xs hover:border-[#00F5FF]/50"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  cameraRef.current.zoom = Math.max(0.38, cameraRef.current.zoom * 0.85);
                }}
                aria-label="Thu nhỏ"
                className="rounded-lg border border-white/15 bg-white/5 p-2 text-xs hover:border-[#00F5FF]/50"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  cameraRef.current = { angle: 0.62, tilt: 0.47, zoom: 1, chairFocus: false };
                }}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium hover:border-[#00F5FF]/50"
              >
                Đặt lại góc nhìn
              </button>
              <button
                type="button"
                onClick={() => {
                  showView(1);
                  mealStartRef.current = performance.now();
                  appendHqEvent(sim, 'Nhà ăn bắt đầu phục vụ cơm trưa.');
                  if (voiceEnabled) {
                    film3dVoiceActing.speakCueOnChannel(
                      'narration',
                      'NEXUS AI',
                      'Nhà ăn tầng 1 bắt đầu phục vụ suất ăn trưa.'
                    );
                  }
                  persistSim();
                  triggerRerender();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#e9c78c]/45 bg-[#3b3024] px-3 py-2 text-xs font-semibold text-[#ffdfa4] hover:bg-[#54412a]"
              >
                <Utensils className="h-3.5 w-3.5" />
                <span>Giờ ăn trưa</span>
              </button>
              <div className="inline-flex items-center overflow-hidden rounded-lg border border-white/15 bg-white/5">
                <button
                  type="button"
                  onClick={() => {
                    setNight(false);
                    setNightOverride(false);
                  }}
                  aria-pressed={!effectiveNight}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition ${
                    !effectiveNight
                      ? 'bg-[#e9c78c] text-[#1f1c16]'
                      : 'text-[#EAF6FF] hover:bg-white/10'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>Ban ngày</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNight(true);
                    setNightOverride(true);
                  }}
                  aria-pressed={effectiveNight}
                  className={`inline-flex items-center gap-1.5 border-l border-white/15 px-3 py-2 text-xs font-semibold transition ${
                    effectiveNight
                      ? 'bg-[#1e3a5f] text-[#EAF6FF]'
                      : 'text-[#EAF6FF] hover:bg-white/10'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>Ban đêm</span>
                </button>
              </div>
              <button
                type="button"
                onClick={handleToggleGreetings}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  greetingEnabled
                    ? 'border-[#e9c78c]/60 bg-[#e9c78c]/15 text-[#fef3c7] hover:bg-[#e9c78c]/25'
                    : 'border-rose-400/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                }`}
              >
                {greetingEnabled ? (
                  <MessageSquare className="h-3.5 w-3.5 text-[#e9c78c]" />
                ) : (
                  <MessageSquareOff className="h-3.5 w-3.5 text-rose-300" />
                )}
                <span>Chào hỏi: {greetingEnabled ? 'Bật' : 'Tắt hẳn'}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleVoice}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  voiceEnabled
                    ? 'border-[#00F5FF]/60 bg-[#00F5FF]/15 text-[#EAF6FF] hover:bg-[#00F5FF]/25'
                    : 'border-white/15 bg-white/5 text-slate-400 hover:text-[#EAF6FF]'
                }`}
              >
                {voiceEnabled ? (
                  <Mic className="h-3.5 w-3.5 text-[#00F5FF]" />
                ) : (
                  <MicOff className="h-3.5 w-3.5" />
                )}
                <span>Lồng tiếng: {voiceEnabled ? 'Bật' : 'Tắt'}</span>
              </button>
              {voiceEnabled && (
                <>
                  <button
                    type="button"
                    onClick={speakCompanyIntro}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#00F5FF]/40 bg-[#072638] px-3 py-2 text-xs font-semibold text-[#bae6fd] hover:bg-[#0d3852]"
                  >
                    <Building2 className="h-3.5 w-3.5 text-[#00F5FF]" />
                    <span>Thuyết minh Công ty</span>
                  </button>
                  <button
                    type="button"
                    onClick={speakCityIntro}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#a6f2d1]/40 bg-[#0c2e28] px-3 py-2 text-xs font-semibold text-[#a6f2d1] hover:bg-[#12423a]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#a6f2d1]" />
                    <span>Thuyết minh Thành phố</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleToggleChatter}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  chatterEnabled
                    ? 'border-[#34d399]/60 bg-[#34d399]/15 text-[#d1fae5] hover:bg-[#34d399]/25'
                    : 'border-white/15 bg-white/5 text-slate-400 hover:text-[#EAF6FF]'
                }`}
              >
                <Users className="h-3.5 w-3.5 text-[#34d399]" />
                <span>Đời thường: {chatterEnabled ? 'Bật' : 'Tắt'}</span>
              </button>
              {chatterEnabled && (
                <button
                  type="button"
                  onClick={() => playEverydayConversation(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#34d399]/40 bg-[#0a2e24] px-3 py-2 text-xs font-semibold text-[#a7f3d0] hover:bg-[#114234]"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-[#34d399]" />
                  <span>Nghe chuyện ngay</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleImmersion}
                aria-pressed={immersionActive}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                  immersionActive
                    ? 'border-[#00F5FF] bg-[#00F5FF] text-[#050510] shadow-md'
                    : 'border-[#00F5FF]/50 bg-[#072638] text-[#bae6fd] hover:bg-[#0d3852]'
                }`}
              >
                <PersonStanding className="h-3.5 w-3.5" />
                <span>{immersionActive ? 'Thoát hòa nhập' : 'Hòa nhập mô hình'}</span>
              </button>
              {greetingEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    triggerAllStaffGreeting(roleRef.current, {
                      includeClock: true,
                      forceGreeting: true,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#EAF6FF] hover:border-[#00F5FF]/50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#e9c78c]" />
                  <span>Toàn thể chào</span>
                </button>
              )}
            </div>
            {/* Immersion Persona & Quick Teleport Bar */}
            {immersionActive && (
              <div className="mt-2.5 flex flex-col gap-2 rounded-xl border border-[#00F5FF]/35 bg-[#071828]/85 p-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#00F5FF]">
                    <PersonStanding className="h-3.5 w-3.5" />
                    Nhân vật:
                  </span>
                  {(['Chủ tịch', 'Giám đốc', 'Khách'] as ImmersionPersona[]).map((p) => {
                    const active = immersionPersona === p;
                    const meta = PERSONA_META[p];
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setImmersionPersona(p);
                          showPlayerBubble(`Đã đổi sang vai ${meta.badge}!`, 3000);
                        }}
                        style={
                          active
                            ? {
                                borderColor: meta.aura,
                                backgroundColor: `${meta.aura}26`,
                                color: '#ffffff',
                              }
                            : undefined
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? 'shadow-sm'
                            : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        {meta.badge}
                      </button>
                    );
                  })}
                  <span className="ml-auto hidden text-[11px] text-slate-400 sm:inline">
                    WASD / Mũi tên để đi · Shift để chạy · Bấm mặt đất để tự bước · Phím E để tương tác
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#e9c78c]">
                    <Navigation className="h-3 w-3" />
                    Đi nhanh:
                  </span>
                  <button
                    type="button"
                    onClick={() => teleportToFloor(0)}
                    className="rounded-lg border border-[#e9c78c]/45 bg-[#3a2b14]/70 px-2.5 py-1 text-[11px] font-semibold text-[#fef3c7] hover:bg-[#523d1c]"
                  >
                    Sảnh T0
                  </button>
                  <button
                    type="button"
                    onClick={() => teleportToFloor(1)}
                    className="rounded-lg border border-[#e9c78c]/45 bg-[#3a2b14]/70 px-2.5 py-1 text-[11px] font-semibold text-[#fef3c7] hover:bg-[#523d1c]"
                  >
                    Nhà ăn T1
                  </button>
                  <button
                    type="button"
                    onClick={() => teleportToFloor(6)}
                    className="rounded-lg border border-[#e9c78c]/45 bg-[#3a2b14]/70 px-2.5 py-1 text-[11px] font-semibold text-[#fef3c7] hover:bg-[#523d1c]"
                  >
                    T6 Chủ tịch & GĐ
                  </button>
                  {CITY_LANDMARKS.filter((lm) => lm.id !== 'hq_door').map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => teleportToCityLandmark(lm.id)}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#EAF6FF] transition hover:border-[#00F5FF]/50 hover:bg-white/10"
                    >
                      {lm.shortLabel}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Compact Seasonal Mode Bar */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Mùa & Lễ hội:
              </span>
              {HQ_SEASON_BUTTONS.map(({ mode, label }) => {
                const isActive = seasonMode === mode;
                const Icon =
                  mode === 'realtime'
                    ? Clock
                    : mode === 'spring'
                      ? Flower2
                      : mode === 'summer'
                        ? Sun
                        : mode === 'fall'
                          ? Leaf
                          : mode === 'winter'
                            ? Snowflake
                            : Flame;
                const accent =
                  mode === 'realtime' ? '#00F5FF' : SEASON_METADATA[mode].accentHex;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleSelectSeasonMode(mode)}
                    style={
                      isActive
                        ? {
                            borderColor: accent,
                            backgroundColor: `${accent}26`,
                            color: '#fff8df',
                          }
                        : undefined
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      isActive
                        ? 'shadow-sm'
                        : 'border-white/15 bg-[#050510]/60 text-slate-300 hover:border-white/30 hover:text-[#EAF6FF]'
                    }`}
                  >
                    <Icon className="h-3 w-3" style={{ color: accent }} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Kéo để xoay · Cuộn để phóng to/thu nhỏ · Bấm nhân viên trong chế độ xem tầng
            </p>

            {/* Project Production Pipeline */}
            <div className="mt-4 rounded-xl border border-white/10 bg-[#050510]/65 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#EAF6FF]">Tiến độ dự án</h2>
                <select
                  aria-label="Chọn dự án"
                  value={currentProject?.id ?? ''}
                  onChange={(e) => setActiveProjectId(Number(e.target.value))}
                  className="rounded-lg border border-white/15 bg-[#0b1022] px-3 py-1.5 text-xs text-[#EAF6FF]"
                >
                  {sim.production.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {PRODUCTION_STAGES.map(([label], i) => {
                  const done = currentProject && i < currentProject.stage;
                  const cur = currentProject && i === currentProject.stage;
                  return (
                    <span
                      key={label}
                      className={`rounded-lg border px-2 py-2 text-center text-xs ${
                        cur
                          ? 'border-[#e9c78c] bg-[#e9c78c] font-bold text-[#1f1c16]'
                          : done
                            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                            : 'border-white/15 text-slate-400'
                      }`}
                    >
                      {label}
                    </span>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs text-slate-300">{productionSummary}</p>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    showView(DIRECTOR_FLOOR);
                    meetingUntilRef.current = performance.now() + 45000;
                    appendHqEvent(sim, `${role} triệu tập họp tiến độ.`);
                    if (voiceEnabled) {
                      film3dVoiceActing.speakCueOnChannel(
                        'narration',
                        'NARRATOR',
                        'Phòng điều hành tầng 6 bắt đầu phiên họp rà soát tiến độ dự án.'
                      );
                    }
                    persistSim();
                    triggerRerender();
                    setBriefingOpen(true);
                  }}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#EAF6FF] hover:border-[#00F5FF]/50"
                >
                  Họp tiến độ
                </button>
                {canRetryStage && currentProject && (
                  <button
                    type="button"
                    onClick={() => {
                      dispatchHqPhase(sim, currentProject);
                      tickHqSim(sim);
                      persistSim();
                      triggerRerender();
                    }}
                    className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200"
                  >
                    Giao lại giai đoạn
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Right: Studio Management Panel */}
          <aside className="space-y-4 rounded-2xl border border-white/10 bg-[#0b1022]/85 p-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#EAF6FF]">Điều hành studio</h2>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {role !== 'Giám đốc' && (
                  <button
                    type="button"
                    onClick={goToChair}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-semibold hover:border-[#e9c78c]/50"
                  >
                    Phòng Chủ tịch · Tầng 6
                  </button>
                )}
                <button
                  type="button"
                  onClick={goToDirector}
                  className={`rounded-lg border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-semibold hover:border-[#e9c78c]/50 ${
                    role === 'Giám đốc' ? 'col-span-2' : ''
                  }`}
                >
                  Phòng Giám đốc · Tầng 6
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (role === 'Giám đốc') goToDirector();
                    else goToChair();
                    setReviewOpen(true);
                  }}
                  className="col-span-2 flex items-center justify-center gap-2 rounded-lg bg-[#e9c78c] px-3 py-2 text-xs font-bold text-[#1f1c16] hover:bg-[#f4d7a1]"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>Duyệt hồ sơ ({pendingProposalsCount})</span>
                </button>
              </div>

              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={handleToggleAuto}
                  className={`flex-1 rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                    sim.auto
                      ? 'border-[#e9c78c] bg-[#e9c78c] text-[#1f1c16]'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  Tự giao việc {sim.auto ? '· Bật' : '· Tắt'}
                </button>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className={`flex-1 rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                    sim.paused
                      ? 'border-amber-400 bg-amber-400 text-slate-950'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  {sim.paused ? 'Tiếp tục ca' : 'Tạm dừng ca'}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {sim.paused
                  ? 'Ca làm việc đang tạm dừng. Hàng đợi và tiến độ được giữ nguyên.'
                  : sim.auto
                    ? 'Studio tự phân việc cho các phòng ban. Việc bạn giao được xếp trước việc tự động.'
                    : 'Studio chỉ xử lý những công việc bạn thêm vào hàng đợi.'}
              </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-white/10 bg-[#050510]/70 p-2.5">
                <strong className="block font-mono-tabular text-xl text-[#e9c78c]">
                  {busyCount}
                </strong>
                <span className="text-[11px] text-slate-400">Đang làm</span>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#050510]/70 p-2.5">
                <strong className="block font-mono-tabular text-xl text-[#00F5FF]">
                  {queuedCount}
                </strong>
                <span className="text-[11px] text-slate-400">Chờ xử lý</span>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#050510]/70 p-2.5">
                <strong className="block font-mono-tabular text-xl text-emerald-300">
                  {completedCount}
                </strong>
                <span className="text-[11px] text-slate-400">Đã xong</span>
              </div>
            </div>

            {/* 7-Department Collapsible Stats */}
            <details className="rounded-xl border border-white/10 bg-[#050510]/55 px-3 py-2">
              <summary className="cursor-pointer text-xs font-semibold text-[#EAF6FF]">
                Thống kê theo 7 phòng ban
              </summary>
              <div className="mt-2 space-y-1.5">
                {FLOORS.map((f, floorIdx) => {
                  const members = sim.people.slice(floorIdx * 4, floorIdx * 4 + 4);
                  const w = members.filter((p) => Boolean(p.job)).length;
                  const q = members.reduce((s, p) => s + p.queue.length, 0);
                  const d = members.reduce((s, p) => s + p.done, 0);
                  return (
                    <div
                      key={f.name}
                      className="rounded-lg border border-white/10 bg-[#0b1022] px-2.5 py-1.5 text-xs"
                    >
                      <strong className="block text-[#EAF6FF]">
                        {f.short} · {f.name}
                      </strong>
                      <span className="text-[11px] text-slate-400">
                        4 nhân viên · {w} đang làm · {q} chờ · {d} hoàn thành
                      </span>
                    </div>
                  );
                })}
              </div>
            </details>

            {/* Department & Staff Filter */}
            <div className="space-y-2 border-t border-white/10 pt-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Phòng ban</label>
                <select
                  value={team}
                  onChange={(e) => selectStaff(Number(e.target.value) * 4)}
                  className="w-full rounded-lg border border-white/15 bg-[#050510] px-2.5 py-2 text-xs text-[#EAF6FF]"
                >
                  {FLOORS.map((f, i) => (
                    <option key={f.name} value={i}>
                      {f.short} · {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Tìm nhân viên</label>
                  <input
                    type="search"
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    placeholder="Nhập tên..."
                    className="w-full rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1.5 text-xs text-[#EAF6FF]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Lọc trạng thái</label>
                  <select
                    value={staffStatus}
                    onChange={(e) =>
                      setStaffStatus(e.target.value as 'all' | 'working' | 'queued' | 'ready')
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1.5 text-xs text-[#EAF6FF]"
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="working">Đang làm</option>
                    <option value="queued">Chờ xử lý</option>
                    <option value="ready">Sẵn sàng</option>
                  </select>
                </div>
              </div>

              {/* Roster Grid */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {visibleRoster.length === 0 ? (
                  <p className="col-span-2 py-2 text-xs text-slate-400">
                    Không tìm thấy nhân viên phù hợp.
                  </p>
                ) : (
                  visibleRoster.map((s) => {
                    const isSel = s.idx === selected;
                    const st =
                      awayMapRef.current.get(s.idx) ??
                      (sim.people[s.idx].job
                        ? 'Đang làm'
                        : sim.people[s.idx].queue.length
                          ? 'Chờ xử lý'
                          : 'Sẵn sàng');
                    return (
                      <button
                        key={s.idx}
                        type="button"
                        onClick={() => selectStaff(s.idx)}
                        className={`rounded-lg border px-2.5 py-2 text-left transition ${
                          isSel
                            ? 'border-[#e9c78c] bg-[#e9c78c] text-[#1f1c16]'
                            : 'border-white/15 bg-[#050510]/65 text-[#EAF6FF] hover:border-white/30'
                        }`}
                      >
                        <span className="block truncate text-xs font-bold">
                          {filteringAll ? `${s.name} (${FLOORS[s.floor].short})` : s.name}
                        </span>
                        <small className="block truncate text-[11px] opacity-85">{st}</small>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="pt-1">
                <p className="text-xs text-slate-300">
                  {awayMapRef.current.has(selected)
                    ? `${awayMapRef.current.get(selected)} · `
                    : ''}
                  {selectedPerson.job
                    ? `${selectedPerson.job.title} · ${selectedPercent}%`
                    : 'Sẵn sàng nhận việc'}{' '}
                  · {selectedPerson.queue.length} việc chờ
                </p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-[#a6f2d1] transition-all duration-300"
                    style={{ width: `${selectedPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Assign Task Form */}
            <form onSubmit={handleAssignSubmit} className="space-y-2 border-t border-white/10 pt-3">
              <label className="block text-xs text-slate-300">
                Giao việc cho <strong className="text-[#e9c78c]">{STAFF[selected].name}</strong>
              </label>
              <input
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                required
                maxLength={90}
                placeholder="VD: Kiểm tra bản dựng"
                className="w-full rounded-lg border border-white/15 bg-[#050510] px-3 py-2 text-xs text-[#EAF6FF]"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Ưu tiên</label>
                  <select
                    value={priorityInput}
                    onChange={(e) =>
                      setPriorityInput(e.target.value as 'Bình thường' | 'Gấp')
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1.5 text-xs text-[#EAF6FF]"
                  >
                    <option value="Bình thường">Bình thường</option>
                    <option value="Gấp">Gấp</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-400">Hạn chót</label>
                  <input
                    type="date"
                    value={deadlineInput}
                    onChange={(e) => setDeadlineInput(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#050510] px-2.5 py-1.5 text-xs text-[#EAF6FF]"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#e9c78c] px-3 py-2 text-xs font-bold text-[#1f1c16] hover:bg-[#f4d7a1]"
                >
                  Thêm vào hàng đợi
                </button>
                <button
                  type="button"
                  onClick={() => openProposalEditor(null)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold hover:border-[#00F5FF]/50"
                >
                  Đề xuất dự án
                </button>
              </div>
              {notice && <p className="text-xs text-[#a6f2d1]">{notice}</p>}
            </form>

            {/* Employee Task Queue */}
            <div className="border-t border-white/10 pt-3">
              <h3 className="text-xs font-bold text-[#EAF6FF]">
                Công việc đang chờ của nhân viên
              </h3>
              <div className="mt-2 space-y-1.5">
                {selectedPerson.queue.length === 0 ? (
                  <p className="text-xs text-slate-400">Không có công việc đang chờ.</p>
                ) : (
                  selectedPerson.queue.map((entry, idx) => {
                    const title = taskTitle(entry);
                    const assignment =
                      typeof entry === 'object' && entry.assignmentId != null
                        ? sim.assignments.find((a) => a.id === entry.assignmentId)
                        : null;
                    return (
                      <div
                        key={`${title}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#050510]/65 px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="block truncate text-[#EAF6FF]">
                            {idx + 1}. {title}
                          </span>
                          {assignment && (assignment.priority === 'Gấp' || assignment.deadline) && (
                            <small className="text-[11px] text-amber-300">
                              {[
                                assignment.priority === 'Gấp' ? 'Ưu tiên: Gấp' : '',
                                assignment.deadline ? `Hạn: ${assignment.deadline}` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </small>
                          )}
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setEditTaskModal({ open: true, index: idx, value: title })
                            }
                            aria-label="Sửa công việc"
                            className="rounded border border-white/15 px-2 py-1 text-[11px] hover:border-[#00F5FF]/50"
                          >
                            <Edit3 className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmModal({
                                open: true,
                                danger: true,
                                message: `Hủy công việc "${title}" khỏi hàng đợi của ${STAFF[selected].name}?`,
                                onConfirm: () => {
                                  selectedPerson.queue.splice(idx, 1);
                                  if (assignment) setHqAssignmentStatus(sim, assignment.id, 'cancelled');
                                  appendHqEvent(
                                    sim,
                                    `${role} hủy công việc "${title}" của ${STAFF[selected].name}.`
                                  );
                                  persistSim();
                                  triggerRerender();
                                },
                              })
                            }
                            aria-label="Hủy công việc"
                            className="rounded border border-rose-400/35 bg-rose-500/15 px-2 py-1 text-[11px] text-rose-200"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Activity Log */}
            <div className="border-t border-white/10 pt-3">
              <h3 className="text-xs font-bold text-[#EAF6FF]">Nhật ký hoạt động</h3>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    exportHqCsv(sim);
                    setNotice('Đã xuất báo cáo CSV.');
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#a6f2d1] px-2.5 py-2 text-xs font-bold text-[#0f231e] hover:brightness-105"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Xuất CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetData}
                  className="flex-1 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                >
                  Đặt lại dữ liệu
                </button>
              </div>
              <div className="mt-2 divide-y divide-white/10 text-xs text-slate-300">
                {sim.events.slice(0, 5).map(([t, m], idx) => (
                  <p key={`${t}-${idx}`} className="py-1.5">
                    <span className="font-mono-tabular text-[11px] text-slate-400">{t}</span> · {m}
                  </p>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setHistoryPage(0);
                  setHistoryOpen(true);
                }}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold hover:border-[#00F5FF]/50"
              >
                <History className="h-3.5 w-3.5" />
                <span>Xem toàn bộ nhật ký ({sim.events.length})</span>
              </button>
            </div>
          </aside>
        </div>

        {/* Daily Executive Brief & Quick Assistant */}
        <section className="rounded-2xl border border-white/10 bg-[#0b1022]/85 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#EAF6FF]">
                NEXUS | BÁO CÁO ĐIỀU HÀNH HÀNG NGÀY
              </h2>
              <p className="text-xs text-slate-400">
                Dữ liệu mô phỏng nội bộ · Giờ Việt Nam (UTC+7)
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleGenerateManualBrief}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold hover:border-[#00F5FF]/50"
              >
                Tạo báo cáo ngay
              </button>
              <button
                type="button"
                onClick={handleDownloadBriefTxt}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold hover:border-[#00F5FF]/50"
              >
                Tải báo cáo TXT
              </button>
              <button
                type="button"
                onClick={() =>
                  setBriefAnswer(
                    briefHistory.length
                      ? briefHistory.map((x) => x.body).join('\n\n──────────\n\n')
                      : 'Chưa có báo cáo đã lưu.'
                  )
                }
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold hover:border-[#00F5FF]/50"
              >
                Báo cáo đã lưu ({briefHistory.length})
              </button>
            </div>
          </div>

          <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-white/10 bg-[#050510]/70 p-4 font-sans text-xs leading-relaxed text-slate-200">
            {executiveReportText}
          </pre>

          <div className="mt-5 border-t border-white/10 pt-4">
            <h3 className="font-display text-base font-bold text-[#EAF6FF]">
              Trợ lý Nexus · Truy vấn nhanh
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() =>
                    setBriefAnswer(answerStudioAssistant(cmd, sim, briefSnapshots))
                  }
                  className="rounded-lg border border-white/15 bg-[#050510]/75 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#00F5FF]/50 hover:text-[#00F5FF]"
                >
                  {cmd}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!briefQuery.trim()) return;
                setBriefAnswer(answerStudioAssistant(briefQuery, sim, briefSnapshots));
              }}
              className="mt-3 flex flex-wrap gap-2"
            >
              <input
                value={briefQuery}
                onChange={(e) => setBriefQuery(e.target.value)}
                placeholder="Ví dụ: xem cảnh báo"
                required
                className="min-w-[200px] flex-1 rounded-lg border border-white/15 bg-[#050510] px-3 py-2 text-xs text-[#EAF6FF]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#e9c78c] px-4 py-2 text-xs font-bold text-[#1f1c16]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Gửi</span>
              </button>
            </form>

            {briefAnswer && (
              <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-white/10 bg-[#050510]/85 p-3 font-sans text-xs leading-relaxed text-[#a6f2d1]">
                {briefAnswer}
              </pre>
            )}
          </div>
        </section>
      </main>

      {/* ===== Modals ===== */}

      {/* Board Dialog */}
      {boardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0b1022] p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#EAF6FF]">
                Bảng điều hành tổng hợp
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBoardOpen(false);
                    setReviewOpen(true);
                  }}
                  className="rounded-lg bg-[#e9c78c] px-3 py-1.5 text-xs font-bold text-[#1f1c16]"
                >
                  Xem hồ sơ cần duyệt
                </button>
                <button
                  type="button"
                  onClick={() => setBoardOpen(false)}
                  className="rounded-lg border border-white/15 p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <h3 className="mt-4 text-sm font-bold text-[#e9c78c]">Phòng ban</h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {FLOORS.map((f, i) => {
                const people = sim.people.slice(i * 4, i * 4 + 4);
                const w = people.filter((p) => p.job).length;
                const q = people.reduce((n, p) => n + p.queue.length, 0);
                return (
                  <button
                    key={f.name}
                    type="button"
                    onClick={() => {
                      setBoardOpen(false);
                      showView(i);
                      selectStaff(i * 4);
                    }}
                    className="rounded-xl border border-white/15 bg-[#050510]/70 p-3 text-left hover:border-[#00F5FF]/50"
                  >
                    <strong className="block text-xs text-[#EAF6FF]">{f.name}</strong>
                    <span className="mt-1 block text-[11px] text-slate-400">
                      {w} đang làm · {q} việc chờ
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#e9c78c]">Nhiệm vụ đã giao</h3>
              <select
                value={boardFilter}
                onChange={(e) => setBoardFilter(e.target.value)}
                className="rounded-lg border border-white/15 bg-[#050510] px-3 py-1.5 text-xs"
              >
                <option value="">Tất cả</option>
                <option value="queued">Chờ xử lý</option>
                <option value="active">Đang làm</option>
                <option value="done">Hoàn thành</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>

            <div className="mt-2 space-y-2">
              {sim.assignments
                .filter((a) => !boardFilter || a.status === boardFilter)
                .map((item) => {
                  const emp = STAFF[item.person] || STAFF[0];
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050510]/70 p-3 text-xs"
                    >
                      <div>
                        <strong
                          className={
                            item.priority === 'Gấp' ? 'text-[#f7cf96]' : 'text-[#EAF6FF]'
                          }
                        >
                          {item.title}
                        </strong>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {[
                            emp.name,
                            FLOORS[emp.floor].name,
                            ASSIGNMENT_LABELS[item.status] || item.status,
                            item.priority,
                            item.deadline ? `Hạn ${item.deadline}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      {item.status === 'queued' && (
                        <button
                          type="button"
                          onClick={() => {
                            const p = sim.people[item.person];
                            const idx = p.queue.findIndex(
                              (q) => typeof q === 'object' && q.assignmentId === item.id
                            );
                            if (idx >= 0) p.queue.splice(idx, 1);
                            setHqAssignmentStatus(sim, item.id, 'cancelled');
                            appendHqEvent(sim, `${role} hủy giao việc · ${item.title}`);
                            persistSim();
                            triggerRerender();
                            setBoardNotice(`Đã hủy giao việc ${item.title}.`);
                          }}
                          className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200"
                        >
                          Hủy giao việc
                        </button>
                      )}
                    </div>
                  );
                })}
              {sim.assignments.filter((a) => !boardFilter || a.status === boardFilter).length ===
                0 && <p className="text-xs text-slate-400">Chưa có nhiệm vụ trong danh sách này.</p>}
            </div>
            {boardNotice && <p className="mt-3 text-xs text-[#a6f2d1]">{boardNotice}</p>}
          </div>
        </div>
      )}

      {/* Review Proposals Dialog */}
      {reviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0b1022] p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#EAF6FF]">Hồ sơ trình duyệt</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openProposalEditor(null)}
                  className="rounded-lg bg-[#e9c78c] px-3 py-1.5 text-xs font-bold text-[#1f1c16]"
                >
                  Gửi đề xuất
                </button>
                <button
                  type="button"
                  onClick={() => setReviewOpen(false)}
                  className="rounded-lg border border-white/15 p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <label className="mt-4 block text-xs text-slate-400">Chọn hồ sơ</label>
            <select
              value={currentProposal?.id ?? ''}
              onChange={(e) => {
                setProposalId(Number(e.target.value));
                setReviewNotice('');
              }}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#050510] px-3 py-2 text-xs text-[#EAF6FF]"
            >
              {sim.proposals.map((item) => (
                <option key={item.id} value={item.id}>
                  {DECISION_LABELS[item.status]} · {item.title}
                </option>
              ))}
            </select>

            {currentProposal && (
              <div className="mt-4 rounded-xl border border-white/10 bg-[#050510]/70 p-4">
                <h3 className="font-display text-base font-bold text-[#EAF6FF]">
                  {currentProposal.title}
                </h3>
                <p className="mt-1 text-xs text-[#00F5FF]">
                  {PROPOSAL_TYPES[currentProposal.type]} · {FLOORS[currentProposal.team].name} ·{' '}
                  {DECISION_LABELS[currentProposal.status]}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                  {currentProposal.detail}
                </p>
                {(currentProposal.note || currentProposal.decidedAt) && (
                  <p className="mt-2 text-xs text-[#e9c78c]">
                    {currentProposal.note ? `Ý kiến phê duyệt: ${currentProposal.note}` : ''}{' '}
                    {currentProposal.decidedAt
                      ? `· Xử lý lúc: ${new Date(currentProposal.decidedAt).toLocaleString('vi-VN')}`
                      : ''}
                  </p>
                )}

                {currentProposal.status === 'pending' && (
                  <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                    <label className="block text-xs text-slate-400">Ý kiến phê duyệt</label>
                    <textarea
                      rows={2}
                      maxLength={250}
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      placeholder="Nhập nhận xét hoặc lý do (bắt buộc khi từ chối / yêu cầu sửa)..."
                      className="w-full rounded-lg border border-white/15 bg-[#0b1022] p-2.5 text-xs text-[#EAF6FF]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleProposalDecision('approved')}
                        className="rounded-lg bg-[#e9c78c] px-3 py-2 text-xs font-bold text-[#1f1c16]"
                      >
                        Duyệt và giao việc
                      </button>
                      <button
                        type="button"
                        onClick={() => handleProposalDecision('revision')}
                        className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold"
                      >
                        Yêu cầu chỉnh sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleProposalDecision('rejected')}
                        className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200"
                      >
                        Từ chối
                      </button>
                    </div>
                  </div>
                )}

                {currentProposal.status === 'revision' && (
                  <button
                    type="button"
                    onClick={() => openProposalEditor(currentProposal)}
                    className="mt-3 rounded-lg bg-[#00F5FF] px-3 py-2 text-xs font-bold text-[#050510]"
                  >
                    Sửa và gửi lại
                  </button>
                )}

                <h4 className="mt-4 text-xs font-bold text-slate-300">Lịch sử xử lý hồ sơ</h4>
                <div className="mt-2 space-y-1.5">
                  {sim.reviewHistory
                    .filter((r) => r.proposalId === currentProposal.id)
                    .slice(0, 20)
                    .map((r, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-white/10 bg-[#0b1022] p-2 text-xs text-slate-300"
                      >
                        <span>
                          {r.status === 'submitted'
                            ? 'Đã gửi hồ sơ'
                            : r.status === 'resubmitted'
                              ? 'Đã gửi lại hồ sơ'
                              : DECISION_LABELS[r.status] || r.status}{' '}
                          {r.actor ? `(${r.actor})` : ''}
                          {r.note ? ` · ${r.note}` : ''}
                        </span>
                        <small className="mt-0.5 block text-[11px] text-slate-500">
                          {r.at ? new Date(r.at).toLocaleString('vi-VN') : ''}
                        </small>
                      </div>
                    ))}
                </div>
              </div>
            )}
            {reviewNotice && <p className="mt-3 text-xs text-[#a6f2d1]">{reviewNotice}</p>}
          </div>
        </div>
      )}

      {/* Proposal Create/Edit Dialog */}
      {proposalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleProposalSubmit}
            className="w-full max-w-md space-y-3 rounded-2xl border border-white/15 bg-[#0b1022] p-6"
          >
            <h2 className="font-display text-lg font-bold text-[#EAF6FF]">
              {editingProposalId ? 'Chỉnh sửa đề xuất' : 'Gửi đề xuất'}
            </h2>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Loại hồ sơ</label>
              <select
                value={propType}
                onChange={(e) => setPropType(Number(e.target.value))}
                className="w-full rounded-lg border border-white/15 bg-[#050510] px-3 py-2 text-xs"
              >
                {PROPOSAL_TYPES.map((t, i) => (
                  <option key={t} value={i}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Phòng ban thực hiện</label>
              <select
                value={propTeam}
                onChange={(e) => setPropTeam(Number(e.target.value))}
                className="w-full rounded-lg border border-white/15 bg-[#050510] px-3 py-2 text-xs"
              >
                {FLOORS.map((f, i) => (
                  <option key={f.name} value={i}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Tên hồ sơ</label>
              <input
                value={propTitle}
                onChange={(e) => setPropTitle(e.target.value)}
                required
                maxLength={75}
                className="w-full rounded-lg border border-white/15 bg-[#050510] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Nội dung</label>
              <textarea
                rows={4}
                required
                maxLength={500}
                value={propDetail}
                onChange={(e) => setPropDetail(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#050510] p-2.5 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProposalModalOpen(false)}
                className="rounded-lg border border-white/15 px-3 py-2 text-xs"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#e9c78c] px-4 py-2 text-xs font-bold text-[#1f1c16]"
              >
                Trình duyệt
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Briefing Dialog */}
      {briefingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0b1022] p-6">
            <h2 className="font-display text-xl font-bold text-[#EAF6FF]">
              Họp tiến độ ban điều hành
            </h2>
            <div className="mt-4 space-y-2">
              {MEETING_MEMBERS.map((index) => {
                const t = STAFF[index].floor;
                const group = sim.people.slice(t * 4, t * 4 + 4);
                const proj = sim.production.find(
                  (p) => PRODUCTION_STAGES[p.stage]?.[1] === t
                );
                return (
                  <div
                    key={index}
                    className="rounded-xl border border-white/10 bg-[#050510]/70 p-3 text-xs"
                  >
                    <strong className="text-[#e9c78c]">
                      {STAFF[index].name} · {FLOORS[t].name}
                    </strong>
                    <p className="mt-1 text-slate-300">
                      {proj ? `${proj.title} · ${PRODUCTION_STAGES[proj.stage][0]} · ` : ''}
                      {group.filter((p) => p.job).length} đang làm,{' '}
                      {group.reduce((n, p) => n + p.queue.length, 0)} việc chờ.
                    </p>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setBriefingOpen(false)}
              className="mt-4 rounded-lg bg-[#e9c78c] px-4 py-2 text-xs font-bold text-[#1f1c16]"
            >
              Xem phòng họp
            </button>
          </div>
        </div>
      )}

      {/* Full History Dialog */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0b1022] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#EAF6FF]">
                Nhật ký hoạt động
              </h2>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  disabled={safeHistoryPage === 0}
                  onClick={() => setHistoryPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
                >
                  Trang trước
                </button>
                <span className="font-mono-tabular text-slate-300">
                  Trang {safeHistoryPage + 1}/{totalHistoryPages} · {sim.events.length} sự kiện
                </span>
                <button
                  type="button"
                  disabled={safeHistoryPage >= totalHistoryPages - 1}
                  onClick={() => setHistoryPage((p) => p + 1)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
                >
                  Trang sau
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  className="rounded-lg border border-white/15 p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <ol className="mt-4 space-y-1.5 text-xs text-slate-300">
              {pagedEvents.map(([t, m], idx) => (
                <li
                  key={`${t}-${idx}`}
                  className="rounded-lg border border-white/10 bg-[#050510]/65 px-3 py-2"
                >
                  <span className="font-mono-tabular text-slate-400">{t}</span> · {m}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Edit Queued Task Modal */}
      {editTaskModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = editTaskModal.value.trim();
              if (!val) return;
              const entry = selectedPerson.queue[editTaskModal.index];
              if (typeof entry === 'string') {
                selectedPerson.queue[editTaskModal.index] = val;
              } else if (entry) {
                entry.title = val;
                const a = sim.assignments.find((x) => x.id === entry.assignmentId);
                if (a) a.title = val;
              }
              appendHqEvent(
                sim,
                `${role} sửa việc chờ của ${STAFF[selected].name} thành "${val}".`
              );
              setEditTaskModal({ open: false, index: -1, value: '' });
              persistSim();
              triggerRerender();
            }}
            className="w-full max-w-md space-y-3 rounded-2xl border border-white/15 bg-[#0b1022] p-6"
          >
            <h2 className="font-display text-lg font-bold text-[#EAF6FF]">
              Sửa công việc đang chờ
            </h2>
            <input
              value={editTaskModal.value}
              onChange={(e) =>
                setEditTaskModal((prev) => ({ ...prev, value: e.target.value }))
              }
              required
              maxLength={90}
              className="w-full rounded-lg border border-white/15 bg-[#050510] px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTaskModal({ open: false, index: -1, value: '' })}
                className="rounded-lg border border-white/15 px-3 py-2 text-xs"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#e9c78c] px-4 py-2 text-xs font-bold text-[#1f1c16]"
              >
                Lưu thay đổi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0b1022] p-6">
            <h2 className="font-display text-lg font-bold text-[#EAF6FF]">Xác nhận thao tác</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {confirmModal.message}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setConfirmModal({ open: false, message: '', danger: false, onConfirm: null })
                }
                className="rounded-lg border border-white/15 px-3 py-2 text-xs"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmModal.onConfirm?.();
                  setConfirmModal({ open: false, message: '', danger: false, onConfirm: null });
                }}
                className={`rounded-lg px-4 py-2 text-xs font-bold ${
                  confirmModal.danger
                    ? 'bg-rose-500 text-white'
                    : 'bg-[#e9c78c] text-[#1f1c16]'
                }`}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
