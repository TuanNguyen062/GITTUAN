export type ImmersionPersona = 'Chủ tịch' | 'Giám đốc' | 'Khách';

export interface PlayerAvatarState {
  x: number;
  z: number;
  heading: number;
  walking: boolean;
  running: boolean;
  targetX: number | null;
  targetZ: number | null;
  bubbleText: string | null;
  bubbleUntil: number;
  camX: number;
  camZ: number;
  walkPhase: number;
}

export interface CityLandmark {
  id: string;
  label: string;
  shortLabel: string;
  x: number;
  z: number;
  radius: number;
  actionLabel: string;
  bubbleText: string;
  narrationText: string;
  enterFloor?: number;
  accent: string;
}

export interface FloorSpot {
  id: string;
  floor: number; // -1 = any working floor
  label: string;
  x: number;
  z: number;
  radius: number;
  actionLabel: string;
  bubbleText: string;
  narrationText: string;
  triggerMeal?: boolean;
  triggerMeeting?: boolean;
  exitToCity?: boolean;
}

export interface NearbyPrompt {
  id: string;
  kind: 'landmark' | 'door' | 'staff' | 'spot';
  zoneLabel: string;
  actionLabel: string;
  accent: string;
  staffIndex?: number;
  enterFloor?: number;
  exitToCity?: boolean;
  bubbleText?: string;
  narrationText?: string;
  triggerMeal?: boolean;
  triggerMeeting?: boolean;
}

export const PERSONA_META: Record<
  ImmersionPersona,
  {
    badge: string;
    displayName: string;
    shirt: string;
    pants: string;
    hair: string;
    aura: string;
    accentHex: string;
  }
> = {
  'Chủ tịch': {
    badge: 'Chủ tịch',
    displayName: 'Bạn (Phạm Đức Việt)',
    shirt: '#2a3350',
    pants: '#1c2438',
    hair: '#2b2430',
    aura: '#facc15',
    accentHex: '#e9c78c',
  },
  'Giám đốc': {
    badge: 'Giám đốc',
    displayName: 'Bạn (Đào Anh Tuấn)',
    shirt: '#0f6a63',
    pants: '#1a2d3d',
    hair: '#242029',
    aura: '#34d399',
    accentHex: '#6ee7b7',
  },
  'Khách': {
    badge: 'Khách tham quan',
    displayName: 'Bạn (Khách NEXUS)',
    shirt: '#0ea5e9',
    pants: '#28364a',
    hair: '#3b2b27',
    aura: '#00f5ff',
    accentHex: '#00f5ff',
  },
};

