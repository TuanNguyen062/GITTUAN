import * as THREE from 'three';

export interface MetropolisController {
  root: THREE.Group;
  update: (dt: number, wallElapsedSec: number) => void;
  dispose: () => void;
}

interface TrainCarRig {
  group: THREE.Group;
  angleOffset: number;
  speed: number;
  direction: 1 | -1;
}

interface OuterVehicleRig {
  group: THREE.Group;
  speed: number;
  phase: number;
  radius: number;
  direction: 1 | -1;
}

function createSignTexture(
  title: string,
  subtitle: string,
  bgA: string,
  bgB: string,
  fg: string,
  accent: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 160);
  grad.addColorStop(0, bgA);
  grad.addColorStop(1, bgB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = 'bold 54px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 256, 66);

  ctx.fillStyle = accent;
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 256, 118);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildMegaMetropolis(
  scene: THREE.Scene,
  facadeTex: THREE.CanvasTexture,
  _isSoftwareGl: boolean
): MetropolisController {
  const root = new THREE.Group();
  scene.add(root);

  const disposables: Array<{ dispose: () => void }> = [];

  // Shared Architectural Materials
  const glassBlueMat = new THREE.MeshStandardMaterial({
    color: 0x164e7a,
    roughness: 0.16,
    metalness: 0.78,
    transparent: true,
    opacity: 0.84,
  });
  const whiteConcreteMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2f8,
    roughness: 0.45,
    metalness: 0.12,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.72,
  });
  const warmBrickMat = new THREE.MeshStandardMaterial({
    color: 0xc26d4a,
    roughness: 0.78,
    metalness: 0.04,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00e5ff,
    emissiveIntensity: 1.3,
  });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.0,
  });
  const pinkGlowMat = new THREE.MeshStandardMaterial({
    color: 0xff5db1,
    emissive: 0xec4899,
    emissiveIntensity: 1.15,
  });
  const redCrossMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.1,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.88,
  });
  const towerWindowMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.32,
    metalness: 0.65,
  });

  disposables.push(
    glassBlueMat,
    whiteConcreteMat,
    darkSteelMat,
    warmBrickMat,
    cyanGlowMat,
    goldGlowMat,
    pinkGlowMat,
    redCrossMat,
    grassMat,
    towerWindowMat
  );

  // =========================================================================
  // 1. ELEVATED SKY-METRO MONORAIL LOOP (R = 64, y = 7.2) + 2 GLASS STATIONS + 2 TRAINS
  // =========================================================================
  const railRadius = 64;
  const railY = 7.4;

  const railDeck = new THREE.Mesh(
    new THREE.TorusGeometry(railRadius, 0.72, 8, 96),
    darkSteelMat
  );
  railDeck.rotation.x = Math.PI / 2;
  railDeck.scale.set(1, 1, 0.55);
  railDeck.position.y = railY;
  root.add(railDeck);

  const innerRailGlow = new THREE.Mesh(
    new THREE.TorusGeometry(railRadius - 0.82, 0.11, 6, 96),
    cyanGlowMat
  );
  innerRailGlow.rotation.x = Math.PI / 2;
  innerRailGlow.position.y = railY + 0.12;
  root.add(innerRailGlow);

  const outerRailGlow = new THREE.Mesh(
    new THREE.TorusGeometry(railRadius + 0.82, 0.11, 6, 96),
    goldGlowMat
  );
  outerRailGlow.rotation.x = Math.PI / 2;
  outerRailGlow.position.y = railY + 0.12;
  root.add(outerRailGlow);

  const pillarGeo = new THREE.CylinderGeometry(0.55, 0.78, railY, 8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const p = new THREE.Mesh(pillarGeo, whiteConcreteMat);
    p.position.set(Math.cos(a) * railRadius, railY / 2, Math.sin(a) * railRadius);
    root.add(p);
  }
  disposables.push(pillarGeo);

  // 2 Elevated Metro Glass Stations (North & South)
  const metroSignTex = createSignTexture(
    'GA METRO',
    'TUYẾN TỐC HÀNH NEXUS LINE 1',
    '#0f172a',
    '#1e3a5f',
    '#ffffff',
    '#00f5ff'
  );
  const metroSignMat = new THREE.MeshBasicMaterial({ map: metroSignTex });
  disposables.push(metroSignTex, metroSignMat);

  [
    { x: 0, z: -railRadius, rot: 0 },
    { x: 0, z: railRadius, rot: Math.PI },
  ].forEach(({ x, z, rot }) => {
    const st = new THREE.Group();
    st.position.set(x, 0, z);
    st.rotation.y = rot;
    const plat = new THREE.Mesh(new THREE.BoxGeometry(16, 0.75, 6.2), whiteConcreteMat);
    plat.position.y = railY + 0.1;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.45, 7.2), glassBlueMat);
    canopy.position.y = railY + 4.3;
    const supportL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.2, 0.6), darkSteelMat);
    supportL.position.set(-7.2, railY + 2.2, 0);
    const supportR = supportL.clone();
    supportR.position.x = 7.2;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.8, 0.25), metroSignMat);
    sign.position.set(0, railY + 5.2, 3.3);
    const stairTower = new THREE.Mesh(new THREE.BoxGeometry(3.4, railY, 3.4), glassBlueMat);
    stairTower.position.set(0, railY / 2, 3.6);
    st.add(plat, canopy, supportL, supportR, sign, stairTower);
    root.add(st);
  });

  // 2 Animated Multi-Car Express Metro Trains
  const trainRigs: TrainCarRig[] = [];
  const trainConfigs: Array<{ color: number; accent: THREE.Material; speed: number; dir: 1 | -1; baseAngle: number }> = [
    { color: 0xf8fafc, accent: cyanGlowMat, speed: 0.18, dir: 1, baseAngle: 0 },
    { color: 0xfde047, accent: pinkGlowMat, speed: 0.16, dir: -1, baseAngle: Math.PI },
  ];
  trainConfigs.forEach((cfg) => {
    const tMat = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.24, metalness: 0.35 });
    disposables.push(tMat);
    for (let c = 0; c < 4; c++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.75, 4.8), tMat);
      body.position.y = 1.15;
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.68, 3.9), glassBlueMat);
      win.position.y = 1.32;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.2, 4.6), cfg.accent);
      stripe.position.y = 0.72;
      car.add(body, win, stripe);
      if (c === 0) {
        car.userData.nexusVehicle = 'bus';
        car.userData.nexusCategory = 'train';
        car.userData.nexusLabel = cfg.dir === 1 ? 'Tàu điện trên cao #1' : 'Tàu điện trên cao #2';
        car.userData.nexusColor = cfg.color;
        car.userData.nexusMoving = true;
      }
      root.add(car);
      trainRigs.push({
        group: car,
        angleOffset: cfg.baseAngle - cfg.dir * c * 0.088,
        speed: cfg.speed,
        direction: cfg.dir,
      });
    }
  });

  // Ground-level Mall, Hospital, University, Stadium, Ferris Wheel Park, Cafés & Skyline
  // now live cleanly zoned outside the ±86 Ring Boulevard in nexus3dMetropolisDistricts.ts
  // and nexus3dGreaterMetropolis.ts so NO building ever encroaches on any roadway!
  // We preserve the elevated Sky-Metro Monorail (R=64, y=7.4), its 2 stations, 2 trains,
  // and the NEXUS 2050 airship blimp soaring overhead.
  const ferrisWheelPivot = new THREE.Group();
  const gondolaPivots: THREE.Group[] = [];
  const carousel = new THREE.Group();
  const boats: Array<{ group: THREE.Group; phase: number; speed: number }> = [];
  const outerVehicles: OuterVehicleRig[] = [];

  // Traffic now drives strictly on the straight Ring Boulevard (±86) and Arterial Highway Grid!

  // Giant Glowing Zeppelin Airship floating above the metropolis!
  const blimp = new THREE.Group();
  const blimpHull = new THREE.Mesh(new THREE.CapsuleGeometry(3.8, 12.5, 10, 20), whiteConcreteMat);
  blimpHull.rotation.z = Math.PI / 2;
  const blimpStripe = new THREE.Mesh(new THREE.TorusGeometry(3.86, 0.32, 8, 28), pinkGlowMat);
  blimpStripe.rotation.y = Math.PI / 2;
  const blimpGondola = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 1.8), darkSteelMat);
  blimpGondola.position.y = -4.3;
  blimp.userData.nexusVehicle = 'plane';
  blimp.userData.nexusCategory = 'blimp';
  blimp.userData.nexusLabel = 'Khinh khí cầu NEXUS';
  blimp.userData.nexusColor = 0xf8fafc;
  blimp.userData.nexusTailColor = 0xec4899;
  blimp.userData.nexusMoving = true;
  const blimpSignTex = createSignTexture(
    'NEXUS 2050',
    'ĐẠI ĐÔ THỊ TƯƠNG LAI',
    '#0f172a',
    '#1e3a8a',
    '#ffffff',
    '#facc15'
  );
  const blimpSignMat = new THREE.MeshBasicMaterial({ map: blimpSignTex });
  disposables.push(blimpSignTex, blimpSignMat);
  const blimpScreen = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 2.5), blimpSignMat);
  blimpScreen.position.set(0, 0, 3.9);
  const blimpScreenBack = blimpScreen.clone();
  blimpScreenBack.position.z = -3.9;
  blimpScreenBack.rotation.y = Math.PI;
  blimp.add(blimpHull, blimpStripe, blimpGondola, blimpScreen, blimpScreenBack);
  root.add(blimp);

  function update(dt: number, wallElapsedSec: number) {
    // 1. Glide elevated Sky-Metro express trains
    for (let i = 0; i < trainRigs.length; i++) {
      const tr = trainRigs[i];
      const ang = tr.angleOffset + wallElapsedSec * tr.speed * tr.direction;
      tr.group.position.set(
        Math.cos(ang) * railRadius,
        railY + 0.16,
        Math.sin(ang) * railRadius
      );
      tr.group.rotation.y = -ang + (tr.direction === 1 ? 0 : Math.PI);
    }

    // 2. Spin Giant Ferris Wheel & keep passenger gondolas level upright!
    ferrisWheelPivot.rotation.z += dt * 0.22;
    for (let i = 0; i < gondolaPivots.length; i++) {
      gondolaPivots[i].rotation.z = -ferrisWheelPivot.rotation.z;
    }

    // 3. Spin Carnival Carousel
    carousel.rotation.y += dt * 0.55;

    // 4. Cruise pastel lake boats
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      const a = b.phase + wallElapsedSec * b.speed;
      const bx = Math.cos(a) * 14.5;
      const bz = Math.sin(a) * 7.8;
      b.group.position.set(bx, 0.02 + Math.sin(wallElapsedSec * 2 + i) * 0.04, bz);
      const dx = -Math.sin(a) * 14.5;
      const dz = Math.cos(a) * 7.8;
      b.group.rotation.y = Math.atan2(dx, dz);
    }

    // 5. Cruise outer buses & taxis on boulevard rings
    for (let i = 0; i < outerVehicles.length; i++) {
      const v = outerVehicles[i];
      const a = v.phase + wallElapsedSec * v.speed * v.direction;
      v.group.position.set(Math.cos(a) * v.radius, 0.02, Math.sin(a) * v.radius);
      v.group.rotation.y = -a + (v.direction === 1 ? 0 : Math.PI);
    }

    // 6. Slowly orbit glowing Zeppelin airship overhead
    const ba = wallElapsedSec * 0.075;
    blimp.position.set(
      Math.cos(ba) * 58,
      44 + Math.sin(wallElapsedSec * 0.8) * 1.4,
      Math.sin(ba) * 58
    );
    blimp.rotation.y = -ba + Math.PI / 2;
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
