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

function createPitchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#16a34a' : '#15803d';
    ctx.fillRect(i * 64, 0, 64, 256);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, 476, 220);
  ctx.beginPath();
  ctx.moveTo(256, 18);
  ctx.lineTo(256, 238);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 128, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(18, 72, 64, 112);
  ctx.strokeRect(430, 72, 64, 112);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildMegaMetropolis(
  scene: THREE.Scene,
  facadeTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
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
      root.add(car);
      trainRigs.push({
        group: car,
        angleOffset: cfg.baseAngle - cfg.dir * c * 0.088,
        speed: cfg.speed,
        direction: cfg.dir,
      });
    }
  });

  // =========================================================================
  // 2. MEGA SHOPPING MALL & COMMERCIAL PLAZA (x = 80, z = 14)
  // =========================================================================
  const mallGroup = new THREE.Group();
  mallGroup.position.set(80, 0, 14);
  root.add(mallGroup);

  const mallBase = new THREE.Mesh(new THREE.BoxGeometry(20, 11, 24), whiteConcreteMat);
  mallBase.position.y = 5.5;
  mallBase.receiveShadow = !isSoftwareGl;
  mallBase.castShadow = !isSoftwareGl;
  mallGroup.add(mallBase);

  const mallAtrium = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 13.5, 16), glassBlueMat);
  mallAtrium.position.set(-2.5, 6.75, 0);
  mallGroup.add(mallAtrium);

  const mallDome = new THREE.Mesh(
    new THREE.SphereGeometry(8.6, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    glassBlueMat
  );
  mallDome.position.set(-2.5, 13.5, 0);
  mallGroup.add(mallDome);

  const mallRing = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.28, 8, 32), pinkGlowMat);
  mallRing.rotation.x = Math.PI / 2;
  mallRing.position.set(-2.5, 13.5, 0);
  mallGroup.add(mallRing);

  const mallSignTex = createSignTexture(
    'NEXUS MALL',
    'SHOPPING · CINEMA · ẨM THỰC 24/7',
    '#3b0764',
    '#1e1b4b',
    '#ffffff',
    '#f472b6'
  );
  const mallSignMat = new THREE.MeshBasicMaterial({ map: mallSignTex });
  disposables.push(mallSignTex, mallSignMat);
  const mallBillboard = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, 13.5), mallSignMat);
  mallBillboard.position.set(-10.3, 12.2, 0);
  mallGroup.add(mallBillboard);

  // Outdoor café patio umbrellas in front of mall
  const umbrellaColors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0xa855f7];
  [-7, -2.5, 2, 6.5].forEach((uz, i) => {
    const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), darkSteelMat);
    uPole.position.set(-13, 1.1, uz);
    const uTop = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 0.75, 8),
      new THREE.MeshStandardMaterial({ color: umbrellaColors[i % umbrellaColors.length], roughness: 0.45 })
    );
    uTop.position.set(-13, 2.45, uz);
    mallGroup.add(uPole, uTop);
  });

  // =========================================================================
  // 3. INTERNATIONAL HOSPITAL & HELIPAD (x = -82, z = -12)
  // =========================================================================
  const hospGroup = new THREE.Group();
  hospGroup.position.set(-82, 0, -12);
  root.add(hospGroup);

  const hospTower = new THREE.Mesh(new THREE.BoxGeometry(16, 22, 14), whiteConcreteMat);
  hospTower.position.y = 11;
  hospTower.castShadow = !isSoftwareGl;
  hospGroup.add(hospTower);

  const hospWing = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 18), whiteConcreteMat);
  hospWing.position.set(2, 4, 2);
  hospGroup.add(hospWing);

  const hospGlassBand = new THREE.Mesh(new THREE.BoxGeometry(16.2, 14, 10.5), glassBlueMat);
  hospGlassBand.position.set(0, 12.5, 0);
  hospGroup.add(hospGlassBand);

  // Glowing Red Medical Cross on Roof & Front Facade
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.4, 0.45), redCrossMat);
  crossV.position.set(8.2, 18, 0);
  crossV.rotation.y = Math.PI / 2;
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.3, 0.45), redCrossMat);
  crossH.position.set(8.2, 18, 0);
  crossH.rotation.y = Math.PI / 2;
  hospGroup.add(crossV, crossH);

  // Helipad Ring
  const heliRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.25, 6, 24), cyanGlowMat);
  heliRing.rotation.x = Math.PI / 2;
  heliRing.position.set(0, 22.15, 0);
  hospGroup.add(heliRing);

  const hospSignTex = createSignTexture(
    'BỆNH VIỆN',
    'QUỐC TẾ NEXUS · CẤP CỨU 24H',
    '#ffffff',
    '#e0f2fe',
    '#dc2626',
    '#0284c7'
  );
  const hospSignMat = new THREE.MeshBasicMaterial({ map: hospSignTex });
  disposables.push(hospSignTex, hospSignMat);
  const hospSign = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.0, 11.5), hospSignMat);
  hospSign.position.set(11.1, 8.8, 2);
  hospGroup.add(hospSign);

  // =========================================================================
  // 4. UNIVERSITY & SCHOOL CAMPUS (x = -80, z = 36)
  // =========================================================================
  const uniGroup = new THREE.Group();
  uniGroup.position.set(-80, 0, 36);
  root.add(uniGroup);

  const uniMain = new THREE.Mesh(new THREE.BoxGeometry(20, 9.5, 13), warmBrickMat);
  uniMain.position.y = 4.75;
  uniGroup.add(uniMain);

  const uniRoof = new THREE.Mesh(new THREE.ConeGeometry(13.5, 4.2, 4), darkSteelMat);
  uniRoof.rotation.y = Math.PI / 4;
  uniRoof.position.y = 11.6;
  uniGroup.add(uniRoof);

  // Clock Tower
  const clockTower = new THREE.Mesh(new THREE.BoxGeometry(4.6, 19, 4.6), warmBrickMat);
  clockTower.position.set(0, 9.5, -5.5);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(1.5, 18), goldGlowMat);
  clockFace.position.set(2.36, 16.5, -5.5);
  clockFace.rotation.y = Math.PI / 2;
  const clockSpire = new THREE.Mesh(new THREE.ConeGeometry(3.3, 4.5, 4), darkSteelMat);
  clockSpire.rotation.y = Math.PI / 4;
  clockSpire.position.set(0, 21.2, -5.5);
  uniGroup.add(clockTower, clockFace, clockSpire);

  // Courtyard Green Lawn + Mini Basketball Court
  const uniYard = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 10), grassMat);
  uniYard.position.set(14, 0.07, 0);
  const bCourt = new THREE.Mesh(
    new THREE.BoxGeometry(9, 0.18, 6.2),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7 })
  );
  bCourt.position.set(14, 0.11, 0);
  uniGroup.add(uniYard, bCourt);

  // =========================================================================
  // 5. ILLUMINATED SPORTS STADIUM (x = 48, z = -82)
  // =========================================================================
  const stadGroup = new THREE.Group();
  stadGroup.position.set(48, 0, -82);
  root.add(stadGroup);

  const pitchTex = createPitchTexture();
  const pitchMat = new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.8 });
  disposables.push(pitchTex, pitchMat);

  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.18;
  stadGroup.add(pitch);

  const bowlOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(20, 18, 8.2, 32, 1, true),
    whiteConcreteMat
  );
  bowlOuter.scale.set(1.22, 1, 0.88);
  bowlOuter.position.y = 4.1;
  bowlOuter.material = whiteConcreteMat.clone();
  (bowlOuter.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  stadGroup.add(bowlOuter);

  const bowlRoofRing = new THREE.Mesh(new THREE.TorusGeometry(19.2, 1.35, 8, 40), cyanGlowMat);
  bowlRoofRing.rotation.x = Math.PI / 2;
  bowlRoofRing.scale.set(1.22, 0.88, 0.45);
  bowlRoofRing.position.y = 8.4;
  stadGroup.add(bowlRoofRing);

  // 4 Floodlight Towers
  [
    [-19, -13],
    [19, -13],
    [-19, 13],
    [19, 13],
  ].forEach(([fx, fz]) => {
    const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 16, 6), darkSteelMat);
    fPost.position.set(fx, 8, fz);
    const fHead = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 0.9), goldGlowMat);
    fHead.position.set(fx, 16.3, fz);
    stadGroup.add(fPost, fHead);
  });

  // =========================================================================
  // 6. AMUSEMENT PARK & GIANT SPINNING FERRIS WHEEL (x = -38, z = -82)
  // =========================================================================
  const parkGroup = new THREE.Group();
  parkGroup.position.set(-38, 0, -82);
  root.add(parkGroup);

  const wheelBase = new THREE.Mesh(new THREE.BoxGeometry(10, 1.1, 7), whiteConcreteMat);
  wheelBase.position.y = 0.55;
  parkGroup.add(wheelBase);

  // Twin A-frame Legs
  ([-2.2, 2.2] as const).forEach((zOff) => {
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 19, 8), whiteConcreteMat);
    legL.position.set(-4.2, 8.8, zOff);
    legL.rotation.z = -0.24;
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 19, 8), whiteConcreteMat);
    legR.position.set(4.2, 8.8, zOff);
    legR.rotation.z = 0.24;
    parkGroup.add(legL, legR);
  });

  const ferrisWheelPivot = new THREE.Group();
  ferrisWheelPivot.position.set(0, 17.5, 0);
  parkGroup.add(ferrisWheelPivot);

  const wheelRimA = new THREE.Mesh(new THREE.TorusGeometry(13.2, 0.35, 8, 40), pinkGlowMat);
  wheelRimA.position.z = -1.2;
  const wheelRimB = new THREE.Mesh(new THREE.TorusGeometry(13.2, 0.35, 8, 40), cyanGlowMat);
  wheelRimB.position.z = 1.2;
  ferrisWheelPivot.add(wheelRimA, wheelRimB);

  const gondolaPivots: THREE.Group[] = [];
  const gondolaColors = [0xff8b2c, 0xf9bdd0, 0xa9e05f, 0x5ec6e6, 0xffc928, 0xc084fc];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 26.2, 6), whiteConcreteMat);
    spoke.rotation.z = ang;
    ferrisWheelPivot.add(spoke);

    const gPivot = new THREE.Group();
    gPivot.position.set(Math.cos(ang) * 13.2, Math.sin(ang) * 13.2, 0);
    const cabin = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 12, 10),
      new THREE.MeshStandardMaterial({
        color: gondolaColors[i % gondolaColors.length],
        roughness: 0.28,
      })
    );
    cabin.scale.set(1.0, 0.92, 1.35);
    cabin.position.y = -0.7;
    gPivot.add(cabin);
    ferrisWheelPivot.add(gPivot);
    gondolaPivots.push(gPivot);
  }

  // Striped Carnival Carousel Tent beside Ferris Wheel
  const carousel = new THREE.Group();
  carousel.position.set(19, 0, 4);
  const cDeck = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.8, 0.7, 16), whiteConcreteMat);
  cDeck.position.y = 0.35;
  const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 5.2, 10), goldGlowMat);
  cPole.position.y = 3;
  const cRoof = new THREE.Mesh(new THREE.ConeGeometry(6.1, 3.2, 12), pinkGlowMat);
  cRoof.position.y = 6.8;
  carousel.add(cDeck, cPole, cRoof);
  parkGroup.add(carousel);

  // =========================================================================
  // 7. GRAND CENTRAL PARK LAKE, ARCHED BRIDGE & BOATS (x = 12, z = 84)
  // =========================================================================
  const lakeGroup = new THREE.Group();
  lakeGroup.position.set(12, 0, 84);
  root.add(lakeGroup);

  const lakeWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.65,
  });
  const lakeBank = new THREE.Mesh(new THREE.CylinderGeometry(20, 21, 0.32, 32), whiteConcreteMat);
  lakeBank.scale.set(1.4, 1, 0.78);
  lakeBank.position.y = 0.1;
  const lakeWater = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 18.5, 0.2, 32), lakeWaterMat);
  lakeWater.scale.set(1.4, 1, 0.78);
  lakeWater.position.y = 0.2;
  lakeGroup.add(lakeBank, lakeWater);

  // White Arched Pedestrian Bridge across Lake
  const bridgeArch = new THREE.Mesh(
    new THREE.TorusGeometry(11.5, 1.35, 8, 28, Math.PI),
    whiteConcreteMat
  );
  bridgeArch.scale.set(1, 0.38, 1.4);
  bridgeArch.position.set(0, -0.3, 0);
  lakeGroup.add(bridgeArch);

  // 2 Cute Pastel Boats drifting in ellipses around the lake
  const boats: Array<{ group: THREE.Group; phase: number; speed: number }> = [];
  [0xff8b2c, 0xf9bdd0].forEach((bc, i) => {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.65, 1.6, 6, 10),
      new THREE.MeshStandardMaterial({ color: bc, roughness: 0.28 })
    );
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.1, 0.55, 1);
    hull.position.y = 0.55;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.0), whiteConcreteMat);
    canopy.position.set(0, 1.1, -0.1);
    boat.add(hull, canopy);
    lakeGroup.add(boat);
    boats.push({ group: boat, phase: i * Math.PI, speed: 0.42 + i * 0.12 });
  });

  // =========================================================================
  // 8. NIGHT MARKET / FOOD STREET / 24H MART (x = 78, z = -34)
  // =========================================================================
  const marketGroup = new THREE.Group();
  marketGroup.position.set(78, 0, -34);
  root.add(marketGroup);

  const shopSigns: Array<[string, string, string, string, number]> = [
    ['24H MART', 'TIỆN LỢI MỞ CỬA 24/24', '#065f46', '#10b981', -12],
    ['PHỞ & CAFE', 'ẨM THỰC VIỆT · TRÀ SỮA', '#9a3412', '#facc15', -4],
    ['CINEMA 4D', 'RẠP CHIẾU PHIM TƯƠNG LAI', '#312e81', '#00f5ff', 4],
    ['GAME ZONE', 'NEXUS ESPORTS ARENA', '#701a75', '#ff5db1', 12],
  ];
  shopSigns.forEach(([title, sub, bg, acc, zOff]) => {
    const sTex = createSignTexture(title, sub, bg, '#0f172a', '#ffffff', acc);
    const sMat = new THREE.MeshBasicMaterial({ map: sTex });
    disposables.push(sTex, sMat);
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(11, 7.2, 6.8), whiteConcreteMat);
    bldg.position.set(0, 3.6, zOff);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 6.4), sMat);
    awning.position.set(-6.1, 3.2, zOff);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.0, 6.2), sMat);
    signBoard.position.set(-5.7, 5.8, zOff);
    marketGroup.add(bldg, awning, signBoard);
  });

  // =========================================================================
  // 9. DENSE OUTER FINANCIAL SKYSCRAPER SKYLINE + TWIN SKYBRIDGE TOWERS
  // =========================================================================
  const skylineSpecs: Array<[number, number, number, number, number]> = [
    [-108, -60, 12, 46, 0],
    [-82, -88, 11, 52, 1],
    [-10, -108, 14, 62, 0],
    [18, -110, 13, 56, 1], // Twin tower linked with Skybridge!
    [98, -74, 12, 48, 0],
    [114, -22, 11, 44, 1],
    [114, 34, 13, 50, 0],
    [96, 82, 11, 42, 1],
    [60, 108, 13, 46, 0],
    [-22, 112, 12, 54, 1],
    [-72, 98, 11, 44, 0],
    [-112, 62, 12, 48, 1],
    [-118, 12, 11, 40, 0],
    [-102, -32, 10, 38, 1],
  ];
  skylineSpecs.forEach(([x, z, w, h, kind]) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), towerWindowMat);
    body.position.y = h / 2;
    const setback = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, h * 0.24, w * 0.72), darkSteelMat);
    setback.position.y = h + h * 0.12;
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.76, 0.75, w * 0.76),
      kind === 0 ? cyanGlowMat : goldGlowMat
    );
    crown.position.y = h * 1.24;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 6.5, 6), whiteConcreteMat);
    mast.position.y = h * 1.24 + 3.2;
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), redCrossMat);
    beacon.position.y = h * 1.24 + 6.6;
    tGroup.add(body, setback, crown, mast, beacon);
    root.add(tGroup);
  });

  // Dramatic Illuminated Glass Skybridge linking Twin Towers (-10, -108) <-> (18, -110)
  const skyBridge = new THREE.Mesh(new THREE.BoxGeometry(26, 2.8, 4.2), glassBlueMat);
  skyBridge.position.set(4, 34, -109);
  const skyBridgeGlow = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.35, 4.4), cyanGlowMat);
  skyBridgeGlow.position.set(4, 32.5, -109);
  root.add(skyBridge, skyBridgeGlow);

  // =========================================================================
  // 10. EXTRA GROUND TAXIS, BUSES & GLOWING AIRSHIP BLIMP ("NEXUS 2050")
  // =========================================================================
  const outerVehicles: OuterVehicleRig[] = [];
  const vehColors = [0xfacc15, 0x38bdf8, 0xf43f5e, 0x34d399, 0xa855f7, 0xfb923c];
  for (let i = 0; i < 6; i++) {
    const vg = new THREE.Group();
    const isBus = i % 2 === 0;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isBus ? 2.1 : 1.7, isBus ? 1.6 : 1.05, isBus ? 5.2 : 3.2),
      new THREE.MeshStandardMaterial({ color: vehColors[i], roughness: 0.26, metalness: 0.25 })
    );
    body.position.y = isBus ? 1.0 : 0.72;
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(isBus ? 2.15 : 1.55, 0.52, isBus ? 4.3 : 1.8),
      glassBlueMat
    );
    glass.position.y = isBus ? 1.25 : 1.02;
    vg.add(body, glass);
    root.add(vg);
    outerVehicles.push({
      group: vg,
      speed: isBus ? 0.14 : 0.24,
      phase: (i / 6) * Math.PI * 2,
      radius: isBus ? 56 : 70,
      direction: i % 2 === 0 ? 1 : -1,
    });
  }

  // Giant Glowing Zeppelin Airship floating above the metropolis!
  const blimp = new THREE.Group();
  const blimpHull = new THREE.Mesh(new THREE.CapsuleGeometry(3.8, 12.5, 10, 20), whiteConcreteMat);
  blimpHull.rotation.z = Math.PI / 2;
  const blimpStripe = new THREE.Mesh(new THREE.TorusGeometry(3.86, 0.32, 8, 28), pinkGlowMat);
  blimpStripe.rotation.y = Math.PI / 2;
  const blimpGondola = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 1.8), darkSteelMat);
  blimpGondola.position.y = -4.3;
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
