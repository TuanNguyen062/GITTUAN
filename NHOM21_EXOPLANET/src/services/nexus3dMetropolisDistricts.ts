import * as THREE from 'three';
import { buildNexusAirport } from './nexus3dAirport';
import { buildGreaterMetropolis } from './nexus3dGreaterMetropolis';
import { buildSkyIslands } from './nexus3dSkyIslands';

export interface MetropolisMaterials {
  foliageMat: THREE.MeshStandardMaterial;
  foliageAccentMat: THREE.MeshStandardMaterial;
  snowCapMat: THREE.MeshStandardMaterial;
}

export interface MetropolisController {
  root: THREE.Group;
  snowCaps: THREE.Mesh[];
  trees: THREE.Group[];
  update: (dt: number, wallElapsedSec: number) => void;
  dispose: () => void;
}

interface MovingVehicle {
  group: THREE.Group;
  lane: number; // ring half-size (+/-)
  dir: 1 | -1; // 1 = CW, -1 = CCW
  dist: number; // current perimeter distance
  speed: number;
}

interface CrowdAgent {
  mode: 'ring' | 'plaza';
  lane?: number;
  dir?: 1 | -1;
  dist?: number;
  speed: number;
  baseX: number;
  baseZ: number;
  ampX: number;
  ampZ: number;
  phase: number;
  scale: number;
  bobAmp: number;
}

function makeSignTex(
  title: string,
  subtitle: string,
  bgA: string,
  bgB: string,
  fg: string,
  accent: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 144);
  grad.addColorStop(0, bgA);
  grad.addColorStop(1, bgB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 256, 54);
  ctx.fillStyle = accent;
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 256, 104);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePitchTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  // Mowed grass stripes
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
    ctx.fillRect(i * 51.2, 0, 51.2, 320);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, 472, 280);
  // Halfway line
  ctx.beginPath();
  ctx.moveTo(256, 20);
  ctx.lineTo(256, 300);
  ctx.stroke();
  // Center circle
  ctx.beginPath();
  ctx.arc(256, 160, 44, 0, Math.PI * 2);
  ctx.stroke();
  // Penalty boxes
  ctx.strokeRect(20, 88, 72, 144);
  ctx.strokeRect(420, 88, 72, 144);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHelipadTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 132px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyscraperTex(warm: boolean, cols = 6, rows = 14): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);
  const cw = 256 / cols;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const lit = (r * 11 + k * 7) % 4 !== 0;
      ctx.fillStyle = lit
        ? warm
          ? (r + k) % 3 === 0 ? '#fde68a' : '#fef3c7'
          : (r + k) % 3 === 0 ? '#7dd3fc' : '#bae6fd'
        : '#0f172a';
      ctx.fillRect(k * cw + cw * 0.16, r * rh + rh * 0.22, cw * 0.68, rh * 0.56);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePosterTex(c1: string, c2: string, title: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 240;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 160, 240);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 160, 240);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(80, 100, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 80, 198);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Compute position & heading on a square ring loop of half-size `half`
function sampleSquareLoop(half: number, dist: number): { x: number; z: number; yaw: number } {
  const side = half * 2;
  const perim = side * 4;
  const d = ((dist % perim) + perim) % perim;
  if (d < side) {
    // North edge: -half -> +half along X, z = -half
    return { x: -half + d, z: -half, yaw: Math.PI / 2 };
  }
  if (d < side * 2) {
    // East edge: x = +half, z: -half -> +half
    return { x: half, z: -half + (d - side), yaw: 0 };
  }
  if (d < side * 3) {
    // South edge: x: +half -> -half, z = +half
    return { x: half - (d - side * 2), z: half, yaw: -Math.PI / 2 };
  }
  // West edge: x = -half, z: +half -> -half
  return { x: -half, z: half - (d - side * 3), yaw: Math.PI };
}

