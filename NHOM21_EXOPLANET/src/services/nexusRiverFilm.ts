import * as THREE from 'three';
import {
  GhostLights,
  createAntiqueRiverLantern,
  createPerson,
} from './nexusRiverCharacters';
import type { RiverVoiceCue } from './nexusRiverAudio';
import { type MirrorSceneDef } from './nexusMirrorFilm';

export interface RiverAtmosphereState {
  darkness: number;
  fogDensity: number;
  fogHex: number;
  moonGlow: number;
  goldenHarmony: number;
}

export interface RiverFilmController {
  setActive: (active: boolean) => void;
  update: (movieTimeSec: number, wallElapsedSec: number) => void;
  getCameraPose: (
    movieTimeSec: number,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3
  ) => void;
  getAtmosphere: (movieTimeSec: number) => RiverAtmosphereState;
  getActiveCue: (movieTimeSec: number) => RiverVoiceCue | null;
  getBlackoutOpacity: (movieTimeSec: number) => number;
  dispose: () => void;
}

export const RIVER_MOVIE_META = {
  id: 'ma-troi-ben-bo-song-03',
  title: 'Ma trơi bên bờ sông',
  duration: 420,
  scenes: [
    {
      sceneNumber: 1,
      start: 0,
      end: 45,
      name: 'Khu phố đông vui',
      crowd: 80,
      summary: 'Người dân đi lại, mua bán và trò chuyện tại khu phố Hưng Yên khi trời dần tối.',
    },
    {
      sceneNumber: 2,
      start: 45,
      end: 90,
      name: 'Lời kể của ông lão',
      crowd: 15,
      summary: 'Minh gặp ông lão bên đường nghe kể về những đốm sáng kỳ lạ bên bờ sông.',
    },
    {
      sceneNumber: 3,
      start: 90,
      end: 140,
      name: 'Ánh sáng bí ẩn',
      crowd: 0,
      summary: 'Sương mù phủ mặt sông, những đốm ma trơi xanh lơ lập lòe trôi trên mặt nước.',
    },
    {
      sceneNumber: 4,
      start: 140,
      end: 190,
      name: 'Ngôi làng xa xưa',
      crowd: 0,
      summary: 'Qua làn sương dày đặc hiện lên ngôi làng cổ mờ ảo với hàng đèn lồng vàng.',
    },
    {
      sceneNumber: 5,
      start: 190,
      end: 250,
      name: 'Người cầm đèn lồng',
      crowd: 0,
      summary: 'Một bóng người áo dài trắng cầm đèn lồng tiến lại và kể về lời hẹn xưa.',
    },
    {
      sceneNumber: 6,
      start: 250,
      end: 310,
      name: 'Bí mật chiếc đèn',
      crowd: 0,
      summary: 'Minh tìm thấy chiếc đèn cũ có mảnh giấy nhỏ, đặt dưới mái nhà và ma trơi hóa vàng.',
    },
    {
      sceneNumber: 7,
      start: 310,
      end: 365,
      name: 'Ngôi làng biến mất',
      crowd: 5,
      summary: 'Sương tan, ngôi làng cổ biến mất. Minh quay về kể lại cho ông lão bên phố.',
    },
    {
      sceneNumber: 8,
      start: 365,
      end: 420,
      name: 'Kết thúc bí ẩn',
      crowd: 0,
      summary: 'Đêm khuya nhìn ra bờ sông qua cửa sổ, một đốm sáng vàng ấm áp xuất hiện.',
    },
  ] as MirrorSceneDef[],
};

export const RIVER_CUT_POINTS = [
  0, 18, 34,
  45, 58, 72,
  90, 108, 125,
  140, 160, 176,
  190, 210, 228,
  250, 268, 286,
  310, 328, 346,
  365, 386, 400, 411,
];

export function getRiverCutIndex(t: number): number {
  let idx = 0;
  for (let i = 0; i < RIVER_CUT_POINTS.length; i++) {
    if (t >= RIVER_CUT_POINTS[i]) idx = i;
  }
  return idx;
}