export const CITY_LANDMARKS: CityLandmark[] = [
  {
    id: 'hq_door',
    label: 'Sảnh chính Trụ sở NEXUS',
    shortLabel: 'Vào công ty',
    x: 0,
    z: 11.8,
    radius: 5.5,
    actionLabel: 'Vào bên trong trụ sở (Tầng 0)',
    bubbleText: 'Bước vào sảnh lễ tân trụ sở NEXUS thôi!',
    narrationText: 'Cửa chính trụ sở NEXUS đã mở. Bạn đang tiến vào khu vực lễ tân tầng trệt.',
    enterFloor: 0,
    accent: '#e9c78c',
  },
  {
    id: 'cinema',
    label: 'Rạp chiếu phim NEXUS',
    shortLabel: 'Rạp chiếu phim',
    x: -28.0,
    z: 4.0,
    radius: 6.5,
    actionLabel: 'Mua vé xem phim',
    bubbleText: 'Đang mua vé xem phim mới nhất tại Rạp NEXUS!',
    narrationText: 'Rạp chiếu phim NEXUS rực rỡ ánh đèn neon với thảm đỏ chào đón khán giả suốt bốn mùa.',
    accent: '#f43f5e',
  },
  {
    id: 'mart',
    label: 'Siêu thị NEXUS MART',
    shortLabel: 'Siêu thị',
    x: -28.0,
    z: -11.0,
    radius: 6.2,
    actionLabel: 'Dạo mua sắm',
    bubbleText: 'Ghé siêu thị NEXUS MART mua chút đồ ăn vặt!',
    narrationText: 'Siêu thị NEXUS MART cung cấp đầy đủ nhu yếu phẩm phục vụ cư dân khu đô thị.',
    accent: '#14b8a6',
  },
  {
    id: 'park',
    label: 'Công viên & Vòng quay',
    shortLabel: 'Công viên',
    x: 33.5,
    z: 6.5,
    radius: 8.5,
    actionLabel: 'Ngắm cảnh & đi vòng quay',
    bubbleText: 'Không khí công viên mát quá, ngắm vòng quay thôi!',
    narrationText: 'Công viên Trung tâm nổi bật với đài phun nước lung linh và vòng quay Mặt Trời nhìn toàn cảnh thành phố.',
    accent: '#38bdf8',
  },
  {
    id: 'cafe',
    label: 'NEXUS CAFÉ',
    shortLabel: 'Café',
    x: -37.5,
    z: 20.5,
    radius: 5.5,
    actionLabel: 'Uống cà phê',
    bubbleText: 'Làm một ly cà phê thơm lừng giữa phố nhé!',
    narrationText: 'Quán NEXUS Café là điểm hẹn thư giãn quen thuộc của nhân viên văn phòng và người dân xung quanh.',
    accent: '#f59e0b',
  },
  {
    id: 'bookstore',
    label: 'Nhà sách NEXUS',
    shortLabel: 'Nhà sách',
    x: -16.0,
    z: 21.0,
    radius: 5.5,
    actionLabel: 'Xem sách mới',
    bubbleText: 'Tìm vài cuốn sách thiết kế và sáng tạo tại Nhà sách!',
    narrationText: 'Nhà sách NEXUS nằm trên đại lộ phía nam với hàng ngàn đầu sách công nghệ và nghệ thuật.',
    accent: '#fb923c',
  },
  {
    id: 'gym',
    label: 'Trung tâm Gym & Sport',
    shortLabel: 'Gym',
    x: 16.0,
    z: 21.0,
    radius: 5.5,
    actionLabel: 'Tập thể thao',
    bubbleText: 'Rèn luyện sức khỏe tại NEXUS Gym & Sport!',
    narrationText: 'Trung tâm thể thao Gym & Sport giúp đội ngũ NEXUS và cư dân luôn tràn đầy năng lượng.',
    accent: '#06b6d4',
  },
  {
    id: 'plaza',
    label: 'Quảng trường Đài phun nước',
    shortLabel: 'Quảng trường',
    x: 0,
    z: 22.0,
    radius: 5.8,
    actionLabel: 'Chụp ảnh check-in',
    bubbleText: 'Check-in tại đài phun nước trước trụ sở NEXUS!',
    narrationText: 'Quảng trường đài phun nước là trái tim sôi động nối liền trụ sở NEXUS với đại lộ trung tâm.',
    accent: '#7dd3fc',
  },
  {
    id: 'school',
    label: 'Trường học NEXUS',
    shortLabel: 'Trường học',
    x: 34.0,
    z: -9.5,
    radius: 7.0,
    actionLabel: 'Tham quan sân trường',
    bubbleText: 'Ngôi trường khang trang với chiếc xe buýt vàng quen thuộc!',
    narrationText: 'Trường học NEXUS nằm ở khu vực phía đông với lá cờ đỏ sao vàng tung bay trước cổng.',
    accent: '#facc15',
  },
  {
    id: 'hospital',
    label: 'Bệnh viện NEXUS',
    shortLabel: 'Bệnh viện',
    x: -23.0,
    z: -33.0,
    radius: 7.5,
    actionLabel: 'Xem trạm y tế',
    bubbleText: 'Bệnh viện NEXUS hiện đại có cả bãi đáp trực thăng!',
    narrationText: 'Bệnh viện NEXUS đảm bảo chăm sóc sức khỏe hiện đại 24/7 cho toàn khu đô thị.',
    accent: '#ef4444',
  },
  {
    id: 'residential',
    label: 'Khu dân cư phía Đông',
    shortLabel: 'Khu dân cư',
    x: 34.0,
    z: 29.0,
    radius: 6.5,
    actionLabel: 'Dạo phố nhà ở',
    bubbleText: 'Những ngôi nhà nhiều màu sắc rợp bóng cây xanh!',
    narrationText: 'Khu dân cư phía đông yên bình với các dãy nhà mái ngói ấm cúng và hàng cây chuyển sắc theo mùa.',
    accent: '#4ade80',
  },
];

