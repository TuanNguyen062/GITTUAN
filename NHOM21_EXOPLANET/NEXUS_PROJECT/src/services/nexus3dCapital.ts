import * as THREE from 'three';

export interface CapitalCityController {
  root: THREE.Group;
  update: (dt: number, wallElapsedSec: number) => void;
  dispose: () => void;
}

function createCapitalSignTex(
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
  ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 256, 58);
  ctx.fillStyle = accent;
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 256, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRunwayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#252b36';
  ctx.fillRect(0, 0, 256, 1024);

  // Subtle asphalt grain streaks
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 60; i++) {
    ctx.fillRect((i * 37) % 256, (i * 89) % 1024, 6, 48);
  }

  // Side border lines
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(18, 0, 8, 1024);
  ctx.fillRect(230, 0, 8, 1024);

  // Threshold zebra stripes
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(36 + i * 32, 24, 18, 72);
    ctx.fillRect(36 + i * 32, 928, 18, 72);
  }

  // Dashed center line
  for (let y = 130; y < 900; y += 68) {
    ctx.fillRect(122, y, 12, 38);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlagMesh(
  bgHex: number,
  starHex: number | null,
  x: number,
  y: number,
  z: number,
  poleMat: THREE.Material
): { group: THREE.Group; cloth: THREE.Mesh } {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 11, 8), poleMat);
  pole.position.y = 5.5;
  group.add(pole);

  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 104;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#' + bgHex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 160, 104);
  if (starHex !== null) {
    ctx.fillStyle = '#' + starHex.toString(16).padStart(6, '0');
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 28 : 11;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = 80 + Math.cos(a) * r;
      const py = 52 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const clothMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0, 4, 2), clothMat);
  cloth.position.set(1.65, 9.8, 0);
  group.add(cloth);

  return { group, cloth };
}

function addNeoclassicalColumns(
  parent: THREE.Object3D,
  count: number,
  width: number,
  height: number,
  zPos: number,
  baseY: number,
  mat: THREE.Material
) {
  const geo = new THREE.CylinderGeometry(0.45, 0.55, height, 10);
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1) - 0.5;
    const col = new THREE.Mesh(geo, mat);
    col.position.set(t * width, baseY + height / 2, zPos);
    parent.add(col);
  }
}

