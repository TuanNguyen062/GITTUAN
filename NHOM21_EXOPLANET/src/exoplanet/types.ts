import { SeasonId, WeatherId } from './seasonsWeather';
import { BuildingTypeId } from './survivalSystems';

export type ExoplanetScreen = 'menu' | 'playing' | 'paused';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type CameraPerspective = 'fps' | 'tps';

export interface ExoplanetSettings {
  graphicsQuality: GraphicsQuality;
  fov: number;
  mouseSensitivity: number;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  invertY: boolean;
  // World Season & Time Settings
  daysPerSeason: number;
  minutesPerDay: number;
  timeScale: number;
  seasonOverride: 'auto' | SeasonId;
  weatherOverride: 'auto' | WeatherId;
}

export const DEFAULT_EXOPLANET_SETTINGS: ExoplanetSettings = {
  graphicsQuality: 'high',
  fov: 75,
  mouseSensitivity: 1.0,
  masterVolume: 0.8,
  musicVolume: 0.65,
  sfxVolume: 0.85,
  invertY: false,
  daysPerSeason: 15,
  minutesPerDay: 40,
  timeScale: 1.0,
  seasonOverride: 'auto',
  weatherOverride: 'auto',
};

export interface WorldCollider {
  x: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
  kind: 'tree' | 'rock' | 'ship' | 'crystal' | 'building';
}

export interface InventorySlot {
  itemId: string;
  count: number;
}

export interface SurvivalVitals {
  health: number;
  hunger: number;
  thirst: number;
  oxygen: number;
  stamina: number;
  suitEnergy: number;
}

export interface PlacedBuilding {
  id: string;
  type: BuildingTypeId;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface HotbarSlotItem {
  slot: number;
  id: string;
  name: string;
  icon: string;
  count: number;
}

export const INITIAL_HOTBAR_ITEMS: HotbarSlotItem[] = [
  { slot: 1, id: 'mining_tool', name: 'Công cụ khai thác', icon: '/assets/icons/mining_tool.svg', count: 1 },
  { slot: 2, id: 'scanner', name: 'Máy quét tài nguyên', icon: '/assets/icons/scanner.svg', count: 1 },
  { slot: 3, id: 'flashlight', name: 'Đèn chiếu sáng', icon: '/assets/icons/flashlight.svg', count: 1 },
  { slot: 4, id: 'oxygen_tank', name: 'Bình Oxy', icon: '/assets/icons/oxygen_tank.svg', count: 2 },
  { slot: 5, id: 'water_flask', name: 'Bình chứa nước', icon: '/assets/icons/water_flask.svg', count: 2 },
  { slot: 6, id: 'ration_pack', name: 'Thực phẩm sinh tồn', icon: '/assets/icons/ration_pack.svg', count: 3 },
  { slot: 7, id: 'energy_cell', name: 'Pin năng lượng', icon: '/assets/icons/energy_cell.svg', count: 2 },
  { slot: 8, id: 'repair_kit', name: 'Bộ sửa chữa', icon: '/assets/icons/repair_kit.svg', count: 1 },
];

export interface ExoplanetTelemetry {
  x: number;
  y: number;
  z: number;
  yawDeg: number;
  zoneName: string;
  perspective: CameraPerspective;
  flashlightOn: boolean;
  crouching: boolean;
  sprinting: boolean;
  grounded: boolean;
  pointerLocked: boolean;
  fps: number;
  selectedSlot: number;
  timeOfDayHour: number;
  isNight: boolean;
  temperatureC: number;
  season: SeasonId;
  dayNumber: number;
  weather: WeatherId;
  interactPrompt: string | null;
}

export interface ExoplanetSaveData {
  id: string;
  name: string;
  savedAt: number;
  playerPos: [number, number, number];
  yaw: number;
  pitch: number;
  perspective: CameraPerspective;
  flashlightOn: boolean;
  zoneName: string;
  playTimeSec: number;
  // Stage 2+ backward-compatible fields
  worldTimeSec?: number;
  vitals?: SurvivalVitals;
  inventory?: Array<InventorySlot | null>;
  buildings?: PlacedBuilding[];
  completedQuests?: string[];
}
