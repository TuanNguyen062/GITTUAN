import * as THREE from 'three';

export interface TetFestiveController {
  root: THREE.Group;
  update: (weight: number, dt: number, wallElapsedSec: number) => void;
  dispose: () => void;
}

interface FireworkShell {
  points: THREE.Points;
  mat: THREE.PointsMaterial;
  positions: Float32Array;
  velocities: Float32Array;
  center: THREE.Vector3;
  age: number;
  duration: number;
  cooldown: number;
  palette: number[];
}

function createTetBannerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Rich crimson silk banner gradient
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#88131a');
  grad.addColorStop(0.5, '#c81e24');
  grad.addColorStop(1, '#88131a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Double gold border frame
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, 964, 196);

  // Gold corner flower ornaments
  const corners = [
    [62, 62],
    [962, 62],
    [62, 194],
    [962, 194],
  ];
  corners.forEach(([cx, cy]) => {
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Main Festive Greeting
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 62px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 10;
  ctx.fillText('CHÚC MỪNG NĂM MỚI', 512, 106);

  ctx.fillStyle = '#fde047';
  ctx.font = '600 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('XUÂN AN KHANG · NEXUS 2050', 512, 176);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

export function createTetDecorations(
  scene: THREE.Scene,
  maxAniso: number,
  isSoftwareGl: boolean
): TetFestiveController {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const disposables: Array<{ dispose: () => void }> = [];
  const lanterns: THREE.Group[] = [];

  // Shared Tết Materials
  const redSilkMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.95,
    roughness: 0.35,
    metalness: 0.12,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.24,
    metalness: 0.85,
  });
  const darkRedWoodMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.52,
    metalness: 0.18,
  });
  const potMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.55,
    metalness: 0.18,
  });
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x452b1f,
    roughness: 0.88,
  });
  const maiGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.5,
  });
  const daoPinkMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xe11d48,
    emissiveIntensity: 0.42,
    roughness: 0.52,
  });
  const cordMat = new THREE.MeshStandardMaterial({
    color: 0x2a1414,
    roughness: 0.8,
  });
  const bannerTex = createTetBannerTexture(maxAniso);
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    emissive: 0x991b1b,
    emissiveMap: bannerTex,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    side: THREE.DoubleSide,
  });
  disposables.push(
    redSilkMat,
    goldMat,
    darkRedWoodMat,
    potMat,
    trunkMat,
    maiGoldMat,
    daoPinkMat,
    cordMat,
    bannerTex,
    bannerMat
  );

  // Shared Geometries
  const lanternBodyGeo = new THREE.SphereGeometry(0.42, 12, 10);
  const lanternCapGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.08, 10);
  const tasselGeo = new THREE.CylinderGeometry(0.03, 0.06, 0.34, 6);
  const potGeo = new THREE.CylinderGeometry(0.55, 0.4, 0.65, 10);
  const potRimGeo = new THREE.TorusGeometry(0.55, 0.06, 6, 16);
  const blossomClusterGeo = new THREE.IcosahedronGeometry(0.32, 0);
  const branchGeo = new THREE.CylinderGeometry(0.045, 0.09, 1.5, 6);
  disposables.push(
    lanternBodyGeo,
    lanternCapGeo,
    tasselGeo,
    potGeo,
    potRimGeo,
    blossomClusterGeo,
    branchGeo
  );

  function addLantern(x: number, y: number, z: number, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const body = new THREE.Mesh(lanternBodyGeo, redSilkMat);
    body.scale.set(1.0, 1.24, 1.0);
    g.add(body);

    const topCap = new THREE.Mesh(lanternCapGeo, goldMat);
    topCap.position.y = 0.5;
    g.add(topCap);

    const botCap = new THREE.Mesh(lanternCapGeo, goldMat);
    botCap.position.y = -0.5;
    g.add(botCap);

    const tassel = new THREE.Mesh(tasselGeo, goldMat);
    tassel.position.y = -0.72;
    g.add(tassel);

    root.add(g);
    lanterns.push(g);
  }

  // 1. Iconic Festive Tết Archway Greeting Gate facing Nexus HQ entrance
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, 18.5);
  const pillarGeo = new THREE.CylinderGeometry(0.32, 0.38, 7.2, 10);
  const pillarBaseGeo = new THREE.BoxGeometry(1.15, 0.55, 1.15);
  const roofBeamGeo = new THREE.BoxGeometry(11.4, 0.48, 0.9);
  const bannerPlaneGeo = new THREE.PlaneGeometry(8.8, 2.2);
  disposables.push(pillarGeo, pillarBaseGeo, roofBeamGeo, bannerPlaneGeo);

  ([-4.8, 4.8] as const).forEach((px) => {
    const base = new THREE.Mesh(pillarBaseGeo, goldMat);
    base.position.set(px, 0.275, 0);
    archGroup.add(base);

    const pillar = new THREE.Mesh(pillarGeo, darkRedWoodMat);
    pillar.position.set(px, 3.6, 0);
    pillar.castShadow = !isSoftwareGl;
    archGroup.add(pillar);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 6, 14), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(px, 5.2, 0);
    archGroup.add(ring);
    disposables.push(ring.geometry);
  });

  const topBeam = new THREE.Mesh(roofBeamGeo, darkRedWoodMat);
  topBeam.position.set(0, 7.3, 0);
  archGroup.add(topBeam);

  const goldCapBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.22, 1.2), goldMat);
  goldCapBeam.position.set(0, 7.65, 0);
  archGroup.add(goldCapBeam);
  disposables.push(goldCapBeam.geometry);

  const bannerMesh = new THREE.Mesh(bannerPlaneGeo, bannerMat);
  bannerMesh.position.set(0, 6.05, 0.05);
  archGroup.add(bannerMesh);

  root.add(archGroup);
  addLantern(-3.6, 4.5, 18.5, 1.15);
  addLantern(3.6, 4.5, 18.5, 1.15);
  addLantern(-5.5, 6.7, 18.5, 0.95);
  addLantern(5.5, 6.7, 18.5, 0.95);

  // 2. Hanging Red Lantern Strings around Nexus Plaza & Dance Stage
  const plazaLanternCoords: Array<[number, number, number]> = [
    [-9.5, 5.2, 12],
    [-6.5, 5.0, 14.5],
    [6.5, 5.0, 14.5],
    [9.5, 5.2, 12],
    [-12.5, 4.8, 3],
    [-12.5, 4.8, -5],
    [12.5, 4.8, -5],
    [11, 4.8, -11],
    [-10, 4.8, -11],
    [0, 5.4, -12.5],
    // Around West Fountain Park
    [-21, 4.4, -6],
    [-27, 4.4, -6],
    [-21, 4.4, 2],
    [-27, 4.4, 2],
    // Framing Eastern Dance Stage
    [17, 5.2, 18],
    [31, 5.2, 18],
    [17, 5.5, 6],
    [31, 5.5, 6],
  ];
  plazaLanternCoords.forEach(([lx, ly, lz], i) => {
    addLantern(lx, ly, lz, i % 2 === 0 ? 1.0 : 0.85);
  });

  // 3. Potted Hoa Mai Vàng & Hoa Đào Hồng lining entrances & homes
  function addBlossomPot(x: number, z: number, isMai: boolean, scale = 1) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.scale.setScalar(scale);

    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.y = 0.325;
    pg.add(pot);

    const rim = new THREE.Mesh(potRimGeo, goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.65;
    pg.add(rim);

    const mainTrunk = new THREE.Mesh(branchGeo, trunkMat);
    mainTrunk.position.y = 1.25;
    pg.add(mainTrunk);

    const petalMat = isMai ? maiGoldMat : daoPinkMat;
    const clusters: Array<[number, number, number, number]> = [
      [0, 2.05, 0, 1.35],
      [0.42, 1.78, 0.25, 1.0],
      [-0.45, 1.65, -0.2, 1.08],
      [0.2, 1.48, -0.4, 0.88],
      [-0.28, 2.25, 0.22, 0.92],
      [0.35, 2.32, -0.18, 0.85],
    ];
    clusters.forEach(([bx, by, bz, bs]) => {
      const fl = new THREE.Mesh(blossomClusterGeo, petalMat);
      fl.position.set(bx, by, bz);
      fl.scale.setScalar(bs);
      pg.add(fl);
    });

    // Tiny lucky red envelopes hanging on the festive branch
    const liXiGeo = new THREE.BoxGeometry(0.08, 0.14, 0.02);
    const lx1 = new THREE.Mesh(liXiGeo, redSilkMat);
    lx1.position.set(0.32, 1.42, 0.34);
    const lx2 = new THREE.Mesh(liXiGeo, redSilkMat);
    lx2.position.set(-0.34, 1.38, 0.28);
    pg.add(lx1, lx2);
    disposables.push(liXiGeo);

    root.add(pg);
  }

  const potSpecs: Array<[number, number, boolean, number]> = [
    [-3.2, 12.2, true, 1.25],
    [3.2, 12.2, false, 1.25],
    [-6.6, 17.8, false, 1.3],
    [6.6, 17.8, true, 1.3],
    [-11.5, 10, true, 1.15],
    [11.5, 10, false, 1.15],
    [-20.5, 2.5, true, 1.2],
    [-27.5, 2.5, false, 1.2],
    [17.5, 19.8, true, 1.1],
    [30.5, 19.8, false, 1.1],
    [-10, 35, true, 1.05],
    [10, 35, false, 1.05],
  ];
  potSpecs.forEach(([px, pz, isMai, sc]) => addBlossomPot(px, pz, isMai, sc));

  // 4. Real-Time 3D Skyline Fireworks (Giao thừa bursts!)
  const fireworkShells: FireworkShell[] = [];
  const fwCoords: Array<{ x: number; y: number; z: number; pal: number[]; delay: number }> = [
    { x: -24, y: 28, z: -28, pal: [0xfacc15, 0xff4d4f, 0xff9ecf], delay: 0 },
    { x: 22, y: 31, z: -24, pal: [0xff4d4f, 0xfde047, 0x38bdf8], delay: 1.4 },
    { x: 0, y: 35, z: -36, pal: [0xfde047, 0xfb7185, 0xffffff], delay: 2.7 },
    { x: 34, y: 26, z: 6, pal: [0xff9ecf, 0xfacc15, 0xa855f7], delay: 0.8 },
    { x: -34, y: 29, z: 4, pal: [0x38bdf8, 0xfde047, 0xff4d4f], delay: 2.1 },
  ];

  const SPARKS_PER_SHELL = 72;
  const cScratch = new THREE.Color();

  fwCoords.forEach((cfg) => {
    const positions = new Float32Array(SPARKS_PER_SHELL * 3);
    const velocities = new Float32Array(SPARKS_PER_SHELL * 3);
    const colors = new Float32Array(SPARKS_PER_SHELL * 3);

    for (let i = 0; i < SPARKS_PER_SHELL; i++) {
      // Uniform sphere burst direction
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const spd = 4.5 + Math.random() * 5.8;

      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      velocities[i * 3 + 1] = Math.cos(phi) * spd;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;

      positions[i * 3] = cfg.x;
      positions[i * 3 + 1] = cfg.y;
      positions[i * 3 + 2] = cfg.z;

      cScratch.setHex(cfg.pal[i % cfg.pal.length]);
      colors[i * 3] = cScratch.r;
      colors[i * 3 + 1] = cScratch.g;
      colors[i * 3 + 2] = cScratch.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.78,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    root.add(points);
    disposables.push(geo, mat);

    fireworkShells.push({
      points,
      mat,
      positions,
      velocities,
      center: new THREE.Vector3(cfg.x, cfg.y, cfg.z),
      age: -cfg.delay,
      duration: 2.35,
      cooldown: 1.1,
      palette: cfg.pal,
    });
  });

  function update(weight: number, dt: number, wallElapsedSec: number) {
    root.visible = weight > 0.04;
    if (!root.visible) return;

    // Gentle festive lantern sway
    const popScale = Math.min(1, weight * 1.15);
    for (let i = 0; i < lanterns.length; i++) {
      const l = lanterns[i];
      l.rotation.z = Math.sin(wallElapsedSec * 1.9 + i * 0.7) * 0.09;
      l.scale.setScalar((i % 2 === 0 ? 1.0 : 0.85) * popScale);
    }

    // Gentle golden glow pulse on silk lanterns
    redSilkMat.emissiveIntensity = 0.85 + Math.sin(wallElapsedSec * 2.4) * 0.16;

    // Animate 3D Skyline Fireworks
    for (let s = 0; s < fireworkShells.length; s++) {
      const fw = fireworkShells[s];
      fw.age += dt;
      if (fw.age > fw.duration + fw.cooldown) {
        fw.age = 0;
      }
      if (fw.age < 0 || fw.age > fw.duration) {
        fw.mat.opacity = 0;
        continue;
      }

      const k = fw.age / fw.duration;
      const drag = 1 - k * 0.35;
      const gravity = 2.9 * fw.age * fw.age;
      const arr = fw.positions;
      const vel = fw.velocities;
      for (let i = 0; i < SPARKS_PER_SHELL; i++) {
        const i3 = i * 3;
        arr[i3] = fw.center.x + vel[i3] * fw.age * drag;
        arr[i3 + 1] = fw.center.y + vel[i3 + 1] * fw.age * drag - gravity;
        arr[i3 + 2] = fw.center.z + vel[i3 + 2] * fw.age * drag;
      }
      (fw.points.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      fw.mat.opacity = weight * Math.pow(1 - k, 1.35) * 0.95;
    }
  }

  function dispose() {
    disposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Already disposed
      }
    });
  }

  return { root, update, dispose };
}
