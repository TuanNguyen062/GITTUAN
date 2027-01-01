export type AppView =
  | 'home'
  | 'company'
  | 'hq_director'
  | 'hq_chairman'
  | 'dance'
  | 'film_studio'
  | 'film_player'
  | 'film_3d'
  | 'exoplanet';

export type TrackSource = 'youtube' | 'local';

export type StageMode =
  | 'neon'
  | 'concert'
  | 'hologram'
  | 'galaxy'
  | 'dark'
  | 'music_only';

export type VisualizerStyle = 'bars' | 'wave' | 'circular';

export type RepeatMode = 'off' | 'one' | 'all';

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  duration: number;
  source: TrackSource;
  youtubeId?: string;
  youtubeUrl?: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  coverDataUrl?: string;
  addedAt: number;
  order: number;
}

export interface DanceVideoMeta {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  duration: number;
  updatedAt: number;
}

export interface StudioSettings {
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  stageMode: StageMode;
  visualizerStyle: VisualizerStyle;
  visualizerEnabled: boolean;
  lightIntensity: number;
  syncOffsetMs: number;
  videoLoop: boolean;
  ambientMusicEnabled: boolean;
  eqBands: [number, number, number, number, number];
  activeTrackId: string | null;
}

export interface AudioReactiveMetrics {
  bass: number;
  mid: number;
  treble: number;
  energy: number;
  isSimulated: boolean;
}

export interface SystemBanner {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

/* ===== Nexus Game Studio Company HQ Types ===== */

export type HqActorRole = 'Chủ tịch' | 'Giám đốc';
export type HqProposalStatus = 'pending' | 'approved' | 'revision' | 'rejected';
export type HqAssignmentStatus = 'queued' | 'active' | 'done' | 'cancelled';

export interface HqQueueEntry {
  title: string;
  assignmentId?: number;
  priority?: 'Bình thường' | 'Gấp';
}

export interface HqPersonJob {
  title: string;
  assignmentId?: number;
  start: number;
  end: number;
}

export interface HqPersonState {
  queue: Array<string | HqQueueEntry>;
  job: HqPersonJob | null;
  done: number;
}

export interface HqAssignment {
  id: number;
  person: number;
  title: string;
  priority: 'Bình thường' | 'Gấp';
  deadline: string;
  status: HqAssignmentStatus;
}

export interface HqProductionProject {
  id: number;
  title: string;
  stage: number;
  assignmentId?: number | null;
  releaseId?: number | null;
}

export interface HqProposal {
  id: number;
  type: number;
  team: number;
  title: string;
  detail: string;
  status: HqProposalStatus;
  note?: string;
  decidedAt?: string | null;
  releaseProject?: number;
}

export interface HqReviewRecord {
  proposalId: number;
  title: string;
  status: string;
  note: string;
  actor: string;
  at: string;
}

export interface HqSimState {
  name: string;
  auto: boolean;
  paused: boolean;
  pausedAt?: number;
  nextAuto?: number;
  people: HqPersonState[];
  events: Array<[string, string]>;
  assignments: HqAssignment[];
  production: HqProductionProject[];
  proposals: HqProposal[];
  reviewHistory: HqReviewRecord[];
  cursor: number;
}

export interface HqBriefReport {
  slot: string;
  body: string;
  now: number;
}

export interface HqBriefSnapshot {
  now: number;
  working: number;
  waiting: number;
  done: number;
}

export interface HqHostStats {
  cpu: number;
  ram: string;
  disk: string;
  gpu: string;
}
