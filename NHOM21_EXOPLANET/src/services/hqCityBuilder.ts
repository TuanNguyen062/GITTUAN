import { RealTimeSeason, RealWorldEventState } from './realtimeEvents';

export interface CityBox {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  round?: boolean;
}

export interface CityRenderCtx {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  angle: number;
  tilt: number;
  isNight: boolean;
  season: RealTimeSeason;
  evt: RealWorldEventState;
  time: number;
  reduceMotion: boolean;
  projectPoint: (x: number, y: number, z: number) => [number, number];
  depth: (x: number, y: number, z: number) => number;
  shade: (hex: string, f: number) => string;
  face: (points: Array<[number, number, number]>, fill: string | CanvasGradient, stroke?: string) => void;
  groundRect: (x: number, y: number, z: number, w: number, d: number, color: string) => void;
  paint: (list: CityBox[]) => void;
  softShadow: (x: number, y: number, z: number, rx: number, rz: number, opacity?: number) => void;
  tree: (list: CityBox[], x: number, z: number, y?: number, idx?: number) => void;
  snowman: (list: CityBox[], x: number, z: number, y?: number) => void;
  sign: (text: string, x: number, y: number, z: number, small?: boolean) => void;
}

export interface CityRenderItem {
  depth: number;
  draw: () => void;
}

type TowerStyle = 'glass' | 'apartment' | 'classic' | 'house' | 'shophouse';

interface BuildingSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  body: string;
  accent: string;
  roof?: string;
  style: TowerStyle;
  spire?: boolean;
  helipad?: boolean;
  label?: string;
  stepped?: boolean;
}

