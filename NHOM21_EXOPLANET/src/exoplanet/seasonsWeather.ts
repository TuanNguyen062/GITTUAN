export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherId =
  | 'sunny'
  | 'cloudy'
  | 'rain'
  | 'thunderstorm'
  | 'windy'
  | 'foggy'
  | 'snow'
  | 'blizzard'
  | 'dust_storm'
  | 'acid_rain'
  | 'ion_storm'
  | 'aurora'
  | 'double_eclipse';

export interface SeasonMetadata {
  id: SeasonId;
  label: string;
  description: string;
  baseTempC: number;
  solarMultiplier: number;
  foliageHex: number;
  groundTintHex: number;
}

export const SEASONS: Record<SeasonId, SeasonMetadata> = {
  spring: {
    id: 'spring',
    label: 'Mùa Xuân',
    description: 'Cây xanh tươi, hoa nở rộ, mưa nhẹ và thực vật phát triển mạnh.',
    baseTempC: 21,
    solarMultiplier: 1.0,
    foliageHex: 0x16805a,
    groundTintHex: 0x1a4b45,
  },
  summer: {
    id: 'summer',
    label: 'Mùa Hè',
    description: 'Ánh sáng mạnh, nhiệt độ cao, giông bão và bão ion xuất hiện.',
    baseTempC: 32,
    solarMultiplier: 1.35,
    foliageHex: 0x0f5e42,
    groundTintHex: 0x264b3b,
  },
  autumn: {
    id: 'autumn',
    label: 'Mùa Thu',
    description: 'Lá đỏ vàng tím, lá rơi trong sương mù, mùa thu hoạch.',
    baseTempC: 16,
    solarMultiplier: 0.85,
    foliageHex: 0xd97706,
    groundTintHex: 0x4b3828,
  },
  winter: {
    id: 'winter',
    label: 'Mùa Đông',
    description: 'Tuyết rơi, cây phủ tuyết, hồ đóng băng và nhiệt độ xuống thấp.',
    baseTempC: -6,
    solarMultiplier: 0.6,
    foliageHex: 0xcbd5e1,
    groundTintHex: 0x9fb3c4,
  },
};

export const SEASON_ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

export interface WeatherMetadata {
  id: WeatherId;
  label: string;
  tempDeltaC: number;
  fogDensity: number;
  windStrength: number;
  solarFactor: number;
  suitDrainPerSec: number;
  warningText?: string;
}

