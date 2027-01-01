import * as THREE from 'three';
import {
  type MirrorPersonGroup,
  createAntiqueBrassKey,
  createMirrorPerson,
} from './nexusMirrorCharacters';
import type { MirrorVoiceCue } from './nexusMirrorAudio';

export interface MirrorSceneDef {
  sceneNumber: number;
  start: number;
  end: number;
  name: string;
  crowd: number;
  summary: string;
}

export const MIRROR_MOVIE_META = {
  id: 'mirror-midnight-02',
  title: 'Bí mật chiếc gương lúc nửa đêm',
  duration: 420,
  scenes: [
    {
      sceneNumber: 1,
      start: 0,
      end: 45,
      name: 'Khu phố đông vui',
      crowd: 80,
      summary: 'Người dân đi bộ, mua bán và trò chuyện. Nam đang trên đường về nhà.',
    },
    {
      sceneNumber: 2,
      start: 45,
      end: 90,
      name: 'Cơn mưa bất ngờ',
      crowd: 15,
      summary: 'Trời chuyển tối và bắt đầu mưa. Nam phát hiện một tiệm cắt tóc vẫn sáng đèn.',
    },
    {
      sceneNumber: 3,
      start: 90,
      end: 135,
      name: 'Người thợ bí ẩn',
      crowd: 0,
      summary: 'Nam bước vào tiệm và trò chuyện với người thợ cắt tóc già kỳ bí.',
    },
    {
      sceneNumber: 4,
      start: 135,
      end: 180,
      name: 'Chiếc gương kỳ lạ',
      crowd: 0,
      summary: 'Nam phát hiện hình ảnh phản chiếu trong gương không chuyển động giống mình.',
    },
    {
      sceneNumber: 5,
      start: 180,
      end: 225,
      name: 'Lời cảnh báo',
      crowd: 0,
      summary: 'Người thợ cảnh báo Nam đừng nhìn vào gương nếu nghe thấy tiếng chuông.',
    },
    {
      sceneNumber: 6,
      start: 225,
      end: 285,
      name: 'Bí mật trong gương',
      crowd: 0,
      summary: 'Nam thấy khu phố 30 năm trước và nghe tiếng cầu cứu tìm chiếc chìa khóa.',
    },
    {
      sceneNumber: 7,
      start: 285,
      end: 330,
      name: 'Chiếc chìa khóa',
      crowd: 0,
      summary: 'Nam tìm thấy chiếc chìa khóa cũ và đặt cạnh gương. Hình ảnh bí ẩn dần tan biến.',
    },
    {
      sceneNumber: 8,
      start: 330,
      end: 375,
      name: 'Tiệm biến mất',
      crowd: 3,
      summary: 'Nam chạy ra ngoài; một người dân báo tiệm đã đóng cửa hơn 30 năm trước.',
    },
    {
      sceneNumber: 9,
      start: 375,
      end: 420,
      name: 'Kết thúc bất ngờ',
      crowd: 0,
      summary: 'Nam về nhà và phát hiện chiếc chìa khóa bí ẩn nằm ngay sau lưng mình.',
    },
  ] as MirrorSceneDef[],
};

export class MovieTimeline {
  public readonly movie: typeof MIRROR_MOVIE_META;
  public time = 0;
  public playing = false;

  constructor(movie: typeof MIRROR_MOVIE_META = MIRROR_MOVIE_META) {
    this.movie = movie;
  }

  public play(): void {
    if (this.time >= this.movie.duration) {
      this.time = 0;
    }
    this.playing = true;
  }

  public pause(): void {
    this.playing = false;
  }

  public reset(): void {
    this.time = 0;
    this.playing = false;
  }

  public seek(seconds: number): void {
    this.time = Math.max(0, Math.min(this.movie.duration, seconds));
    if (this.time >= this.movie.duration) {
      this.playing = false;
    }
  }

  public update(deltaTime: number): MirrorSceneDef {
    if (this.playing) {
      this.seek(this.time + deltaTime);
    }
    return this.getCurrentScene();
  }

  public getCurrentScene(): MirrorSceneDef {
    return (
      this.movie.scenes.find((s) => this.time >= s.start && this.time < s.end) ??
      this.movie.scenes[this.movie.scenes.length - 1]
    );
  }
}

