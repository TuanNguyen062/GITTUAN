import { RealTimeSeason } from './realtimeEvents';

export interface ChatterLine {
  speaker: string; // voice tag resolved by film3dVoiceActing
  speakerLabel: string; // readable Vietnamese display name
  text: string;
}

export interface ChatterScene {
  id: string;
  scope: 'city' | 'office';
  floor?: number; // -1 = any office floor
  district: string;
  x: number;
  z: number;
  accent: string;
  lines: ChatterLine[];
}

export const EVERYDAY_CITY_CHATTER: ChatterScene[] = [
  {
    id: 'city_cinema',
    scope: 'city',
    district: 'Rạp chiếu phim NEXUS',
    x: -28,
    z: 4,
    accent: '#f43f5e',
    lines: [
      { speaker: 'DAN_NU:Lan', speakerLabel: 'Lan', text: 'Tối nay phim mới ở rạp NEXUS hay lắm, cậu mua vé chưa?' },
      { speaker: 'DAN_NAM:Minh', speakerLabel: 'Minh', text: 'Mình đặt hai ghế giữa rồi, mua thêm bắp rang bơ phô mai nhé!' },
    ],
  },
  {
    id: 'city_cafe',
    scope: 'city',
    district: 'NEXUS CAFÉ',
    x: -37.5,
    z: 20.5,
    accent: '#f59e0b',
    lines: [
      { speaker: 'DAN_NU:Vy', speakerLabel: 'Vy', text: 'Chị ơi cho em một ly bạc xỉu ít ngọt với bánh sừng bò nhé.' },
      { speaker: 'DAN_NU:Hương', speakerLabel: 'Chị bán café', text: 'Có ngay em ơi, ngồi bàn ngoài hiên gió mát lắm nè!' },
    ],
  },
  {
    id: 'city_mart',
    scope: 'city',
    district: 'Siêu thị NEXUS MART',
    x: -28,
    z: -11,
    accent: '#14b8a6',
    lines: [
      { speaker: 'DAN_NU:Mai', speakerLabel: 'Cô Mai', text: 'Hôm nay siêu thị có rau củ tươi với cá hồi giảm giá nè.' },
      { speaker: 'DAN_NAM:Hùng', speakerLabel: 'Chú Hùng', text: 'Tuyệt quá, lấy ít đồ về tối cả nhà ăn lẩu cho ấm!' },
    ],
  },
  {
    id: 'city_park',
    scope: 'city',
    district: 'Công viên & Vòng quay',
    x: 33.5,
    z: 6.5,
    accent: '#38bdf8',
    lines: [
      { speaker: 'DAN_NU:Nhi', speakerLabel: 'Bé Nhi', text: 'Mẹ ơi vòng quay Mặt Trời cao quá, nhìn thấy cả công ty NEXUS kìa!' },
      { speaker: 'DAN_NU:Thu', speakerLabel: 'Mẹ Thu', text: 'Ừ con, ra đây hóng gió chụp một tấm ảnh kỷ niệm nha.' },
    ],
  },
  {
    id: 'city_bookstore',
    scope: 'city',
    district: 'Nhà sách NEXUS',
    x: -16,
    z: 21,
    accent: '#fb923c',
    lines: [
      { speaker: 'DAN_NAM:Khoa', speakerLabel: 'Khoa', text: 'Cuốn sách thiết kế game ở kệ hai hay ghê, đọc mê luôn.' },
      { speaker: 'DAN_NU:Thảo', speakerLabel: 'Thảo', text: 'Mình cũng định tìm sách vẽ nhân vật ba đê mang về tham khảo.' },
    ],
  },
  {
    id: 'city_gym',
    scope: 'city',
    district: 'Gym & Sport',
    x: 16,
    z: 21,
    accent: '#06b6d4',
    lines: [
      { speaker: 'DAN_NAM:Tùng', speakerLabel: 'Tùng', text: 'Tan làm chạy bộ năm vòng cho khỏe người không anh em?' },
      { speaker: 'DAN_NAM:Nam', speakerLabel: 'Nam', text: 'Ok luôn, xong rồi ghé uống nước ép cam là hết bài!' },
    ],
  },
  {
    id: 'city_school',
    scope: 'city',
    district: 'Trường học NEXUS',
    x: 34,
    z: -9.5,
    accent: '#facc15',
    lines: [
      { speaker: 'DAN_NU:An', speakerLabel: 'Học sinh An', text: 'Xe buýt vàng tới rồi kìa, chạy nhanh kẻo trễ giờ học nha!' },
      { speaker: 'DAN_NAM:Bảo', speakerLabel: 'Học sinh Bảo', text: 'Chờ mình với, hôm nay có tiết bóng rổ vui lắm đó!' },
    ],
  },
  {
    id: 'city_hospital',
    scope: 'city',
    district: 'Bệnh viện NEXUS',
    x: -23,
    z: -33,
    accent: '#ef4444',
    lines: [
      { speaker: 'DAN_NU:Ngân', speakerLabel: 'Bác sĩ Ngân', text: 'Ca sáng hôm nay ổn cả rồi, nhớ uống đủ nước nhé mọi người.' },
      { speaker: 'DAN_NAM:Đức', speakerLabel: 'Y tá Đức', text: 'Dạ vâng, em đã chuẩn bị xong phòng khám tầng hai ạ.' },
    ],
  },
  {
    id: 'city_plaza',
    scope: 'city',
    district: 'Quảng trường Đài phun nước',
    x: 0,
    z: 22,
    accent: '#7dd3fc',
    lines: [
      { speaker: 'DAN_NU:My', speakerLabel: 'My', text: 'Thành phố mình dạo này đông vui quá, cây cối xanh mát thật!' },
      { speaker: 'DAN_NAM:Phong', speakerLabel: 'Phong', text: 'Đứng ngay trước trụ sở NEXUS nhìn cả khu đô thị thích mắt ghê.' },
    ],
  },
  {
    id: 'city_residential',
    scope: 'city',
    district: 'Khu dân cư phía Đông',
    x: 34,
    z: 29,
    accent: '#4ade80',
    lines: [
      { speaker: 'DAN_NU:Hà', speakerLabel: 'Chị Hà', text: 'Sáng nay nhà bác nấu phở thơm lừng cả con phố luôn đó.' },
      { speaker: 'DAN_NAM:Quang', speakerLabel: 'Bác Quang', text: 'Qua ăn sáng với gia đình tôi cho vui nào cô Hà!' },
    ],
  },
  {
    id: 'city_night_market',
    scope: 'city',
    district: 'Chợ đêm & Ẩm thực',
    x: -36,
    z: 18,
    accent: '#ec4899',
    lines: [
      { speaker: 'DAN_NU:Ly', speakerLabel: 'Ly', text: 'Mùi thịt nướng với trà sữa thơm quá, tụi mình dừng ăn chút đi!' },
      { speaker: 'DAN_NAM:Khang', speakerLabel: 'Khang', text: 'Mình bao chầu xiên nướng hôm nay nha, cứ gọi thoải mái!' },
    ],
  },
  {
    id: 'city_stadium',
    scope: 'city',
    district: 'Sân vận động Arena',
    x: -22,
    z: -10,
    accent: '#22c55e',
    lines: [
      { speaker: 'DAN_NAM:Hải', speakerLabel: 'Hải', text: 'Cuối tuần sân vận động Arena có trận giao hữu đông nghẹt người luôn.' },
      { speaker: 'DAN_NAM:Tuấn', speakerLabel: 'Tuấn', text: 'Chắc chắn phải đi cổ vũ chứ, không khí sôi động hết nấc!' },
    ],
  },
  {
    id: 'city_airport_domestic',
    scope: 'city',
    district: 'Sân bay Quốc tế — Nhà ga T1',
    x: 212,
    z: -32,
    accent: '#38bdf8',
    lines: [
      { speaker: 'DAN_NU:Trang', speakerLabel: 'Trang', text: 'Cậu làm thủ tục chuyến bay đi Phú Quốc chưa, sắp mở cửa ra tàu bay rồi!' },
      { speaker: 'DAN_NAM:Kiên', speakerLabel: 'Kiên', text: 'Xong rồi, hai đứa mình ghé cửa số ba chờ máy bay cất cánh ở đường băng nhé.' },
    ],
  },
  {
    id: 'city_airport_intl',
    scope: 'city',
    district: 'Sân bay Quốc tế — Nhà ga T2',
    x: 212,
    z: 36,
    accent: '#a78bfa',
    lines: [
      { speaker: 'DAN_NAM:Việt Anh', speakerLabel: 'Việt Anh', text: 'Chuyến thẳng từ NEXUS đi Tokyo cất cánh đúng giờ quá, sân bay mới rộng thênh thang!' },
      { speaker: 'DAN_NU:Phương', speakerLabel: 'Phương', text: 'Mình thấy cả đường bay đi Seoul, Singapore, Paris với New York trên bảng điện tử luôn đó.' },
    ],
  },
  {
    id: 'city_airport_runway',
    scope: 'city',
    district: 'Đài kiểm soát không lưu NEXUS',
    x: 248,
    z: -72,
    accent: '#22d3ee',
    lines: [
      { speaker: 'DAN_NAM:Long', speakerLabel: 'Kiểm soát viên Long', text: 'Đường băng không một trái thông thoáng, cho phép chuyến bay nội địa Hà Nội cất cánh!' },
      { speaker: 'DAN_NU:Ngọc', speakerLabel: 'Cơ trưởng Ngọc', text: 'Đã rõ đài chỉ huy, tổ bay bắt đầu tăng tốc rời đường băng ngay bây giờ.' },
    ],
  },
  {
    id: 'city_university_north',
    scope: 'city',
    district: 'Đại học Quốc tế NEXUS',
    x: -84,
    z: -208,
    accent: '#60a5fa',
    lines: [
      { speaker: 'DAN_NU:Hân', speakerLabel: 'Sinh viên Hân', text: 'Trường mình mới mở thêm khu ký túc xá với sân bóng rổ rộng thích ghê!' },
      { speaker: 'DAN_NAM:Duy', speakerLabel: 'Sinh viên Duy', text: 'Chiều nay tan học ra công viên Hồ Tây đạp xe hóng gió nhé.' },
    ],
  },
  {
    id: 'city_west_lake',
    scope: 'city',
    district: 'Công viên Hồ Tây',
    x: -208,
    z: -70,
    accent: '#2dd4bf',
    lines: [
      { speaker: 'DAN_NU:Hạnh', speakerLabel: 'Cô Hạnh', text: 'Khu đô thị phía Tây giờ đông vui quá, nhà san sát nhau mà cây xanh cũng nhiều!' },
      { speaker: 'DAN_NAM:Sơn', speakerLabel: 'Chú Sơn', text: 'Đứng trên cầu Hồ Tây nhìn qua trung tâm triển lãm đẹp chẳng kém thủ đô lớn.' },
    ],
  },
  {
    id: 'city_metro_hub_south',
    scope: 'city',
    district: 'Ga Metro & Bến xe Trung tâm',
    x: 70,
    z: 208,
    accent: '#facc15',
    lines: [
      { speaker: 'DAN_NAM:Tâm', speakerLabel: 'Tâm', text: 'Tuyến xe buýt từ Quảng trường Mặt Trời về thành phố sân bay chạy liên tục luôn.' },
      { speaker: 'DAN_NU:Linh', speakerLabel: 'Linh', text: 'Đi lại tiện quá, khu nào cũng đầy đủ trường học, bệnh viện với trung tâm thương mại.' },
    ],
  },
  {
    id: 'city_sky_island',
    scope: 'city',
    district: 'Đảo Thiên Đường NEXUS (Trên trời)',
    x: -90,
    z: -110,
    accent: '#38bdf8',
    lines: [
      { speaker: 'DAN_NU:Thủy', speakerLabel: 'Thủy', text: 'Ngắm cả đại đô thị với sân bay từ trên đảo mây xuống đẹp mê hồn luôn!' },
      { speaker: 'DAN_NAM:Đạt', speakerLabel: 'Đạt', text: 'Thác nước đổ xuống mây trắng xóa, lại có cả đường băng cho máy bay đáp lên đảo nữa chứ.' },
    ],
  },
  {
    id: 'city_sky_village',
    scope: 'city',
    district: 'Làng Trên Mây & Khinh khí cầu',
    x: -182,
    z: 54,
    accent: '#f472b6',
    lines: [
      { speaker: 'DAN_NAM:Hoàng', speakerLabel: 'Hoàng', text: 'Nhìn khinh khí cầu bay quanh cối xay gió trên không trung cứ như thế giới cổ tích vậy.' },
      { speaker: 'DAN_NU:Yến', speakerLabel: 'Yến', text: 'Chút nữa mình xuống sân bay lấy máy bay bay một vòng qua đảo Thiên Văn nha!' },
    ],
  },
];

