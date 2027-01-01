import * as THREE from 'three';

export interface SkyIslandSurface {
  name: string;
  x: number;
  z: number;
  rx: number;
  rz: number;
  topY: number;
}

export interface SkyIslandsController {
  root: THREE.Group;
  surfaces: SkyIslandSurface[];
  update: (dt: number, wallElapsedSec: number) => void;
  dispose: () => void;
}

export const SKY_ISLANDS_PRESET = {
  pos: [-168, 128, -22] as [number, number, number],
  target: [-68, 92, -98] as [number, number, number],
};

function makeSkySignTex(title: string, sub: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#0c4a6e');
  grad.addColorStop(1, '#312e81');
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
  ctx.fillText(sub, 256, 94);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyRunwayTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 8, 512, 5);
  ctx.fillRect(0, 115, 512, 5);
  ctx.fillStyle = '#f8fafc';
  for (let x = 26; x < 488; x += 48) {
    ctx.fillRect(x, 60, 26, 8);
  }
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SKY', 44, 64);
  ctx.fillText('PORT', 468, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const SKY_ISLAND_SURFACES: SkyIslandSurface[] = [
  { name: 'Đảo Thiên Đường NEXUS', x: -90, z: -110, rx: 46, rz: 34, topY: 90 },
  { name: 'Đảo Vườn Mây', x: 96, z: -102, rx: 32, rz: 26, topY: 104 },
  { name: 'Đảo Thiên Văn', x: 18, z: 122, rx: 30, rz: 28, topY: 118 },
  { name: 'Làng Trên Mây', x: -182, z: 54, rx: 34, rz: 28, topY: 84 },
  { name: 'Đảo Không Cảng', x: 258, z: -14, rx: 32, rz: 24, topY: 98 },
];

export function buildSkyIslands(): SkyIslandsController {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared Geometries
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const rockConeGeo = new THREE.ConeGeometry(0.52, 1, 9);
  const roofConeGeo = new THREE.ConeGeometry(0.75, 1, 4);
  const sphereGeo = new THREE.SphereGeometry(0.5, 10, 8);
  const octGeo = new THREE.OctahedronGeometry(0.5, 0);
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 1, 6);
  const crownGeo = new THREE.DodecahedronGeometry(1, 0);
  disposables.push(boxGeo, cylGeo, rockConeGeo, roofConeGeo, sphereGeo, octGeo, trunkGeo, crownGeo);

  // Shared Materials
  const grassTopMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.85 });
  const grassLushMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.88 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92, flatShading: true });
  const rockDarkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.95, flatShading: true });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.95,
    roughness: 0.15,
    metalness: 0.3,
  });
  const crystalPinkMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 0.8,
    roughness: 0.18,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.84,
    roughness: 0.12,
  });
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.92,
    transparent: true,
    opacity: 0.9,
  });
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.72 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.75 });
  const skyRwyTex = makeSkyRunwayTex();
  const skyRwyMat = new THREE.MeshStandardMaterial({
    map: skyRwyTex,
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  disposables.push(
    grassTopMat, grassLushMat, rockMat, rockDarkMat, crystalMat, crystalPinkMat,
    goldMat, whiteMat, woodMat, waterMat, cloudMat, blossomMat, leafMat, skyRwyTex, skyRwyMat
  );

  // Animated elements
  const waterfalls: THREE.Mesh[] = [];
  const floatingCrystals: THREE.Mesh[] = [];
  const miniIslets: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const balloons: Array<{ group: THREE.Group; cx: number; cz: number; r: number; y: number; speed: number; phase: number }> = [];
  const clouds: Array<{ group: THREE.Group; baseX: number; baseY: number; baseZ: number; speed: number; phase: number }> = [];
  const rotatingProps: THREE.Object3D[] = [];

  // Helper: build one lush floating rock island with tapered cone bottom & crystal core
  const makeIslandBase = (
    x: number,
    topY: number,
    z: number,
    rx: number,
    rz: number,
    depth: number,
    withCrystal = true
  ): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, topY, z);

    // Flat grassy meadow deck (top sits right at local y = 0 -> world y = topY)
    const deck = new THREE.Mesh(cylGeo, grassTopMat);
    deck.scale.set(rx * 2, 3.6, rz * 2);
    deck.position.y = -1.8;
    g.add(deck);

    // Inner lush border rim
    const rim = new THREE.Mesh(cylGeo, grassLushMat);
    rim.scale.set(rx * 1.9, 1.4, rz * 1.9);
    rim.position.y = -3.8;
    g.add(rim);

    // Sculpted inverted rocky underside
    const body = new THREE.Mesh(rockConeGeo, rockMat);
    body.rotation.x = Math.PI;
    body.scale.set(rx * 1.85, depth, rz * 1.85);
    body.position.y = -3.8 - depth * 0.5;
    g.add(body);

    const subRock = new THREE.Mesh(rockConeGeo, rockDarkMat);
    subRock.rotation.x = Math.PI;
    subRock.rotation.y = 0.7;
    subRock.scale.set(rx * 1.15, depth * 0.72, rz * 1.15);
    subRock.position.set(rx * 0.22, -4.0 - depth * 0.36, -rz * 0.14);
    g.add(subRock);

    if (withCrystal) {
      const crys = new THREE.Mesh(octGeo, crystalMat);
      crys.scale.set(rx * 0.22, depth * 0.38, rx * 0.22);
      crys.position.y = -depth - 6;
      g.add(crys);
      floatingCrystals.push(crys);
    }

    root.add(g);
    return g;
  };

  // Helper: add lush blossom or green tree onto an island
  const addSkyTree = (parent: THREE.Group, x: number, z: number, sc = 1.1, pink = false) => {
    const tr = new THREE.Mesh(trunkGeo, woodMat);
    tr.scale.set(sc, 3.4 * sc, sc);
    tr.position.set(x, 1.7 * sc, z);
    parent.add(tr);
    const cr = new THREE.Mesh(crownGeo, pink ? blossomMat : leafMat);
    cr.scale.set(2.3 * sc, 2.2 * sc, 2.3 * sc);
    cr.position.set(x, 4.1 * sc, z);
    parent.add(cr);
  };

  // Helper: add cascading animated waterfall plunging off island edge
  const addWaterfall = (parent: THREE.Group, x: number, z: number, width: number, height: number) => {
    const wf = new THREE.Mesh(boxGeo, waterMat);
    wf.scale.set(width, height, 1.4);
    wf.position.set(x, -height * 0.5, z);
    parent.add(wf);
    waterfalls.push(wf);
    // Mist puff at bottom
    const mist = new THREE.Mesh(sphereGeo, cloudMat);
    mist.scale.set(width * 2.1, 4.2, 6.2);
    mist.position.set(x, -height, z);
    parent.add(mist);
  };

  // Helper: add floating glowing sign
  const addSkySign = (parent: THREE.Group, title: string, sub: string, accent: string, w: number, h: number, x: number, y: number, z: number, rotY = 0) => {
    const tex = makeSkySignTex(title, sub, accent);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    disposables.push(tex, mat);
    const m = new THREE.Mesh(boxGeo, mat);
    m.scale.set(w, h, 0.5);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    parent.add(m);
  };

  // =========================================================================
  // 1. MAIN GRAND SKY ISLAND: "ĐẢO THIÊN ĐƯỜNG NEXUS" (-90, 90, -110)
  // =========================================================================
  const main = makeIslandBase(-90, 90, -110, 46, 34, 42, true);
  // Sky Airport Landing Strip on South side so player can land their jet!
  const skyRunway = new THREE.Mesh(boxGeo, skyRwyMat);
  skyRunway.scale.set(68, 0.35, 13);
  skyRunway.position.set(0, 0.18, 17);
  main.add(skyRunway);
  // Sky Palace / Pavilion
  const palaceBase = new THREE.Mesh(boxGeo, whiteMat);
  palaceBase.scale.set(22, 10, 14);
  palaceBase.position.set(0, 5, -14);
  main.add(palaceBase);
  const palaceRoof = new THREE.Mesh(roofConeGeo, goldMat);
  palaceRoof.scale.set(22, 7.5, 16);
  palaceRoof.rotation.y = Math.PI / 4;
  palaceRoof.position.set(0, 13.7, -14);
  main.add(palaceRoof);
  const palaceSpire = new THREE.Mesh(octGeo, crystalMat);
  palaceSpire.scale.set(3.2, 5.2, 3.2);
  palaceSpire.position.set(0, 20, -14);
  main.add(palaceSpire);
  floatingCrystals.push(palaceSpire);
  // Sparkling meadow pond & twin waterfalls plunging off North/East edge
  const pond = new THREE.Mesh(cylGeo, waterMat);
  pond.scale.set(16, 0.3, 12);
  pond.position.set(-22, 0.15, -4);
  main.add(pond);
  addWaterfall(main, -22, -33, 6.2, 46);
  addWaterfall(main, 39, -12, 4.8, 38);
  // Blossom & emerald groves
  for (const [tx, tz, sc, pk] of [
    [-34, -14, 1.3, true], [-32, -22, 1.15, false], [-22, -24, 1.25, true],
    [22, -16, 1.35, true], [30, -20, 1.2, false], [32, -4, 1.1, true],
    [-36, 4, 1.1, false], [35, 6, 1.2, true], [18, -25, 1.25, false],
  ] as Array<[number, number, number, boolean]>) {
    addSkyTree(main, tx, tz, sc, pk);
  }
  addSkySign(main, 'ĐẢO THIÊN ĐƯỜNG NEXUS', 'THIÊN ĐƯỜNG TRÊN MÂY · CÓ ĐƯỜNG BĂNG', '#38bdf8', 24, 4.6, 0, 12, 2, 0);

  // =========================================================================
  // 2. EAST SKY GARDEN ISLAND: "ĐẢO VƯỜN MÂY" (96, 104, -102)
  // =========================================================================
  const east = makeIslandBase(96, 104, -102, 32, 26, 36, true);
  // Crystal Pagoda
  for (let tier = 0; tier < 3; tier++) {
    const s = 13 - tier * 3.2;
    const base = new THREE.Mesh(boxGeo, whiteMat);
    base.scale.set(s, 4.2, s);
    base.position.set(0, 2.2 + tier * 5.2, -4);
    east.add(base);
    const rf = new THREE.Mesh(roofConeGeo, tier === 2 ? goldMat : crystalPinkMat);
    rf.scale.set(s * 1.25, 3.0, s * 1.25);
    rf.rotation.y = Math.PI / 4;
    rf.position.set(0, 5.4 + tier * 5.2, -4);
    east.add(rf);
  }
  addWaterfall(east, -2, 25, 5.2, 42);
  for (const [tx, tz, pk] of [[-18, -8, true], [18, -8, false], [-14, 12, false], [16, 12, true], [0, -18, true]] as Array<[number, number, boolean]>) {
    addSkyTree(east, tx, tz, 1.2, pk);
  }
  addSkySign(east, 'ĐẢO VƯỜN MÂY', 'CHÙA PHA LÊ TRÊN KHÔNG', '#f472b6', 20, 4.0, 0, 8, 12, 0);

  // =========================================================================
  // 3. SOUTH SKY OBSERVATORY ISLAND: "ĐẢO THIÊN VĂN" (18, 118, 122)
  // =========================================================================
  const south = makeIslandBase(18, 118, 122, 30, 28, 34, true);
  const obsBase = new THREE.Mesh(cylGeo, whiteMat);
  obsBase.scale.set(18, 9, 18);
  obsBase.position.set(0, 4.5, 0);
  south.add(obsBase);
  const obsDome = new THREE.Mesh(sphereGeo, crystalMat);
  obsDome.scale.set(17, 13, 17);
  obsDome.position.set(0, 11, 0);
  south.add(obsDome);
  const obsRing = new THREE.Mesh(cylGeo, goldMat);
  obsRing.scale.set(26, 0.7, 26);
  obsRing.position.set(0, 8.5, 0);
  south.add(obsRing);
  rotatingProps.push(obsRing);
  addWaterfall(south, 0, -27, 4.8, 44);
  for (const [tx, tz] of [[-18, -10], [18, -10], [-16, 14], [16, 14]]) {
    addSkyTree(south, tx, tz, 1.15, false);
  }
  addSkySign(south, 'ĐẢO THIÊN VĂN NEXUS', 'ĐÀI QUAN SÁT BẦU TRỜI', '#fde047', 21, 4.0, 0, 17, -14, Math.PI);

  // =========================================================================
  // 4. WEST SKY VILLAGE: "LÀNG TRÊN MÂY" (-182, 84, 54)
  // =========================================================================
  const west = makeIslandBase(-182, 84, 54, 34, 28, 34, true);
  // Cozy pastel sky cottages
  const cottageColors = [0xfef3c7, 0xfce7f3, 0xe0f2fe, 0xdcfce7];
  [[-15, -8], [-2, -12], [14, -8], [-12, 10]].forEach(([cx, cz], idx) => {
    const cm = new THREE.MeshStandardMaterial({ color: cottageColors[idx % cottageColors.length], roughness: 0.65 });
    disposables.push(cm);
    const body = new THREE.Mesh(boxGeo, cm);
    body.scale.set(6.5, 5.2, 6.2);
    body.position.set(cx, 2.6, cz);
    west.add(body);
    const rf = new THREE.Mesh(roofConeGeo, idx % 2 === 0 ? crystalPinkMat : goldMat);
    rf.scale.set(7.6, 3.2, 7.6);
    rf.rotation.y = Math.PI / 4;
    rf.position.set(cx, 6.8, cz);
    west.add(rf);
  });
  // Rotating Windmill
  const millTower = new THREE.Mesh(cylGeo, whiteMat);
  millTower.scale.set(4.6, 13, 4.6);
  millTower.position.set(16, 6.5, 8);
  west.add(millTower);
  const millBlades = new THREE.Group();
  millBlades.position.set(16, 11.5, 10.6);
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(boxGeo, goldMat);
    blade.scale.set(1.2, 9.5, 0.35);
    blade.rotation.z = (b * Math.PI) / 2;
    millBlades.add(blade);
  }
  west.add(millBlades);
  rotatingProps.push(millBlades);
  addWaterfall(west, -32, 2, 4.6, 38);
  for (const [tx, tz, pk] of [[-24, 0, true], [24, -14, false], [4, 18, true]] as Array<[number, number, boolean]>) {
    addSkyTree(west, tx, tz, 1.2, pk);
  }
  addSkySign(west, 'LÀNG TRÊN MÂY', 'CỐI XAY GIÓ & NHÀ MÂY', '#38bdf8', 19, 3.8, 0, 10, 18, 0);

  // =========================================================================
  // 5. AIRPORT SKY ISLAND: "ĐẢO KHÔNG CẢNG" (258, 98, -14)
  // =========================================================================
  const airIsl = makeIslandBase(258, 98, -14, 32, 24, 30, true);
  const airDeck = new THREE.Mesh(boxGeo, skyRwyMat);
  airDeck.scale.set(46, 0.35, 12);
  airDeck.position.set(0, 0.18, 2);
  airIsl.add(airDeck);
  addWaterfall(airIsl, 0, 23, 5.0, 44);
  addSkySign(airIsl, 'ĐẢO KHÔNG CẢNG', 'TRẠM DỪNG BAY TRÊN KHÔNG', '#00f5ff', 20, 3.8, 0, 7, -12, 0);

  // =========================================================================
  // 6. DECORATIVE FLOATING MINI-ISLETS, GOLDEN SKY BRIDGE, CLOUDS & BALLOONS
  // =========================================================================
  const miniCoords: Array<[number, number, number, number]> = [
    [-25, 96, -110, 9], [10, 98, -108, 8], [45, 101, -105, 8], // stepping stones connecting Main <-> East
    [-145, 88, -32, 10], [-162, 86, 8, 8], // Main <-> West
    [-40, 106, 20, 11], [58, 108, 35, 9],
    [168, 98, -56, 10], [186, 102, 72, 12],
    [-242, 92, -135, 11], [295, 110, -140, 10],
    [-110, 112, 178, 12],
  ];
  miniCoords.forEach(([mx, my, mz, r], idx) => {
    const mg = makeIslandBase(mx, my, mz, r, r * 0.85, r * 1.45, idx % 2 === 0);
    addSkyTree(mg, 0, 0, 0.9 + (idx % 3) * 0.15, idx % 2 === 0);
    miniIslets.push({ group: mg, baseY: my, phase: idx * 0.9 });
  });

  // Soft puffy cloud rings drifting underneath & around the islands
  for (let i = 0; i < 34; i++) {
    const angle = (i / 34) * Math.PI * 2;
    const rad = 60 + (i % 5) * 65;
    const cx = Math.cos(angle) * rad;
    const cz = Math.sin(angle) * rad;
    const cy = 58 + (i % 4) * 16;
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(sphereGeo, cloudMat);
      const sx = 12 + ((i + p) % 4) * 4;
      const sy = 4.5 + (p % 2) * 2;
      puff.scale.set(sx, sy, sx * 0.72);
      puff.position.set((p - 1.2) * 7, (p % 2) * 1.4, (p % 3 - 1) * 3.5);
      cg.add(puff);
    }
    root.add(cg);
    clouds.push({ group: cg, baseX: cx, baseY: cy, baseZ: cz, speed: 0.16 + (i % 4) * 0.05, phase: i * 1.3 });
  }

  // 4 Colorful Hot-Air Balloons circling above the city & sky islands
  const balloonPalette = [0xf43f5e, 0xfacc15, 0x38bdf8, 0xa855f7];
  balloonPalette.forEach((col, i) => {
    const bg = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 });
    disposables.push(mat);
    const env = new THREE.Mesh(sphereGeo, mat);
    env.scale.set(8.2, 9.8, 8.2);
    env.position.y = 6.2;
    bg.add(env);
    const basket = new THREE.Mesh(boxGeo, woodMat);
    basket.scale.set(2.4, 2.0, 2.4);
    basket.position.y = 0;
    bg.add(basket);
    root.add(bg);
    balloons.push({
      group: bg,
      cx: i % 2 === 0 ? -40 : 120,
      cz: i < 2 ? -50 : 60,
      r: 72 + i * 26,
      y: 112 + i * 9,
      speed: 0.14 + i * 0.025,
      phase: i * Math.PI * 0.5,
    });
  });

  function update(_dt: number, wallElapsedSec: number) {
    // Gentle floating bob on mini-islets
    for (let i = 0; i < miniIslets.length; i++) {
      const m = miniIslets[i];
      m.group.position.y = m.baseY + Math.sin(wallElapsedSec * 0.8 + m.phase) * 1.6;
    }

    // Pulsing & spinning levitation crystals
    for (let i = 0; i < floatingCrystals.length; i++) {
      floatingCrystals[i].rotation.y = wallElapsedSec * 1.1 + i;
    }

    // Shimmering waterfall surge
    for (let i = 0; i < waterfalls.length; i++) {
      waterfalls[i].scale.x = (i % 2 === 0 ? 5.6 : 4.6) + Math.sin(wallElapsedSec * 4.5 + i) * 0.4;
    }

    // Rotate observatory ring & sky village windmill
    for (let i = 0; i < rotatingProps.length; i++) {
      if (i === 0) rotatingProps[i].rotation.y = wallElapsedSec * 0.4;
      else rotatingProps[i].rotation.z = wallElapsedSec * 1.4;
    }

    // Gentle cloud drift
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.group.position.x = c.baseX + Math.sin(wallElapsedSec * c.speed + c.phase) * 16;
      c.group.position.y = c.baseY + Math.sin(wallElapsedSec * 0.35 + c.phase) * 1.5;
    }

    // Orbiting hot-air balloons
    for (let i = 0; i < balloons.length; i++) {
      const b = balloons[i];
      const ang = wallElapsedSec * b.speed + b.phase;
      b.group.position.set(
        b.cx + Math.cos(ang) * b.r,
        b.y + Math.sin(wallElapsedSec * 0.9 + b.phase) * 2.5,
        b.cz + Math.sin(ang) * b.r
      );
      b.group.rotation.y = -ang;
    }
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

  return { root, surfaces: SKY_ISLAND_SURFACES, update, dispose };
}
