export type ItemRarity = 'Phổ biến' | 'Hiếm' | 'Sử thi';

export type ItemCategory = 'resource' | 'tool' | 'consumable' | 'component' | 'module';

export interface GameItemDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: ItemRarity;
  category: ItemCategory;
  maxStack: number;
  restore?: {
    health?: number;
    hunger?: number;
    thirst?: number;
    oxygen?: number;
    suitEnergy?: number;
  };
}

export const ITEM_CATALOG: Record<string, GameItemDef> = {
  iron_ore: {
    id: 'iron_ore',
    name: 'Quặng sắt',
    description: 'Khoáng sản cơ bản dùng để chế tạo công cụ và khung căn cứ.',
    icon: '/assets/icons/mining_tool.svg',
    rarity: 'Phổ biến',
    category: 'resource',
    maxStack: 50,
  },
  copper_ore: {
    id: 'copper_ore',
    name: 'Quặng đồng',
    description: 'Dẫn điện tốt, dùng cho linh kiện điện tử và pin.',
    icon: '/assets/icons/energy_cell.svg',
    rarity: 'Phổ biến',
    category: 'resource',
    maxStack: 50,
  },
  titanium: {
    id: 'titanium',
    name: 'Titan',
    description: 'Hợp kim siêu bền chịu nhiệt cho tàu vũ trụ và module cao cấp.',
    icon: '/assets/icons/repair_kit.svg',
    rarity: 'Hiếm',
    category: 'resource',
    maxStack: 30,
  },
  stone: {
    id: 'stone',
    name: 'Đá X-47',
    description: 'Đá tự nhiên dùng làm nền móng và vật liệu thô.',
    icon: '/assets/icons/mining_tool.svg',
    rarity: 'Phổ biến',
    category: 'resource',
    maxStack: 50,
  },
  plant_fiber: {
    id: 'plant_fiber',
    name: 'Sợi thực vật',
    description: 'Sợi sinh học dai từ dương xỉ ngoài hành tinh.',
    icon: '/assets/icons/ration_pack.svg',
    rarity: 'Phổ biến',
    category: 'resource',
    maxStack: 50,
  },
  energy_crystal: {
    id: 'energy_crystal',
    name: 'Tinh thể năng lượng',
    description: 'Tinh thể phát quang chứa năng lượng lượng tử cao.',
    icon: '/assets/icons/energy_cell.svg',
    rarity: 'Sử thi',
    category: 'resource',
    maxStack: 25,
  },
  water_raw: {
    id: 'water_raw',
    name: 'Nước tinh thể',
    description: 'Nước lấy từ hồ X-47, giúp giải khát ngay lập tức.',
    icon: '/assets/icons/water_flask.svg',
    rarity: 'Phổ biến',
    category: 'consumable',
    maxStack: 20,
    restore: { thirst: 35, health: 4 },
  },
  alien_food: {
    id: 'alien_food',
    name: 'Thực phẩm ngoài hành tinh',
    description: 'Nấm & quả ăn được giàu dinh dưỡng trên hành tinh X-47.',
    icon: '/assets/icons/ration_pack.svg',
    rarity: 'Phổ biến',
    category: 'consumable',
    maxStack: 20,
    restore: { hunger: 32, health: 6 },
  },
  electronics: {
    id: 'electronics',
    name: 'Linh kiện điện tử',
    description: 'Mạch xử lý thu hồi từ tàu Ares-IX hoặc chế tạo.',
    icon: '/assets/icons/scanner.svg',
    rarity: 'Hiếm',
    category: 'component',
    maxStack: 25,
  },
  mining_tool: {
    id: 'mining_tool',
    name: 'Công cụ khai thác',
    description: 'Máy khoan plasma cầm tay giúp khai thác quặng nhanh hơn.',
    icon: '/assets/icons/mining_tool.svg',
    rarity: 'Phổ biến',
    category: 'tool',
    maxStack: 1,
  },
  scanner: {
    id: 'scanner',
    name: 'Máy quét tài nguyên',
    description: 'Định vị mạch khoáng sản và tín hiệu sinh học quanh bạn.',
    icon: '/assets/icons/scanner.svg',
    rarity: 'Hiếm',
    category: 'tool',
    maxStack: 1,
  },
  flashlight: {
    id: 'flashlight',
    name: 'Đèn chiếu sáng',
    description: 'Đèn LED cường độ cao cho hang động và ban đêm.',
    icon: '/assets/icons/flashlight.svg',
    rarity: 'Phổ biến',
    category: 'tool',
    maxStack: 1,
  },
  oxygen_tank: {
    id: 'oxygen_tank',
    name: 'Bình Oxy',
    description: 'Bổ sung +45% Oxy cho bộ đồ phi hành gia.',
    icon: '/assets/icons/oxygen_tank.svg',
    rarity: 'Phổ biến',
    category: 'consumable',
    maxStack: 10,
    restore: { oxygen: 45 },
  },
  water_flask: {
    id: 'water_flask',
    name: 'Bình chứa nước',
    description: 'Nước tinh khiết giúp hồi +45% chỉ số Khát.',
    icon: '/assets/icons/water_flask.svg',
    rarity: 'Phổ biến',
    category: 'consumable',
    maxStack: 10,
    restore: { thirst: 45 },
  },
  ration_pack: {
    id: 'ration_pack',
    name: 'Thực phẩm sinh tồn',
    description: 'Khẩu phần cô đặc hồi +45% Đói và +15 Máu.',
    icon: '/assets/icons/ration_pack.svg',
    rarity: 'Phổ biến',
    category: 'consumable',
    maxStack: 10,
    restore: { hunger: 45, health: 15 },
  },
  energy_cell: {
    id: 'energy_cell',
    name: 'Pin năng lượng',
    description: 'Sạc ngay +50% năng lượng bộ đồ.',
    icon: '/assets/icons/energy_cell.svg',
    rarity: 'Hiếm',
    category: 'consumable',
    maxStack: 10,
    restore: { suitEnergy: 50 },
  },
  repair_kit: {
    id: 'repair_kit',
    name: 'Bộ sửa chữa',
    description: 'Hồi phục +40 Máu và vá hư hại bộ đồ sinh tồn.',
    icon: '/assets/icons/repair_kit.svg',
    rarity: 'Hiếm',
    category: 'consumable',
    maxStack: 5,
    restore: { health: 40, suitEnergy: 20 },
  },
  building_module: {
    id: 'building_module',
    name: 'Module xây dựng',
    description: 'Khối cấu trúc đa năng để dựng căn cứ trên X-47.',
    icon: '/assets/icons/repair_kit.svg',
    rarity: 'Hiếm',
    category: 'module',
    maxStack: 20,
  },
};