const CITY_BUILDINGS: BuildingSpec[] = [
  // === NORTH FINANCIAL SKYLINE (Behind Nexus HQ - tallest landmarks) ===
  { x: 0, z: -36, w: 12, d: 10, h: 42, body: '#355c7d', accent: '#00f5ff', style: 'glass', spire: true, stepped: true, label: 'THÁP TÀI CHÍNH' },
  { x: -16, z: -35, w: 10, d: 9, h: 33, body: '#3d6d8c', accent: '#7dd3fc', style: 'glass', stepped: true },
  { x: 16, z: -35, w: 10, d: 9, h: 29, body: '#5a6f8a', accent: '#fde68a', style: 'glass', helipad: true },
  { x: -29, z: -41, w: 14, d: 10, h: 16, body: '#e5eef5', accent: '#ef4444', style: 'classic', helipad: true, label: 'BỆNH VIỆN NEXUS' },
  { x: -46, z: -29, w: 10, d: 9, h: 27, body: '#466a85', accent: '#bae6fd', style: 'glass', stepped: true },
  { x: -34, z: -30, w: 9, d: 8, h: 23, body: '#6b7e96', accent: '#f9a8d4', style: 'apartment' },
  { x: -46, z: -43, w: 11, d: 9, h: 22, body: '#52657c', accent: '#a7f3d0', style: 'apartment' },
  { x: -9, z: -46, w: 10, d: 8, h: 25, body: '#6a5b7b', accent: '#fbcfe8', style: 'apartment' },
  { x: 10, z: -46, w: 10, d: 8, h: 28, body: '#435e78', accent: '#fcd34d', style: 'glass' },
  { x: 35, z: -34, w: 10, d: 9, h: 28, body: '#5f7488', accent: '#a5f3fc', style: 'apartment', stepped: true },
  { x: 48, z: -33, w: 10, d: 9, h: 23, body: '#7c6f82', accent: '#fde68a', style: 'apartment' },
  { x: 26, z: -44, w: 9, d: 8, h: 20, body: '#667a8c', accent: '#86efac', style: 'classic' },
  { x: 41, z: -46, w: 11, d: 9, h: 19, body: '#d6a48e', accent: '#fef08a', style: 'apartment' },

  // === WEST ENTERTAINMENT & SHOPPING DISTRICT ===
  { x: -39, z: -11, w: 15, d: 11, h: 8.6, body: '#d9ecee', accent: '#0d9488', style: 'classic', label: 'SIÊU THỊ NEXUS MART' },
  { x: -37.5, z: 25.5, w: 10, d: 7.5, h: 5.4, body: '#f0dfd0', accent: '#b45309', roof: '#854d0e', style: 'shophouse', label: 'NEXUS CAFÉ' },
  { x: -48, z: 25.5, w: 8.5, d: 7.2, h: 5.8, body: '#dbeafe', accent: '#2563eb', roof: '#1d4ed8', style: 'shophouse' },
  { x: -36, z: 36, w: 8.2, d: 7.2, h: 11.5, body: '#cbd5e1', accent: '#f59e0b', style: 'apartment' },
  { x: -46, z: 36.5, w: 8.5, d: 7.2, h: 14, body: '#c4b5fd', accent: '#f472b6', style: 'apartment' },

  // === EAST RESIDENTIAL NEIGHBORHOOD & HOUSES ===
  { x: 33.5, z: 24.5, w: 5.6, d: 5.4, h: 4.9, body: '#f8e6d4', accent: '#f59e0b', roof: '#c2410c', style: 'house' },
  { x: 41, z: 24.5, w: 5.6, d: 5.4, h: 5.2, body: '#dbeafe', accent: '#38bdf8', roof: '#1d4ed8', style: 'house' },
  { x: 48.5, z: 24.5, w: 5.6, d: 5.4, h: 4.6, body: '#dcfce7', accent: '#4ade80', roof: '#15803d', style: 'house' },
  { x: 33.5, z: 33, w: 5.6, d: 5.4, h: 5.4, body: '#fce7f3', accent: '#f472b6', roof: '#be185d', style: 'house' },
  { x: 41, z: 33, w: 5.8, d: 5.4, h: 4.8, body: '#fef3c7', accent: '#fbbf24', roof: '#b45309', style: 'house' },
  { x: 48.5, z: 33, w: 5.8, d: 5.4, h: 12.5, body: '#cbd5e1', accent: '#38bdf8', style: 'apartment' },
  { x: 36, z: 41, w: 8.5, d: 6.5, h: 9.8, body: '#e2e8f0', accent: '#10b981', style: 'apartment' },
  { x: 46.5, z: 41, w: 8.5, d: 6.5, h: 15.2, body: '#94a3b8', accent: '#fb923c', style: 'apartment' },

  // === SOUTH BOULEVARD LOW-PROFILE FRONTAGE (Keeps Nexus HQ wide open!) ===
  { x: -16, z: 26, w: 10, d: 7, h: 5.2, body: '#f1e7d8', accent: '#ea580c', roof: '#9a3412', style: 'shophouse', label: 'NHÀ SÁCH NEXUS' },
  { x: 16, z: 26, w: 10, d: 7, h: 5.1, body: '#dbe9ee', accent: '#06b6d4', roof: '#155e75', style: 'shophouse', label: 'GYM & SPORT' },
  { x: -18, z: 36.5, w: 7.4, d: 6.6, h: 7.8, body: '#e2c9be', accent: '#f43f5e', roof: '#9f1239', style: 'shophouse' },
  { x: -9.5, z: 36.5, w: 7.2, d: 6.6, h: 6.4, body: '#d8e9d6', accent: '#22c55e', roof: '#166534', style: 'house' },
  { x: 9.5, z: 36.5, w: 7.2, d: 6.6, h: 6.8, body: '#dfe7f5', accent: '#6366f1', roof: '#3730a3', style: 'house' },
  { x: 18, z: 36.5, w: 7.6, d: 6.6, h: 8.5, body: '#f5e1c8', accent: '#f59e0b', roof: '#b45309', style: 'shophouse' },

  // === OUTER RING SKYLINE (360° dense metropolis backdrop) ===
  { x: -67, z: -48, w: 11, d: 10, h: 31, body: '#3e5770', accent: '#7dd3fc', style: 'glass', stepped: true },
  { x: -67, z: -30, w: 10, d: 10, h: 24, body: '#5c6f82', accent: '#fde047', style: 'apartment' },
  { x: -67, z: -12, w: 10, d: 11, h: 20, body: '#4b657c', accent: '#67e8f9', style: 'glass' },
  { x: -67, z: 8, w: 10, d: 10, h: 17, body: '#7b6c85', accent: '#f9a8d4', style: 'apartment' },
  { x: -67, z: 27, w: 10, d: 10, h: 15, body: '#6b7e8c', accent: '#86efac', style: 'apartment' },
  { x: -66, z: 46, w: 11, d: 10, h: 19, body: '#486075', accent: '#fcd34d', style: 'glass' },

  { x: 67, z: -48, w: 11, d: 10, h: 34, body: '#37536e', accent: '#38bdf8', style: 'glass', spire: true },
  { x: 67, z: -30, w: 10, d: 10, h: 26, body: '#5e7387', accent: '#fbcfe8', style: 'apartment' },
  { x: 67, z: -12, w: 10, d: 10, h: 21, body: '#4a647a', accent: '#fde68a', style: 'classic' },
  { x: 67, z: 8, w: 10, d: 10, h: 18, body: '#6d7a8f', accent: '#6ee7b7', style: 'apartment' },
  { x: 67, z: 27, w: 10, d: 10, h: 16, body: '#7d6b7d', accent: '#fb923c', style: 'apartment' },
  { x: 66, z: 46, w: 11, d: 10, h: 20, body: '#3f5a75', accent: '#bae6fd', style: 'glass' },

  { x: -48, z: -61, w: 11, d: 10, h: 28, body: '#3c556e', accent: '#f9a8d4', style: 'glass' },
  { x: -28, z: -61, w: 12, d: 10, h: 36, body: '#304e6b', accent: '#00f5ff', style: 'glass', stepped: true },
  { x: -8, z: -61, w: 11, d: 10, h: 31, body: '#4e637a', accent: '#fde047', style: 'glass' },
  { x: 12, z: -61, w: 12, d: 10, h: 38, body: '#385873', accent: '#a7f3d0', style: 'glass', spire: true },
  { x: 32, z: -61, w: 11, d: 10, h: 32, body: '#5a6b82', accent: '#fdba74', style: 'apartment', stepped: true },
  { x: 50, z: -61, w: 11, d: 10, h: 25, body: '#4a6275', accent: '#7dd3fc', style: 'apartment' },

  { x: -46, z: 58, w: 10, d: 9, h: 12, body: '#637688', accent: '#fde68a', style: 'apartment' },
  { x: -26, z: 58, w: 10, d: 9, h: 10, body: '#7c7084', accent: '#f9a8d4', style: 'apartment' },
  { x: -6, z: 58, w: 9, d: 8, h: 8, body: '#6b857e', accent: '#86efac', style: 'shophouse' },
  { x: 12, z: 58, w: 9, d: 8, h: 8.5, body: '#7a7568', accent: '#fcd34d', style: 'shophouse' },
  { x: 31, z: 58, w: 10, d: 9, h: 11.5, body: '#5d7388', accent: '#7dd3fc', style: 'apartment' },
  { x: 50, z: 58, w: 10, d: 9, h: 13.5, body: '#4c657c', accent: '#fb923c', style: 'apartment' },
];

const CITY_TREES: Array<[number, number]> = [
  // Inner boulevard avenues lining all 4 sides
  [-20.2, -13], [-20.2, -5], [-20.2, 3], [-20.2, 10],
  [20.2, -13], [20.2, -5], [20.2, 3], [20.2, 10],
  [-13, -15.6], [-4, -15.6], [5, -15.6], [14, -15.6],
  // West cinema & mall plaza
  [-29.5, -14], [-29.5, -2], [-29.5, 11], [-49.5, -10], [-49.5, 2], [-49.5, 10],
  [-45, 19.5], [-31, 19.5],
  // East Central Park lush groves
  [30.5, -2], [30.5, 8], [32.5, 11.5], [47.5, -2], [48, 8], [46, 12],
  [33, -4], [45, -4], [38, -23], [48, -23],
  // East residential street trees
  [30, 29], [37.5, 29], [44.8, 29], [52, 29], [30, 38], [52.5, 38],
  // South boulevard plaza & promenade
  [-24, 24], [-8, 25], [8, 25], [24, 24],
  [-4, 34], [4, 34], [-22, 42], [0, 42], [22, 42],
  // North skyline pocket parks
  [-22, -26], [24, -26], [-8, -27], [8, -27],
  // Far perimeter greenbelt
  [-58, -38], [-58, -18], [-58, 2], [-58, 22], [-58, 40],
  [58, -38], [58, -18], [58, 2], [58, 22], [58, 40],
];

interface CitizenSpec {
  baseX: number;
  baseZ: number;
  axis: 'x' | 'z';
  span: number;
  speed: number;
  phase: number;
  shirt: string;
}

