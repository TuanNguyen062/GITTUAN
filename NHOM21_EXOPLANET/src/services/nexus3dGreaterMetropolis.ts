import * as THREE from 'three';

export interface GreaterMetropolisController {
  root: THREE.Group;
  update: (dt: number, wallElapsedSec: number) => void;
  dispose: () => void;
}

export const METROPOLIS_OVERVIEW_PRESET = {
  pos: [-235, 195, 295] as [number, number, number],
  target: [35, 12, 0] as [number, number, number],
};

// Deterministic PRNG so every district stays neatly zoned on every load
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeWindowFacadeTex(
  cols: number,
  rows: number,
  bgHex: string,
  litA: string,
  litB: string,
  darkHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  const cw = 256 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const h = (r * 31 + k * 17) % 11;
      ctx.fillStyle = h === 0 || h === 5 ? darkHex : h % 2 === 0 ? litA : litB;
      ctx.fillRect(k * cw + cw * 0.17, r * rh + rh * 0.22, cw * 0.66, rh * 0.56);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeDistrictSignTex(
  title: string,
  subtitle: string,
  bgA: string,
  bgB: string,
  accent: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, bgA);
  grad.addColorStop(1, bgB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 256, 48);

  ctx.fillStyle = accent;
  ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 256, 94);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface TowerPlacement {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: number;
  style: 0 | 1 | 2;
  spire: boolean;
}

interface HousePlacement {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotY: number;
  wallColor: number;
  roofColor: number;
  flatRoof: boolean;
}

interface CarAgent {
  axis: 'x' | 'z';
  fixed: number;
  min: number;
  max: number;
  pos: number;
  dir: 1 | -1;
  speed: number;
  color: number;
  isBus: boolean;
}

interface PedAgent {
  baseX: number;
  baseZ: number;
  axis: 'x' | 'z' | 'circle';
  span: number;
  phase: number;
  speed: number;
  scale: number;
  outfit: number;
  hair: number;
}

// Exact road segment footprints (asphalt + full raised sidewalk) so NO building, house, or tree can ever encroach onto any street!
const ROAD_SEGMENTS: Array<{ horiz: boolean; fixed: number; min: number; max: number; halfW: number }> = [
  // Inner Ring Boulevard (±86, width 10 + sidewalk 4.4 => half 7.2)
  { horiz: true, fixed: -86, min: -94, max: 94, halfW: 7.5 },
  { horiz: true, fixed: 86, min: -94, max: 94, halfW: 7.5 },
  { horiz: false, fixed: -86, min: -94, max: 94, halfW: 7.5 },
  { horiz: false, fixed: 86, min: -94, max: 94, halfW: 7.5 },
  // Grand Airport Expressway (z=0, x=90..204, width 16)
  { horiz: true, fixed: 0, min: 86, max: 204, halfW: 10.5 },
  // Outer Arterial Highway Grid (width/2 + sidewalk 2.5 + crisp curb buffer)
  { horiz: false, fixed: -158, min: -362, max: 362, halfW: 10.2 },
  { horiz: false, fixed: -258, min: -312, max: 312, halfW: 8.8 },
  { horiz: true, fixed: -158, min: -382, max: 382, halfW: 10.2 },
  { horiz: true, fixed: -258, min: -348, max: 348, halfW: 8.8 },
  { horiz: true, fixed: 158, min: -382, max: 382, halfW: 10.2 },
  { horiz: true, fixed: 258, min: -348, max: 348, halfW: 8.8 },
  { horiz: false, fixed: 378, min: -312, max: 312, halfW: 9.8 },
  // Radial boulevards
  { horiz: false, fixed: 0, min: -382, max: -140, halfW: 9.8 },
  { horiz: false, fixed: 0, min: 140, max: 382, halfW: 9.8 },
  { horiz: true, fixed: 0, min: -388, max: -140, halfW: 9.8 },
  { horiz: false, fixed: 258, min: -358, max: -152, halfW: 8.8 },
  { horiz: false, fixed: 258, min: 152, max: 358, halfW: 8.8 },
];

function hitsAnyRoad(x: number, z: number, pad = 0): boolean {
  for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
    const r = ROAD_SEGMENTS[i];
    if (r.horiz) {
      if (x >= r.min - pad && x <= r.max + pad && Math.abs(z - r.fixed) < r.halfW + pad) return true;
    } else {
      if (z >= r.min - pad && z <= r.max + pad && Math.abs(x - r.fixed) < r.halfW + pad) return true;
    }
  }
  return false;
}