export interface CraftingRecipe {
  id: string;
  outputId: string;
  outputCount: number;
  ingredients: Array<{ itemId: string; count: number }>;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_mining_tool',
    outputId: 'mining_tool',
    outputCount: 1,
    ingredients: [
      { itemId: 'iron_ore', count: 2 },
      { itemId: 'stone', count: 2 },
    ],
  },
  {
    id: 'craft_flashlight',
    outputId: 'flashlight',
    outputCount: 1,
    ingredients: [
      { itemId: 'copper_ore', count: 2 },
      { itemId: 'energy_crystal', count: 1 },
    ],
  },
  {
    id: 'craft_water_flask',
    outputId: 'water_flask',
    outputCount: 1,
    ingredients: [
      { itemId: 'water_raw', count: 1 },
      { itemId: 'plant_fiber', count: 2 },
    ],
  },
  {
    id: 'craft_oxygen_tank',
    outputId: 'oxygen_tank',
    outputCount: 1,
    ingredients: [
      { itemId: 'iron_ore', count: 2 },
      { itemId: 'plant_fiber', count: 2 },
    ],
  },
  {
    id: 'craft_energy_cell',
    outputId: 'energy_cell',
    outputCount: 1,
    ingredients: [
      { itemId: 'copper_ore', count: 2 },
      { itemId: 'energy_crystal', count: 1 },
    ],
  },
  {
    id: 'craft_scanner',
    outputId: 'scanner',
    outputCount: 1,
    ingredients: [
      { itemId: 'electronics', count: 1 },
      { itemId: 'copper_ore', count: 2 },
    ],
  },
  {
    id: 'craft_repair_kit',
    outputId: 'repair_kit',
    outputCount: 1,
    ingredients: [
      { itemId: 'iron_ore', count: 2 },
      { itemId: 'titanium', count: 1 },
    ],
  },
  {
    id: 'craft_building_module',
    outputId: 'building_module',
    outputCount: 2,
    ingredients: [
      { itemId: 'iron_ore', count: 2 },
      { itemId: 'stone', count: 2 },
    ],
  },
];

export type BuildingTypeId =
  | 'foundation'
  | 'wall'
  | 'roof'
  | 'door'
  | 'glass_door'
  | 'storage'
  | 'solar_panel'
  | 'oxygen_gen'
  | 'water_purifier'
  | 'greenhouse'
  | 'research_station';

export interface BuildingBlueprint {
  id: BuildingTypeId;
  name: string;
  description: string;
  cost: Array<{ itemId: string; count: number }>;
  size: [number, number, number];
  colorHex: number;
}

