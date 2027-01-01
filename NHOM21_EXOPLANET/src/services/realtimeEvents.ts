export type RealTimeBaseSeason = 'spring' | 'summer' | 'fall' | 'winter';
export type RealTimeSeason = RealTimeBaseSeason | 'tet';

export type RealWorldEventId =
  | 'none'
  | 'new_year'
  | 'tet'
  | 'valentine'
  | 'womens_day'
  | 'liberation_day'
  | 'childrens_day'
  | 'independence_day'
  | 'mid_autumn'
  | 'vietnam_women'
  | 'halloween'
  | 'christmas';

export type DayPhase = 'dawn' | 'day' | 'sunset' | 'night';

export interface RealWorldEventState {
  dateLabel: string;
  timeLabel: string;
  lunarLabel: string;
  hourFloat: number;
  dayPhase: DayPhase;
  dayPhaseLabel: string;
  /** 0 at midnight, 1 around solar noon */
  daylight: number;
  /** 0 outside golden hour, peaks near 1 at sunrise/sunset */
  sunsetFactor: number;
  /** Angle across the sky dome (0 east horizon -> PI west horizon) */
  sunArcAngle: number;
  /** Real meteorological/cultural season in Vietnam */
  season: RealTimeSeason;
  baseSeason: RealTimeBaseSeason;
  eventId: RealWorldEventId;
  eventLabel: string | null;
  eventSubtitle: string | null;
  eventAccentHex: string | null;
  /** Subtle atmosphere tint hex during holidays */
  eventSkyTintHex: number;
  eventSkyTintStrength: number;
  /** Seasonal/event visual cues shared across all 3D cities */
  enableFireworks: boolean;
  enableLanterns: boolean;
  enableFestiveSnow: boolean;
  tetDecorWeight: number;
  flowerBoost: number;
  autumnBoost: number;
  shortBadge: string;
}

/**
 * Exact Gregorian dates of Mùng 1 Tết Nguyên Đán (Vietnamese Lunar New Year)
 * from 2024 to 2035 (UTC+7).
 */
const TET_DATES: Record<number, [number, number]> = {
  2024: [2, 10],
  2025: [1, 29],
  2026: [2, 17],
  2027: [2, 6],
  2028: [1, 26],
  2029: [2, 13],
  2030: [2, 3],
  2031: [1, 23],
  2032: [2, 11],
  2033: [1, 31],
  2034: [2, 19],
  2035: [2, 8],
};

/**
 * Exact Gregorian dates of Tết Trung thu (15th day of 8th lunar month) 2024-2035.
 */
const MID_AUTUMN_DATES: Record<number, [number, number]> = {
  2024: [9, 17],
  2025: [10, 6],
  2026: [9, 25],
  2027: [9, 15],
  2028: [10, 3],
  2029: [9, 22],
  2030: [9, 12],
  2031: [10, 1],
  2032: [9, 19],
  2033: [9, 8],
  2034: [9, 27],
  2035: [9, 16],
};

function startOfDayMs(y: number, m: number, d: number): number {
  return new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
}