const CITIZEN_PALETTE = [
  '#f472b6', '#38bdf8', '#fbbf24', '#34d399', '#fb7185',
  '#a78bfa', '#fb923c', '#2dd4bf', '#facc15', '#60a5fa',
  '#e879f9', '#4ade80',
];

// Generate 66 lively citizens across every district, sidewalk, cinema, park & crosswalk!
const CITY_CITIZENS: CitizenSpec[] = (() => {
  const list: CitizenSpec[] = [];
  const add = (baseX: number, baseZ: number, axis: 'x' | 'z', span: number, speed: number, i: number) => {
    list.push({
      baseX,
      baseZ,
      axis,
      span,
      speed,
      phase: i * 1.37,
      shirt: CITIZEN_PALETTE[i % CITIZEN_PALETTE.length],
    });
  };
  let idx = 0;
  // South boulevard bustling sidewalk outside Nexus HQ
  for (let i = 0; i < 14; i++) {
    add(-18 + i * 2.8, i % 2 === 0 ? 11.4 : 20.6, 'x', 6.5, 0.0016 + (i % 3) * 0.0004, idx++);
  }
  // West cinema crowd & queue
  for (let i = 0; i < 10; i++) {
    add(-31 + (i % 5) * 1.5, 1.5 + Math.floor(i / 5) * 5.2, 'z', 3.4, 0.0012 + (i % 2) * 0.0004, idx++);
  }
  // West supermarket shoppers
  for (let i = 0; i < 6; i++) {
    add(-33 - i * 1.8, -4.6, 'x', 2.8, 0.0014, idx++);
  }
  // East Central Park & Ferris wheel visitors
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(39 + Math.cos(a) * 6.5, 3 + Math.sin(a) * 6.2, i % 2 === 0 ? 'x' : 'z', 3.5, 0.0012 + (i % 3) * 0.0003, idx++);
  }
  // School courtyard kids & teachers
  for (let i = 0; i < 6; i++) {
    add(34 + i * 2.2, -8.5, 'x', 3.0, 0.0019, idx++);
  }
  // East residential neighborhood walkers
  for (let i = 0; i < 8; i++) {
    add(30 + (i % 4) * 5.5, 29 + Math.floor(i / 4) * 8.5, 'x', 4.5, 0.0013, idx++);
  }
  // South plaza & cafe visitors
  for (let i = 0; i < 10; i++) {
    add(-20 + i * 4.4, i % 3 === 0 ? 29.8 : 21.8, 'x', 4.0, 0.0015, idx++);
  }
  return list;
})();

interface VehicleSpec {
  axis: 'x' | 'z';
  lanePos: number;
  dir: 1 | -1;
  speed: number;
  offset: number;
  range: number;
  kind: 'car' | 'bus' | 'taxi' | 'van' | 'scooter';
  color: string;
}

const CITY_VEHICLES: VehicleSpec[] = [
  // South Boulevard (main showcase road in front of Nexus HQ)
  { axis: 'x', lanePos: 14.1, dir: 1, speed: 0.006, offset: 0, range: 132, kind: 'taxi', color: '#facc15' },
  { axis: 'x', lanePos: 14.1, dir: 1, speed: 0.006, offset: 48, range: 132, kind: 'bus', color: '#0ea5e9' },
  { axis: 'x', lanePos: 14.1, dir: 1, speed: 0.006, offset: 92, range: 132, kind: 'scooter', color: '#fb7185' },
  { axis: 'x', lanePos: 16.5, dir: -1, speed: 0.0052, offset: 18, range: 132, kind: 'car', color: '#d57c62' },
  { axis: 'x', lanePos: 16.5, dir: -1, speed: 0.0052, offset: 72, range: 132, kind: 'van', color: '#f1f5f9' },
  { axis: 'x', lanePos: 16.5, dir: -1, speed: 0.0052, offset: 108, range: 132, kind: 'car', color: '#34d399' },
  // North Boulevard
  { axis: 'x', lanePos: -18.5, dir: 1, speed: 0.0055, offset: 10, range: 132, kind: 'car', color: '#60a5fa' },
  { axis: 'x', lanePos: -21.0, dir: -1, speed: 0.0062, offset: 60, range: 132, kind: 'bus', color: '#22c55e' },
  { axis: 'x', lanePos: -18.5, dir: 1, speed: 0.0055, offset: 82, range: 132, kind: 'taxi', color: '#facc15' },
  // West Avenue (between HQ & Cinema/Mall)
  { axis: 'z', lanePos: -25.6, dir: 1, speed: 0.005, offset: 12, range: 108, kind: 'car', color: '#a78bfa' },
  { axis: 'z', lanePos: -23.1, dir: -1, speed: 0.0054, offset: 48, range: 108, kind: 'van', color: '#fde68a' },
  { axis: 'z', lanePos: -25.6, dir: 1, speed: 0.005, offset: 76, range: 108, kind: 'scooter', color: '#f43f5e' },
  // East Avenue (between HQ & Central Park/School)
  { axis: 'z', lanePos: 23.1, dir: 1, speed: 0.0048, offset: 25, range: 108, kind: 'car', color: '#38bdf8' },
  { axis: 'z', lanePos: 25.6, dir: -1, speed: 0.0058, offset: 66, range: 108, kind: 'taxi', color: '#facc15' },
  { axis: 'z', lanePos: 23.1, dir: 1, speed: 0.0048, offset: 88, range: 108, kind: 'bus', color: '#f97316' },
  // Outer South Ring Road
  { axis: 'x', lanePos: 46.8, dir: 1, speed: 0.0065, offset: 30, range: 140, kind: 'car', color: '#ec4899' },
  { axis: 'x', lanePos: 49.2, dir: -1, speed: 0.006, offset: 85, range: 140, kind: 'van', color: '#cbd5e1' },
];