export const MIRROR_VOICE_CUES: MirrorVoiceCue[] = [
  // Scene 1: Khu phố đông vui (0–45s)
  {
    id: 'm2-s1-1',
    startSec: 2.5,
    endSec: 10.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện ấm áp, điện ảnh, tự nhiên như mở đầu bộ phim hoạt hình',
    text: 'Buổi chiều muộn trên con phố quen, tiếng cười nói rộn ràng vang khắp các hàng quán.',
  },
  {
    id: 'm2-s1-2',
    startSec: 17.0,
    endSec: 24.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện nhẹ nhàng, chậm rãi',
    text: 'Nam vừa tan làm, thong thả dạo bước qua khu phố đông vui để trở về nhà.',
  },
  {
    id: 'm2-s1-3',
    startSec: 33.0,
    endSec: 40.5,
    speaker: 'NAM',
    voice: 'Puck',
    style: 'Giọng nam thanh niên vui vẻ, thư thái',
    text: 'Hôm nay trời mát thật, về sớm nghỉ ngơi một chút thôi.',
  },

  // Scene 2: Cơn mưa bất ngờ (45–90s)
  {
    id: 'm2-s2-1',
    startSec: 47.0,
    endSec: 54.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện trầm xuống, tạo không khí hồi hộp dần',
    text: 'Chẳng mấy chốc, mây đen kéo tới phủ kín cả bầu trời. Một cơn mưa bất ngờ ập xuống.',
  },
  {
    id: 'm2-s2-2',
    startSec: 60.5,
    endSec: 68.5,
    speaker: 'NAM',
    voice: 'Puck',
    style: 'Giọng nam thanh niên hơi bất ngờ, khẽ run vì lạnh',
    text: 'Mưa lớn quá... Phố xá vắng tanh hết rồi. Đằng kia có tiệm cắt tóc vẫn sáng đèn.',
  },
  {
    id: 'm2-s2-3',
    startSec: 74.0,
    endSec: 82.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện bí ẩn, thì thầm',
    text: 'Giữa màn mưa trắng xóa, ánh đèn vàng ấm từ tiệm cắt tóc cổ như vẫy gọi Nam bước vào trú mưa.',
  },

  // Scene 3: Người thợ bí ẩn (90–135s)
  {
    id: 'm2-s3-1',
    startSec: 94.0,
    endSec: 101.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện chậm rãi, ma mị nhẹ',
    text: 'Tiếng chuông đồng ngân vang. Bên trong tiệm nồng mùi gỗ cũ và tiếng đồng hồ tích tắc.',
  },
  {
    id: 'm2-s3-2',
    startSec: 104.0,
    endSec: 110.5,
    speaker: 'NGƯỜI THỢ',
    voice: 'Charon',
    style: 'Giọng ông lão trầm khàn, chậm rãi, bình thản nhưng đầy bí ẩn',
    text: 'Lâu rồi mới có người ghé vào đây.',
  },
  {
    id: 'm2-s3-3',
    startSec: 113.0,
    endSec: 119.5,
    speaker: 'NAM',
    voice: 'Puck',
    style: 'Giọng nam thanh niên lễ phép, tò mò',
    text: 'Tiệm của bác mở đến khuya vậy ạ?',
  },
  {
    id: 'm2-s3-4',
    startSec: 122.0,
    endSec: 128.5,
    speaker: 'NGƯỜI THỢ',
    voice: 'Charon',
    style: 'Giọng ông lão trầm sâu, bí hiểm',
    text: 'Chỉ những đêm đặc biệt thôi.',
  },

  // Scene 4: Chiếc gương kỳ lạ (135–180s)
  {
    id: 'm2-s4-1',
    startSec: 138.0,
    endSec: 145.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện căng thẳng dần',
    text: 'Nam ngồi xuống trước chiếc gương viền gỗ chạm trổ. Hơi lạnh phả ra từ mặt kính mờ.',
  },
  {
    id: 'm2-s4-2',
    startSec: 152.5,
    endSec: 159.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện sững sờ, hồi hộp',
    text: 'Bỗng nhiên... hình ảnh trong gương không còn chuyển động giống Nam nữa.',
  },
  {
    id: 'm2-s4-3',
    startSec: 163.0,
    endSec: 170.5,
    speaker: 'NAM',
    voice: 'Puck',
    style: 'Giọng nam thanh niên hoảng hốt, thì thầm',
    text: 'Khoan đã... tại sao bóng của mình lại tự nghiêng đầu và giơ tay lên?',
  },

  // Scene 5: Lời cảnh báo (180–225s)
  {
    id: 'm2-s5-1',
    startSec: 189.0,
    endSec: 196.5,
    speaker: 'NGƯỜI THỢ',
    voice: 'Charon',
    style: 'Giọng ông lão nghiêm trọng, cảnh báo rùng rợn',
    text: 'Nếu nghe tiếng chuông, cậu đừng nhìn vào gương.',
  },
  {
    id: 'm2-s5-2',
    startSec: 201.0,
    endSec: 207.5,
    speaker: 'NAM',
    voice: 'Puck',
    style: 'Giọng nam thanh niên lo lắng, dè chừng',
    text: 'Ý bác là sao ạ? Chiếc gương này có chuyện gì vậy?',
  },
  {
    id: 'm2-s5-3',
    startSec: 211.0,
    endSec: 219.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện chậm rãi, nghẹt thở',
    text: 'Người thợ không đáp lời, chỉ lặng lẽ lùi vào bóng tối bên cạnh chiếc đồng hồ quả lắc.',
  },

  // Scene 6: Bí mật trong gương (225–285s)
  {
    id: 'm2-s6-1',
    startSec: 229.0,
    endSec: 237.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện bí ẩn, vang vọng',
    text: 'Đúng lúc nửa đêm, tiếng chuông lại ngân lên. Nam bất giác ngẩng đầu nhìn thẳng vào gương.',
  },
  {
    id: 'm2-s6-2',
    startSec: 244.0,
    endSec: 253.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện trầm mặc, hoài niệm',
    text: 'Mặt kính tan biến như làn sương. Phía bên trong hiện ra chính khu phố này từ ba mươi năm trước.',
  },
  {
    id: 'm2-s6-3',
    startSec: 260.0,
    endSec: 267.5,
    speaker: 'GIỌNG TRONG GƯƠNG',
    voice: 'Zephyr',
    style: 'Giọng nữ ma mị vang vọng, khẩn thiết, nhẹ như gió thổi từ quá khứ',
    text: 'Hãy giúp tôi tìm chiếc chìa khóa.',
  },
  {
    id: 'm2-s6-4',
    startSec: 272.0,
    endSec: 279.5,
    speaker: 'NAM',
    voice: 'Puck',
    style: 'Giọng nam thanh niên run rẩy nhưng quyết tâm',
    text: 'Chiếc chìa khóa nào? Nó đang ở ngay trong căn tiệm này sao?',
  },

  // Scene 7: Chiếc chìa khóa (285–330s)
  {
    id: 'm2-s7-1',
    startSec: 289.0,
    endSec: 296.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện khẩn trương nhưng đầy hy vọng',
    text: 'Nam vội vàng tìm quanh kệ gỗ cũ dưới chân đồng hồ. Một ánh vàng nhỏ lóe lên trong lớp bụi.',
  },
  {
    id: 'm2-s7-2',
    startSec: 302.5,
    endSec: 309.0,
    speaker: 'NAM',
    voice: 'Puck',
    style: 'Giọng nam thanh niên nhẹ nhõm, thì thầm',
    text: 'Tìm thấy rồi... Một chiếc chìa khóa đồng cổ.',
  },
  {
    id: 'm2-s7-3',
    startSec: 314.5,
    endSec: 324.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện êm ái, siêu thực',
    text: 'Khi Nam đặt chiếc chìa khóa ngay cạnh gương, luồng sáng ấm bừng lên. Hình ảnh bí ẩn dần tan biến vào màn sương.',
  },

  // Scene 8: Tiệm biến mất (330–375s)
  {
    id: 'm2-s8-1',
    startSec: 334.0,
    endSec: 342.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện bàng hoàng, kịch tính',
    text: 'Nam vội chạy ra ngoài phố mưa. Nhưng khi ngoảnh đầu lại... cả tiệm cắt tóc đã biến mất không dấu vết.',
  },
  {
    id: 'm2-s8-2',
    startSec: 347.0,
    endSec: 353.5,
    speaker: 'NAM',
    voice: 'Puck',
    style: 'Giọng nam thanh niên hốt hoảng, thở dốc',
    text: 'Chú ơi! Tiệm cắt tóc sáng đèn ngay chỗ này... vừa mới đây thôi mà?',
  },
  {
    id: 'm2-s8-3',
    startSec: 356.0,
    endSec: 366.5,
    speaker: 'NGƯỜI DÂN',
    voice: 'Fenrir',
    style: 'Giọng người dân lớn tuổi bình thản, hơi rợn người',
    text: 'Cậu nhìn nhầm rồi. Tiệm cắt tóc đó đã đóng cửa từ hơn ba mươi năm trước rồi.',
  },

  // Scene 9: Kết thúc bất ngờ (375–420s)
  {
    id: 'm2-s9-1',
    startSec: 379.0,
    endSec: 387.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện mệt mỏi, yên tĩnh nhưng đầy ám ảnh',
    text: 'Nam trở về nhà trong cơn mưa đêm tĩnh lặng, vẫn chưa hết bàng hoàng về chuyện vừa xảy ra.',
  },
  {
    id: 'm2-s9-2',
    startSec: 392.0,
    endSec: 397.5,
    speaker: 'NAM',
    voice: 'Puck',
    style: 'Giọng nam thanh niên tự nhủ, thở phào nhẹ nhõm',
    text: 'Chắc chỉ là mình quá mệt nên mơ thấy thôi...',
  },
  {
    id: 'm2-s9-3',
    startSec: 400.5,
    endSec: 409.0,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện thì thầm, lạnh gáy ở đoạn kết',
    text: 'Thế nhưng, ngay phía sau lưng Nam... chiếc chìa khóa đồng cổ ấy vẫn nằm lặng lẽ trên chiếc ghế gỗ.',
  },
];

export interface MirrorAtmosphereState {
  darkness: number; // 0 = sunny day, 1 = stormy midnight
  fogDensity: number;
  rainFactor: number; // 0 = dry, 1 = heavy rain
  fogHex: number;
}

export interface MirrorFilmController {
  setActive: (active: boolean) => void;
  update: (filmTimeSec: number, wallElapsedSec: number) => void;
  getAtmosphere: (filmTimeSec: number) => MirrorAtmosphereState;
  getCameraPose: (
    filmTimeSec: number,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3
  ) => void;
  getBlackoutOpacity: (filmTimeSec: number) => number;
  getActiveCue: (filmTimeSec: number) => MirrorVoiceCue | null;
  dispose: () => void;
}

// Staged cleanly on the East Side of South Ring Boulevard raised inner sidewalk (z=79.4)
// Zero overlap with Film 01 bus stop (x=-8, z=77.6) or existing buildings/trees!
const SHOP_X = 28;
const SHOP_Y = 0.16;
const SHOP_Z = 75.8;
const SHOP_W = 7.4;
const SHOP_D = 5.4;
const SHOP_H = 3.9;

// Nam's Home Bedroom interior (hidden during Scenes 1–8)
const HOME_X = 128;
const HOME_Y = 0.16;
const HOME_Z = 128;

// Pre-allocated scratch helpers (zero GC in render loop)
const scratchLookPos = new THREE.Vector3();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const k = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return k * k * (3 - 2 * k);
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const MIRROR_CUT_POINTS = [
  0, 18, 32, 45, 62, 76, 90, 103, 113, 122, 135, 151, 162, 180, 188, 200, 211,
  225, 238, 258, 271, 285, 300, 312, 330, 345, 355, 375, 391, 399,
];

export function getMirrorCutIndex(t: number): number {
  let idx = 0;
  for (let i = 0; i < MIRROR_CUT_POINTS.length; i++) {
    if (t >= MIRROR_CUT_POINTS[i]) idx = i;
  }
  return idx;
}