export const WEATHERS: Record<WeatherId, WeatherMetadata> = {
  sunny: {
    id: 'sunny',
    label: 'Nắng quang đãng',
    tempDeltaC: 4,
    fogDensity: 0.0042,
    windStrength: 0.6,
    solarFactor: 1.15,
    suitDrainPerSec: 0,
  },
  cloudy: {
    id: 'cloudy',
    label: 'Nhiều mây',
    tempDeltaC: -1,
    fogDensity: 0.0062,
    windStrength: 0.9,
    solarFactor: 0.72,
    suitDrainPerSec: 0,
  },
  rain: {
    id: 'rain',
    label: 'Mưa nhẹ',
    tempDeltaC: -3,
    fogDensity: 0.0085,
    windStrength: 1.25,
    solarFactor: 0.55,
    suitDrainPerSec: 0.04,
  },
  thunderstorm: {
    id: 'thunderstorm',
    label: 'Giông bão',
    tempDeltaC: -5,
    fogDensity: 0.011,
    windStrength: 2.1,
    solarFactor: 0.35,
    suitDrainPerSec: 0.08,
    warningText: 'Cảnh báo giông bão mạnh!',
  },
  windy: {
    id: 'windy',
    label: 'Gió lớn',
    tempDeltaC: -3,
    fogDensity: 0.0058,
    windStrength: 2.3,
    solarFactor: 0.9,
    suitDrainPerSec: 0.02,
  },
  foggy: {
    id: 'foggy',
    label: 'Sương mù dày',
    tempDeltaC: -2,
    fogDensity: 0.0165,
    windStrength: 0.5,
    solarFactor: 0.5,
    suitDrainPerSec: 0.02,
  },
  snow: {
    id: 'snow',
    label: 'Tuyết rơi',
    tempDeltaC: -8,
    fogDensity: 0.0095,
    windStrength: 1.0,
    solarFactor: 0.58,
    suitDrainPerSec: 0.12,
    warningText: 'Nhiệt độ giảm sâu do tuyết rơi!',
  },
  blizzard: {
    id: 'blizzard',
    label: 'Bão tuyết',
    tempDeltaC: -15,
    fogDensity: 0.019,
    windStrength: 2.8,
    solarFactor: 0.25,
    suitDrainPerSec: 0.24,
    warningText: 'CẢNH BÁO BÃO TUYẾT: Mất nhiệt nhanh!',
  },
  dust_storm: {
    id: 'dust_storm',
    label: 'Bão bụi X-47',
    tempDeltaC: 5,
    fogDensity: 0.018,
    windStrength: 2.5,
    solarFactor: 0.32,
    suitDrainPerSec: 0.1,
    warningText: 'Cảnh báo bão bụi giảm tầm nhìn!',
  },
  acid_rain: {
    id: 'acid_rain',
    label: 'Mưa axit hư cấu',
    tempDeltaC: 1,
    fogDensity: 0.012,
    windStrength: 1.4,
    solarFactor: 0.42,
    suitDrainPerSec: 0.28,
    warningText: 'CẢNH BÁO MƯA AXIT: Vỏ giáp đang bị ăn mòn!',
  },
  ion_storm: {
    id: 'ion_storm',
    label: 'Bão Ion khí quyển',
    tempDeltaC: 2,
    fogDensity: 0.009,
    windStrength: 1.9,
    solarFactor: 0.4,
    suitDrainPerSec: 0.34,
    warningText: 'CẢNH BÁO BÃO ION: Nhiễu năng lượng bộ đồ!',
  },
  aurora: {
    id: 'aurora',
    label: 'Cực quang X-47',
    tempDeltaC: -4,
    fogDensity: 0.0048,
    windStrength: 0.7,
    solarFactor: 0.85,
    suitDrainPerSec: 0,
  },
  double_eclipse: {
    id: 'double_eclipse',
    label: 'Nhật thực kép',
    tempDeltaC: -6,
    fogDensity: 0.0075,
    windStrength: 0.8,
    solarFactor: 0.12,
    suitDrainPerSec: 0.05,
    warningText: 'Hiện tượng Nhật thực kép đang diễn ra!',
  },
};

export function pickWeatherForContext(
  season: SeasonId,
  zoneName: string,
  isNight: boolean,
  seed: number
): WeatherId {
  const r = Math.abs(Math.sin(seed * 43.17)) % 1;
  if (isNight && r > 0.78) return 'aurora';
  if (!isNight && r > 0.94) return 'double_eclipse';

  if (zoneName.includes('Đồi Khoáng Sản') && r > 0.72) return 'dust_storm';
  if (zoneName.includes('Hang Động') && r > 0.65) return 'foggy';

  if (season === 'spring') {
    if (r < 0.42) return 'sunny';
    if (r < 0.68) return 'cloudy';
    if (r < 0.88) return 'rain';
    return 'windy';
  }
  if (season === 'summer') {
    if (r < 0.45) return 'sunny';
    if (r < 0.65) return 'thunderstorm';
    if (r < 0.78) return 'acid_rain';
    if (r < 0.9) return 'ion_storm';
    return 'dust_storm';
  }
  if (season === 'autumn') {
    if (r < 0.3) return 'cloudy';
    if (r < 0.56) return 'foggy';
    if (r < 0.78) return 'windy';
    if (r < 0.9) return 'rain';
    return 'sunny';
  }
  // winter
  if (r < 0.38) return 'snow';
  if (r < 0.62) return 'blizzard';
  if (r < 0.8) return 'cloudy';
  return 'foggy';
}
