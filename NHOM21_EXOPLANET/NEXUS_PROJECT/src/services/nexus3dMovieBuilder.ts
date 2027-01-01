import * as THREE from 'three';
import { Movie3DAudioMood } from './film3dAudio';
import { VOICE_PROFILES, VoiceCharacterKey } from './film3dVoiceActing';
import {
  HoodieBellyCharm,
  HoodieCitizenRig,
  HoodieFigureRig,
  HoodieHeadDetail,
  UNIQUE_HOODIE_PALETTE,
  createDiverseHoodieCitizen,
  createHoodieFigureRig,
} from './nexus3dHoodieFigures';
import { buildMegaMetropolis } from './nexus3dMetropolis';
import { buildCapitalCityLandmarks } from './nexus3dCapital';
import { createTetDecorations } from './nexus3dTetDecor';

export interface Movie3DChapter {
  index: number;
  title: string;
  subtitleLabel: string;
  startSec: number;
  endSec: number;
  mood: Movie3DAudioMood;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface Movie3DDialogueCue {
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
}

export type ActiveSeason = 'spring' | 'summer' | 'fall' | 'winter' | 'tet';
export type SeasonMode = 'auto' | ActiveSeason;

export const SEASON_METADATA: Record<
  ActiveSeason,
  { name: string; weatherLabel: string; accentHex: string }
> = {
  spring: {
    name: 'Mùa Xuân',
    weatherLabel: 'Hoa anh đào bay',
    accentHex: '#FF9ECF',
  },
  summer: {
    name: 'Mùa Hạ',
    weatherLabel: 'Nắng vàng rực rỡ',
    accentHex: '#FACC15',
  },
  fall: {
    name: 'Mùa Thu',
    weatherLabel: 'Lá phong rơi',
    accentHex: '#FB923C',
  },
  winter: {
    name: 'Mùa Đông',
    weatherLabel: 'Tuyết rơi phủ trắng',
    accentHex: '#BAE6FD',
  },
  tet: {
    name: 'Mùa Tết',
    weatherLabel: 'Hoa mai, hoa đào & pháo hoa',
    accentHex: '#FF4D4F',
  },
};

export function resolveActiveSeason(
  movieTimeSec: number,
  mode: SeasonMode
): ActiveSeason {
  if (mode !== 'auto') return mode;
  const t = Math.max(0, Math.min(MOVIE_3D_TOTAL_DURATION, movieTimeSec));
  if (t < 36) return 'spring';
  if (t < 72) return 'summer';
  if (t < 108) return 'fall';
  if (t < 144) return 'winter';
  return 'tet';
}

export const MOVIE_3D_TOTAL_DURATION = 180; // 3:00 continuous 3D animated short film

export const MOVIE_3D_CHAPTERS: Movie3DChapter[] = [
  {
    index: 0,
    title: 'Bình minh Thành phố 2050',
    subtitleLabel: 'Chương 01 · Toàn cảnh đô thị tương lai',
    startSec: 0,
    endSec: 22,
    mood: 'dawn',
    cameraPos: [76, 42, 98],
    cameraTarget: [0, 8, -10],
  },
  {
    index: 1,
    title: 'Bước vào Trụ sở Nexus 7 tầng',
    subtitleLabel: 'Chương 02 · Sảnh kính & đội ngũ sẵn sàng',
    startSec: 22,
    endSec: 44,
    mood: 'lobby',
    cameraPos: [0, 5.2, 23],
    cameraTarget: [0, 3.6, 5],
  },
  {
    index: 2,
    title: 'Hội nghị Chiến lược & Quả cầu số',
    subtitleLabel: 'Chương 03 · Chủ tịch & Giám đốc điều hành',
    startSec: 44,
    endSec: 68,
    mood: 'boardroom',
    cameraPos: [14, 15.5, 19],
    cameraTarget: [0, 12.6, 0],
  },
  {
    index: 3,
    title: 'Khởi động PROJECT FUTURE',
    subtitleLabel: 'Chương 04 · Kích hoạt lõi trí tuệ NEXUS AI',
    startSec: 68,
    endSec: 92,
    mood: 'activation',
    cameraPos: [-12, 16, 17],
    cameraTarget: [0, 14, 0],
  },
  {
    index: 4,
    title: 'Tín hiệu Bất thường',
    subtitleLabel: 'Chương 05 · Cảnh báo mất đồng bộ hổ phách',
    startSec: 92,
    endSec: 114,
    mood: 'alert',
    cameraPos: [10, 14.5, -16],
    cameraTarget: [0, 13.5, 0],
  },
  {
    index: 5,
    title: 'Quyết định & Sức mạnh Hợp tác',
    subtitleLabel: 'Chương 06 · 28 nhân sự đồng lòng khôi phục',
    startSec: 114,
    endSec: 136,
    mood: 'teamwork',
    cameraPos: [-15, 13.8, -14],
    cameraTarget: [0, 12.2, 0],
  },
  {
    index: 6,
    title: 'Thế giới được Tái sinh',
    subtitleLabel: 'Chương 07 · Đảo sinh thái bay trên bầu trời',
    startSec: 136,
    endSec: 158,
    mood: 'reborn',
    cameraPos: [-32, 22, 34],
    cameraTarget: [-8, 17, -6],
  },
  {
    index: 7,
    title: 'Lễ hội Vũ đạo 3D & Kỷ nguyên mới',
    subtitleLabel: 'Chương 08 · Sân khấu Cyber Stage & Toàn cảnh đêm',
    startSec: 158,
    endSec: 180,
    mood: 'dance',
    cameraPos: [25, 8.2, 30],
    cameraTarget: [24, 3.2, 12],
  },
];

export const MOVIE_3D_DIALOGUES: Movie3DDialogueCue[] = [
  {
    startSec: 2,
    endSec: 12,
    speaker: 'LỜI DẪN',
    text: 'Năm 2050. Giữa đường chân trời ánh sáng và những làn bay tự hành, Nexus Game Studio kiến tạo một kỷ nguyên mới.',
  },
  {
    startSec: 13,
    endSec: 21,
    speaker: 'NEXUS AI',
    text: 'Chào buổi sáng. Trụ sở 7 tầng Nexus chính thức bước vào chu kỳ vận hành PROJECT FUTURE.',
  },
  {
    startSec: 24,
    endSec: 34,
    speaker: 'TRẦN HOÀNG NAM · GIÁM ĐỐC',
    text: 'Toàn bộ kỹ sư và nghệ sĩ 3D đã có mặt tại vị trí. Cửa sảnh trung tâm đang mở đón đội ngũ.',
  },
  {
    startSec: 35,
    endSec: 43,
    speaker: 'LÊ GIA LINH · TRƯỞNG CÔNG NGHỆ',
    text: 'Bệ lõi mô phỏng đang đồng bộ. Sẵn sàng kết nối tầng chỉ huy.',
  },
  {
    startSec: 46,
    endSec: 56,
    speaker: 'NGUYỄN MINH KHANG · CHỦ TỊCH',
    text: 'Hôm nay chúng ta không chỉ ra mắt một sản phẩm công nghệ, mà mở ra một thế giới sống động cho trí tưởng tượng.',
  },
  {
    startSec: 57,
    endSec: 67,
    speaker: 'TRẦN HOÀNG NAM · GIÁM ĐỐC',
    text: 'Quả cầu PROJECT FUTURE đã đạt 100% độ ổn định. Xin phép kích hoạt tầng mô phỏng trung tâm.',
  },
  {
    startSec: 70,
    endSec: 81,
    speaker: 'LÊ GIA LINH',
    text: 'NEXUS AI, khởi động ma trận ánh sáng và giải phóng dữ liệu thế giới số!',
  },
  {
    startSec: 82,
    endSec: 91,
    speaker: 'NEXUS AI',
    text: 'Đã xác nhận. Các vòng quỹ đạo đang mở rộng... Tỷ lệ đồng bộ đạt ngưỡng tối đa.',
  },
  {
    startSec: 94,
    endSec: 103,
    speaker: 'NEXUS AI',
    text: 'Cảnh báo! Phát hiện dao động bất thường tại phân vùng số 4. Tín hiệu chuyển sang mức hổ phách.',
  },
  {
    startSec: 104,
    endSec: 113,
    speaker: 'TRẦN HOÀNG NAM · GIÁM ĐỐC',
    text: 'Tạm dừng lễ công bố! Ưu tiên bảo vệ dữ liệu cốt lõi và ổn định các nút mô phỏng.',
  },
  {
    startSec: 116,
    endSec: 126,
    speaker: 'NGUYỄN MINH KHANG · CHỦ TỊCH',
    text: 'Hãy tin tưởng vào con người. Tương lai được xây dựng bởi tinh thần đồng đội, không chỉ bằng máy móc.',
  },
  {
    startSec: 127,
    endSec: 135,
    speaker: 'LÊ GIA LINH',
    text: 'Tất cả phòng ban đã kết nối lại! Độ trễ đang giảm về 0... Hệ thống phục hồi hoàn toàn!',
  },
  {
    startSec: 138,
    endSec: 148,
    speaker: 'NEXUS AI',
    text: 'Đồng bộ hoàn tất. Các quần đảo sinh thái PROJECT FUTURE đang hình thành giữa không trung.',
  },
  {
    startSec: 149,
    endSec: 157,
    speaker: 'LỜI DẪN',
    text: 'Ánh sáng chiến thắng bừng lên trên những dòng thác và tháp xanh của thế giới tái sinh.',
  },
  {
    startSec: 160,
    endSec: 169,
    speaker: 'NEXUS AI',
    text: 'Chào mừng đến với Nexus Dance Studio! Đội vũ công 3D khai màn đại tiệc kỷ nguyên mới.',
  },
  {
    startSec: 170,
    endSec: 179,
    speaker: 'LỜI DẪN',
    text: 'Tương lai thuộc về những người dám mơ ước, sáng tạo và cùng nhau kiến tạo hiện thực.',
  },
];

interface HoverVehicleRig {
  group: THREE.Group;
  orbitRadius: number;
  baseHeight: number;
  speed: number;
  phase: number;
  bobAmp: number;
}

interface GroundShuttleRig {
  group: THREE.Group;
  speed: number;
  phase: number;
}

interface FloatingIslandRig {
  group: THREE.Group;
  targetY: number;
  baseX: number;
  baseZ: number;
  ring: THREE.Mesh;
  waterfall: THREE.Mesh;
}

export interface Movie3DController {
  update: (
    movieTimeSec: number,
    dt: number,
    wallElapsedSec: number,
    seasonMode?: SeasonMode,
    activeSpeakerKey?: VoiceCharacterKey | null
  ) => void;
  getDirectorCameraPose: (
    movieTimeSec: number,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3
  ) => void;
  dispose: () => void;
}

function createResidentialCityGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Urban dark slate sidewalk base
  ctx.fillStyle = '#0d1b31';
  ctx.fillRect(0, 0, 512, 512);

  // Cozy residential block interior lawns / garden squares
  const blocks = [
    [68, 68, 168, 168],
    [276, 68, 168, 168],
    [68, 276, 168, 168],
    [276, 276, 168, 168],
  ];
  blocks.forEach(([bx, by, bw, bh]) => {
    ctx.fillStyle = '#142a44';
    ctx.fillRect(bx - 12, by - 12, bw + 24, bh + 24);
    ctx.fillStyle = '#12383d';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#1f5361';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
  });

  // Main Asphalt Streets (Cross avenues along edges & middle)
  ctx.fillStyle = '#08101f';
  ctx.fillRect(0, 0, 512, 48);
  ctx.fillRect(0, 232, 512, 48);
  ctx.fillRect(0, 0, 48, 512);
  ctx.fillRect(232, 0, 48, 512);

  // Dashed lane lines (warm cyan-gold road markings)
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 14]);
  [24, 256].forEach((pos) => {
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Pedestrian Zebra Crosswalks at intersections
  ctx.fillStyle = '#cbe8ff';
  for (let s = 8; s < 42; s += 8) {
    ctx.fillRect(52, s, 12, 4);
    ctx.fillRect(284, s, 12, 4);
    ctx.fillRect(52, 232 + s, 12, 4);
    ctx.fillRect(s, 52, 4, 12);
    ctx.fillRect(232 + s, 52, 4, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createFacadeTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#091528';
  ctx.fillRect(0, 0, 256, 512);

  for (let row = 0; row < 16; row++) {
    const y = row * 32 + 6;
    for (let col = 0; col < 8; col++) {
      const x = col * 32 + 4;
      const lit = (row * 5 + col * 3) % 7 !== 0;
      ctx.fillStyle = lit
        ? row % 4 === 0
          ? '#4be9ff'
          : (row + col) % 5 === 0
            ? '#f5c774'
            : '#1d4f7a'
        : '#0c2038';
      ctx.fillRect(x, y, 22, 18);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createResidentialFacadeTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2b45';
  ctx.fillRect(0, 0, 256, 512);

  for (let row = 0; row < 12; row++) {
    const y = row * 42 + 8;
    // Subtle concrete horizontal floor band
    ctx.fillStyle = '#283d5e';
    ctx.fillRect(0, row * 42, 256, 5);

    for (let col = 0; col < 6; col++) {
      const x = col * 42 + 7;
      const seed = (row * 7 + col * 5) % 9;
      ctx.fillStyle =
        seed === 0 || seed === 3
          ? '#ffd584' // Cozy warm living room light
          : seed === 1 || seed === 5
            ? '#ffba7a' // Warm peach apartment window
            : seed === 2
              ? '#6ee7ff' // Smart home cyan window
              : '#101d33'; // Sleeping dark window
      ctx.fillRect(x, y + 4, 28, 26);

      // Window frame crossbar
      ctx.fillStyle = '#1b2b45';
      ctx.fillRect(x + 13, y + 4, 2, 26);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createSoftCircleParticleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(2, maxAniso);
  return tex;
}

function createPetalLeafParticleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);
  ctx.save();
  ctx.translate(32, 32);
  ctx.rotate(-0.35);
  const grad = ctx.createLinearGradient(-16, -22, 16, 22);
  grad.addColorStop(0, 'rgba(255,255,255,0.98)');
  grad.addColorStop(1, 'rgba(255,235,245,0.75)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.bezierCurveTo(22, -12, 20, 14, 0, 24);
  ctx.bezierCurveTo(-20, 14, -22, -12, 0, -24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(2, maxAniso);
  return tex;
}

function createHoverVehicle(accentColor: number): THREE.Group {
  const g = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x16243d,
    roughness: 0.25,
    metalness: 0.85,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x071324,
    roughness: 0.08,
    metalness: 0.95,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.44, 3.3), bodyMat);
  g.add(hull);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.36, 1.6), canopyMat);
  canopy.position.set(0, 0.32, 0.15);
  g.add(canopy);

  const leftPod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.9, 10), bodyMat);
  leftPod.rotation.x = Math.PI / 2;
  leftPod.position.set(-0.92, -0.05, -0.2);
  g.add(leftPod);

  const rightPod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.9, 10), bodyMat);
  rightPod.rotation.x = Math.PI / 2;
  rightPod.position.set(0.92, -0.05, -0.2);
  g.add(rightPod);

  const thrusterL = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16), glowMat);
  thrusterL.position.set(-0.92, -0.05, -1.16);
  g.add(thrusterL);

  const thrusterR = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16), glowMat);
  thrusterR.position.set(0.92, -0.05, -1.16);
  g.add(thrusterR);

  const noseStrip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.12), glowMat);
  noseStrip.position.set(0, 0.04, 1.68);
  g.add(noseStrip);

  return g;
}

