import {
  FilmCharacterProfile,
  FilmLocationProfile,
  FilmProjectState,
  FilmScene,
  FilmSubtitleCue,
  FilmVideoClipVersion,
} from '../types/film';

export interface PdfWorkflowStep {
  step: string;
  title: string;
  detail: string;
}

export interface PdfChecklistItem {
  id: string;
  label: string;
}

export interface PdfMusicCue {
  range: string;
  mood: string;
}

export const PDF_WORKFLOW_STEPS: PdfWorkflowStep[] = [
  {
    step: '01',
    title: 'Khóa ý tưởng & thông số phim',
    detail: 'Chốt thời lượng 05:00 (300 giây), 12 phân cảnh, tỷ lệ 16:9 1080p và tông màu neon xanh cyan - tím.',
  },
  {
    step: '02',
    title: 'Khóa hồ sơ nhân vật & bối cảnh',
    detail: 'Đảm bảo tạo hình Chủ tịch, Giám đốc, Trưởng kỹ thuật, NEXUS AI và 11 bối cảnh nhất quán xuyên suốt.',
  },
  {
    step: '03',
    title: 'Hoàn thiện kịch bản & lời thoại',
    detail: 'Đồng bộ lời dẫn, thoại ngắn và nhịp cảm xúc cho từng phân cảnh từ Cảnh 01 đến Cảnh 12.',
  },
  {
    step: '04',
    title: 'Thiết kế storyboard & chuyển động máy',
    detail: 'Xác định bố cục khung hình, cỡ cảnh và prompt video riêng cho mỗi cú máy.',
  },
  {
    step: '05',
    title: 'Dựng clip 12 cảnh có nhân vật AI động',
    detail: 'Kết nối toàn bộ 12 clip MP4 tích hợp chuyển động hologram NEXUS AI và ảnh nhân vật đồng hành.',
  },
  {
    step: '06',
    title: 'Thu âm lồng tiếng & đồng bộ phụ đề',
    detail: 'Tạo giọng đọc tiếng Việt theo từng nhân vật và khớp thời gian hiển thị phụ đề SRT.',
  },
  {
    step: '07',
    title: 'Hòa âm nhạc nền & hiệu ứng',
    detail: 'Điều chỉnh cân bằng âm lượng thoại, nhạc điện ảnh, SFX công nghệ và âm thanh gốc của clip.',
  },
  {
    step: '08',
    title: 'Kiểm tra tổng thể & bàn giao',
    detail: 'Xem lại toàn bộ phim trên rạp chiếu tích hợp, rà soát checklist và xuất tệp hoàn chỉnh.',
  },
];

export const PDF_ACCEPTANCE_CHECKLIST: PdfChecklistItem[] = [
  { id: 'dur_300', label: 'Tổng thời lượng bản dựng đạt đúng 05:00 (300 giây)' },
  { id: 'all_12_scenes', label: 'Đầy đủ 12 phân cảnh kết nối đúng thứ tự cốt truyện' },
  { id: 'ai_motion', label: 'Mỗi cảnh đều có chuyển động nhân vật NEXUS AI mượt mà' },
  { id: 'consistent_cast', label: 'Tạo hình nhân vật và trang phục nhất quán toàn phim' },
  { id: 'vn_subtitles', label: 'Phụ đề tiếng Việt chính xác, dễ đọc và đúng nhịp thoại' },
  { id: 'audio_balance', label: 'Âm lượng lời thoại rõ ràng, không bị nhạc nền lấn át' },
  { id: 'branding', label: 'Hiển thị đầy đủ nhận diện NEXUS AI và khẩu hiệu kết phim' },
];

export const PDF_MUSIC_CUES: PdfMusicCue[] = [
  { range: '00:00 - 00:40', mood: 'Ambient Sci-Fi mở màn' },
  { range: '00:40 - 01:30', mood: 'Pulse công nghệ tăng nhịp' },
  { range: '01:30 - 02:20', mood: 'Synth trầm lắng & suy tư' },
  { range: '02:20 - 03:20', mood: 'Orchestral điện tử xây cao trào' },
  { range: '03:20 - 04:15', mood: 'Epic Cyber Drop bùng nổ' },
  { range: '04:15 - 05:00', mood: 'Outro hy vọng & vang vọng' },
];