function diffDays(targetY: number, targetM: number, targetD: number, date: Date): number {
  const a = startOfDayMs(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const b = startOfDayMs(targetY, targetM, targetD);
  return Math.round((a - b) / 86_400_000);
}

/**
 * Lightweight approximate Vietnamese lunar day/month label derived from exact Tết anchor.
 * Accurate to within 0-1 day across non-leap lunar months.
 */
function formatApproxLunarLabel(date: Date): string {
  const year = date.getFullYear();
  const synodic = 29.530588;
  const tetCur = TET_DATES[year];
  const tetPrev = TET_DATES[year - 1];
  let anchor: [number, number, number] | null = null;
  if (tetCur && diffDays(year, tetCur[0], tetCur[1], date) >= 0) {
    anchor = [year, tetCur[0], tetCur[1]];
  } else if (tetPrev) {
    anchor = [year - 1, tetPrev[0], tetPrev[1]];
  }
  if (!anchor) return '';
  const daysSince = diffDays(anchor[0], anchor[1], anchor[2], date);
  const lunarMonth = Math.min(12, Math.floor(daysSince / synodic) + 1);
  const lunarDay = Math.min(30, Math.max(1, Math.floor(daysSince - (lunarMonth - 1) * synodic) + 1));
  return `${lunarDay}/${lunarMonth} ÂL`;
}

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

function getBaseSeason(month: number): RealTimeBaseSeason {
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'fall';
  return 'winter';
}

export function getRealWorldEventState(inputDate?: Date): RealWorldEventState {
  const now = inputDate ?? new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const h = now.getHours();
  const min = now.getMinutes();
  const sec = now.getSeconds();

  const hourFloat = h + min / 60 + sec / 3600;
  const dateLabel = `${pad2(d)}/${pad2(m)}/${y}`;
  const timeLabel = `${pad2(h)}:${pad2(min)}:${pad2(sec)}`;
  const lunarLabel = formatApproxLunarLabel(now);

  // Smooth real-time solar daylight curve (sunrise ~05:45, noon ~12:00, sunset ~18:15)
  const sunrise = 5.75;
  const sunset = 18.25;
  let daylight = 0;
  let sunArcAngle = -0.15;
  if (hourFloat >= sunrise && hourFloat <= sunset) {
    const k = (hourFloat - sunrise) / (sunset - sunrise);
    daylight = Math.sin(k * Math.PI);
    sunArcAngle = k * Math.PI;
  } else if (hourFloat >= sunrise - 1.0 && hourFloat < sunrise) {
    daylight = Math.max(0, (hourFloat - (sunrise - 1.0)) * 0.16);
  } else if (hourFloat > sunset && hourFloat <= sunset + 1.1) {
    daylight = Math.max(0, (1 - (hourFloat - sunset) / 1.1) * 0.18);
  }

  // Golden hour bell curves around sunrise & sunset
  const dawnPeak = Math.exp(-Math.pow((hourFloat - 6.1) / 0.85, 2));
  const duskPeak = Math.exp(-Math.pow((hourFloat - 17.85) / 0.9, 2));
  const sunsetFactor = Math.min(1, Math.max(dawnPeak, duskPeak));

  let dayPhase: DayPhase = 'night';
  let dayPhaseLabel = 'Buổi đêm';
  if (hourFloat >= 5 && hourFloat < 7.5) {
    dayPhase = 'dawn';
    dayPhaseLabel = 'Bình minh';
  } else if (hourFloat >= 7.5 && hourFloat < 16.5) {
    dayPhase = 'day';
    dayPhaseLabel = 'Ban ngày';
  } else if (hourFloat >= 16.5 && hourFloat < 18.8) {
    dayPhase = 'sunset';
    dayPhaseLabel = 'Hoàng hôn';
  } else if (hourFloat >= 18.8 || hourFloat < 5) {
    dayPhase = 'night';
    dayPhaseLabel = hourFloat >= 18.8 ? 'Buổi tối' : 'Rạng sáng';
  }

  const baseSeason = getBaseSeason(m);
  let season: RealTimeSeason = baseSeason;
  let eventId: RealWorldEventId = 'none';
  let eventLabel: string | null = null;
  let eventSubtitle: string | null = null;
  let eventAccentHex: string | null = null;
  let eventSkyTintHex = 0x162d4d;
  let eventSkyTintStrength = 0;
  let enableFireworks = false;
  let enableLanterns = false;
  let enableFestiveSnow = baseSeason === 'winter';
  let tetDecorWeight = 0;
  let flowerBoost = baseSeason === 'spring' ? 1 : 0;
  let autumnBoost = baseSeason === 'fall' ? 1 : 0;

  // Check Tết Nguyên Đán window: 7 days before Mùng 1 (23 tháng Chạp) through Mùng 10
  const checkTetYears = [y, y + 1];
  for (const ty of checkTetYears) {
    const td = TET_DATES[ty];
    if (!td) continue;
    const offset = diffDays(ty, td[0], td[1], now);
    if (offset >= -7 && offset <= 10) {
      season = 'tet';
      eventId = 'tet';
      if (offset < 0) {
        eventLabel = `Đếm ngược Tết ${ty} (${Math.abs(offset)} ngày)`;
      } else if (offset === 0) {
        eventLabel = `Mùng 1 Tết Nguyên Đán ${ty}`;
      } else {
        eventLabel = `Tết Nguyên Đán · Mùng ${offset + 1}`;
      }
      eventSubtitle = 'Hoa mai, hoa đào, lồng đèn đỏ & pháo hoa';
      eventAccentHex = '#FF4D4F';
      eventSkyTintHex = 0x3b1218;
      eventSkyTintStrength = 0.25;
      enableFireworks = true;
      enableLanterns = true;
      enableFestiveSnow = false;
      tetDecorWeight = 1;
      break;
    }
  }

  // Check Tết Trung thu window: -2 to +1 around 15/8 âm lịch
  if (eventId === 'none') {
    const ma = MID_AUTUMN_DATES[y];
    if (ma) {
      const offset = diffDays(y, ma[0], ma[1], now);
      if (offset >= -2 && offset <= 1) {
        eventId = 'mid_autumn';
        eventLabel = 'Tết Trung thu';
        eventSubtitle = 'Trăng rằm rực vàng & phố đèn lồng';
        eventAccentHex = '#FBBF24';
        eventSkyTintHex = 0x261d40;
        eventSkyTintStrength = 0.28;
        enableLanterns = true;
        tetDecorWeight = 0.65;
        enableFireworks = dayPhase === 'night';
      }
    }
  }

  // Fixed Gregorian real-life events
  if (eventId === 'none') {
    if ((m === 12 && d >= 31) || (m === 1 && d <= 2)) {
      eventId = 'new_year';
      eventLabel = m === 12 ? 'Đêm Giao thừa Năm Mới' : `Chào năm mới ${y}`;
      eventSubtitle = 'Pháo hoa rực sáng toàn thành phố';
      eventAccentHex = '#FDE047';
      eventSkyTintHex = 0x1b163d;
      eventSkyTintStrength = 0.22;
      enableFireworks = true;
      enableLanterns = true;
      tetDecorWeight = 0.72;
    } else if (m === 12 && d >= 20 && d <= 26) {
      eventId = 'christmas';
      eventLabel = d === 24 || d === 25 ? 'Lễ Giáng sinh (Noel)' : 'Tuần lễ Giáng sinh';
      eventSubtitle = 'Tuyết rơi mùa đông & đèn lễ hội';
      eventAccentHex = '#34D399';
      eventSkyTintHex = 0x12263e;
      eventSkyTintStrength = 0.24;
      enableFestiveSnow = true;
      enableFireworks = dayPhase === 'night';
      tetDecorWeight = dayPhase === 'night' ? 0.42 : 0.22;
    } else if (m === 2 && d === 14) {
      eventId = 'valentine';
      eventLabel = 'Lễ Tình nhân (Valentine)';
      eventSubtitle = 'Mưa cánh hoa hồng lãng mạn';
      eventAccentHex = '#F472B6';
      eventSkyTintHex = 0x3b1733;
      eventSkyTintStrength = 0.22;
      flowerBoost = 1.2;
    } else if (m === 3 && d === 8) {
      eventId = 'womens_day';
      eventLabel = 'Quốc tế Phụ nữ 8/3';
      eventSubtitle = 'Thành phố rực sắc hoa xuân';
      eventAccentHex = '#FF9ECF';
      flowerBoost = 1.15;
    } else if ((m === 4 && d === 30) || (m === 5 && d === 1)) {
      eventId = 'liberation_day';
      eventLabel = m === 4 ? 'Lễ 30/4 · Thống nhất đất nước' : 'Quốc tế Lao động 1/5';
      eventSubtitle = 'Đèn lễ hội & pháo hoa tối';
      eventAccentHex = '#F59E0B';
      enableFireworks = dayPhase === 'night';
      tetDecorWeight = dayPhase === 'night' ? 0.55 : 0.25;
    } else if (m === 6 && d === 1) {
      eventId = 'childrens_day';
      eventLabel = 'Quốc tế Thiếu nhi 1/6';
      eventSubtitle = 'Nắng hè rực rỡ & sắc màu vui tươi';
      eventAccentHex = '#FACC15';
      flowerBoost = 0.5;
    } else if (m === 9 && d >= 1 && d <= 3) {
      eventId = 'independence_day';
      eventLabel = 'Quốc khánh 2/9';
      eventSubtitle = 'Toàn thủ đô rực rỡ cờ hoa & pháo hoa';
      eventAccentHex = '#EF4444';
      eventSkyTintHex = 0x2b1218;
      eventSkyTintStrength = 0.16;
      enableFireworks = true;
      enableLanterns = true;
      tetDecorWeight = 0.65;
    } else if (m === 10 && d === 20) {
      eventId = 'vietnam_women';
      eventLabel = 'Ngày Phụ nữ Việt Nam 20/10';
      eventSubtitle = 'Hương sắc mùa thu dịu dàng';
      eventAccentHex = '#FB7185';
      flowerBoost = 0.85;
      autumnBoost = 0.85;
    } else if ((m === 10 && d >= 29) || (m === 11 && d === 1)) {
      eventId = 'halloween';
      eventLabel = 'Lễ hội Halloween';
      eventSubtitle = 'Sắc cam bí ngô & ánh đèn huyền bí';
      eventAccentHex = '#FB923C';
      eventSkyTintHex = 0x23132c;
      eventSkyTintStrength = 0.3;
      autumnBoost = 1.25;
    }
  }

  const shortBadge = eventLabel
    ? `${eventLabel} · ${dayPhaseLabel} (${timeLabel})`
    : `${dayPhaseLabel} · ${timeLabel} · ${dateLabel}`;

  return {
    dateLabel,
    timeLabel,
    lunarLabel,
    hourFloat,
    dayPhase,
    dayPhaseLabel,
    daylight,
    sunsetFactor,
    sunArcAngle,
    season,
    baseSeason,
    eventId,
    eventLabel,
    eventSubtitle,
    eventAccentHex,
    eventSkyTintHex,
    eventSkyTintStrength,
    enableFireworks,
    enableLanterns,
    enableFestiveSnow,
    tetDecorWeight,
    flowerBoost,
    autumnBoost,
    shortBadge,
  };
}