export const FLOOR_SPOTS: FloorSpot[] = [
  {
    id: 'exit_lobby',
    floor: 0,
    label: 'Cửa chính ra thành phố',
    x: 0,
    z: 7.6,
    radius: 3.4,
    actionLabel: 'Bước ra ngoài thành phố',
    bubbleText: 'Ra ngoài dạo quanh thành phố NEXUS thôi!',
    narrationText: 'Bạn vừa bước ra đại lộ sầm uất bao quanh trụ sở NEXUS.',
    exitToCity: true,
  },
  {
    id: 'reception',
    floor: 0,
    label: 'Quầy lễ tân',
    x: 0,
    z: -4.6,
    radius: 3.8,
    actionLabel: 'Hỏi thăm lễ tân',
    bubbleText: 'Cho mình xem lịch hoạt động của trụ sở hôm nay nhé!',
    narrationText: 'Quầy lễ tân tầng trệt là nơi đón tiếp khách mời và điều phối thông tin toàn công ty.',
  },
  {
    id: 'canteen_counter',
    floor: 1,
    label: 'Quầy phát cơm trưa',
    x: -5.6,
    z: -1.4,
    radius: 3.6,
    actionLabel: 'Lấy suất cơm trưa',
    bubbleText: 'Hôm nay thực đơn nhà ăn ngon quá!',
    narrationText: 'Nhà ăn tầng 1 bắt đầu phục vụ bữa trưa nóng hổi cho toàn thể nhân viên.',
    triggerMeal: true,
  },
  {
    id: 'meeting_room',
    floor: 6,
    label: 'Phòng họp điều hành',
    x: 0,
    z: 4.5,
    radius: 4.0,
    actionLabel: 'Bắt đầu họp tiến độ',
    bubbleText: 'Mời các trưởng bộ phận vào họp tiến độ nhé!',
    narrationText: 'Cuộc họp tiến độ tại phòng họp điều hành tầng 6 chính thức bắt đầu.',
    triggerMeeting: true,
  },
  {
    id: 'water_cooler',
    floor: -1,
    label: 'Bình nước văn phòng',
    x: -10.0,
    z: 1.5,
    radius: 2.5,
    actionLabel: 'Uống ly nước mát',
    bubbleText: 'Nghỉ tay uống ly nước mát rồi tiếp tục khám phá!',
    narrationText: 'Khu vực nước uống tiện ích giúp nhân viên thư giãn giữa giờ làm việc.',
  },
  {
    id: 'printer',
    floor: -1,
    label: 'Khu máy in',
    x: 10.0,
    z: 1.5,
    radius: 2.5,
    actionLabel: 'In tài liệu',
    bubbleText: 'Kiểm tra bản in kế hoạch mới nhất.',
    narrationText: 'Khu máy in dùng chung phục vụ in ấn tài liệu và kịch bản sản xuất của tầng.',
  },
];

// Keep the player out of the Nexus HQ solid footprint when walking in city view
export function clampPlayerPosition(x: number, z: number, curView: number): [number, number] {
  if (curView >= 0) {
    // Inside a floor slab: W=25, D=18
    return [Math.max(-11.4, Math.min(11.4, x)), Math.max(-7.8, Math.min(7.8, z))];
  }
  // City bounds
  let nx = Math.max(-56, Math.min(56, x));
  let nz = Math.max(-42, Math.min(48, z));
  // Softly push outside the HQ exterior footprint (-13.3..13.3, -9.8..9.8)
  const padX = 13.6;
  const padZ = 10.1;
  if (nx > -padX && nx < padX && nz > -padZ && nz < padZ) {
    const dLeft = Math.abs(nx - -padX);
    const dRight = Math.abs(padX - nx);
    const dTop = Math.abs(nz - -padZ);
    const dBottom = Math.abs(padZ - nz);
    const m = Math.min(dLeft, dRight, dTop, dBottom);
    if (m === dBottom) nz = padZ;
    else if (m === dTop) nz = -padZ;
    else if (m === dLeft) nx = -padX;
    else nx = padX;
  }
  return [nx, nz];
}

export function createInitialPlayerState(curView: number): PlayerAvatarState {
  if (curView >= 0) {
    return {
      x: 0,
      z: 6.3,
      heading: 0,
      walking: false,
      running: false,
      targetX: null,
      targetZ: null,
      bubbleText: null,
      bubbleUntil: 0,
      camX: 0,
      camZ: 4.5,
      walkPhase: 0,
    };
  }
  return {
    x: 0,
    z: 14.2,
    heading: 0,
    walking: false,
    running: false,
    targetX: null,
    targetZ: null,
    bubbleText: null,
    bubbleUntil: 0,
    camX: 0,
    camZ: 12,
    walkPhase: 0,
  };
}