export function buildMetropolisDistricts(
  mats: MetropolisMaterials
): MetropolisController {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const snowCaps: THREE.Mesh[] = [];
  const trees: THREE.Group[] = [];
  const movingVehicles: MovingVehicle[] = [];
  const sirenLights: THREE.Mesh[] = [];
  const beaconLights: THREE.Mesh[] = [];
  const marqueeBulbs: THREE.Mesh[] = [];

  // Giant International Airport (East expansion: 2 parallel runways, T1/T2 terminals, 8 jet bridges, ATC tower, hangars, fuel farm, 12 planes)
  const airport = buildNexusAirport();
  root.add(airport.root);

  // Greater Metropolis 360° Expansion (6 satellite cities, University, West Lake, Expo Center, Metro Hub, Sun Square, hundreds of towers/houses, 64 cars, 520 residents)
  const greaterMetropolis = buildGreaterMetropolis();
  root.add(greaterMetropolis.root);

  // Floating Sky Islands Archipelago (5 grand islands with waterfalls, palace, pagoda, observatory, village windmill, sky landing strips, clouds & balloons)
  const skyIslands = buildSkyIslands();
  root.add(skyIslands.root);

  // Shared Geometries
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const coneGeo = new THREE.ConeGeometry(0.76, 1, 4);
  const sphereGeo = new THREE.SphereGeometry(0.5, 8, 6);
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1, 6);
  const crownGeo = new THREE.DodecahedronGeometry(1, 0);
  const snowCapGeo = new THREE.SphereGeometry(0.86, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const wheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.18, 8);
  disposables.push(boxGeo, cylGeo, coneGeo, sphereGeo, trunkGeo, crownGeo, snowCapGeo, wheelGeo);

  // Shared Materials
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const laneDashMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.92 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.9 });
  const trackMat = new THREE.MeshStandardMaterial({ color: 0xb94a3e, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 });
  const redCarpetMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.4,
    roughness: 0.12,
    metalness: 0.2,
  });
  const glassCyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.5,
  });
  const glassIndigoMat = new THREE.MeshStandardMaterial({
    color: 0x312e81,
    roughness: 0.22,
    metalness: 0.45,
  });
  const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const blueGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const warmGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.35 });

  const skyWarmTex = makeSkyscraperTex(true);
  const skyCoolTex = makeSkyscraperTex(false);
  const skyWarmOverlay = new THREE.MeshStandardMaterial({
    map: skyWarmTex,
    emissiveMap: skyWarmTex,
    emissive: 0xfde68a,
    emissiveIntensity: 0.85,
    transparent: true,
    roughness: 0.2,
  });
  const skyCoolOverlay = new THREE.MeshStandardMaterial({
    map: skyCoolTex,
    emissiveMap: skyCoolTex,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.8,
    transparent: true,
    roughness: 0.2,
  });

  const towerBodyColors = [0x334155, 0x3b526d, 0x2c4257, 0x475569, 0x3f4f6b, 0x1e3a5f];
  const towerBodyMats = towerBodyColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.32, metalness: 0.48 })
  );
  const houseColors = [0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xdcfce7, 0xffedd5, 0xede9fe];
  const houseMats = houseColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 })
  );
  const roofColors = [0xb94a3e, 0x0f766e, 0xc28a2e, 0x334155];
  const roofMats = roofColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })
  );

  disposables.push(
    asphaltMat,
    sidewalkMat,
    laneDashMat,
    whiteMat,
    darkSlateMat,
    trunkMat,
    lawnMat,
    trackMat,
    goldMat,
    redCarpetMat,
    waterMat,
    glassCyanMat,
    glassIndigoMat,
    redGlowMat,
    blueGlowMat,
    warmGlowMat,
    headLightMat,
    tailLightMat,
    wheelMat,
    poleMat,
    skyWarmTex,
    skyCoolTex,
    skyWarmOverlay,
    skyCoolOverlay,
    ...towerBodyMats,
    ...houseMats,
    ...roofMats
  );

  // Helper: Seasonal tree synced with global 5-season weather engine
  function addTree(x: number, z: number, sc = 1.0, accent = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunkH = 2.0 * sc;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.scale.set(sc, trunkH, sc);
    trunk.position.y = trunkH / 2;
    g.add(trunk);

    const cr = 1.48 * sc;
    const crown = new THREE.Mesh(crownGeo, accent ? mats.foliageAccentMat : mats.foliageMat);
    crown.scale.set(cr, cr * 0.92, cr);
    crown.position.y = trunkH + cr * 0.62;
    g.add(crown);

    const cap = new THREE.Mesh(snowCapGeo, mats.snowCapMat);
    cap.scale.set(cr * 0.98, cr * 0.68, cr * 0.98);
    cap.position.y = trunkH + cr * 0.95;
    cap.visible = false;
    g.add(cap);
    snowCaps.push(cap);

    root.add(g);
    trees.push(g);
  }

  function addSign(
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
  ) {
    const tex = makeSignTex(title, sub, bgA, bgB, '#ffffff', accent);
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    disposables.push(tex, mat);
    const m = new THREE.Mesh(boxGeo, mat);
    m.scale.set(w, h, 0.45);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    parent.add(m);
  }

  // =========================================================================
  // 1. OUTER RING BOULEVARD (±86) + SIDEWALKS + CROSSWALKS + 44 STREETLAMPS
  // =========================================================================
  const RING_HALF = 86;
  const roadW = 10;
  const roadLen = RING_HALF * 2 + roadW;

  const roadEdges: Array<[number, number, number, number, boolean]> = [
    [0, -RING_HALF, roadLen, roadW, true],
    [0, RING_HALF, roadLen, roadW, true],
    [-RING_HALF, 0, roadW, roadLen, false],
    [RING_HALF, 0, roadW, roadLen, false],
  ];
  for (const [rx, rz, rw, rd, horiz] of roadEdges) {
    const swTop = horiz ? 0.16 : 0.12;
    const rdTop = horiz ? 0.32 : 0.26;
    const sw = new THREE.Mesh(boxGeo, sidewalkMat);
    sw.scale.set(rw + 4.4, swTop, rd + 4.4);
    sw.position.set(rx, swTop * 0.5, rz);
    root.add(sw);

    const rdMesh = new THREE.Mesh(boxGeo, asphaltMat);
    rdMesh.scale.set(rw, rdTop, rd);
    rdMesh.position.set(rx, rdTop * 0.5, rz);
    root.add(rdMesh);
  }

  // Yellow dashed lane centerlines around the entire ring boulevard (skip corner overlap)
  const dashCoords: Array<[number, number, boolean]> = [];
  for (let p = -RING_HALF + 10; p <= RING_HALF - 10; p += 8) {
    dashCoords.push([p, -RING_HALF, true]);
    dashCoords.push([p, RING_HALF, true]);
    dashCoords.push([-RING_HALF, p, false]);
    dashCoords.push([RING_HALF, p, false]);
  }
  const dashInst = new THREE.InstancedMesh(boxGeo, laneDashMat, dashCoords.length);
  const dummy = new THREE.Object3D();
  dashCoords.forEach(([dx, dz, horiz], i) => {
    dummy.position.set(dx, 0.36, dz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(horiz ? 3.8 : 0.35, 0.04, horiz ? 0.35 : 3.8);
    dummy.updateMatrix();
    dashInst.setMatrixAt(i, dummy.matrix);
  });
  dashInst.instanceMatrix.needsUpdate = true;
  root.add(dashInst);
  disposables.push(dashInst);

  // Glowing Streetlamps lining the ring boulevard (2 InstancedMeshes!)
  const lampCoords: Array<[number, number]> = [];
  for (let p = -RING_HALF + 12; p <= RING_HALF - 12; p += 16) {
    lampCoords.push([p, -RING_HALF - 6.2]);
    lampCoords.push([p, RING_HALF + 6.2]);
    lampCoords.push([-RING_HALF - 6.2, p]);
    lampCoords.push([RING_HALF + 6.2, p]);
  }
  const lampPoleInst = new THREE.InstancedMesh(cylGeo, poleMat, lampCoords.length);
  const lampBulbInst = new THREE.InstancedMesh(sphereGeo, warmGlowMat, lampCoords.length);
  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 2.75, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.32, 5.5, 0.32);
    dummy.updateMatrix();
    lampPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 5.65, lz);
    dummy.scale.set(0.95, 0.72, 0.95);
    dummy.updateMatrix();
    lampBulbInst.setMatrixAt(i, dummy.matrix);
  });
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  root.add(lampPoleInst, lampBulbInst);
  disposables.push(lampPoleInst, lampBulbInst);

  // =========================================================================
  // 2. GRAND CINEMA IMAX NEXUS (South Boulevard Center: x=0, z=102)
  // =========================================================================
  const cinemaG = new THREE.Group();
  cinemaG.position.set(0, 0, 106);
  root.add(cinemaG);

  const cPlaza = new THREE.Mesh(boxGeo, sidewalkMat);
  cPlaza.scale.set(34, 0.14, 22);
  cPlaza.position.set(0, 0.07, -1);
  cinemaG.add(cPlaza);

  const redCarpet = new THREE.Mesh(boxGeo, redCarpetMat);
  redCarpet.scale.set(6.4, 0.17, 10.5);
  redCarpet.position.set(0, 0.085, -8.5);
  cinemaG.add(redCarpet);

  const cHall = new THREE.Mesh(boxGeo, glassIndigoMat);
  cHall.scale.set(28, 12.5, 14);
  cHall.position.set(0, 6.35, 1.5);
  cinemaG.add(cHall);

  const cCrown = new THREE.Mesh(boxGeo, goldMat);
  cCrown.scale.set(29.2, 1.0, 15.2);
  cCrown.position.set(0, 13.0, 1.5);
  cinemaG.add(cCrown);

  const cTop = new THREE.Mesh(boxGeo, darkSlateMat);
  cTop.scale.set(20, 3.0, 10);
  cTop.position.set(0, 14.9, 1.5);
  cinemaG.add(cTop);

  // Glowing crimson marquee canopy facing North toward city center
  const marquee = new THREE.Mesh(boxGeo, redCarpetMat);
  marquee.scale.set(20, 1.8, 3.2);
  marquee.position.set(0, 5.2, -6.2);
  cinemaG.add(marquee);

  for (let i = -4; i <= 4; i++) {
    const bulb = new THREE.Mesh(sphereGeo, warmGlowMat);
    bulb.scale.set(0.65, 0.65, 0.65);
    bulb.position.set(i * 2.1, 6.25, -7.8);
    cinemaG.add(bulb);
    marqueeBulbs.push(bulb);
  }

  // 3 vibrant movie posters on North & South facades
  const posterSpecs: Array<[string, string, string, number]> = [
    ['#be123c', '#f59e0b', 'NEXUS HERO', -8.2],
    ['#0284c7', '#7c3aed', 'SAO BĂNG', 0],
    ['#059669', '#0ea5e9', 'THÀNH PHỐ', 8.2],
  ];
  for (const [c1, c2, title, px] of posterSpecs) {
    const pTex = makePosterTex(c1, c2, title);
    const pMat = new THREE.MeshBasicMaterial({ map: pTex });
    disposables.push(pTex, pMat);
    const pm = new THREE.Mesh(boxGeo, pMat);
    pm.scale.set(4.8, 6.2, 0.3);
    pm.position.set(px, 9.2, -5.65);
    cinemaG.add(pm);
  }

  // Ticket booth on red carpet
  const booth = new THREE.Mesh(boxGeo, goldMat);
  booth.scale.set(3.2, 3.4, 2.6);
  booth.position.set(0, 1.8, -6.8);
  cinemaG.add(booth);
  const boothGlass = new THREE.Mesh(boxGeo, glassCyanMat);
  boothGlass.scale.set(2.6, 1.5, 2.7);
  boothGlass.position.set(0, 2.3, -6.8);
  cinemaG.add(boothGlass);

  addSign(cinemaG, 'RẠP CHIẾU PHIM IMAX', 'NEXUS CINEMA · ĐANG CHIẾU', '#7f1d1d', '#1e1b4b', '#fde047', 19, 3.4, 0, 16.5, -3.7, Math.PI);
  addSign(cinemaG, 'RẠP CHIẾU PHIM IMAX', 'NEXUS CINEMA · ĐANG CHIẾU', '#7f1d1d', '#1e1b4b', '#fde047', 19, 3.4, 0, 16.5, 6.7, 0);

  // =========================================================================
  // 3. CENTRAL PARK & GIANT ROTATING FERRIS WHEEL (East: x=104, z=0)
  // =========================================================================
  const parkG = new THREE.Group();
  parkG.position.set(111, 0, -34);
  root.add(parkG);

  const pLawn = new THREE.Mesh(boxGeo, lawnMat);
  pLawn.scale.set(28, 0.14, 42);
  pLawn.position.set(0, 0.07, 0);
  parkG.add(pLawn);

  // Turquoise fountain pond
  const pond = new THREE.Mesh(cylGeo, waterMat);
  pond.scale.set(14, 0.2, 12);
  pond.position.set(-2, 0.12, 10);
  parkG.add(pond);

  const fBase = new THREE.Mesh(cylGeo, whiteMat);
  fBase.scale.set(3.4, 1.2, 3.4);
  fBase.position.set(-2, 0.65, 10);
  parkG.add(fBase);

  const fPlume = new THREE.Mesh(cylGeo, glassCyanMat);
  fPlume.scale.set(0.95, 3.4, 0.95);
  fPlume.position.set(-2, 2.4, 10);
  parkG.add(fPlume);

  // Giant Animated Ferris Wheel!
  const wheelY = 14.5;
  const wheelR = 11.2;
  const legL = new THREE.Mesh(boxGeo, whiteMat);
  legL.scale.set(1.1, wheelY + 1, 1.6);
  legL.position.set(2, wheelY / 2, -9.5);
  legL.rotation.z = 0.2;
  parkG.add(legL);

  const legR = new THREE.Mesh(boxGeo, whiteMat);
  legR.scale.set(1.1, wheelY + 1, 1.6);
  legR.position.set(2, wheelY / 2, -14.5);
  legR.rotation.z = 0.2;
  parkG.add(legR);

  const ferrisWheelPivot = new THREE.Group();
  ferrisWheelPivot.position.set(2, wheelY, -12);
  ferrisWheelPivot.rotation.y = Math.PI / 2; // faces West toward city center!
  parkG.add(ferrisWheelPivot);

  const rimGeo = new THREE.TorusGeometry(wheelR, 0.38, 8, 32);
  disposables.push(rimGeo);
  const rim = new THREE.Mesh(rimGeo, glassCyanMat);
  ferrisWheelPivot.add(rim);

  const gondolas: THREE.Group[] = [];
  const gondolaColors = [0xf43f5e, 0xfacc15, 0x34d399, 0x38bdf8, 0xa78bfa, 0xfb923c];
  const gMats = gondolaColors.map((c) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.2 });
    disposables.push(m);
    return m;
  });

  const spokeCount = 12;
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(boxGeo, whiteMat);
    spoke.scale.set(0.24, wheelR * 2, 0.24);
    spoke.rotation.z = a;
    ferrisWheelPivot.add(spoke);

    const gWrap = new THREE.Group();
    gWrap.position.set(Math.cos(a) * wheelR, Math.sin(a) * wheelR, 0);
    const cabin = new THREE.Mesh(boxGeo, gMats[i % gMats.length]);
    cabin.scale.set(1.8, 1.7, 1.8);
    cabin.position.y = -0.85;
    gWrap.add(cabin);
    ferrisWheelPivot.add(gWrap);
    gondolas.push(gWrap);
  }

  addSign(parkG, 'CÔNG VIÊN & VÒNG QUAY', 'NEXUS CENTRAL PARK', '#065f46', '#0c4a6e', '#7dd3fc', 16, 3.0, -10.5, 4.5, 0, -Math.PI / 2);

  // =========================================================================
  // 4. STADIUM NEXUS ARENA (West-North: x=-108, z=-28)
  // =========================================================================
  const stadG = new THREE.Group();
  stadG.position.set(-110, 0, -28);
  root.add(stadG);

  const track = new THREE.Mesh(boxGeo, trackMat);
  track.scale.set(28, 0.22, 40);
  track.position.y = 0.11;
  stadG.add(track);

  const pitchTex = makePitchTex();
  const pitchMat = new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.85 });
  disposables.push(pitchTex, pitchMat);
  const pitch = new THREE.Mesh(boxGeo, pitchMat);
  pitch.scale.set(20, 0.28, 30);
  pitch.rotation.y = Math.PI / 2;
  pitch.position.y = 0.14;
  stadG.add(pitch);

  // Wait: swap pitch dimensions so goals face North/South cleanly
  pitch.rotation.y = 0;
  pitch.scale.set(20, 0.28, 32);

  // Grandstands on West & East edges
  for (const sx of [-13.5, 13.5]) {
    const stand = new THREE.Mesh(boxGeo, whiteMat);
    stand.scale.set(4.5, 5.2, 34);
    stand.position.set(sx, 2.6, 0);
    stadG.add(stand);

    const roof = new THREE.Mesh(boxGeo, glassCyanMat);
    roof.scale.set(6.2, 0.65, 36);
    roof.position.set(sx + (sx < 0 ? 0.8 : -0.8), 6.2, 0);
    stadG.add(roof);
  }
  // 4 Floodlight Towers
  for (const fx of [-14.5, 14.5]) {
    for (const fz of [-19, 19]) {
      const pole = new THREE.Mesh(cylGeo, poleMat);
      pole.scale.set(0.65, 15.5, 0.65);
      pole.position.set(fx, 7.75, fz);
      stadG.add(pole);
      const bank = new THREE.Mesh(boxGeo, warmGlowMat);
      bank.scale.set(2.8, 1.8, 0.9);
      bank.position.set(fx, 15.8, fz);
      stadG.add(bank);
    }
  }
  addSign(stadG, 'SÂN VẬN ĐỘNG ARENA', 'BÓNG ĐÁ & THỂ THAO NEXUS', '#1e3a8a', '#064e3b', '#facc15', 16, 3.0, 12.8, 8.2, 0, Math.PI / 2);

  // =========================================================================
  // 5. HOSPITAL NEXUS INTERNATIONAL (West-South: x=-104, z=42)
  // =========================================================================
  const hospG = new THREE.Group();
  hospG.position.set(-109, 0, 42);
  root.add(hospG);

  const hBase = new THREE.Mesh(boxGeo, sidewalkMat);
  hBase.scale.set(26, 0.16, 26);
  hBase.position.y = 0.08;
  hospG.add(hBase);

  const hTower = new THREE.Mesh(boxGeo, whiteMat);
  hTower.scale.set(16, 17, 18);
  hTower.position.set(-2, 8.6, 0);
  hospG.add(hTower);

  const hOverlay = new THREE.Mesh(boxGeo, skyCoolOverlay);
  hOverlay.scale.set(16.12, 14.5, 18.12);
  hOverlay.position.set(-2, 8.8, 0);
  hospG.add(hOverlay);

  // Iconic 3D glowing red cross
  const crossV = new THREE.Mesh(boxGeo, redGlowMat);
  crossV.scale.set(0.5, 4.6, 1.5);
  crossV.position.set(6.2, 12.5, 0);
  hospG.add(crossV);
  const crossH = new THREE.Mesh(boxGeo, redGlowMat);
  crossH.scale.set(0.5, 1.5, 4.6);
  crossH.position.set(6.2, 12.5, 0);
  hospG.add(crossH);

  // Rooftop Helipad
  const heliTex = makeHelipadTex();
  const heliMat = new THREE.MeshBasicMaterial({ map: heliTex });
  disposables.push(heliTex, heliMat);
  const heli = new THREE.Mesh(boxGeo, heliMat);
  heli.scale.set(9.5, 0.25, 9.5);
  heli.position.set(-2, 17.25, 0);
  hospG.add(heli);

  // Parked Ambulance
  const amb = new THREE.Group();
  amb.position.set(9.5, 0.18, 2);
  const ambBody = new THREE.Mesh(boxGeo, whiteMat);
  ambBody.scale.set(2.4, 2.0, 4.8);
  ambBody.position.y = 1.25;
  amb.add(ambBody);
  const ambStripe = new THREE.Mesh(boxGeo, redGlowMat);
  ambStripe.scale.set(2.46, 0.4, 4.84);
  ambStripe.position.y = 1.1;
  amb.add(ambStripe);
  const ambSiren = new THREE.Mesh(boxGeo, redGlowMat);
  ambSiren.scale.set(1.2, 0.35, 0.55);
  ambSiren.position.set(0, 2.4, 1.2);
  amb.add(ambSiren);
  sirenLights.push(ambSiren);
  hospG.add(amb);

  addSign(hospG, 'BỆNH VIỆN QUỐC TẾ', 'NEXUS MEDICAL · 24/7', '#dc2626', '#7f1d1d', '#ffffff', 14.5, 2.8, 6.2, 18.6, 0, Math.PI / 2);

  // =========================================================================
  // 6. GRAND SHOPPING MALL (North Boulevard Center: x=0, z=-106)
  // =========================================================================
  const mallG = new THREE.Group();
  mallG.position.set(0, 0, -106);
  root.add(mallG);

  const mPlaza = new THREE.Mesh(boxGeo, sidewalkMat);
  mPlaza.scale.set(42, 0.16, 24);
  mPlaza.position.y = 0.08;
  mallG.add(mPlaza);

  const mLow = new THREE.Mesh(boxGeo, whiteMat);
  mLow.scale.set(36, 9.5, 16);
  mLow.position.set(0, 4.85, -1);
  mallG.add(mLow);

  const mGlass = new THREE.Mesh(boxGeo, glassCyanMat);
  mGlass.scale.set(32, 7.2, 16.2);
  mGlass.position.set(0, 4.9, -1);
  mallG.add(mGlass);

  const mTop = new THREE.Mesh(boxGeo, towerBodyMats[0]);
  mTop.scale.set(22, 7.5, 12);
  mTop.position.set(0, 13.2, -1);
  mallG.add(mTop);

  const mDome = new THREE.Mesh(sphereGeo, goldMat);
  mDome.scale.set(14, 6.5, 10);
  mDome.position.set(0, 17.5, -1);
  mallG.add(mDome);

  addSign(mallG, 'TTTM GRAND MALL', 'MUA SẮM · ẨM THỰC · GIẢI TRÍ', '#0284c7', '#1e1b4b', '#fde047', 22, 3.8, 0, 11.2, 7.4, 0);

  // =========================================================================
  // 7. OUTDOOR CAFÉ & FOOD STREETS (SE: 64,102 & SW: -64,102)
  // =========================================================================
  function addCafePlaza(cx: number, cz: number, title: string, sub: string, bgA: string, accent: string) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const pad = new THREE.Mesh(boxGeo, sidewalkMat);
    pad.scale.set(26, 0.14, 18);
    pad.position.y = 0.07;
    cg.add(pad);

    const shop = new THREE.Mesh(boxGeo, houseMats[0]);
    shop.scale.set(20, 6.4, 7.5);
    shop.position.set(0, 3.3, 4.2);
    cg.add(shop);

    const shopWin = new THREE.Mesh(boxGeo, skyWarmOverlay);
    shopWin.scale.set(18, 4.5, 7.62);
    shopWin.position.set(0, 3.0, 4.2);
    cg.add(shopWin);

    addSign(cg, title, sub, bgA, '#1e293b', accent, 16.5, 2.9, 0, 7.8, 0.3, Math.PI);

    // Colorful outdoor café umbrellas & bistro tables
    const uCols = [0xf43f5e, 0x06b6d4, 0xf59e0b, 0x10b981, 0xa855f7];
    for (let i = 0; i < 5; i++) {
      const ux = -9.2 + i * 4.6;
      const uz = -4.2;
      const tbl = new THREE.Mesh(cylGeo, whiteMat);
      tbl.scale.set(1.8, 0.18, 1.8);
      tbl.position.set(ux, 1.0, uz);
      cg.add(tbl);
      const pole = new THREE.Mesh(cylGeo, poleMat);
      pole.scale.set(0.16, 3.2, 0.16);
      pole.position.set(ux, 1.6, uz);
      cg.add(pole);
      const uMat = new THREE.MeshStandardMaterial({ color: uCols[i % uCols.length], roughness: 0.55 });
      disposables.push(uMat);
      const umb = new THREE.Mesh(coneGeo, uMat);
      umb.scale.set(2.4, 1.1, 2.4);
      umb.position.set(ux, 3.35, uz);
      umb.rotation.y = Math.PI / 4;
      cg.add(umb);
    }
    root.add(cg);
  }
  addCafePlaza(64, 106, 'PHỐ CAFÉ & BÁNH NGỌT', 'CHILL NGOÀI TRỜI 24/7', '#92400e', '#fde047');
  addCafePlaza(-64, 106, 'CHỢ ĐÊM & ẨM THỰC', 'TRÀ SỮA · BBQ · STREET FOOD', '#be185d', '#fbcfe8');

  // =========================================================================
  // 8. EV CHARGING & GAS STATION (110, -72) + FIRE/POLICE STATION (108, 42)
  // =========================================================================
  const evG = new THREE.Group();
  evG.position.set(110, 0, -72);
  const evPad = new THREE.Mesh(boxGeo, asphaltMat);
  evPad.scale.set(18, 0.12, 18);
  evPad.position.y = 0.06;
  evG.add(evPad);
  const evCanopy = new THREE.Mesh(boxGeo, glassCyanMat);
  evCanopy.scale.set(12, 0.65, 10);
  evCanopy.position.set(0, 5.2, 0);
  evG.add(evCanopy);
  for (const px of [-4.5, 4.5]) {
    for (const pz of [-3.5, 3.5]) {
      const p = new THREE.Mesh(boxGeo, whiteMat);
      p.scale.set(0.55, 5.2, 0.55);
      p.position.set(px, 2.6, pz);
      evG.add(p);
    }
  }
  addSign(evG, 'TRẠM SẠC EV & XĂNG', 'NĂNG LƯỢNG XANH NEXUS', '#0e7490', '#0f172a', '#67e8f9', 12, 2.4, -6.2, 6.2, 0, -Math.PI / 2);
  root.add(evG);

  const fireG = new THREE.Group();
  fireG.position.set(108, 0, 42);
  const fPad = new THREE.Mesh(boxGeo, sidewalkMat);
  fPad.scale.set(18, 0.14, 18);
  fPad.position.y = 0.07;
  fireG.add(fPad);
  const fBldg = new THREE.Mesh(boxGeo, redCarpetMat);
  fBldg.scale.set(12, 8.5, 14);
  fBldg.position.set(2, 4.35, 0);
  fireG.add(fBldg);
  const fireTruck = new THREE.Mesh(boxGeo, redGlowMat);
  fireTruck.scale.set(2.5, 2.3, 5.6);
  fireTruck.position.set(-5.8, 1.3, -2.5);
  fireTruck.userData.nexusVehicle = 'bus';
  fireTruck.userData.nexusCategory = 'bus';
  fireTruck.userData.nexusLabel = 'Xe cứu hỏa PCCC';
  fireTruck.userData.nexusColor = 0xef4444;
  fireTruck.userData.nexusMoving = false;
  fireG.add(fireTruck);
  const policeCar = new THREE.Mesh(boxGeo, glassCyanMat);
  policeCar.scale.set(2.0, 1.4, 4.0);
  policeCar.position.set(-5.8, 0.85, 3.2);
  policeCar.userData.nexusVehicle = 'car';
  policeCar.userData.nexusCategory = 'car';
  policeCar.userData.nexusLabel = 'Xe cảnh sát 24/7';
  policeCar.userData.nexusColor = 0x0284c7;
  policeCar.userData.nexusMoving = false;
  fireG.add(policeCar);
  const pSiren = new THREE.Mesh(boxGeo, blueGlowMat);
  pSiren.scale.set(1.1, 0.3, 0.5);
  pSiren.position.set(-5.8, 1.7, 3.2);
  fireG.add(pSiren);
  sirenLights.push(pSiren);
  addSign(fireG, 'PCCC & CẢNH SÁT', 'AN NINH ĐÔ THỊ 24/7', '#991b1b', '#1e3a8a', '#fde047', 12.5, 2.4, -4.2, 9.8, 0, -Math.PI / 2);
  root.add(fireG);

  // =========================================================================
  // 9. 360° OUTER SKYSCRAPER SKYLINE (32 Tall Modern Glass Towers!)
  // =========================================================================
  const skyCoords: Array<[number, number, number, number, number, boolean]> = [
    // North horizon
    [-118, -124, 14, 52, 13, false], [-92, -126, 13, 44, 12, true], [-64, -128, 15, 62, 14, false],
    [-34, -130, 14, 48, 13, true], [34, -130, 15, 58, 14, false], [64, -128, 14, 46, 13, true],
    [94, -126, 15, 54, 14, false], [122, -120, 14, 42, 13, true],
    // East horizon
    [134, -88, 14, 48, 13, false], [136, -58, 15, 58, 14, true], [138, -28, 14, 45, 13, false],
    [138, 28, 15, 56, 14, true], [136, 58, 14, 50, 13, false], [134, 88, 15, 44, 14, true],
    [122, 118, 14, 42, 13, false],
    // South horizon
    [92, 128, 14, 46, 13, true], [60, 130, 15, 38, 14, false], [30, 130, 14, 44, 13, true],
    [-30, 130, 14, 42, 13, false], [-60, 130, 15, 48, 14, true], [-92, 128, 14, 40, 13, false],
    [-122, 118, 14, 46, 13, true],
    // West horizon
    [-134, 88, 15, 52, 14, false], [-136, 58, 14, 44, 13, true], [-138, 20, 15, 60, 14, false],
    [-138, -8, 14, 48, 13, true], [-138, -56, 15, 54, 14, false], [-134, -88, 14, 46, 13, true],
    // Extra corner spires
    [118, -104, 12, 66, 12, false], [-118, -104, 12, 62, 12, true],
    [116, 102, 12, 52, 12, false], [-116, 102, 12, 54, 12, true],
  ];

  // Guard helper so no skyline tower or extra home can ever sit on Ring Boulevard (±86),
  // Airport Expressway (z=0), Outer Ring 1 (±158), Grand Capital River (z=136), or Capital landmarks!
  const hitsLocalRoad = (x: number, z: number, halfSpan: number) => {
    // Inner Ring Boulevard (±86, sidewalk ±7.2)
    if (Math.abs(x) <= 94 + halfSpan && Math.abs(Math.abs(z) - 86) < 7.5 + halfSpan) return true;
    if (Math.abs(z) <= 94 + halfSpan && Math.abs(Math.abs(x) - 86) < 7.5 + halfSpan) return true;
    // Airport Expressway (z=0, x=88..202)
    if (x >= 86 - halfSpan && x <= 204 + halfSpan && Math.abs(z) < 10.5 + halfSpan) return true;
    // Outer Ring 1 (North/South z=±158, West x=-158)
    if (Math.abs(Math.abs(z) - 158) < 10.2 + halfSpan) return true;
    if (Math.abs(x + 158) < 10.2 + halfSpan) return true;
    // Grand Capital River & promenade banks (z=127..145)
    if (Math.abs(x) < 145 + halfSpan && z > 125 - halfSpan && z < 147 + halfSpan) return true;
    // North Capital Heritage Quarter (Capitol, Presidential Palace, Central Bank & Court)
    if (Math.abs(x) < 92 + halfSpan && z < -118 + halfSpan && z > -148 - halfSpan) return true;
    // West Cultural Quarter (Museum, Opera House & Cathedral)
    if (x < -118 + halfSpan && x > -145 - halfSpan && z > -70 - halfSpan && z < 68 + halfSpan) return true;
    return false;
  };

  skyCoords.forEach(([tx, tz, w, h, d, warm], i) => {
    if (hitsLocalRoad(tx, tz, Math.max(w, d) * 0.52)) return;
    const g = new THREE.Group();
    g.position.set(tx, 0, tz);
    const body = new THREE.Mesh(boxGeo, towerBodyMats[i % towerBodyMats.length]);
    body.scale.set(w, h, d);
    body.position.y = h / 2;
    g.add(body);

    const win = new THREE.Mesh(boxGeo, warm ? skyWarmOverlay : skyCoolOverlay);
    win.scale.set(w + 0.16, h - 3, d + 0.16);
    win.position.y = h / 2 + 0.8;
    g.add(win);

    // Stepped penthouse crown + spire beacon on taller towers
    const crown = new THREE.Mesh(boxGeo, i % 3 === 0 ? goldMat : darkSlateMat);
    crown.scale.set(w * 0.72, 3.6, d * 0.72);
    crown.position.y = h + 1.8;
    g.add(crown);

    if (h >= 50) {
      const spire = new THREE.Mesh(cylGeo, poleMat);
      spire.scale.set(0.38, 10.5, 0.38);
      spire.position.y = h + 8.5;
      g.add(spire);
      const beacon = new THREE.Mesh(sphereGeo, redGlowMat);
      beacon.scale.set(0.85, 0.85, 0.85);
      beacon.position.y = h + 13.8;
      g.add(beacon);
      beaconLights.push(beacon);
    }
    root.add(g);
  });

  // Extra cozy outer neighborhood houses filling gaps cleanly off every road & landmark
  const extraHomes: Array<[number, number, number]> = [
    [32, 106, 0], [40, 106, 1], [-32, 106, 2], [-40, 106, 3],
    [34, -106, 4], [44, -106, 5], [54, -106, 0], [64, -106, 1],
    [-34, -106, 2], [-44, -106, 3], [-54, -106, 4], [-64, -106, 5],
    [108, 62, 0], [116, 62, 1], [108, 22, 2], [116, 22, 3],
    [-108, 10, 4], [-116, 10, 5], [-108, -64, 0], [-116, -64, 1],
    [102, 106, 2], [110, 106, 3], [-102, 106, 4], [-110, 106, 5],
  ];
  extraHomes.forEach(([hx, hz, ci], i) => {
    if (hitsLocalRoad(hx, hz, 3.6)) return;
    const hg = new THREE.Group();
    hg.position.set(hx, 0, hz);
    const body = new THREE.Mesh(boxGeo, houseMats[ci % houseMats.length]);
    body.scale.set(5.6, 4.8 + (i % 2) * 1.4, 5.4);
    body.position.y = body.scale.y / 2;
    hg.add(body);
    const roof = new THREE.Mesh(coneGeo, roofMats[i % roofMats.length]);
    roof.scale.set(6.2, 2.2, 6.2);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = body.scale.y + 1.05;
    hg.add(roof);
    root.add(hg);
  });

  // =========================================================================
  // 10. 24 CONTINUOUSLY MOVING VEHICLES (Cars, Buses, Taxis, EVs!)
  // =========================================================================
  const vehicleColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xf97316, 0x06b6d4, 0xa855f7, 0xf8fafc];
  const vehicleMats = vehicleColors.map((c) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.4 });
    disposables.push(m);
    return m;
  });

  const vehicleCount = 24;
  for (let i = 0; i < vehicleCount; i++) {
    const isBus = i % 6 === 0;
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const lane = dir === 1 ? RING_HALF - 2.3 : RING_HALF + 2.3;
    const vg = new THREE.Group();
    const vColor = vehicleColors[isBus ? 2 : i % vehicleColors.length];
    vg.userData.nexusVehicle = isBus ? 'bus' : 'car';
    vg.userData.nexusCategory = isBus ? 'bus' : 'car';
    vg.userData.nexusLabel = isBus
      ? `Xe buýt Vành đai #${Math.floor(i / 6) + 1}`
      : `Ô tô Vành đai #${i + 1}`;
    vg.userData.nexusColor = vColor;
    vg.userData.nexusMoving = true;

    const bodyW = isBus ? 2.4 : 1.7;
    const bodyH = isBus ? 2.2 : 0.72;
    const bodyL = isBus ? 6.4 : 3.4;

    const body = new THREE.Mesh(boxGeo, vehicleMats[isBus ? 2 : i % vehicleMats.length]);
    body.scale.set(bodyW, bodyH, bodyL);
    body.position.y = isBus ? 1.45 : 0.62;
    vg.add(body);

    if (!isBus) {
      const cab = new THREE.Mesh(boxGeo, glassCyanMat);
      cab.scale.set(1.48, 0.56, 1.75);
      cab.position.set(0, 1.18, -0.1);
      vg.add(cab);
    }

    // Headlights & Taillights
    for (const sx of [-bodyW * 0.32, bodyW * 0.32]) {
      const hl = new THREE.Mesh(boxGeo, headLightMat);
      hl.scale.set(0.32, 0.22, 0.14);
      hl.position.set(sx, 0.72, bodyL / 2 + 0.05);
      vg.add(hl);
      const tl = new THREE.Mesh(boxGeo, tailLightMat);
      tl.scale.set(0.32, 0.22, 0.14);
      tl.position.set(sx, 0.72, -bodyL / 2 - 0.05);
      vg.add(tl);
    }

    for (const wx of [-bodyW * 0.5, bodyW * 0.5]) {
      for (const wz of [bodyL * 0.32, -bodyL * 0.32]) {
        const wMesh = new THREE.Mesh(wheelGeo, wheelMat);
        wMesh.rotation.z = Math.PI / 2;
        wMesh.position.set(wx, 0.28, wz);
        vg.add(wMesh);
      }
    }

    const perim = lane * 8;
    const startDist = (i / vehicleCount) * perim;
    root.add(vg);
    movingVehicles.push({
      group: vg,
      lane,
      dir,
      dist: startDist,
      speed: isBus ? 11.5 : 15 + (i % 5) * 2.2,
    });
  }

  // =========================================================================
  // 11. +144 DENSE ANIMATED RESIDENTS (3 InstancedMesh Draw Calls Total!)
  // =========================================================================
  const agents: CrowdAgent[] = [];
  // 80 walking along ALL 4 outer sidewalks (inner & outer edges)
  for (let i = 0; i < 80; i++) {
    const inner = i % 2 === 0;
    const lane = inner ? RING_HALF - 6.6 : RING_HALF + 6.6;
    const dir: 1 | -1 = i % 3 === 0 ? -1 : 1;
    agents.push({
      mode: 'ring',
      lane,
      dir,
      dist: (i / 80) * lane * 8,
      speed: 2.8 + (i % 7) * 0.45,
      baseX: 0,
      baseZ: 0,
      ampX: 0,
      ampZ: 0,
      phase: i * 1.13,
      scale: 0.86 + (i % 5) * 0.07,
      bobAmp: 0.14,
    });
  }
  // 64 buzzing inside ALL landmark plazas (cinema carpet, park, mall, stadium, hospital, cafes!)
  const plazaCenters: Array<[number, number, number, number, number]> = [
    [0, 97, 12, 2.5, 16],      // Cinema red carpet & ticket queue
    [104, -28, 8, 10, 14],     // Park & Ferris wheel pond
    [0, -96, 14, 3.5, 12],     // Grand Mall entrance
    [64, 101, 9, 3, 6],        // SE Café plaza
    [-64, 101, 9, 3, 6],       // SW Night market plaza
    [-97, -28, 2.5, 12, 5],    // Stadium arena entrance
    [-97, 42, 2.5, 8, 5],      // Hospital courtyard
  ];
  for (const [px, pz, rx, rz, cnt] of plazaCenters) {
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2;
      agents.push({
        mode: 'plaza',
        speed: 1.4 + (k % 4) * 0.35,
        baseX: px + Math.cos(a) * rx * 0.65,
        baseZ: pz + Math.sin(a) * rz * 0.65,
        ampX: 1.8 + (k % 3) * 0.9,
        ampZ: 1.8 + ((k + 1) % 3) * 0.8,
        phase: k * 1.7 + px * 0.1,
        scale: 0.85 + (k % 4) * 0.08,
        bobAmp: 0.12,
      });
    }
  }

  const crowdBodyGeo = new THREE.CylinderGeometry(0.28, 0.36, 1.05, 6);
  const crowdHeadGeo = new THREE.SphereGeometry(0.32, 7, 6);
  const crowdBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const crowdHeadMat = new THREE.MeshStandardMaterial({ color: 0xffdfc4, roughness: 0.65 });
  const crowdHairMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });

  const bodyInst = new THREE.InstancedMesh(crowdBodyGeo, crowdBodyMat, agents.length);
  const headInst = new THREE.InstancedMesh(crowdHeadGeo, crowdHeadMat, agents.length);
  const hatInst = new THREE.InstancedMesh(crowdHeadGeo, crowdHairMat, agents.length);

  const outfitPalette = [
    0xf43f5e, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7,
    0x06b6d4, 0xec4899, 0x84cc16, 0x6366f1, 0xf97316,
    0x14b8a6, 0xfacc15,
  ];
  const hairPalette = [0x1e293b, 0x451a03, 0x713f12, 0x334155, 0x991b1b, 0x0f766e];
  const tmpColor = new THREE.Color();

  agents.forEach((_, i) => {
    tmpColor.setHex(outfitPalette[i % outfitPalette.length]);
    bodyInst.setColorAt(i, tmpColor);
    tmpColor.setHex(hairPalette[i % hairPalette.length]);
    hatInst.setColorAt(i, tmpColor);
  });
  if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
  if (hatInst.instanceColor) hatInst.instanceColor.needsUpdate = true;

  root.add(bodyInst, headInst, hatInst);
  disposables.push(crowdBodyGeo, crowdHeadGeo, crowdBodyMat, crowdHeadMat, crowdHairMat, bodyInst, headInst, hatInst);

  // =========================================================================
  // 12. +52 SEASONAL TREES LINING NEW PARKS & AVENUES (strictly off roads!)
  // =========================================================================
  const treeSpots: Array<[number, number, number]> = [
    // Park & Ferris Wheel groves (111, -34)
    [99, -50, 1.2], [99, -18, 1.3], [123, -50, 1.25], [123, -18, 1.15],
    [99, -34, 1.05], [123, -34, 1.15],
    // Cinema plaza trees (0, 106)
    [-19, 100, 1.2], [19, 100, 1.2], [-20, 114, 1.15], [20, 114, 1.15],
    // Mall plaza trees (0, -106)
    [-22, -98, 1.2], [22, -98, 1.2], [-24, -114, 1.3], [24, -114, 1.3],
    // Hospital green courtyard (-109, 42)
    [-98, 30, 1.15], [-98, 54, 1.15], [-120, 32, 1.2], [-120, 52, 1.2],
    // Stadium perimeter trees (-110, -28)
    [-97, -46, 1.2], [-97, -10, 1.2], [-124, -40, 1.3], [-124, -16, 1.3],
    // Boulevard median greenbelt accents (safely inside ±76)
    [-76, -76, 1.3], [76, -76, 1.3], [-76, 76, 1.3], [76, 76, 1.3],
    [-46, -76, 1.2], [-24, -76, 1.2], [24, -76, 1.2], [46, -76, 1.2],
    [-46, 76, 1.2], [-24, 76, 1.2], [24, 76, 1.2], [46, 76, 1.2],
    [-76, -46, 1.2], [-76, -24, 1.2], [-76, 24, 1.2], [-76, 46, 1.2],
    [76, -46, 1.2], [76, -24, 1.2], [76, 24, 1.2], [76, 46, 1.2],
    // Café corners
    [50, 100, 1.0], [78, 100, 1.0], [-50, 100, 1.0], [-78, 100, 1.0],
    // EV & Fire corners
    [98, -64, 1.1], [98, -80, 1.1], [98, 32, 1.1], [98, 52, 1.1],
    [0, -76, 1.25], [0, 76, 1.25],
  ];
  treeSpots.forEach(([tx, tz, sc], i) => {
    if (!hitsLocalRoad(tx, tz, 1.4)) addTree(tx, tz, sc, i % 2 === 1);
  });

  // Reusable Object3D for instanced animation
  const animDummy = new THREE.Object3D();

  function update(dt: number, wallElapsedSec: number) {
    // Rotate giant Ferris Wheel & keep gondolas upright!
    ferrisWheelPivot.rotation.z = wallElapsedSec * 0.24;
    for (let i = 0; i < gondolas.length; i++) {
      gondolas[i].rotation.z = -ferrisWheelPivot.rotation.z;
    }

    // Pulsing fountain plume
    fPlume.scale.y = 3.2 + Math.sin(wallElapsedSec * 4.2) * 0.7;
    fPlume.position.y = 1.1 + fPlume.scale.y * 0.5;

    // Blinking cinema marquee bulbs, ambulance/police sirens & skyscraper aviation beacons
    const pulse = Math.sin(wallElapsedSec * 7.5) > 0;
    for (let i = 0; i < marqueeBulbs.length; i++) {
      marqueeBulbs[i].scale.setScalar((i % 2 === 0 ? pulse : !pulse) ? 0.85 : 0.45);
    }
    for (let i = 0; i < sirenLights.length; i++) {
      const on = Math.sin(wallElapsedSec * 10 + i * 2) > 0;
      sirenLights[i].scale.y = on ? 0.48 : 0.25;
    }
    for (let i = 0; i < beaconLights.length; i++) {
      const on = Math.sin(wallElapsedSec * 3.2 + i * 1.1) > 0.2;
      beaconLights[i].visible = on;
    }

    // Drive all 24 vehicles around the ring boulevard
    for (let i = 0; i < movingVehicles.length; i++) {
      const v = movingVehicles[i];
      v.dist += v.speed * v.dir * dt;
      const pose = sampleSquareLoop(v.lane, v.dist);
      v.group.position.set(pose.x, 0.30, pose.z);
      v.group.rotation.y = v.dir === 1 ? pose.yaw : pose.yaw + Math.PI;
    }

    // Animate all 144 instanced residents smoothly
    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i];
      let ax = ag.baseX;
      let az = ag.baseZ;
      if (ag.mode === 'ring' && ag.lane && ag.dir && ag.dist !== undefined) {
        ag.dist += ag.speed * ag.dir * dt;
        const p = sampleSquareLoop(ag.lane, ag.dist);
        ax = p.x;
        az = p.z;
      } else {
        ax = ag.baseX + Math.sin(wallElapsedSec * ag.speed * 0.65 + ag.phase) * ag.ampX;
        az = ag.baseZ + Math.cos(wallElapsedSec * ag.speed * 0.55 + ag.phase) * ag.ampZ;
      }
      const bob = Math.abs(Math.sin(wallElapsedSec * 6.5 + ag.phase)) * ag.bobAmp;
      const sc = ag.scale;

      // Torso
      animDummy.position.set(ax, 0.56 * sc + bob, az);
      animDummy.scale.set(sc, sc, sc);
      animDummy.rotation.set(0, 0, 0);
      animDummy.updateMatrix();
      bodyInst.setMatrixAt(i, animDummy.matrix);

      // Head
      animDummy.position.set(ax, 1.32 * sc + bob, az);
      animDummy.scale.set(sc, sc, sc);
      animDummy.updateMatrix();
      headInst.setMatrixAt(i, animDummy.matrix);

      // Hair / Cap
      animDummy.position.set(ax, 1.54 * sc + bob, az);
      animDummy.scale.set(sc * 0.96, sc * 0.58, sc * 0.96);
      animDummy.updateMatrix();
      hatInst.setMatrixAt(i, animDummy.matrix);
    }
    bodyInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
    hatInst.instanceMatrix.needsUpdate = true;

    // Gentle breeze sway on seasonal trees
    for (let i = 0; i < trees.length; i++) {
      trees[i].rotation.z = Math.sin(wallElapsedSec * 1.2 + i * 0.55) * 0.025;
    }

    // Update giant airport planes, radar, approach lights, helicopter & travelers
    airport.update(dt, wallElapsedSec);

    // Update greater metropolis outer traffic & 520 walking residents
    greaterMetropolis.update(dt, wallElapsedSec);

    // Update floating sky islands, waterfalls, crystals, balloons & clouds
    skyIslands.update(dt, wallElapsedSec);
  }

  function dispose() {
    airport.dispose();
    greaterMetropolis.dispose();
    skyIslands.dispose();
    disposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Ignore already disposed
      }
    });
  }

  return { root, snowCaps, trees, update, dispose };
}