export const EVERYDAY_OFFICE_CHATTER: ChatterScene[] = [
  {
    id: 'office_reception',
    scope: 'office',
    floor: 0,
    district: 'Sảnh lễ tân T0',
    x: 0,
    z: -5.5,
    accent: '#a9e05f',
    lines: [
      { speaker: 'GIA LINH', speakerLabel: 'Gia Linh', text: 'Sáng nay có đoàn khách đối tác ghé thăm lúc mười giờ nhé.' },
      { speaker: 'NV_NAM:Minh', speakerLabel: 'Minh', text: 'Cảm ơn Gia Linh nha, anh chuẩn bị xong phòng họp rồi!' },
    ],
  },
  {
    id: 'office_canteen',
    scope: 'office',
    floor: 1,
    district: 'Nhà ăn T1',
    x: -5.6,
    z: -1.4,
    accent: '#fbbf24',
    lines: [
      { speaker: 'NHÀ ĂN', speakerLabel: 'Cô bếp trưởng', text: 'Trưa nay có sườn xào chua ngọt với canh chua cá lóc nóng hổi nha.' },
      { speaker: 'NV_NU:Ngọc', speakerLabel: 'Ngọc', text: 'Món tủ của tụi em luôn, cô cho em xin thêm chén canh ạ!' },
    ],
  },
  {
    id: 'office_dev_talk',
    scope: 'office',
    floor: -1,
    district: 'Khu làm việc',
    x: -2,
    z: -2,
    accent: '#00f5ff',
    lines: [
      { speaker: 'NV_NAM:Tùng', speakerLabel: 'Tùng', text: 'Bản dựng màn chơi mới chạy mượt lắm rồi, anh em xem thử đi!' },
      { speaker: 'NV_NU:Trâm', speakerLabel: 'Trâm', text: 'Màu sắc tươi quá, mình chỉnh lại ánh sáng xíu nữa là chuẩn.' },
    ],
  },
  {
    id: 'office_water_break',
    scope: 'office',
    floor: -1,
    district: 'Góc nghỉ giải lao',
    x: -10,
    z: 1.5,
    accent: '#7dd3fc',
    lines: [
      { speaker: 'NV_NU:Mai', speakerLabel: 'Mai', text: 'Đi lấy ly nước mát nghỉ mắt năm phút rồi làm tiếp nhé.' },
      { speaker: 'NV_NAM:Hoàng', speakerLabel: 'Hoàng', text: 'Chiều nay xong việc tụi mình rủ nhau ra quán café dưới phố nha.' },
    ],
  },
  {
    id: 'office_printer',
    scope: 'office',
    floor: -1,
    district: 'Góc máy in',
    x: 10,
    z: 1.5,
    accent: '#c084fc',
    lines: [
      { speaker: 'NV_NAM:Phúc', speakerLabel: 'Phúc', text: 'Ai in xong kịch bản tập ba chưa, cho mình xem bản thảo với?' },
      { speaker: 'NV_NU:Yến', speakerLabel: 'Yến', text: 'Đang chạy ra trang cuối đây, cậu cầm mang lên phòng họp luôn nhé.' },
    ],
  },
  {
    id: 'office_exec_chat',
    scope: 'office',
    floor: 6,
    district: 'Ban điều hành T6',
    x: 0,
    z: -2.5,
    accent: '#e9c78c',
    lines: [
      { speaker: 'CHỦ TỊCH', speakerLabel: 'Chủ tịch Phạm Đức Việt', text: 'Tuấn ơi, tiến độ các đội tuần này thế nào rồi em?' },
      { speaker: 'GIÁM ĐỐC', speakerLabel: 'Giám đốc Đào Anh Tuấn', text: 'Dạ anh em đang làm rất hào hứng ạ, tối nay có bản chạy thử mới!' },
    ],
  },
];

