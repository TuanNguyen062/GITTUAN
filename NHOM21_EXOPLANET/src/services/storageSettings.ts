import { AppView, StudioSettings } from '../types/nexus';

const SETTINGS_KEY = 'nexus_dance_studio_settings_v1';
const VIEW_KEY = 'nexus_active_view_v1';

export const DEFAULT_STUDIO_SETTINGS: StudioSettings = {
  volume: 80,
  muted: false,
  shuffle: false,
  repeat: 'all',
  stageMode: 'neon',
  visualizerStyle: 'bars',
  visualizerEnabled: true,
  lightIntensity: 85,
  syncOffsetMs: 0,
  videoLoop: true,
  ambientMusicEnabled: false,
  eqBands: [0, 0, 0, 0, 0],
  activeTrackId: 'default-neon-a2o-lite',
};

export function loadStudioSettings(): StudioSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_STUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<StudioSettings>;
    return {
      ...DEFAULT_STUDIO_SETTINGS,
      ...parsed,
      eqBands:
        Array.isArray(parsed.eqBands) && parsed.eqBands.length === 5
          ? (parsed.eqBands.map((v) =>
              typeof v === 'number' && Number.isFinite(v) ? Math.max(-12, Math.min(12, v)) : 0
            ) as [number, number, number, number, number])
          : [...DEFAULT_STUDIO_SETTINGS.eqBands],
    };
  } catch {
    return { ...DEFAULT_STUDIO_SETTINGS };
  }
}

export function saveStudioSettings(settings: StudioSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Bỏ qua nếu trình duyệt chặn LocalStorage
  }
}

export function loadLastView(): AppView {
  try {
    const v = window.localStorage.getItem(VIEW_KEY);
    if (
      v === 'dance' ||
      v === 'company' ||
      v === 'hq_director' ||
      v === 'hq_chairman' ||
      v === 'film_studio' ||
      v === 'film_player' ||
      v === 'film_3d' ||
      v === 'exoplanet'
    ) {
      return v;
    }
    return 'home';
  } catch {
    return 'home';
  }
}

export function saveLastView(view: AppView): void {
  try {
    window.localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Bỏ qua nếu LocalStorage không khả dụng
  }
}
