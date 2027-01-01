export type FilmStudioTab =
  | 'overview'
  | 'script'
  | 'characters'
  | 'storyboard'
  | 'video'
  | 'post'
  | 'assets';

export type GeminiVoiceName = 'Charon' | 'Fenrir' | 'Puck' | 'Kore' | 'Zephyr';

export interface FilmCharacterProfile {
  id: string;
  code: string;
  name: string;
  role: string;
  age?: string;
  personality: string;
  outfit: string;
  voiceDescription: string;
  defaultVoice: GeminiVoiceName;
  voiceStylePrompt: string;
  defaultImageUrl?: string;
  svgVariant: 'chairman' | 'director' | 'tech' | 'ai' | 'team' | 'dancers';
  customImageAssetIds: string[];
  notes: string;
}

export interface FilmLocationProfile {
  id: string;
  code: string;
  name: string;
  floor: string;
  description: string;
  lightingPalette: string;
  defaultImageUrl?: string;
  svgVariant:
    | 'city'
    | 'hq'
    | 'lobby'
    | 'chairman_office'
    | 'director_office'
    | 'boardroom'
    | 'ai_center'
    | 'dev_lab'
    | 'virtual_world'
    | 'auditorium'
    | 'dance_studio';
  customImageAssetId?: string;
}

export interface FilmDialogueLine {
  id: string;
  speaker: string;
  characterId: string;
  text: string;
  offsetSec: number;
  durationSec: number;
  audioAssetId?: string;
}

export interface FilmShotItem {
  id: string;
  sceneNumber: number;
  shotOrder: number;
  timeRange: string;
  startOffsetSec: number;
  endOffsetSec: number;
  cameraMove: string;
  description: string;
  veoShotPrompt: string;
  storyboardSvgType: string;
  customImageAssetId?: string;
}

export interface FilmVideoClipVersion {
  id: string;
  sceneNumber: number;
  assetId: string;
  fileName: string;
  sourceTool: 'Google Veo' | 'Kling AI' | 'Máy tính / Khác';
  durationSec: number;
  width?: number;
  height?: number;
  trimStartSec: number;
  trimEndSec: number;
  orderIndex: number;
  createdAt: number;
  notes?: string;
}

export interface FilmScene {
  sceneNumber: number;
  actTitle: string;
  title: string;
  timecodeLabel: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  visualSummary: string;
  narrationSummary: string;
  audioNote: string;
  musicMood: string;
  englishPrompt: string;
  referenceImageUrl?: string;
  characterIds: string[];
  locationIds: string[];
  dialogues: FilmDialogueLine[];
  shots: FilmShotItem[];
  activeVideoVersionId?: string | null;
  videoVersions: FilmVideoClipVersion[];
}

export interface FilmAudioTrackItem {
  id: string;
  category: 'music' | 'sfx' | 'dialogue';
  title: string;
  sceneNumber?: number;
  startSec: number;
  durationSec: number;
  volume: number;
  assetId: string;
  sourceLabel: string;
  createdAt: number;
}

export interface FilmSubtitleCue {
  id: string;
  sceneNumber: number;
  speaker: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface FilmAssetMeta {
  id: string;
  kind: 'image' | 'video' | 'audio';
  name: string;
  mimeType: string;
  size: number;
  durationSec?: number;
  width?: number;
  height?: number;
  sourceLabel: string;
  createdAt: number;
  linkedTarget?: string;
}

export interface FilmMixSettings {
  videoAudioVolume: number;
  dialogueVolume: number;
  musicVolume: number;
  sfxVolume: number;
  subtitlesEnabled: boolean;
}

export interface FilmProjectState {
  version: number;
  updatedAt: number;
  filmTitle: string;
  vietnameseTitle: string;
  studioName: string;
  genre: string;
  era: string;
  targetDurationSec: number;
  targetResolution: string;
  aspectRatio: string;
  fps: number;
  logline: string;
  synopsis: string;
  masterStylePrompt: string;
  negativePrompt: string;
  posterAssetId?: string;
  defaultPosterUrl: string;
  characters: FilmCharacterProfile[];
  locations: FilmLocationProfile[];
  scenes: FilmScene[];
  audioTracks: FilmAudioTrackItem[];
  subtitles: FilmSubtitleCue[];
  mix: FilmMixSettings;
  checklistDone: Record<string, boolean>;
}

export interface FilmServerCapabilities {
  hasGeminiKey: boolean;
  scriptAnalysisAvailable: boolean;
  ttsAvailable: boolean;
  paidMediaApiEnabled: boolean;
  scriptModel: string;
  ttsModel: string;
  multiSpeakerTtsModel: string;
  paidModelsNotice: string;
}