export function drawCityGroundAndRoads(rc: CityRenderCtx): void {
  const { isNight, season, groundRect, paint } = rc;
  const isWinter = season === 'winter';
  const isFall = season === 'fall';
  const isSpring = season === 'spring';
  const isTet = season === 'tet';

  // Vast surrounding metropolitan ground slab
  const cityGroundColor = isWinter
    ? isNight
      ? '#4a657d'
      : '#c9dfee'
    : isFall
      ? isNight
        ? '#312f29'
        : '#7f785c'
      : isTet
        ? isNight
          ? '#2a332b'
          : '#5e825a'
        : isSpring
          ? isNight
            ? '#1f3632'
            : '#5c8c75'
          : isNight
            ? '#1c2b35'
            : '#527366';

  const outerRimColor = isWinter ? '#3b5166' : isNight ? '#16212c' : '#364d59';
  const baseBoxes: CityBox[] = [];
  // Deep thin pedestal foundation beneath the entire city
  baseBoxes.push({ x: 0, y: -1.8, z: 0, w: 158, h: 1.38, d: 146, color: outerRimColor });
  paint(baseBoxes);

  // Main city land
  groundRect(0, -0.41, 0, 156, 144, cityGroundColor);

  const roadColor = isNight ? '#16202a' : '#3d4f5f';
  const sidewalkColor = isWinter
    ? isNight
      ? '#486075'
      : '#b9cedc'
    : isNight
      ? '#2b3e4e'
      : '#97a8b0';
  const laneDash = isNight ? '#d6c37b' : '#ebe4c8';

  // Sidewalk aprons along major avenues
  for (const z of [-19.8, 15.2, 48, -52]) {
    groundRect(0, -0.402, z, 150, 8.2, sidewalkColor);
  }
  for (const x of [-24.3, 24.3, -56, 56]) {
    groundRect(x, -0.402, 0, 8.2, 138, sidewalkColor);
  }

  // Asphalt roads
  for (const z of [-19.8, 15.2, 48, -52]) {
    groundRect(0, -0.395, z, 150, 5.8, roadColor);
    for (let x = -68; x <= 68; x += 6) {
      groundRect(x, -0.388, z, 2.8, 0.16, laneDash);
    }
  }
  for (const x of [-24.3, 24.3, -56, 56]) {
    groundRect(x, -0.395, 0, 5.8, 138, roadColor);
    for (let z = -62; z <= 62; z += 6) {
      groundRect(x, -0.388, z, 0.16, 2.8, laneDash);
    }
  }

  // Zebra crosswalks at the 4 central intersections
  for (const ix of [-24.3, 24.3]) {
    for (const iz of [-19.8, 15.2]) {
      for (let k = -2; k <= 2; k++) {
        groundRect(ix + k * 0.9, -0.386, iz + 3.4, 0.45, 1.35, '#e8e4d8');
        groundRect(ix + k * 0.9, -0.386, iz - 3.4, 0.45, 1.35, '#e8e4d8');
        groundRect(ix + 3.4, -0.386, iz + k * 0.9, 1.35, 0.45, '#e8e4d8');
        groundRect(ix - 3.4, -0.386, iz + k * 0.9, 1.35, 0.45, '#e8e4d8');
      }
    }
  }

  // Plaza paving for Cinema, Supermarket, Café, South Square & Central Park
  groundRect(-38.5, -0.398, 4, 21, 18, isTet ? '#7f1d1d' : isWinter ? '#cbdce8' : '#8596a3');
  groundRect(-39, -0.398, -11, 20, 14.5, isWinter ? '#c4d8e6' : '#8e9ea8');
  groundRect(0, -0.398, 28, 14, 11, isTet ? '#991b1b' : isWinter ? '#d4e6f5' : '#99adb5');
  groundRect(39.5, -0.398, 3, 20, 21, isWinter ? '#d6e9f7' : isFall ? '#947c4a' : isSpring ? '#6ca882' : '#4f916a');
  // Park cross walkways
  groundRect(39.5, -0.392, 3, 20, 2.2, isWinter ? '#cbd5e1' : '#cfc3a7');
  groundRect(39.5, -0.392, 3, 2.2, 21, isWinter ? '#cbd5e1' : '#cfc3a7');
  // School courtyard
  groundRect(40, -0.398, -14, 19, 13, '#b8a890');
  groundRect(40, -0.392, -9.8, 11, 4.6, '#2f6f8c'); // mini basketball court
  groundRect(40, -0.388, -9.8, 10.6, 0.14, '#e2f1f8');
}

function drawFacadeWindows(
  rc: CityRenderCtx,
  x: number,
  y0: number,
  z: number,
  w: number,
  h: number,
  d: number,
  accent: string,
  style: TowerStyle,
  seed: number
) {
  const { angle, isNight, face, shade } = rc;
  const sideX = Math.sin(angle) > 0 ? 1 : -1;
  const sideZ = Math.cos(angle) > 0 ? 1 : -1;
  const eps = 0.04;

  const paintFace = (axis: 'x' | 'z', sgn: number) => {
    const span = axis === 'x' ? d : w;
    const cols = Math.max(2, Math.min(style === 'house' ? 2 : 5, Math.floor(span / 2.2)));
    const rows = Math.max(1, Math.min(style === 'house' ? 2 : 10, Math.floor(h / 2.9)));
    const stepC = (span - 0.8) / cols;
    const stepR = (h - 1.2) / rows;
    const cPos = axis === 'x' ? x + (w / 2 + eps) * sgn : z + (d / 2 + eps) * sgn;

    for (let r = 0; r < rows; r++) {
      const wy = y0 + 0.85 + r * stepR;
      const wh = Math.min(1.65, stepR * 0.62);
      for (let c = 0; c < cols; c++) {
        const wa = -span / 2 + 0.55 + c * stepC;
        const ww = stepC * 0.62;
        const hash = Math.abs(Math.sin((seed * 19.3 + r * 7.1 + c * 13.7) * 1.1));
        const lit = isNight ? hash > 0.32 : hash > 0.15;
        const winColor = isNight
          ? lit
            ? hash > 0.78
              ? accent
              : hash > 0.55
                ? '#fde68a'
                : '#fbbf24'
            : '#162738'
          : style === 'glass'
            ? shade(accent, 0.72 + (r % 2) * 0.14)
            : '#4a6e82';

        if (axis === 'x') {
          const z1 = z + wa;
          const z2 = z1 + ww;
          face(
            [
              [cPos, wy, z1],
              [cPos, wy, z2],
              [cPos, wy + wh, z2],
              [cPos, wy + wh, z1],
            ],
            winColor
          );
        } else {
          const x1 = x + wa;
          const x2 = x1 + ww;
          face(
            [
              [x1, wy, cPos],
              [x2, wy, cPos],
              [x2, wy + wh, cPos],
              [x1, wy + wh, cPos],
            ],
            winColor
          );
        }
      }
    }
  };

  paintFace('x', sideX);
  paintFace('z', sideZ);
}

