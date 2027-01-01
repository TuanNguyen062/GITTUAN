import React, { useEffect, useRef } from 'react';
import { HqSimState } from '../types/nexus';
import { FLOORS, STAFF } from '../services/hqEngine';
import { RealTimeSeason, RealWorldEventState } from '../services/realtimeEvents';
import {
  CityRenderCtx,
  buildSurroundingCityItems,
  drawCityGroundAndRoads,
} from '../services/hqCityBuilder';
import {
  CITY_LANDMARKS,
  FLOOR_SPOTS,
  ImmersionPersona,
  NearbyPrompt,
  PERSONA_META,
  PlayerAvatarState,
  clampPlayerPosition,
} from '../services/hqImmersion';

export interface HqCameraState {
  angle: number;
  tilt: number;
  zoom: number;
  chairFocus: boolean;
}

interface HqCanvas3DProps {
  simRef: React.MutableRefObject<HqSimState>;
  view: number; // -1: Building, -2: Cutaway, 0..6: Floor
  selected: number;
  night: boolean;
  season: RealTimeSeason;
  realEvent: RealWorldEventState;
  cameraRef: React.MutableRefObject<HqCameraState>;
  mealStartRef: React.MutableRefObject<number | null>;
  meetingUntilRef: React.MutableRefObject<number>;
  awayMapRef: React.MutableRefObject<Map<number, string>>;
  greetingWaveRef?: React.MutableRefObject<{ until: number; leader: 'Chủ tịch' | 'Giám đốc' } | null>;
  onSelectStaff: (index: number) => void;
  immersionActive?: boolean;
  immersionPersona?: ImmersionPersona;
  playerStateRef?: React.MutableRefObject<PlayerAvatarState>;
  dpadVecRef?: React.MutableRefObject<{ x: number; y: number }>;
  onNearbyChange?: (prompt: NearbyPrompt | null) => void;
  onInteractTrigger?: () => void;
  ambientBubbleRef?: React.MutableRefObject<{
    speakerLabel: string;
    text: string;
    x: number;
    z: number;
    floor: number;
    scope: 'city' | 'office';
    accent: string;
    until: number;
  } | null>;
}

const W = 25;
const D = 18;
const H = 3.45;
const BUILDING_HEIGHT = FLOORS.length * H;
const DESTINATIONS: Array<[number, number]> = [
  [-10.5, 2.8],
  [10.5, 2.8],
  [6.2, 6.9],
];
const SEATS: Array<[number, number]> = [
  [-7, -3],
  [-2, -3],
  [3, -3],
  [8, -3],
];
const MEAL_GUESTS = [0, 8, 13, 17, 21, 25];
const MEAL_SLOT = 2600;
const MEAL_ARRIVAL = 3100;
const MEAL_END = 42000;
const MEETING_MEMBERS = [8, 12, 16, 20];
const MEETING_SEATS: Array<[number, number]> = [
  [-2, 6.3],
  [2, 6.3],
  [-2, 2.7],
  [2, 2.7],
];

interface BoxItem {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  round?: boolean;
}