function formatMmSs(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function createDefaultBuiltinClip(
  sceneNumber: number,
  durationSec: number
): FilmVideoClipVersion {
  const padded = String(sceneNumber).padStart(2, '0');
  const assetPath = `/assets/scenes/scene_${padded}.mp4`;
  return {
    id: `builtin-clip-scene-${padded}`,
    sceneNumber,
    assetId: `builtin:${assetPath}`,
    fileName: `scene_${padded}.mp4`,
    sourceTool: 'Google Veo',
    durationSec,
    width: 1280,
    height: 720,
    trimStartSec: 0,
    trimEndSec: durationSec,
    orderIndex: 0,
    createdAt: 0,
    notes: `Bản dựng Cảnh ${padded} có chuyển động nhân vật NEXUS AI`,
  };
}

export function buildSubtitlesFromScenes(scenes: FilmScene[]): FilmSubtitleCue[] {
  const cues: FilmSubtitleCue[] = [];
  for (const scene of scenes) {
    for (const d of scene.dialogues) {
      const startSec = scene.startSec + d.offsetSec;
      const endSec = Math.min(scene.endSec, startSec + d.durationSec);
      cues.push({
        id: `sub-${scene.sceneNumber}-${d.id}`,
        sceneNumber: scene.sceneNumber,
        speaker: d.speaker,
        startSec,
        endSec,
        text: d.text,
      });
    }
  }
  return cues.sort((a, b) => a.startSec - b.startSec);
}

const DEFAULT_CHARACTERS: FilmCharacterProfile[] = [
  {
    id: 'char-chairman',
    code: 'NV-01',
    name: 'Chủ tịch Minh Khang',
    role: 'Nhà sáng lập & Chủ tịch NEXUS',
    age: '48 tuổi',
    personality: 'Điềm tĩnh, tầm nhìn xa, quyết đoán nhưng luôn lắng nghe đội ngũ.',
    outfit: 'Suit xanh navy cao cấp, cà vạt lụa tối màu, huy hiệu NEXUS trên ve áo.',
    voiceDescription: 'Trầm ấm, uy quyền, rõ từng chữ.',
    defaultVoice: 'Charon',
    voiceStylePrompt: 'Giọng nam trưởng thành, điềm đạm, truyền cảm hứng chiến lược.',
    svgVariant: 'chairman',
    customImageAssetIds: [],
    notes: 'Xuất hiện ở phòng Chủ tịch, phòng họp và đại lễ đường.',
  },
  {
    id: 'char-director',
    code: 'NV-02',
    name: 'Giám đốc Hoàng Nam',
    role: 'Giám đốc điều hành công nghệ',
    age: '39 tuổi',
    personality: 'Năng động, sắc bén, thực tế, dẫn dắt triển khai dự án.',
    outfit: 'Áo blazer xám than, sơ mi trắng cổ mở, đồng hồ thông minh.',
    voiceDescription: 'Khỏe khoắn, dứt khoát, hiện đại.',
    defaultVoice: 'Fenrir',
    voiceStylePrompt: 'Giọng nam năng lượng, tự tin, tốc độ nói vừa phải.',
    svgVariant: 'director',
    customImageAssetIds: [],
    notes: 'Điều phối chiến dịch cùng phòng kỹ thuật và trung tâm AI.',
  },
  {
    id: 'char-tech',
    code: 'NV-03',
    name: 'Trưởng nhóm Bảo Linh',
    role: 'Kiến trúc sư trưởng hệ thống AI',
    age: '30 tuổi',
    personality: 'Thông minh, tận tâm, sáng tạo, xử lý áp lực xuất sắc.',
    outfit: 'Áo khoác công nghệ trắng - xanh cyan, thẻ nhân viên kỹ thuật.',
    voiceDescription: 'Sáng rõ, linh hoạt, nhiệt huyết.',
    defaultVoice: 'Kore',
    voiceStylePrompt: 'Giọng nữ trẻ trung, thông minh, mạch lạc.',
    svgVariant: 'tech',
    customImageAssetIds: [],
    notes: 'Trực tiếp huấn luyện và hiệu chỉnh lõi NEXUS AI.',
  },
  {
    id: 'char-ai',
    code: 'NV-04',
    name: 'NEXUS AI',
    role: 'Thực thể trí tuệ nhân tạo trung tâm',
    age: 'Thế hệ 4.0',
    personality: 'Chính xác, thấu cảm, đồng hành cùng con người.',
    outfit: 'Hình thái hologram bán trong suốt phát sáng xanh cyan và tím neon.',
    voiceDescription: 'Trong trẻo, hơi vang không gian số, dễ chịu.',
    defaultVoice: 'Zephyr',
    voiceStylePrompt: 'Giọng AI tương lai ấm áp, chuẩn xác, nhịp điệu mượt mà.',
    svgVariant: 'ai',
    customImageAssetIds: [],
    notes: 'Hiện diện trong cả 12 phân cảnh với hiệu ứng chuyển động hologram.',
  },
  {
    id: 'char-team',
    code: 'NV-05',
    name: 'Đội ngũ Kỹ sư NEXUS',
    role: 'Lực lượng phát triển lõi & vận hành',
    age: '24 - 35 tuổi',
    personality: 'Đoàn kết, nhiệt tình, sáng tạo không ngừng.',
    outfit: 'Đồng phục công nghệ tối màu điểm viền neon xanh.',
    voiceDescription: 'Đồng thanh trẻ trung, hào hứng.',
    defaultVoice: 'Puck',
    voiceStylePrompt: 'Giọng tập thể trẻ, nhiệt huyết.',
    svgVariant: 'team',
    customImageAssetIds: [],
    notes: 'Làm việc tại phòng Dev Lab và phòng hội nghị.',
  },
  {
    id: 'char-dancers',
    code: 'NV-06',
    name: 'Nhóm Trình diễn Vũ đạo',
    role: 'Đội nghệ sĩ biểu diễn LED',
    age: '20 - 27 tuổi',
    personality: 'Sôi động, cá tính, bùng nổ sân khấu.',
    outfit: 'Trang phục cyberpunk phản quang xanh cyan và hồng magenta.',
    voiceDescription: 'Tươi vui, giàu năng lượng.',
    defaultVoice: 'Puck',
    voiceStylePrompt: 'Không khí lễ hội, sôi nổi.',
    svgVariant: 'dancers',
    customImageAssetIds: [],
    notes: 'Biểu diễn tại Dance Studio và đêm ra mắt.',
  },
];

const DEFAULT_LOCATIONS: FilmLocationProfile[] = [
  {
    id: 'loc-city',
    code: 'BC-01',
    name: 'Đô thị công nghệ NEXUS',
    floor: 'Toàn cảnh ngoài trời',
    description: 'Thủ đô tương lai sầm uất với tháp kính, tàu trên cao và ánh đèn neon phản chiếu.',
    lightingPalette: 'Xanh đêm sâu, cyan, vàng ấm từ phố xá',
    svgVariant: 'city',
  },
  {
    id: 'loc-hq',
    code: 'BC-02',
    name: 'Trụ sở chính NEXUS',
    floor: 'Mặt tiền tòa tháp',
    description: 'Tòa nhà biểu tượng với mặt kính cong và vòng sáng logo trên đỉnh.',
    lightingPalette: 'Xanh điện, tím violet, ánh sáng bình minh',
    svgVariant: 'hq',
  },
  {
    id: 'loc-lobby',
    code: 'BC-03',
    name: 'Sảnh lễ tân trung tâm',
    floor: 'Tầng 1',
    description: 'Không gian kính cao tầng, màn hình LED chào đón và luồng ánh sáng dẫn hướng.',
    lightingPalette: 'Trắng mát, xanh cyan',
    svgVariant: 'lobby',
  },
  {
    id: 'loc-chairman',
    code: 'BC-04',
    name: 'Văn phòng Chủ tịch',
    floor: 'Tầng 38',
    description: 'Tầm nhìn toàn cảnh thành phố, bàn gỗ tối màu và màn hình holographic.',
    lightingPalette: 'Vàng champagne, xanh đậm',
    svgVariant: 'chairman_office',
  },
  {
    id: 'loc-director',
    code: 'BC-05',
    name: 'Phòng làm việc Giám đốc',
    floor: 'Tầng 32',
    description: 'Bàn điều hành đa màn hình kết nối dữ liệu thời gian thực toàn tập đoàn.',
    lightingPalette: 'Xanh dương, trắng sắc nét',
    svgVariant: 'director_office',
  },
  {
    id: 'loc-boardroom',
    code: 'BC-06',
    name: 'Phòng họp chiến lược',
    floor: 'Tầng 30',
    description: 'Bàn họp tròn trung tâm chiếu sa bàn 3D và biểu đồ AI.',
    lightingPalette: 'Cyan, xám bạc, ánh đèn điểm',
    svgVariant: 'boardroom',
  },
  {
    id: 'loc-ai-center',
    code: 'BC-07',
    name: 'Trung tâm dữ liệu NEXUS AI',
    floor: 'Tầng 18',
    description: 'Hàng trăm tủ máy chủ ánh sáng xanh tím cùng quả cầu lõi AI ở giữa.',
    lightingPalette: 'Tím neon, xanh cyan cường độ cao',
    svgVariant: 'ai_center',
  },
  {
    id: 'loc-dev-lab',
    code: 'BC-08',
    name: 'Phòng thí nghiệm phát triển',
    floor: 'Tầng 14',
    description: 'Nơi kỹ sư thiết kế giao diện, huấn luyện mô hình và thử nghiệm bản dựng.',
    lightingPalette: 'Xanh lá mát, cyan, ánh sáng bàn làm việc',
    svgVariant: 'dev_lab',
  },
  {
    id: 'loc-virtual',
    code: 'BC-09',
    name: 'Không gian thực tế ảo',
    floor: 'Mô phỏng số',
    description: 'Thế giới dữ liệu 3D nơi NEXUS AI tương tác trực quan với con người.',
    lightingPalette: 'Hồng magenta, tím, xanh neon',
    svgVariant: 'virtual_world',
  },
  {
    id: 'loc-auditorium',
    code: 'BC-10',
    name: 'Đại lễ đường ra mắt',
    floor: 'Tầng 5',
    description: 'Sân khấu lớn sức chứa hàng nghìn khán giả với màn hình cong 180 độ.',
    lightingPalette: 'Xanh điện, trắng spotlight, vàng vinh quang',
    svgVariant: 'auditorium',
  },
  {
    id: 'loc-dance',
    code: 'BC-11',
    name: 'NEXUS Dance Studio',
    floor: 'Tầng 8',
    description: 'Sân khấu vũ đạo phản sáng sàn LED đồng bộ theo nhịp nhạc điện tử.',
    lightingPalette: 'Hồng neon, tím violet, xanh cyan',
    svgVariant: 'dance_studio',
  },
];

interface SceneSeed {
  sceneNumber: number;
  actTitle: string;
  title: string;
  durationSec: number;
  visualSummary: string;
  narrationSummary: string;
  audioNote: string;
  musicMood: string;
  englishPrompt: string;
  characterIds: string[];
  locationIds: string[];
  speaker: string;
  speakerId: string;
  dialogue: string;
}

const SCENE_SEEDS: SceneSeed[] = [
  {
    sceneNumber: 1,
    actTitle: 'Hồi I — Bình minh công nghệ',
    title: 'Đô thị thức giấc',
    durationSec: 20,
    visualSummary: 'Flycam lướt qua thủ đô hiện đại lúc bình minh, hologram NEXUS AI hiện lên chào mừng giữa không trung.',
    narrationSummary: 'Một kỷ nguyên mới bắt đầu khi công nghệ hòa nhịp cùng nhịp sống đô thị.',
    audioNote: 'Gió nhẹ, âm ambient mở màn, tiếng chime công nghệ.',
    musicMood: 'Ambient Sci-Fi mở màn',
    englishPrompt: 'Aerial sunrise over futuristic metropolis with glowing holographic AI avatar welcoming the city, cinematic 16:9.',
    characterIds: ['char-ai'],
    locationIds: ['loc-city'],
    speaker: 'NEXUS AI',
    speakerId: 'char-ai',
    dialogue: 'Chào mừng đến với NEXUS — nơi trí tuệ nhân tạo đồng hành cùng tương lai của con người.',
  },
  {
    sceneNumber: 2,
    actTitle: 'Hồi I — Bình minh công nghệ',
    title: 'Tòa tháp biểu tượng',
    durationSec: 20,
    visualSummary: 'Cận cảnh trụ sở chính NEXUS phản chiếu mây sáng, lõi năng lượng xanh quay quanh hologram NEXUS AI.',
    narrationSummary: 'Giữa trung tâm thành phố, trụ sở NEXUS kết nối hàng triệu dữ liệu mỗi giây.',
    audioNote: 'Nhịp bass nhẹ dẫn vào sảnh chính.',
    musicMood: 'Ambient Sci-Fi mở màn',
    englishPrompt: 'Hero low-angle shot of glass NEXUS headquarters tower with animated glowing AI hologram orbiting.',
    characterIds: ['char-ai', 'char-chairman'],
    locationIds: ['loc-hq'],
    speaker: 'Chủ tịch Minh Khang',
    speakerId: 'char-chairman',
    dialogue: 'Mỗi tầng của tòa nhà này được dựng nên để biến những ý tưởng táo bạo thành hiện thực.',
  },
  {
    sceneNumber: 3,
    actTitle: 'Hồi I — Bình minh công nghệ',
    title: 'Tầm nhìn từ phòng Chủ tịch',
    durationSec: 25,
    visualSummary: 'Chủ tịch đứng cạnh cửa kính tầng 38, NEXUS AI trình chiếu bản đồ sáng tạo toàn thành phố.',
    narrationSummary: 'Tầm nhìn chiến lược luôn bắt đầu từ sự lắng nghe và niềm tin vào con người.',
    audioNote: 'Hiệu ứng vuốt hologram mềm mại.',
    musicMood: 'Pulse công nghệ tăng nhịp',
    englishPrompt: 'Chairman in modern glass office looking at animated holographic AI assistant projecting city map.',
    characterIds: ['char-chairman', 'char-ai'],
    locationIds: ['loc-chairman'],
    speaker: 'Chủ tịch Minh Khang',
    speakerId: 'char-chairman',
    dialogue: 'NEXUS, hãy cho tôi thấy những cơ hội kết nối lớn nhất của năm nay.',
  },
  {
    sceneNumber: 4,
    actTitle: 'Hồi I — Bình minh công nghệ',
    title: 'Trung tâm điều hành Giám đốc',
    durationSec: 25,
    visualSummary: 'Giám đốc Hoàng Nam kiểm tra tiến độ trên tường màn hình động cùng NEXUS AI xoay vòng dữ liệu.',
    narrationSummary: 'Mọi bộ phận đồng bộ theo thời gian thực để sẵn sàng cho cột mốc bứt phá.',
    audioNote: 'Tiếng thông báo dữ liệu nhịp nhàng.',
    musicMood: 'Pulse công nghệ tăng nhịp',
    englishPrompt: 'Executive director reviewing real-time holographic dashboards with floating NEXUS AI avatar.',
    characterIds: ['char-director', 'char-ai'],
    locationIds: ['loc-director'],
    speaker: 'Giám đốc Hoàng Nam',
    speakerId: 'char-director',
    dialogue: 'Toàn bộ các đội đã sẵn sàng. Chỉ còn 48 giờ trước thời khắc kích hoạt.',
  },
  {
    sceneNumber: 5,
    actTitle: 'Hồi II — Kiến tạo lõi thông minh',
    title: 'Phòng họp chiến lược',
    durationSec: 25,
    visualSummary: 'Ban lãnh đạo và nhóm kỹ sư quây quanh bàn họp 3D với mô hình NEXUS AI chuyển động ở trung tâm.',
    narrationSummary: 'Sự phối hợp giữa lãnh đạo và kỹ sư mở ra giải pháp vượt giới hạn.',
    audioNote: 'Âm nền phòng họp yên tĩnh, nhấn âm trầm.',
    musicMood: 'Synth trầm lắng & suy tư',
    englishPrompt: 'Futuristic boardroom with glowing animated AI core hologram above the conference table.',
    characterIds: ['char-chairman', 'char-director', 'char-tech', 'char-ai'],
    locationIds: ['loc-boardroom'],
    speaker: 'Trưởng nhóm Bảo Linh',
    speakerId: 'char-tech',
    dialogue: 'Thuật toán mới giúp phản hồi tự nhiên hơn gấp ba lần và bảo mật tuyệt đối.',
  },
  {
    sceneNumber: 6,
    actTitle: 'Hồi II — Kiến tạo lõi thông minh',
    title: 'Hơi thở của phòng Dev Lab',
    durationSec: 25,
    visualSummary: 'Kỹ sư làm việc tập trung dưới ánh đèn cyan, hologram NEXUS AI lướt qua từng màn hình kiểm thử.',
    narrationSummary: 'Từng dòng mã được tinh chỉnh tỉ mỉ bằng cả trí tuệ lẫn nhiệt huyết.',
    audioNote: 'Tiếng gõ phím nhẹ hòa nhịp synth.',
    musicMood: 'Synth trầm lắng & suy tư',
    englishPrompt: 'Developers collaborating in neon lab with floating glowing AI hologram gliding past screens.',
    characterIds: ['char-tech', 'char-team', 'char-ai'],
    locationIds: ['loc-dev-lab'],
    speaker: 'NEXUS AI',
    speakerId: 'char-ai',
    dialogue: 'Phát hiện 100% mô-đun giao tiếp đã đồng bộ ổn định.',
  },
  {
    sceneNumber: 7,
    actTitle: 'Hồi II — Kiến tạo lõi thông minh',
    title: 'Đánh thức lõi dữ liệu',
    durationSec: 30,
    visualSummary: 'Giữa trung tâm máy chủ khổng lồ, nhân vật NEXUS AI tỏa sáng trong vòng năng lượng quỹ đạo xoay nhanh.',
    narrationSummary: 'Lõi trí tuệ nhân tạo chính thức bừng sáng, kết nối tri thức từ mọi giác quan.',
    audioNote: 'Âm bass cộng hưởng và tiếng khởi động năng lượng.',
    musicMood: 'Orchestral điện tử xây cao trào',
    englishPrompt: 'Server hall data center with glowing holographic NEXUS AI avatar inside rotating orbital energy ring.',
    characterIds: ['char-ai', 'char-tech'],
    locationIds: ['loc-ai-center'],
    speaker: 'Trưởng nhóm Bảo Linh',
    speakerId: 'char-tech',
    dialogue: 'Lõi trung tâm đã trực tuyến! NEXUS AI chính thức thức giấc.',
  },
  {
    sceneNumber: 8,
    actTitle: 'Hồi III — Bứt phá giới hạn',
    title: 'Bước vào thế giới ảo',
    durationSec: 30,
    visualSummary: 'Không gian số 3D mở rộng vô tận với NEXUS AI dẫn đường qua các dòng ánh sáng dữ liệu.',
    narrationSummary: 'Khoảng cách địa lý biến mất trong không gian tương tác trực quan của tương lai.',
    audioNote: 'Hiệu ứng swoosh không gian và hợp âm mở rộng.',
    musicMood: 'Orchestral điện tử xây cao trào',
    englishPrompt: 'Cybernetic virtual reality universe with dynamic animated NEXUS AI avatar guiding light streams.',
    characterIds: ['char-ai', 'char-director', 'char-tech'],
    locationIds: ['loc-virtual'],
    speaker: 'NEXUS AI',
    speakerId: 'char-ai',
    dialogue: 'Mọi ý tưởng đều có thể thử nghiệm ngay trong không gian mô phỏng này.',
  },
  {
    sceneNumber: 9,
    actTitle: 'Hồi III — Bứt phá giới hạn',
    title: 'Vũ điệu ánh sáng sân khấu',
    durationSec: 30,
    visualSummary: 'Tại Dance Studio, ánh đèn neon bùng nổ đồng bộ cùng chuyển động của NEXUS AI và nhóm vũ đạo.',
    narrationSummary: 'Công nghệ không khô khan — công nghệ thăng hoa cùng âm nhạc và cảm xúc.',
    audioNote: 'Drop nhạc điện tử sôi động, tiếng vỗ tay nhẹ.',
    musicMood: 'Epic Cyber Drop bùng nổ',
    englishPrompt: 'Vibrant neon LED dance studio with holographic AI figure pulsing to music lights.',
    characterIds: ['char-ai', 'char-dancers'],
    locationIds: ['loc-dance'],
    speaker: 'Giám đốc Hoàng Nam',
    speakerId: 'char-director',
    dialogue: 'Đó chính là tinh thần NEXUS: sáng tạo, trẻ trung và đầy năng lượng!',
  },
  {
    sceneNumber: 10,
    actTitle: 'Hồi IV — Tương lai hội tụ',
    title: 'Đêm ra mắt tại Đại lễ đường',
    durationSec: 25,
    visualSummary: 'Đại lễ đường sáng rực spotlight, NEXUS AI bay lên sân khấu chính trước hàng nghìn khán giả.',
    narrationSummary: 'Khoảnh khắc cả thành phố cùng chứng kiến bước ngoặt mới của công nghệ.',
    audioNote: 'Tiếng khán giả reo hò, nhạc cao trào.',
    musicMood: 'Epic Cyber Drop bùng nổ',
    englishPrompt: 'Packed futuristic auditorium launch event with glowing NEXUS AI hologram rising on stage.',
    characterIds: ['char-chairman', 'char-director', 'char-tech', 'char-ai'],
    locationIds: ['loc-auditorium'],
    speaker: 'Chủ tịch Minh Khang',
    speakerId: 'char-chairman',
    dialogue: 'Tương lai không phải điều ta chờ đợi, mà là điều chúng ta cùng nhau kiến tạo.',
  },
  {
    sceneNumber: 11,
    actTitle: 'Hồi IV — Tương lai hội tụ',
    title: 'Kết nối triệu trái tim',
    durationSec: 25,
    visualSummary: 'Mạng lưới ánh sáng lan tỏa khắp bản đồ thủ đô, NEXUS AI mỉm cười cạnh hình ảnh các nhân vật đồng hành.',
    narrationSummary: 'Từ phòng thí nghiệm đến từng góc phố, sáng tạo lan tỏa giá trị thiết thực.',
    audioNote: 'Hợp âm ấm áp dần dịu xuống.',
    musicMood: 'Outro hy vọng & vang vọng',
    englishPrompt: 'Golden and cyan network lights spreading across capital city with animated AI hologram and companion portraits.',
    characterIds: ['char-ai', 'char-chairman', 'char-director', 'char-tech'],
    locationIds: ['loc-city', 'loc-lobby'],
    speaker: 'NEXUS AI',
    speakerId: 'char-ai',
    dialogue: 'Cảm ơn vì đã cùng tôi viết nên chương mới cho thành phố này.',
  },
  {
    sceneNumber: 12,
    actTitle: 'Hồi IV — Tương lai hội tụ',
    title: 'NEXUS — Khởi nguồn tương lai',
    durationSec: 20,
    visualSummary: 'Logo NEXUS bừng sáng cùng hologram NEXUS AI khép lại vòng quỹ đạo và thông điệp kết phim.',
    narrationSummary: 'Hành trình hôm nay mới chỉ là khởi đầu cho những điều kỳ diệu phía trước.',
    audioNote: 'Âm outro ngân dài, kết thúc dứt khoát.',
    musicMood: 'Outro hy vọng & vang vọng',
    englishPrompt: 'Epic closing title frame with glowing NEXUS emblem and holographic AI fading into starlight.',
    characterIds: ['char-ai'],
    locationIds: ['loc-hq'],
    speaker: 'NEXUS AI',
    speakerId: 'char-ai',
    dialogue: 'NEXUS — Công nghệ phục vụ con người, hướng tới tương lai.',
  },
];

function buildInitialScenes(): FilmScene[] {
  let cursor = 0;
  return SCENE_SEEDS.map((seed) => {
    const startSec = cursor;
    const endSec = cursor + seed.durationSec;
    cursor = endSec;
    const builtinClip = createDefaultBuiltinClip(seed.sceneNumber, seed.durationSec);
    return {
      sceneNumber: seed.sceneNumber,
      actTitle: seed.actTitle,
      title: seed.title,
      timecodeLabel: `${formatMmSs(startSec)} - ${formatMmSs(endSec)}`,
      startSec,
      endSec,
      durationSec: seed.durationSec,
      visualSummary: seed.visualSummary,
      narrationSummary: seed.narrationSummary,
      audioNote: seed.audioNote,
      musicMood: seed.musicMood,
      englishPrompt: seed.englishPrompt,
      characterIds: seed.characterIds,
      locationIds: seed.locationIds,
      dialogues: [
        {
          id: `dlg-${seed.sceneNumber}-1`,
          speaker: seed.speaker,
          characterId: seed.speakerId,
          text: seed.dialogue,
          offsetSec: 2,
          durationSec: Math.max(4, Math.min(seed.durationSec - 4, 9)),
        },
      ],
      shots: [
        {
          id: `shot-${seed.sceneNumber}-1`,
          sceneNumber: seed.sceneNumber,
          shotOrder: 1,
          timeRange: `00:00 - ${formatMmSs(Math.floor(seed.durationSec / 2))}`,
          startOffsetSec: 0,
          endOffsetSec: Math.floor(seed.durationSec / 2),
          cameraMove: 'Push-in mượt mà',
          description: seed.visualSummary,
          veoShotPrompt: seed.englishPrompt,
          storyboardSvgType: 'wide',
        },
        {
          id: `shot-${seed.sceneNumber}-2`,
          sceneNumber: seed.sceneNumber,
          shotOrder: 2,
          timeRange: `${formatMmSs(Math.floor(seed.durationSec / 2))} - ${formatMmSs(seed.durationSec)}`,
          startOffsetSec: Math.floor(seed.durationSec / 2),
          endOffsetSec: seed.durationSec,
          cameraMove: 'Orbital xoay nhẹ theo NEXUS AI',
          description: `Cận cảnh biểu cảm và chuyển động hologram NEXUS AI trong "${seed.title}".`,
          veoShotPrompt: `${seed.englishPrompt} Close-up dynamic motion of holographic AI character.`,
          storyboardSvgType: 'closeup',
        },
      ],
      activeVideoVersionId: builtinClip.id,
      videoVersions: [builtinClip],
    };
  });
}

export function createInitialFilmProjectState(): FilmProjectState {
  const scenes = buildInitialScenes();
  return {
    version: 2,
    updatedAt: Date.now(),
    filmTitle: 'NEXUS: THE FUTURE',
    vietnameseTitle: 'NEXUS: Khởi Nguồn Tương Lai',
    studioName: 'NEXUS FILM STUDIO',
    genre: 'Khoa học viễn tưởng · Điện ảnh thương hiệu',
    era: 'Tương lai gần',
    targetDurationSec: 300,
    targetResolution: '1920x1080',
    aspectRatio: '16:9',
    fps: 30,
    logline:
      'Câu chuyện về hành trình con người và trí tuệ nhân tạo NEXUS AI cùng thắp sáng một đô thị công nghệ hiện đại, giàu cảm xúc.',
    synopsis:
      'Từ bình minh trên thủ đô tương lai đến đêm ra mắt bùng nổ tại Đại lễ đường, 12 phân cảnh đưa người xem đi qua tầm nhìn của Chủ tịch Minh Khang, nhịp điều hành sắc bén của Giám đốc Hoàng Nam, sự sáng tạo của Bảo Linh và chuyển động sống động của thực thể hologram NEXUS AI.',
    masterStylePrompt:
      'Cinematic sci-fi film aesthetic, sleek glass architecture, cyan-violet volumetric neon lighting, glowing animated holographic AI assistant, 16:9 anamorphic lens.',
    negativePrompt: 'blurry, low quality, distorted faces, watermark, text glitch, flicker',
    defaultPosterUrl: '/assets/aistudio/image_7445f783.png',
    characters: DEFAULT_CHARACTERS,
    locations: DEFAULT_LOCATIONS,
    scenes,
    audioTracks: [],
    subtitles: buildSubtitlesFromScenes(scenes),
    mix: {
      videoAudioVolume: 85,
      dialogueVolume: 100,
      musicVolume: 55,
      sfxVolume: 65,
      subtitlesEnabled: true,
    },
    checklistDone: {
      dur_300: true,
      all_12_scenes: true,
      ai_motion: true,
    },
  };
}

export function hydrateFilmProjectDefaults(loaded: FilmProjectState): FilmProjectState {
  let changed = false;
  const nextScenes = loaded.scenes.map((scene) => {
    const builtin = createDefaultBuiltinClip(scene.sceneNumber, scene.durationSec);
    const hasBuiltin = scene.videoVersions.some((v) => v.assetId === builtin.assetId);
    if (hasBuiltin && scene.activeVideoVersionId) {
      return scene;
    }
    changed = true;
    const versions = hasBuiltin ? scene.videoVersions : [builtin, ...scene.videoVersions];
    return {
      ...scene,
      activeVideoVersionId: scene.activeVideoVersionId || builtin.id,
      videoVersions: versions,
    };
  });

  // Auto-migrate legacy 0..1 mix scale (e.g. 0.85, 1, 0.55, 0.65) to 0..100 scale
  let nextMix = loaded.mix;
  if (nextMix) {
    const maxMix = Math.max(
      nextMix.videoAudioVolume,
      nextMix.dialogueVolume,
      nextMix.musicVolume,
      nextMix.sfxVolume
    );
    if (maxMix > 0 && maxMix <= 1) {
      changed = true;
      nextMix = {
        ...nextMix,
        videoAudioVolume: Math.round(nextMix.videoAudioVolume * 100),
        dialogueVolume: Math.round(nextMix.dialogueVolume * 100),
        musicVolume: Math.round(nextMix.musicVolume * 100),
        sfxVolume: Math.round(nextMix.sfxVolume * 100),
      };
    }
  } else {
    changed = true;
    nextMix = {
      videoAudioVolume: 85,
      dialogueVolume: 100,
      musicVolume: 55,
      sfxVolume: 65,
      subtitlesEnabled: true,
    };
  }

  if (!changed) {
    return loaded;
  }

  return {
    ...loaded,
    scenes: nextScenes,
    mix: nextMix,
    subtitles:
      loaded.subtitles && loaded.subtitles.length > 0
        ? loaded.subtitles
        : buildSubtitlesFromScenes(nextScenes),
  };
}