function createEcoFloatingIsland(
  scale: number,
  sharedFoliageMat: THREE.MeshStandardMaterial
): FloatingIslandRig {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x263248,
    roughness: 0.88,
    metalness: 0.12,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x168068,
    roughness: 0.75,
    metalness: 0.05,
  });
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4b3b30,
    roughness: 0.85,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38f2ff,
    emissive: 0x00d9ff,
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.85,
    roughness: 0.15,
  });

  const lowerCone = new THREE.Mesh(new THREE.ConeGeometry(4.4, 5.8, 7), rockMat);
  lowerCone.rotation.x = Math.PI;
  lowerCone.position.y = -2.9;
  group.add(lowerCone);

  const topPlateau = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.3, 0.85, 8), grassMat);
  topPlateau.position.y = 0.2;
  group.add(topPlateau);

  const spire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.85, 0),
    new THREE.MeshStandardMaterial({
      color: 0xe9c78c,
      emissive: 0xd9a84e,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.8,
    })
  );
  spire.position.set(0, 2.3, 0);
  group.add(spire);

  // Stylized cyber trees
  const treeOffsets: Array<[number, number, number]> = [
    [-2.1, 0.65, -1.2],
    [2.0, 0.65, -1.5],
    [-1.4, 0.65, 1.9],
    [1.6, 0.65, 1.6],
  ];
  treeOffsets.forEach(([x, y, z], idx) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.1, 6), trunkMat);
    trunk.position.set(x, y + 0.5, z);
    group.add(trunk);

    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(0.75 + (idx % 2) * 0.2, 1.8, 7),
      sharedFoliageMat
    );
    crown.position.set(x, y + 1.5, z);
    group.add(crown);
  });

  // Glowing waterfall cascade
  const waterfall = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.2, 0.25), waterMat);
  waterfall.position.set(0, -2.5, 4.15);
  group.add(waterfall);

  // Orbital energy ring under island
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(5.2, 0.09, 8, 40),
    new THREE.MeshStandardMaterial({
      color: 0x00f5ff,
      emissive: 0x00f5ff,
      emissiveIntensity: 1.5,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.7;
  group.add(ring);

  return {
    group,
    targetY: 16,
    baseX: 0,
    baseZ: 0,
    ring,
    waterfall,
  };
}

function createPlazaSeasonalTree(opts: {
  x: number;
  z: number;
  scale: number;
  isSoftwareGl: boolean;
  planterMat: THREE.Material;
  planterGlowMat: THREE.Material;
  trunkMat: THREE.Material;
  foliageMat: THREE.Material;
  foliageAccentMat: THREE.Material;
  snowCapMat: THREE.Material;
}): { group: THREE.Group; snowCaps: THREE.Mesh[]; geometries: THREE.BufferGeometry[] } {
  const {
    x,
    z,
    scale,
    isSoftwareGl,
    planterMat,
    planterGlowMat,
    trunkMat,
    foliageMat,
    foliageAccentMat,
    snowCapMat,
  } = opts;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);

  const planterGeo = new THREE.CylinderGeometry(1.15, 1.3, 0.45, 10);
  const planter = new THREE.Mesh(planterGeo, planterMat);
  planter.position.y = 0.225;
  planter.receiveShadow = !isSoftwareGl;
  group.add(planter);

  const glowRingGeo = new THREE.TorusGeometry(1.18, 0.045, 6, 20);
  const glowRing = new THREE.Mesh(glowRingGeo, planterGlowMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.46;
  group.add(glowRing);

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 2.5, 8);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 1.65;
  trunk.castShadow = !isSoftwareGl;
  group.add(trunk);

  const mainCrownGeo = new THREE.IcosahedronGeometry(1.45, 1);
  const mainCrown = new THREE.Mesh(mainCrownGeo, foliageMat);
  mainCrown.scale.set(1.15, 0.92, 1.15);
  mainCrown.position.set(0, 3.25, 0);
  mainCrown.castShadow = !isSoftwareGl;
  group.add(mainCrown);

  const upperCrownGeo = new THREE.IcosahedronGeometry(1.0, 1);
  const upperCrown = new THREE.Mesh(upperCrownGeo, foliageAccentMat);
  upperCrown.position.set(0.32, 4.25, -0.18);
  upperCrown.castShadow = !isSoftwareGl;
  group.add(upperCrown);

  const sideCrownGeo = new THREE.DodecahedronGeometry(0.85, 0);
  const sideCrown = new THREE.Mesh(sideCrownGeo, foliageAccentMat);
  sideCrown.position.set(-0.78, 2.95, 0.42);
  group.add(sideCrown);

  const snowCapGeo = new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const snowCapTop = new THREE.Mesh(snowCapGeo, snowCapMat);
  snowCapTop.position.set(0.32, 4.42, -0.18);
  group.add(snowCapTop);

  const snowCapMain = new THREE.Mesh(snowCapGeo, snowCapMat);
  snowCapMain.scale.set(1.38, 0.72, 1.38);
  snowCapMain.position.set(0, 3.55, 0);
  group.add(snowCapMain);

  return {
    group,
    snowCaps: [snowCapTop, snowCapMain],
    geometries: [
      planterGeo,
      glowRingGeo,
      trunkGeo,
      mainCrownGeo,
      upperCrownGeo,
      sideCrownGeo,
      snowCapGeo,
    ],
  };
}