function drawBuilding(rc: CityRenderCtx, b: BuildingSpec, idx: number) {
  const { isNight, season, paint, sign, shade } = rc;
  const boxes: CityBox[] = [];
  const y0 = -0.38;
  const snowRoof = season === 'winter';

  if (b.style === 'house') {
    boxes.push({ x: b.x, y: y0, z: b.z, w: b.w, h: b.h * 0.72, d: b.d, color: b.body });
    // Pitched layered roof
    const ry = y0 + b.h * 0.72;
    const rcColor = snowRoof ? '#e5f2fc' : (b.roof ?? '#c2410c');
    boxes.push({ x: b.x, y: ry, z: b.z, w: b.w + 0.65, h: 0.7, d: b.d + 0.65, color: rcColor });
    boxes.push({ x: b.x, y: ry + 0.7, z: b.z, w: b.w * 0.76, h: 0.65, d: b.d * 0.76, color: shade(rcColor, 1.08) });
    boxes.push({ x: b.x, y: ry + 1.35, z: b.z, w: b.w * 0.42, h: 0.52, d: b.d * 0.42, color: shade(rcColor, 1.15) });
    // Cute door
    boxes.push({ x: b.x, y: y0, z: b.z + b.d / 2 + 0.08, w: 1.2, h: 1.85, d: 0.16, color: '#5c3c28' });
    paint(boxes);
    drawFacadeWindows(rc, b.x, y0, b.z, b.w, b.h * 0.68, b.d, b.accent, b.style, idx + 11);
  } else {
    boxes.push({ x: b.x, y: y0, z: b.z, w: b.w, h: b.h, d: b.d, color: b.body });
    const topY = y0 + b.h;
    // Roof ledge / snow cap
    boxes.push({
      x: b.x,
      y: topY,
      z: b.z,
      w: b.w + 0.45,
      h: 0.45,
      d: b.d + 0.45,
      color: snowRoof ? '#e8f4fc' : b.roof ?? shade(b.body, 0.8),
    });
    if (b.stepped) {
      boxes.push({
        x: b.x,
        y: topY + 0.45,
        z: b.z,
        w: b.w * 0.68,
        h: Math.min(5.5, b.h * 0.2),
        d: b.d * 0.68,
        color: shade(b.body, 1.12),
      });
      boxes.push({
        x: b.x,
        y: topY + 0.45 + Math.min(5.5, b.h * 0.2),
        z: b.z,
        w: b.w * 0.68 + 0.25,
        h: 0.35,
        d: b.d * 0.68 + 0.25,
        color: isNight ? b.accent : snowRoof ? '#f1f8fe' : '#cbd5e1',
      });
    }
    if (b.spire) {
      const spireBase = topY + 0.45 + (b.stepped ? Math.min(5.5, b.h * 0.2) + 0.35 : 0);
      boxes.push({ x: b.x, y: spireBase, z: b.z, w: 0.7, h: 7.5, d: 0.7, color: '#cbd5e1' });
      const blink = Math.sin(rc.time * 0.005 + idx) > 0;
      boxes.push({ x: b.x, y: spireBase + 7.5, z: b.z, w: 0.9, h: 0.9, d: 0.9, color: blink ? '#ef4444' : '#fde047', round: true });
    }
    if (b.helipad) {
      const hy = topY + 0.45;
      boxes.push({ x: b.x, y: hy, z: b.z, w: 4.5, h: 0.14, d: 4.5, color: '#334155', round: true });
      boxes.push({ x: b.x, y: hy + 0.15, z: b.z, w: 2.2, h: 0.08, d: 0.45, color: '#fde047' });
      boxes.push({ x: b.x - 0.9, y: hy + 0.15, z: b.z, w: 0.45, h: 0.08, d: 2.2, color: '#fde047' });
      boxes.push({ x: b.x + 0.9, y: hy + 0.15, z: b.z, w: 0.45, h: 0.08, d: 2.2, color: '#fde047' });
    }
    if (b.label === 'BỆNH VIỆN NEXUS') {
      // Iconic red medical cross on rooftop & facade
      boxes.push({ x: b.x, y: topY + 0.45, z: b.z + b.d / 2 - 0.2, w: 3.4, h: 1.0, d: 0.35, color: '#ef4444' });
      boxes.push({ x: b.x, y: topY - 0.7, z: b.z + b.d / 2 - 0.2, w: 1.0, h: 3.4, d: 0.35, color: '#ef4444' });
    }
    if (b.label === 'SIÊU THỊ NEXUS MART') {
      // Striped retail entrance awning
      for (let i = -3; i <= 3; i++) {
        boxes.push({
          x: b.x + i * 1.9,
          y: 2.6,
          z: b.z + b.d / 2 + 0.65,
          w: 1.8,
          h: 0.4,
          d: 1.5,
          color: i % 2 === 0 ? '#0d9488' : '#fefce8',
        });
      }
      boxes.push({ x: b.x, y: y0, z: b.z + b.d / 2 + 0.1, w: 5.5, h: 2.5, d: 0.2, color: '#bae6fd' });
    }
    if (b.style === 'shophouse') {
      // Glowing storefront awning
      boxes.push({
        x: b.x,
        y: 2.3,
        z: b.z + b.d / 2 + 0.55,
        w: b.w * 0.85,
        h: 0.38,
        d: 1.3,
        color: b.accent,
      });
      if (b.label === 'NEXUS CAFÉ') {
        // Outdoor café umbrellas
        for (const ux of [-2.8, 0, 2.8]) {
          boxes.push({ x: b.x + ux, y: y0, z: b.z + b.d / 2 + 2.4, w: 0.18, h: 1.9, d: 0.18, color: '#475569' });
          boxes.push({ x: b.x + ux, y: y0 + 1.85, z: b.z + b.d / 2 + 2.4, w: 1.9, h: 0.35, d: 1.9, color: ux === 0 ? '#f59e0b' : '#ef4444', round: true });
        }
      }
    }
    if (isNight && b.style === 'glass') {
      // Glowing crown strip on skyscrapers at night
      boxes.push({ x: b.x, y: topY - 0.55, z: b.z, w: b.w + 0.2, h: 0.35, d: b.d + 0.2, color: b.accent });
    }
    paint(boxes);
    drawFacadeWindows(rc, b.x, y0, b.z, b.w, b.h - 0.4, b.d, b.accent, b.style, idx + 3);
  }

  if (b.label) {
    const labelY = b.h + (b.stepped ? Math.min(5.5, b.h * 0.2) : 0) + 1.4;
    sign(b.label, b.x, labelY, b.z, true);
  }
}