export function buildMirrorFilmSet(scene: THREE.Scene): MirrorFilmController {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const localDisposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    localDisposables.push(item);
    return item;
  };

  // === SHARED PROCEDURAL TEXTURES ===
  const tileTex = makeCanvasTex(256, 256, (ctx) => {
    const n = 4;
    const sz = 256 / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#dcd6c8' : '#262b30';
        ctx.fillRect(x * sz, y * sz, sz, sz);
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x * sz, y * sz, sz, sz);
      }
    }
  });
  tileTex.wrapS = THREE.RepeatWrapping;
  tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.repeat.set(4, 3);
  track(tileTex);

  const woodTex = makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(38,22,10,0.32)' : 'rgba(130,88,52,0.18)';
      ctx.fillRect(0, i * 7.2, 256, 3.2);
    }
  });
  track(woodTex);

  const shopSignTex = makeCanvasTex(512, 128, (ctx) => {
    ctx.fillStyle = '#2d1c10';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#d9a84e';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 108);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TIỆM CẮT TÓC XƯA', 256, 62);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('MỞ CỬA TỪ 1996 · PHỐ CỔ', 256, 98);
  });
  track(shopSignTex);

  const closedSignTex = makeCanvasTex(512, 160, (ctx) => {
    ctx.fillStyle = '#3c3a35';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = 'rgba(28, 40, 28, 0.35)';
    ctx.fillRect(0, 0, 512, 48);
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 488, 136);
    ctx.fillStyle = '#d6d3d1';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ĐÃ ĐÓNG CỬA TỪ NĂM 1996', 256, 72);
    ctx.fillStyle = '#a8a29e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('KHÔNG PHẬN SỰ MIỄN VÀO', 256, 114);
  });
  track(closedSignTex);

  const poleTex = makeCanvasTex(128, 256, (ctx) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 256);
    for (let i = -2; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#1d4ed8';
      ctx.beginPath();
      ctx.moveTo(0, i * 48);
      ctx.lineTo(128, i * 48 + 40);
      ctx.lineTo(128, i * 48 + 58);
      ctx.lineTo(0, i * 48 + 18);
      ctx.closePath();
      ctx.fill();
    }
  });
  poleTex.wrapS = THREE.RepeatWrapping;
  poleTex.wrapT = THREE.RepeatWrapping;
  track(poleTex);

  const clockFaceTex = makeCanvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#f5eedc';
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2410';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#1c1209';
    ctx.font = 'bold 24px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const numerals = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
    numerals.forEach((num, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(num, 128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
    });
  });
  track(clockFaceTex);

  const past1996Tex = makeCanvasTex(512, 512, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#102430');
    grad.addColorStop(0.55, '#3b3324');
    grad.addColorStop(1, '#1a1510');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Misty vintage 1996 street silhouettes & glowing amber lanterns
    ctx.fillStyle = '#1f1812';
    [0, 100, 195, 310, 415].forEach((x, idx) => {
      const h = 190 + (idx % 3) * 45;
      ctx.fillRect(x, 380 - h, 92, h);
      // Warm sepia windows
      ctx.fillStyle = 'rgba(245, 194, 107, 0.55)';
      ctx.fillRect(x + 18, 380 - h + 30, 22, 34);
      ctx.fillRect(x + 52, 380 - h + 30, 22, 34);
      ctx.fillStyle = '#1f1812';
    });
    // Misty street floor
    ctx.fillStyle = 'rgba(180, 210, 215, 0.25)';
    ctx.fillRect(0, 360, 512, 152);
    // Floating vintage lantern glow dots
    [85, 195, 305, 425].forEach((lx) => {
      const rg = ctx.createRadialGradient(lx, 240, 2, lx, 240, 38);
      rg.addColorStop(0, 'rgba(255, 220, 130, 0.92)');
      rg.addColorStop(1, 'rgba(255, 170, 60, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(lx, 240, 38, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('1996', 256, 78);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('BA MƯƠI NĂM TRƯỚC...', 256, 114);
  });
  track(past1996Tex);

  const posterTex = makeCanvasTex(160, 220, (ctx) => {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(0, 0, 160, 220);
    ctx.strokeStyle = '#5c3c20';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 144, 204);
    ctx.fillStyle = '#7f1d1d';
    ctx.font = 'bold 18px serif';
    ctx.textAlign = 'center';
    ctx.fillText('CLASSIC', 80, 52);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('CUT & SHAVE', 80, 82);
    ctx.beginPath();
    ctx.arc(80, 138, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.fillStyle = '#d9a84e';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('EST. 1996', 80, 195);
  });
  track(posterTex);

  // === 1. VINTAGE BARBERSHOP (TIỆM CẮT TÓC XƯA) ===
  const shopGroup = new THREE.Group();
  shopGroup.position.set(SHOP_X, SHOP_Y, SHOP_Z);
  root.add(shopGroup);

  const wallWarmMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb98c4d, roughness: 0.85, metalness: 0.05 })
  );
  const exteriorWallMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc29768, roughness: 0.82, metalness: 0.04 })
  );
  const woodDarkMat = track(
    new THREE.MeshStandardMaterial({ map: woodTex, color: 0x5f3e26, roughness: 0.72, metalness: 0.08 })
  );
  const tileFloorMat = track(
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.42, metalness: 0.12 })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc99c47, roughness: 0.32, metalness: 0.86 })
  );
  const chromeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.9 })
  );
  const leatherMat = track(
    new THREE.MeshStandardMaterial({ color: 0x4b2c1d, roughness: 0.56, metalness: 0.08 })
  );

  // Floor raised slightly above sidewalk to prevent Z-fighting
  const shopFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(SHOP_W, 0.12, SHOP_D)),
    tileFloorMat
  );
  shopFloor.position.set(0, 0.06, 0);
  shopFloor.receiveShadow = true;
  shopGroup.add(shopFloor);

  // Ceiling slab
  const ceiling = new THREE.Mesh(
    track(new THREE.BoxGeometry(SHOP_W + 0.3, 0.24, SHOP_D + 0.3)),
    woodDarkMat
  );
  ceiling.position.set(0, SHOP_H, 0);
  shopGroup.add(ceiling);

  // Terracotta pitched awning over storefront (+Z)
  const awning = new THREE.Mesh(
    track(new THREE.BoxGeometry(SHOP_W + 0.6, 0.14, 1.35)),
    track(new THREE.MeshStandardMaterial({ color: 0x7a3822, roughness: 0.76 }))
  );
  awning.position.set(0, 3.05, SHOP_D / 2 + 0.55);
  awning.rotation.x = 0.24;
  awning.castShadow = true;
  shopGroup.add(awning);

  // Left & Right Walls
  const sideWallGeo = track(new THREE.BoxGeometry(0.24, SHOP_H, SHOP_D));
  const leftWall = new THREE.Mesh(sideWallGeo, wallWarmMat);
  leftWall.position.set(-SHOP_W / 2, SHOP_H / 2, 0);
  leftWall.receiveShadow = true;
  shopGroup.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, wallWarmMat);
  rightWall.position.set(SHOP_W / 2, SHOP_H / 2, 0);
  rightWall.receiveShadow = true;
  shopGroup.add(rightWall);

  // Back Wall built around central mirror opening (width 1.9, height 2.05) so real 3D mirror chamber shows through!
  const mirrorW = 1.9;
  const mirrorH = 2.05;
  const mirrorCenterY = 1.88;
  const backZ = -SHOP_D / 2;

  const backLeftW = (SHOP_W - mirrorW) / 2;
  const backLeft = new THREE.Mesh(
    track(new THREE.BoxGeometry(backLeftW, SHOP_H, 0.26)),
    wallWarmMat
  );
  backLeft.position.set(-(mirrorW / 2 + backLeftW / 2), SHOP_H / 2, backZ);
  shopGroup.add(backLeft);

  const backRight = new THREE.Mesh(
    track(new THREE.BoxGeometry(backLeftW, SHOP_H, 0.26)),
    wallWarmMat
  );
  backRight.position.set(mirrorW / 2 + backLeftW / 2, SHOP_H / 2, backZ);
  shopGroup.add(backRight);

  const backBottomH = mirrorCenterY - mirrorH / 2;
  const backBottom = new THREE.Mesh(
    track(new THREE.BoxGeometry(mirrorW, backBottomH, 0.26)),
    woodDarkMat
  );
  backBottom.position.set(0, backBottomH / 2, backZ);
  shopGroup.add(backBottom);

  const backTopH = SHOP_H - (mirrorCenterY + mirrorH / 2);
  const backTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(mirrorW, backTopH, 0.26)),
    wallWarmMat
  );
  backTop.position.set(0, SHOP_H - backTopH / 2, backZ);
  shopGroup.add(backTop);

  // Front storefront walls flanking central wide doorway opening (+Z)
  const frontZ = SHOP_D / 2;
  const frontSide = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.15, SHOP_H, 0.24)),
    exteriorWallMat
  );
  frontSide.position.set(-2.62, SHOP_H / 2, frontZ);
  shopGroup.add(frontSide);

  const frontSideR = frontSide.clone();
  frontSideR.position.x = 2.62;
  shopGroup.add(frontSideR);

  const frontLintel = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.15, 0.95, 0.24)),
    exteriorWallMat
  );
  frontLintel.position.set(0, SHOP_H - 0.48, frontZ);
  shopGroup.add(frontLintel);

  // Glowing vintage window glass panes on storefront flanks
  const windowGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffd794,
      emissive: 0xffa63d,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.42,
      roughness: 0.15,
      depthWrite: false,
    })
  );
  const winPaneGeo = track(new THREE.PlaneGeometry(1.45, 1.85));
  [-2.62, 2.62].forEach((wx) => {
    const win = new THREE.Mesh(winPaneGeo, windowGlowMat);
    win.position.set(wx, 1.85, frontZ + 0.13);
    shopGroup.add(win);
  });

  // Glowing wooden Shop Signboard above awning
  const shopSignMat = track(
    new THREE.MeshStandardMaterial({
      map: shopSignTex,
      emissive: 0xd97706,
      emissiveMap: shopSignTex,
      emissiveIntensity: 0.55,
      roughness: 0.5,
    })
  );
  const shopSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.6, 1.05, 0.18)),
    shopSignMat
  );
  shopSign.position.set(0, 3.65, frontZ + 0.45);
  shopGroup.add(shopSign);

  // Classic spinning Barber Pole mounted left of doorway
  const poleGroup = new THREE.Group();
  poleGroup.position.set(-1.62, 1.95, frontZ + 0.34);
  const poleCyl = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 18)),
    track(
      new THREE.MeshStandardMaterial({
        map: poleTex,
        emissive: 0x3b2a1a,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      })
    )
  );
  poleGroup.add(poleCyl);
  const capGeo = track(new THREE.SphereGeometry(0.125, 14, 10));
  const capTop = new THREE.Mesh(capGeo, chromeMat);
  capTop.position.y = 0.5;
  const capBot = new THREE.Mesh(capGeo, chromeMat);
  capBot.position.y = -0.5;
  poleGroup.add(capTop, capBot);
  shopGroup.add(poleGroup);

  // Swinging Brass Shop Bell over doorway
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.75, 2.86, frontZ - 0.18);
  const bellCup = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.13, 0.19, 14)),
    brassMat
  );
  bellCup.position.y = -0.14;
  bellPivot.add(bellCup);
  const bellClapper = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.036, 10, 8)),
    brassMat
  );
  bellClapper.position.y = -0.25;
  bellPivot.add(bellClapper);
  shopGroup.add(bellPivot);

  // Potted Vietnamese Green Plants flanking storefront doorway (image_0c7a3473 style)
  const potMat = track(new THREE.MeshStandardMaterial({ color: 0x7c432b, roughness: 0.85 }));
  const leafMat = track(new THREE.MeshStandardMaterial({ color: 0x2f6838, roughness: 0.72 }));
  [-2.35, 2.35].forEach((px) => {
    const plant = new THREE.Group();
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 12)), potMat);
    pot.position.y = 0.21;
    plant.add(pot);
    for (let i = 0; i < 4; i++) {
      const frond = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 10, 8)), leafMat);
      frond.position.set(Math.cos(i * 1.6) * 0.14, 0.56 + (i % 2) * 0.14, Math.sin(i * 1.6) * 0.14);
      frond.scale.set(1.1, 0.75, 0.9);
      plant.add(frond);
    }
    plant.position.set(px, 0.02, frontZ + 0.55);
    shopGroup.add(plant);
  });

  // Interior Props: Composite Leather & Chrome Barber Chair facing the mirror (-Z)
  const barberChair = new THREE.Group();
  barberChair.position.set(0, 0.12, -0.78);
  const baseDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.52, 0.08, 18)), chromeMat);
  baseDisc.position.y = 0.04;
  const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.12, 0.42, 12)), chromeMat);
  stem.position.y = 0.28;
  const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.16, 0.68)), leatherMat);
  seat.position.y = 0.52;
  const backrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.72, 0.14)), leatherMat);
  backrest.position.set(0, 0.92, 0.3);
  backrest.rotation.x = 0.12;
  const headrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.2, 0.12)), leatherMat);
  headrest.position.set(0, 1.36, 0.36);
  const armGeo = track(new THREE.BoxGeometry(0.08, 0.08, 0.62));
  const armL = new THREE.Mesh(armGeo, chromeMat);
  armL.position.set(-0.42, 0.74, 0.04);
  const armR = new THREE.Mesh(armGeo, chromeMat);
  armR.position.set(0.42, 0.74, 0.04);
  barberChair.add(baseDisc, stem, seat, backrest, headrest, armL, armR);
  shopGroup.add(barberChair);

  // Wooden shelf directly under the mirror frame
  const mirrorShelf = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.25, 0.1, 0.48)),
    woodDarkMat
  );
  mirrorShelf.position.set(0, 0.84, backZ + 0.34);
  shopGroup.add(mirrorShelf);

  // Wooden reception counter on right wall + antique key shelf on left wall
  const counter = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.15, 0.96, 2.2)),
    woodDarkMat
  );
  counter.position.set(2.55, 0.6, 0.5);
  shopGroup.add(counter);

  const keyShelf = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.65, 0.92, 1.45)),
    woodDarkMat
  );
  keyShelf.position.set(-2.65, 0.58, -1.25);
  shopGroup.add(keyShelf);

  // Vintage framed wall poster
  const poster = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.9, 1.25)),
    track(new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.75 }))
  );
  poster.position.set(-2.05, 2.1, backZ + 0.15);
  shopGroup.add(poster);

  // Antique Wooden Pendulum Wall Clock (hands approach midnight 00:00!)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(2.02, 2.25, backZ + 0.22);
  const clockBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.76, 1.15, 0.18)),
    woodDarkMat
  );
  clockGroup.add(clockBody);
  const clockDial = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.28, 24)),
    track(new THREE.MeshStandardMaterial({ map: clockFaceTex, roughness: 0.6 }))
  );
  clockDial.position.set(0, 0.18, 0.1);
  clockGroup.add(clockDial);
  const handMat = track(new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 }));
  const hourHand = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 0.16, 0.015)), handMat);
  hourHand.position.set(0, 0.18, 0.115);
  hourHand.geometry.translate(0, 0.06, 0);
  const minHand = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, 0.22, 0.015)), handMat);
  minHand.position.set(0, 0.18, 0.12);
  minHand.geometry.translate(0, 0.085, 0);
  clockGroup.add(hourHand, minHand);

  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, -0.05, 0.11);
  const pRod = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.34, 0.012)), brassMat);
  pRod.position.y = -0.17;
  const pBob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 16)), brassMat);
  pBob.rotation.x = Math.PI / 2;
  pBob.position.y = -0.34;
  pendulumPivot.add(pRod, pBob);
  clockGroup.add(pendulumPivot);
  shopGroup.add(clockGroup);

  // Warm Interior Pendant Lamp (flickers gently during Scenes 4–6)
  const pendantCord = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.014, 0.014, 0.85, 8)),
    handMat
  );
  pendantCord.position.set(0, SHOP_H - 0.52, -0.2);
  shopGroup.add(pendantCord);
  const lampShade = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.32, 0.22, 16, 1, true)),
    brassMat
  );
  lampShade.position.set(0, SHOP_H - 0.96, -0.2);
  shopGroup.add(lampShade);
  const lampBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffebb3,
      emissive: 0xffb347,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  const lampBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 12, 10)), lampBulbMat);
  lampBulb.position.set(0, SHOP_H - 1.02, -0.2);
  shopGroup.add(lampBulb);

  const shopWarmLight = new THREE.PointLight(0xffbe6b, 14, 16, 1.4);
  shopWarmLight.position.set(0, 2.75, -0.2);
  shopGroup.add(shopWarmLight);

  const mirrorGlowLight = new THREE.PointLight(0x52c7d8, 0, 8, 1.6);
  mirrorGlowLight.position.set(0, 1.85, backZ + 0.85);
  shopGroup.add(mirrorGlowLight);

  // Antique Brass Key sitting on the left wooden shelf (moves to Nam's hand -> mirror shelf)
  const shelfKeyObj = createAntiqueBrassKey(1.35);
  track({
    dispose: () => shelfKeyObj.disposables.forEach((d) => d.dispose()),
  });
  shelfKeyObj.group.position.set(-2.6, 1.08, -1.2);
  shelfKeyObj.group.rotation.set(0, 0.6, 0);
  shopGroup.add(shelfKeyObj.group);

  // Ornate Carved Mirror Frame around opening
  const frameThickness = 0.14;
  const fTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(mirrorW + frameThickness * 2, frameThickness, 0.18)),
    brassMat
  );
  fTop.position.set(0, mirrorCenterY + mirrorH / 2 + frameThickness / 2, backZ + 0.15);
  const fBot = fTop.clone();
  fBot.position.y = mirrorCenterY - mirrorH / 2 - frameThickness / 2;
  const fLeft = new THREE.Mesh(
    track(new THREE.BoxGeometry(frameThickness, mirrorH, 0.18)),
    brassMat
  );
  fLeft.position.set(-(mirrorW / 2 + frameThickness / 2), mirrorCenterY, backZ + 0.15);
  const fRight = fLeft.clone();
  fRight.position.x = mirrorW / 2 + frameThickness / 2;
  shopGroup.add(fTop, fBot, fLeft, fRight);

  // Translucent glass sheen pane over mirror chamber (never obscures 3D interior reflection!)
  const mirrorGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x8fd6e8,
      emissive: 0x164e63,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.4,
      depthWrite: false,
    })
  );
  const mirrorGlass = new THREE.Mesh(
    track(new THREE.PlaneGeometry(mirrorW, mirrorH)),
    mirrorGlassMat
  );
  mirrorGlass.position.set(0, mirrorCenterY, backZ + 0.12);
  mirrorGlass.renderOrder = 4;
  shopGroup.add(mirrorGlass);

  // === 2. REAL 3D RECESSED MIRROR CHAMBER (behind the frame!) ===
  const chamberDepth = 3.2;
  const chamberGroup = new THREE.Group();
  chamberGroup.position.set(0, 0, backZ - chamberDepth / 2);
  shopGroup.add(chamberGroup);

  const chamberFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(mirrorW + 0.5, 0.12, chamberDepth)),
    tileFloorMat
  );
  chamberFloor.position.y = 0.06;
  chamberGroup.add(chamberFloor);

  const chamberCeil = new THREE.Mesh(
    track(new THREE.BoxGeometry(mirrorW + 0.5, 0.18, chamberDepth)),
    woodDarkMat
  );
  chamberCeil.position.y = SHOP_H - 0.1;
  chamberGroup.add(chamberCeil);

  const cSideGeo = track(new THREE.BoxGeometry(0.16, SHOP_H, chamberDepth));
  const cSideL = new THREE.Mesh(cSideGeo, wallWarmMat);
  cSideL.position.set(-(mirrorW / 2 + 0.22), SHOP_H / 2, 0);
  const cSideR = new THREE.Mesh(cSideGeo, wallWarmMat);
  cSideR.position.set(mirrorW / 2 + 0.22, SHOP_H / 2, 0);
  chamberGroup.add(cSideL, cSideR);

  // Chamber back wall fades from normal barbershop reflection -> misty 1996 streetscape in Scene 6!
  const chamberNormalBack = new THREE.Mesh(
    track(new THREE.PlaneGeometry(mirrorW + 0.4, SHOP_H)),
    track(new THREE.MeshStandardMaterial({ color: 0x3b352e, roughness: 0.9 }))
  );
  chamberNormalBack.position.set(0, SHOP_H / 2, -chamberDepth / 2 + 0.06);
  chamberGroup.add(chamberNormalBack);

  const past1996Mat = track(
    new THREE.MeshBasicMaterial({
      map: past1996Tex,
      transparent: true,
      opacity: 0,
    })
  );
  const past1996Backdrop = new THREE.Mesh(
    track(new THREE.PlaneGeometry(mirrorW + 0.2, mirrorH + 0.25)),
    past1996Mat
  );
  past1996Backdrop.position.set(0, mirrorCenterY, -chamberDepth / 2 + 0.14);
  chamberGroup.add(past1996Backdrop);

  // Golden magical dust motes rising when Nam places the key in Scene 7
  const dustCount = 48;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 1.8;
    dustPos[i * 3 + 1] = 0.8 + Math.random() * 1.9;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = track(
    new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.08,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.position.set(0, 0, backZ + 0.25);
  shopGroup.add(dustPoints);

  // === 3. ABANDONED / CLOSED LOT (Scene 8 after shop vanishes!) ===
  const abandonedGroup = new THREE.Group();
  abandonedGroup.position.set(SHOP_X, SHOP_Y, SHOP_Z);
  abandonedGroup.visible = false;
  root.add(abandonedGroup);

  const shutterMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3f3e3a, roughness: 0.92, metalness: 0.18 })
  );
  const closedWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(SHOP_W, 3.2, 0.35)),
    shutterMat
  );
  closedWall.position.set(0, 1.6, 2.55);
  abandonedGroup.add(closedWall);

  const closedSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.4, 1.35)),
    track(new THREE.MeshStandardMaterial({ map: closedSignTex, roughness: 0.92 }))
  );
  closedSign.position.set(0, 2.15, 2.75);
  abandonedGroup.add(closedSign);

  // Wooden diagonal planks across closed doorway
  const plankGeo = track(new THREE.BoxGeometry(2.6, 0.18, 0.08));
  const plankMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3b2a, roughness: 0.9 }));
  const plankA = new THREE.Mesh(plankGeo, plankMat);
  plankA.position.set(0, 1.15, 2.78);
  plankA.rotation.z = 0.22;
  const plankB = new THREE.Mesh(plankGeo, plankMat);
  plankB.position.set(0, 0.95, 2.8);
  plankB.rotation.z = -0.18;
  abandonedGroup.add(plankA, plankB);

  // === 4. NAM'S HOME BEDROOM (Scene 9 final twist, hidden until t >= 375) ===
  const homeGroup = new THREE.Group();
  homeGroup.position.set(HOME_X, HOME_Y, HOME_Z);
  homeGroup.visible = false;
  root.add(homeGroup);

  const homeWallMat = track(
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.88 })
  );
  const homeFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.2, 0.14, 6.4)),
    woodDarkMat
  );
  homeFloor.position.set(0, 0.07, 0);
  homeGroup.add(homeFloor);

  const hBack = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 3.8, 0.24)), homeWallMat);
  hBack.position.set(0, 1.9, -3.1);
  const hLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.8, 6.4)), homeWallMat);
  hLeft.position.set(-3.5, 1.9, 0);
  const hRight = hLeft.clone();
  hRight.position.x = 3.5;
  homeGroup.add(hBack, hLeft, hRight);

  // Cozy bed
  const bedFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.45, 2.6)), woodDarkMat);
  bedFrame.position.set(-1.95, 0.36, -1.4);
  const mattress = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.96, 0.24, 2.46)),
    track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.88 }))
  );
  mattress.position.set(-1.95, 0.68, -1.4);
  const blanket = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.0, 0.26, 1.45)),
    track(new THREE.MeshStandardMaterial({ color: 0x2f5378, roughness: 0.9 }))
  );
  blanket.position.set(-1.95, 0.72, -0.92);
  homeGroup.add(bedFrame, mattress, blanket);

  // Study desk & warm lamp
  const desk = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.84, 0.9)), woodDarkMat);
  desk.position.set(1.65, 0.56, -2.25);
  homeGroup.add(desk);
  const deskLamp = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.22, 0.26, 14)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.15,
      })
    )
  );
  deskLamp.position.set(2.1, 1.32, -2.25);
  homeGroup.add(deskLamp);

  // Rainy blue midnight window glow on back wall
  const nightWin = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.75, 1.5)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        emissive: 0x0f2b4a,
        emissiveIntensity: 0.9,
      })
    )
  );
  nightWin.position.set(1.4, 2.15, -2.96);
  homeGroup.add(nightWin);

  // Small wooden stool BEHIND Nam where the antique brass key mysteriously reappears!
  const stoolTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14)), woodDarkMat);
  stoolTop.position.set(0.35, 0.58, 1.55);
  const stoolLeg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.26, 0.52, 10)), woodDarkMat);
  stoolLeg.position.set(0.35, 0.32, 1.55);
  homeGroup.add(stoolTop, stoolLeg);

  const twistKeyObj = createAntiqueBrassKey(1.55);
  track({
    dispose: () => twistKeyObj.disposables.forEach((d) => d.dispose()),
  });
  twistKeyObj.group.position.set(0.35, 0.67, 1.55);
  twistKeyObj.group.rotation.set(0, -0.5, 0);
  twistKeyObj.group.visible = false;
  homeGroup.add(twistKeyObj.group);

  const homeWarmLight = new THREE.PointLight(0xffcb80, 12, 14, 1.4);
  homeWarmLight.position.set(1.2, 2.8, -0.6);
  homeGroup.add(homeWarmLight);

  const twistKeySpot = new THREE.PointLight(0xfde047, 0, 5, 1.8);
  twistKeySpot.position.set(0.35, 1.45, 1.55);
  homeGroup.add(twistKeySpot);

  // === 5. CAST OF CONSISTENT 3D CHARACTERS ===
  const nam: MirrorPersonGroup = createMirrorPerson({
    skinColor: 0xe5b897,
    shirtColor: 0x355d85,
    pantsColor: 0x222222,
    hairColor: 0x171717,
    scale: 1,
    hasKey: true,
    hasUmbrella: true,
  });
  root.add(nam);

  const mirrorNam: MirrorPersonGroup = createMirrorPerson({
    skinColor: 0xc2c8cc,
    shirtColor: 0x2c4b69,
    pantsColor: 0x1b1e22,
    hairColor: 0x121212,
    scale: 1,
    isGhostMirror: true,
  });
  mirrorNam.position.set(0, 0.12, backZ - 1.15);
  shopGroup.add(mirrorNam);

  const barber: MirrorPersonGroup = createMirrorPerson({
    skinColor: 0xd5a078,
    shirtColor: 0x6b5344,
    pantsColor: 0x292929,
    hairColor: 0x999999,
    scale: 0.95,
    isBarber: true,
  });
  barber.position.set(1.45, 0.12, -0.2);
  shopGroup.add(barber);

  const resident: MirrorPersonGroup = createMirrorPerson({
    skinColor: 0xd5a078,
    shirtColor: 0x667755,
    pantsColor: 0x333333,
    hairColor: 0x302219,
    scale: 1,
  });
  resident.visible = false;
  root.add(resident);

  // === 6. 3D RAINSTREAK PARTICLE SYSTEM (1100 slanted streaks, zero GC) ===
  const rainCount = 1100;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainSeeds = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainSeeds[i * 3] = (Math.random() - 0.5) * 42; // X offset around shop street
    rainSeeds[i * 3 + 1] = Math.random() * 20; // Y start
    rainSeeds[i * 3 + 2] = (Math.random() - 0.5) * 28; // Z offset
  }
  const rainGeo = track(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = track(
    new THREE.LineBasicMaterial({
      color: 0xb9d8eb,
      transparent: true,
      opacity: 0,
    })
  );
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.position.set(SHOP_X, 0, SHOP_Z + 4.5);
  rainLines.frustumCulled = false;
  root.add(rainLines);

  function getActiveCue(t: number): MirrorVoiceCue | null {
    return MIRROR_VOICE_CUES.find((c) => t >= c.startSec && t <= c.endSec) ?? null;
  }

  function getAtmosphere(t: number): MirrorAtmosphereState {
    if (t < 45) {
      // Bright lively afternoon street!
      return { darkness: 0, fogDensity: 0.0022, rainFactor: 0, fogHex: 0x8db8dc };
    }
    if (t < 90) {
      // Sudden darkening storm & heavy rain
      const k = smoothstep(45, 70, t);
      return {
        darkness: k * 0.92,
        fogDensity: 0.0022 + k * 0.017,
        rainFactor: smoothstep(47, 56, t),
        fogHex: 0x0a1726,
      };
    }
    if (t < 330) {
      // Inside cozy yet eerie midnight barbershop
      return { darkness: 0.95, fogDensity: 0.019, rainFactor: 0.55, fogHex: 0x08131f };
    }
    if (t < 375) {
      // Misty rainy street when shop disappears
      return { darkness: 0.96, fogDensity: 0.022, rainFactor: 0.92, fogHex: 0x071320 };
    }
    // Midnight bedroom finale
    return { darkness: 0.96, fogDensity: 0.016, rainFactor: 0.3, fogHex: 0x050c16 };
  }

  function getBlackoutOpacity(t: number): number {
    // Ending slow fade-to-black from 411.5s to 419s
    if (t >= 411.5) {
      return smoothstep(411.5, 418.2, t) * 0.92;
    }
    return 0;
  }

  function update(t: number, wallElapsedSec: number): void {
    const activeCue = getActiveCue(t);
    const namSpeaking = activeCue?.speaker === 'NAM';
    const barberSpeaking = activeCue?.speaker === 'NGƯỜI THỢ';
    const residentSpeaking = activeCue?.speaker === 'NGƯỜI DÂN';

    // Rotate barber pole & swing clock pendulum continuously
    poleCyl.rotation.y = wallElapsedSec * 1.45;
    pendulumPivot.rotation.z = Math.sin(wallElapsedSec * 3.14159) * 0.16;

    // Wall clock approaches 00:00 across Scenes 3–6
    const clockProg = smoothstep(90, 226, t);
    hourHand.rotation.z = clockProg * 0.08;
    minHand.rotation.z = -(0.52 - clockProg * 0.52);

    // Subtle bell swing on key story beats
    const bellSwing =
      t >= 91.2 && t < 96
        ? Math.sin((t - 91.2) * 14) * Math.exp(-(t - 91.2) * 0.9) * 0.38
        : t >= 185.8 && t < 190
          ? Math.sin((t - 185.8) * 14) * Math.exp(-(t - 185.8) * 0.85) * 0.32
          : t >= 225.5 && t < 230
            ? Math.sin((t - 225.5) * 15) * Math.exp(-(t - 225.5) * 0.8) * 0.36
            : 0;
    bellPivot.rotation.x = bellSwing;

    // Rain particle update (only when raining)
    const atmo = getAtmosphere(t);
    rainLines.visible = atmo.rainFactor > 0.02 && t < 375;
    if (rainLines.visible) {
      rainMat.opacity = atmo.rainFactor * 0.45;
      const arr = (rainGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        const sx = rainSeeds[i * 3];
        const sy = (rainSeeds[i * 3 + 1] - wallElapsedSec * 22) % 20;
        const y = sy < 0 ? sy + 20 : sy;
        const sz = rainSeeds[i * 3 + 2];
        arr[i * 6] = sx;
        arr[i * 6 + 1] = y;
        arr[i * 6 + 2] = sz;
        arr[i * 6 + 3] = sx - 0.14;
        arr[i * 6 + 4] = y - 0.85;
        arr[i * 6 + 5] = sz;
      }
      (rainGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Scene-level visibility swaps
    const shopExists = t < 330;
    const isHome = t >= 375;
    shopGroup.visible = shopExists && !isHome;
    abandonedGroup.visible = !shopExists && !isHome;
    homeGroup.visible = isHome;

    // Pendant lamp subtle horror flicker in Scenes 4–6
    const flicker =
      t >= 152 && t < 285 ? 0.72 + Math.sin(wallElapsedSec * 19) * 0.12 + Math.sin(wallElapsedSec * 43) * 0.06 : 1;
    shopWarmLight.intensity = 14 * flicker;
    lampBulbMat.emissiveIntensity = 1.4 * flicker;

    // Reset mirror defaults
    past1996Mat.opacity = 0;
    mirrorGlowLight.intensity = 0;
    dustMat.opacity = 0;
    mirrorNam.visible = true;
    resident.visible = false;
    shelfKeyObj.group.visible = true;
    shelfKeyObj.group.position.set(-2.6, 1.08, -1.2);
    twistKeyObj.group.visible = false;
    twistKeySpot.intensity = 0;

    // === SCENE-BY-SCENE CHOREOGRAPHY (0..420s) ===
    if (t < 45) {
      // Scene 1: Lively sunny neighborhood walk toward east along South Ring sidewalk
      const k = t / 45;
      nam.position.set(8 + k * 14, 0.16, 79.4);
      nam.rotation.y = Math.PI / 2;
      nam.userData.animate(wallElapsedSec, {
        walking: true,
        speaking: namSpeaking,
        headYaw: Math.sin(t * 0.55) * 0.25,
      });
    } else if (t < 90) {
      // Scene 2: Sudden rainstorm — Nam pulls out umbrella & hurries toward glowing barbershop
      const k = smoothstep(45, 86, t);
      nam.position.set(22 + k * 6, 0.16, 79.4 - smoothstep(74, 88, t) * 1.1);
      nam.rotation.y = t < 74 ? Math.PI / 2 : Math.PI;
      nam.userData.animate(wallElapsedSec, {
        walking: t < 86,
        speaking: namSpeaking,
        holdUmbrella: t >= 49,
        headPitch: t >= 60 && t < 74 ? -0.14 : 0,
      });
    } else if (t < 135) {
      // Scene 3: Entering barbershop & meeting the mysterious barber
      const enterK = smoothstep(90, 102, t);
      nam.position.set(SHOP_X, SHOP_Y + 0.12, SHOP_Z + 2.8 - enterK * 2.2);
      nam.rotation.y = t < 103 ? Math.PI : Math.PI - 0.52;
      nam.userData.animate(wallElapsedSec, {
        walking: t < 102,
        speaking: namSpeaking,
        headYaw: t >= 103 ? -0.22 : 0,
      });

      barber.position.set(1.45, 0.12, -0.35);
      barber.rotation.y = -0.78;
      barber.userData.animate(wallElapsedSec, {
        walking: false,
        speaking: barberSpeaking,
        rightArmPitch: barberSpeaking ? -0.68 + Math.sin(wallElapsedSec * 3.5) * 0.18 : -0.15,
      });

      // Normal mirror reflection follows Nam
      mirrorNam.position.set(0, 0.12, backZ - 1.15);
      mirrorNam.rotation.y = 0;
      mirrorNam.userData.animate(wallElapsedSec, { walking: false });
    } else if (t < 180) {
      // Scene 4: Uncanny mirror! Nam sits in barber chair; mirrorNam diverges independently!
      nam.position.set(SHOP_X, SHOP_Y + 0.25, SHOP_Z - 0.72);
      nam.rotation.y = Math.PI;
      const shock = t >= 152;
      nam.userData.animate(wallElapsedSec, {
        sitting: true,
        speaking: namSpeaking,
        headPitch: shock ? -0.08 : Math.sin(t * 0.9) * 0.08,
        rightArmPitch: shock ? -0.15 : -0.45,
        leftArmPitch: shock ? -0.15 : -0.45,
      });

      barber.position.set(1.48, 0.12, -0.55);
      barber.rotation.y = -1.1;
      barber.userData.animate(wallElapsedSec, { walking: false });

      if (!shock) {
        mirrorNam.userData.animate(wallElapsedSec, {
          sitting: true,
          headPitch: Math.sin(t * 0.9) * 0.08,
        });
      } else {
        // UNCANNY DIVERGENCE: mirror twin slowly tilts head and raises right hand!
        const divK = smoothstep(152, 160, t);
        mirrorGlowLight.intensity = divK * 5.5;
        mirrorNam.userData.animate(wallElapsedSec, {
          sitting: true,
          headTilt: divK * 0.26,
          headYaw: Math.sin(wallElapsedSec * 0.9) * 0.12,
          rightArmPitch: -0.45 - divK * 0.95,
          rightArmRoll: divK * 0.18,
        });
      }
    } else if (t < 225) {
      // Scene 5: Barber warning ("Nếu nghe tiếng chuông, cậu đừng nhìn vào gương")
      nam.position.set(SHOP_X - 0.15, SHOP_Y + 0.12, SHOP_Z - 0.45);
      nam.rotation.y = Math.PI - 0.95;
      nam.userData.animate(wallElapsedSec, {
        speaking: namSpeaking,
        headYaw: -0.12,
      });

      const stepBack = smoothstep(208, 222, t);
      barber.position.set(1.42 + stepBack * 0.55, 0.12, -0.65 - stepBack * 1.1);
      barber.rotation.y = -1.1;
      barber.userData.animate(wallElapsedSec, {
        walking: t >= 208 && t < 222,
        speaking: barberSpeaking,
        rightArmPitch: barberSpeaking ? -0.95 : -0.15,
      });

      mirrorGlowLight.intensity = 2.2;
      mirrorNam.userData.animate(wallElapsedSec, {
        sitting: false,
        headTilt: 0.18,
        rightArmPitch: -0.12,
      });
    } else if (t < 285) {
      // Scene 6: 30-years-ago vision inside the mirror + ghostly voice plea
      nam.position.set(SHOP_X, SHOP_Y + 0.12, SHOP_Z - 1.15);
      nam.rotation.y = Math.PI;
      nam.userData.animate(wallElapsedSec, {
        speaking: namSpeaking,
        headPitch: -0.05,
        rightArmPitch: t >= 271 ? -0.55 : -0.1,
      });

      barber.position.set(2.1, 0.12, -1.75);
      barber.rotation.y = -1.35;
      barber.userData.animate(wallElapsedSec, { walking: false });

      const visionK = smoothstep(234, 246, t);
      past1996Mat.opacity = visionK * 0.95;
      mirrorGlowLight.intensity = 3.2 + visionK * 6.5;
      mirrorNam.visible = visionK < 0.72;
      mirrorNam.userData.animate(wallElapsedSec, {
        headTilt: 0.24,
        rightArmPitch: -1.15,
      });
    } else if (t < 330) {
      // Scene 7: Finding antique brass key on left shelf & placing it beside mirror
      const walkToShelf = smoothstep(285, 299, t);
      const walkToMirror = smoothstep(302, 311, t);
      const holdingKey = t >= 300.5 && t < 312.5;

      if (t < 302) {
        nam.position.set(
          SHOP_X - walkToShelf * 2.05,
          SHOP_Y + 0.12,
          SHOP_Z - 1.15
        );
        nam.rotation.y = t < 299 ? -Math.PI / 2 : -Math.PI / 2;
      } else {
        nam.position.set(
          SHOP_X - 2.05 + walkToMirror * 2.05,
          SHOP_Y + 0.12,
          SHOP_Z - 1.15 - walkToMirror * 0.55
        );
        nam.rotation.y = t < 311 ? Math.PI / 2 : Math.PI;
      }

      nam.userData.animate(wallElapsedSec, {
        walking: (t >= 285 && t < 299) || (t >= 302 && t < 311),
        speaking: namSpeaking,
        holdingKey,
        rightArmPitch: holdingKey ? -1.05 : -0.1,
      });

      if (holdingKey) {
        shelfKeyObj.group.visible = false;
      } else if (t >= 312.5) {
        // Key rests glowing softly right on the wooden shelf beneath the mirror!
        shelfKeyObj.group.visible = true;
        shelfKeyObj.group.position.set(0.0, 0.94, backZ + 0.38);
        shelfKeyObj.group.rotation.set(0, 0.35 + wallElapsedSec * 0.25, 0);
      }

      // Vision gently dissolves after key is placed (t >= 312.5)
      const fadeOut = 1 - smoothstep(312.5, 326, t);
      past1996Mat.opacity = fadeOut * 0.95;
      mirrorGlowLight.intensity = fadeOut * 8.5 + (t >= 312.5 ? 2.5 : 0);
      mirrorNam.visible = t >= 321;
      mirrorNam.userData.animate(wallElapsedSec, { walking: false });

      if (t >= 312 && t < 329) {
        dustMat.opacity = Math.sin(((t - 312) / 17) * Math.PI) * 0.85;
        dustPoints.position.y = (t - 312) * 0.05;
      }
      barber.position.set(2.15, 0.12, -1.75);
      barber.userData.animate(wallElapsedSec, { walking: false });
    } else if (t < 375) {
      // Scene 8: Nam runs out into the rain — barbershop vanished! Local resident reveals truth
      const runOut = smoothstep(330, 336, t);
      nam.position.set(SHOP_X - 0.6, 0.16, SHOP_Z + 1.5 + runOut * 2.4);
      nam.rotation.y = t < 336 ? 0 : t < 346 ? Math.PI : Math.PI * 0.55;
      nam.userData.animate(wallElapsedSec, {
        walking: t < 336,
        speaking: namSpeaking,
        headYaw: t >= 336 && t < 346 ? Math.sin(t * 2.4) * 0.35 : 0,
      });

      resident.visible = true;
      const walkRes = smoothstep(338, 348, t);
      resident.position.set(SHOP_X + 5.2 - walkRes * 3.1, 0.16, SHOP_Z + 3.9);
      resident.rotation.y = -Math.PI * 0.5;
      resident.userData.animate(wallElapsedSec, {
        walking: t >= 338 && t < 348,
        speaking: residentSpeaking,
        rightArmPitch: residentSpeaking ? -0.65 : -0.1,
      });
    } else {
      // Scene 9: Home bedroom finale — key appears mysteriously behind Nam!
      const walkHome = smoothstep(375, 386, t);
      nam.position.set(HOME_X, HOME_Y + 0.14, HOME_Z + 1.2 - walkHome * 1.15);
      nam.rotation.y = Math.PI;
      nam.userData.animate(wallElapsedSec, {
        walking: t < 386,
        speaking: namSpeaking,
        headYaw: t >= 398 ? Math.sin((t - 398) * 1.4) * 0.45 : 0,
      });

      const showTwistKey = t >= 397;
      twistKeyObj.group.visible = showTwistKey;
      if (showTwistKey) {
        twistKeyObj.group.rotation.y = -0.5 + wallElapsedSec * 0.5;
        twistKeySpot.intensity = smoothstep(397, 402, t) * 7.5;
      }
    }
  }

  function getCameraPose(
    t: number,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3
  ): void {
    // Scene 1 (0–45s): Sunny wide neighborhood establishing -> follow Nam walking
    if (t < 18) {
      const k = t / 18;
      outPos.set(SHOP_X - 24 + k * 8, 6.2 - k * 2.2, SHOP_Z + 14);
      outTarget.set(SHOP_X - 12 + k * 6, 1.8, SHOP_Z + 3.2);
    } else if (t < 32) {
      const k = (t - 18) / 14;
      outPos.set(SHOP_X - 14 + k * 5, 2.5, SHOP_Z + 8.6);
      outTarget.set(SHOP_X - 13 + k * 6.5, 1.45, SHOP_Z + 3.6);
    } else if (t < 45) {
      const k = (t - 32) / 13;
      outPos.set(SHOP_X - 6 + k * 3, 2.15, SHOP_Z + 6.4);
      outTarget.set(SHOP_X - 8 + k * 5, 1.5, SHOP_Z + 3.6);
    }
    // Scene 2 (45–90s): Rainstorm, umbrella & warm glowing barbershop reveal
    else if (t < 62) {
      const k = (t - 45) / 17;
      outPos.set(SHOP_X - 9 + k * 4, 3.2, SHOP_Z + 10.5);
      outTarget.set(SHOP_X - 4 + k * 4, 1.6, SHOP_Z + 3.2);
    } else if (t < 76) {
      const k = (t - 62) / 14;
      outPos.set(SHOP_X - 2.2, 2.1, SHOP_Z + 9.2 - k * 1.4);
      outTarget.set(SHOP_X + 0.5, 2.1, SHOP_Z + 2.2);
    } else if (t < 90) {
      const k = (t - 76) / 14;
      outPos.set(SHOP_X + 1.4 - k * 0.8, 2.1, SHOP_Z + 7.2 - k * 1.5);
      outTarget.set(SHOP_X, 1.9, SHOP_Z + 2.2);
    }
    // Scene 3 (90–135s): Interior arrival & dialogue with mysterious barber
    else if (t < 103) {
      const k = (t - 90) / 13;
      outPos.set(SHOP_X - 1.1, 1.9, SHOP_Z + 2.2 - k * 0.6);
      outTarget.set(SHOP_X + 0.5, 1.6, SHOP_Z - 1.2);
    } else if (t < 113) {
      const k = (t - 103) / 10;
      outPos.set(SHOP_X - 1.35 + k * 0.25, 1.72, SHOP_Z + 1.35);
      outTarget.set(SHOP_X + 1.3, 1.65, SHOP_Z - 0.35);
    } else if (t < 122) {
      const k = (t - 113) / 9;
      outPos.set(SHOP_X + 1.55, 1.72, SHOP_Z + 0.9 - k * 0.2);
      outTarget.set(SHOP_X - 0.1, 1.62, SHOP_Z + 0.6);
    } else if (t < 135) {
      const k = (t - 122) / 13;
      outPos.set(SHOP_X - 1.8, 1.95, SHOP_Z + 1.6 - k * 0.3);
      outTarget.set(SHOP_X + 0.9, 1.65, SHOP_Z - 0.5);
    }
    // Scene 4 (135–180s): Uncanny mirror divergence!
    else if (t < 151) {
      const k = (t - 135) / 16;
      outPos.set(SHOP_X + 1.55 - k * 0.65, 1.85, SHOP_Z + 0.85);
      outTarget.set(SHOP_X, 1.62, SHOP_Z - 2.6);
    } else if (t < 162) {
      // Dramatic dolly toward uncanny mirror reflection!
      const k = (t - 151) / 11;
      outPos.set(SHOP_X + 0.55 - k * 0.35, 1.68, SHOP_Z - 0.2 - k * 0.85);
      outTarget.set(SHOP_X, 1.6, SHOP_Z - 3.6);
    } else if (t < 180) {
      const k = (t - 162) / 18;
      outPos.set(SHOP_X - 0.75 + k * 0.3, 1.75, SHOP_Z - 0.9);
      outTarget.set(SHOP_X + 0.1, 1.58, SHOP_Z - 3.4);
    }
    // Scene 5 (180–225s): Barber warning + clock close-up
    else if (t < 188) {
      const k = (t - 180) / 8;
      outPos.set(SHOP_X + 0.8, 2.25, SHOP_Z - 0.5 - k * 0.35);
      outTarget.set(SHOP_X + 2.0, 2.25, SHOP_Z - 2.5);
    } else if (t < 200) {
      const k = (t - 188) / 12;
      outPos.set(SHOP_X - 1.15, 1.72, SHOP_Z + 0.5 - k * 0.2);
      outTarget.set(SHOP_X + 1.35, 1.62, SHOP_Z - 0.65);
    } else if (t < 211) {
      outPos.set(SHOP_X + 1.25, 1.72, SHOP_Z + 0.35);
      outTarget.set(SHOP_X - 0.2, 1.6, SHOP_Z - 0.5);
    } else if (t < 225) {
      const k = (t - 211) / 14;
      outPos.set(SHOP_X - 1.85, 2.05, SHOP_Z + 1.2 - k * 0.3);
      outTarget.set(SHOP_X + 1.5, 1.7, SHOP_Z - 1.6);
    }
    // Scene 6 (225–285s): Vision of 1996 inside mirror
    else if (t < 238) {
      const k = (t - 225) / 13;
      outPos.set(SHOP_X + 0.75, 1.85, SHOP_Z + 0.45 - k * 0.55);
      outTarget.set(SHOP_X, 1.72, SHOP_Z - 3.2);
    } else if (t < 258) {
      const k = (t - 238) / 20;
      outPos.set(SHOP_X + Math.sin(k * 1.6) * 0.45, 1.78, SHOP_Z - 0.2 - k * 0.7);
      outTarget.set(SHOP_X, 1.82, SHOP_Z - 4.0);
    } else if (t < 271) {
      const k = (t - 258) / 13;
      outPos.set(SHOP_X - 0.25 + k * 0.2, 1.82, SHOP_Z - 1.05 - k * 0.35);
      outTarget.set(SHOP_X, 1.85, SHOP_Z - 4.2);
    } else if (t < 285) {
      const k = (t - 271) / 14;
      outPos.set(SHOP_X + 1.2 - k * 0.3, 1.65, SHOP_Z - 0.65);
      outTarget.set(SHOP_X - 0.1, 1.6, SHOP_Z - 1.8);
    }
    // Scene 7 (285–330s): Searching & placing the antique brass key
    else if (t < 300) {
      const k = (t - 285) / 15;
      outPos.set(SHOP_X - 0.3 - k * 0.5, 1.9, SHOP_Z + 1.2);
      outTarget.set(SHOP_X - 2.35, 1.25, SHOP_Z - 1.2);
    } else if (t < 312) {
      const k = (t - 300) / 12;
      outPos.set(SHOP_X - 1.55 + k * 1.15, 1.58, SHOP_Z + 0.55);
      outTarget.set(SHOP_X - 1.6 + k * 1.5, 1.2, SHOP_Z - 1.6);
    } else if (t < 330) {
      // Close-up of glowing brass key placed beneath the mirror as vision clears!
      const k = (t - 312) / 18;
      outPos.set(SHOP_X + 0.8 - k * 0.3, 1.48 + k * 0.35, SHOP_Z - 0.35);
      outTarget.set(SHOP_X, 1.28 + k * 0.45, SHOP_Z - 2.6);
    }
    // Scene 8 (330–375s): Empty closed lot & chilling conversation in the rain
    else if (t < 345) {
      const k = (t - 330) / 15;
      outPos.set(SHOP_X - 3.6 + k * 1.2, 2.35, SHOP_Z + 9.2);
      outTarget.set(SHOP_X, 1.85, SHOP_Z + 2.4);
    } else if (t < 355) {
      outPos.set(SHOP_X + 1.8, 1.85, SHOP_Z + 7.2);
      outTarget.set(SHOP_X - 0.6, 1.65, SHOP_Z + 3.9);
    } else if (t < 375) {
      const k = (t - 355) / 20;
      outPos.set(SHOP_X - 1.9 - k * 0.6, 1.92, SHOP_Z + 7.5 + k * 0.9);
      outTarget.set(SHOP_X + 1.6, 1.65, SHOP_Z + 3.7);
    }
    // Scene 9 (375–420s): Bedroom finale & shocking antique key behind Nam!
    else if (t < 391) {
      const k = (t - 375) / 16;
      outPos.set(HOME_X + 2.1, 2.25, HOME_Z + 2.8 - k * 0.4);
      outTarget.set(HOME_X, 1.45, HOME_Z + 0.2);
    } else if (t < 399) {
      outPos.set(HOME_X - 1.25, 1.72, HOME_Z + 1.35);
      outTarget.set(HOME_X + 0.1, 1.55, HOME_Z + 0.2);
    } else {
      // Dramatic reveal pulling past Nam to the antique brass key resting behind him
      const k = Math.min(1, (t - 399) / 14);
      scratchLookPos.set(HOME_X + 0.35, 0.72, HOME_Z + 1.55);
      outPos.set(HOME_X + 1.45 - k * 0.55, 1.68 - k * 0.45, HOME_Z + 2.9 - k * 0.45);
      outTarget.copy(scratchLookPos);
    }
  }

  function setActive(active: boolean): void {
    root.visible = active;
  }

  function dispose(): void {
    root.removeFromParent();
    nam.userData.disposeLocalProps();
    mirrorNam.userData.disposeLocalProps();
    barber.userData.disposeLocalProps();
    resident.userData.disposeLocalProps();
    localDisposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Ignore already disposed
      }
    });
  }

  return {
    setActive,
    update,
    getAtmosphere,
    getCameraPose,
    getBlackoutOpacity,
    getActiveCue,
    dispose,
  };
}