export function buildSeasonalChatterScene(
  season: RealTimeSeason,
  isNight: boolean,
  scope: 'city' | 'office'
): ChatterScene {
  if (season === 'tet') {
    return {
      id: `season_tet_${scope}`,
      scope,
      floor: scope === 'office' ? 0 : undefined,
      district: scope === 'office' ? 'Sảnh trang trí Tết' : 'Phố hoa Tết NEXUS',
      x: 0,
      z: scope === 'office' ? 2 : 16,
      accent: '#facc15',
      lines: [
        { speaker: 'DAN_NU:Ngọc', speakerLabel: 'Ngọc', text: 'Hoa đào với hoa mai nở rực rỡ quá, không khí Tết ngập tràn rồi!' },
        { speaker: 'DAN_NAM:Minh', speakerLabel: 'Minh', text: 'Tối nay cả xóm ra xem pháo hoa ở quảng trường nha!' },
      ],
    };
  }
  if (season === 'winter') {
    return {
      id: `season_winter_${scope}`,
      scope,
      floor: scope === 'office' ? 1 : undefined,
      district: scope === 'office' ? 'Góc ấm nhà ăn' : 'Quảng trường tuyết rơi',
      x: 8,
      z: scope === 'office' ? 2 : 12,
      accent: '#bae6fd',
      lines: [
        { speaker: 'DAN_NU:Thảo', speakerLabel: 'Thảo', text: 'Trời se lạnh tuyết rơi đẹp thật, làm ly ca cao nóng thôi!' },
        { speaker: 'DAN_NAM:Tùng', speakerLabel: 'Tùng', text: 'Đứng chụp hình cạnh người tuyết trước công ty lung linh lắm đó.' },
      ],
    };
  }
  if (isNight) {
    return {
      id: `season_night_${scope}`,
      scope,
      floor: scope === 'office' ? -1 : undefined,
      district: scope === 'office' ? 'Văn phòng ca tối' : 'Phố đêm lung linh',
      x: scope === 'office' ? 0 : -12,
      z: scope === 'office' ? 3 : 16,
      accent: '#fde68a',
      lines: [
        { speaker: 'DAN_NU:Vy', speakerLabel: 'Vy', text: 'Buổi tối đèn đường lên sáng rực cả khu đô thị luôn!' },
        { speaker: 'DAN_NAM:Nam', speakerLabel: 'Nam', text: 'Mát trời thế này đi dạo quanh công viên thư giãn cực kỳ.' },
      ],
    };
  }
  return scope === 'office' ? EVERYDAY_OFFICE_CHATTER[2] : EVERYDAY_CITY_CHATTER[0];
}

export function pickNextChatterScene(params: {
  scope: 'city' | 'office';
  floor?: number;
  season: RealTimeSeason;
  isNight: boolean;
  lastId?: string;
  includeSeasonal?: boolean;
}): ChatterScene {
  const { scope, floor, season, isNight, lastId, includeSeasonal = false } = params;
  if (includeSeasonal && (season === 'tet' || season === 'winter' || isNight)) {
    const seasonal = buildSeasonalChatterScene(season, isNight, scope);
    if (seasonal.id !== lastId) return seasonal;
  }

  let pool: ChatterScene[];
  if (scope === 'office') {
    const floorMatches = EVERYDAY_OFFICE_CHATTER.filter(
      (s) => s.floor === -1 || (floor !== undefined && s.floor === floor)
    );
    pool = floorMatches.length > 0 ? floorMatches : EVERYDAY_OFFICE_CHATTER;
  } else {
    pool = EVERYDAY_CITY_CHATTER;
  }

  const filtered = pool.filter((s) => s.id !== lastId);
  const finalPool = filtered.length > 0 ? filtered : pool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}