interface TripPose {
  x: number;
  z: number;
  heading: number;
  walk?: boolean;
  seated?: boolean;
  chairman?: boolean;
  server?: boolean;
  tray?: boolean;
  name: string;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const HqCanvas3D: React.FC<HqCanvas3DProps> = ({
  simRef,
  view,
  selected,
  night,
  season,
  realEvent,
  cameraRef,
  mealStartRef,
  meetingUntilRef,
  awayMapRef,
  greetingWaveRef,
  onSelectStaff,
  immersionActive = false,
  immersionPersona = 'Chủ tịch',
  playerStateRef,
  dpadVecRef,
  onNearbyChange,
  onInteractTrigger,
  ambientBubbleRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const nightRef = useRef(night);
  nightRef.current = night;
  const seasonRef = useRef<RealTimeSeason>(season);
  seasonRef.current = season;
  const realEventRef = useRef<RealWorldEventState>(realEvent);
  realEventRef.current = realEvent;
  const onSelectRef = useRef(onSelectStaff);
  onSelectRef.current = onSelectStaff;
  const immersionRef = useRef(immersionActive);
  immersionRef.current = immersionActive;
  const personaRef = useRef<ImmersionPersona>(immersionPersona);
  personaRef.current = immersionPersona;
  const onNearbyRef = useRef(onNearbyChange);
  onNearbyRef.current = onNearbyChange;
  const onInteractRef = useRef(onInteractTrigger);
  onInteractRef.current = onInteractTrigger;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const colorCache = new Map<string, string>();
    const keysDown = new Set<string>();
    let lastTime = 0;
    let lastPromptId = '';
    let lastCamX = 0;
    let lastCamZ = 0;
    let lastScale = 1;
    let lastFocus = 9.8;
    let lastCenterY = 0.56;
    let width = 1;
    let height = 1;
    let visiblePeople: Array<{
      px: number;
      py: number;
      wx: number;
      wz: number;
      index: number;
      color: string;
      working: boolean;
      chairman?: boolean;
    }> = [];
    let projectPoint: (x: number, y: number, z: number) => [number, number] = () => [0, 0];
    let frameId = 0;

    function shade(hex: string, f: number): string {
      const key = `${hex}_${f.toFixed(2)}`;
      const cached = colorCache.get(key);
      if (cached) return cached;
      let r = 128;
      let g = 128;
      let b = 128;
      if (hex.startsWith('#') && hex.length >= 7) {
        const n = parseInt(hex.slice(1, 7), 16);
        r = (n >> 16) & 255;
        g = (n >> 8) & 255;
        b = n & 255;
      } else if (hex.startsWith('rgb')) {
        const parts = hex.match(/\d+/g);
        if (parts && parts.length >= 3) {
          r = Number(parts[0]);
          g = Number(parts[1]);
          b = Number(parts[2]);
        }
      }
      const val = `rgb(${[r, g, b]
        .map((v) => clamp(Math.round(v * f), 0, 255))
        .join(',')})`;
      colorCache.set(key, val);
      return val;
    }

    function box(list: BoxItem[], x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
      list.push({ x, y, z, w, h, d, color });
    }

    function round(list: BoxItem[], x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
      list.push({ x, y, z, w, h, d, color, round: true });
    }

    function polygon(points: Array<[number, number]>, fill: string | CanvasGradient, stroke?: string) {
      if (!ctx) return;
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
    }

    function face(points: Array<[number, number, number]>, fill: string | CanvasGradient, stroke?: string) {
      polygon(
        points.map((p) => projectPoint(p[0], p[1], p[2])),
        fill,
        stroke
      );
    }

    function depth(x: number, y: number, z: number): number {
      const { angle, tilt } = cameraRef.current;
      return (Math.sin(angle) * x + Math.cos(angle) * z) * Math.cos(tilt) + y * Math.sin(tilt);
    }

    function paint(list: BoxItem[]) {
      const { angle } = cameraRef.current;
      const isNight = nightRef.current;
      const surfaces: Array<[number, Array<[number, number, number]>, string]> = [];

      for (const { x, y, z, w, h, d, color, round: rounded } of list) {
        const l = x - w / 2;
        const r = x + w / 2;
        const f = z - d / 2;
        const b = z + d / 2;
        const t = y + h;
        const brightness = isNight ? 0.77 : 1;

        if (rounded) {
          const points = Array.from({ length: 8 }, (_, i) => {
            const a = ((i + 0.5) * Math.PI) / 4;
            return [x + (Math.cos(a) * w) / 2, z + (Math.sin(a) * d) / 2] as [number, number];
          });
          surfaces.push([
            depth(x, t, z),
            points.map(([px, pz]) => [px, t, pz]),
            shade(color, brightness * 1.15),
          ]);
          for (let i = 0; i < points.length; i++) {
            const [ax, az] = points[i];
            const [cx, cz] = points[(i + 1) % points.length];
            const mx = (ax + cx) / 2;
            const mz = (az + cz) / 2;
            if ((mx - x) * Math.sin(angle) + (mz - z) * Math.cos(angle) <= 0) continue;
            const factor = (mz - z) / d;
            surfaces.push([
              depth(mx, (y + t) / 2, mz),
              [
                [ax, y, az],
                [ax, t, az],
                [cx, t, cz],
                [cx, y, cz],
              ],
              shade(color, brightness * (factor > 0 ? 0.94 : 0.78)),
            ]);
          }
          continue;
        }

        surfaces.push([
          depth(x, t, z),
          [
            [l, t, f],
            [r, t, f],
            [r, t, b],
            [l, t, b],
          ],
          shade(color, brightness * 1.13),
        ]);
        const q = Math.sin(angle) > 0 ? r : l;
        const k = Math.cos(angle) > 0 ? b : f;
        surfaces.push([
          depth(q, y + h * 0.5, z),
          [
            [q, y, f],
            [q, t, f],
            [q, t, b],
            [q, y, b],
          ],
          shade(color, brightness * 0.68),
        ]);
        surfaces.push([
          depth(x, y + h * 0.5, k),
          [
            [l, y, k],
            [l, t, k],
            [r, t, k],
            [r, y, k],
          ],
          shade(color, brightness * 0.87),
        ]);
      }

      surfaces.sort((a, b) => a[0] - b[0]);
      for (const [, points, fill] of surfaces) {
        face(points, fill);
      }
    }

    function groundRect(x: number, y: number, z: number, w: number, d: number, color: string) {
      face(
        [
          [x - w / 2, y, z - d / 2],
          [x + w / 2, y, z - d / 2],
          [x + w / 2, y, z + d / 2],
          [x - w / 2, y, z + d / 2],
        ],
        color
      );
    }

    function tree(list: BoxItem[], x: number, z: number, y = 0, idx = 0) {
      const curSeason = seasonRef.current;
      box(list, x, y, z, 0.28, 1.6, 0.28, '#7a583b');
      let c1 = '#387d65';
      let c2 = '#538f69';
      let c3 = '#75ae79';
      let c4 = '#93bc83';

      if (curSeason === 'spring') {
        c1 = '#db689f';
        c2 = '#f28fc0';
        c3 = '#fbc3de';
        c4 = '#ffe4f1';
      } else if (curSeason === 'summer') {
        c1 = '#167549';
        c2 = '#229d5e';
        c3 = '#46c779';
        c4 = '#86efac';
      } else if (curSeason === 'fall') {
        c1 = '#9a3412';
        c2 = '#d95717';
        c3 = '#f59e0b';
        c4 = '#fde047';
      } else if (curSeason === 'winter') {
        c1 = '#4b6b7d';
        c2 = '#7ba2b8';
        c3 = '#cfe4f2';
        c4 = '#f4fbff';
      } else if (curSeason === 'tet') {
        // Alternate vibrant pink Hoa Đào & golden Hoa Mai!
        if (idx % 2 === 0) {
          c1 = '#e11d48';
          c2 = '#f472b6';
          c3 = '#fbcfe8';
          c4 = '#ffe4e6';
        } else {
          c1 = '#d97706';
          c2 = '#f59e0b';
          c3 = '#fde047';
          c4 = '#fef9c3';
        }
      }

      round(list, x, y + 1.22, z, 1.55, 0.85, 1.49, c1);
      round(list, x - 0.22, y + 1.7, z + 0.11, 1.36, 0.81, 1.25, c2);
      round(list, x + 0.24, y + 2.07, z - 0.11, 1.11, 0.62, 1.05, c3);
      round(list, x + 0.11, y + 2.57, z - 0.07, 0.64, 0.26, 0.65, c4);
    }

    function snowman(list: BoxItem[], x: number, z: number, y = -0.36) {
      round(list, x, y, z, 0.82, 0.64, 0.82, '#f1f7fd');
      round(list, x, y + 0.56, z, 0.58, 0.48, 0.58, '#f8fcff');
      round(list, x, y + 0.96, z, 0.44, 0.36, 0.44, '#ffffff');
      box(list, x, y + 0.92, z, 0.56, 0.12, 0.56, '#e11d48'); // scarf
      box(list, x, y + 1.3, z, 0.34, 0.22, 0.34, '#1e293b'); // hat
    }

    function christmasTree(list: BoxItem[], x: number, z: number, y = -0.36, time = 0) {
      box(list, x, y, z, 0.34, 0.72, 0.34, '#6b4226');
      round(list, x, y + 0.55, z, 2.35, 0.92, 2.35, '#14532d');
      round(list, x, y + 1.28, z, 1.85, 0.82, 1.85, '#15803d');
      round(list, x, y + 1.96, z, 1.32, 0.72, 1.32, '#16a34a');
      round(list, x, y + 2.54, z, 0.78, 0.56, 0.78, '#22c55e');
      const blink = Math.sin(time * 0.006) > 0;
      round(list, x, y + 3.06, z, 0.36, 0.36, 0.36, blink ? '#fde047' : '#fbbf24');
      // Sparkling ornaments
      round(list, x + 0.8, y + 0.86, z + 0.62, 0.22, 0.22, 0.22, blink ? '#ef4444' : '#fde047');
      round(list, x - 0.78, y + 0.9, z + 0.58, 0.22, 0.22, 0.22, blink ? '#38bdf8' : '#f472b6');
      round(list, x + 0.54, y + 1.62, z + 0.52, 0.2, 0.2, 0.2, blink ? '#fde047' : '#ef4444');
      round(list, x - 0.56, y + 1.68, z + 0.44, 0.2, 0.2, 0.2, blink ? '#f472b6' : '#38bdf8');
      round(list, x + 0.22, y + 2.32, z + 0.32, 0.18, 0.18, 0.18, '#fde047');
    }

    function sign(text: string, x: number, y: number, z: number, small = false) {
      if (!ctx) return;
      const [px, py] = projectPoint(x, y, z);
      ctx.font = (small ? '600 11px' : '800 14px') + ' "Plus Jakarta Sans", system-ui';
      const w = ctx.measureText(text).width + 16;
      ctx.fillStyle = '#0e202be0';
      ctx.fillRect(px - w / 2, py - 14, w, 21);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e4fff1';
      ctx.fillText(text, px, py + 1);
      ctx.textAlign = 'left';
    }

    function softShadow(x: number, y: number, z: number, rx: number, rz: number, opacity = 0.22) {
      const points: Array<[number, number, number]> = Array.from({ length: 16 }, (_, i) => {
        const a = (i * Math.PI) / 8;
        return [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz];
      });
      face(points, `rgba(21,35,51,${opacity})`);
    }

    function campus(time: number, fullCity = false) {
      const isNight = nightRef.current;
      const curSeason = seasonRef.current;
      const evt = realEventRef.current;
      if (!fullCity) {
        const base: BoxItem[] = [];
        box(base, 0, -1.14, 1, 40, 0.74, 32, curSeason === 'winter' ? '#4a5f73' : '#344956');
        paint(base);
      }

      const grassColor =
        curSeason === 'winter'
          ? isNight
            ? '#7fa3bf'
            : '#d9ebf7'
          : curSeason === 'fall'
            ? isNight
              ? '#433822'
              : '#9a7e4a'
            : curSeason === 'tet'
              ? isNight
                ? '#363b2b'
                : '#6f9c60'
              : curSeason === 'spring'
                ? isNight
                  ? '#213a35'
                  : '#62987d'
                : isNight
                  ? '#17352f'
                  : '#527b69';
      groundRect(0, -0.38, fullCity ? -1.4 : 1, fullCity ? 41 : 40, fullCity ? 26.8 : 32, grassColor);
      if (!fullCity) {
        groundRect(0, -0.36, 12, 39, 4.4, curSeason === 'winter' ? (isNight ? '#3f566b' : '#bfd3e0') : isNight ? '#273b4b' : '#9daeb4');
        groundRect(0, -0.35, 14.2, 39, 3.5, isNight ? '#18252f' : '#4e6476');
        groundRect(0, -0.34, 10.17, 39, 0.27, '#c2c4aa');
        for (let i = -16; i <= 16; i += 4) groundRect(i, -0.32, 14.3, 2, 0.065, '#dcd9bf');
        for (let i = -3; i <= 3; i++) groundRect(i * 0.44, -0.31, 14.3, 0.24, 2.75, '#ebdfca');
      } else {
        groundRect(0, -0.36, 11.1, 41, 2.2, curSeason === 'winter' ? (isNight ? '#3f566b' : '#bfd3e0') : isNight ? '#273b4b' : '#9daeb4');
        groundRect(0, -0.34, 12.15, 41, 0.24, '#c2c4aa');
        for (let i = -3; i <= 3; i++) groundRect(i * 0.44, -0.384, 15.2, 0.24, 5.2, '#ebdfca');
      }
      groundRect(
        0,
        -0.34,
        8.8,
        5,
        4,
        curSeason === 'tet' ? '#b91c1c' : curSeason === 'winter' ? '#dbeafe' : '#a5b6bb'
      );
      if (curSeason === 'tet') {
        groundRect(0, -0.33, 8.8, 3.6, 2.8, '#f59e0b');
      }
      softShadow(1, -0.329, 0.6, 15, 10, 0.22);

      for (const x of [-12.7, 12.7]) {
        groundRect(x, -0.326, 6.7, 2.2, 4.4, curSeason === 'tet' ? '#991b1b' : '#496d5c');
        groundRect(
          x,
          -0.324,
          6.7,
          1.86,
          4.05,
          curSeason === 'winter'
            ? '#e2f2fc'
            : curSeason === 'fall'
              ? '#c27b38'
              : curSeason === 'spring'
                ? '#e89bb9'
                : isNight
                  ? '#2a5148'
                  : '#6b9d76'
        );
      }
      groundRect(16.2, -0.34, -1, 3.65, 15, curSeason === 'winter' ? '#cde2ef' : '#829f94');

      const landscaping: BoxItem[] = [];
      const treeCoords: Array<[number, number]> = [
        [-16, -10],
        [-16, -4],
        [-16, 3],
        [16, -10],
        [17, -5],
        [17, 4],
        [-15, 9],
        [15, 9],
      ];
      treeCoords.forEach(([x, z], idx) => {
        tree(landscaping, x, z, -0.38, idx);
      });

      // Street lamps + festive red lanterns for Tết / Mid-Autumn / New Year
      const showLanterns = curSeason === 'tet' || evt.enableLanterns;
      for (const x of [-12, -6, 6, 12]) {
        box(landscaping, x, -0.37, 11, 0.12, 2.2, 0.12, '#3a5261');
        box(
          landscaping,
          x,
          1.77,
          11,
          0.58,
          0.12,
          0.37,
          showLanterns ? '#fde047' : isNight ? '#ffe2a3' : '#bfc6bd'
        );
        if (showLanterns) {
          round(landscaping, x, 1.38, 11.2, 0.42, 0.48, 0.42, '#ef4444');
          box(landscaping, x, 1.0, 11.2, 0.1, 0.18, 0.1, '#fde047');
        }
      }

      // Seasonal plaza centerpiece decorations!
      if (curSeason === 'winter' || evt.eventId === 'christmas') {
        snowman(landscaping, -8.5, 9.2);
        snowman(landscaping, 8.8, 9.0);
        if (evt.eventId === 'christmas' || curSeason === 'winter') {
          christmasTree(landscaping, 10.6, 8.0, -0.36, time);
        }
      } else if (curSeason === 'tet') {
        // Golden Kumquat & Peach display pots right by the main lobby entrance
        round(landscaping, -3.1, -0.35, 9.6, 0.9, 0.5, 0.9, '#b91c1c');
        round(landscaping, -3.1, 0.18, 9.6, 0.85, 0.78, 0.85, '#f59e0b');
        round(landscaping, 3.1, -0.35, 9.6, 0.9, 0.5, 0.9, '#b91c1c');
        round(landscaping, 3.1, 0.18, 9.6, 0.85, 0.78, 0.85, '#f472b6');
        // Grand red lanterns flanking entrance
        round(landscaping, -2.5, 2.75, 9.3, 0.65, 0.7, 0.65, '#dc2626');
        round(landscaping, 2.5, 2.75, 9.3, 0.65, 0.7, 0.65, '#dc2626');
      } else if (curSeason === 'spring') {
        // Pastel flower planters near front steps
        round(landscaping, -3.0, -0.25, 9.6, 0.85, 0.42, 0.85, '#f9a8d4');
        round(landscaping, 3.0, -0.25, 9.6, 0.85, 0.42, 0.85, '#fbcfe8');
      } else if (curSeason === 'fall') {
        // Autumn warm amber leaf planters
        round(landscaping, -3.0, -0.25, 9.6, 0.85, 0.42, 0.85, '#f59e0b');
        round(landscaping, 3.0, -0.25, 9.6, 0.85, 0.42, 0.85, '#ea580c');
      }

      for (const x of [-17.2, 17.2]) {
        box(landscaping, x, -0.37, 7.1, 2.2, 0.34, 1.25, '#617c72');
        box(landscaping, x, -0.03, 7.1, 2.03, 0.09, 1.02, '#c6b697');
        for (const z of [6.71, 7.44]) {
          round(
            landscaping,
            x,
            0.06,
            z,
            0.62,
            0.4,
            0.53,
            curSeason === 'spring'
              ? '#f472b6'
              : curSeason === 'fall'
                ? '#ea580c'
                : curSeason === 'winter'
                  ? '#e2f2fc'
                  : curSeason === 'tet'
                    ? '#facc15'
                    : '#77ae83'
          );
        }
      }
      box(landscaping, -4.4, -0.35, 9.4, 2.65, 0.23, 1.2, '#5c747e');
      box(landscaping, -4.4, -0.12, 9.4, 2.44, 0.82, 0.88, '#364e60');
      box(landscaping, -4.4, 0.7, 9.4, 2.43, 0.09, 0.86, isNight ? '#e9c78c' : '#d8cda7');

      if (!fullCity) {
        const carX = motion.matches ? 8 : ((time * 0.002 + 9) % 41) - 20;
        box(landscaping, carX, -0.32, 15, 2.1, 0.45, 0.85, '#d57c62');
        box(landscaping, carX - 0.12, 0.13, 15, 1.04, 0.33, 0.75, '#a6c5c7');
      }
      paint(landscaping);
    }

    function wallStrip(axis: 'x' | 'z', side: number, y: number, i: number) {
      if (!ctx) return;
      const isNight = nightRef.current;
      const horizontal = axis === 'z';
      const half = horizontal ? W / 2 : D / 2;
      const constant = ((horizontal ? D : W) / 2) * side;
      const coords = (a: number, b: number): [number, number, number] =>
        horizontal ? [a, y + b, constant] : [constant, y + b, a];
      const panel = (a: number, b: number, c: number, d: number, fill: string | CanvasGradient, stroke?: string) =>
        face([coords(a, b), coords(c, b), coords(c, d), coords(a, d)], fill, stroke);

      panel(-half, 0, half, H, isNight ? '#273f55' : '#637e91');
      const count = horizontal ? 10 : 7;
      const step = (2 * half - 0.65) / count;
      for (let j = 0; j < count; j++) {
        const a = -half + 0.33 + step * j;
        const b = a + step - 0.17;
        const lit = (j + 2 * i) % 5 !== 1;
        const tint = isNight
          ? lit
            ? ['#cfad71', '#efca87', '#8ebdaa'][(i + j) % 3]
            : '#254955'
          : ['#487d90', '#5693a2', '#66a1ac'][(i + j) % 3];
        const top = projectPoint(...coords(a, 2.98));
        const base = projectPoint(...coords(a, 0.47));
        const glass = ctx.createLinearGradient(top[0], top[1], base[0], base[1]);
        glass.addColorStop(0, shade(tint, isNight && lit ? 1.33 : 1.37));
        glass.addColorStop(0.55, tint);
        glass.addColorStop(1, shade(tint, 0.6));
        panel(a, 0.47, b, 2.98, glass, isNight ? '#253b4f' : '#35566f');
        panel(a + 0.045, 0.5, a + 0.092, 2.94, isNight ? '#8aa3a23a' : '#e0f1eb80');
        panel((a + b) / 2 - 0.028, 0.5, (a + b) / 2 + 0.028, 2.93, isNight ? '#27415555' : '#28546b88');
        if (!isNight) {
          face(
            [coords(a + 0.14, 2.75), coords(b - 0.1, 2.75), coords(b - 0.1, 2.41), coords(a + 0.14, 2.12)],
            '#ecffff42'
          );
        }
        if (isNight && lit) panel(a + 0.2, 0.66, b - 0.2, 0.91, '#654d3850');
        panel(a + 0.12, 2.5, b - 0.13, 2.69, isNight && lit ? '#fbe0a3' : shade(tint, 1.23));
        panel(a + 0.14, 0.57, b - 0.1, 0.67, isNight && lit ? '#a68c61' : shade(tint, 0.78));
        if (j % 2 === 0) panel(a + 0.25, 1.04, a + 0.54, 1.75, shade(tint, 1.13));
      }
      if (horizontal && i === 0) {
        panel(-1.8, 0, 1.8, 2.59, isNight ? '#8b9977' : '#417880', '#b8c6c1');
        panel(-0.035, 0, 0.035, 2.56, '#becbc5');
      }
      panel(-half, 0, half, 0.26, isNight ? '#3b536a' : '#adc4cb');
      panel(-half, 0.025, half, 0.072, isNight ? '#78c6bb' : '#d8eae9');
    }

    function exterior() {
      const { angle } = cameraRef.current;
      for (let i = 0; i < FLOORS.length; i++) {
        const y = i * H;
        wallStrip('x', Math.sin(angle) > 0 ? 1 : -1, y, i);
        wallStrip('z', Math.cos(angle) > 0 ? 1 : -1, y, i);
      }
      const roof: BoxItem[] = [];
      box(roof, 0, BUILDING_HEIGHT, 0, W + 0.62, 0.42, D + 0.62, '#a5bac1');
      for (const z of [-8.7, 8.7]) box(roof, 0, BUILDING_HEIGHT + 0.42, z, 24.6, 0.32, 0.2, '#b9d1d0');
      for (const x of [-12.15, 12.15]) box(roof, x, BUILDING_HEIGHT + 0.42, 0, 0.2, 0.32, 17.2, '#b9d1d0');
      for (const [x, z] of [
        [-9, -5],
        [-9, -3],
        [-9, -1],
        [9, 4],
        [9, 6],
      ]) {
        box(roof, x, BUILDING_HEIGHT + 0.42, z, 1.4, 0.31, 0.96, '#708d8c');
        round(roof, x, BUILDING_HEIGHT + 0.66, z, 0.72, 0.45, 0.68, '#65ac86');
      }
      box(roof, -3, BUILDING_HEIGHT + 0.42, -1, 7, 0.92, 3.1, '#4b677c');
      for (let j = 0; j < 4; j++) box(roof, -5.7 + j * 1.8, BUILDING_HEIGHT + 1.34, -1, 1.18, 0.14, 2.48, '#6998b9');
      box(roof, 6, BUILDING_HEIGHT + 0.42, -3, 4, 0.68, 3, '#70918e');
      box(roof, 7, BUILDING_HEIGHT + 1.1, -3, 0.15, 1.34, 0.15, '#c4d3d7');
      paint(roof);
      sign('NEXUS GAME STUDIO', 0, BUILDING_HEIGHT - 0.15, Math.cos(angle) > 0 ? D / 2 + 0.1 : -D / 2 - 0.1);
    }

    function chair(list: BoxItem[], x: number, y: number, z: number) {
      box(list, x, y + 0.46, z, 0.82, 0.13, 0.8, '#314e61');
      box(list, x, y + 0.6, z + 0.35, 0.82, 0.64, 0.14, '#3c6371');
      box(list, x, y + 0.1, z, 0.16, 0.37, 0.17, '#3f4f59');
      box(list, x, y + 0.06, z, 0.61, 0.09, 0.55, '#465a67');
    }

    function movement(index: number, x: number, z: number, time: number): TripPose | null {
      const { floor, seat } = STAFF[index];
      const interval = 20000;
      const offset = time + floor * 8100;
      const cycle = Math.floor(offset / interval);
      if (time < 2200 || motion.matches || seat !== (cycle + floor) % 4) return null;
      const kind = (cycle + floor) % 3;
      const stop = kind === 2 && floor !== 1 ? cycle % 2 : kind;
      const [tx, tz] = DESTINATIONS[stop];
      const name = ['Đi lấy nước', 'Đi in tài liệu', 'Đến nhà ăn'][stop];
      const route: Array<[number, number]> = [
        [x, z],
        [x, 1.95],
        [tx, 1.95],
        [tx, tz],
      ];
      const lengths = route.slice(1).map(([a, b], i) => Math.hypot(a - route[i][0], b - route[i][1]));
      const distance = lengths.reduce((sum, l) => sum + l, 0);
      const duration = distance / 3.1;
      const elapsed = (offset % interval) / 1000;
      if (elapsed > 2 * duration + 2) return null;
      const returning = elapsed > duration + 2;
      const walk = elapsed < duration || returning;
      let left = Math.min(distance, (returning ? 2 * duration + 2 - elapsed : elapsed) * 3.1);
      let segment = 0;
      while (segment < lengths.length - 1 && left > lengths[segment]) {
        left -= lengths[segment];
        segment++;
      }
      const [ax, az] = route[segment];
      const [bx, bz] = route[segment + 1];
      const ratio = clamp(left / lengths[segment], 0, 1);
      const dx = (bx - ax) * (returning ? -1 : 1);
      const dz = (bz - az) * (returning ? -1 : 1);
      return {
        x: ax + (bx - ax) * ratio,
        z: az + (bz - az) * ratio,
        heading: Math.atan2(-dx, -dz),
        walk,
        name: returning ? 'Quay về bàn' : name,
      };
    }

    function worker(
      list: BoxItem[],
      index: number,
      x: number,
      y: number,
      z: number,
      time: number,
      color: string,
      trip: TripPose | null
    ) {
      const sim = simRef.current;
      const working = Boolean(sim.people[index]?.job && !sim.paused && !trip);
      const shirt = trip?.chairman
        ? '#343b54'
        : ['#be856a', '#7d83ac', '#4a987e', '#b9849d'][index % 4];
      const skin = ['#efba91', '#dba37a', '#b98062', '#efc39d'][index % 4];
      if (trip) {
        x = trip.x;
        z = trip.z;
      }
      const heading = trip?.heading ?? 0;
      const sin = Math.sin(heading);
      const cos = Math.cos(heading);
      const step = trip?.walk ? Math.sin(time * 0.011 + index) * 0.25 : 0;
      const bob = trip?.walk
        ? Math.abs(step) * 0.12
        : working && !motion.matches
          ? Math.sin(time * 0.012 + index) * 0.021
          : 0;
      const lift = trip && !trip.seated ? 0.35 : 0;

      function piece(
        dx: number,
        dy: number,
        dz: number,
        w: number,
        h: number,
        d: number,
        tint: string,
        shape: typeof box = box
      ) {
        const rotate = Math.abs(sin) > 0.7;
        shape(
          list,
          x + dx * cos + dz * sin,
          y + dy,
          z - dx * sin + dz * cos,
          rotate ? d : w,
          h,
          rotate ? w : d,
          tint
        );
      }

      piece(0, 0.58 + lift + bob, -0.03, 0.52, 0.61, 0.37, shirt);
      softShadow(x + 0.09, y + 0.028, z + 0.11, 0.59, 0.43, 0.23);
      piece(0, 1.18 + lift + bob, -0.05, 0.42, 0.43, 0.41, skin, round);
      piece(0, 1.5 + lift + bob, -0.012, 0.48, 0.17, 0.45, trip?.server ? '#fff4da' : '#3c3543', round);
      if (trip?.server) piece(0, 1.65 + lift + bob, -0.015, 0.4, 0.12, 0.38, '#fff7e7', round);
      for (const side of [-1, 1]) piece(side * 0.078, 1.39 + lift + bob, -0.24, 0.033, 0.038, 0.04, '#3b3940');
      if (trip?.server) piece(0, 0.68 + lift, -0.225, 0.42, 0.49, 0.045, '#80d7b4');
      if (trip?.tray) {
        piece(0, 0.91 + lift, -0.58, 0.6, 0.06, 0.37, '#d0dbd4');
        piece(-0.11, 1 + lift, -0.58, 0.21, 0.085, 0.16, '#fff1ca', round);
        piece(0.1, 1 + lift, -0.58, 0.17, 0.08, 0.14, '#d88458', round);
        piece(0.18, 0.98 + lift, -0.54, 0.085, 0.056, 0.085, '#75a962', round);
      }
      for (const side of [-1, 1]) {
        const stride = side * step;
        if (trip && !trip.seated) {
          piece(side * 0.15, 0.15 + Math.max(0, -stride * 0.34), stride, 0.2, 0.79, 0.22, '#33475f');
          piece(side * 0.15, 0.07 + Math.max(0, -stride * 0.34), stride - 0.07, 0.21, 0.14, 0.34, '#263542');
          const reach = trip.tray
            ? 0.44
            : trip.server
              ? 0.32 + (motion.matches ? 0 : Math.sin(time * 0.008 + index) * 0.13)
              : -stride * 0.62;
          piece(side * 0.32, 0.9 + lift, reach ? -0.12 - Math.abs(reach) * 0.45 : 0, 0.15, 0.24, 0.2, shirt);
          piece(side * 0.31, 0.83 + lift, trip.tray ? -0.49 : trip.server ? -reach : -stride * 0.85, 0.14, 0.14, 0.16, skin);
        } else {
          piece(side * 0.16, 0.47, -0.26, 0.21, 0.19, 0.49, '#33475f');
          piece(side * 0.16, 0.18, -0.45, 0.18, 0.32, 0.19, '#33475f');
          piece(side * 0.16, 0.09, -0.53, 0.2, 0.12, 0.3, '#263542');
          piece(side * 0.3, 0.87 + bob * side, -0.26, 0.17, 0.18, 0.42, shirt);
          piece(side * 0.27, 0.88 + bob * side, -0.49, 0.16, 0.13, 0.18, skin);
        }
      }
      const [px, py] = projectPoint(x, y + 1.46 + lift, z);
      visiblePeople.push({ px, py, wx: x, wz: z, index, color, working, chairman: trip?.chairman });
    }

    function utilities(list: BoxItem[], y: number, time: number) {
      box(list, -10.5, y, 1.02, 0.79, 1.12, 0.71, '#cee0e4');
      box(list, -10.5, y + 1.12, 1.02, 0.56, 0.54, 0.52, '#59bcea');
      box(list, -10.5, y + 1.65, 1.02, 0.41, 0.1, 0.42, '#92dbfa');
      box(list, -10.65, y + 0.82, 1.39, 0.09, 0.08, 0.08, '#e18377');
      box(list, -10.36, y + 0.82, 1.39, 0.09, 0.08, 0.08, '#408ed0');
      box(list, 10.5, y, 1.02, 1.55, 0.84, 0.84, '#6c8593');
      box(list, 10.5, y + 0.84, 1.02, 1.35, 0.42, 0.78, '#d1d9de');
      box(list, 10.5, y + 1.06, 1.43, 0.79, 0.12, 0.04, '#364b5c');
      box(list, 10.5, y + 1.08, 1.5, 0.67, 0.025, 0.28, '#e9e5d6');
      box(
        list,
        10.8,
        y + 1.28,
        1.13,
        0.18,
        0.03,
        0.15,
        motion.matches || Math.floor(time / 550) % 2 ? '#76e3aa' : '#537f77'
      );
    }

    function mealWalk(points: Array<[number, number]>, ratio: number, name: string, tray = false): TripPose {
      const part = clamp(ratio, 0, 1) * (points.length - 1);
      const i = Math.min(points.length - 2, Math.floor(part));
      const f = part - i;
      const [x, z] = points[i];
      const [nx, nz] = points[i + 1];
      return {
        x: x + (nx - x) * f,
        z: z + (nz - z) * f,
        heading: Math.atan2(x - nx, z - nz),
        walk: !motion.matches,
        name,
        tray,
      };
    }

    function mealVisitors(time: number): Map<number, TripPose> {
      const guests = new Map<number, TripPose>();
      const mealStart = mealStartRef.current;
      if (mealStart === null) return guests;
      const elapsed = time - mealStart;
      if (elapsed < 0 || elapsed >= MEAL_END) return guests;

      MEAL_GUESTS.forEach((id, j) => {
        const desk: [number, number] = [2.3 + 5.3 * (j % 2) + (Math.floor(j / 2) - 1) * 1.0, 4.13];
        const service = MEAL_ARRIVAL + j * MEAL_SLOT;
        const collect = service + MEAL_SLOT - 400;
        const seatTime = collect + 5800;
        const leave = seatTime + 12500;
        const queuedX = -6.4 + j * 1.47;

        if (elapsed < MEAL_ARRIVAL) {
          guests.set(
            id,
            mealWalk(
              [
                [11 - j * 0.38, -6 + j * 0.5],
                [queuedX, -5],
                [queuedX, -1.6],
              ],
              elapsed / MEAL_ARRIVAL,
              'Đến nhà ăn'
            )
          );
        } else if (elapsed < collect) {
          const turn = Math.floor((elapsed - MEAL_ARRIVAL) / MEAL_SLOT);
          const blend = clamp(((elapsed - MEAL_ARRIVAL) % MEAL_SLOT) / 650, 0, 1);
          const space = Math.max(0, j - turn) + (turn && j >= turn ? 1 - blend : 0);
          guests.set(id, {
            x: -6.4 + space * 1.47,
            z: -1.6,
            heading: Math.PI / 2,
            walk: turn > 0 && blend < 1 && !motion.matches,
            name: j === turn ? 'Đang nhận cơm' : 'Đang xếp hàng',
          });
        } else if (elapsed < seatTime) {
          guests.set(
            id,
            mealWalk(
              [
                [-6.4, -1.6],
                [-6.4, 2],
                [desk[0], 2],
                desk,
              ],
              (elapsed - collect) / (seatTime - collect),
              'Mang khay cơm',
              true
            )
          );
        } else if (elapsed < leave) {
          guests.set(id, {
            x: desk[0],
            z: desk[1],
            heading: Math.PI,
            seated: true,
            name: 'Đang ăn trưa',
            tray: true,
          });
        } else if (elapsed < leave + 4500) {
          guests.set(
            id,
            mealWalk([desk, [desk[0], 2], [11, 2], [11, -6]], (elapsed - leave) / 4500, 'Về phòng làm việc')
          );
        }
      });

      return guests;
    }

    function canteen(list: BoxItem[], y: number, time: number, mealFrame: Map<number, TripPose>) {
      box(list, -7.8, y, -0.7, 1.22, 1.04, 6.0, '#3e7a70');
      for (let j = 0; j < 12; j++) box(list, -7.161, y + 0.13, -3.39 + j * 0.47, 0.057, 0.8, 0.105, '#58998a');
      box(list, -7.11, y + 0.17, -0.7, 0.045, 0.08, 5.75, '#cfb77b');
      box(list, -7.8, y + 1.04, -0.7, 1.38, 0.12, 6.12, '#e5dcc5');
      for (let i = 0; i < 5; i++) {
        const z = -3.15 + i * 1.02;
        box(list, -7.8, y + 1.16, z, 0.81, 0.19, 0.81, '#a6b8b4');
        box(
          list,
          -7.8,
          y + 1.35,
          z,
          0.68,
          0.06,
          0.64,
          ['#f5e8bc', '#c47952', '#79ae68', '#d7a572', '#ce735c'][i]
        );
        for (let j = 0; j < 4; j++) {
          round(
            list,
            -7.96 + (j % 2) * 0.27,
            y + 1.41,
            z - 0.16 + Math.floor(j / 2) * 0.27,
            0.16,
            0.07,
            0.15,
            ['#fff1d4', '#e9a064', '#a6bc72', '#f5cc92', '#e6886b'][i]
          );
        }
      }
      box(list, -10.6, y, -5.9, 1.05, 2.12, 0.91, '#a9bfc7');
      box(list, -10.6, y + 1.26, -5.42, 0.74, 0.08, 0.075, '#435b65');
      box(list, -4, y, -6.8, 5.1, 0.93, 1.23, '#648d78');
      box(list, -4, y + 0.93, -6.8, 5.25, 0.14, 1.36, '#d3d7be');
      for (let j = 0; j < 3; j++) box(list, -5.45 + j * 1.08, y + 1.08, -6.8, 0.69, 0.15, 0.56, '#b6ced0');

      for (const x of [2.3, 7.6]) {
        softShadow(x, y + 0.026, 5.15, 2.22, 1.09, 0.19);
        box(list, x, y + 0.74, 5.15, 3.85, 0.14, 1.25, '#cfa57c');
        box(list, x, y + 0.78, 5.15, 3.88, 0.035, 1.27, '#ad825b');
        round(list, x, y + 0.89, 5.17, 0.25, 0.18, 0.24, '#d9e1be');
        round(list, x, y + 1.02, 5.17, 0.3, 0.26, 0.28, '#70a783');
        box(list, x, y, 5.15, 0.23, 0.74, 0.27, '#496276');
        for (const z of [4.13, 6.26]) {
          box(list, x, y + 0.44, z, 3.78, 0.14, 0.52, '#648979');
          for (const edge of [-1.67, 1.67]) box(list, x + edge, y, z, 0.16, 0.44, 0.2, '#446470');
        }
      }
      for (let j = 0; j < 6; j++) groundRect(-5.8 + j * 1.47, y + 0.033, -1.6, 0.3, 0.5, '#e7d48b');

      const teamPositions: Array<[number, number, number]> = [
        [-9.1, -1.6, -Math.PI / 2],
        [-9.1, 0.42, -Math.PI / 2],
        [-4, -5.9, 0],
        [-2.0, -5.92, 0],
      ];
      teamPositions.forEach(([x, z, heading], j) => {
        worker(list, j + 4, x, y, z, time, FLOORS[1].color, {
          x,
          z,
          heading,
          server: true,
          name: j < 2 ? 'Phát cơm' : 'Chuẩn bị suất ăn',
        });
      });
      for (const [index, pose] of mealFrame) {
        worker(list, index, pose.x, y, pose.z, time, FLOORS[STAFF[index].floor].color, pose);
      }
    }

    function workstation(list: BoxItem[], x: number, y: number, z: number, color: string, active: boolean, time: number) {
      box(list, x, y + 0.92, z, 2.6, 0.14, 1.28, '#be9c7d');
      for (const side of [-1, 1]) box(list, x + side * 1.07, y, z, 0.13, 0.93, 1.04, '#44596d');
      for (const dx of [-0.55, 0.55]) {
        box(list, x + dx, y + 1.05, z - 0.37, 0.12, 0.25, 0.15, '#43526a');
        box(list, x + dx, y + 1.27, z - 0.37, 0.97, 0.52, 0.11, '#263749');
        box(list, x + dx, y + 1.3, z - 0.3, 0.85, 0.43, 0.035, active ? color : '#526b7a');
        for (let line = 0; line < 3; line++) {
          box(
            list,
            x + dx - 0.1,
            y + 1.36 + line * 0.09,
            z - 0.27,
            0.36 + (active ? (Math.floor(time / 420 + line) % 3) * 0.07 : 0),
            0.019,
            0.016,
            '#e1f1e9'
          );
        }
      }
      box(list, x, y + 1.06, z + 0.3, 0.69, 0.037, 0.23, '#344955');
    }

    function chairmanOffice(list: BoxItem[], y: number, time: number) {
      const x = -8.85;
      const wood = '#806047';
      const frame = '#c4a772';
      groundRect(x, y + 0.033, -4.13, 6.62, 8.65, '#64786d');
      groundRect(x, y + 0.037, -3.77, 5.23, 5.43, '#a3916e');
      for (const side of [-12.22, -5.48]) {
        box(list, side, y, -4.18, 0.15, 0.72, 8.6, wood);
        box(list, side, y + 1.87, -4.18, 0.11, 0.1, 8.6, frame);
        for (const z of [-8.41, -5.67, -2.88, 0.08]) box(list, side, y, z, 0.13, 1.96, 0.13, frame);
      }
      box(list, x, y, -8.4, 6.65, 1.68, 0.16, wood);
      for (const [px, w] of [
        [-11.13, 2.14],
        [-6.71, 2.38],
      ]) {
        box(list, px, y, 0.08, w, 0.72, 0.17, wood);
        box(list, px, y + 1.85, 0.08, w, 0.1, 0.13, frame);
      }
      for (const px of [-10.03, -7.9]) box(list, px, y, 0.08, 0.13, 2.24, 0.13, frame);
      box(list, -8.96, y + 2.14, 0.08, 2.16, 0.1, 0.13, frame);
      box(list, -7.95, y, 0.53, 0.14, 1.85, 0.94, wood);
      box(list, x, y + 0.86, -5.8, 3.68, 0.19, 1.39, '#ba8c5c');
      box(list, x, y, -5.91, 3.31, 0.85, 0.35, wood);
      box(list, x - 0.61, y + 1.05, -6, 1.03, 0.46, 0.13, '#223842');
      box(list, x - 0.61, y + 1.12, -5.92, 0.86, 0.3, 0.025, '#89b3a8');
      box(list, x + 0.77, y + 1.05, -5.54, 0.61, 0.035, 0.44, '#f2e9ca');
      box(list, x + 0.77, y + 1.1, -5.54, 0.44, 0.02, 0.31, '#ded4ac');
      chair(list, x, y, -4.78);
      worker(list, STAFF.length - 1, x, y, -4.78, time, '#e9c78c', {
        x,
        z: -4.78,
        heading: 0,
        seated: true,
        chairman: true,
        name: 'Chủ tịch',
      });
      box(list, -10.94, y, -2.09, 1.31, 0.47, 2.25, '#3b5a58');
      box(list, -11.53, y + 0.45, -2.09, 0.19, 0.55, 2.29, '#50726c');
      box(list, -9.44, y + 0.33, -2.09, 0.83, 0.15, 1.33, '#bc945e');
      round(list, -8.13, y, -7.67, 0.67, 0.29, 0.65, '#bca783');
      round(list, -8.13, y + 0.3, -7.67, 0.89, 0.7, 0.88, '#629775');
    }

    function directorOffice(list: BoxItem[], y: number) {
      const isNight = nightRef.current;
      const wood = '#6a5043';
      const trim = '#bd9663';
      const glass = '#92b2ad';
      groundRect(8.75, y + 0.028, -4.08, 6.82, 8.64, isNight ? '#374545' : '#84958c');
      groundRect(8.55, y + 0.031, -1.98, 4.45, 3.45, isNight ? '#46565a' : '#afad92');
      for (const side of [5.32, 12.18]) {
        box(list, side, y, -4.08, 0.16, 0.74, 8.9, wood);
        box(list, side, y + 1.79, -4.08, 0.13, 0.11, 8.9, glass);
        for (const z of [-8.52, -6.3, -4.1, -1.9, 0.36]) box(list, side, y, z, 0.14, 1.9, 0.14, glass);
      }
      box(list, 8.75, y, -8.53, 6.86, 1.35, 0.15, wood);
      box(list, 8.75, y + 1.35, -8.53, 6.86, 0.11, 0.15, trim);
      for (const [x, w] of [
        [6.22, 1.8],
        [10.7, 2.95],
      ]) {
        box(list, x, y, 0.36, w, 0.73, 0.16, wood);
        box(list, x, y + 1.79, 0.36, w, 0.11, 0.14, glass);
      }
      for (const x of [7.12, 9.23]) box(list, x, y, 0.36, 0.14, 2.14, 0.15, trim);
      box(list, 8.17, y + 2.04, 0.36, 2.25, 0.1, 0.15, trim);
      box(list, 9.12, y, 0.87, 0.13, 1.73, 1.03, '#84694c');
      box(list, 9.03, y + 0.91, 1.27, 0.08, 0.07, 0.13, '#e3c187');
      box(list, 8.6, y, -7.06, 4.1, 1.6, 0.59, wood);
      for (const x of [7.2, 8.05, 9.1, 9.74]) box(list, x, y + 1.6, -7.06, 0.21, 0.34, 0.33, trim);
      box(list, 11.05, y, -4.2, 1.05, 0.48, 2.04, '#507169');
      box(list, 11.48, y + 0.48, -4.2, 0.2, 0.53, 2.04, '#5a8177');
      box(list, 9.88, y + 0.36, -4.15, 0.74, 0.11, 1.28, trim);
    }

    function interior(
      i: number,
      y: number,
      time: number,
      meetingFrame: boolean,
      mealFrame: Map<number, TripPose>
    ) {
      const f = FLOORS[i];
      const sim = simRef.current;
      const isNight = nightRef.current;
      const { angle } = cameraRef.current;
      const list: BoxItem[] = [];
      const base: BoxItem[] = [];
      const director = i === FLOORS.length - 1;
      const dining = i === 1;

      box(base, 0, y - 0.24, 0, W, 0.24, D, '#688596');
      paint(base);
      groundRect(0, y + 0.006, 0, W - 0.18, D - 0.18, i % 2 ? '#a5a993' : '#b4aa94');

      if (dining) {
        for (let x = -12; x < 12; x += 2) {
          for (let z = -8; z < 8; z += 2) {
            const tint = ((x + z) / 2) % 2 === 0 ? '#c7cdb9' : '#b6c4b6';
            groundRect(x + 1, y + 0.016, z + 1, 1.96, 1.96, isNight ? shade(tint, 0.7) : tint);
          }
        }
        groundRect(5.1, y + 0.022, 5.1, 9.7, 4.25, isNight ? '#526d64' : '#8caa93');
      } else {
        groundRect(0.4, y + 0.02, -2.6, 19, 4.7, shade(f.color, 0.58));
        groundRect(0, y + 0.02, 4.45, 10, 4.4, shade(f.color, 0.71));
        for (let x = -11; x < 12; x++) groundRect(x, y + 0.013, 0, 0.035, D - 0.25, '#908679');
      }

      const back = Math.cos(angle) > 0 ? -1 : 1;
      const side = Math.sin(angle) > 0 ? -1 : 1;
      box(list, 0, y, back * 8.8, 24.8, 0.68, 0.19, '#b9cbd0');
      box(list, side * 12.35, y, 0, 0.19, 0.68, 17.6, '#a7c0c8');
      for (let x = -10; x <= 10; x += 2) {
        box(list, x, y + 0.69, back * 8.8, 0.095, 1.22, 0.19, '#7d9eaa');
        box(list, x + 0.92, y + 1.65, back * 8.8, 1.8, 0.1, 0.16, '#88b0bc');
      }
      for (const x of [-10.8, 10.8]) for (const z of [-6.9, 6.9]) tree(list, x, z, y);

      if (!dining) {
        for (let s = 0; s < 4; s++) {
          const [baseX, z] = SEATS[s];
          const index = i * 4 + s;
          const x = director && s === 0 ? -4.0 : director && s === 1 ? -0.2 : baseX;
          const seatZ = director && s < 2 ? -4.65 : z;
          const trip = movement(index, x, seatZ + 1.03, time);

          if (director && s === 3) {
            box(list, x, y + 0.78, z, 3.18, 0.23, 1.64, '#7e5946');
            box(list, x, y, z - 0.52, 2.95, 0.77, 0.4, '#725848');
            box(list, x, y + 1.01, z - 0.3, 1.05, 0.53, 0.11, '#344f62');
            box(list, x, y + 1.1, z - 0.232, 0.87, 0.33, 0.03, '#99c3c7');
            box(list, x + 0.91, y + 1.02, z + 0.15, 0.57, 0.04, 0.37, '#dfd1af');
          } else {
            workstation(
              list,
              x,
              y,
              seatZ,
              f.color,
              Boolean(sim.people[index]?.job),
              motion.matches ? 0 : time
            );
          }
          chair(list, x, y, seatZ + 1.03);

          const inMeeting = meetingFrame && MEETING_MEMBERS.includes(index);
          const inMeal = mealFrame.has(index);
          if (!inMeeting && !inMeal) {
            worker(list, index, x, y, seatZ + 1.03, time, f.color, trip);
          }
          if (trip && !inMeal && !inMeeting) {
            awayMapRef.current.set(index, trip.name);
          }
        }
      }

      utilities(list, y, time);
      if (dining) {
        canteen(list, y, time, mealFrame);
      } else {
        box(list, 0, y + 0.78, 4.5, 5.5, 0.16, 2.1, '#ba9978');
        box(list, 0, y, 4.5, 2.6, 0.78, 0.75, shade(f.color, 0.59));
        for (const x of [-2, 0, 2]) {
          box(list, x, y + 0.45, 6.2, 0.74, 0.14, 0.73, '#52717c');
          box(list, x, y + 0.55, 6.51, 0.75, 0.41, 0.14, '#547e88');
          box(list, x, y + 0.1, 6.2, 0.14, 0.35, 0.14, '#465766');
          box(list, x, y + 0.94, 4.57, 0.43, 0.035, 0.28, '#dbe7d9');
        }
        box(list, -7.5, y, 4, 3.2, 0.46, 1.25, shade(f.color, 0.72));
        box(list, -7.5, y + 0.46, 3.52, 3.25, 0.45, 0.25, shade(f.color, 0.83));
        box(list, -7.5, y + 0.22, 5.7, 1.75, 0.13, 0.98, '#d1b08f');
        box(list, 8.9, y, 4.6, 2.3, 2.35, 0.32, '#526e80');
        box(list, 8.9, y + 0.2, 4.78, 1.84, 1.88, 0.05, '#829fab');
      }

      if (i === 0) {
        box(list, 0, y, -6.15, 5.0, 0.94, 1.4, '#96876d');
        box(list, 0, y + 0.94, -6.15, 5.2, 0.13, 1.52, '#e9d7b6');
      }
      if (director) {
        directorOffice(list, y);
        chairmanOffice(list, y, time);
        if (meetingFrame) {
          MEETING_MEMBERS.forEach((index, j) => {
            const [mx, mz] = MEETING_SEATS[j];
            chair(list, mx, y, mz);
            worker(list, index, mx, y, mz, time, FLOORS[STAFF[index].floor].color, {
              x: mx,
              z: mz,
              seated: true,
              heading: j < 2 ? 0 : Math.PI,
              name: 'Họp tiến độ',
            });
          });
        }
      }

      paint(list);

      if (viewRef.current >= 0) {
        sign(
          dining
            ? 'NHÀ ĂN'
            : i === 0
              ? 'KHU CHỜ'
              : i === 5
                ? 'BÀN DUYỆT BẢN DỰNG'
                : director
                  ? 'PHÒNG HỌP ĐIỀU HÀNH'
                  : 'KHU HỌP NHÓM',
          0,
          y + 1.48,
          4.5,
          true
        );
        sign('BÌNH NƯỚC', -10.5, y + 1.95, 1.03, true);
        sign('MÁY IN', 10.5, y + 1.87, 1.03, true);
        if (i === 0) sign('LỄ TÂN', 0, y + 1.6, -6.15, true);
        if (dining) {
          sign('QUẦY PHÁT CƠM', -8, y + 2.23, -1.6, true);
          sign('BÀN ĂN', 4.9, y + 1.88, 5.15, true);
          sign('KHU BẾP', -4, y + 1.67, -6.8, true);
        }
        if (director) {
          sign('PHÒNG GIÁM ĐỐC', 8, y + 2.42, -4.9, true);
          sign('PHÒNG CHỦ TỊCH', -8.85, y + 2.58, -5.7, true);
        }
      }
    }

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (time: number) => {
      const isNight = nightRef.current;
      const curSeason = seasonRef.current;
      const evt = realEventRef.current;
      const curView = viewRef.current;
      const { angle, tilt, zoom, chairFocus } = cameraRef.current;

      const isGolden = !isNight && (evt.dayPhase === 'dawn' || evt.dayPhase === 'sunset');
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      if (isNight) {
        sky.addColorStop(0, curSeason === 'tet' ? '#240f1b' : '#0e1834');
        sky.addColorStop(0.62, curSeason === 'tet' ? '#411b2a' : '#253b5a');
        sky.addColorStop(1, curSeason === 'tet' ? '#4e2730' : '#314259');
      } else if (isGolden) {
        sky.addColorStop(0, '#303b66');
        sky.addColorStop(0.55, '#9d534b');
        sky.addColorStop(1, '#e8b382');
      } else if (curSeason === 'spring') {
        sky.addColorStop(0, '#445a82');
        sky.addColorStop(0.6, '#8da8c9');
        sky.addColorStop(1, '#e6cadb');
      } else if (curSeason === 'fall') {
        sky.addColorStop(0, '#3c4b66');
        sky.addColorStop(0.6, '#926f5d');
        sky.addColorStop(1, '#dfc099');
      } else if (curSeason === 'winter') {
        sky.addColorStop(0, '#3b5775');
        sky.addColorStop(0.62, '#7da1bf');
        sky.addColorStop(1, '#d3e5f2');
      } else if (curSeason === 'tet') {
        sky.addColorStop(0, '#5e2330');
        sky.addColorStop(0.62, '#9e4347');
        sky.addColorStop(1, '#f0c990');
      } else {
        sky.addColorStop(0, '#2b5265');
        sky.addColorStop(0.62, '#608f98');
        sky.addColorStop(1, '#9fbbad');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      const lx = width * 0.83;
      const ly = height * (isGolden ? 0.28 : 0.18);
      const halo = ctx.createRadialGradient(lx, ly, 5, lx, ly, width * 0.45);
      halo.addColorStop(
        0,
        isNight
          ? evt.eventId === 'mid_autumn'
            ? '#fde68a75'
            : '#a5c6f250'
          : isGolden
            ? '#ffbb7780'
            : '#fff2bd65'
      );
      halo.addColorStop(1, '#e5ffff00');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      if (isNight && curView < 0) {
        const isMidAutumn = evt.eventId === 'mid_autumn';
        ctx.fillStyle = isMidAutumn ? '#fde68a' : '#e6f3db';
        ctx.beginPath();
        ctx.arc(lx, ly, isMidAutumn ? 20 : 13, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 32; i++) {
          ctx.fillStyle = i % 3 ? '#d7ebfa80' : '#e9f5ffb0';
          ctx.fillRect(
            width * (((i * 31) % 101) / 101),
            height * 0.42 * (((i * 19) % 47) / 47),
            i % 4 === 0 ? 2 : 1,
            1
          );
        }
      }

      const dt = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0.016;
      lastTime = time;
      const isImmersed = Boolean(immersionRef.current && playerStateRef?.current && curView !== -2);
      const player = playerStateRef?.current;

      const s = Math.sin(angle);
      const c = Math.cos(angle);
      const st = Math.sin(tilt);
      const ct = Math.cos(tilt);

      // Update player avatar physics & camera follow in Immersion Mode
      if (isImmersed && player) {
        let sx = dpadVecRef?.current?.x ?? 0;
        let sy = dpadVecRef?.current?.y ?? 0;
        if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) sx -= 1;
        if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) sx += 1;
        if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) sy -= 1;
        if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) sy += 1;

        const running = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
        const speed = (curView === -1 ? (running ? 16.5 : 10.2) : running ? 9.5 : 6.0);

        if (sx !== 0 || sy !== 0) {
          // Camera-relative movement so UP always moves up on screen
          const mag = Math.hypot(sx, sy);
          const nx = sx / mag;
          const ny = sy / mag;
          const wdx = nx * c + ny * s;
          const wdz = -nx * s + ny * c;
          const [clampedX, clampedZ] = clampPlayerPosition(
            player.x + wdx * speed * dt,
            player.z + wdz * speed * dt,
            curView
          );
          player.x = clampedX;
          player.z = clampedZ;
          player.heading = Math.atan2(-wdx, -wdz);
          player.walking = true;
          player.running = running;
          player.targetX = null;
          player.targetZ = null;
          player.walkPhase += dt * (running ? 14 : 9.5);
        } else if (player.targetX !== null && player.targetZ !== null) {
          const dx = player.targetX - player.x;
          const dz = player.targetZ - player.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.28) {
            player.targetX = null;
            player.targetZ = null;
            player.walking = false;
            player.running = false;
          } else {
            const step = Math.min(dist, speed * dt);
            const [clampedX, clampedZ] = clampPlayerPosition(
              player.x + (dx / dist) * step,
              player.z + (dz / dist) * step,
              curView
            );
            player.x = clampedX;
            player.z = clampedZ;
            player.heading = Math.atan2(-dx, -dz);
            player.walking = true;
            player.running = false;
            player.walkPhase += dt * 9.5;
          }
        } else {
          player.walking = false;
          player.running = false;
        }