export function buildNexus3DMovieScene(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): Movie3DController {
  const disposables: Array<{ dispose: () => void }> = [];
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Textures
  const floorTex = createResidentialCityGroundTexture(maxAniso);
  floorTex.repeat.set(16, 16);
  const facadeTex = createFacadeTexture(maxAniso);
  facadeTex.repeat.set(2, 4);
  const residentialTex = createResidentialFacadeTexture(maxAniso);
  residentialTex.repeat.set(1.5, 2);
  disposables.push(floorTex, facadeTex, residentialTex);

  // Atmosphere & Fog (crystal-clear wide draw distance for full Capital City skyline!)
  const fogColor = new THREE.Color(0x162d4d);
  scene.background = fogColor.clone();
  scene.fog = new THREE.FogExp2(fogColor.getHex(), 0.0028);

  // Lighting (balanced warm-daylight realism across city blocks & miniature figurines)
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1f2937, 1.55);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.3);
  keyLight.position.set(36, 48, 28);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 140;
    keyLight.shadow.camera.left = -52;
    keyLight.shadow.camera.right = 52;
    keyLight.shadow.camera.top = 52;
    keyLight.shadow.camera.bottom = -52;
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x28e5ff, 1.35);
  rimLight.position.set(-34, 24, -30);
  scene.add(rimLight);

  const corePointLight = new THREE.PointLight(0x00f5ff, 18, 45, 1.5);
  corePointLight.position.set(0, 14, 0);
  scene.add(corePointLight);

  const stagePointLight = new THREE.PointLight(0xa855f7, 20, 42, 1.4);
  stagePointLight.position.set(24, 9, 12);
  scene.add(stagePointLight);

  // City Ground Deck & Central Civic Plaza Pad
  const groundMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.52,
    metalness: 0.38,
  });
  const groundMesh = new THREE.Mesh(new THREE.CircleGeometry(245, 72), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = !isSoftwareGl;
  scene.add(groundMesh);

  const civicPlazaMat = new THREE.MeshStandardMaterial({
    color: 0x0c1a30,
    roughness: 0.44,
    metalness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const civicPlazaPad = new THREE.Mesh(new THREE.CircleGeometry(21.5, 48), civicPlazaMat);
  civicPlazaPad.rotation.x = -Math.PI / 2;
  civicPlazaPad.position.y = 0.025;
  civicPlazaPad.receiveShadow = !isSoftwareGl;
  scene.add(civicPlazaPad);

  const stagePlazaPad = new THREE.Mesh(new THREE.CircleGeometry(12.2, 36), civicPlazaMat);
  stagePlazaPad.rotation.x = -Math.PI / 2;
  stagePlazaPad.position.set(24, 0.028, 12);
  stagePlazaPad.receiveShadow = !isSoftwareGl;
  scene.add(stagePlazaPad);
  disposables.push(
    groundMesh.geometry,
    groundMat,
    civicPlazaPad.geometry,
    stagePlazaPad.geometry,
    civicPlazaMat
  );

  // Rising sunrise / moon orb in sky
  const sunOrbMat = new THREE.MeshBasicMaterial({ color: 0xf6c57a });
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 20), sunOrbMat);
  sunOrb.position.set(-55, 34, -85);
  scene.add(sunOrb);
  disposables.push(sunOrb.geometry, sunOrbMat);

  // Outer Futuristic City Skyline Towers (Framing the residential neighborhoods)
  const cityGroup = new THREE.Group();
  scene.add(cityGroup);

  const towerBaseMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.35,
    metalness: 0.65,
  });
  const towerTrimMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 0.9,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe9c78c,
    emissive: 0xe9c78c,
    emissiveIntensity: 0.75,
  });
  disposables.push(towerBaseMat, towerTrimMat, goldTrimMat);

  const towerSpecs: Array<[number, number, number, number, boolean]> = [
    [-64, -52, 9, 36, false],
    [-20, -68, 10, 42, true],
    [24, -68, 9, 38, false],
    [66, -48, 10, 34, true],
    [72, 2, 9, 30, false],
    [66, 46, 8, 28, true],
    [20, 72, 9, 26, false],
    [-28, 70, 10, 32, true],
    [-68, 42, 9, 30, false],
    [-72, -10, 10, 34, true],
  ];

  towerSpecs.forEach(([x, z, w, h, gold]) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(x, 0, z);

    const bodyGeo = new THREE.BoxGeometry(w, h, w);
    const body = new THREE.Mesh(bodyGeo, towerBaseMat);
    body.position.y = h / 2;
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = !isSoftwareGl;
    tGroup.add(body);

    const crownGeo = new THREE.BoxGeometry(w + 0.5, 0.65, w + 0.5);
    const crown = new THREE.Mesh(crownGeo, gold ? goldTrimMat : towerTrimMat);
    crown.position.y = h + 0.3;
    tGroup.add(crown);

    const antennaGeo = new THREE.CylinderGeometry(0.08, 0.16, 4.2, 6);
    const antenna = new THREE.Mesh(antennaGeo, gold ? goldTrimMat : towerTrimMat);
    antenna.position.y = h + 2.4;
    tGroup.add(antenna);

    disposables.push(bodyGeo, crownGeo, antennaGeo);
    cityGroup.add(tGroup);
  });

  // 7-Story Nexus Headquarters (Composite architectural centerpiece at origin)
  const hqGroup = new THREE.Group();
  scene.add(hqGroup);

  const hqGlassMat = new THREE.MeshStandardMaterial({
    color: 0x102847,
    roughness: 0.16,
    metalness: 0.78,
    transparent: true,
    opacity: 0.78,
  });
  const hqTitaniumMat = new THREE.MeshStandardMaterial({
    color: 0x18263d,
    roughness: 0.32,
    metalness: 0.82,
  });
  const hqBandCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 1.2,
  });
  const hqBandGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe9c78c,
    emissive: 0xe9c78c,
    emissiveIntensity: 1.0,
  });
  disposables.push(hqGlassMat, hqTitaniumMat, hqBandCyanMat, hqBandGoldMat);

  // Stepped podium
  const podiumGeo = new THREE.CylinderGeometry(11.5, 12.6, 0.7, 8);
  const podium = new THREE.Mesh(podiumGeo, hqTitaniumMat);
  podium.position.y = 0.35;
  podium.receiveShadow = !isSoftwareGl;
  hqGroup.add(podium);
  disposables.push(podiumGeo);

  // 7 architectural tiers (transparent atrium lower + executive glass upper)
  const floorHeight = 2.4;
  for (let f = 0; f < 7; f++) {
    const y = 0.7 + f * floorHeight;
    const isTop = f >= 5;
    const radius = 8.4 - f * 0.25;

    const slabGeo = new THREE.CylinderGeometry(radius + 0.35, radius + 0.35, 0.24, 8);
    const slab = new THREE.Mesh(slabGeo, f === 6 ? hqBandGoldMat : hqTitaniumMat);
    slab.position.y = y + floorHeight;
    hqGroup.add(slab);

    const glowRingGeo = new THREE.TorusGeometry(radius + 0.4, 0.08, 8, 32);
    const glowRing = new THREE.Mesh(glowRingGeo, isTop ? hqBandGoldMat : hqBandCyanMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = y + floorHeight;
    hqGroup.add(glowRing);

    // Corner exoskeleton structural columns
    for (let c = 0; c < 4; c++) {
      const ang = (c * Math.PI) / 2 + Math.PI / 4;
      const pillarGeo = new THREE.BoxGeometry(0.45, floorHeight, 0.45);
      const pillar = new THREE.Mesh(pillarGeo, hqTitaniumMat);
      pillar.position.set(
        Math.cos(ang) * (radius + 0.1),
        y + floorHeight / 2,
        Math.sin(ang) * (radius + 0.1)
      );
      hqGroup.add(pillar);
      disposables.push(pillarGeo);
    }

    if (f > 0) {
      const glassGeo = new THREE.CylinderGeometry(radius, radius, floorHeight - 0.24, 8, 1, true);
      const glassWall = new THREE.Mesh(glassGeo, hqGlassMat);
      glassWall.position.y = y + floorHeight / 2;
      hqGroup.add(glassWall);
      disposables.push(glassGeo);
    }
    disposables.push(slabGeo, glowRingGeo);
  }

  // Sliding Glass Entrance Doors (Front z = +8.2)
  const doorLeftMat = new THREE.MeshStandardMaterial({
    color: 0x35c9ff,
    emissive: 0x006b94,
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.65,
    roughness: 0.1,
  });
  const doorGeo = new THREE.BoxGeometry(2.4, 2.35, 0.14);
  const doorLeft = new THREE.Mesh(doorGeo, doorLeftMat);
  doorLeft.position.set(-1.22, 1.9, 8.2);
  const doorRight = new THREE.Mesh(doorGeo, doorLeftMat);
  doorRight.position.set(1.22, 1.9, 8.2);
  hqGroup.add(doorLeft, doorRight);
  disposables.push(doorGeo, doorLeftMat);

  // Rooftop Helipad & Rotating NEXUS Beacon Spire
  const roofY = 0.7 + 7 * floorHeight + 0.2;
  const spireGroup = new THREE.Group();
  spireGroup.position.set(0, roofY, 0);
  hqGroup.add(spireGroup);

  const mastGeo = new THREE.CylinderGeometry(0.18, 0.45, 5.2, 8);
  const mast = new THREE.Mesh(mastGeo, hqTitaniumMat);
  mast.position.y = 2.6;
  spireGroup.add(mast);

  const beaconCrystalGeo = new THREE.OctahedronGeometry(0.95, 0);
  const beaconCrystal = new THREE.Mesh(beaconCrystalGeo, hqBandGoldMat);
  beaconCrystal.position.y = 5.6;
  spireGroup.add(beaconCrystal);
  disposables.push(mastGeo, beaconCrystalGeo);

  // Interior Boardroom Table & PROJECT FUTURE Holographic Planet (Centered at y = 12.6)
  const holoTableGeo = new THREE.CylinderGeometry(3.1, 2.4, 0.9, 16);
  const holoTable = new THREE.Mesh(holoTableGeo, hqTitaniumMat);
  holoTable.position.set(0, 10.75, 0);
  hqGroup.add(holoTable);
  disposables.push(holoTableGeo);

  const holoPlanetGroup = new THREE.Group();
  holoPlanetGroup.position.set(0, 13.6, 0);
  scene.add(holoPlanetGroup);

  const planetMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00c8ff,
    emissiveIntensity: 1.35,
    wireframe: true,
    transparent: true,
    opacity: 0.9,
  });
  const innerCoreMat = new THREE.MeshStandardMaterial({
    color: 0x62f8ff,
    emissive: 0x00e5ff,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.6,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 1.4,
  });

  const planetSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 2), planetMat);
  const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 1), innerCoreMat);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.055, 8, 48), ringMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.045, 8, 48), ringMat);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(3.75, 0.035, 8, 48), ringMat);
  ring1.rotation.x = Math.PI / 3;
  ring2.rotation.y = Math.PI / 2.6;
  ring3.rotation.x = -Math.PI / 4;
  holoPlanetGroup.add(planetSphere, innerCore, ring1, ring2, ring3);

  // Skyward energy beam during activation / rebirth
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const beamCone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.2, 24, 16, 1, true), beamMat);
  beamCone.position.y = 12;
  holoPlanetGroup.add(beamCone);

  disposables.push(
    planetSphere.geometry,
    innerCore.geometry,
    ring1.geometry,
    ring2.geometry,
    ring3.geometry,
    beamCone.geometry,
    planetMat,
    innerCoreMat,
    ringMat,
    beamMat
  );

  // 5 Unique-Color Glossy Pastel Blind-Box Hooded Figurines (Main Cast — exact image_5cfa8b85.png style!)
  const chairman = createHoodieFigureRig({
    hoodieColor: UNIQUE_HOODIE_PALETTE[0], // Tangerine Orange (Red bow tie + green buttons!)
    accentColor: 0x16a34a,
    charm: 'bowtie',
    headDetail: 'dino_curl',
    scale: 1.48,
    hasBackTail: true,
    blinkOffset: 0.3,
    isSoftwareGl,
  });
  chairman.root.position.set(-2.4, 10.3, -2.1);
  scene.add(chairman.root);

  const director = createHoodieFigureRig({
    hoodieColor: UNIQUE_HOODIE_PALETTE[1], // Milk Cream White ("Milk" badge!)
    accentColor: 0x00f5ff,
    charm: 'milk_badge',
    badgeLabel: 'Milk',
    headDetail: 'smooth',
    scale: 1.44,
    hasBackTail: false,
    blinkOffset: 1.1,
    isSoftwareGl,
  });
  director.root.position.set(2.3, 10.3, 1.8);
  scene.add(director.root);

  const giaLinh = createHoodieFigureRig({
    hoodieColor: UNIQUE_HOODIE_PALETTE[2], // Matcha Lime Green (Sunny belly patch + tail!)
    accentColor: 0xfacc15,
    charm: 'belly_patch',
    headDetail: 'dino_curl',
    scale: 1.38,
    hasHoloPad: true,
    hasBackTail: true,
    blinkOffset: 1.9,
    isSoftwareGl,
  });
  giaLinh.root.position.set(-1.5, 0.7, 13.5);
  scene.add(giaLinh.root);

  const crew1 = createHoodieFigureRig({
    hoodieColor: UNIQUE_HOODIE_PALETTE[4], // Sky Baby Cyan
    accentColor: 0xf8fafc,
    charm: 'buttons',
    headDetail: 'tiny_ears',
    scale: 1.34,
    hasBackTail: true,
    blinkOffset: 2.4,
    isSoftwareGl,
  });
  crew1.root.position.set(1.6, 0.7, 14.5);
  scene.add(crew1.root);

  const crew2 = createHoodieFigureRig({
    hoodieColor: UNIQUE_HOODIE_PALETTE[3], // Sakura Pastel Pink
    accentColor: 0xffffff,
    charm: 'heart_patch',
    headDetail: 'side_fin',
    scale: 1.34,
    hasBackTail: true,
    blinkOffset: 0.8,
    isSoftwareGl,
  });
  crew2.root.position.set(0.2, 10.3, -3.5);
  scene.add(crew2.root);

  // Cute Floating Chibi NEXUS AI Mascot Fairy Bot
  const aiMascot = new THREE.Group();
  const mascotBodyMat = new THREE.MeshStandardMaterial({
    color: 0xe6fbff,
    roughness: 0.22,
    metalness: 0.35,
  });
  const mascotFaceMat = new THREE.MeshStandardMaterial({
    color: 0x081a30,
    roughness: 0.1,
    metalness: 0.8,
  });
  const mascotGlowMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 1.6,
  });
  const mascotHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), mascotBodyMat);
  mascotHead.scale.set(1.12, 0.96, 1.0);
  aiMascot.add(mascotHead);

  const mascotScreen = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), mascotFaceMat);
  mascotScreen.scale.set(1.05, 0.78, 0.65);
  mascotScreen.position.set(0, -0.02, 0.22);
  aiMascot.add(mascotScreen);

  ([-1, 1] as const).forEach((s) => {
    const mEye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mascotGlowMat);
    mEye.scale.set(0.9, 1.3, 0.6);
    mEye.position.set(s * 0.13, 0.01, 0.42);
    aiMascot.add(mEye);

    const mEar = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), mascotGlowMat);
    mEar.position.set(s * 0.26, 0.38, 0);
    mEar.rotation.z = s * -0.45;
    aiMascot.add(mEar);

    const mWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.04), mascotGlowMat);
    mWing.position.set(s * 0.48, 0.05, -0.1);
    mWing.rotation.z = s * 0.3;
    aiMascot.add(mWing);
  });
  aiMascot.position.set(-2.5, 2.5, 14.5);
  scene.add(aiMascot);

  // Subtle glowing 3D Speaking Halo Ring under whichever figurine is actively talking!
  const voiceHaloGeo = new THREE.RingGeometry(0.95, 1.24, 36);
  const voiceHaloMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const voiceHaloMesh = new THREE.Mesh(voiceHaloGeo, voiceHaloMat);
  voiceHaloMesh.rotation.x = -Math.PI / 2;
  voiceHaloMesh.visible = false;
  scene.add(voiceHaloMesh);
  disposables.push(voiceHaloGeo, voiceHaloMat);
  disposables.push(mascotBodyMat, mascotFaceMat, mascotGlowMat);

  // Flying Hover-Vehicles circling 2050 Skyline
  const hoverVehicles: HoverVehicleRig[] = [];
  const laneColors = [0x00f5ff, 0xe9c78c, 0xa855f7, 0x38bdf8];
  for (let i = 0; i < 8; i++) {
    const vGroup = createHoverVehicle(laneColors[i % laneColors.length]);
    scene.add(vGroup);
    hoverVehicles.push({
      group: vGroup,
      orbitRadius: 22 + (i % 4) * 7.5,
      baseHeight: 9 + (i % 3) * 6.5,
      speed: (i % 2 === 0 ? 1 : -1) * (0.24 + (i % 3) * 0.08),
      phase: (i * Math.PI) / 4,
      bobAmp: 0.45 + (i % 2) * 0.25,
    });
  }

  // Shared Seasonal Foliage Materials (used by Plaza Trees & Floating Eco-Islands)
  const seasonalFoliageMat = new THREE.MeshStandardMaterial({
    color: 0xff94ca,
    emissive: 0x451833,
    emissiveIntensity: 0.35,
    roughness: 0.66,
    metalness: 0.04,
  });
  const seasonalFoliageAccentMat = new THREE.MeshStandardMaterial({
    color: 0xffb3dc,
    emissive: 0x5c2043,
    emissiveIntensity: 0.32,
    roughness: 0.62,
    metalness: 0.05,
  });
  const seasonalSnowCapMat = new THREE.MeshStandardMaterial({
    color: 0xf1f8ff,
    emissive: 0x7ec8ff,
    emissiveIntensity: 0.2,
    roughness: 0.5,
    metalness: 0.06,
    transparent: true,
    opacity: 0,
  });
  const treePlanterMat = new THREE.MeshStandardMaterial({
    color: 0x152238,
    roughness: 0.72,
    metalness: 0.25,
  });
  const treePlanterGlowMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.65,
  });
  const treeTrunkMat = new THREE.MeshStandardMaterial({
    color: 0x4a3529,
    roughness: 0.88,
    metalness: 0.04,
  });
  disposables.push(
    seasonalFoliageMat,
    seasonalFoliageAccentMat,
    seasonalSnowCapMat,
    treePlanterMat,
    treePlanterGlowMat,
    treeTrunkMat
  );

  // 24 Composite Multi-Part Seasonal Trees across Central Plaza, Avenues & Parks
  const treePlacements: Array<[number, number, number]> = [
    [-15, 12, 1.05],
    [-17, 2, 0.92],
    [-15, -11, 1.1],
    [13, -13, 0.98],
    [15, -3, 1.05],
    [12, 19, 1.0],
    [-9, 21, 0.95],
    [35, 6, 1.08],
    [34, 21, 0.94],
    [14, 28, 1.02],
    [-22, -6, 1.05],
    [-27, 4, 0.95],
    [-24, 15, 1.0],
    [-32, 20, 0.96],
    [-16, 33, 1.04],
    [14, 34, 1.0],
    [32, -16, 1.02],
    [38, -22, 0.94],
    [2, -22, 1.06],
    [-14, -22, 0.96],
    [40, 12, 1.04],
    [-42, -5, 1.0],
    [30, 32, 0.98],
    [-32, -26, 1.05],
  ];
  const plazaTrees: THREE.Group[] = [];
  const allSnowCaps: THREE.Mesh[] = [];
  treePlacements.forEach(([tx, tz, tScale]) => {
    const tObj = createPlazaSeasonalTree({
      x: tx,
      z: tz,
      scale: tScale,
      isSoftwareGl,
      planterMat: treePlanterMat,
      planterGlowMat: treePlanterGlowMat,
      trunkMat: treeTrunkMat,
      foliageMat: seasonalFoliageMat,
      foliageAccentMat: seasonalFoliageAccentMat,
      snowCapMat: seasonalSnowCapMat,
    });
    scene.add(tObj.group);
    plazaTrees.push(tObj.group);
    allSnowCaps.push(...tObj.snowCaps);
    disposables.push(...tObj.geometries);
  });

  // =========================================================================
  // RESIDENTIAL DISTRICTS: 12 Apartment Complexes, 16 Cozy Villas, Parks,
  // 20 Street Lamps, 4 Autonomous City Shuttles & 36 Animated Cute Residents
  // =========================================================================
  const resFacadeMat = new THREE.MeshStandardMaterial({
    map: residentialTex,
    roughness: 0.45,
    metalness: 0.25,
  });
  const resPodiumMat = new THREE.MeshStandardMaterial({
    color: 0x1c2b45,
    roughness: 0.55,
    metalness: 0.28,
  });
  const resBalconyMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.42,
    metalness: 0.3,
  });
  const warmLobbyGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xffc663,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  const resAccentMats = [
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6, roughness: 0.3 }),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xbe185d, emissiveIntensity: 0.55, roughness: 0.3 }),
    new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.55, roughness: 0.3 }),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.6, roughness: 0.3 }),
  ];
  const villaWallMats = [
    new THREE.MeshStandardMaterial({ color: 0xebd9c8, roughness: 0.72, metalness: 0.04 }),
    new THREE.MeshStandardMaterial({ color: 0xcbe7ea, roughness: 0.72, metalness: 0.04 }),
    new THREE.MeshStandardMaterial({ color: 0xf4d2d7, roughness: 0.72, metalness: 0.04 }),
    new THREE.MeshStandardMaterial({ color: 0xd8ead3, roughness: 0.72, metalness: 0.04 }),
  ];
  const villaRoofMats = [
    new THREE.MeshStandardMaterial({ color: 0xc2543f, roughness: 0.65, metalness: 0.08 }),
    new THREE.MeshStandardMaterial({ color: 0x2b5a84, roughness: 0.65, metalness: 0.12 }),
    new THREE.MeshStandardMaterial({ color: 0x7c4a6b, roughness: 0.65, metalness: 0.08 }),
    new THREE.MeshStandardMaterial({ color: 0x2c6e63, roughness: 0.65, metalness: 0.1 }),
  ];
  const parkBenchMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a3c,
    roughness: 0.78,
    metalness: 0.05,
  });
  const lampPoleMat = new THREE.MeshStandardMaterial({
    color: 0x1d293d,
    roughness: 0.38,
    metalness: 0.82,
  });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffca66,
    emissiveIntensity: 1.85,
    roughness: 0.15,
  });
  disposables.push(
    resFacadeMat,
    resPodiumMat,
    resBalconyMat,
    warmLobbyGlowMat,
    parkBenchMat,
    lampPoleMat,
    lampBulbMat,
    ...resAccentMats,
    ...villaWallMats,
    ...villaRoofMats
  );

  // 12 Mid-Rise Residential Apartment Complexes (6-part composite each)
  const apartmentSpecs: Array<[number, number, number, number, number, number]> = [
    [-34, -18, 7.6, 13.5, 7.2, 0],
    [-52, -16, 8.5, 16.5, 8.2, 1],
    [-36, 10, 7.8, 12.5, 7.6, 2],
    [-54, 22, 8.8, 15.5, 8.4, 3],
    [-20, 44, 8.2, 13.0, 7.8, 0],
    [16, 46, 8.4, 14.5, 8.0, 1],
    [-44, 48, 9.0, 17.0, 8.6, 2],
    [40, 48, 8.6, 15.0, 8.2, 3],
    [-22, -32, 7.8, 14.0, 7.5, 1],
    [20, -34, 8.2, 16.0, 7.8, 0],
    [-42, -38, 8.8, 18.0, 8.5, 3],
    [44, -36, 8.4, 15.0, 8.0, 2],
  ];

  const balconyBoxGeo = new THREE.BoxGeometry(1, 0.25, 0.9);
  const aptRoofGardenGeo = new THREE.BoxGeometry(0.72, 0.65, 0.72);
  const aptRoofSnowGeo = new THREE.BoxGeometry(1, 0.24, 1);
  disposables.push(balconyBoxGeo, aptRoofGardenGeo, aptRoofSnowGeo);

  apartmentSpecs.forEach(([ax, az, w, h, d, styleIdx]) => {
    const apt = new THREE.Group();
    apt.position.set(ax, 0, az);
    const accentMat = resAccentMats[styleIdx % resAccentMats.length];

    // 1. Ground commercial/lobby podium
    const podGeo = new THREE.BoxGeometry(w + 0.8, 2.2, d + 0.8);
    const pod = new THREE.Mesh(podGeo, resPodiumMat);
    pod.position.y = 1.1;
    pod.receiveShadow = !isSoftwareGl;
    apt.add(pod);

    // 2. Main residential tower
    const towerGeo = new THREE.BoxGeometry(w, h, d);
    const tower = new THREE.Mesh(towerGeo, resFacadeMat);
    tower.position.y = h / 2 + 1.8;
    tower.castShadow = !isSoftwareGl;
    tower.receiveShadow = !isSoftwareGl;
    apt.add(tower);

    // 3. Warm glowing entrance canopy & doorway
    const doorGeo = new THREE.BoxGeometry(2.2, 1.9, 0.35);
    const door = new THREE.Mesh(doorGeo, warmLobbyGlowMat);
    door.position.set(0, 1.0, d / 2 + 0.35);
    apt.add(door);

    // 4. Staggered protruding balconies
    const floors = Math.max(2, Math.floor(h / 3.2));
    for (let fl = 1; fl <= floors; fl++) {
      const by = 2.4 + fl * 2.8;
      if (by > h + 0.6) break;
      const bal = new THREE.Mesh(balconyBoxGeo, resBalconyMat);
      bal.scale.set(w * 0.52, 1, 1);
      bal.position.set((fl % 2 === 0 ? -1 : 1) * (w * 0.16), by, d / 2 + 0.42);
      apt.add(bal);
    }

    // 5. Rooftop neon crown trim + rooftop garden planter
    const roofRimGeo = new THREE.BoxGeometry(w + 0.45, 0.32, d + 0.45);
    const roofRim = new THREE.Mesh(roofRimGeo, accentMat);
    roofRim.position.y = h + 1.9;
    apt.add(roofRim);

    const roofGarden = new THREE.Mesh(aptRoofGardenGeo, seasonalFoliageMat);
    roofGarden.scale.set(w * 0.75, 1, d * 0.75);
    roofGarden.position.y = h + 2.35;
    apt.add(roofGarden);

    // 6. Winter snow blanket on apartment roof
    const aptSnow = new THREE.Mesh(aptRoofSnowGeo, seasonalSnowCapMat);
    aptSnow.scale.set(w + 0.3, 1, d + 0.3);
    aptSnow.position.y = h + 2.22;
    apt.add(aptSnow);
    allSnowCaps.push(aptSnow);

    disposables.push(podGeo, towerGeo, doorGeo, roofRimGeo);
    scene.add(apt);
  });

  // 16 Cozy Two-Story Neighborhood Villas / Townhouses (Shared geometries)
  const villaBodyGeo = new THREE.BoxGeometry(4.4, 3.6, 4.0);
  const villaRoofGeo = new THREE.ConeGeometry(3.55, 2.0, 4);
  const villaRoofSnowGeo = new THREE.ConeGeometry(3.65, 1.35, 4);
  const villaWindowGeo = new THREE.BoxGeometry(1.05, 0.9, 0.14);
  const villaDoorGeo = new THREE.BoxGeometry(0.95, 1.55, 0.18);
  const villaAwningGeo = new THREE.BoxGeometry(1.7, 0.16, 0.85);
  const villaHedgeGeo = new THREE.BoxGeometry(5.2, 0.55, 0.65);
  disposables.push(
    villaBodyGeo,
    villaRoofGeo,
    villaRoofSnowGeo,
    villaWindowGeo,
    villaDoorGeo,
    villaAwningGeo,
    villaHedgeGeo
  );

  const villaSpecs: Array<[number, number, number, number]> = [
    [-26, 25, 0, 0],
    [-26, 35, Math.PI, 1],
    [-38, 26, Math.PI / 2, 2],
    [-38, 36, -Math.PI / 2, 3],
    [-50, 4, Math.PI / 2, 0],
    [-56, -4, Math.PI / 2, 2],
    [-10, 39, Math.PI, 1],
    [10, 39, Math.PI, 3],
    [26, 39, Math.PI, 0],
    [44, 34, -Math.PI / 2, 2],
    [-8, -26, 0, 3],
    [8, -26, 0, 1],
    [31, -23, -Math.PI / 2, 0],
    [42, 3, -Math.PI / 2, 2],
    [42, 20, -Math.PI / 2, 1],
    [54, 10, -Math.PI / 2, 3],
  ];

  villaSpecs.forEach(([vx, vz, rotY, colorIdx]) => {
    const villa = new THREE.Group();
    villa.position.set(vx, 0, vz);
    villa.rotation.y = rotY;

    const wallMat = villaWallMats[colorIdx % villaWallMats.length];
    const roofMat = villaRoofMats[colorIdx % villaRoofMats.length];
    const accentMat = resAccentMats[colorIdx % resAccentMats.length];

    const body = new THREE.Mesh(villaBodyGeo, wallMat);
    body.position.y = 1.8;
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = !isSoftwareGl;
    villa.add(body);

    const roof = new THREE.Mesh(villaRoofGeo, roofMat);
    roof.position.y = 4.6;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = !isSoftwareGl;
    villa.add(roof);

    const roofSnow = new THREE.Mesh(villaRoofSnowGeo, seasonalSnowCapMat);
    roofSnow.position.y = 4.98;
    roofSnow.rotation.y = Math.PI / 4;
    villa.add(roofSnow);
    allSnowCaps.push(roofSnow);

    // Warm front doorway & porch awning
    const door = new THREE.Mesh(villaDoorGeo, warmLobbyGlowMat);
    door.position.set(-0.9, 0.8, 2.02);
    villa.add(door);

    const awning = new THREE.Mesh(villaAwningGeo, accentMat);
    awning.position.set(-0.9, 1.72, 2.32);
    villa.add(awning);

    // Glowing front & second-floor cozy windows
    [
      [1.05, 1.15, 2.02],
      [-0.95, 2.75, 2.02],
      [1.05, 2.75, 2.02],
      [1.05, 2.75, -2.02],
      [-0.95, 2.75, -2.02],
    ].forEach(([wx, wy, wz]) => {
      const win = new THREE.Mesh(villaWindowGeo, warmLobbyGlowMat);
      win.position.set(wx, wy, wz);
      villa.add(win);
    });

    // Seasonal front garden hedge
    const hedge = new THREE.Mesh(villaHedgeGeo, seasonalFoliageMat);
    hedge.position.set(0, 0.28, 2.75);
    villa.add(hedge);

    scene.add(villa);
  });

  // Neighborhood Pocket Parks (Fountain + Benches)
  const benchSeatGeo = new THREE.BoxGeometry(2.1, 0.16, 0.72);
  const benchBackGeo = new THREE.BoxGeometry(2.1, 0.55, 0.14);
  const benchLegGeo = new THREE.BoxGeometry(0.16, 0.45, 0.65);
  const fountainBasinGeo = new THREE.CylinderGeometry(2.8, 3.2, 0.55, 16);
  const fountainWaterGeo = new THREE.CylinderGeometry(2.4, 2.4, 0.15, 16);
  const fountainPillarGeo = new THREE.CylinderGeometry(0.45, 0.65, 1.9, 10);
  const fountainWaterMat = new THREE.MeshStandardMaterial({
    color: 0x38f2ff,
    emissive: 0x00c8ff,
    emissiveIntensity: 1.0,
    roughness: 0.15,
    metalness: 0.3,
  });
  disposables.push(
    benchSeatGeo,
    benchBackGeo,
    benchLegGeo,
    fountainBasinGeo,
    fountainWaterGeo,
    fountainPillarGeo,
    fountainWaterMat
  );

  const addBench = (bx: number, bz: number, rotY: number) => {
    const b = new THREE.Group();
    b.position.set(bx, 0, bz);
    b.rotation.y = rotY;
    const seat = new THREE.Mesh(benchSeatGeo, parkBenchMat);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(benchBackGeo, parkBenchMat);
    back.position.set(0, 0.75, -0.3);
    const legL = new THREE.Mesh(benchLegGeo, lampPoleMat);
    legL.position.set(-0.85, 0.22, 0);
    const legR = new THREE.Mesh(benchLegGeo, lampPoleMat);
    legR.position.set(0.85, 0.22, 0);
    b.add(seat, back, legL, legR);
    scene.add(b);
  };

  // West Neighborhood Park Plaza Fountain at (-24, -2)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(-24, 0, -2);
  const fBasin = new THREE.Mesh(fountainBasinGeo, resBalconyMat);
  fBasin.position.y = 0.28;
  const fWater = new THREE.Mesh(fountainWaterGeo, fountainWaterMat);
  fWater.position.y = 0.56;
  const fPillar = new THREE.Mesh(fountainPillarGeo, resBalconyMat);
  fPillar.position.y = 1.1;
  const fOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), fountainWaterMat);
  fOrb.position.y = 2.45;
  disposables.push(fOrb.geometry);
  fountainGroup.add(fBasin, fWater, fPillar, fOrb);
  scene.add(fountainGroup);

  addBench(-24, 2.8, Math.PI);
  addBench(-24, -6.8, 0);
  addBench(-28.8, -2, Math.PI / 2);
  addBench(-19.2, -2, -Math.PI / 2);
  addBench(18, -19, 0.4);
  addBench(-14, 30, -0.3);

  // 20 Glowing Residential Street Lamps along Civic Ring & Neighborhood Streets
  const lampBaseGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.35, 8);
  const lampPostGeo = new THREE.CylinderGeometry(0.08, 0.11, 4.2, 8);
  const lampArmGeo = new THREE.BoxGeometry(0.75, 0.09, 0.09);
  const lampHeadGeo = new THREE.SphereGeometry(0.24, 10, 8);
  disposables.push(lampBaseGeo, lampPostGeo, lampArmGeo, lampHeadGeo);

  const lampPositions: Array<[number, number, number]> = [
    [-19, 10, 0],
    [-19, -10, 0],
    [19, -10, Math.PI],
    [10, -19, Math.PI / 2],
    [-10, -19, Math.PI / 2],
    [-8, 22, 0],
    [8, 22, Math.PI],
    [-22, 22, 0],
    [-34, 22, 0],
    [-44, 2, 0],
    [-44, 18, 0],
    [-16, 36, 0],
    [12, 36, Math.PI],
    [34, 26, Math.PI],
    [38, -6, Math.PI],
    [24, -26, Math.PI / 2],
    [-26, -24, Math.PI / 2],
    [-38, -26, 0],
    [40, -26, Math.PI],
    [0, 34, 0],
  ];
  lampPositions.forEach(([lx, lz, rot]) => {
    const lGroup = new THREE.Group();
    lGroup.position.set(lx, 0, lz);
    lGroup.rotation.y = rot;
    const base = new THREE.Mesh(lampBaseGeo, lampPoleMat);
    base.position.y = 0.18;
    const post = new THREE.Mesh(lampPostGeo, lampPoleMat);
    post.position.y = 2.25;
    const arm = new THREE.Mesh(lampArmGeo, lampPoleMat);
    arm.position.set(0.32, 4.25, 0);
    const bulb = new THREE.Mesh(lampHeadGeo, lampBulbMat);
    bulb.position.set(0.62, 4.1, 0);
    lGroup.add(base, post, arm, bulb);
    scene.add(lGroup);
  });

  // 4 Cute Ground Autonomous City Shuttles cruising the avenues
  const shuttleBodyGeo = new THREE.BoxGeometry(1.85, 1.35, 3.8);
  const shuttleGlassGeo = new THREE.BoxGeometry(1.7, 0.58, 3.2);
  const shuttleWheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
  const shuttleStripGeo = new THREE.BoxGeometry(1.9, 0.14, 3.6);
  const shuttleBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf0f7ff,
    roughness: 0.28,
    metalness: 0.45,
  });
  const shuttleGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1f3a,
    roughness: 0.1,
    metalness: 0.9,
  });
  const shuttleWheelMat = new THREE.MeshStandardMaterial({
    color: 0x111722,
    roughness: 0.75,
  });
  disposables.push(
    shuttleBodyGeo,
    shuttleGlassGeo,
    shuttleWheelGeo,
    shuttleStripGeo,
    shuttleBodyMat,
    shuttleGlassMat,
    shuttleWheelMat
  );

  const groundShuttles: GroundShuttleRig[] = [];
  const shuttleRoute: Array<[number, number]> = [
    [-60, -52],
    [60, -52],
    [60, 58],
    [-60, 58],
  ];
  const shuttleSpecs: Array<[number, number, number]> = [
    [10.5, 0, 0],
    [10.5, 115, 2],
    [10.5, 230, 1],
    [10.5, 345, 3],
  ];
  shuttleSpecs.forEach(([spd, ph, accentIdx]) => {
    const sg = new THREE.Group();
    const hull = new THREE.Mesh(shuttleBodyGeo, shuttleBodyMat);
    hull.position.y = 0.95;
    hull.castShadow = !isSoftwareGl;
    sg.add(hull);

    const glass = new THREE.Mesh(shuttleGlassGeo, shuttleGlassMat);
    glass.position.y = 1.25;
    sg.add(glass);

    const strip = new THREE.Mesh(shuttleStripGeo, resAccentMats[accentIdx % resAccentMats.length]);
    strip.position.y = 0.65;
    sg.add(strip);

    [
      [-0.88, 0.32, 1.15],
      [0.88, 0.32, 1.15],
      [-0.88, 0.32, -1.15],
      [0.88, 0.32, -1.15],
    ].forEach(([wx, wy, wz]) => {
      const wh = new THREE.Mesh(shuttleWheelGeo, shuttleWheelMat);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(wx, wy, wz);
      sg.add(wh);
    });

    scene.add(sg);
    groundShuttles.push({ group: sg, speed: spd, phase: ph });
  });

  // 36 Unique-Color Glossy Pastel Blind-Box Hooded Citizens (NO repeated colors!)
  const citizens: HoodieCitizenRig[] = [];

  // 20 Sidewalk & Neighborhood Strollers walking loops across all districts
  const patrolRoutes: Array<{ pts: Array<[number, number]>; speed: number; scale?: number }> = [
    { pts: [[-18, 16], [-18, -14], [14, -14], [14, 16]], speed: 2.1 },
    { pts: [[14, -14], [-18, -14], [-18, 16]], speed: 1.9, scale: 0.86 },
    { pts: [[-21, 21], [-36, 21], [-36, 32], [-21, 32]], speed: 1.75 },
    { pts: [[-36, 32], [-21, 32], [-21, 21], [-36, 21]], speed: 1.95, scale: 0.84 },
    { pts: [[-44, 14], [-44, -10], [-29, -10], [-29, 14]], speed: 1.8 },
    { pts: [[-29, -10], [-44, -10], [-44, 14], [-29, 14]], speed: 2.0 },
    { pts: [[-16, 33], [14, 33], [14, 42], [-16, 42]], speed: 2.2 },
    { pts: [[14, 42], [-16, 42], [-16, 33], [14, 33]], speed: 1.85, scale: 0.82 },
    { pts: [[22, -21], [38, -21], [38, -6], [22, -6]], speed: 1.9 },
    { pts: [[38, -6], [22, -6], [22, -21], [38, -21]], speed: 2.05 },
    { pts: [[-16, -22], [16, -22], [16, -30], [-16, -30]], speed: 2.15 },
    { pts: [[16, -30], [-16, -30], [-16, -22], [16, -22]], speed: 1.75 },
    { pts: [[36, 7], [48, 7], [48, 27], [36, 27]], speed: 1.9 },
    { pts: [[48, 27], [36, 27], [36, 7], [48, 7]], speed: 2.05, scale: 0.88 },
    { pts: [[-27, -6], [-21, -6], [-21, 2], [-27, 2]], speed: 1.55 },
    { pts: [[-21, 2], [-27, 2], [-27, -6], [-21, -6]], speed: 1.65 },
    { pts: [[-12, 20], [-12, 34], [-30, 34], [-30, 20]], speed: 1.95 },
    { pts: [[20, 26], [34, 26], [34, 38], [20, 38]], speed: 1.85 },
    { pts: [[-48, 28], [-34, 28], [-34, 44], [-48, 44]], speed: 2.0 },
    { pts: [[30, -34], [50, -34], [50, -18], [30, -18]], speed: 2.1 },
  ];

  patrolRoutes.forEach((rt, idx) => {
    const cit = createDiverseHoodieCitizen({
      idx,
      mode: 'patrol',
      waypoints: rt.pts,
      baseX: rt.pts[0][0],
      baseZ: rt.pts[0][1],
      speed: rt.speed,
      scale: rt.scale,
      accentMats: resAccentMats,
      isSoftwareGl,
    });
    scene.add(cit.root);
    citizens.push(cit);
  });

  // 8 Neighborhood Residents chatting around homes, benches & fountain (incl. 2 crawling sleepy babies!)
  const chatSpots: Array<[number, number, number]> = [
    [-23.3, 2.2, Math.PI],
    [-24.5, 2.3, 2.7],
    [-28.2, -1.8, 1.4],
    [-25.5, 27.6, 0.3],
    [-24.4, 27.8, -0.5],
    [17.8, -18.5, 0.5],
    [10.2, 36.2, Math.PI],
    [11.3, 36.1, 2.8],
  ];
  chatSpots.forEach(([cx, cz, ang], i) => {
    const cit = createDiverseHoodieCitizen({
      idx: 20 + i,
      mode: 'chat',
      waypoints: [[cx, cz]],
      baseX: cx,
      baseZ: cz,
      faceAngle: ang,
      scale: i % 3 === 0 ? 0.88 : 0.98,
      accentMats: resAccentMats,
      isSoftwareGl,
    });
    scene.add(cit.root);
    citizens.push(cit);
  });

  // 8 Concert Audience Residents cheering at Nexus Dance Studio Stage (x=24, z=12)
  const crowdSpots: Array<[number, number]> = [
    [18.5, 21.8],
    [20.4, 22.3],
    [22.3, 22.5],
    [24.2, 22.6],
    [26.1, 22.4],
    [28.0, 22.0],
    [29.6, 21.2],
    [21.2, 23.8],
  ];
  crowdSpots.forEach(([kx, kz], i) => {
    const faceStage = Math.atan2(24 - kx, 12 - kz);
    const cit = createDiverseHoodieCitizen({
      idx: 28 + i,
      mode: 'concert',
      waypoints: [[kx, kz]],
      baseX: kx,
      baseZ: kz,
      faceAngle: faceStage,
      scale: i % 2 === 0 ? 0.92 : 0.98,
      accentMats: resAccentMats,
      isSoftwareGl,
    });
    scene.add(cit.root);
    citizens.push(cit);
  });

  // Reborn World: 3 Eco-Cyber Floating Islands
  const islands: FloatingIslandRig[] = [];
  const islandSpecs: Array<{ x: number; y: number; z: number; scale: number }> = [
    { x: -16, y: 17, z: -8, scale: 1.05 },
    { x: -24, y: 22, z: 9, scale: 0.82 },
    { x: -8, y: 24, z: -20, scale: 0.72 },
  ];
  islandSpecs.forEach((spec) => {
    const isl = createEcoFloatingIsland(spec.scale, seasonalFoliageMat);
    isl.baseX = spec.x;
    isl.baseZ = spec.z;
    isl.targetY = spec.y;
    isl.group.position.set(spec.x, -18, spec.z);
    isl.group.visible = false;
    scene.add(isl.group);
    islands.push(isl);
  });

  // Nexus Dance Studio Cyber Stage (Positioned on Eastern Plaza at x = 24, z = 12)
  const stageGroup = new THREE.Group();
  stageGroup.position.set(24, 0, 12);
  scene.add(stageGroup);

  const stageDeckMat = new THREE.MeshStandardMaterial({
    color: 0x10132a,
    roughness: 0.25,
    metalness: 0.85,
  });
  const stageNeonMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0xa855f7,
    emissiveIntensity: 1.6,
  });
  const stageCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 1.5,
  });
  disposables.push(stageDeckMat, stageNeonMat, stageCyanMat);

  const stageDeckGeo = new THREE.CylinderGeometry(8.5, 9.2, 0.9, 12);
  const stageDeck = new THREE.Mesh(stageDeckGeo, stageDeckMat);
  stageDeck.position.y = 0.45;
  stageDeck.receiveShadow = !isSoftwareGl;
  stageGroup.add(stageDeck);

  const stageRimGeo = new THREE.TorusGeometry(8.6, 0.14, 10, 48);
  const stageRim = new THREE.Mesh(stageRimGeo, stageNeonMat);
  stageRim.rotation.x = Math.PI / 2;
  stageRim.position.y = 0.9;
  stageGroup.add(stageRim);

  // Curved LED Stage Arch Backdrop
  const archGeo = new THREE.TorusGeometry(6.2, 0.25, 10, 36, Math.PI);
  const archMesh = new THREE.Mesh(archGeo, stageCyanMat);
  archMesh.position.set(0, 1.0, -4.5);
  stageGroup.add(archMesh);

  const ledWallGeo = new THREE.BoxGeometry(11.5, 5.2, 0.35);
  const ledWallMat = new THREE.MeshStandardMaterial({
    color: 0x160f36,
    emissive: 0x4b1d96,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const ledWall = new THREE.Mesh(ledWallGeo, ledWallMat);
  ledWall.position.set(0, 3.6, -5.0);
  stageGroup.add(ledWall);

  // Twin sweeping stage spotlight cones
  const spotConeMatL = new THREE.MeshBasicMaterial({
    color: 0xff2daa,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
  });
  const spotConeMatR = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
  });
  const spotConeGeo = new THREE.ConeGeometry(3.2, 10.5, 16, 1, true);
  const spotPivotL = new THREE.Group();
  spotPivotL.position.set(-5.2, 7.6, -3.4);
  const spotMeshL = new THREE.Mesh(spotConeGeo, spotConeMatL);
  spotMeshL.position.y = -5.2;
  spotPivotL.add(spotMeshL);

  const spotPivotR = new THREE.Group();
  spotPivotR.position.set(5.2, 7.6, -3.4);
  const spotMeshR = new THREE.Mesh(spotConeGeo, spotConeMatR);
  spotMeshR.position.y = -5.2;
  spotPivotR.add(spotMeshR);

  stageGroup.add(spotPivotL, spotPivotR);
  disposables.push(
    stageDeckGeo,
    stageRimGeo,
    archGeo,
    ledWallGeo,
    ledWallMat,
    spotConeGeo,
    spotConeMatL,
    spotConeMatR
  );

  // 5 Unique-Color Glossy Hoodie Stage Dancers (Center holds golden 3D star!)
  const dancers: HoodieFigureRig[] = [];
  const dancerOffsets: Array<{
    x: number;
    y: number;
    z: number;
    color: number;
    accent: number;
    charm: HoodieBellyCharm;
    headDetail: HoodieHeadDetail;
    scale: number;
  }> = [
    {
      x: 0,
      y: 0.9,
      z: 0.8,
      color: UNIQUE_HOODIE_PALETTE[5], // Sunny Star Yellow!
      accent: 0xffe14d,
      charm: 'star_plush',
      headDetail: 'dino_curl',
      scale: 1.38,
    },
    {
      x: -2.4,
      y: 0.9,
      z: -0.4,
      color: UNIQUE_HOODIE_PALETTE[6], // Lavender Purple
      accent: 0xfef08a,
      charm: 'crescent_moon',
      headDetail: 'bunny_lop',
      scale: 1.34,
    },
    {
      x: 2.4,
      y: 0.9,
      z: -0.4,
      color: UNIQUE_HOODIE_PALETTE[7], // Strawberry Rose
      accent: 0xffffff,
      charm: 'heart_patch',
      headDetail: 'cat_nub',
      scale: 1.34,
    },
    {
      x: -4.3,
      y: 0.9,
      z: -1.6,
      color: UNIQUE_HOODIE_PALETTE[8], // Fresh Mint Emerald
      accent: 0xfde047,
      charm: 'clover',
      headDetail: 'tiny_ears',
      scale: 1.34,
    },
    {
      x: 4.3,
      y: 0.9,
      z: -1.6,
      color: UNIQUE_HOODIE_PALETTE[9], // Coral Watermelon
      accent: 0x00f5ff,
      charm: 'buttons',
      headDetail: 'side_fin',
      scale: 1.34,
    },
  ];
  dancerOffsets.forEach((cfg, idx) => {
    const dancer = createHoodieFigureRig({
      hoodieColor: cfg.color,
      accentColor: cfg.accent,
      charm: cfg.charm,
      headDetail: cfg.headDetail,
      scale: cfg.scale,
      hasBackTail: idx % 2 === 0,
      blinkOffset: idx * 0.7,
      isSoftwareGl,
    });
    dancer.root.position.set(cfg.x, cfg.y, cfg.z);
    stageGroup.add(dancer.root);
    dancers.push(dancer);
  });
  const allCharacters: HoodieFigureRig[] = [chairman, director, giaLinh, crew1, crew2, ...dancers];

  // Ambient Floating Cyber Sparkles / Stars (Points)
  const particleCount = 340;
  const pPos = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 120;
    pPos[i * 3 + 1] = 2 + Math.random() * 48;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 120;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0x7ef7ff,
    size: 0.32,
    transparent: true,
    opacity: 0.7,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);
  disposables.push(particleGeo, particleMat);

  // 4-Season Weather Particle Systems (Procedural Sprites + Zero-Allocation Buffers)
  const softCircleTex = createSoftCircleParticleTexture(maxAniso);
  const petalLeafTex = createPetalLeafParticleTexture(maxAniso);
  disposables.push(softCircleTex, petalLeafTex);

  interface SeasonalParticleLayer {
    points: THREE.Points;
    mat: THREE.PointsMaterial;
    positions: Float32Array;
    speeds: Float32Array;
    phases: Float32Array;
    count: number;
    driftDir: 'down' | 'up';
    swayAmp: number;
  }

  function createWeatherLayer(opts: {
    count: number;
    tex: THREE.CanvasTexture;
    size: number;
    colorHex: number;
    paletteHexes?: number[];
    speedMin: number;
    speedMax: number;
    driftDir: 'down' | 'up';
    swayAmp: number;
  }): SeasonalParticleLayer {
    const positions = new Float32Array(opts.count * 3);
    const speeds = new Float32Array(opts.count);
    const phases = new Float32Array(opts.count);
    const colors = opts.paletteHexes ? new Float32Array(opts.count * 3) : null;
    const cScratch = new THREE.Color();

    for (let i = 0; i < opts.count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 116;
      positions[i * 3 + 1] = 0.6 + Math.random() * 42;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 116;
      speeds[i] = opts.speedMin + Math.random() * (opts.speedMax - opts.speedMin);
      phases[i] = Math.random() * Math.PI * 2;
      if (colors && opts.paletteHexes) {
        cScratch.setHex(opts.paletteHexes[i % opts.paletteHexes.length]);
        colors[i * 3] = cScratch.r;
        colors[i * 3 + 1] = cScratch.g;
        colors[i * 3 + 2] = cScratch.b;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    if (colors) {
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }

    const mat = new THREE.PointsMaterial({
      color: opts.paletteHexes ? 0xffffff : opts.colorHex,
      map: opts.tex,
      size: opts.size,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      vertexColors: Boolean(opts.paletteHexes),
    });

    const points = new THREE.Points(geo, mat);
    points.visible = false;
    points.frustumCulled = false;
    scene.add(points);
    disposables.push(geo, mat);

    return {
      points,
      mat,
      positions,
      speeds,
      phases,
      count: opts.count,
      driftDir: opts.driftDir,
      swayAmp: opts.swayAmp,
    };
  }

  // Spring: Pink Sakura Cherry Blossoms
  const springLayer = createWeatherLayer({
    count: 280,
    tex: petalLeafTex,
    size: 0.85,
    colorHex: 0xffa6d4,
    paletteHexes: [0xff9ecf, 0xffbddf, 0xff7fb9, 0xffe4f2],
    speedMin: 1.5,
    speedMax: 2.7,
    driftDir: 'down',
    swayAmp: 1.8,
  });

  // Summer: Golden Sunlit Fireflies & Warm Motes
  const summerLayer = createWeatherLayer({
    count: 240,
    tex: softCircleTex,
    size: 0.65,
    colorHex: 0xffe570,
    paletteHexes: [0xffe066, 0xfff3a8, 0x6ef7d2],
    speedMin: 0.55,
    speedMax: 1.25,
    driftDir: 'up',
    swayAmp: 1.3,
  });

  // Fall: Swirling Autumn Maple Leaves
  const fallLayer = createWeatherLayer({
    count: 300,
    tex: petalLeafTex,
    size: 0.92,
    colorHex: 0xff8c3b,
    paletteHexes: [0xff7b2e, 0xffb347, 0xe04838, 0xf59e0b],
    speedMin: 1.9,
    speedMax: 3.3,
    driftDir: 'down',
    swayAmp: 2.8,
  });

  // Winter: Crisp Swirling Snowflakes
  const winterLayer = createWeatherLayer({
    count: 380,
    tex: softCircleTex,
    size: 0.62,
    colorHex: 0xedf7ff,
    paletteHexes: [0xffffff, 0xd8f1ff, 0xe6f6ff],
    speedMin: 2.1,
    speedMax: 3.6,
    driftDir: 'down',
    swayAmp: 1.4,
  });

  // Tết: Golden Mai, Pink Đào Blossoms & Festive Red-Gold Confetti
  const tetLayer = createWeatherLayer({
    count: 320,
    tex: petalLeafTex,
    size: 0.9,
    colorHex: 0xfde047,
    paletteHexes: [0xfde047, 0xff4d4f, 0xff9ecf, 0xfacc15],
    speedMin: 1.35,
    speedMax: 2.45,
    driftDir: 'down',
    swayAmp: 2.0,
  });

  // Festive Vietnamese Tết Decorations (Archway, Lanterns, Potted Mai/Đào & Fireworks)
  const tetDecor = createTetDecorations(scene, maxAniso, isSoftwareGl);

  // Bustling All-In-One Mega Metropolis (Sky-Metro, Mall, Hospital, University, Stadium, Ferris Wheel Park, Lake, Night Market, Skybridge Towers & Blimp!)
  const metropolis = buildMegaMetropolis(scene, facadeTex, isSoftwareGl);

  // Full Realistic Capital City Landmarks (Parliament Capitol, Presidential Palace, Central Bank, Supreme Court, Opera House, Cathedral, Museum, Airport + Flying Jetliner, Embassies, River & Suspension Bridge, Railway Station, Victory Arch)
  const capital = buildCapitalCityLandmarks(scene, facadeTex, isSoftwareGl);

  function updateWeatherLayer(
    layer: SeasonalParticleLayer,
    weight: number,
    dt: number,
    wallElapsedSec: number,
    windX: number
  ) {
    layer.points.visible = weight > 0.02;
    layer.mat.opacity = weight * 0.92;
    if (!layer.points.visible) return;

    const posAttr = layer.points.geometry.getAttribute(
      'position'
    ) as THREE.BufferAttribute;
    const arr = layer.positions;
    for (let i = 0; i < layer.count; i++) {
      const i3 = i * 3;
      const ph = layer.phases[i];
      const sp = layer.speeds[i];

      let x = arr[i3] + (windX + Math.sin(wallElapsedSec * 1.6 + ph) * layer.swayAmp) * dt;
      let y =
        arr[i3 + 1] +
        (layer.driftDir === 'down' ? -sp : sp) * dt;
      let z = arr[i3 + 2] + Math.cos(wallElapsedSec * 1.3 + ph * 1.4) * (layer.swayAmp * 0.65) * dt;

      if (layer.driftDir === 'down' && y < 0.4) {
        y = 42.5;
        x = ((i * 37.13) % 116) - 58;
        z = ((i * 53.71) % 116) - 58;
      } else if (layer.driftDir === 'up' && y > 40) {
        y = 0.8;
        x = ((i * 41.9) % 116) - 58;
        z = ((i * 29.3) % 116) - 58;
      }

      if (x > 58) x = -58;
      else if (x < -58) x = 58;
      if (z > 58) z = -58;
      else if (z < -58) z = 58;

      arr[i3] = x;
      arr[i3 + 1] = y;
      arr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;
  }

  // Smooth Seasonal Interpolation Weights (zero per-frame allocations)
  let wSpring = 1;
  let wSummer = 0;
  let wFall = 0;
  let wWinter = 0;
  let wTet = 0;

  // Pre-allocated Scratch Variables (Zero allocations inside tick loop!)
  const scratchColorCyan = new THREE.Color(0x00f5ff);
  const scratchColorAmber = new THREE.Color(0xf59e0b);
  const scratchColorEmerald = new THREE.Color(0x34d399);
  const scratchColorPurple = new THREE.Color(0xa855f7);

  // Seasonal Atmosphere & Palette Scratch Colors (brighter natural sky for realistic Capital City)
  const colFogSpring = new THREE.Color(0x2d3257);
  const colFogSummer = new THREE.Color(0x1f4b78);
  const colFogFall = new THREE.Color(0x3f2b31);
  const colFogWinter = new THREE.Color(0x284363);
  const colFogTet = new THREE.Color(0x3b1b24);
  const colFogNight = new THREE.Color(0x0b142c);
  const colFogAlert = new THREE.Color(0x381c0e);

  const colKeySpring = new THREE.Color(0xffdced);
  const colKeySummer = new THREE.Color(0xfff1c2);
  const colKeyFall = new THREE.Color(0xffbd75);
  const colKeyWinter = new THREE.Color(0xdbeeff);
  const colKeyTet = new THREE.Color(0xffe4b5);

  const colSunSpring = new THREE.Color(0xffb5d8);
  const colSunSummer = new THREE.Color(0xffe47a);
  const colSunFall = new THREE.Color(0xff9b4a);
  const colSunWinter = new THREE.Color(0xdcf0ff);
  const colSunTet = new THREE.Color(0xffd166);

  const colLeafSpring = new THREE.Color(0xff94ca);
  const colLeafSummer = new THREE.Color(0x20cf88);
  const colLeafFall = new THREE.Color(0xf97316);
  const colLeafWinter = new THREE.Color(0xb8dcf5);
  const colLeafTet = new THREE.Color(0xfacc15);

  const colLeafAccentSpring = new THREE.Color(0xffb8df);
  const colLeafAccentSummer = new THREE.Color(0x3ce39d);
  const colLeafAccentFall = new THREE.Color(0xe04838);
  const colLeafAccentWinter = new THREE.Color(0xe6f4ff);
  const colLeafAccentTet = new THREE.Color(0xfb7185);

  const colGroundNormal = new THREE.Color(0xffffff);
  const colGroundWinter = new THREE.Color(0xbfe3ff);

  const scratchFogWork = new THREE.Color();
  const scratchColorWorkA = new THREE.Color();
  const scratchColorWorkB = new THREE.Color();
  const scratchPosA = new THREE.Vector3();
  const scratchPosB = new THREE.Vector3();
  const scratchTgtA = new THREE.Vector3();
  const scratchTgtB = new THREE.Vector3();

  function animateWalking(rig: HoodieFigureRig, phase: number, active: boolean) {
    if (active) {
      const s = Math.sin(phase);
      rig.leftLeg.rotation.x = s * 0.5;
      rig.rightLeg.rotation.x = -s * 0.5;
      rig.leftArm.rotation.x = -s * 0.4;
      rig.rightArm.rotation.x = s * 0.4;
      rig.hips.position.y = rig.baseHipY + Math.abs(Math.cos(phase)) * 0.055;
      rig.torso.rotation.y = s * 0.075;
      rig.head.rotation.z = Math.cos(phase) * 0.04;
    } else {
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.hips.position.y = rig.baseHipY;
      rig.head.rotation.z = 0;
    }
  }

  function update(
    movieTimeSec: number,
    dt: number,
    wallElapsedSec: number,
    seasonMode: SeasonMode = 'auto',
    activeSpeakerKey: VoiceCharacterKey | null = null
  ) {
    const t = Math.max(0, Math.min(MOVIE_3D_TOTAL_DURATION, movieTimeSec));
    const activeSeason = resolveActiveSeason(t, seasonMode);

    // 0. Smoothly interpolate 5-season weights (spring / summer / fall / winter / tet)
    wSpring = THREE.MathUtils.damp(wSpring, activeSeason === 'spring' ? 1 : 0, 2.6, dt);
    wSummer = THREE.MathUtils.damp(wSummer, activeSeason === 'summer' ? 1 : 0, 2.6, dt);
    wFall = THREE.MathUtils.damp(wFall, activeSeason === 'fall' ? 1 : 0, 2.6, dt);
    wWinter = THREE.MathUtils.damp(wWinter, activeSeason === 'winter' ? 1 : 0, 2.6, dt);
    wTet = THREE.MathUtils.damp(wTet, activeSeason === 'tet' ? 1 : 0, 2.6, dt);
    const wSum = Math.max(0.0001, wSpring + wSummer + wFall + wWinter + wTet);
    const sSpr = wSpring / wSum;
    const sSum = wSummer / wSum;
    const sFal = wFall / wSum;
    const sWin = wWinter / wSum;
    const sTet = wTet / wSum;

    // 1. Seasonal Sky / Fog / Sun / Foliage / Ground Palette + Story Drama Blending
    scratchFogWork.setRGB(
      colFogSpring.r * sSpr +
        colFogSummer.r * sSum +
        colFogFall.r * sFal +
        colFogWinter.r * sWin +
        colFogTet.r * sTet,
      colFogSpring.g * sSpr +
        colFogSummer.g * sSum +
        colFogFall.g * sFal +
        colFogWinter.g * sWin +
        colFogTet.g * sTet,
      colFogSpring.b * sSpr +
        colFogSummer.b * sSum +
        colFogFall.b * sFal +
        colFogWinter.b * sWin +
        colFogTet.b * sTet
    );

    if (t >= 92 && t < 114) {
      const alertK = Math.sin(((t - 92) / 22) * Math.PI);
      scratchFogWork.lerp(colFogAlert, alertK * 0.65);
    } else if (t >= 158 && sTet < 0.25) {
      scratchFogWork.lerp(colFogNight, 0.55);
    }
    scene.fog!.color.copy(scratchFogWork);
    (scene.background as THREE.Color).copy(scratchFogWork);

    // Seasonal Sun Orb & Directional Key Light
    const seasonSunY = 30 * sSpr + 44 * sSum + 24 * sFal + 28 * sWin + 32 * sTet;
    const dawnOffset = t < 22 ? (1 - t / 22) * -8 : 0;
    sunOrb.position.set(-52 + sSum * 14, seasonSunY + dawnOffset, -84);
    sunOrbMat.color.setRGB(
      colSunSpring.r * sSpr +
        colSunSummer.r * sSum +
        colSunFall.r * sFal +
        colSunWinter.r * sWin +
        colSunTet.r * sTet,
      colSunSpring.g * sSpr +
        colSunSummer.g * sSum +
        colSunFall.g * sFal +
        colSunWinter.g * sWin +
        colSunTet.g * sTet,
      colSunSpring.b * sSpr +
        colSunSummer.b * sSum +
        colSunFall.b * sFal +
        colSunWinter.b * sWin +
        colSunTet.b * sTet
    );
    sunOrb.scale.setScalar(0.95 + sSum * 0.25 + sTet * 0.12);

    keyLight.color.setRGB(
      colKeySpring.r * sSpr +
        colKeySummer.r * sSum +
        colKeyFall.r * sFal +
        colKeyWinter.r * sWin +
        colKeyTet.r * sTet,
      colKeySpring.g * sSpr +
        colKeySummer.g * sSum +
        colKeyFall.g * sFal +
        colKeyWinter.g * sWin +
        colKeyTet.g * sTet,
      colKeySpring.b * sSpr +
        colKeySummer.b * sSum +
        colKeyFall.b * sFal +
        colKeyWinter.b * sWin +
        colKeyTet.b * sTet
    );
    const seasonKeyIntensity =
      2.25 * sSpr + 2.75 * sSum + 2.15 * sFal + 2.0 * sWin + 2.45 * sTet;
    keyLight.intensity =
      t >= 92 && t < 114
        ? seasonKeyIntensity * 0.65
        : t >= 158 && sTet < 0.25
          ? seasonKeyIntensity * 0.62
          : seasonKeyIntensity;

    // Ground Frost Tint in Winter & Seasonal Foliage Colors
    groundMat.color.copy(colGroundNormal).lerp(colGroundWinter, sWin * 0.85);
    seasonalFoliageMat.color.setRGB(
      colLeafSpring.r * sSpr +
        colLeafSummer.r * sSum +
        colLeafFall.r * sFal +
        colLeafWinter.r * sWin +
        colLeafTet.r * sTet,
      colLeafSpring.g * sSpr +
        colLeafSummer.g * sSum +
        colLeafFall.g * sFal +
        colLeafWinter.g * sWin +
        colLeafTet.g * sTet,
      colLeafSpring.b * sSpr +
        colLeafSummer.b * sSum +
        colLeafFall.b * sFal +
        colLeafWinter.b * sWin +
        colLeafTet.b * sTet
    );
    seasonalFoliageAccentMat.color.setRGB(
      colLeafAccentSpring.r * sSpr +
        colLeafAccentSummer.r * sSum +
        colLeafAccentFall.r * sFal +
        colLeafAccentWinter.r * sWin +
        colLeafAccentTet.r * sTet,
      colLeafAccentSpring.g * sSpr +
        colLeafAccentSummer.g * sSum +
        colLeafAccentFall.g * sFal +
        colLeafAccentWinter.g * sWin +
        colLeafAccentTet.g * sTet,
      colLeafAccentSpring.b * sSpr +
        colLeafAccentSummer.b * sSum +
        colLeafAccentFall.b * sFal +
        colLeafAccentWinter.b * sWin +
        colLeafAccentTet.b * sTet
    );
    seasonalFoliageMat.emissive.copy(seasonalFoliageMat.color).multiplyScalar(0.28 + sTet * 0.14);
    seasonalFoliageAccentMat.emissive
      .copy(seasonalFoliageAccentMat.color)
      .multiplyScalar(0.26 + sTet * 0.14);

    // Winter Snow Caps + Gentle Breeze Sway on Plaza Trees
    seasonalSnowCapMat.opacity = sWin * 0.92;
    for (let i = 0; i < allSnowCaps.length; i++) {
      allSnowCaps[i].visible = sWin > 0.05;
    }
    const breezeFactor = 0.025 + sFal * 0.035 + sWin * 0.02 + sTet * 0.02;
    for (let i = 0; i < plazaTrees.length; i++) {
      plazaTrees[i].rotation.z = Math.sin(wallElapsedSec * 1.4 + i * 0.9) * breezeFactor;
    }

    // Update 5-Season Weather Particle Layers & Festive Tết Decor
    updateWeatherLayer(springLayer, sSpr, dt, wallElapsedSec, 0.75);
    updateWeatherLayer(summerLayer, sSum, dt, wallElapsedSec, 0.2);
    updateWeatherLayer(fallLayer, sFal, dt, wallElapsedSec, 1.35);
    updateWeatherLayer(winterLayer, sWin, dt, wallElapsedSec, 0.95);
    updateWeatherLayer(tetLayer, sTet, dt, wallElapsedSec, 0.55);
    tetDecor.update(sTet, dt, wallElapsedSec);
    metropolis.update(dt, wallElapsedSec);
    capital.update(dt, wallElapsedSec);

    // Subtle seasonal accent for ambient cyber sparkles
    scratchColorWorkA.setHex(0x7ef7ff);
    scratchColorWorkB.setHex(0xffb8df);
    particleMat.color
      .copy(scratchColorWorkA)
      .lerp(scratchColorWorkB, sSpr * 0.65)
      .lerp(colKeyFall, sFal * 0.45)
      .lerp(colSunTet, sTet * 0.75);

    // 2. Rooftop spire & Particle drift
    spireGroup.rotation.y += dt * 0.85;
    particles.rotation.y = wallElapsedSec * 0.025;

    // 3. Flying Hover Vehicles
    for (let i = 0; i < hoverVehicles.length; i++) {
      const hv = hoverVehicles[i];
      const angle = hv.phase + wallElapsedSec * hv.speed;
      const nx = Math.cos(angle) * hv.orbitRadius;
      const nz = Math.sin(angle) * hv.orbitRadius;
      const ny = hv.baseHeight + Math.sin(wallElapsedSec * 1.6 + hv.phase) * hv.bobAmp;
      hv.group.position.set(nx, ny, nz);
      hv.group.rotation.y = hv.speed > 0 ? -angle : -angle + Math.PI;
      hv.group.rotation.z = hv.speed > 0 ? 0.14 : -0.14;
    }

    // 4. Sliding Lobby Glass Doors (Open gracefully during Scene 2 & Finale)
    const doorOpen = t >= 21 && t <= 46 ? Math.sin(Math.min(1, (t - 21) / 4) * (Math.PI / 2)) : 0;
    doorLeft.position.x = -1.22 - doorOpen * 1.9;
    doorRight.position.x = 1.22 + doorOpen * 1.9;

    // 5. PROJECT FUTURE Holographic Planet state (Cyan -> Amber Glitch -> Reborn Emerald/Cyan)
    const isGlitch = t >= 92 && t < 116;
    const isReborn = t >= 136;
    const isActivating = t >= 68 && t < 92;

    if (isGlitch) {
      planetMat.color.copy(scratchColorAmber);
      planetMat.emissive.copy(scratchColorAmber);
      innerCoreMat.color.copy(scratchColorAmber);
      innerCoreMat.emissive.copy(scratchColorAmber);
      ringMat.color.copy(scratchColorAmber);
      ringMat.emissive.copy(scratchColorAmber);
      corePointLight.color.copy(scratchColorAmber);
      corePointLight.intensity = 14 + Math.sin(wallElapsedSec * 4.5) * 4;

      // Wobble rings cleanly without strobing
      ring1.rotation.z += dt * 2.2;
      ring2.rotation.x += dt * 2.6;
      holoPlanetGroup.position.x = Math.sin(wallElapsedSec * 14) * 0.14;
      holoPlanetGroup.scale.setScalar(0.92 + Math.sin(wallElapsedSec * 5) * 0.08);
    } else {
      const targetColor = isReborn ? scratchColorEmerald : scratchColorCyan;
      planetMat.color.copy(targetColor);
      planetMat.emissive.copy(targetColor);
      innerCoreMat.color.copy(targetColor);
      innerCoreMat.emissive.copy(targetColor);
      ringMat.color.copy(targetColor);
      ringMat.emissive.copy(targetColor);
      corePointLight.color.copy(targetColor);
      corePointLight.intensity = isActivating || isReborn ? 26 : 16;

      holoPlanetGroup.position.x = 0;
      const targetScale = isActivating ? 1.38 : isReborn ? 1.45 : 1.0;
      const curScale = holoPlanetGroup.scale.x;
      const nextScale = THREE.MathUtils.damp(curScale, targetScale, 3.5, dt);
      holoPlanetGroup.scale.setScalar(nextScale);
    }

    planetSphere.rotation.y += dt * (isActivating ? 1.35 : 0.48);
    innerCore.rotation.y -= dt * 0.9;
    ring1.rotation.z += dt * 0.7;
    ring2.rotation.x += dt * 0.55;
    ring3.rotation.y += dt * 0.65;
    beamMat.opacity = isActivating || (t >= 136 && t < 158) ? 0.24 : 0.0;

    // 6. Articulated Character Animations per Act
    if (t >= 22 && t < 44) {
      // Scene 2: Gia Linh & Crew1 walk through the open lobby doors
      const walkProgress = Math.min(1, (t - 22) / 14);
      giaLinh.root.position.set(-1.3, 0.7, 15.5 - walkProgress * 12);
      crew1.root.position.set(1.5, 0.7, 16.5 - walkProgress * 12.5);
      giaLinh.root.rotation.y = Math.PI;
      crew1.root.rotation.y = Math.PI;
      const walking = walkProgress < 0.98;
      animateWalking(giaLinh, wallElapsedSec * 5.8, walking);
      animateWalking(crew1, wallElapsedSec * 5.8 + 1.2, walking);
      if (!walking) {
        giaLinh.rightArm.rotation.x = -0.85;
      }
    } else if (t >= 44 && t < 68) {
      // Scene 3: Boardroom conversation around Holographic Globe
      chairman.root.position.set(-3.2, 10.3, -2.0);
      chairman.root.rotation.y = 0.65;
      director.root.position.set(3.2, 10.3, 2.0);
      director.root.rotation.y = -2.45;
      animateWalking(chairman, 0, false);
      animateWalking(director, 0, false);
      chairman.rightArm.rotation.x = -0.55 + Math.sin(wallElapsedSec * 2.2) * 0.28;
      chairman.head.rotation.y = Math.sin(wallElapsedSec * 1.1) * 0.14;
      director.leftArm.rotation.x = -0.45 + Math.cos(wallElapsedSec * 2.0) * 0.22;
      director.head.rotation.y = -Math.sin(wallElapsedSec * 1.3) * 0.12;
    } else if (t >= 68 && t < 136) {
      // Scenes 4-6: Gia Linh, Director, Chairman & Crew collaborate around AI core
      giaLinh.root.position.set(-3.1, 10.3, 2.5);
      giaLinh.root.rotation.y = 2.4;
      animateWalking(giaLinh, 0, false);
      giaLinh.rightArm.rotation.x = -1.05 + Math.sin(wallElapsedSec * 3.0) * 0.25;
      giaLinh.leftArm.rotation.x = -0.75 + Math.cos(wallElapsedSec * 2.6) * 0.2;

      director.root.position.set(3.2, 10.3, -1.8);
      director.root.rotation.y = -1.1;
      animateWalking(director, 0, false);
      director.rightArm.rotation.x = -0.6 + Math.sin(wallElapsedSec * 2.4) * 0.3;

      chairman.root.position.set(0, 10.3, -3.9);
      chairman.root.rotation.y = 0;
      animateWalking(chairman, 0, false);
      chairman.rightArm.rotation.x = isGlitch ? -0.35 : -0.85;

      crew1.root.position.set(2.9, 10.3, 2.7);
      crew1.root.rotation.y = -2.4;
      animateWalking(crew1, 0, false);
      crew1.leftArm.rotation.x = -0.55 + Math.sin(wallElapsedSec * 2.8) * 0.2;

      crew2.root.position.set(-3.4, 10.3, -2.5);
      crew2.root.rotation.y = 0.8;
      crew2.rightArm.rotation.x = -0.65 + Math.cos(wallElapsedSec * 2.5) * 0.25;
    }

    // 6b. Cute Eye Blinking & NEXUS AI Mascot Fairy Hovering
    for (let i = 0; i < allCharacters.length; i++) {
      const ch = allCharacters[i];
      const blinkCycle = (wallElapsedSec + ch.blinkOffset) % 3.6;
      ch.eyesGroup.scale.y = blinkCycle > 3.45 ? 0.12 : 1.0;
    }
    if (t < 44) {
      aiMascot.position.set(
        giaLinh.root.position.x - 1.15,
        2.35 + Math.sin(wallElapsedSec * 3.2) * 0.22,
        giaLinh.root.position.z + 0.65
      );
      aiMascot.rotation.y = Math.sin(wallElapsedSec * 1.4) * 0.35;
    } else if (t < 158) {
      aiMascot.position.set(
        Math.cos(wallElapsedSec * 0.9) * 3.6,
        14.8 + Math.sin(wallElapsedSec * 3.0) * 0.35,
        Math.sin(wallElapsedSec * 0.9) * 3.6
      );
      aiMascot.rotation.y = -wallElapsedSec * 0.9;
    } else {
      aiMascot.position.set(
        24 + Math.cos(wallElapsedSec * 1.2) * 5.2,
        4.4 + Math.sin(wallElapsedSec * 3.5) * 0.32,
        12 + Math.sin(wallElapsedSec * 1.2) * 3.8
      );
      aiMascot.rotation.y = Math.sin(wallElapsedSec * 2) * 0.4;
    }
    mascotGlowMat.color.copy(isGlitch ? scratchColorAmber : scratchColorCyan);
    mascotGlowMat.emissive.copy(isGlitch ? scratchColorAmber : scratchColorCyan);

    // 6c. Expressive Speaking Bounce & Glowing 3D Voice Halo on Active Speaker!
    if (activeSpeakerKey && activeSpeakerKey !== 'narrator') {
      const talkBounce = Math.abs(Math.sin(wallElapsedSec * 14.5)) * 0.085;
      const talkNod = Math.sin(wallElapsedSec * 11.5) * 0.12;
      const targetPos = scratchPosA;
      let yOffset = 0.08;

      if (activeSpeakerKey === 'chairman') {
        chairman.head.rotation.x = talkNod;
        chairman.hips.position.y = chairman.baseHipY + talkBounce;
        chairman.rightArm.rotation.x = -0.68 + Math.sin(wallElapsedSec * 8.5) * 0.28;
        targetPos.copy(chairman.root.position);
      } else if (activeSpeakerKey === 'director') {
        director.head.rotation.x = talkNod;
        director.hips.position.y = director.baseHipY + talkBounce;
        director.leftArm.rotation.x = -0.62 + Math.cos(wallElapsedSec * 8.5) * 0.26;
        targetPos.copy(director.root.position);
      } else if (activeSpeakerKey === 'gia_linh') {
        giaLinh.head.rotation.x = talkNod;
        giaLinh.hips.position.y = giaLinh.baseHipY + talkBounce;
        giaLinh.rightArm.rotation.x = -0.95 + Math.sin(wallElapsedSec * 9.5) * 0.28;
        targetPos.copy(giaLinh.root.position);
      } else {
        // NEXUS AI fairy bot pulses brightly & hovers excitedly while speaking
        aiMascot.scale.setScalar(1.0 + Math.abs(Math.sin(wallElapsedSec * 13)) * 0.16);
        targetPos.copy(aiMascot.position);
        yOffset = -0.58;
      }

      if (activeSpeakerKey !== 'nexus_ai') {
        aiMascot.scale.setScalar(1.0);
      }
      voiceHaloMesh.visible = true;
      voiceHaloMesh.position.set(targetPos.x, targetPos.y + yOffset, targetPos.z);
      const pulseScale = 1.0 + (wallElapsedSec * 1.45) % 0.65;
      voiceHaloMesh.scale.setScalar(pulseScale);
      voiceHaloMat.color.set(VOICE_PROFILES[activeSpeakerKey].accentHex);
      voiceHaloMat.opacity = 0.72 * (1 - ((wallElapsedSec * 1.45) % 0.65) / 0.65);
    } else {
      voiceHaloMesh.visible = false;
      aiMascot.scale.setScalar(1.0);
    }

    // 7. Reborn Floating Islands Animation (Rise smoothly in Scene 7 & remain visible in finale)
    const showIslands = t >= 134;
    for (let i = 0; i < islands.length; i++) {
      const isl = islands[i];
      isl.group.visible = showIslands;
      if (showIslands) {
        const riseK = Math.min(1, Math.max(0, (t - 134 - i * 1.4) / 6));
        const smoothK = riseK * riseK * (3 - 2 * riseK);
        const bob = Math.sin(wallElapsedSec * 1.1 + i * 1.7) * 0.55;
        isl.group.position.y = THREE.MathUtils.lerp(-14, isl.targetY, smoothK) + bob;
        isl.ring.rotation.z += dt * 0.65;
        isl.group.rotation.y = Math.sin(wallElapsedSec * 0.25 + i) * 0.14;
      }
    }

    // 8. Nexus Dance Studio Cyber Stage (Spotlights + 5 Cute Bouncy Chibi 3D Dancers!)
    const danceSpeed = t >= 158 ? 6.4 : 2.6;
    spotPivotL.rotation.z = Math.sin(wallElapsedSec * 1.4) * 0.48;
    spotPivotL.rotation.x = Math.cos(wallElapsedSec * 0.9) * 0.22;
    spotPivotR.rotation.z = -Math.sin(wallElapsedSec * 1.4) * 0.48;
    spotPivotR.rotation.x = -Math.cos(wallElapsedSec * 0.9) * 0.22;
    stagePointLight.color.copy(
      Math.floor(wallElapsedSec * 0.6) % 2 === 0 ? scratchColorPurple : scratchColorCyan
    );
    stagePointLight.intensity = t >= 158 ? 28 : 14;

    for (let i = 0; i < dancers.length; i++) {
      const d = dancers[i];
      const ph = wallElapsedSec * danceSpeed + (i % 2 === 0 ? 0 : 0.35);
      const bounce = Math.abs(Math.sin(ph)) * 0.14;
      d.hips.position.y = d.baseHipY + bounce;
      d.hips.position.x = Math.sin(ph * 0.5) * 0.22;
      d.torso.rotation.z = Math.sin(ph * 0.5) * 0.12;
      d.torso.rotation.y = Math.cos(ph * 0.5) * 0.22;
      d.head.rotation.x = Math.sin(ph * 2) * 0.08;
      d.head.rotation.z = Math.cos(ph * 0.5) * 0.09;
      d.leftArm.rotation.z = -0.35 - Math.abs(Math.sin(ph)) * 1.25;
      d.rightArm.rotation.z = 0.35 + Math.abs(Math.cos(ph)) * 1.25;
      d.leftArm.rotation.x = Math.sin(ph) * 0.55;
      d.rightArm.rotation.x = -Math.sin(ph) * 0.55;
      d.leftLeg.rotation.x = Math.sin(ph * 0.5) * 0.32;
      d.rightLeg.rotation.x = -Math.sin(ph * 0.5) * 0.32;
    }

    // 9. Autonomous Ground City Shuttles cruising the Grand Residential Ring Boulevard
    let shuttleLoopLen = 0;
    for (let w = 0; w < shuttleRoute.length; w++) {
      const nxt = shuttleRoute[(w + 1) % shuttleRoute.length];
      shuttleLoopLen += Math.hypot(nxt[0] - shuttleRoute[w][0], nxt[1] - shuttleRoute[w][1]);
    }
    for (let i = 0; i < groundShuttles.length; i++) {
      const sh = groundShuttles[i];
      let dist = (wallElapsedSec * sh.speed + sh.phase) % shuttleLoopLen;
      for (let w = 0; w < shuttleRoute.length; w++) {
        const p0 = shuttleRoute[w];
        const p1 = shuttleRoute[(w + 1) % shuttleRoute.length];
        const sdx = p1[0] - p0[0];
        const sdz = p1[1] - p0[1];
        const slen = Math.hypot(sdx, sdz);
        if (dist <= slen) {
          const f = dist / slen;
          sh.group.position.set(p0[0] + sdx * f, 0.04, p0[1] + sdz * f);
          sh.group.rotation.y = Math.atan2(sdx, sdz);
          break;
        }
        dist -= slen;
      }
    }

    // 10. 36 Diverse Living Human Citizens (Sidewalk Patrols, Neighbors & Concert Crowd)
    for (let i = 0; i < citizens.length; i++) {
      const c = citizens[i];
      const blinkCycle = (wallElapsedSec + c.blinkOffset) % 3.8;
      c.eyesGroup.scale.y = c.isCrawling ? 1.0 : blinkCycle > 3.66 ? 0.12 : 1.0;

      if (c.mode === 'patrol' && c.waypoints.length >= 2) {
        const pts = c.waypoints;
        let totalLen = 0;
        for (let w = 0; w < pts.length; w++) {
          const nxt = pts[(w + 1) % pts.length];
          totalLen += Math.hypot(nxt[0] - pts[w][0], nxt[1] - pts[w][1]);
        }
        let dist = ((wallElapsedSec * c.speed + c.phase * 4.5) % Math.max(0.1, totalLen));
        for (let w = 0; w < pts.length; w++) {
          const p0 = pts[w];
          const p1 = pts[(w + 1) % pts.length];
          const segDx = p1[0] - p0[0];
          const segDz = p1[1] - p0[1];
          const segLen = Math.max(0.01, Math.hypot(segDx, segDz));
          if (dist <= segLen) {
            const frac = dist / segLen;
            c.root.position.set(p0[0] + segDx * frac, 0, p0[1] + segDz * frac);
            c.root.rotation.y = Math.atan2(segDx, segDz);
            break;
          }
          dist -= segLen;
        }
        const walkPh = wallElapsedSec * (c.speed * 3.1) + c.phase;
        const sw = Math.sin(walkPh);
        c.leftLeg.rotation.x = sw * 0.52;
        c.rightLeg.rotation.x = -sw * 0.52;
        c.leftArm.rotation.x = -sw * 0.4;
        c.rightArm.rotation.x = sw * 0.4;
        c.hips.position.y = c.baseHipY + Math.abs(Math.cos(walkPh)) * 0.048;
        c.head.rotation.z = Math.cos(walkPh) * 0.035;
      } else if (c.mode === 'chat') {
        c.root.position.set(c.baseX, 0, c.baseZ);
        c.root.rotation.y = c.faceAngle + Math.sin(wallElapsedSec * 0.7 + c.phase) * 0.14;
        if (c.isCrawling) {
          // Cute tummy-time crawling sleepy baby gently bobbing head & rocking!
          c.head.rotation.z = Math.sin(wallElapsedSec * 1.8 + c.phase) * 0.08;
          c.hips.position.y = c.baseHipY + Math.abs(Math.sin(wallElapsedSec * 1.6 + c.phase)) * 0.015;
        } else {
          c.rightArm.rotation.x = -0.35 + Math.sin(wallElapsedSec * 2.4 + c.phase) * 0.25;
          c.leftArm.rotation.x = -0.15 + Math.cos(wallElapsedSec * 1.9 + c.phase) * 0.12;
          c.head.rotation.x = Math.sin(wallElapsedSec * 2.2 + c.phase) * 0.08;
          c.hips.position.y = c.baseHipY + Math.abs(Math.sin(wallElapsedSec * 1.5 + c.phase)) * 0.02;
        }
      } else {
        // Concert Crowd cheering & waving lightsticks!
        const cheerSpeed = t >= 158 ? 6.2 : 3.2;
        const cp = wallElapsedSec * cheerSpeed + c.phase;
        c.root.position.set(c.baseX, 0, c.baseZ);
        c.root.rotation.y = c.faceAngle;
        c.hips.position.y = c.baseHipY + Math.abs(Math.sin(cp)) * (t >= 158 ? 0.13 : 0.05);
        c.rightArm.rotation.x = -1.7 + Math.sin(cp) * 0.55;
        c.leftArm.rotation.x = -0.7 + Math.cos(cp) * 0.4;
        c.head.rotation.z = Math.sin(cp * 0.5) * 0.1;
      }
    }
  }

  function getDirectorCameraPose(
    movieTimeSec: number,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3
  ) {
    const t = Math.max(0, Math.min(MOVIE_3D_TOTAL_DURATION, movieTimeSec));
    let ch = MOVIE_3D_CHAPTERS[0];
    for (let i = 0; i < MOVIE_3D_CHAPTERS.length; i++) {
      if (t >= MOVIE_3D_CHAPTERS[i].startSec && t <= MOVIE_3D_CHAPTERS[i].endSec) {
        ch = MOVIE_3D_CHAPTERS[i];
        break;
      }
    }
    const localProgress = Math.max(
      0,
      Math.min(1, (t - ch.startSec) / Math.max(1, ch.endSec - ch.startSec))
    );

    scratchPosA.set(ch.cameraPos[0], ch.cameraPos[1], ch.cameraPos[2]);
    scratchTgtA.set(ch.cameraTarget[0], ch.cameraTarget[1], ch.cameraTarget[2]);

    // Continuous cinematic camera sweep inside each chapter (orbit / dolly / pull-back)
    if (ch.index === 0) {
      // Sweeping aerial approach over city
      scratchPosB.set(16, 14, 28);
      outPos.copy(scratchPosA).lerp(scratchPosB, localProgress);
      outTarget.copy(scratchTgtA);
    } else if (ch.index === 1) {
      // Forward dolly into glowing open atrium
      scratchPosB.set(0, 3.0, 9.5);
      outPos.copy(scratchPosA).lerp(scratchPosB, localProgress);
      outTarget.set(0, 2.5, 0);
    } else if (ch.index === 2 || ch.index === 3 || ch.index === 4 || ch.index === 5) {
      // Smooth orbital camera around boardroom & PROJECT FUTURE planet
      const baseAngle = Math.atan2(scratchPosA.z, scratchPosA.x);
      const orbitAngle = baseAngle + localProgress * 0.72;
      const radius = Math.hypot(scratchPosA.x, scratchPosA.z);
      outPos.set(
        Math.cos(orbitAngle) * radius,
        scratchPosA.y + Math.sin(localProgress * Math.PI) * 1.4,
        Math.sin(orbitAngle) * radius
      );
      outTarget.copy(scratchTgtA);
    } else if (ch.index === 6) {
      // Fly-through past reborn floating islands
      scratchPosB.set(-4, 20, 12);
      outPos.copy(scratchPosA).lerp(scratchPosB, localProgress);
      scratchTgtB.set(-16, 18, -6);
      outTarget.copy(scratchTgtA).lerp(scratchTgtB, localProgress);
    } else {
      // Chapter 8: Close dance celebration -> sweeping pull-back over night city finale
      if (localProgress < 0.65) {
        const danceK = localProgress / 0.65;
        const ang = 1.2 + danceK * 1.05;
        outPos.set(24 + Math.cos(ang) * 11, 4.8 + danceK * 1.8, 12 + Math.sin(ang) * 11);
        outTarget.set(24, 2.8, 12);
      } else {
        const endK = (localProgress - 0.65) / 0.35;
        scratchPosA.set(24 + Math.cos(2.25) * 11, 6.6, 12 + Math.sin(2.25) * 11);
        scratchPosB.set(36, 26, 48);
        outPos.copy(scratchPosA).lerp(scratchPosB, endK);
        scratchTgtA.set(24, 2.8, 12);
        scratchTgtB.set(0, 10, 0);
        outTarget.copy(scratchTgtA).lerp(scratchTgtB, endK);
      }
    }
  }

  function dispose() {
    try {
      tetDecor.dispose();
    } catch {
      // Ignore already disposed
    }
    try {
      metropolis.dispose();
    } catch {
      // Ignore already disposed
    }
    try {
      capital.dispose();
    } catch {
      // Ignore already disposed
    }
    disposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Ignore already disposed
      }
    });
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
  }

  return {
    update,
    getDirectorCameraPose,
    dispose,
  };
}