function drawCinema(rc: CityRenderCtx) {
  const { isNight, season, time, paint, groundRect, sign } = rc;
  const cx = -38.5;
  const cz = 4;
  const y0 = -0.38;
  const boxes: CityBox[] = [];
  const snow = season === 'winter';

  // Red carpet welcome aisle from the cinema entrance toward the street
  groundRect(cx + 9.2, -0.37, cz, 5.2, 3.6, '#b91c1c');
  groundRect(cx + 9.2, -0.365, cz, 5.2, 0.25, '#facc15');

  // Grand Art-Deco Cinema Hall
  boxes.push({ x: cx, y: y0, z: cz, w: 14.5, h: 11.2, d: 12.6, color: isNight ? '#1e1b4b' : '#2e2a66' });
  // Gold architectural pillars & cornice
  boxes.push({ x: cx, y: y0 + 11.2, z: cz, w: 15.2, h: 0.8, d: 13.3, color: snow ? '#e5f3fc' : '#f59e0b' });
  boxes.push({ x: cx, y: y0 + 12.0, z: cz, w: 11.5, h: 2.1, d: 9.0, color: '#312e81' });
  boxes.push({ x: cx, y: y0 + 14.1, z: cz, w: 12.0, h: 0.4, d: 9.4, color: snow ? '#e5f3fc' : '#facc15' });

  // Glowing golden marquee facing East Avenue (toward Nexus HQ!)
  const blink = Math.sin(time * 0.008) > 0;
  boxes.push({ x: cx + 8.0, y: 4.3, z: cz, w: 2.2, h: 1.5, d: 8.8, color: '#dc2626' });
  boxes.push({ x: cx + 9.15, y: 4.45, z: cz, w: 0.2, h: 1.2, d: 8.2, color: blink ? '#fde047' : '#fb923c' });
  // Animated marquee bulbs along canopy
  for (let i = -3; i <= 3; i++) {
    const on = (Math.floor(time / 240) + i + 10) % 2 === 0;
    boxes.push({
      x: cx + 9.25,
      y: 5.55,
      z: cz + i * 1.15,
      w: 0.35,
      h: 0.35,
      d: 0.35,
      color: on ? '#fef08a' : '#ef4444',
      round: true,
    });
  }
  // Glowing giant movie poster screens on both visible facades
  boxes.push({ x: cx + 7.35, y: 6.8, z: cz - 3.4, w: 0.22, h: 3.4, d: 2.4, color: '#38bdf8' });
  boxes.push({ x: cx + 7.35, y: 6.8, z: cz, w: 0.22, h: 3.4, d: 2.4, color: '#f472b6' });
  boxes.push({ x: cx + 7.35, y: 6.8, z: cz + 3.4, w: 0.22, h: 3.4, d: 2.4, color: '#facc15' });
  // Front poster billboard facing South
  boxes.push({ x: cx - 3.5, y: 6.3, z: cz + 6.4, w: 3.2, h: 3.8, d: 0.22, color: '#fb7185' });
  boxes.push({ x: cx + 0.6, y: 6.3, z: cz + 6.4, w: 3.2, h: 3.8, d: 0.22, color: '#60a5fa' });
  boxes.push({ x: cx + 4.4, y: 6.3, z: cz + 6.4, w: 2.6, h: 3.8, d: 0.22, color: '#a78bfa' });
  // Golden glass ticket booth
  boxes.push({ x: cx + 8.3, y: y0, z: cz, w: 1.5, h: 3.4, d: 2.1, color: '#fbbf24' });
  boxes.push({ x: cx + 8.35, y: y0 + 1.4, z: cz, w: 1.56, h: 1.2, d: 1.7, color: '#bae6fd' });

  // Vertical neon blade sign
  boxes.push({ x: cx + 8.2, y: 6.2, z: cz + 5.6, w: 1.1, h: 7.4, d: 0.7, color: blink ? '#f43f5e' : '#e11d48' });

  paint(boxes);
  sign('RẠP CHIẾU PHIM NEXUS', cx, 15.6, cz, true);
}

function drawSchool(rc: CityRenderCtx) {
  const { season, time, paint, sign } = rc;
  const sx = 40;
  const sz = -15.5;
  const y0 = -0.38;
  const boxes: CityBox[] = [];
  const snow = season === 'winter';

  boxes.push({ x: sx, y: y0, z: sz, w: 15.5, h: 6.8, d: 7.2, color: '#f4d998' });
  boxes.push({ x: sx, y: y0 + 6.8, z: sz, w: 16.2, h: 0.9, d: 7.8, color: snow ? '#e8f4fc' : '#c2410c' });
  boxes.push({ x: sx, y: y0 + 7.7, z: sz, w: 13.8, h: 0.85, d: 5.8, color: snow ? '#f1f8fe' : '#ea580c' });
  // Entrance clock pediment
  boxes.push({ x: sx, y: y0 + 6.8, z: sz + 3.2, w: 3.6, h: 2.6, d: 1.6, color: '#fef3c7' });
  boxes.push({ x: sx, y: y0 + 7.8, z: sz + 4.08, w: 1.35, h: 1.35, d: 0.16, color: '#f8fafc', round: true });
  // Flagpole with waving Vietnamese red-and-gold flag
  boxes.push({ x: sx - 6.8, y: y0, z: sz + 5.8, w: 0.22, h: 8.6, d: 0.22, color: '#cbd5e1' });
  const wave = Math.sin(time * 0.006) * 0.22;
  boxes.push({ x: sx - 5.5 + wave, y: y0 + 7.0, z: sz + 5.8, w: 2.4, h: 1.45, d: 0.14, color: '#ef4444' });
  boxes.push({ x: sx - 5.5 + wave, y: y0 + 7.42, z: sz + 5.9, w: 0.62, h: 0.62, d: 0.12, color: '#facc15' });

  // Yellow school bus parked out front
  boxes.push({ x: sx + 5.2, y: y0, z: sz + 8.6, w: 4.5, h: 1.55, d: 1.8, color: '#facc15' });
  boxes.push({ x: sx + 5.3, y: y0 + 1.05, z: sz + 8.6, w: 3.9, h: 0.65, d: 1.86, color: '#bae6fd' });

  paint(boxes);
  drawFacadeWindows(rc, sx, y0, sz, 15.5, 6.2, 7.2, '#38bdf8', 'classic', 99);
  sign('TRƯỜNG HỌC NEXUS', sx, 10.2, sz, true);
}