// Strict exclusion zones so NOTHING overlaps existing inner city, ring landmarks, highways, sidewalks, or the East Airport!
function isExcluded(x: number, z: number, pad = 0): boolean {
  // Inner city + outer ring landmarks (cinema, mall, park, stadium, hospital, ring boulevard)
  if (Math.abs(x) < 150 + pad && Math.abs(z) < 150 + pad) return true;

  // Giant East International Airport + buffer
  if (x > 152 - pad && x < 362 + pad && Math.abs(z) < 150 + pad) return true;

  // Every arterial road + full sidewalk
  if (hitsAnyRoad(x, z, pad)) return true;

  // Landmark zones inside satellite cities
  // 1. North University Campus (x: -138..-30, z: -242..-174)
  if (x > -142 - pad && x < -28 + pad && z > -246 - pad && z < -172 + pad) return true;
  // 2. West Lake Eco Park (x: -242..-174, z: -120..-20)
  if (x > -244 - pad && x < -172 + pad && z > -124 - pad && z < -16 + pad) return true;
  // 3. West Convention & Expo Center (x: -242..-174, z: 22..118)
  if (x > -244 - pad && x < -172 + pad && z > 20 - pad && z < 120 + pad) return true;
  // 4. South Central Bus & Metro Hub (x: 22..118, z: 174..242)
  if (x > 20 - pad && x < 120 + pad && z > 172 - pad && z < 244 + pad) return true;
  // 5. South Sun Square & Clock Tower (x: -118..-22, z: 174..242)
  if (x > -120 - pad && x < -20 + pad && z > 172 - pad && z < 244 + pad) return true;

  // Keep inside outer ground disc cleanly
  if (x * x + z * z > 432 * 432) return true;

  return false;
}