export const RIVER_VOICE_CUES: RiverVoiceCue[] = [
  // Scene 1: Khu phố đông vui (0–45s)
  {
    id: 'r3-s1-1',
    startSec: 2.5,
    endSec: 11.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ miền Bắc ấm áp, kể chuyện truyền cảm như mở đầu phim điện ảnh dân gian',
    text: 'Hoàng hôn buông xuống khu phố Hưng Yên yên bình, dòng người vẫn tấp nập trò chuyện trước lúc lên đèn.',
  },
  {
    id: 'r3-s1-2',
    startSec: 18.5,
    endSec: 26.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện nhẹ nhàng, chậm rãi',
    text: 'Minh thong thả bước về nhà trên con đường quen, giữa làn gió mát thổi về từ phía bờ sông.',
  },
  {
    id: 'r3-s1-3',
    startSec: 32.0,
    endSec: 39.0,
    speaker: 'MINH',
    voice: 'Puck',
    style: 'Giọng nam thanh niên miền Bắc thân thiện, thư thái',
    text: 'Trời hôm nay mát mẻ thật, đi thêm một đoạn nữa là tới ngõ nhà mình rồi.',
  },

  // Scene 2: Lời kể của ông lão (45–90s)
  {
    id: 'r3-s2-1',
    startSec: 47.0,
    endSec: 54.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện trầm lại một chút, khơi gợi tò mò',
    text: 'Dưới mái hiên đầu ngõ, Minh bắt gặp ông lão hàng xóm đang ngồi trầm ngâm nhìn về phía triền sông.',
  },
  {
    id: 'r3-s2-2',
    startSec: 56.0,
    endSec: 63.5,
    speaker: 'ÔNG LÃO',
    voice: 'Charon',
    style: 'Giọng ông lão miền Bắc trầm ấm, hơi khàn và bí ẩn',
    text: 'Dạo này bên bờ sông thường xuất hiện những đốm sáng kỳ lạ.',
  },
  {
    id: 'r3-s2-3',
    startSec: 65.5,
    endSec: 71.5,
    speaker: 'MINH',
    voice: 'Puck',
    style: 'Giọng nam thanh niên tò mò, lễ phép',
    text: 'Đó là đèn của người đánh cá phải không ông?',
  },
  {
    id: 'r3-s2-4',
    startSec: 73.5,
    endSec: 83.0,
    speaker: 'ÔNG LÃO',
    voice: 'Charon',
    style: 'Giọng ông lão chậm rãi, xa xăm, giàu trải nghiệm',
    text: 'Ta đã sống ở đây nhiều năm, nhưng chưa từng thấy ánh đèn nào như thế.',
  },

  // Scene 3: Ánh sáng bí ẩn (90–140s)
  {
    id: 'r3-s3-1',
    startSec: 93.0,
    endSec: 103.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện nhỏ nhẹ, liêu trai, ngân vang',
    text: 'Tối hôm đó, Minh men theo rặng tre đi ra bờ sông. Sương mù giăng kín mặt nước lấp lánh ánh trăng.',
  },
  {
    id: 'r3-s3-2',
    startSec: 112.0,
    endSec: 122.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ thì thầm huyền bí',
    text: 'Chợt từ xa, những đốm ma trơi xanh lơ lập lòe trôi nhẹ trên mặt sông yên tĩnh, như đang vẫy gọi.',
  },
  {
    id: 'r3-s3-3',
    startSec: 127.0,
    endSec: 134.5,
    speaker: 'MINH',
    voice: 'Puck',
    style: 'Giọng nam thì thầm ngạc nhiên, nín thở',
    text: 'Những đốm sáng ấy… chẳng giống đèn thuyền chút nào.',
  },

  // Scene 4: Ngôi làng xa xưa (140–190s)
  {
    id: 'r3-s4-1',
    startSec: 144.0,
    endSec: 155.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện huyền ảo, kinh ngạc',
    text: 'Bỗng nhiên làn sương dày đặc dần mở ra bên kia sông, để lộ những mái ngói rêu phong của một ngôi làng cổ.',
  },
  {
    id: 'r3-s4-2',
    startSec: 162.0,
    endSec: 171.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện chậm rãi, mê hoặc',
    text: 'Hàng chục chiếc đèn lồng giấy bỗng đồng loạt thắp sáng, hắt ánh vàng mờ ảo xuống dòng nước.',
  },
  {
    id: 'r3-s4-3',
    startSec: 176.0,
    endSec: 183.0,
    speaker: 'MINH',
    voice: 'Puck',
    style: 'Giọng nam sững sờ, nhỏ giọng',
    text: 'Mình chưa từng thấy ngôi làng này.',
  },

  // Scene 5: Người cầm đèn lồng (190–250s)
  {
    id: 'r3-s5-1',
    startSec: 193.0,
    endSec: 202.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện trang nghiêm, liêu trai',
    text: 'Từ bãi đá ven sông, một bóng người trong tà áo trắng lụa mềm bước lại gần, trên tay nâng chiếc đèn lồng ấm áp.',
  },
  {
    id: 'r3-s5-2',
    startSec: 206.0,
    endSec: 215.5,
    speaker: 'NGƯỜI BÍ ẨN',
    voice: 'Zephyr',
    style: 'Giọng nữ cổ trang miền Bắc dịu dàng, vọng xa, u hoài',
    text: 'Người ở đây vẫn đang chờ một lời hẹn từ rất lâu.',
  },
  {
    id: 'r3-s5-3',
    startSec: 218.5,
    endSec: 225.0,
    speaker: 'MINH',
    voice: 'Puck',
    style: 'Giọng nam nhẹ nhàng, chân thành',
    text: 'Tôi có thể giúp gì?',
  },
  {
    id: 'r3-s5-4',
    startSec: 228.5,
    endSec: 240.0,
    speaker: 'NGƯỜI BÍ ẨN',
    voice: 'Zephyr',
    style: 'Giọng nữ cổ trang thanh thoát, khẩn thiết mà bình yên',
    text: 'Hãy tìm lại chiếc đèn bị thất lạc bên gốc tre và đặt nó về dưới mái hiên cũ.',
  },

  // Scene 6: Bí mật chiếc đèn (250–310s)
  {
    id: 'r3-s6-1',
    startSec: 253.0,
    endSec: 264.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện ấm dần lên, đầy hy vọng',
    text: 'Lần theo lời chỉ dẫn, Minh tìm thấy chiếc đèn lồng cổ bên khóm tre già, trong đó còn kẹp một mảnh giấy ố vàng.',
  },
  {
    id: 'r3-s6-2',
    startSec: 270.0,
    endSec: 281.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ xúc động, sáng ấm, điện ảnh',
    text: 'Ngay khi Minh đặt chiếc đèn ngay ngắn dưới mái nhà rêu phong, những đốm ma trơi xanh bỗng hóa thành ánh vàng dịu dàng.',
  },
  {
    id: 'r3-s6-3',
    startSec: 289.0,
    endSec: 298.0,
    speaker: 'MINH',
    voice: 'Puck',
    style: 'Giọng nam nhẹ nhõm, ấm áp',
    text: 'Mong rằng ánh đèn này sẽ đưa mọi người tìm thấy đường về bình yên.',
  },

  // Scene 7: Ngôi làng biến mất (310–365s)
  {
    id: 'r3-s7-1',
    startSec: 313.0,
    endSec: 324.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện thanh thản, hoài niệm',
    text: 'Làn sương tan dần theo cơn gió sớm. Khi Minh ngoảnh lại, ngôi làng cổ bên kia sông đã lặng lẽ biến mất.',
  },
  {
    id: 'r3-s7-2',
    startSec: 332.0,
    endSec: 342.5,
    speaker: 'MINH',
    voice: 'Puck',
    style: 'Giọng nam chân thành, vẫn còn xúc động',
    text: 'Ông ơi, cháu vừa nhìn thấy ngôi làng cổ bên bờ sông, và đặt lại chiếc đèn lồng cũ dưới mái hiên.',
  },
  {
    id: 'r3-s7-3',
    startSec: 346.5,
    endSec: 358.5,
    speaker: 'ÔNG LÃO',
    voice: 'Charon',
    style: 'Giọng ông lão miền Bắc hiền hậu, xúc động, trầm ấm',
    text: 'Chuyện đó đã xảy ra cách đây rất lâu rồi… Có lẽ đêm nay họ đã thật sự yên lòng.',
  },

  // Scene 8: Kết thúc bí ẩn (365–420s)
  {
    id: 'r3-s8-1',
    startSec: 369.0,
    endSec: 380.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện lắng đọng, êm đềm',
    text: 'Đêm đã về khuya. Trong căn phòng nhỏ, Minh mở khẽ cửa sổ gỗ nhìn về phía bờ sông tĩnh lặng.',
  },
  {
    id: 'r3-s8-2',
    startSec: 389.0,
    endSec: 398.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ thì thầm dịu dàng, ấn tượng kết phim',
    text: 'Giữa bóng tối yên bình, một đốm sáng vàng ấm áp khẽ bay lên từ mặt nước.',
  },
  {
    id: 'r3-s8-3',
    startSec: 401.0,
    endSec: 407.0,
    speaker: 'NGƯỜI BÍ ẨN',
    voice: 'Zephyr',
    style: 'Giọng nữ cổ trang thì thầm xa xăm, cảm kích, tan dần vào đêm',
    text: 'Cảm ơn cậu.',
  },
  {
    id: 'r3-s8-4',
    startSec: 408.5,
    endSec: 416.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ trầm lắng khép lại bộ phim',
    text: 'Ánh đèn lồng vàng tỏa sáng thêm một nhịp nữa, rồi tan vào sương đêm Hưng Yên.',
  },
];

// Spatial anchors isolated cleanly away from existing city buildings, Film 01 & Film 02
const ST_X = -46;
const ST_Y = 0.16;
const ST_Z = 79.4;

const RIVER_X = -102;
const RIVER_Y = 0.08;
const RIVER_Z = 104;

const BED_X = -175;
const BED_Y = 0.16;
const BED_Z = 165;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const k = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return k * k * (3 - 2 * k);
}

function createWaterRippleTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#081b2a';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * size;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(130, 200, 235, 0.22)' : 'rgba(65, 130, 170, 0.16)';
    ctx.lineWidth = 1.5 + (i % 4) * 0.7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      ctx.lineTo(x, y + Math.sin((x / size) * Math.PI * 2 + i * 1.1) * 4);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMistTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(176, 214, 236, 0.36)');
  grad.addColorStop(0.48, 'rgba(128, 176, 208, 0.18)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMoonHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 252, 235, 1)');
  grad.addColorStop(0.24, 'rgba(220, 238, 255, 0.72)');
  grad.addColorStop(0.55, 'rgba(110, 162, 215, 0.22)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBambooClump(
  heightScale: number,
  seed: number
): { group: THREE.Group; stalks: THREE.Group[] } {
  const group = new THREE.Group();
  const stalks: THREE.Group[] = [];
  const culmMat = new THREE.MeshStandardMaterial({ color: 0x3b6036, roughness: 0.72 });
  const nodeMat = new THREE.MeshStandardMaterial({ color: 0x264223, roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2e5e32,
    roughness: 0.76,
    side: THREE.DoubleSide,
  });

  const culmGeo = new THREE.CylinderGeometry(0.075, 0.1, 1.35, 8);
  const nodeGeo = new THREE.TorusGeometry(0.095, 0.016, 6, 10);
  const leafGeo = new THREE.PlaneGeometry(0.95, 0.22);

  for (let i = 0; i < 4; i++) {
    const stalk = new THREE.Group();
    const ox = Math.cos(seed + i * 1.7) * (0.28 + (i % 2) * 0.25);
    const oz = Math.sin(seed + i * 2.1) * (0.26 + (i % 2) * 0.22);
    stalk.position.set(ox, 0, oz);
    stalk.rotation.z = (i - 1.5) * 0.045;
    stalk.rotation.x = Math.sin(seed + i) * 0.04;

    const segs = 4 + (i % 2);
    for (let s = 0; s < segs; s++) {
      const seg = new THREE.Mesh(culmGeo, culmMat);
      seg.position.y = 0.65 + s * 1.28 * heightScale;
      seg.scale.set(1 - s * 0.09, heightScale, 1 - s * 0.09);
      seg.castShadow = true;
      stalk.add(seg);

      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.rotation.x = Math.PI / 2;
      node.position.y = 1.28 * (s + 1) * heightScale;
      stalk.add(node);

      if (s >= 2) {
        for (let l = 0; l < 2; l++) {
          const leaf = new THREE.Mesh(leafGeo, leafMat);
          leaf.position.set(
            (l === 0 ? 1 : -1) * 0.48,
            1.28 * (s + 0.7) * heightScale,
            Math.sin(i + l) * 0.16
          );
          leaf.rotation.z = (l === 0 ? -0.35 : 0.35) + (s % 2) * 0.15;
          leaf.rotation.y = (i * 0.9 + l * 1.6);
          stalk.add(leaf);
        }
      }
    }

    stalk.userData.phase = seed + i * 1.1;
    group.add(stalk);
    stalks.push(stalk);
  }

  return { group, stalks };
}

function createAncientHouse(
  w: number,
  h: number,
  d: number,
  isDinh = false
): { group: THREE.Group; mats: THREE.Material[]; lanternMats: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const mats: THREE.Material[] = [];
  const lanternMats: THREE.MeshStandardMaterial[] = [];

  const wallMat = new THREE.MeshStandardMaterial({
    color: isDinh ? 0x6f5a44 : 0x5c4f41,
    roughness: 0.9,
    transparent: true,
    opacity: 0,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: isDinh ? 0x3b2c25 : 0x35312c,
    roughness: 0.85,
    transparent: true,
    opacity: 0,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x302218,
    roughness: 0.82,
    transparent: true,
    opacity: 0,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffd58a,
    emissive: 0xff9f38,
    emissiveIntensity: 0,
    roughness: 0.45,
    transparent: true,
    opacity: 0,
  });
  mats.push(wallMat, roofMat, woodMat, winMat);
  lanternMats.push(winMat);

  // Foundation plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.35, d + 0.5), woodMat);
  base.position.y = 0.175;
  group.add(base);

  // Walls
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  wall.position.y = 0.35 + h / 2;
  group.add(wall);

  // Glowing front paper-lattice windows
  const winCount = isDinh ? 3 : 2;
  for (let i = 0; i < winCount; i++) {
    const ox = (i - (winCount - 1) / 2) * (w * 0.28);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.18, h * 0.46), winMat);
    win.position.set(ox, 0.35 + h * 0.5, -d / 2 - 0.02);
    win.rotation.y = Math.PI;
    group.add(win);
  }

  // Sloped traditional tiled roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.82, h * (isDinh ? 1.1 : 0.82), 4),
    roofMat
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d) * 1.18, 1, d / Math.max(w, d) * 1.18);
  roof.position.y = 0.35 + h + h * (isDinh ? 0.52 : 0.38);
  group.add(roof);

  // Subtle curved corner eave ridges
  const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 1.35, 0.16, d + 1.15), roofMat);
  eave.position.y = 0.35 + h + 0.06;
  group.add(eave);

  // Hanging porch lantern glowing warm gold
  const lMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xff9e2c,
    emissiveIntensity: 0,
    transparent: true,
    opacity: 0,
  });
  mats.push(lMat);
  lanternMats.push(lMat);
  const porchLantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lMat);
  porchLantern.scale.set(1, 1.25, 1);
  porchLantern.position.set(isDinh ? -w * 0.32 : 0, 0.35 + h - 0.25, -d / 2 - 0.36);
  group.add(porchLantern);

  return { group, mats, lanternMats };
}