export function buildCapitalCityLandmarks(
  scene: THREE.Scene,
  facadeTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): CapitalCityController {
  const root = new THREE.Group();
  scene.add(root);

  const disposables: Array<{ dispose: () => void }> = [];
  const wavingFlags: THREE.Mesh[] = [];

  // Realistic Architectural Materials (Limestone, Cream Heritage, Terracotta, Glass, Marble, Asphalt)
  const limestoneMat = new THREE.MeshStandardMaterial({
    color: 0xf1ece1,
    roughness: 0.62,
    metalness: 0.05,
  });
  const palaceCreamMat = new THREE.MeshStandardMaterial({
    color: 0xf5d68a,
    roughness: 0.58,
    metalness: 0.05,
  });
  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.72,
    metalness: 0.08,
  });
  const marbleDarkMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.25,
  });
  const goldRoofMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.28,
    metalness: 0.78,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xb4533c,
    roughness: 0.7,
    metalness: 0.04,
  });
  const glassArchMat = new THREE.MeshStandardMaterial({
    color: 0x1e4f78,
    roughness: 0.14,
    metalness: 0.8,
    transparent: true,
    opacity: 0.82,
  });
  const foliageGreenMat = new THREE.MeshStandardMaterial({
    color: 0x1e7a48,
    roughness: 0.82,
  });
  const redCarpetMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.85,
  });
  const whiteSteelMat = new THREE.MeshStandardMaterial({
    color: 0xf3f4f6,
    roughness: 0.36,
    metalness: 0.38,
  });
  const windowWallMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.36,
    metalness: 0.52,
  });

  disposables.push(
    limestoneMat,
    palaceCreamMat,
    graniteMat,
    marbleDarkMat,
    goldRoofMat,
    terracottaMat,
    glassArchMat,
    foliageGreenMat,
    redCarpetMat,
    whiteSteelMat,
    windowWallMat
  );

  // =========================================================================
  // 1. NATIONAL CAPITOL / PARLIAMENT BUILDING (TÒA NHÀ QUỐC HỘI) (0, 0, -148)
  // =========================================================================
  const capitol = new THREE.Group();
  capitol.position.set(0, 0, -148);
  root.add(capitol);

  // Stepped marble plinth & ceremonial red carpet stairs
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(58, 2.2, 26), graniteMat);
  plinth.position.y = 1.1;
  plinth.receiveShadow = !isSoftwareGl;
  capitol.add(plinth);

  const stairs = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 7), limestoneMat);
  stairs.position.set(0, 0.7, 16);
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.48, 7.2), redCarpetMat);
  carpet.position.set(0, 0.72, 16.05);
  capitol.add(stairs, carpet);

  // Main wings
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(52, 14, 20), limestoneMat);
  mainWing.position.y = 9.2;
  mainWing.castShadow = !isSoftwareGl;
  capitol.add(mainWing);

  // Front neoclassical colonnade
  addNeoclassicalColumns(capitol, 12, 46, 11.5, 11.2, 2.2, limestoneMat);

  // Pediment & grand drum + golden-topped dome
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 10.4, 8.5, 24), limestoneMat);
  drum.position.y = 20.2;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(9.5, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    whiteSteelMat
  );
  dome.position.y = 24.4;
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 4.2, 12), goldRoofMat);
  cupola.position.y = 35.0;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 5.2, 8), goldRoofMat);
  spire.position.y = 39.2;
  capitol.add(drum, dome, cupola, spire);

  // Twin Ceremonial Vietnamese-Inspired Flags
  const f1 = createFlagMesh(0xda251d, 0xffff00, -24, 0, 20, goldRoofMat);
  const f2 = createFlagMesh(0xda251d, 0xffff00, 24, 0, 20, goldRoofMat);
  capitol.add(f1.group, f2.group);
  wavingFlags.push(f1.cloth, f2.cloth);

  const capSignTex = createCapitalSignTex(
    'QUỐC HỘI',
    'THỦ ĐÔ NEXUS · CỘNG HÒA TƯƠNG LAI',
    '#7f1d1d',
    '#1e293b',
    '#fef08a',
    '#eab308'
  );
  const capSignMat = new THREE.MeshBasicMaterial({ map: capSignTex });
  disposables.push(capSignTex, capSignMat);
  const capSign = new THREE.Mesh(new THREE.BoxGeometry(16, 3.0, 0.4), capSignMat);
  capSign.position.set(0, 17.5, 11.4);
  capitol.add(capSign);

  // =========================================================================
  // 2. PRESIDENTIAL / GOVERNMENT PALACE (PHỦ CHỦ TỊCH) (-60, 0, -142)
  // =========================================================================
  const palace = new THREE.Group();
  palace.position.set(-60, 0, -142);
  root.add(palace);

  const palGarden = new THREE.Mesh(new THREE.BoxGeometry(40, 0.35, 34), foliageGreenMat);
  palGarden.position.y = 0.17;
  const palBody = new THREE.Mesh(new THREE.BoxGeometry(30, 12.5, 16), palaceCreamMat);
  palBody.position.y = 6.25;
  const palRoof = new THREE.Mesh(new THREE.BoxGeometry(31.5, 1.8, 17.2), terracottaMat);
  palRoof.position.y = 13.4;
  addNeoclassicalColumns(palace, 8, 26, 11.0, 8.6, 0.3, limestoneMat);
  const pFlag = createFlagMesh(0xda251d, 0xffff00, 0, 14.3, 0, goldRoofMat);
  palace.add(palGarden, palBody, palRoof, pFlag.group);
  wavingFlags.push(pFlag.cloth);

  const palSignTex = createCapitalSignTex(
    'PHỦ CHỦ TỊCH',
    'TRUNG TÂM ĐIỀU HÀNH QUỐC GIA',
    '#78350f',
    '#451a03',
    '#fef3c7',
    '#facc15'
  );
  const palSignMat = new THREE.MeshBasicMaterial({ map: palSignTex });
  disposables.push(palSignTex, palSignMat);
  const palSign = new THREE.Mesh(new THREE.BoxGeometry(12, 2.3, 0.35), palSignMat);
  palSign.position.set(0, 11.6, 8.8);
  palace.add(palSign);

  // =========================================================================
  // 3. CENTRAL BANK & SUPREME COURT (62, 0, -142)
  // =========================================================================
  const civicPair = new THREE.Group();
  civicPair.position.set(62, 0, -142);
  root.add(civicPair);

  [
    { x: -12, title: 'NGÂN HÀNG TW', sub: 'TRUNG TÂM TÀI CHÍNH QUỐC GIA', col: '#064e3b' },
    { x: 14, title: 'TÒA ÁN TỐI CAO', sub: 'CÔNG LÝ & PHÁP QUYỀN', col: '#1e3a8a' },
  ].forEach((cfg) => {
    const b = new THREE.Group();
    b.position.x = cfg.x;
    const base = new THREE.Mesh(new THREE.BoxGeometry(20, 14, 16), limestoneMat);
    base.position.y = 7;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(13.5, 4.5, 4), marbleDarkMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 16.2;
    addNeoclassicalColumns(b, 6, 16, 11.5, 8.6, 0.4, limestoneMat);
    const st = createCapitalSignTex(cfg.title, cfg.sub, cfg.col, '#0f172a', '#ffffff', '#facc15');
    const sm = new THREE.MeshBasicMaterial({ map: st });
    disposables.push(st, sm);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(11, 2.2, 0.35), sm);
    sign.position.set(0, 12.8, 8.7);
    b.add(base, roof, sign);
    civicPair.add(b);
  });

  // =========================================================================
  // 4. GRAND OPERA HOUSE & TWIN-SPIRE CATHEDRAL (-142, 0, 22)
  // =========================================================================
  const cultureGroup = new THREE.Group();
  cultureGroup.position.set(-142, 0, 22);
  root.add(cultureGroup);

  // Opera House
  const opera = new THREE.Group();
  const opBase = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 22), palaceCreamMat);
  opBase.position.y = 6;
  const opDome = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    terracottaMat
  );
  opDome.position.y = 12;
  const opCarpet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 10), redCarpetMat);
  opCarpet.position.set(11.5, 0.12, 0);
  opCarpet.rotation.y = Math.PI / 2;
  opera.add(opBase, opDome, opCarpet);

  // Twin-Spire Cathedral right next door
  const cathedral = new THREE.Group();
  cathedral.position.set(0, 0, 32);
  const cathBody = new THREE.Mesh(new THREE.BoxGeometry(15, 14, 24), terracottaMat);
  cathBody.position.y = 7;
  ([-6.2, 6.2] as const).forEach((sz) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 24, 4.2), terracottaMat);
    tower.position.set(6.5, 12, sz);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 4), marbleDarkMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(6.5, 28.5, sz);
    cathedral.add(tower, spire);
  });
  const roseWindow = new THREE.Mesh(new THREE.CircleGeometry(2.8, 18), goldRoofMat);
  roseWindow.position.set(7.7, 13.5, 0);
  roseWindow.rotation.y = Math.PI / 2;
  cathedral.add(cathBody, roseWindow);
  cultureGroup.add(opera, cathedral);

  // =========================================================================
  // 5. NATIONAL MUSEUM & CENTRAL LIBRARY (-138, 0, -54)
  // =========================================================================
  const museum = new THREE.Group();
  museum.position.set(-138, 0, -54);
  root.add(museum);

  const mBase = new THREE.Mesh(new THREE.BoxGeometry(20, 6.5, 26), graniteMat);
  mBase.position.y = 3.25;
  const mCantilever = new THREE.Mesh(new THREE.BoxGeometry(26, 7.5, 32), limestoneMat);
  mCantilever.position.y = 10.2;
  const mGlass = new THREE.Mesh(new THREE.BoxGeometry(20.6, 5.2, 22), glassArchMat);
  mGlass.position.y = 3.5;
  const mSignTex = createCapitalSignTex(
    'BẢO TÀNG QUỐC GIA',
    'DI SẢN & THƯ VIỆN TRUNG TÂM',
    '#1e293b',
    '#0f172a',
    '#ffffff',
    '#38bdf8'
  );
  const mSignMat = new THREE.MeshBasicMaterial({ map: mSignTex });
  disposables.push(mSignTex, mSignMat);
  const mSign = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.0, 14), mSignMat);
  mSign.position.set(13.3, 11.2, 0);
  museum.add(mBase, mCantilever, mGlass, mSign);

  // =========================================================================
  // 6. INTERNATIONAL AIRPORT, RUNWAY, ATC TOWER & FLYING AIRLINER (142, 0, -10)
  // =========================================================================
  const airport = new THREE.Group();
  airport.position.set(142, 0, -10);
  root.add(airport);

  const runwayTex = createRunwayTexture();
  const runwayMat = new THREE.MeshStandardMaterial({ map: runwayTex, roughness: 0.78 });
  disposables.push(runwayTex, runwayMat);

  const runway = new THREE.Mesh(new THREE.PlaneGeometry(16, 128), runwayMat);
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(14, 0.08, 0);
  airport.add(runway);

  // Curved Modern Glass Terminal Building
  const terminal = new THREE.Mesh(new THREE.BoxGeometry(15, 9.5, 34), glassArchMat);
  terminal.position.set(-10, 4.75, 0);
  const termRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(9.2, 9.2, 36, 16, 1, false, 0, Math.PI),
    whiteSteelMat
  );
  termRoof.rotation.x = Math.PI / 2;
  termRoof.rotation.z = Math.PI / 2;
  termRoof.scale.set(0.42, 1, 1);
  termRoof.position.set(-10, 9.4, 0);
  airport.add(terminal, termRoof);

  // Tall Air Traffic Control (ATC) Tower + Spinning Radar Dish
  const atcStem = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.5, 22, 10), whiteSteelMat);
  atcStem.position.set(-10, 11, -26);
  const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 2.8, 3.6, 12), glassArchMat);
  atcCab.position.set(-10, 23.2, -26);
  const radarPivot = new THREE.Group();
  radarPivot.position.set(-10, 26.2, -26);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 0.45), goldRoofMat);
  radarPivot.add(radarBar);
  airport.add(atcStem, atcCab, radarPivot);

  const airSignTex = createCapitalSignTex(
    'SÂN BAY QUỐC TẾ',
    'NEXUS INTERNATIONAL AIRPORT',
    '#0c4a6e',
    '#0f172a',
    '#ffffff',
    '#00f5ff'
  );
  const airSignMat = new THREE.MeshBasicMaterial({ map: airSignTex });
  disposables.push(airSignTex, airSignMat);
  const airSign = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 15), airSignMat);
  airSign.position.set(-17.8, 7.6, 0);
  airport.add(airSign);

  // Helper to build a sleek passenger airliner
  function makeJetliner(): THREE.Group {
    const plane = new THREE.Group();
    const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 9.5, 8, 16), whiteSteelMat);
    fuselage.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.24, 2.2), whiteSteelMat);
    wings.position.set(0, -0.1, -0.4);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.6, 2.0), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }));
    tailFin.position.set(0, 1.4, -4.4);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.2), whiteSteelMat);
    hStab.position.set(0, 0.2, -4.6);
    plane.add(fuselage, wings, tailFin, hStab);
    return plane;
  }

  // Parked Jetliner on Runway + Animated Flying Jetliner soaring above capital!
  const parkedJet = makeJetliner();
  parkedJet.position.set(14, 1.6, 18);
  airport.add(parkedJet);

  const flyingJet = makeJetliner();
  flyingJet.scale.setScalar(1.22);
  root.add(flyingJet);

  // =========================================================================
  // 7. EMBASSY QUARTER (KHU ĐẠI SỨ QUÁN) (136, 0, 82)
  // =========================================================================
  const embGroup = new THREE.Group();
  embGroup.position.set(136, 0, 82);
  root.add(embGroup);

  const embFlags: Array<[number, number, number, number | null]> = [
    [-12, -10, 0x1d4ed8, 0xfacc15],
    [12, -10, 0x059669, 0xffffff],
    [-12, 10, 0xda251d, 0xffff00],
    [12, 10, 0x7c3aed, 0xfef08a],
  ];
  embFlags.forEach(([ex, ez, fBg, fStar]) => {
    const villa = new THREE.Mesh(new THREE.BoxGeometry(11, 7.5, 9), limestoneMat);
    villa.position.set(ex, 3.75, ez);
    const vRoof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 2.8, 4), terracottaMat);
    vRoof.rotation.y = Math.PI / 4;
    vRoof.position.set(ex, 8.8, ez);
    const fl = createFlagMesh(fBg, fStar, ex - 6.5, 0, ez, whiteSteelMat);
    embGroup.add(villa, vRoof, fl.group);
    wavingFlags.push(fl.cloth);
  });

  // =========================================================================
  // 8. GRAND CAPITAL RIVER & CABLE-STAYED SUSPENSION BRIDGE (z = 148)
  // =========================================================================
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x0c7ba8,
    emissive: 0x064e6b,
    emissiveIntensity: 0.35,
    roughness: 0.1,
    metalness: 0.68,
  });
  const riverMesh = new THREE.Mesh(new THREE.BoxGeometry(360, 0.28, 30), riverMat);
  riverMesh.position.set(0, 0.08, 148);
  root.add(riverMesh);
  disposables.push(riverMat);

  // Riverbank promenades
  [132.5, 163.5].forEach((rz) => {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(360, 0.65, 2.6), graniteMat);
    bank.position.set(0, 0.32, rz);
    root.add(bank);
  });

  // Iconic White Cable-Stayed Suspension Bridge spanning the river at x = 0!
  const bridge = new THREE.Group();
  bridge.position.set(0, 0, 148);
  root.add(bridge);

  const bDeck = new THREE.Mesh(new THREE.BoxGeometry(14, 1.0, 44), marbleDarkMat);
  bDeck.position.y = 4.6;
  bridge.add(bDeck);

  // Twin Towering A-Pylons + fan suspension cables
  ([-12, 12] as const).forEach((pz) => {
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 28, 1.2), whiteSteelMat);
    pylonL.position.set(-6.5, 14, pz);
    const pylonR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 28, 1.2), whiteSteelMat);
    pylonR.position.set(6.5, 14, pz);
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, 1.4), whiteSteelMat);
    crossBeam.position.set(0, 23, pz);
    bridge.add(pylonL, pylonR, crossBeam);

    // Subtle stay cables
    [-8, -4, 4, 8].forEach((dz) => {
      ([-6.5, 6.5] as const).forEach((px) => {
        const len = Math.hypot(dz, 18);
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 4), goldRoofMat);
        cable.position.set(px, 14, pz + dz * 0.5);
        cable.rotation.x = Math.atan2(dz, 18);
        bridge.add(cable);
      });
    });
  });

  // Animated Cruise Ship & Cargo Barge gliding along the river!
  const shipGroup = new THREE.Group();
  const sHull = new THREE.Mesh(new THREE.BoxGeometry(14, 2.2, 4.4), whiteSteelMat);
  sHull.position.y = 1.1;
  const sDeck = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.0, 3.6), glassArchMat);
  sDeck.position.set(0, 3.1, 0);
  shipGroup.add(sHull, sDeck);
  root.add(shipGroup);

  // =========================================================================
  // 9. CENTRAL HERITAGE RAILWAY STATION (-82, 0, 118) & VICTORY ARCH (66, 0, 118)
  // =========================================================================
  const station = new THREE.Group();
  station.position.set(-82, 0, 118);
  root.add(station);
  const stBody = new THREE.Mesh(new THREE.BoxGeometry(26, 9.5, 14), palaceCreamMat);
  stBody.position.y = 4.75;
  const stArch = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 16, 16, 1, false, 0, Math.PI), marbleDarkMat);
  stArch.rotation.z = Math.PI / 2;
  stArch.position.y = 9.5;
  const stSignTex = createCapitalSignTex(
    'GA TRUNG TÂM',
    'ĐƯỜNG SẮT QUỐC GIA BẮC – NAM',
    '#1e3a8a',
    '#0f172a',
    '#ffffff',
    '#facc15'
  );
  const stSignMat = new THREE.MeshBasicMaterial({ map: stSignTex });
  disposables.push(stSignTex, stSignMat);
  const stSign = new THREE.Mesh(new THREE.BoxGeometry(12, 2.5, 0.35), stSignMat);
  stSign.position.set(0, 8.2, -7.2);
  station.add(stBody, stArch, stSign);

  // Victory Monument / Triumphal Arch (Khải Hoàn Môn)
  const arch = new THREE.Group();
  arch.position.set(66, 0, 118);
  root.add(arch);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(4.8, 16, 6.5), limestoneMat);
  legL.position.set(-6.2, 8, 0);
  const legR = legL.clone();
  legR.position.x = 6.2;
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(18.5, 5.2, 7.2), limestoneMat);
  archTop.position.set(0, 17.5, 0);
  const archTrim = new THREE.Mesh(new THREE.BoxGeometry(19, 0.85, 7.6), goldRoofMat);
  archTrim.position.set(0, 20.4, 0);
  arch.add(legL, legR, archTop, archTrim);

  // =========================================================================
  // 10. DENSE REALISTIC INFILL URBAN OFFICE & APARTMENT BLOCKS (NO EMPTY GAPS!)
  // =========================================================================
  const infillSpots: Array<[number, number, number, number, number]> = [
    [-98, -104, 12, 24, 10],
    [-42, -108, 13, 18, 11],
    [40, -112, 11, 22, 10],
    [98, -104, 13, 26, 12],
    [102, 54, 12, 20, 12],
    [100, -48, 11, 18, 11],
    [-112, -2, 12, 20, 10],
    [-108, 78, 13, 24, 11],
    [-46, 98, 14, 19, 10],
    [44, 96, 14, 21, 10],
  ];
  infillSpots.forEach(([bx, bz, bw, bh, bd], i) => {
    const bldg = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      i % 2 === 0 ? windowWallMat : limestoneMat
    );
    bldg.position.set(bx, bh / 2, bz);
    root.add(bldg);
    const roofRim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, 0.7, bd + 0.6), graniteMat);
    roofRim.position.set(bx, bh + 0.35, bz);
    root.add(roofRim);
  });

  function update(dt: number, wallElapsedSec: number) {
    // Rotate ATC radar dish continuously
    radarPivot.rotation.y += dt * 1.4;

    // Gentle fluttering wave on all Capital flags
    for (let i = 0; i < wavingFlags.length; i++) {
      wavingFlags[i].rotation.y = Math.sin(wallElapsedSec * 3.4 + i * 1.1) * 0.22;
    }

    // Animated passenger jetliner soaring gracefully above the Capital City
    const ja = wallElapsedSec * 0.14;
    flyingJet.position.set(
      Math.cos(ja) * 112,
      58 + Math.sin(ja * 2) * 5,
      Math.sin(ja) * 112
    );
    flyingJet.rotation.y = -ja;
    flyingJet.rotation.z = 0.18;

    // Cruise ship gliding smoothly down the Grand River beneath the cable-stayed bridge!
    const shipX = ((wallElapsedSec * 6.5 + 140) % 280) - 140;
    shipGroup.position.set(shipX, 0.08 + Math.sin(wallElapsedSec * 1.8) * 0.05, 148);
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