function drawParkAndFerrisWheel(rc: CityRenderCtx) {
  const { season, time, paint, groundRect, projectPoint, ctx, snowman, sign, isNight } = rc;
  const px = 39.5;
  const pz = 3;
  const y0 = -0.38;

  // Sparkling central fountain pond
  groundRect(px, -0.37, pz + 4.5, 7.8, 6.2, season === 'winter' ? '#a5d8f3' : '#38bdf8');
  groundRect(px, -0.365, pz + 4.5, 6.2, 4.6, season === 'winter' ? '#cfe9f8' : '#7dd3fc');

  const boxes: CityBox[] = [];
  // Fountain basin & sparkling water plume
  boxes.push({ x: px, y: y0, z: pz + 4.5, w: 2.8, h: 0.65, d: 2.8, color: '#cbd5e1', round: true });
  const sprayH = 1.45 + Math.sin(time * 0.008) * 0.45;
  boxes.push({ x: px, y: y0 + 0.65, z: pz + 4.5, w: 0.65, h: sprayH, d: 0.65, color: '#e0f2fe', round: true });

  // Ferris wheel A-frame support base
  const fx = px + 0.8;
  const fz = pz - 3.6;
  const wheelY = 9.2;
  const wheelR = 6.2;
  boxes.push({ x: fx - 3.4, y: y0, z: fz, w: 0.55, h: wheelY + 0.4, d: 0.8, color: '#e2e8f0' });
  boxes.push({ x: fx + 3.4, y: y0, z: fz, w: 0.55, h: wheelY + 0.4, d: 0.8, color: '#e2e8f0' });
  boxes.push({ x: fx, y: y0, z: fz, w: 8.6, h: 0.7, d: 2.6, color: '#64748b' });

  // Seasonal park snowmen
  if (season === 'winter') {
    snowman(boxes, px - 5.2, pz + 5.8, y0);
  }
  paint(boxes);

  // Rotating Ferris Wheel rim, spokes & colorful gondolas in 3D space!
  const rot = time * 0.00055;
  const [hx, hy] = projectPoint(fx, wheelY, fz);
  const rimPts: Array<[number, number]> = [];
  const spokeCount = 10;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + rot;
    rimPts.push(projectPoint(fx + Math.cos(a) * wheelR, wheelY + Math.sin(a) * wheelR, fz));
  }
  ctx.save();
  ctx.strokeStyle = isNight ? '#38bdf8' : '#f8fafc';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  rimPts.forEach(([sx, sy], i) => (i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy)));
  ctx.closePath();
  ctx.stroke();

  const gondolaColors = ['#f43f5e', '#facc15', '#34d399', '#38bdf8', '#a78bfa'];
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2 + rot;
    const gx = fx + Math.cos(a) * wheelR;
    const gy = wheelY + Math.sin(a) * wheelR;
    const [sx, sy] = projectPoint(gx, gy, fz);
    ctx.strokeStyle = isNight ? '#94a3b8' : '#e2e8f0';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    ctx.fillStyle = gondolaColors[i % gondolaColors.length];
    ctx.beginPath();
    ctx.arc(sx, sy + 2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    if (isNight) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sx, sy + 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  sign('CÔNG VIÊN & VÒNG QUAY', px, 16.5, fz, true);
}

function drawSouthPlaza(rc: CityRenderCtx) {
  const { season, paint, time, snowman } = rc;
  const boxes: CityBox[] = [];
  const y0 = -0.38;
  // Grand central fountain in front square across from Nexus HQ
  boxes.push({ x: 0, y: y0, z: 27.5, w: 5.4, h: 0.68, d: 5.4, color: season === 'tet' ? '#b91c1c' : '#cbd5e1', round: true });
  boxes.push({ x: 0, y: y0 + 0.68, z: 27.5, w: 3.6, h: 0.25, d: 3.6, color: season === 'tet' ? '#facc15' : '#38bdf8', round: true });
  const h = 1.8 + Math.sin(time * 0.007) * 0.4;
  boxes.push({ x: 0, y: y0 + 0.93, z: 27.5, w: 0.72, h, d: 0.72, color: season === 'tet' ? '#fbbf24' : '#e0f2fe', round: true });
  if (season === 'winter') {
    snowman(boxes, -4.5, 25.5, y0);
    snowman(boxes, 4.5, 25.5, y0);
  }
  // Bus stops along South Boulevard
  for (const bx of [-10, 10]) {
    boxes.push({ x: bx, y: y0, z: 19.6, w: 4.0, h: 0.14, d: 1.5, color: '#94a3b8' });
    boxes.push({ x: bx - 1.8, y: y0, z: 19.9, w: 0.16, h: 2.3, d: 0.16, color: '#334155' });
    boxes.push({ x: bx + 1.8, y: y0, z: 19.9, w: 0.16, h: 2.3, d: 0.16, color: '#334155' });
    boxes.push({ x: bx, y: y0 + 2.3, z: 19.6, w: 4.2, h: 0.18, d: 1.7, color: '#0ea5e9' });
  }
  paint(boxes);
}

function drawCitizen(rc: CityRenderCtx, c: CitizenSpec, idx: number) {
  const { time, reduceMotion, season, paint } = rc;
  const wave = reduceMotion ? 0 : Math.sin(time * c.speed + c.phase);
  const posOff = wave * c.span;
  const x = c.axis === 'x' ? c.baseX + posOff : c.baseX;
  const z = c.axis === 'z' ? c.baseZ + posOff : c.baseZ;
  const bob = reduceMotion ? 0 : Math.abs(Math.sin(time * 0.011 + idx)) * 0.11;
  const shirt =
    season === 'tet' && idx % 3 === 0
      ? '#ef4444'
      : season === 'winter' && idx % 2 === 0
        ? '#475569'
        : c.shirt;
  const boxes: CityBox[] = [
    { x, y: -0.36, z, w: 0.42, h: 0.56, d: 0.36, color: '#1e293b' },
    { x, y: 0.18 + bob, z, w: 0.56, h: 0.72, d: 0.42, color: shirt },
    { x, y: 0.92 + bob, z, w: 0.42, h: 0.42, d: 0.42, color: '#f3c6a5', round: true },
  ];
  paint(boxes);
}