export function buildRiverFilmSet(scene: THREE.Scene): RiverFilmController {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const localDisposables: Array<{ dispose: () => void }> = [];
  const waterTex = createWaterRippleTexture();
  const mistTex = createMistTexture();
  const moonHaloTex = createMoonHaloTexture();
  localDisposables.push(waterTex, mistTex, moonHaloTex);

  // =========================================================
  // 1. STREET MEETING SET (Scenes 1, 2, 7) at ST_X, ST_Z
  // =========================================================
  const streetSet = new THREE.Group();
  streetSet.position.set(ST_X, ST_Y, ST_Z);
  root.add(streetSet);

  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.8 });
  const tileRoofMat = new THREE.MeshStandardMaterial({ color: 0x45352d, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c6268, roughness: 0.86 });
  localDisposables.push(woodDarkMat, tileRoofMat, stoneMat);

  // Rustic wooden elder bench/stool & low tea table under small tiled awning
  const stool = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.46), woodDarkMat);
  stool.position.set(-0.35, 0.24, 0);
  stool.castShadow = true;
  stool.receiveShadow = true;
  streetSet.add(stool);

  const teaTable = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.54, 0.48), woodDarkMat);
  teaTable.position.set(0.55, 0.27, 0.15);
  teaTable.castShadow = true;
  streetSet.add(teaTable);

  // Ceramic teapot & cups
  const potMat = new THREE.MeshStandardMaterial({ color: 0x8b4e38, roughness: 0.45 });
  localDisposables.push(potMat);
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), potMat);
  pot.scale.set(1, 0.82, 1);
  pot.position.set(0.52, 0.61, 0.12);
  streetSet.add(pot);

  // Small rustic tiled overhang awning with two timber posts
  for (const px of [-1.45, 1.45]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 3.05, 8), woodDarkMat);
    post.position.set(px, 1.525, -0.75);
    post.castShadow = true;
    streetSet.add(post);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.18, 2.2), tileRoofMat);
  awning.position.set(0, 3.08, -0.15);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  streetSet.add(awning);

  const streetLantern = createAntiqueRiverLantern(false);
  streetLantern.group.position.set(1.15, 2.45, 0.45);
  streetSet.add(streetLantern.group);

  // =========================================================
  // 2. MOONLIT RIVERBANK & BAMBOO LANE (Scenes 3–6)
  // =========================================================
  const riverSet = new THREE.Group();
  riverSet.position.set(RIVER_X, RIVER_Y, RIVER_Z);
  root.add(riverSet);

  // Dark mossy embankment ground on near side (z < 0 in local space)
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x1d2b22, roughness: 0.94 });
  localDisposables.push(bankMat);
  const nearBank = new THREE.Mesh(new THREE.PlaneGeometry(76, 30), bankMat);
  nearBank.rotation.x = -Math.PI / 2;
  nearBank.position.set(0, 0.09, -15);
  nearBank.receiveShadow = true;
  riverSet.add(nearBank);

  // Far riverbank behind the phantom village
  const farBank = new THREE.Mesh(new THREE.PlaneGeometry(82, 26), bankMat);
  farBank.rotation.x = -Math.PI / 2;
  farBank.position.set(0, 0.09, 32);
  riverSet.add(farBank);

  // Flowing moonlit river water surface
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0a2438,
    map: waterTex,
    roughness: 0.18,
    metalness: 0.65,
    emissive: 0x081e30,
    emissiveIntensity: 0.55,
  });
  localDisposables.push(waterMat);
  const riverPlane = new THREE.Mesh(new THREE.PlaneGeometry(86, 26), waterMat);
  riverPlane.rotation.x = -Math.PI / 2;
  riverPlane.position.set(0, 0, 10.5);
  riverPlane.receiveShadow = true;
  riverSet.add(riverPlane);

  // Glowing full moon & additive atmospheric halo behind far bank
  const moonDiscMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
  localDisposables.push(moonDiscMat);
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 28), moonDiscMat);
  moonDisc.position.set(-4, 17, 46);
  riverSet.add(moonDisc);

  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: moonHaloTex,
      color: 0xb8dcff,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  moonHalo.scale.set(22, 22, 1);
  moonHalo.position.set(-4, 17, 45.2);
  riverSet.add(moonHalo);

  // Moon reflection shimmer ribbon on river water
  const moonReflectMat = new THREE.MeshBasicMaterial({
    map: moonHaloTex,
    color: 0xaad6ff,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  localDisposables.push(moonReflectMat);
  const moonReflect = new THREE.Mesh(new THREE.PlaneGeometry(11, 20), moonReflectMat);
  moonReflect.rotation.x = -Math.PI / 2;
  moonReflect.position.set(-4, 0.03, 12);
  riverSet.add(moonReflect);

  // River stepping stones where the Mysterious Woman stands
  const stonePositions: Array<[number, number, number, number]> = [
    [2.6, 0.14, 1.4, 1.2],
    [3.8, 0.09, 2.2, 0.85],
    [1.4, 0.11, 2.0, 0.72],
    [-4.5, 0.12, 0.4, 0.9],
    [-8.2, 0.1, 1.2, 0.78],
  ];
  stonePositions.forEach(([sx, sy, sz, sc]) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.95 * sc, 1.15 * sc, 0.36, 9), stoneMat);
    st.position.set(sx, sy, sz);
    st.scale.set(1.25, 0.8, 0.95);
    st.receiveShadow = true;
    riverSet.add(st);
  });

  // Lily pads & swaying marsh reeds along bank
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x264d2b, roughness: 0.72 });
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x355c33, roughness: 0.82 });
  localDisposables.push(lilyMat, reedMat);
  for (let i = 0; i < 16; i++) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.32 + (i % 3) * 0.12, 12, 0.25, Math.PI * 1.85), lilyMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(-14 + i * 2.1, 0.025, 1.2 + (i % 4) * 1.8);
    riverSet.add(pad);
  }
  const reedStalks: THREE.Mesh[] = [];
  for (let i = 0; i < 28; i++) {
    const rx = -16 + i * 1.22 + (Math.sin(i * 3.1) * 0.4);
    const rz = -0.3 + Math.cos(i * 2.4) * 0.75;
    const h = 0.85 + (i % 4) * 0.28;
    const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, h, 5), reedMat);
    reed.position.set(rx, h / 2, rz);
    reed.userData.phase = i * 0.65;
    riverSet.add(reed);
    reedStalks.push(reed);
  }

  // Rustic wooden footbridge off to the left
  const bridge = new THREE.Group();
  bridge.position.set(-13.5, 0.12, 4.0);
  for (let i = 0; i < 10; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.56), woodDarkMat);
    plank.position.set(0, Math.sin((i / 9) * Math.PI) * 0.55, i * 0.7 - 3.0);
    bridge.add(plank);
  }
  for (const sx of [-1.02, 1.02]) {
    for (let i = 0; i < 4; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 6), woodDarkMat);
      post.position.set(sx, 0.55 + (i === 1 || i === 2 ? 0.35 : 0), i * 2.1 - 3.0);
      bridge.add(post);
    }
  }
  riverSet.add(bridge);

  // Overhanging swaying bamboo groves framing riverbank
  const allBambooStalks: THREE.Group[] = [];
  const bambooSpecs: Array<[number, number, number, number]> = [
    [-9.5, -2.5, 1.15, 0.2],
    [-6.0, -4.8, 1.0, 1.4],
    [7.2, -2.8, 1.18, 2.3],
    [10.8, -5.0, 1.02, 3.6],
    [-16.5, -4.2, 1.25, 4.8],
    [14.2, -3.6, 1.1, 5.5],
  ];
  bambooSpecs.forEach(([bx, bz, sc, seed]) => {
    const { group, stalks } = createBambooClump(sc, seed);
    group.position.set(bx, 0.08, bz);
    riverSet.add(group);
    allBambooStalks.push(...stalks);
  });

  // Mossy tiled roadside shrine/eave where Minh places the discovered old lantern (t >= 270s)
  const shrine = new THREE.Group();
  shrine.position.set(-4.8, 0.1, -3.5);
  const shrineBase = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 1.1), stoneMat);
  shrineBase.position.y = 0.275;
  shrine.add(shrineBase);
  for (const px of [-0.68, 0.68]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.65, 6), woodDarkMat);
    p.position.set(px, 1.35, -0.35);
    shrine.add(p);
  }
  const shrineRoof = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.16, 1.45), tileRoofMat);
  shrineRoof.position.set(0, 2.18, 0);
  shrineRoof.rotation.x = 0.18;
  shrine.add(shrineRoof);
  riverSet.add(shrine);

  // Discovered antique lantern with paper note
  const foundLantern = createAntiqueRiverLantern(true);
  foundLantern.group.position.set(-6.0, 0.22, -2.55); // under bamboo first
  riverSet.add(foundLantern.group);

  // Multi-layered drifting river mist planes
  const mistPlanes: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const mMat = new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    localDisposables.push(mMat);
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(18 + (i % 3) * 6, 4.6), mMat);
    mp.position.set(-18 + i * 5.2, 1.2 + (i % 3) * 0.55, 4.5 + (i % 4) * 3.8);
    mp.userData.baseX = mp.position.x;
    mp.userData.phase = i * 1.1;
    riverSet.add(mp);
    mistPlanes.push(mp);
  }

  // =========================================================
  // 3. PHANTOM ANCIENT NORTHERN VILLAGE ACROSS RIVER
  // =========================================================
  const villageGroup = new THREE.Group();
  villageGroup.position.set(0, 0.08, 22.5);
  riverSet.add(villageGroup);

  const villageMats: THREE.Material[] = [];
  const villageLanternMats: THREE.MeshStandardMaterial[] = [];
  const houseSpecs: Array<[number, number, number, number, number, boolean]> = [
    [0, 0, 7.2, 3.2, 4.6, true],   // Central curved-roof Đình
    [-9.5, 1.2, 4.6, 2.3, 3.6, false],
    [-16.2, 2.4, 4.2, 2.1, 3.4, false],
    [9.4, 1.4, 4.8, 2.3, 3.6, false],
    [16.0, 2.6, 4.1, 2.0, 3.2, false],
  ];
  houseSpecs.forEach(([hx, hz, w, h, d, isDinh]) => {
    const built = createAncientHouse(w, h, d, isDinh);
    built.group.position.set(hx, 0, hz);
    villageGroup.add(built.group);
    villageMats.push(...built.mats);
    villageLanternMats.push(...built.lanternMats);
  });

  // =========================================================
  // 4. GHOST LIGHTS (MA TRƠI) WITH BLOOM HALOS & REFLECTIONS
  // =========================================================
  const riverGhostLights = new GhostLights(
    scene,
    [
      { x: RIVER_X - 5.2, y: RIVER_Y + 1.15, z: RIVER_Z + 5.8 },
      { x: RIVER_X - 1.2, y: RIVER_Y + 1.55, z: RIVER_Z + 8.6 },
      { x: RIVER_X + 3.8, y: RIVER_Y + 1.35, z: RIVER_Z + 6.9 },
      { x: RIVER_X + 7.6, y: RIVER_Y + 1.85, z: RIVER_Z + 11.4 },
      { x: RIVER_X - 8.4, y: RIVER_Y + 1.45, z: RIVER_Z + 10.6 },
    ],
    RIVER_Y
  );
  // Keep inside root visibility control
  root.add(riverGhostLights.group);

  // Single final golden ma trơi orb outside Minh's bedroom window (Scene 8)
  const bedroomGhostLight = new GhostLights(
    scene,
    [{ x: BED_X + 0.3, y: BED_Y + 1.95, z: BED_Z - 7.8 }],
    BED_Y
  );
  root.add(bedroomGhostLight.group);

  // =========================================================
  // 5. MINH'S BEDROOM INTERIOR (Scene 8, t >= 365s)
  // =========================================================
  const bedSet = new THREE.Group();
  bedSet.position.set(BED_X, BED_Y, BED_Z);
  root.add(bedSet);

  const bedFloorMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.78 });
  const bedWallMat = new THREE.MeshStandardMaterial({ color: 0x2a262c, roughness: 0.9 });
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0x3c5f80, roughness: 0.88 });
  const bedLampMat = new THREE.MeshStandardMaterial({
    color: 0xffdf9e,
    emissive: 0xffaa44,
    emissiveIntensity: 1.5,
  });
  localDisposables.push(bedFloorMat, bedWallMat, blanketMat, bedLampMat);

  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 6.4), bedFloorMat);
  bedFloor.position.y = -0.1;
  bedSet.add(bedFloor);

  // Back wall behind Minh (z = +3.1) & side walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 0.25), bedWallMat);
  backWall.position.set(0, 1.8, 3.1);
  bedSet.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.6, 6.4), bedWallMat);
  leftWall.position.set(-3.55, 1.8, 0);
  bedSet.add(leftWall);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.6, 6.4), bedWallMat);
  rightWall.position.set(3.55, 1.8, 0);
  bedSet.add(rightWall);

  // Front window wall (z = -3.1) split cleanly around wooden window opening
  const winLower = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.1, 0.25), bedWallMat);
  winLower.position.set(0, 0.55, -3.1);
  bedSet.add(winLower);
  const winUpper = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.85, 0.25), bedWallMat);
  winUpper.position.set(0, 3.18, -3.1);
  bedSet.add(winUpper);
  const winLeft = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.65, 0.25), bedWallMat);
  winLeft.position.set(-2.45, 1.92, -3.1);
  bedSet.add(winLeft);
  const winRight = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.65, 0.25), bedWallMat);
  winRight.position.set(2.45, 1.92, -3.1);
  bedSet.add(winRight);

  // Open wooden window frame & shutters
  const sill = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.1, 0.42), woodDarkMat);
  sill.position.set(0, 1.1, -3.08);
  bedSet.add(sill);
  const shutterL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.6, 0.08), woodDarkMat);
  shutterL.position.set(-1.42, 1.92, -3.28);
  shutterL.rotation.y = 0.72;
  bedSet.add(shutterL);
  const shutterR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.6, 0.08), woodDarkMat);
  shutterR.position.set(1.42, 1.92, -3.28);
  shutterR.rotation.y = -0.72;
  bedSet.add(shutterR);

  // Moonlit exterior river backdrop beyond bedroom window
  const extRiver = new THREE.Mesh(new THREE.PlaneGeometry(36, 18), waterMat);
  extRiver.rotation.x = -Math.PI / 2;
  extRiver.position.set(0, 0.0, -13.5);
  bedSet.add(extRiver);
  const extMoon = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), moonDiscMat);
  extMoon.position.set(-4.2, 6.8, -22);
  bedSet.add(extMoon);

  // Bed & desk inside bedroom
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 2.5), woodDarkMat);
  bedFrame.position.set(-2.2, 0.24, 1.2);
  bedSet.add(bedFrame);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 1.85), blanketMat);
  blanket.position.set(-2.2, 0.56, 1.45);
  bedSet.add(blanket);

  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.74, 0.8), woodDarkMat);
  desk.position.set(2.1, 0.37, -1.6);
  bedSet.add(desk);
  const deskLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bedLampMat);
  deskLamp.position.set(2.25, 0.96, -1.55);
  bedSet.add(deskLamp);
  const deskLight = new THREE.PointLight(0xffb45c, 2.2, 8.5, 2);
  deskLight.position.set(2.25, 1.15, -1.55);
  bedSet.add(deskLight);

  // =========================================================
  // 6. MAIN 3D CHARACTERS (Minh, Ông lão, Người bí ẩn)
  // =========================================================
  const minh = createPerson({ role: 'minh', scale: 1.02 });
  root.add(minh);

  const oldMan = createPerson({ role: 'old_man', scale: 0.98 });
  root.add(oldMan);

  const mysteriousWoman = createPerson({ role: 'mysterious_woman', scale: 1.0 });
  const spiritLantern = createAntiqueRiverLantern(false);
  spiritLantern.group.position.set(0, -0.22, 0.14);
  if (mysteriousWoman.userData.lanternMount) {
    mysteriousWoman.userData.lanternMount.add(spiritLantern.group);
  }
  root.add(mysteriousWoman);

  // Helper to check if a speaker is currently talking
  function getActiveCue(t: number): RiverVoiceCue | null {
    return (
      RIVER_VOICE_CUES.find((c) => t >= c.startSec && t <= c.endSec) ?? null
    );
  }

  function update(t: number, wallElapsed: number): void {
    const cue = getActiveCue(t);
    const minhSpeaking = cue?.speaker === 'MINH';
    const oldManSpeaking = cue?.speaker === 'ÔNG LÃO';
    const womanSpeaking = cue?.speaker === 'NGƯỜI BÍ ẨN';

    // Scroll water ripple texture smoothly
    waterTex.offset.x = (wallElapsed * 0.028) % 1;
    waterTex.offset.y = Math.sin(wallElapsed * 0.25) * 0.04;

    // Gentle sway on bamboo groves & marsh reeds
    for (let i = 0; i < allBambooStalks.length; i++) {
      const s = allBambooStalks[i];
      const ph = (s.userData.phase as number) || 0;
      s.rotation.z = Math.sin(wallElapsed * 0.72 + ph) * 0.032;
    }
    for (let i = 0; i < reedStalks.length; i++) {
      const r = reedStalks[i];
      const ph = (r.userData.phase as number) || 0;
      r.rotation.x = Math.sin(wallElapsed * 1.15 + ph) * 0.08;
    }

    // Drifting mist planes
    const mistStrength =
      t < 90 ? 0.08 : t < 140 ? 0.36 : t < 250 ? 0.56 : t < 310 ? 0.42 : t < 365 ? 0.14 : 0.26;
    for (let i = 0; i < mistPlanes.length; i++) {
      const mp = mistPlanes[i];
      const ph = (mp.userData.phase as number) || 0;
      mp.position.x = (mp.userData.baseX as number) + Math.sin(wallElapsed * 0.16 + ph) * 2.2;
      (mp.material as THREE.MeshBasicMaterial).opacity = mistStrength * (0.65 + Math.sin(wallElapsed * 0.45 + ph) * 0.25);
    }

    // Street lantern flicker
    streetLantern.flameLight.intensity = 2.0 + Math.sin(wallElapsed * 6.4) * 0.25;
    spiritLantern.flameLight.intensity = 2.5 + Math.sin(wallElapsed * 5.2) * 0.28;

    // Ancient village fade-in (140–190s) & fade-out (310–330s)
    const villageFade =
      t < 138 ? 0 : t < 165 ? smoothstep(138, 165, t) : t < 310 ? 1 : 1 - smoothstep(310, 328, t);
    villageGroup.visible = villageFade > 0.01;
    if (villageGroup.visible) {
      for (let i = 0; i < villageMats.length; i++) {
        (villageMats[i] as THREE.MeshStandardMaterial).opacity = villageFade;
      }
      const lanternIgnite = t < 155 ? 0 : smoothstep(155, 174, t);
      for (let i = 0; i < villageLanternMats.length; i++) {
        villageLanternMats[i].emissiveIntensity = villageFade * lanternIgnite * (1.8 + Math.sin(wallElapsed * 3.5 + i) * 0.22);
      }
    }

    // Discovered old lantern placement: bamboo -> Minh hand -> beneath mossy tiled shrine
    if (t < 262) {
      foundLantern.group.position.set(-6.0, 0.22, -2.55);
      foundLantern.flameLight.intensity = 0.8 + Math.sin(wallElapsed * 4) * 0.18;
    } else if (t < 270) {
      const k = smoothstep(262, 270, t);
      foundLantern.group.position.set(
        THREE.MathUtils.lerp(-6.0, -4.8, k),
        THREE.MathUtils.lerp(0.22, 0.65 + Math.sin(k * Math.PI) * 0.45, k),
        THREE.MathUtils.lerp(-2.55, -3.4, k)
      );
      foundLantern.flameLight.intensity = 2.0;
    } else {
      foundLantern.group.position.set(-4.8, 0.57, -3.4);
      foundLantern.flameLight.intensity = 3.2 + Math.sin(wallElapsed * 4.5) * 0.35;
    }
    if (foundLantern.noteMesh) {
      foundLantern.noteMesh.visible = t >= 250 && t < 310;
    }

    // GhostLights cyan -> warm gold harmony transition at t >= 270s
    const showRiverWisps = t >= 90 && t < 322;
    const goldenBlend = t < 270 ? 0 : smoothstep(270, 294, t);
    riverGhostLights.update(wallElapsed, showRiverWisps, goldenBlend, -1);

    // Final single golden orb outside Minh's bedroom window at t = 394–420s
    const showBedWisp = t >= 394 && t <= 420;
    bedroomGhostLight.update(wallElapsed, showBedWisp, 1.0, 0);

    // =========================================================
    // CHARACTER CHOREOGRAPHY ACROSS ALL 8 SCENES
    // =========================================================
    bedSet.visible = t >= 364;
    streetSet.visible = t < 92 || (t >= 325 && t < 366);
    riverSet.visible = t >= 88 && t < 366;

    if (t < 45) {
      // Scene 1: Minh walks home along Hưng Yên street
      const k = t / 45;
      minh.visible = true;
      minh.position.set(ST_X + 18 - k * 14.5, ST_Y, ST_Z + 1.15);
      minh.rotation.y = -Math.PI / 2;
      minh.userData.animate(wallElapsed, true, minhSpeaking);
      oldMan.visible = true;
      oldMan.position.set(ST_X - 0.35, ST_Y, ST_Z + 0.05);
      oldMan.rotation.y = 0.25;
      oldMan.userData.animate(wallElapsed, false, false, { sit: true });
      mysteriousWoman.visible = false;
    } else if (t < 90) {
      // Scene 2: Minh meets Ông lão sitting by street awning
      const walkK = Math.min(1, (t - 45) / 6);
      minh.visible = true;
      minh.position.set(ST_X + 3.5 - walkK * 2.15, ST_Y, ST_Z + 1.1);
      minh.rotation.y = -Math.PI * 0.62;
      minh.userData.animate(wallElapsed, walkK < 1, minhSpeaking, {
        headYaw: 0.12,
        armRightRaise: minhSpeaking ? 0.45 : 0.08,
      });
      oldMan.visible = true;
      oldMan.position.set(ST_X - 0.35, ST_Y, ST_Z + 0.05);
      oldMan.rotation.y = 0.58;
      oldMan.userData.animate(wallElapsed, false, oldManSpeaking, {
        sit: true,
        armRightRaise: oldManSpeaking ? 0.52 : 0.05,
        headYaw: 0.1,
      });
      mysteriousWoman.visible = false;
    } else if (t < 140) {
      // Scene 3: Minh walks out along bamboo riverbank watching cyan ma trơi
      const k = Math.min(1, (t - 90) / 28);
      minh.visible = true;
      minh.position.set(RIVER_X - 2.2 + k * 1.4, RIVER_Y + 0.1, RIVER_Z - 6.2 + k * 4.4);
      minh.rotation.y = 0.22;
      minh.userData.animate(wallElapsed, k < 1, minhSpeaking, { headYaw: Math.sin(wallElapsed * 0.5) * 0.2 });
      oldMan.visible = false;
      mysteriousWoman.visible = false;
    } else if (t < 190) {
      // Scene 4: Ancient village rises across misty river; Minh gazes in awe
      minh.visible = true;
      minh.position.set(RIVER_X - 0.8, RIVER_Y + 0.1, RIVER_Z - 1.8);
      minh.rotation.y = 0.14;
      minh.userData.animate(wallElapsed, false, minhSpeaking, {
        headTilt: -0.05,
        armRightRaise: minhSpeaking ? 0.32 : 0,
      });
      oldMan.visible = false;
      mysteriousWoman.visible = false;
    } else if (t < 250) {
      // Scene 5: Mysterious Woman in ivory robe with lantern stands on river stones
      minh.visible = true;
      minh.position.set(RIVER_X - 0.6, RIVER_Y + 0.1, RIVER_Z - 1.6);
      minh.rotation.y = 0.72;
      minh.userData.animate(wallElapsed, false, minhSpeaking, {
        armRightRaise: minhSpeaking ? 0.38 : 0.05,
      });
      oldMan.visible = false;
      mysteriousWoman.visible = true;
      const emerge = Math.min(1, (t - 190) / 8);
      mysteriousWoman.position.set(
        RIVER_X + 3.8 - emerge * 1.2,
        RIVER_Y + 0.28,
        RIVER_Z + 2.8 - emerge * 1.4
      );
      mysteriousWoman.rotation.y = -2.15;
      mysteriousWoman.userData.animate(wallElapsed, emerge < 1, womanSpeaking, {
        armRightRaise: 0.62,
        headTilt: womanSpeaking ? 0.04 : 0,
      });
    } else if (t < 310) {
      // Scene 6: Minh finds old lantern under bamboo & places it beneath mossy shrine
      const k1 = smoothstep(250, 261, t);
      const k2 = smoothstep(262, 270, t);
      minh.visible = true;
      if (t < 262) {
        minh.position.set(
          THREE.MathUtils.lerp(RIVER_X - 0.6, RIVER_X - 5.9, k1),
          RIVER_Y + 0.1,
          THREE.MathUtils.lerp(RIVER_Z - 1.6, RIVER_Z - 2.35, k1)
        );
        minh.rotation.y = -Math.PI * 0.65;
        minh.userData.animate(wallElapsed, k1 < 0.98, false, {
          leanForward: k1 > 0.85 ? 0.28 : 0,
          armRightRaise: k1 > 0.8 ? 0.35 : 0,
        });
      } else if (t < 270) {
        minh.position.set(
          THREE.MathUtils.lerp(RIVER_X - 5.9, RIVER_X - 4.8, k2),
          RIVER_Y + 0.1,
          THREE.MathUtils.lerp(RIVER_Z - 2.35, RIVER_Z - 2.8, k2)
        );
        minh.rotation.y = Math.PI;
        minh.userData.animate(wallElapsed, k2 < 0.92, false, {
          armRightRaise: 0.48,
          leanForward: 0.16,
        });
      } else {
        minh.position.set(RIVER_X - 4.2, RIVER_Y + 0.1, RIVER_Z - 1.6);
        minh.rotation.y = 0.28;
        minh.userData.animate(wallElapsed, false, minhSpeaking, {
          armRightRaise: minhSpeaking ? 0.3 : 0.05,
        });
      }
      oldMan.visible = false;
      mysteriousWoman.visible = t < 292;
      if (mysteriousWoman.visible) {
        mysteriousWoman.position.set(RIVER_X + 2.6, RIVER_Y + 0.28, RIVER_Z + 1.4);
        mysteriousWoman.rotation.y = -2.15;
        mysteriousWoman.userData.animate(wallElapsed, false, false, { armRightRaise: 0.62 });
      }
    } else if (t < 365) {
      // Scene 7: Village vanishes (310–328s), then Minh tells Ông lão back on street
      oldMan.visible = t >= 326;
      mysteriousWoman.visible = false;
      minh.visible = true;
      if (t < 326) {
        minh.position.set(RIVER_X - 3.6, RIVER_Y + 0.1, RIVER_Z - 1.5);
        minh.rotation.y = 0.1;
        minh.userData.animate(wallElapsed, false, false);
      } else {
        minh.position.set(ST_X + 1.35, ST_Y, ST_Z + 1.05);
        minh.rotation.y = -Math.PI * 0.62;
        minh.userData.animate(wallElapsed, false, minhSpeaking, {
          armRightRaise: minhSpeaking ? 0.45 : 0.08,
        });
        oldMan.position.set(ST_X - 0.35, ST_Y, ST_Z + 0.05);
        oldMan.rotation.y = 0.58;
        oldMan.userData.animate(wallElapsed, false, oldManSpeaking, {
          sit: true,
          armRightRaise: oldManSpeaking ? 0.48 : 0.05,
        });
      }
    } else {
      // Scene 8: Minh inside bedroom looking out wooden window at final golden ma trơi
      oldMan.visible = false;
      mysteriousWoman.visible = false;
      minh.visible = true;
      const walkToWin = smoothstep(365, 376, t);
      minh.position.set(
        BED_X + THREE.MathUtils.lerp(-0.9, 0.0, walkToWin),
        BED_Y,
        BED_Z + THREE.MathUtils.lerp(0.8, -2.05, walkToWin)
      );
      minh.rotation.y = Math.PI; // facing out through window (-Z)
      minh.userData.animate(wallElapsed, walkToWin < 0.98, false, {
        headTilt: t >= 394 ? -0.04 : 0,
      });
    }
  }

  function getCameraPose(t: number, outPos: THREE.Vector3, outTarget: THREE.Vector3): void {
    if (t < 45) {
      // Scene 1: Wide twilight Hưng Yên street following Minh
      const k = t / 45;
      outPos.set(ST_X + 20 - k * 11, ST_Y + 4.8 - k * 1.4, ST_Z + 11.5 - k * 2.5);
      outTarget.set(ST_X + 12 - k * 11, ST_Y + 1.5, ST_Z + 0.8);
    } else if (t < 90) {
      // Scene 2: Intimate street two-shot (Minh & Ông lão)
      if (t < 64) {
        const k = (t - 45) / 19;
        outPos.set(ST_X + 4.2 - k * 0.6, ST_Y + 1.9, ST_Z + 4.8 - k * 0.5);
        outTarget.set(ST_X + 0.35, ST_Y + 1.32, ST_Z + 0.45);
      } else {
        const k = (t - 64) / 26;
        outPos.set(ST_X - 2.4 + k * 0.8, ST_Y + 1.85, ST_Z + 4.4);
        outTarget.set(ST_X + 0.5, ST_Y + 1.42, ST_Z + 0.65);
      }
    } else if (t < 140) {
      // Scene 3: Bamboo path opening onto glowing moonlit river & cyan wisps
      const k = (t - 90) / 50;
      outPos.set(RIVER_X - 7.8 + k * 5.2, RIVER_Y + 2.8 - k * 0.55, RIVER_Z - 9.2 + k * 4.5);
      outTarget.set(RIVER_X + 1.0, RIVER_Y + 1.35, RIVER_Z + 8.0);
    } else if (t < 190) {
      // Scene 4: Wide awe-inspiring shot across river as ancient village rises
      const k = (t - 140) / 50;
      outPos.set(RIVER_X - 5.2 + k * 7.8, RIVER_Y + 2.9 + k * 0.9, RIVER_Z - 6.8 + k * 1.4);
      outTarget.set(RIVER_X + 0.2, RIVER_Y + 2.6, RIVER_Z + 22.0);
    } else if (t < 250) {
      // Scene 5: Cinematic river stone encounter with Mysterious Woman
      if (t < 216) {
        const k = (t - 190) / 26;
        outPos.set(RIVER_X - 3.6 + k * 1.5, RIVER_Y + 2.05, RIVER_Z - 4.4 + k * 1.1);
        outTarget.set(RIVER_X + 2.2, RIVER_Y + 1.55, RIVER_Z + 1.2);
      } else {
        const k = (t - 216) / 34;
        outPos.set(RIVER_X + 4.4 - k * 0.8, RIVER_Y + 2.25, RIVER_Z - 3.8);
        outTarget.set(RIVER_X - 0.3, RIVER_Y + 1.45, RIVER_Z - 0.6);
      }
    } else if (t < 310) {
      // Scene 6: Discovering old lantern & placing it under shrine; golden transform
      if (t < 270) {
        const k = (t - 250) / 20;
        outPos.set(RIVER_X - 2.2 - k * 0.6, RIVER_Y + 2.15, RIVER_Z - 0.2);
        outTarget.set(RIVER_X - 5.2, RIVER_Y + 1.05, RIVER_Z - 3.0);
      } else {
        const k = (t - 270) / 40;
        outPos.set(RIVER_X - 8.6 + k * 3.8, RIVER_Y + 2.6 + k * 0.7, RIVER_Z - 6.2);
        outTarget.set(RIVER_X + 1.0, RIVER_Y + 1.45, RIVER_Z + 7.2);
      }
    } else if (t < 365) {
      // Scene 7: Village dissolves -> return conversation with Ông lão
      if (t < 326) {
        const k = (t - 310) / 16;
        outPos.set(RIVER_X - 4.2 + k * 2.4, RIVER_Y + 2.8, RIVER_Z - 6.2);
        outTarget.set(RIVER_X + 0.0, RIVER_Y + 2.0, RIVER_Z + 19.0);
      } else {
        const k = (t - 326) / 39;
        outPos.set(ST_X + 3.4 - k * 1.1, ST_Y + 1.9, ST_Z + 4.6);
        outTarget.set(ST_X + 0.35, ST_Y + 1.38, ST_Z + 0.5);
      }
    } else {
      // Scene 8: Over-the-shoulder bedroom window shot framing final golden orb
      const k = (t - 365) / 55;
      if (t < 394) {
        outPos.set(BED_X + 1.35 - k * 0.45, BED_Y + 2.05, BED_Z + 1.65 - k * 0.65);
        outTarget.set(BED_X + 0.0, BED_Y + 1.65, BED_Z - 6.5);
      } else {
        const gk = (t - 394) / 26;
        outPos.set(BED_X + 0.85 - gk * 0.25, BED_Y + 1.95, BED_Z + 0.65 - gk * 0.55);
        outTarget.set(BED_X + 0.25, BED_Y + 1.85, BED_Z - 7.8);
      }
    }
  }

  function getAtmosphere(t: number): RiverAtmosphereState {
    // 0–45s dusk transitioning to twilight
    if (t < 45) {
      const k = smoothstep(0, 45, t);
      return {
        darkness: THREE.MathUtils.lerp(0.28, 0.68, k),
        fogDensity: THREE.MathUtils.lerp(0.0022, 0.005, k),
        fogHex: 0x3b4d6b,
        moonGlow: k * 0.45,
        goldenHarmony: 0,
      };
    }
    // 45–90s evening street tale
    if (t < 90) {
      const k = smoothstep(45, 90, t);
      return {
        darkness: THREE.MathUtils.lerp(0.68, 0.88, k),
        fogDensity: THREE.MathUtils.lerp(0.005, 0.0085, k),
        fogHex: 0x16253b,
        moonGlow: THREE.MathUtils.lerp(0.45, 0.82, k),
        goldenHarmony: 0,
      };
    }
    // 90–270s mystic moonlit riverbank fog
    if (t < 270) {
      return {
        darkness: 0.92,
        fogDensity: t >= 140 && t < 250 ? 0.0115 : 0.0095,
        fogHex: 0x0b1a2e,
        moonGlow: 0.95,
        goldenHarmony: 0,
      };
    }
    // 270–310s warm golden harmony transformation
    if (t < 310) {
      const g = smoothstep(270, 294, t);
      return {
        darkness: THREE.MathUtils.lerp(0.92, 0.78, g),
        fogDensity: THREE.MathUtils.lerp(0.0095, 0.0072, g),
        fogHex: g > 0.45 ? 0x262436 : 0x0b1a2e,
        moonGlow: 1.0,
        goldenHarmony: g,
      };
    }
    // 310–365s clearing serene dawn-tinged night
    if (t < 365) {
      const c = smoothstep(310, 330, t);
      return {
        darkness: THREE.MathUtils.lerp(0.78, 0.64, c),
        fogDensity: THREE.MathUtils.lerp(0.0072, 0.0038, c),
        fogHex: 0x1e2e44,
        moonGlow: 0.72,
        goldenHarmony: 0.65,
      };
    }
    // 365–420s quiet bedroom moonlight & golden farewell
    return {
      darkness: 0.92,
      fogDensity: 0.0062,
      fogHex: 0x0b1628,
      moonGlow: 0.92,
      goldenHarmony: t >= 394 ? 1.0 : 0.4,
    };
  }

  function getBlackoutOpacity(t: number): number {
    if (t < 410.5) return 0;
    return smoothstep(410.5, 419.0, t);
  }

  function setActive(active: boolean): void {
    root.visible = active;
  }

  function dispose(): void {
    root.removeFromParent();
    riverGhostLights.dispose();
    bedroomGhostLight.dispose();
    localDisposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Ignore already disposed
      }
    });
    villageMats.forEach((m) => m.dispose());
  }

  return {
    setActive,
    update,
    getCameraPose,
    getAtmosphere,
    getActiveCue,
    getBlackoutOpacity,
    dispose,
  };
}