        const followLerp = 1 - Math.exp(-dt * 7.5);
        player.camX += (player.x - player.camX) * followLerp;
        player.camZ += (player.z - player.camZ) * followLerp;
      }

      const scale =
        Math.min(
          width / (curView >= 0 ? 35 : curView === -1 ? 78 : 48),
          height / (curView === -2 ? 55 : curView >= 0 ? 21 : 58)
        ) * zoom;
      const focus = curView === -2 ? 18.5 : curView >= 0 ? 1 : 9.8;
      const centerYFactor = curView === -1 ? 0.56 : 0.54;
      const cameraX = isImmersed && player ? player.camX : chairFocus ? -6.8 : 0;
      const cameraZ = isImmersed && player ? player.camZ : chairFocus ? -3.7 : 0;

      lastCamX = cameraX;
      lastCamZ = cameraZ;
      lastScale = scale;
      lastFocus = focus;
      lastCenterY = centerYFactor;

      projectPoint = (x: number, y: number, z: number) => [
        width * 0.5 + ((x - cameraX) * c - (z - cameraZ) * s) * scale,
        height * centerYFactor +
          (((x - cameraX) * s + (z - cameraZ) * c) * st - (y - focus) * ct) * scale,
      ];

      const drawPlayerGroundRing = (px: number, pz: number, yBase: number, radius: number, color: string, pulse = true) => {
        const rr = pulse && !motion.matches ? radius + Math.sin(time * 0.007) * 0.14 : radius;
        const pts: Array<[number, number]> = [];
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          pts.push(projectPoint(px + Math.cos(a) * rr, yBase, pz + Math.sin(a) * rr));
        }
        ctx.save();
        ctx.beginPath();
        pts.forEach(([x2, y2], i) => (i ? ctx.lineTo(x2, y2) : ctx.moveTo(x2, y2)));
        ctx.closePath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = `${color}28`;
        ctx.fill();
        ctx.restore();
      };

      const drawPlayerAvatar = (p: PlayerAvatarState, yBase: number) => {
        const meta = PERSONA_META[personaRef.current];
        const avatarScale = curView === -1 ? 1.55 : 1.05;
        const bob = p.walking && !motion.matches ? Math.abs(Math.sin(p.walkPhase)) * 0.16 * avatarScale : 0;
        const step = p.walking && !motion.matches ? Math.sin(p.walkPhase) * 0.28 : 0;
        const sinH = Math.sin(p.heading);
        const cosH = Math.cos(p.heading);
        const list: BoxItem[] = [];

        const piece = (
          dx: number,
          dy: number,
          dz: number,
          w: number,
          h: number,
          d: number,
          tint: string,
          shape: typeof box = box
        ) => {
          const rot = Math.abs(sinH) > 0.7;
          shape(
            list,
            p.x + (dx * cosH + dz * sinH) * avatarScale,
            yBase + dy * avatarScale,
            p.z + (-dx * sinH + dz * cosH) * avatarScale,
            (rot ? d : w) * avatarScale,
            h * avatarScale,
            (rot ? w : d) * avatarScale,
            tint
          );
        };

        drawPlayerGroundRing(p.x, p.z, yBase + 0.05, curView === -1 ? 1.25 : 0.85, meta.aura, true);
        softShadow(p.x + 0.1, yBase + 0.04, p.z + 0.1, 0.72 * avatarScale, 0.55 * avatarScale, 0.28);

        // Legs
        for (const side of [-1, 1]) {
          const stride = side * step;
          piece(side * 0.16, 0.16 + Math.max(0, -stride * 0.35), stride, 0.21, 0.78, 0.22, meta.pants);
          piece(side * 0.16, 0.06 + Math.max(0, -stride * 0.35), stride - 0.07, 0.22, 0.14, 0.34, '#18222d');
        }
        // Torso & tie/badge accent
        piece(0, 0.86 + bob, -0.02, 0.56, 0.68, 0.39, meta.shirt);
        piece(0, 1.02 + bob, -0.22, 0.14, 0.34, 0.05, meta.aura);
        // Arms swinging
        for (const side of [-1, 1]) {
          const swing = side * -step * 0.7;
          piece(side * 0.36, 1.02 + bob, swing * 0.5, 0.17, 0.44, 0.19, meta.shirt);
          piece(side * 0.36, 0.78 + bob, swing * 0.7, 0.15, 0.16, 0.16, '#f0be96', round);
        }
        // Head & hair
        piece(0, 1.54 + bob, -0.04, 0.46, 0.46, 0.45, '#f0be96', round);
        piece(0, 1.88 + bob, -0.01, 0.5, 0.18, 0.47, meta.hair, round);
        for (const side of [-1, 1]) {
          piece(side * 0.09, 1.75 + bob, -0.25, 0.04, 0.045, 0.04, '#242228');
        }

        paint(list);

        // Floating badge & active speech bubble (always legible)
        const [bx, by] = projectPoint(p.x, yBase + (2.35 + bob) * avatarScale, p.z);
        ctx.save();
        ctx.font = '700 11px "Plus Jakarta Sans", system-ui';
        const label = meta.displayName;
        const lw = ctx.measureText(label).width + 14;
        ctx.fillStyle = '#091522ee';
        ctx.fillRect(bx - lw / 2, by - 16, lw, 19);
        ctx.strokeStyle = meta.aura;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx - lw / 2, by - 16, lw, 19);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(label, bx, by - 3);

        if (p.bubbleText && time < p.bubbleUntil) {
          ctx.font = '700 12px "Plus Jakarta Sans", system-ui';
          const tw = ctx.measureText(p.bubbleText).width + 18;
          const bbY = by - 44 - (motion.matches ? 0 : Math.sin(time * 0.008) * 2.5);
          ctx.fillStyle = '#fefce8f5';
          ctx.fillRect(bx - tw / 2, bbY - 14, tw, 23);
          ctx.strokeStyle = meta.aura;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(bx - tw / 2, bbY - 14, tw, 23);
          ctx.fillStyle = '#1e293b';
          ctx.fillText(p.bubbleText, bx, bbY + 1);
        }
        ctx.restore();
      };

      visiblePeople = [];
      awayMapRef.current.clear();
      const meetingFrame = time < meetingUntilRef.current;
      const mealFrame = mealVisitors(time);
      if (meetingFrame) {
        for (const index of MEETING_MEMBERS) {
          mealFrame.delete(index);
          awayMapRef.current.set(index, 'Họp tiến độ');
        }
      }
      for (const [i, pose] of mealFrame) {
        awayMapRef.current.set(i, pose.name);
      }

      if (curView === -1) {
        const cityRc: CityRenderCtx = {
          ctx,
          width,
          height,
          angle,
          tilt,
          isNight,
          season: curSeason,
          evt,
          time,
          reduceMotion: motion.matches,
          projectPoint,
          depth,
          shade,
          face,
          groundRect,
          paint,
          softShadow,
          tree,
          snowman,
          sign,
        };
        drawCityGroundAndRoads(cityRc);
        campus(time, true);

        // Draw subtle pulsing landmark beacons in Immersion Mode so user can spot doors & spots easily
        if (isImmersed) {
          for (const lm of CITY_LANDMARKS) {
            drawPlayerGroundRing(lm.x, lm.z, -0.31, lm.id === 'hq_door' ? 2.1 : 1.45, lm.accent, true);
          }
          if (player && player.targetX !== null && player.targetZ !== null) {
            drawPlayerGroundRing(player.targetX, player.targetZ, -0.29, 0.9, '#ffffff', true);
          }
        }

        const { back, front } = buildSurroundingCityItems(cityRc);
        if (isImmersed && player) {
          const pDepth = depth(player.x, 0, player.z);
          const allItems = [
            ...back,
            { depth: depth(0, 0, 0), draw: exterior },
            ...front,
            { depth: pDepth, draw: () => drawPlayerAvatar(player, -0.34) },
          ];
          allItems.sort((a, b) => a.depth - b.depth);
          for (const item of allItems) item.draw();
        } else {
          for (const item of back) item.draw();
          exterior();
          for (const item of front) item.draw();
        }
      } else if (curView === -2) {
        campus(time, false);
        for (let i = 0; i < FLOORS.length; i++) {
          interior(i, i * 6.15, time, meetingFrame, mealFrame);
          sign(FLOORS[i].short, -13.2, i * 6.15 + 0.7, 6, true);
        }
      } else {
        interior(curView, 0, time, meetingFrame, mealFrame);
        if (isImmersed && player) {
          // Render floor spot beacons
          for (const sp of FLOOR_SPOTS) {
            if (sp.floor === -1 || sp.floor === curView) {
              drawPlayerGroundRing(sp.x, sp.z, 0.04, sp.exitToCity ? 1.7 : 1.05, sp.exitToCity ? '#00f5ff' : '#e9c78c', true);
            }
          }
          if (player.targetX !== null && player.targetZ !== null) {
            drawPlayerGroundRing(player.targetX, player.targetZ, 0.05, 0.7, '#ffffff', true);
          }
          drawPlayerAvatar(player, 0.02);
        }
      }

      // Compute nearest interactive prompt in Immersion Mode
      let nearbyStaffIndex: number | null = null;
      if (isImmersed && player) {
        let prompt: NearbyPrompt | null = null;
        if (curView === -1) {
          let bestDist = Infinity;
          for (const lm of CITY_LANDMARKS) {
            const d = Math.hypot(player.x - lm.x, player.z - lm.z);
            if (d <= lm.radius && d < bestDist) {
              bestDist = d;
              prompt = {
                id: `lm:${lm.id}`,
                kind: lm.enterFloor !== undefined ? 'door' : 'landmark',
                zoneLabel: lm.label,
                actionLabel: lm.actionLabel,
                accent: lm.accent,
                enterFloor: lm.enterFloor,
                bubbleText: lm.bubbleText,
                narrationText: lm.narrationText,
              };
            }
          }
        } else if (curView >= 0) {
          // Check nearby staff on current floor first
          let bestStaffDist = 4.1;
          for (const vp of visiblePeople) {
            const d = Math.hypot(player.x - vp.wx, player.z - vp.wz);
            if (d < bestStaffDist) {
              bestStaffDist = d;
              nearbyStaffIndex = vp.index;
            }
          }
          if (nearbyStaffIndex !== null) {
            const isChairmanPerson = visiblePeople.find((p) => p.index === nearbyStaffIndex)?.chairman;
            const stfName = isChairmanPerson
              ? 'Chủ tịch Phạm Đức Việt'
              : STAFF[nearbyStaffIndex]?.name ?? 'Nhân viên';
            prompt = {
              id: `staff:${nearbyStaffIndex}:${isChairmanPerson ? 'ch' : 'st'}`,
              kind: 'staff',
              zoneLabel: `${FLOORS[curView].short} · ${stfName}`,
              actionLabel: `Chào hỏi ${stfName}`,
              accent: isChairmanPerson ? '#facc15' : '#00f5ff',
              staffIndex: nearbyStaffIndex,
            };
          } else {
            let bestSpotDist = Infinity;
            for (const sp of FLOOR_SPOTS) {
              if (sp.floor !== -1 && sp.floor !== curView) continue;
              const d = Math.hypot(player.x - sp.x, player.z - sp.z);
              if (d <= sp.radius && d < bestSpotDist) {
                bestSpotDist = d;
                prompt = {
                  id: `spot:${sp.id}`,
                  kind: sp.exitToCity ? 'door' : 'spot',
                  zoneLabel: sp.label,
                  actionLabel: sp.actionLabel,
                  accent: sp.exitToCity ? '#00f5ff' : '#e9c78c',
                  exitToCity: sp.exitToCity,
                  bubbleText: sp.bubbleText,
                  narrationText: sp.narrationText,
                  triggerMeal: sp.triggerMeal,
                  triggerMeeting: sp.triggerMeeting,
                };
              }
            }
          }
        }
        const nextId = prompt?.id ?? '';
        if (nextId !== lastPromptId) {
          lastPromptId = nextId;
          onNearbyRef.current?.(prompt);
        }
      } else if (lastPromptId !== '') {
        lastPromptId = '';
        onNearbyRef.current?.(null);
      }

      // Render live everyday chatter speech bubble above the speaking city resident or office colleague!
      const ambBubble = ambientBubbleRef?.current;
      if (ambBubble && time < ambBubble.until) {
        const showInCity = ambBubble.scope === 'city' && curView === -1;
        const showInOffice =
          ambBubble.scope === 'office' &&
          curView >= 0 &&
          (ambBubble.floor === -1 || ambBubble.floor === curView);
        if (showInCity || showInOffice) {
          const yElev = showInCity ? 4.4 : 2.95;
          const [abx, aby] = projectPoint(ambBubble.x, yElev, ambBubble.z);
          const bob = motion.matches ? 0 : Math.sin(time * 0.008) * 3;
          const shortText =
            ambBubble.text.length > 52 ? `${ambBubble.text.slice(0, 50)}…` : ambBubble.text;
          const headText = `${ambBubble.speakerLabel}:`;
          ctx.save();
          ctx.font = '700 11px "Plus Jakarta Sans", system-ui';
          const tw1 = ctx.measureText(headText).width;
          ctx.font = '600 11px "Plus Jakarta Sans", system-ui';
          const tw2 = ctx.measureText(shortText).width;
          const bw = Math.min(width - 28, Math.max(tw1, tw2) + 22);
          const bh = 38;
          const bx = clamp(abx - bw / 2, 12, width - bw - 12);
          const by = clamp(aby - bh - 12 + bob, 50, height - bh - 62);
          ctx.fillStyle = '#091522ee';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = ambBubble.accent;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = ambBubble.accent;
          ctx.font = '700 11px "Plus Jakarta Sans", system-ui';
          ctx.textAlign = 'left';
          ctx.fillText(headText, bx + 10, by + 14);
          ctx.fillStyle = '#f8fafc';
          ctx.font = '600 11px "Plus Jakarta Sans", system-ui';
          ctx.fillText(shortText, bx + 10, by + 29);
          ctx.restore();
        }
      }

      const greetingWave = greetingWaveRef?.current;
      const isGreetingAll = Boolean(greetingWave && time < greetingWave.until);
      const greetLeader = greetingWave?.leader ?? 'Chủ tịch';

      if (isGreetingAll && curView === -1) {
        const bannerText =
          greetLeader === 'Giám đốc'
            ? 'TOÀN THỂ NHÂN VIÊN: KÍNH CHÀO GIÁM ĐỐC ĐÀO ANH TUẤN!'
            : 'TOÀN THỂ NHÂN VIÊN: KÍNH CHÀO CHỦ TỊCH PHẠM ĐỨC VIỆT!';
        const [bx, by] = projectPoint(0, 6.2, Math.cos(angle) > 0 ? D / 2 + 1.4 : -D / 2 - 1.4);
        ctx.font = '700 12px "Plus Jakarta Sans", system-ui';
        const bw = ctx.measureText(bannerText).width + 24;
        const bob = motion.matches ? 0 : Math.sin(time * 0.008) * 3;
        ctx.fillStyle = greetLeader === 'Giám đốc' ? '#0e2f26f0' : '#3a2b14f0';
        ctx.fillRect(bx - bw / 2, by - 22 + bob, bw, 28);
        ctx.strokeStyle = greetLeader === 'Giám đốc' ? '#6ee7b7' : '#f5cd82';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(bx - bw / 2, by - 22 + bob, bw, 28);
        ctx.fillStyle = greetLeader === 'Giám đốc' ? '#d1fae5' : '#fef3c7';
        ctx.textAlign = 'center';
        ctx.fillText(bannerText, bx, by - 4 + bob);
        ctx.textAlign = 'left';
      }

      if (curView !== -1) {
        const chairLines = [
          'Chào Chủ tịch!',
          'Kính chào Chủ tịch!',
          'Em chào Chủ tịch ạ!',
          'Chào sếp Việt!',
        ];
        const directorLines = [
          'Chào Giám đốc!',
          'Kính chào Giám đốc!',
          'Em chào sếp Tuấn!',
          'Chào anh Tuấn ạ!',
        ];

        for (const { px, py, index, color, working, chairman } of visiblePeople) {
          if (chairman && !isImmersed) continue;
          const isNearPlayer = isImmersed && nearbyStaffIndex === index;
          ctx.fillStyle = isGreetingAll || isNearPlayer ? '#fde047' : working ? '#8ff0b8' : '#dce6e8';
          ctx.beginPath();
          ctx.arc(px, py - 8, index === selectedRef.current || isNearPlayer ? 5 : 3, 0, Math.PI * 2);
          ctx.fill();

          if (curView >= 0 && !chairman) {
            ctx.font = '600 12px "Plus Jakarta Sans", system-ui';
            const name = STAFF[index].name;
            const w = ctx.measureText(name).width + 12;
            ctx.fillStyle = index === selectedRef.current ? color : isNearPlayer ? '#0d3b42ee' : '#112431e8';
            ctx.fillRect(px - w / 2, py - 27, w, 16);
            ctx.fillStyle = index === selectedRef.current ? '#10202a' : '#e9f7fc';
            ctx.textAlign = 'center';
            ctx.fillText(name, px, py - 15);
            ctx.textAlign = 'left';
          }

          if (isGreetingAll || isNearPlayer) {
            const isDirectorPerson = STAFF[index].name.includes('Giám đốc');
            const bubbleText = chairman
              ? 'Chào bạn đến NEXUS!'
              : isNearPlayer && !isGreetingAll
                ? isDirectorPerson
                  ? 'Chào bạn nhé!'
                  : personaRef.current === 'Giám đốc'
                    ? 'Em chào Giám đốc Tuấn!'
                    : personaRef.current === 'Chủ tịch'
                      ? 'Em chào Chủ tịch Việt!'
                      : 'Xin chào quý khách!'
                : isDirectorPerson && greetLeader === 'Giám đốc'
                  ? 'Chào cả nhà!'
                  : greetLeader === 'Giám đốc'
                    ? directorLines[index % directorLines.length]
                    : chairLines[index % chairLines.length];
            const bob = motion.matches ? 0 : Math.abs(Math.sin(time * 0.011 + index * 0.9)) * 4;
            const bubbleY = (curView >= 0 ? py - 49 : py - 25) - bob;
            ctx.font = curView >= 0 ? '700 11px "Plus Jakarta Sans", system-ui' : '700 10px "Plus Jakarta Sans", system-ui';
            const tw = ctx.measureText(bubbleText).width + 12;
            ctx.fillStyle = greetLeader === 'Giám đốc' ? '#ecfdf5f2' : '#fefce8f2';
            ctx.fillRect(px - tw / 2, bubbleY - 12, tw, 17);
            ctx.strokeStyle = isNearPlayer ? '#00f5ff' : greetLeader === 'Giám đốc' ? '#10b981' : '#eab308';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(px - tw / 2, bubbleY - 12, tw, 17);
            ctx.fillStyle = greetLeader === 'Giám đốc' ? '#064e3b' : '#422006';
            ctx.textAlign = 'center';
            ctx.fillText(bubbleText, px, bubbleY);
            ctx.textAlign = 'left';
          }
        }
      }

      // Foreground Seasonal Weather Particles (Cherry Blossoms, Maple Leaves, Snowflakes, Firework Sparks!)
      if (!motion.matches) {
        const showSnow = curSeason === 'winter' || evt.eventId === 'christmas';
        const showPetals = curSeason === 'spring' || curSeason === 'tet';
        const showLeaves = curSeason === 'fall';
        const showFireworks = curSeason === 'tet' || (evt.enableFireworks && isNight);

        if (showFireworks && curView < 0) {
          const fwCenters: Array<[number, number, string]> = [
            [width * 0.22, height * 0.22, '#fde047'],
            [width * 0.52, height * 0.16, '#fb7185'],
            [width * 0.76, height * 0.25, '#38bdf8'],
          ];
          fwCenters.forEach(([fx, fy, fcol], fIdx) => {
            const cycle = ((time * 0.001 + fIdx * 1.1) % 2.6) / 2.6;
            const r = cycle * 62;
            const alpha = Math.max(0, 1 - cycle);
            ctx.fillStyle = fcol;
            ctx.globalAlpha = alpha * 0.85;
            for (let k = 0; k < 14; k++) {
              const a = (k / 14) * Math.PI * 2;
              const px = fx + Math.cos(a) * r;
              const py = fy + Math.sin(a) * r + cycle * cycle * 22;
              ctx.beginPath();
              ctx.arc(px, py, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
          });
          ctx.globalAlpha = 1;
        }

        if (showSnow || showPetals || showLeaves) {
          const pCount = showSnow ? 48 : 30;
          for (let i = 0; i < pCount; i++) {
            const seed = i * 73.13;
            const fallSpeed = showSnow ? 0.042 : showLeaves ? 0.055 : 0.036;
            const px =
              ((seed * 11 + time * (showSnow ? 0.015 : 0.028) + Math.sin(time * 0.002 + i) * 26) %
                (width + 40) +
                (width + 40)) %
                (width + 40) -
              20;
            const py = ((seed * 7 + time * fallSpeed) % (height + 20)) - 10;
            if (showSnow) {
              ctx.fillStyle = 'rgba(240, 249, 255, 0.86)';
              ctx.beginPath();
              ctx.arc(px, py, i % 3 === 0 ? 2.8 : 1.9, 0, Math.PI * 2);
              ctx.fill();
            } else if (showLeaves) {
              ctx.fillStyle = ['#f59e0b', '#ea580c', '#dc2626', '#fde047'][i % 4];
              ctx.fillRect(px, py, 5.5, 3.2);
            } else {
              ctx.fillStyle =
                curSeason === 'tet'
                  ? i % 2 === 0
                    ? '#fde047'
                    : '#f472b6'
                  : i % 3 === 0
                    ? '#ffe4f1'
                    : '#f9a8d4';
              ctx.beginPath();
              ctx.ellipse(px, py, 3.5, 2.0, Math.sin(time * 0.003 + i), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      frameId = requestAnimationFrame(draw);
    };

    let pointer: { id: number; x: number; y: number; moved: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (pointer?.id !== e.pointerId) return;
      const dx = e.clientX - pointer.x;
      const dy = e.clientY - pointer.y;
      cameraRef.current.angle += dx * 0.009;
      cameraRef.current.tilt = clamp(cameraRef.current.tilt + dy * 0.004, 0.2, 1.12);
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.moved += Math.abs(dx) + Math.abs(dy);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pointer?.id !== e.pointerId) return;
      if (pointer.moved < 6) {
        const b = canvas.getBoundingClientRect();
        const x = e.clientX - b.left;
        const y = e.clientY - b.top;

        let hitStaff = false;
        if (viewRef.current !== -1) {
          let best = 21;
          let hit: number | null = null;
          for (const p of visiblePeople) {
            if (p.chairman) continue;
            const d = Math.hypot(p.px - x, p.py - 8 - y);
            if (d < best) {
              best = d;
              hit = p.index;
            }
          }
          if (hit !== null) {
            onSelectRef.current(hit);
            hitStaff = true;
          }
        }

        // Click-to-walk on the ground when in Immersion Mode
        if (immersionRef.current && playerStateRef?.current && viewRef.current !== -2) {
          const { angle, tilt } = cameraRef.current;
          const s = Math.sin(angle);
          const c = Math.cos(angle);
          const st = Math.sin(tilt);
          const ct = Math.cos(tilt);
          const yGround = viewRef.current === -1 ? -0.34 : 0.02;
          const rx = (x - width * 0.5) / lastScale;
          const rz = ((y - height * lastCenterY) / lastScale + (yGround - lastFocus) * ct) / Math.max(0.1, st);
          const wx = lastCamX + rx * c + rz * s;
          const wz = lastCamZ - rx * s + rz * c;
          const [clampedX, clampedZ] = clampPlayerPosition(wx, wz, viewRef.current);
          if (!hitStaff) {
            playerStateRef.current.targetX = clampedX;
            playerStateRef.current.targetZ = clampedZ;
          }
        }
      }
      pointer = null;
    };
    const onPointerCancel = () => {
      pointer = null;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraRef.current.zoom = clamp(
        cameraRef.current.zoom * (e.deltaY < 0 ? 1.09 : 0.92),
        0.38,
        2.8
      );
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (immersionRef.current && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysDown.add(e.code);
      if (immersionRef.current && (e.code === 'KeyE' || e.code === 'Enter')) {
        onInteractRef.current?.();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.code);
    };
    const onBlur = () => {
      keysDown.clear();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    frameId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [ambientBubbleRef, awayMapRef, cameraRef, dpadVecRef, greetingWaveRef, mealStartRef, meetingUntilRef, playerStateRef, simRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Mô hình 3D trụ sở Nexus 7 tầng 28 nhân sự"
      className="block h-[420px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[540px] lg:h-[620px]"
    />
  );
};