function drawVehicle(rc: CityRenderCtx, v: VehicleSpec) {
  const { time, reduceMotion, isNight, paint } = rc;
  const t = reduceMotion ? v.offset : ((time * v.speed + v.offset) % v.range + v.range) % v.range;
  const coord = v.dir === 1 ? -v.range / 2 + t : v.range / 2 - t;
  const x = v.axis === 'x' ? coord : v.lanePos;
  const z = v.axis === 'z' ? coord : v.lanePos;

  let len = 2.5;
  let wid = 1.2;
  let bodyH = 0.62;
  let cabH = 0.48;
  if (v.kind === 'bus') {
    len = 5.0;
    wid = 1.65;
    bodyH = 1.45;
    cabH = 0.45;
  } else if (v.kind === 'van') {
    len = 3.2;
    wid = 1.35;
    bodyH = 1.15;
    cabH = 0.35;
  } else if (v.kind === 'scooter') {
    len = 1.1;
    wid = 0.52;
    bodyH = 0.55;
    cabH = 0.75;
  }

  const w = v.axis === 'x' ? len : wid;
  const d = v.axis === 'x' ? wid : len;
  const boxes: CityBox[] = [
    { x, y: -0.34, z, w, h: bodyH, d, color: v.color },
    {
      x: v.axis === 'x' ? x - v.dir * 0.12 : x,
      y: -0.34 + bodyH,
      z: v.axis === 'z' ? z - v.dir * 0.12 : z,
      w: v.kind === 'scooter' ? 0.42 : w * 0.68,
      h: cabH,
      d: v.kind === 'scooter' ? 0.42 : d * 0.85,
      color: v.kind === 'scooter' ? '#f3c6a5' : v.kind === 'bus' ? '#e0f2fe' : '#a8ced8',
      round: v.kind === 'scooter',
    },
  ];
  if (isNight) {
    boxes.push({
      x: v.axis === 'x' ? x + v.dir * (len / 2 + 0.12) : x,
      y: -0.1,
      z: v.axis === 'z' ? z + v.dir * (len / 2 + 0.12) : z,
      w: v.axis === 'x' ? 0.25 : wid * 0.75,
      h: 0.24,
      d: v.axis === 'z' ? 0.25 : wid * 0.75,
      color: '#fef08a',
    });
  }
  paint(boxes);
}

/**
 * Collects all surrounding city structures, landmarks, trees, vehicles, and citizens
 * into a single depth-sorted list split cleanly behind vs in front of Nexus HQ.
 */
export function buildSurroundingCityItems(rc: CityRenderCtx): {
  back: CityRenderItem[];
  front: CityRenderItem[];
} {
  const hqDepth = rc.depth(0, 0, 0);
  const back: CityRenderItem[] = [];
  const front: CityRenderItem[] = [];

  const push = (cx: number, cz: number, draw: () => void, bias = 0) => {
    const d = rc.depth(cx, 0, cz) + bias;
    if (d <= hqDepth) back.push({ depth: d, draw });
    else front.push({ depth: d, draw });
  };

  // All skyscrapers, apartments, hospital, mall, café, houses, shophouses
  CITY_BUILDINGS.forEach((b, idx) => {
    push(b.x, b.z, () => drawBuilding(rc, b, idx));
  });

  // Grand Entertainment Cinema
  push(-38.5, 4, () => drawCinema(rc));

  // School with waving flag & yellow school bus
  push(40, -15.5, () => drawSchool(rc));

  // Central Park, Fountain & rotating Ferris Wheel
  push(39.5, 3, () => drawParkAndFerrisWheel(rc));

  // South Plaza & Bus stops
  push(0, 27.5, () => drawSouthPlaza(rc));

  // 60+ seasonal trees lining every boulevard & park
  CITY_TREES.forEach(([tx, tz], idx) => {
    push(tx, tz, () => {
      const list: CityBox[] = [];
      rc.tree(list, tx, tz, -0.38, idx);
      rc.paint(list);
    });
  });

  // Animated boulevard avenue lanterns during Tết / Mid-Autumn / New Year
  const showLanterns = rc.season === 'tet' || rc.evt.enableLanterns;
  const lampCoords: Array<[number, number]> = [
    [-20, 12.1], [-10, 12.1], [10, 12.1], [20, 12.1],
    [-20, 18.7], [0, 18.7], [20, 18.7],
    [-27.8, -8], [-27.8, 4], [27.8, -8], [27.8, 4],
  ];
  lampCoords.forEach(([lx, lz]) => {
    push(lx, lz, () => {
      const list: CityBox[] = [
        { x: lx, y: -0.38, z: lz, w: 0.16, h: 2.5, d: 0.16, color: '#334155' },
        {
          x: lx,
          y: 2.1,
          z: lz,
          w: 0.45,
          h: 0.25,
          d: 0.45,
          color: showLanterns ? '#ef4444' : rc.isNight ? '#fde68a' : '#cbd5e1',
          round: showLanterns,
        },
      ];
      rc.paint(list);
    });
  });

  // 17+ moving city vehicles (cars, taxis, buses, vans, scooters)
  CITY_VEHICLES.forEach((v) => {
    const t = rc.reduceMotion
      ? v.offset
      : ((rc.time * v.speed + v.offset) % v.range + v.range) % v.range;
    const coord = v.dir === 1 ? -v.range / 2 + t : v.range / 2 - t;
    const vx = v.axis === 'x' ? coord : v.lanePos;
    const vz = v.axis === 'z' ? coord : v.lanePos;
    push(vx, vz, () => drawVehicle(rc, v));
  });

  // 66 lively walking citizens across all districts
  CITY_CITIZENS.forEach((c, idx) => {
    const wave = rc.reduceMotion ? 0 : Math.sin(rc.time * c.speed + c.phase);
    const posOff = wave * c.span;
    const cx = c.axis === 'x' ? c.baseX + posOff : c.baseX;
    const cz = c.axis === 'z' ? c.baseZ + posOff : c.baseZ;
    push(cx, cz, () => drawCitizen(rc, c, idx));
  });

  back.sort((a, b) => a.depth - b.depth);
  front.sort((a, b) => a.depth - b.depth);
  return { back, front };
}