export function buildGreaterMetropolis(): GreaterMetropolisController {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const rng = makeRng(20261227);

  // Shared Geometries
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const coneGeo = new THREE.ConeGeometry(0.75, 1, 4);
  const sphereGeo = new THREE.SphereGeometry(0.5, 8, 6);
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 1, 6);
  const crownGeo = new THREE.DodecahedronGeometry(1, 0);
  const pedBodyGeo = new THREE.CylinderGeometry(0.28, 0.36, 1.05, 6);
  const pedHeadGeo = new THREE.SphereGeometry(0.32, 6, 5);
  disposables.push(boxGeo, cylGeo, coneGeo, sphereGeo, trunkGeo, crownGeo, pedBodyGeo, pedHeadGeo);

  // Shared Textures
  const towerTexCool = makeWindowFacadeTex(8, 14, '#1e293b', '#bae6fd', '#7dd3fc', '#0f172a');
  const towerTexWarm = makeWindowFacadeTex(6, 12, '#273449', '#fef08a', '#fed7aa', '#0f172a');
  const aptTex = makeWindowFacadeTex(6, 6, '#e2e8f0', '#fef3c7', '#e0f2fe', '#334155');
  disposables.push(towerTexCool, towerTexWarm, aptTex);

  // Shared Materials (tiered polygonOffset eliminates Z-fighting at all distances)
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.8,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const laneYellowMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.92 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.6 });
  const blueGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.32,
    roughness: 0.18,
    metalness: 0.45,
  });
  const lakeMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.25,
  });
  const trackMat = new THREE.MeshStandardMaterial({ color: 0xb94a3e, roughness: 0.78 });
  const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const warmGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.92 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });

  // Tower materials (white base color so instanceColor tints cleanly!)
  const towerMatCool = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: towerTexCool,
    roughness: 0.28,
    metalness: 0.35,
  });
  const towerMatWarm = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: towerTexWarm,
    roughness: 0.32,
    metalness: 0.25,
  });
  const aptMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: aptTex,
    roughness: 0.55,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const carBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.4 });
  const pedBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const pedHeadMat = new THREE.MeshStandardMaterial({ color: 0xffdfc4, roughness: 0.65 });
  const pedHairMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });

  disposables.push(
    roadMat, sidewalkMat, laneYellowMat, lawnMat, whiteMat, slateMat, goldMat,
    blueGlassMat, lakeMat, trackMat, redGlowMat, warmGlowMat, trunkMat, crownMat,
    towerMatCool, towerMatWarm, aptMat, roofMat, carBodyMat, pedBodyMat, pedHeadMat, pedHairMat
  );

  // Known major avenue centers so lane dashes cleanly stop at crossroads (no flicker/overlap)
  const verticalRoadXs = [-258, -158, 0, 258, 378];
  const horizontalRoadZs = [-258, -158, 0, 158, 258];

  // Helper to lay asphalt avenue with non-overlapping Y layers between H & V roads
  const addRoad = (x: number, z: number, len: number, width: number, horizontal: boolean) => {
    const swTop = horizontal ? 0.16 : 0.12;
    const rdTop = horizontal ? 0.32 : 0.26;
    const sw = new THREE.Mesh(boxGeo, sidewalkMat);
    sw.scale.set(horizontal ? len : width + 5, swTop, horizontal ? width + 5 : len);
    sw.position.set(x, swTop * 0.5, z);
    root.add(sw);

    const rd = new THREE.Mesh(boxGeo, roadMat);
    rd.scale.set(horizontal ? len : width, rdTop, horizontal ? width : len);
    rd.position.set(x, rdTop * 0.5, z);
    root.add(rd);

    const dashCount = Math.floor(len / 18);
    const dashStep = len / dashCount;
    for (let i = 0; i < dashCount; i++) {
      const offset = -len / 2 + dashStep * (i + 0.5);
      const dx = horizontal ? x + offset : x;
      const dz = horizontal ? z : z + offset;
      // Skip dashes inside intersections so crossroads stay crisp and never overlap
      if (horizontal) {
        if (verticalRoadXs.some((vx) => Math.abs(dx - vx) < 12)) continue;
      } else {
        if (horizontalRoadZs.some((hz) => Math.abs(dz - hz) < 12)) continue;
      }
      const d = new THREE.Mesh(boxGeo, laneYellowMat);
      d.scale.set(horizontal ? 7 : 0.45, 0.04, horizontal ? 0.45 : 7);
      d.position.set(dx, 0.36, dz);
      root.add(d);
    }
  };

  // Helper for illuminated district signs
  const addSignBoard = (
    parent: THREE.Group,
    title: string,
    sub: string,
    bgA: string,
    bgB: string,
    accent: string,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rotY = 0
  ) => {
    const tex = makeDistrictSignTex(title, sub, bgA, bgB, accent);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    disposables.push(tex, mat);
    const board = new THREE.Mesh(boxGeo, mat);
    board.scale.set(w, h, 0.55);
    board.position.set(x, y, z);
    board.rotation.y = rotY;
    parent.add(board);
  };

  // =========================================================================
  // 1. OUTER ARTERIAL HIGHWAY GRID (Connecting ALL 6 Satellite Cities!)
  // =========================================================================
  addRoad(-158, 0, 720, 14, false); // West Ring 1
  addRoad(-258, 0, 620, 11, false); // West Ring 2
  addRoad(0, -158, 760, 14, true);  // North Ring 1
  addRoad(0, -258, 690, 11, true);  // North Ring 2
  addRoad(0, 158, 760, 14, true);   // South Ring 1
  addRoad(0, 258, 690, 11, true);   // South Ring 2
  addRoad(378, 0, 620, 13, false);  // Far East Airport Ring

  // Radial boulevards joining inner downtown & airport cities
  addRoad(0, -262, 236, 13, false); // North Grand Ave
  addRoad(0, 262, 236, 13, false);  // South Grand Ave
  addRoad(-265, 0, 240, 13, true);  // West Grand Ave
  addRoad(258, -256, 200, 11, false); // NE Airport City Ave
  addRoad(258, 256, 200, 11, false);  // SE Airport City Ave

  // =========================================================================
  // 2. SIGNATURE SATELLITE LANDMARKS (So every direction has rich character!)
  // =========================================================================
  const beacons: THREE.Mesh[] = [];

  // 2A. NORTH SATELLITE: Đại học Quốc tế NEXUS (University Campus) at (-84, -208)
  const uniG = new THREE.Group();
  uniG.position.set(-84, 0, -208);
  const uniLawn = new THREE.Mesh(boxGeo, lawnMat);
  uniLawn.scale.set(106, 0.14, 68);
  uniLawn.position.y = 0.07;
  uniG.add(uniLawn);
  // Central main hall + dome
  const uniMain = new THREE.Mesh(boxGeo, whiteMat);
  uniMain.scale.set(44, 15, 18);
  uniMain.position.set(0, 7.6, -16);
  uniG.add(uniMain);
  const uniDome = new THREE.Mesh(sphereGeo, blueGlassMat);
  uniDome.scale.set(16, 11, 16);
  uniDome.position.set(0, 17, -16);
  uniG.add(uniDome);
  // Twin lecture wings
  for (const sx of [-32, 32]) {
    const wing = new THREE.Mesh(boxGeo, whiteMat);
    wing.scale.set(16, 11, 28);
    wing.position.set(sx, 5.6, -4);
    uniG.add(wing);
    const roof = new THREE.Mesh(boxGeo, slateMat);
    roof.scale.set(17, 1.2, 29);
    roof.position.set(sx, 11.4, -4);
    uniG.add(roof);
  }
  // Campus sports field
  const field = new THREE.Mesh(boxGeo, trackMat);
  field.scale.set(36, 0.2, 20);
  field.position.set(0, 0.16, 16);
  uniG.add(field);
  const pitch = new THREE.Mesh(boxGeo, lawnMat);
  pitch.scale.set(28, 0.24, 14);
  pitch.position.set(0, 0.17, 16);
  uniG.add(pitch);
  addSignBoard(uniG, 'ĐẠI HỌC QUỐC TẾ NEXUS', 'KHU ĐÔ THỊ TRI THỨC PHÍA BẮC', '#1e3a8a', '#0f172a', '#38bdf8', 24, 4.4, 0, 18.5, -5.5, 0);
  root.add(uniG);

  // 2B. WEST SATELLITE: Công viên Hồ Tây (West Lake Eco Park) at (-208, -70)
  const lakeG = new THREE.Group();
  lakeG.position.set(-208, 0, -70);
  const lakePark = new THREE.Mesh(boxGeo, lawnMat);
  lakePark.scale.set(66, 0.14, 98);
  lakePark.position.y = 0.07;
  lakeG.add(lakePark);
  const lakeWater = new THREE.Mesh(cylGeo, lakeMat);
  lakeWater.scale.set(44, 0.24, 68);
  lakeWater.position.set(0, 0.12, 0);
  lakeG.add(lakeWater);
  // Central arched bridge across the lake
  const bridge = new THREE.Mesh(boxGeo, whiteMat);
  bridge.scale.set(46, 1.2, 6);
  bridge.position.set(0, 1.6, 0);
  lakeG.add(bridge);
  // Island pagoda / gazebo on north end
  const island = new THREE.Mesh(cylGeo, lawnMat);
  island.scale.set(12, 0.8, 12);
  island.position.set(0, 0.5, -18);
  lakeG.add(island);
  const gazeboRoof = new THREE.Mesh(coneGeo, goldMat);
  gazeboRoof.scale.set(7.5, 4.2, 7.5);
  gazeboRoof.rotation.y = Math.PI / 4;
  gazeboRoof.position.set(0, 6.2, -18);
  lakeG.add(gazeboRoof);
  const gazeboBase = new THREE.Mesh(cylGeo, whiteMat);
  gazeboBase.scale.set(5.2, 4.2, 5.2);
  gazeboBase.position.set(0, 2.5, -18);
  lakeG.add(gazeboBase);
  addSignBoard(lakeG, 'CÔNG VIÊN HỒ TÂY', 'KHU SINH THÁI & DẠO BỘ PHÍA TÂY', '#0f766e', '#0c4a6e', '#fde047', 22, 4.2, 26, 7.5, 22, Math.PI / 2);
  root.add(lakeG);

  // 2C. WEST SATELLITE: Trung tâm Hội nghị & Triển lãm at (-208, 70)
  const expoG = new THREE.Group();
  expoG.position.set(-208, 0, 70);
  const expoPad = new THREE.Mesh(boxGeo, sidewalkMat);
  expoPad.scale.set(66, 0.14, 92);
  expoPad.position.y = 0.07;
  expoG.add(expoPad);
  const expoHall = new THREE.Mesh(boxGeo, whiteMat);
  expoHall.scale.set(38, 14, 62);
  expoHall.position.set(0, 7.2, 0);
  expoG.add(expoHall);
  const expoArch = new THREE.Mesh(cylGeo, blueGlassMat);
  expoArch.rotation.x = Math.PI / 2;
  expoArch.scale.set(36, 62, 14);
  expoArch.position.set(0, 14.2, 0);
  expoG.add(expoArch);
  addSignBoard(expoG, 'TRUNG TÂM TRIỂN LÃM', 'HỘI NGHỊ QUỐC TẾ NEXUS', '#312e81', '#0f172a', '#a78bfa', 24, 4.4, 21, 16, 0, Math.PI / 2);
  root.add(expoG);

  // 2D. SOUTH SATELLITE: Bến xe Liên tỉnh & Ga Metro Trung tâm at (70, 208)
  const hubG = new THREE.Group();
  hubG.position.set(70, 0, 208);
  const hubPad = new THREE.Mesh(boxGeo, sidewalkMat);
  hubPad.scale.set(92, 0.14, 66);
  hubPad.position.y = 0.07;
  hubG.add(hubPad);
  const hubCanopy = new THREE.Mesh(boxGeo, blueGlassMat);
  hubCanopy.scale.set(72, 1.8, 28);
  hubCanopy.position.set(0, 9.6, -12);
  hubG.add(hubCanopy);
  const hubTerm = new THREE.Mesh(boxGeo, whiteMat);
  hubTerm.scale.set(66, 8.8, 18);
  hubTerm.position.set(0, 4.5, -14);
  hubG.add(hubTerm);
  // Parked intercity buses
  const busColors = [0xfacc15, 0x3b82f6, 0x10b981, 0xef4444, 0xf97316, 0x06b6d4];
  busColors.forEach((bc, bi) => {
    const bm = new THREE.MeshStandardMaterial({ color: bc, roughness: 0.4 });
    disposables.push(bm);
    const bus = new THREE.Mesh(boxGeo, bm);
    bus.scale.set(3.2, 3.0, 9.8);
    bus.position.set(-28 + bi * 11, 1.8, 12);
    bus.userData.nexusVehicle = 'bus';
    bus.userData.nexusCategory = 'bus';
    bus.userData.nexusLabel = `Xe buýt liên tỉnh #${bi + 1}`;
    bus.userData.nexusColor = bc;
    bus.userData.nexusMoving = false;
    hubG.add(bus);
  });
  addSignBoard(hubG, 'GA METRO & BẾN XE TRUNG TÂM', 'KẾT NỐI TẤT CẢ CÁC TUYẾN ĐÔ THỊ', '#0e7490', '#1e293b', '#facc15', 26, 4.6, 0, 12.6, 2.2, Math.PI);
  root.add(hubG);

  // 2E. SOUTH SATELLITE: Quảng trường Mặt Trời & Tháp Đồng Hồ at (-70, 208)
  const sqG = new THREE.Group();
  sqG.position.set(-70, 0, 208);
  const sqPad = new THREE.Mesh(boxGeo, sidewalkMat);
  sqPad.scale.set(92, 0.14, 66);
  sqPad.position.y = 0.07;
  sqG.add(sqPad);
  const sqRing = new THREE.Mesh(cylGeo, goldMat);
  sqRing.scale.set(28, 0.25, 28);
  sqRing.position.set(0, 0.18, 0);
  sqG.add(sqRing);
  const clockBase = new THREE.Mesh(boxGeo, whiteMat);
  clockBase.scale.set(8, 34, 8);
  clockBase.position.set(0, 17, 0);
  sqG.add(clockBase);
  const clockFace = new THREE.Mesh(cylGeo, warmGlowMat);
  clockFace.rotation.x = Math.PI / 2;
  clockFace.scale.set(5.4, 8.6, 5.4);
  clockFace.position.set(0, 28.5, 0);
  sqG.add(clockFace);
  const clockSpire = new THREE.Mesh(coneGeo, goldMat);
  clockSpire.scale.set(7.5, 11, 7.5);
  clockSpire.rotation.y = Math.PI / 4;
  clockSpire.position.set(0, 39, 0);
  sqG.add(clockSpire);
  const sqBeacon = new THREE.Mesh(sphereGeo, redGlowMat);
  sqBeacon.scale.setScalar(1.3);
  sqBeacon.position.set(0, 45.2, 0);
  sqG.add(sqBeacon);
  beacons.push(sqBeacon);
  addSignBoard(sqG, 'QUẢNG TRƯỜNG MẶT TRỜI', 'THÁP ĐỒNG HỒ PHÍA NAM NEXUS', '#7c2d12', '#1e293b', '#fef08a', 24, 4.4, 0, 11, -24, 0);
  root.add(sqG);

  // =========================================================================
  // 3. MASSIVE INSTANCED SKYSCRAPERS, APARTMENTS & TOWNHOUSES (ALL 360°!)
  // =========================================================================
  const towers: TowerPlacement[] = [];
  const houses: HousePlacement[] = [];
  const treeSpots: Array<[number, number, number]> = [];

  const coolPalette = [0x93c5fd, 0x67e8f9, 0xa5b4fc, 0xcbd5e1, 0x7dd3fc, 0x5eead4];
  const warmPalette = [0xfef3c7, 0xfde68a, 0xfed7aa, 0xfbcfe8, 0xe2e8f0, 0xd9f99d];
  const wallPalette = [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xdcfce7, 0xffedd5, 0xede9fe, 0xf8fafc, 0xfef08a, 0xcffafe];
  const roofPalette = [0xb94a3e, 0x334155, 0x0f766e, 0xc28a2e, 0x1d4ed8, 0x7c2d12];

  // 3A. High-rise Financial Towers across North, NE Airport Hotels, SE Airport City, and West Hub
  const towerZones: Array<{ x0: number; x1: number; z0: number; z1: number; step: number; minH: number; maxH: number }> = [
    // North Financial District
    { x0: 24, x1: 148, z0: -328, z1: -176, step: 24, minH: 26, maxH: 72 },
    // North-West Skyline behind University
    { x0: -148, x1: -24, z0: -348, z1: -272, step: 24, minH: 24, maxH: 62 },
    // NE Airport Hotel & Business Towers
    { x0: 174, x1: 356, z0: -248, z1: -174, step: 24, minH: 22, maxH: 54 },
    // SE Airport Logistics & Tower City
    { x0: 174, x1: 356, z0: 174, z1: 248, step: 24, minH: 20, maxH: 48 },
    // West High-Rise Midtown
    { x0: -348, x1: -274, z0: -142, z1: 142, step: 24, minH: 22, maxH: 58 },
  ];

  for (const zn of towerZones) {
    for (let x = zn.x0; x <= zn.x1; x += zn.step) {
      for (let z = zn.z0; z <= zn.z1; z += zn.step) {
        const jx = x + (rng() - 0.5) * 4.5;
        const jz = z + (rng() - 0.5) * 4.5;
        if (isExcluded(jx, jz, 11.2)) continue;
        const h = zn.minH + rng() * (zn.maxH - zn.minH);
        const w = 11 + rng() * 5.5;
        const d = 11 + rng() * 5.5;
        const style = Math.floor(rng() * 3) as 0 | 1 | 2;
        towers.push({
          x: jx,
          z: jz,
          w,
          h,
          d,
          color: style === 1
            ? warmPalette[Math.floor(rng() * warmPalette.length)]
            : coolPalette[Math.floor(rng() * coolPalette.length)],
          style,
          spire: h >= 48 && rng() < 0.65,
        });
      }
    }
  }

  // 3B. Dense Suburban Houses, Villas, Shophouses & Mid-rise Apartments across ALL outer sectors!
  const houseStep = 14.5;
  for (let gx = -410; gx <= 420; gx += houseStep) {
    for (let gz = -400; gz <= 400; gz += houseStep) {
      const x = gx + (rng() - 0.5) * 2.0;
      const z = gz + (rng() - 0.5) * 2.0;
      // Full corner clearance including 1.12x pitched roof overhang & 90° rotation
      if (isExcluded(x, z, 7.2)) continue;

      // Avoid placing houses on top of skyscrapers
      let hitsTower = false;
      for (let t = 0; t < towers.length; t++) {
        const tw = towers[t];
        if (Math.abs(x - tw.x) < tw.w * 0.72 + 4 && Math.abs(z - tw.z) < tw.d * 0.72 + 4) {
          hitsTower = true;
          break;
        }
      }
      if (hitsTower) continue;

      // Reserve ~16% spots for green parks & trees so the city breathes naturally
      if (rng() < 0.16) {
        treeSpots.push([x, z, 1.05 + rng() * 0.5]);
        continue;
      }

      const dist = Math.hypot(x, z);
      const flatRoof = rng() < 0.42;
      const h = flatRoof ? 5.5 + rng() * 11 : 4.2 + rng() * 3.8;
      const w = 6.2 + rng() * 2.6;
      const d = 6.2 + rng() * 2.6;
      if (dist < 425) {
        houses.push({
          x,
          z,
          w,
          h,
          d,
          rotY: (Math.floor(rng() * 4) * Math.PI) / 2,
          wallColor: wallPalette[Math.floor(rng() * wallPalette.length)],
          roofColor: roofPalette[Math.floor(rng() * roofPalette.length)],
          flatRoof,
        });
      }
    }
  }

  // Extra street trees neatly OUTSIDE road sidewalks (never on asphalt or intersections!)
  for (let p = -340; p <= 340; p += 28) {
    if (Math.abs(p) < 142) continue;
    const candidates: Array<[number, number, number]> = [
      [p, -170.5, 1.15],
      [p, 170.5, 1.15],
      [-170.5, p, 1.15],
    ];
    for (const [tx, tz, sc] of candidates) {
      if (!hitsAnyRoad(tx, tz, 1.6)) treeSpots.push([tx, tz, sc]);
    }
  }
  for (let p = -240; p <= 240; p += 32) {
    for (const [tx, tz] of [[p, -246.5], [p, 246.5]] as Array<[number, number]>) {
      if (!hitsAnyRoad(tx, tz, 1.6)) treeSpots.push([tx, tz, 1.1]);
    }
  }

  // Build InstancedMeshes for Towers (cool / warm / apartment)
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  const coolTowers = towers.filter((t) => t.style === 0);
  const warmTowers = towers.filter((t) => t.style === 1);
  const aptTowers = towers.filter((t) => t.style === 2);

  const buildTowerBatch = (list: TowerPlacement[], mat: THREE.MeshStandardMaterial) => {
    if (!list.length) return;
    const inst = new THREE.InstancedMesh(boxGeo, mat, list.length);
    const crownInst = new THREE.InstancedMesh(boxGeo, slateMat, list.length);
    list.forEach((t, i) => {
      dummy.position.set(t.x, t.h / 2, t.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(t.w, t.h, t.d);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(t.color);
      inst.setColorAt(i, tmpColor);

      dummy.position.set(t.x, t.h + 1.4, t.z);
      dummy.scale.set(t.w * 0.72, 2.8, t.d * 0.72);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    root.add(inst, crownInst);
    disposables.push(inst, crownInst);
  };

  buildTowerBatch(coolTowers, towerMatCool);
  buildTowerBatch(warmTowers, towerMatWarm);
  buildTowerBatch(aptTowers, aptMat);

  // Rooftop aviation beacons on tallest spires (instanced glow?) -> keep a few animated meshes
  const spireList = towers.filter((t) => t.spire).slice(0, 28);
  spireList.forEach((t) => {
    const pole = new THREE.Mesh(cylGeo, slateMat);
    pole.scale.set(0.4, 9, 0.4);
    pole.position.set(t.x, t.h + 7, t.z);
    root.add(pole);
    const b = new THREE.Mesh(sphereGeo, redGlowMat);
    b.scale.setScalar(0.9);
    b.position.set(t.x, t.h + 11.7, t.z);
    root.add(b);
    beacons.push(b);
  });

  // Build InstancedMeshes for Houses & Pitched Roofs
  if (houses.length > 0) {
    const hBodyInst = new THREE.InstancedMesh(boxGeo, aptMat, houses.length);
    const pitchedList = houses.filter((h) => !h.flatRoof);
    const hRoofInst = pitchedList.length
      ? new THREE.InstancedMesh(coneGeo, roofMat, pitchedList.length)
      : null;

    houses.forEach((h, i) => {
      dummy.position.set(h.x, h.h / 2, h.z);
      dummy.rotation.set(0, h.rotY, 0);
      dummy.scale.set(h.w, h.h, h.d);
      dummy.updateMatrix();
      hBodyInst.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(h.wallColor);
      hBodyInst.setColorAt(i, tmpColor);
    });
    hBodyInst.instanceMatrix.needsUpdate = true;
    if (hBodyInst.instanceColor) hBodyInst.instanceColor.needsUpdate = true;
    root.add(hBodyInst);
    disposables.push(hBodyInst);

    if (hRoofInst) {
      pitchedList.forEach((h, i) => {
        dummy.position.set(h.x, h.h + 1.5, h.z);
        dummy.rotation.set(0, h.rotY + Math.PI / 4, 0);
        dummy.scale.set(h.w * 1.12, 3.0, h.d * 1.12);
        dummy.updateMatrix();
        hRoofInst.setMatrixAt(i, dummy.matrix);
        tmpColor.setHex(h.roofColor);
        hRoofInst.setColorAt(i, tmpColor);
      });
      hRoofInst.instanceMatrix.needsUpdate = true;
      if (hRoofInst.instanceColor) hRoofInst.instanceColor.needsUpdate = true;
      root.add(hRoofInst);
      disposables.push(hRoofInst);
    }
  }

  // Build InstancedMeshes for Urban Trees (strictly clear of all roads & sidewalks!)
  const filteredTrees = treeSpots.filter(
    ([tx, tz]) => tx * tx + tz * tz < 445 * 445 && !hitsAnyRoad(tx, tz, 1.6)
  );
  if (filteredTrees.length > 0) {
    const tTrunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, filteredTrees.length);
    const tCrownInst = new THREE.InstancedMesh(crownGeo, crownMat, filteredTrees.length);
    const leafPalette = [0x22c55e, 0x16a34a, 0x4ade80, 0x15803d, 0x84cc16];
    filteredTrees.forEach(([tx, tz, sc], i) => {
      dummy.position.set(tx, 1.5 * sc, tz);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(sc, 3.0 * sc, sc);
      dummy.updateMatrix();
      tTrunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 3.7 * sc, tz);
      dummy.scale.set(2.1 * sc, 2.3 * sc, 2.1 * sc);
      dummy.updateMatrix();
      tCrownInst.setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(leafPalette[i % leafPalette.length]);
      tCrownInst.setColorAt(i, tmpColor);
    });
    tTrunkInst.instanceMatrix.needsUpdate = true;
    tCrownInst.instanceMatrix.needsUpdate = true;
    if (tCrownInst.instanceColor) tCrownInst.instanceColor.needsUpdate = true;
    root.add(tTrunkInst, tCrownInst);
    disposables.push(tTrunkInst, tCrownInst);
  }

  // =========================================================================
  // 4. +64 MOVING VEHICLES ACROSS ALL NEW OUTER HIGHWAYS (2 InstancedMesh!)
  // =========================================================================
  const cars: CarAgent[] = [];
  const carColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xf97316, 0xa855f7, 0x06b6d4, 0xf8fafc];
  const corridors: Array<{ axis: 'x' | 'z'; fixed: number; min: number; max: number; count: number }> = [
    { axis: 'x', fixed: -158, min: -370, max: 370, count: 10 },
    { axis: 'x', fixed: 158, min: -370, max: 370, count: 10 },
    { axis: 'x', fixed: -258, min: -330, max: 330, count: 8 },
    { axis: 'x', fixed: 258, min: -330, max: 330, count: 8 },
    { axis: 'z', fixed: -158, min: -350, max: 350, count: 10 },
    { axis: 'z', fixed: -258, min: -300, max: 300, count: 6 },
    { axis: 'z', fixed: 378, min: -300, max: 300, count: 6 },
    { axis: 'z', fixed: 0, min: -360, max: -150, count: 3 },
    { axis: 'z', fixed: 0, min: 150, max: 360, count: 3 },
  ];

  corridors.forEach((c, ci) => {
    for (let k = 0; k < c.count; k++) {
      const dir: 1 | -1 = k % 2 === 0 ? 1 : -1;
      const isBus = k % 5 === 0;
      cars.push({
        axis: c.axis,
        fixed: c.fixed + (dir === 1 ? 3.2 : -3.2),
        min: c.min,
        max: c.max,
        pos: c.min + ((k + ci * 0.17) / c.count) * (c.max - c.min),
        dir,
        speed: isBus ? 14 : 20 + (k % 4) * 4,
        color: isBus ? 0xfacc15 : carColors[(k + ci) % carColors.length],
        isBus,
      });
    }
  });

  const carBodyInst = new THREE.InstancedMesh(boxGeo, carBodyMat, cars.length);
  const carCabInst = new THREE.InstancedMesh(boxGeo, blueGlassMat, cars.length);
  const carIsBusFlags = cars.map((c) => c.isBus);
  const carInstColors = cars.map((c) => c.color);
  const carInstYaws = cars.map((c) =>
    c.axis === 'x' ? (c.dir >= 0 ? Math.PI / 2 : -Math.PI / 2) : c.dir >= 0 ? 0 : Math.PI
  );
  cars.forEach((c, i) => {
    tmpColor.setHex(c.color);
    carBodyInst.setColorAt(i, tmpColor);
  });
  if (carBodyInst.instanceColor) carBodyInst.instanceColor.needsUpdate = true;
  carBodyInst.frustumCulled = false;
  carCabInst.frustumCulled = false;
  carBodyInst.userData.nexusVehicle = 'instanced_traffic';
  carBodyInst.userData.isBusFlags = carIsBusFlags;
  carBodyInst.userData.nexusColors = carInstColors;
  carBodyInst.userData.nexusYaws = carInstYaws;
  carBodyInst.userData.nexusLabelPrefix = 'Xe đại lộ';
  carBodyInst.userData.nexusMoving = true;
  carCabInst.userData.nexusVehicle = 'instanced_traffic';
  carCabInst.userData.isBusFlags = carIsBusFlags;
  carCabInst.userData.nexusColors = carInstColors;
  carCabInst.userData.nexusYaws = carInstYaws;
  carCabInst.userData.nexusLabelPrefix = 'Xe đại lộ';
  carCabInst.userData.nexusMoving = true;
  root.add(carBodyInst, carCabInst);
  disposables.push(carBodyInst, carCabInst);

  // =========================================================================
  // 5. +520 ANIMATED RESIDENTS ACROSS ALL SATELLITE CITIES (3 InstancedMesh!)
  // =========================================================================
  const peds: PedAgent[] = [];
  const outfitPalette = [
    0xf43f5e, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7,
    0x06b6d4, 0xec4899, 0x84cc16, 0x6366f1, 0xf97316,
    0x14b8a6, 0xfacc15, 0x38bdf8, 0xe11d48,
  ];
  const hairPalette = [0x1e293b, 0x451a03, 0x713f12, 0x334155, 0x0f766e, 0x991b1b];

  const addPedCluster = (
    cx: number,
    cz: number,
    rx: number,
    rz: number,
    count: number,
    axis: 'x' | 'z' | 'circle',
    span: number
  ) => {
    for (let i = 0; i < count; i++) {
      peds.push({
        baseX: cx + (rng() - 0.5) * rx * 2,
        baseZ: cz + (rng() - 0.5) * rz * 2,
        axis,
        span,
        phase: rng() * Math.PI * 2,
        speed: 0.7 + rng() * 0.85,
        scale: 0.85 + rng() * 0.3,
        outfit: outfitPalette[Math.floor(rng() * outfitPalette.length)],
        hair: hairPalette[Math.floor(rng() * hairPalette.length)],
      });
    }
  };

  // Busy crowds inside every new satellite district
  addPedCluster(-84, -198, 42, 24, 56, 'circle', 3.5);  // North University Campus
  addPedCluster(-208, -70, 26, 40, 48, 'circle', 3.8);  // West Lake Eco Park & Bridge
  addPedCluster(-208, 70, 26, 38, 42, 'z', 4.5);        // West Convention Center
  addPedCluster(70, 212, 38, 22, 54, 'x', 4.8);         // South Bus & Metro Hub
  addPedCluster(-70, 208, 38, 24, 52, 'circle', 4.2);   // South Sun Square & Clock Tower
  addPedCluster(86, -210, 52, 28, 48, 'x', 5.0);        // North Financial District
  addPedCluster(264, -206, 72, 24, 42, 'x', 5.5);       // NE Airport Hotel City
  addPedCluster(264, 206, 72, 24, 42, 'x', 5.5);        // SE Airport City
  // Sidewalk walkers along North/South/West outer boulevards
  addPedCluster(0, -166, 260, 2, 48, 'x', 12);
  addPedCluster(0, 166, 260, 2, 48, 'x', 12);
  addPedCluster(-166, 0, 2, 260, 40, 'z', 12);

  const pedBodyInst = new THREE.InstancedMesh(pedBodyGeo, pedBodyMat, peds.length);
  const pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, pedHeadMat, peds.length);
  const pedHairInst = new THREE.InstancedMesh(pedHeadGeo, pedHairMat, peds.length);
  peds.forEach((p, i) => {
    tmpColor.setHex(p.outfit);
    pedBodyInst.setColorAt(i, tmpColor);
    tmpColor.setHex(p.hair);
    pedHairInst.setColorAt(i, tmpColor);
  });
  if (pedBodyInst.instanceColor) pedBodyInst.instanceColor.needsUpdate = true;
  if (pedHairInst.instanceColor) pedHairInst.instanceColor.needsUpdate = true;
  root.add(pedBodyInst, pedHeadInst, pedHairInst);
  disposables.push(pedBodyInst, pedHeadInst, pedHairInst);

  // =========================================================================
  // ANIMATION LOOP (Only fast matrix updates — ultra smooth!)
  // =========================================================================
  function update(dt: number, wallElapsedSec: number) {
    // 1. Update rooftop beacons
    for (let i = 0; i < beacons.length; i++) {
      beacons[i].visible = Math.sin(wallElapsedSec * 3.0 + i * 0.9) > 0.15;
    }

    // 2. Drive all 64 vehicles along outer highway network
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      c.pos += c.speed * c.dir * dt;
      if (c.pos > c.max) c.pos = c.min;
      if (c.pos < c.min) c.pos = c.max;

      const cx = c.axis === 'x' ? c.pos : c.fixed;
      const cz = c.axis === 'x' ? c.fixed : c.pos;
      const len = c.isBus ? 7.8 : 4.1;
      const wid = c.isBus ? 2.6 : 1.9;
      const ht = c.isBus ? 2.4 : 0.95;

      dummy.position.set(cx, c.isBus ? 1.56 : 0.84, cz);
      dummy.rotation.set(0, c.axis === 'x' ? Math.PI / 2 : 0, 0);
      dummy.scale.set(wid, ht, len);
      dummy.updateMatrix();
      carBodyInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(cx, c.isBus ? 2.3 : 1.5, cz);
      dummy.scale.set(c.isBus ? wid * 0.92 : wid * 0.85, c.isBus ? 0.8 : 0.65, c.isBus ? len * 0.85 : len * 0.52);
      dummy.updateMatrix();
      carCabInst.setMatrixAt(i, dummy.matrix);
    }
    carBodyInst.instanceMatrix.needsUpdate = true;
    carCabInst.instanceMatrix.needsUpdate = true;

    // 3. Animate all 520 residents walking & bustling
    for (let i = 0; i < peds.length; i++) {
      const p = peds[i];
      const t = wallElapsedSec * p.speed + p.phase;
      let px = p.baseX;
      let pz = p.baseZ;
      if (p.axis === 'x') {
        px += Math.sin(t) * p.span;
      } else if (p.axis === 'z') {
        pz += Math.sin(t) * p.span;
      } else {
        px += Math.cos(t) * p.span;
        pz += Math.sin(t * 0.85) * p.span;
      }
      const bob = Math.abs(Math.sin(wallElapsedSec * 6.2 + p.phase)) * 0.14;
      const sc = p.scale;

      dummy.position.set(px, 0.58 * sc + bob, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      pedBodyInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, 1.34 * sc + bob, pz);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      pedHeadInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, 1.56 * sc + bob, pz);
      dummy.scale.set(sc * 0.96, sc * 0.56, sc * 0.96);
      dummy.updateMatrix();
      pedHairInst.setMatrixAt(i, dummy.matrix);
    }
    pedBodyInst.instanceMatrix.needsUpdate = true;
    pedHeadInst.instanceMatrix.needsUpdate = true;
    pedHairInst.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    disposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Ignore already disposed
      }
    });
  }

  return { root, update, dispose };
}