export const BUILDING_BLUEPRINTS: BuildingBlueprint[] = [
  {
    id: 'foundation',
    name: 'Nền móng',
    description: 'Sàn kim loại chịu lực cho căn cứ.',
    cost: [{ itemId: 'stone', count: 2 }, { itemId: 'iron_ore', count: 1 }],
    size: [4, 0.4, 4],
    colorHex: 0x475569,
  },
  {
    id: 'wall',
    name: 'Tường',
    description: 'Vách bảo vệ khỏi bão tuyết & mưa axit.',
    cost: [{ itemId: 'iron_ore', count: 2 }],
    size: [4, 3.2, 0.4],
    colorHex: 0x64748b,
  },
  {
    id: 'roof',
    name: 'Mái',
    description: 'Mái che mô-đun cách nhiệt.',
    cost: [{ itemId: 'iron_ore', count: 2 }],
    size: [4.2, 0.35, 4.2],
    colorHex: 0x334155,
  },
  {
    id: 'door',
    name: 'Cửa',
    description: 'Cửa khoang kín khí.',
    cost: [{ itemId: 'iron_ore', count: 2 }, { itemId: 'copper_ore', count: 1 }],
    size: [4, 3.2, 0.45],
    colorHex: 0x0ea5e9,
  },
  {
    id: 'glass_door',
    name: 'Cửa kính',
    description: 'Vách kính quan sát toàn cảnh X-47.',
    cost: [{ itemId: 'titanium', count: 1 }, { itemId: 'energy_crystal', count: 1 }],
    size: [4, 3.2, 0.3],
    colorHex: 0x38bdf8,
  },
  {
    id: 'storage',
    name: 'Kho chứa đồ',
    description: 'Tủ lưu trữ tài nguyên cỡ lớn.',
    cost: [{ itemId: 'iron_ore', count: 2 }],
    size: [1.8, 1.4, 1.2],
    colorHex: 0xf59e0b,
  },
  {
    id: 'solar_panel',
    name: 'Pin mặt trời',
    description: 'Tạo điện năng sạch sạc bộ đồ & căn cứ.',
    cost: [{ itemId: 'copper_ore', count: 2 }, { itemId: 'energy_crystal', count: 1 }],
    size: [2.6, 1.8, 2.2],
    colorHex: 0x2563eb,
  },
  {
    id: 'oxygen_gen',
    name: 'Máy tạo oxy',
    description: 'Tạo vùng không khí thở xung quanh.',
    cost: [{ itemId: 'iron_ore', count: 2 }, { itemId: 'plant_fiber', count: 3 }],
    size: [1.6, 2.2, 1.6],
    colorHex: 0x06b6d4,
  },
  {
    id: 'water_purifier',
    name: 'Máy lọc nước',
    description: 'Lọc nước tinh khiết từ khí quyển.',
    cost: [{ itemId: 'iron_ore', count: 2 }, { itemId: 'copper_ore', count: 1 }],
    size: [1.6, 2.0, 1.6],
    colorHex: 0x0284c7,
  },
  {
    id: 'greenhouse',
    name: 'Nhà kính',
    description: 'Trồng cây lương thực qua cả mùa đông.',
    cost: [{ itemId: 'titanium', count: 1 }, { itemId: 'plant_fiber', count: 4 }],
    size: [4.2, 2.8, 4.2],
    colorHex: 0x10b981,
  },
  {
    id: 'research_station',
    name: 'Trạm nghiên cứu',
    description: 'Giải mã công nghệ rời hành tinh X-47.',
    cost: [{ itemId: 'electronics', count: 2 }, { itemId: 'energy_crystal', count: 2 }],
    size: [3.2, 2.4, 2.4],
    colorHex: 0xa855f7,
  },
];

export interface QuestStep {
  id: string;
  title: string;
  description: string;
}

export const STARTER_QUESTS: QuestStep[] = [
  {
    id: 'q1_wake',
    title: '1. Tỉnh dậy tại tàu gặp nạn',
    description: 'Di chuyển xung quanh khu vực tàu Ares-IX để khảo sát.',
  },
  {
    id: 'q2_suit',
    title: '2. Kiểm tra bộ đồ sinh tồn',
    description: 'Bật đèn chiếu sáng (F) hoặc mở túi đồ (Tab) để kiểm tra.',
  },
  {
    id: 'q3_water',
    title: '3. Tìm nguồn nước',
    description: 'Thu thập Nước tinh thể từ hồ hoặc dùng Bình chứa nước.',
  },
  {
    id: 'q4_minerals',
    title: '4. Thu thập khoáng sản',
    description: 'Nhấn E gần đá, tinh thể hoặc cây để thu thập tài nguyên.',
  },
  {
    id: 'q5_craft',
    title: '5. Chế tạo vật phẩm đầu tiên',
    description: 'Mở bảng Chế tạo (Tab) và chế tạo 1 vật phẩm bất kỳ.',
  },
  {
    id: 'q6_shelter',
    title: '6. Xây dựng nơi trú ẩn',
    description: 'Nhấn B để vào chế độ Xây dựng và đặt 1 công trình.',
  },
  {
    id: 'q7_power',
    title: '7. Khôi phục nguồn điện',
    description: 'Xây dựng Pin mặt trời hoặc sử dụng Pin năng lượng.',
  },
  {
    id: 'q8_signal',
    title: '8. Khám phá tín hiệu bí ẩn',
    description: 'Tiến tới Vùng Hang Động Đá Cổ (-105, 90) để giải mã tín hiệu.',
  },
];
