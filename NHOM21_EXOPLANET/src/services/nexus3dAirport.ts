import * as THREE from 'three';

export interface AirportController {
  root: THREE.Group;
  update: (dt: number, wallElapsedSec: number) => void;
  dispose: () => void;
}

export interface AirportCameraFocus {
  pos: [number, number, number];
  target: [number, number, number];
}

export const AIRPORT_CAMERA_PRESET: AirportCameraFocus = {
  pos: [122, 68, 128],
  target: [252, 8, -4],
};

function makeRunwayTex(labelSouth: string, labelNorth: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, 256, 1024);

  // Subtle worn rubber tire skid marks near touchdown zones
  ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
  ctx.fillRect(68, 110, 120, 180);
  ctx.fillRect(68, 734, 120, 180);

  // Edge stripes
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(14, 0, 6, 1024);
  ctx.fillRect(236, 0, 6, 1024);

  // Piano-key threshold bars (both ends)
  for (let i = 0; i < 6; i++) {
    const x = 34 + i * 33;
    ctx.fillRect(x, 22, 18, 56);
    ctx.fillRect(x, 946, 18, 56);
  }

  // Dashed centerline
  for (let y = 180; y < 840; y += 54) {
    ctx.fillRect(122, y, 12, 30);
  }

  // Touchdown zone bars
  for (const ty of [190, 250, 760, 820]) {
    ctx.fillRect(46, ty, 38, 14);
    ctx.fillRect(172, ty, 38, 14);
  }

  // Runway numbers
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(128, 130);
  ctx.rotate(Math.PI);
  ctx.fillText(labelNorth, 0, 0);
  ctx.restore();
  ctx.fillText(labelSouth, 128, 894);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSignTex(
  title: string,
  subtitle: string,
  bgA: string,
  bgB: string,
  accent: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 640, 160);
  grad.addColorStop(0, bgA);
  grad.addColorStop(1, bgB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 624, 144);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 320, 62);
  ctx.fillStyle = accent;
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 320, 114);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFlightBoardTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#07111f';
  ctx.fillRect(0, 0, 768, 384);
  ctx.strokeStyle = '#00f5ff';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 756, 372);

  ctx.fillStyle = '#00f5ff';
  ctx.fillRect(10, 10, 748, 56);
  ctx.fillStyle = '#04121e';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BẢNG TUYẾN BAY QUỐC NỘI & QUỐC TẾ · NEXUS INTL', 384, 38);

  const leftRoutes = [
    'HAN  HÀ NỘI          07:15  ĐANG BAY',
    'SGN  TP. HỒ CHÍ MINH 07:30  LÊN MÁY BAY',
    'DAD  ĐÀ NẴNG         08:00  ĐÚNG GIỜ',
    'PQC  PHÚ QUỐC        08:20  MỞ CỬA',
    'CXR  NHA TRANG       08:45  ĐÚNG GIỜ',
    'DLI  ĐÀ LẠT          09:10  CHUẨN BỊ',
  ];
  const rightRoutes = [
    'NRT  TOKYO           07:40  ĐANG BAY',
    'ICN  SEOUL           08:05  LÊN MÁY BAY',
    'SIN  SINGAPORE       08:30  ĐÚNG GIỜ',
    'BKK  BANGKOK         08:50  MỞ CỬA',
    'CDG  PARIS           09:20  CHUẨN BỊ',
    'JFK  NEW YORK        09:45  ĐÚNG GIỜ',
  ];

  ctx.textAlign = 'left';
  ctx.font = 'bold 17px ui-monospace, SFMono-Regular, monospace';
  leftRoutes.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#fde047' : i % 2 === 0 ? '#e0f2fe' : '#a7f3d0';
    ctx.fillText(line, 26, 102 + i * 44);
  });
  ctx.strokeStyle = 'rgba(0,245,255,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(384, 78);
  ctx.lineTo(384, 360);
  ctx.stroke();

  rightRoutes.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#fde047' : i % 2 === 0 ? '#e0f2fe' : '#fbcfe8';
    ctx.fillText(line, 404, 102 + i * 44);
  });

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
  ctx.font = 'bold 126px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlassTerminalTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#0c4a6e');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let x = 0; x < 512; x += 32) {
    ctx.fillRect(x, 0, 3, 128);
  }
  ctx.fillRect(0, 42, 512, 3);
  ctx.fillRect(0, 84, 512, 3);
  // Warm interior glow bands
  ctx.fillStyle = 'rgba(254, 243, 199, 0.36)';
  ctx.fillRect(0, 88, 512, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

interface AirlinerParts {
  group: THREE.Group;
  strobes: THREE.Mesh[];
  contrail?: THREE.Mesh;
}

function createAirliner(
  bodyColor: number,
  tailColor: number,
  scale: number,
  withContrail: boolean,
  sharedGeos: {
    fuse: THREE.CylinderGeometry;
    nose: THREE.ConeGeometry;
    box: THREE.BoxGeometry;
    eng: THREE.CylinderGeometry;
    strobe: THREE.SphereGeometry;
    contrail: THREE.PlaneGeometry;
  },
  disposables: Array<{ dispose: () => void }>
): AirlinerParts {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.25,
    metalness: 0.32,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: tailColor,
    roughness: 0.32,
    metalness: 0.25,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.72,
  });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const whiteStrobe = new THREE.MeshBasicMaterial({ color: 0xffffff });
  disposables.push(bodyMat, tailMat, darkMetal, redMat, greenMat, whiteStrobe);

  // Fuselage aligned along +Z (forward)
  const fuse = new THREE.Mesh(sharedGeos.fuse, bodyMat);
  fuse.rotation.x = Math.PI / 2;
  fuse.scale.set(1.15, 11.5, 1.15);
  fuse.position.y = 2.0;
  g.add(fuse);

  // Nose cone (+Z)
  const nose = new THREE.Mesh(sharedGeos.nose, bodyMat);
  nose.rotation.x = Math.PI / 2;
  nose.scale.set(1.15, 3.2, 1.15);
  nose.position.set(0, 2.0, 7.35);
  g.add(nose);

  // Cockpit visor
  const visor = new THREE.Mesh(sharedGeos.box, darkMetal);
  visor.scale.set(1.1, 0.45, 1.1);
  visor.position.set(0, 2.55, 6.2);
  g.add(visor);

  // Tail cone (-Z)
  const tailCone = new THREE.Mesh(sharedGeos.nose, bodyMat);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.scale.set(1.12, 3.6, 1.12);
  tailCone.position.set(0, 2.15, -7.5);
  g.add(tailCone);

  // Swept main wings
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(sharedGeos.box, bodyMat);
    wing.scale.set(6.8, 0.28, 2.6);
    wing.position.set(side * 3.8, 1.82, 0.35);
    wing.rotation.y = side * -0.26;
    g.add(wing);

    // Wingtip painted winglet
    const wlet = new THREE.Mesh(sharedGeos.box, tailMat);
    wlet.scale.set(0.24, 1.3, 1.1);
    wlet.position.set(side * 7.0, 2.38, -0.5);
    g.add(wlet);

    // Under-wing turbofan engine
    const eng = new THREE.Mesh(sharedGeos.eng, tailMat);
    eng.rotation.x = Math.PI / 2;
    eng.scale.set(0.62, 2.3, 0.62);
    eng.position.set(side * 2.9, 1.25, 1.25);
    g.add(eng);

    const intake = new THREE.Mesh(sharedGeos.eng, darkMetal);
    intake.rotation.x = Math.PI / 2;
    intake.scale.set(0.54, 0.35, 0.54);
    intake.position.set(side * 2.9, 1.25, 2.38);
    g.add(intake);

    // Wingtip navigation light
    const nav = new THREE.Mesh(sharedGeos.strobe, side === -1 ? redMat : greenMat);
    nav.scale.setScalar(0.32);
    nav.position.set(side * 7.12, 2.0, -0.45);
    g.add(nav);
  }

  // Horizontal stabilizers & vertical tail fin
  for (const side of [-1, 1]) {
    const hTail = new THREE.Mesh(sharedGeos.box, tailMat);
    hTail.scale.set(2.9, 0.2, 1.45);
    hTail.position.set(side * 1.8, 2.25, -7.2);
    hTail.rotation.y = side * -0.32;
    g.add(hTail);
  }
  const vFin = new THREE.Mesh(sharedGeos.box, tailMat);
  vFin.scale.set(0.32, 3.8, 2.6);
  vFin.position.set(0, 4.15, -6.9);
  vFin.rotation.x = -0.28;
  g.add(vFin);

  // Strobe beacon on spine & tail
  const topStrobe = new THREE.Mesh(sharedGeos.strobe, whiteStrobe);
  topStrobe.scale.setScalar(0.36);
  topStrobe.position.set(0, 3.3, 0.8);
  g.add(topStrobe);

  const tailStrobe = new THREE.Mesh(sharedGeos.strobe, redMat);
  tailStrobe.scale.setScalar(0.34);
  tailStrobe.position.set(0, 5.95, -7.65);
  g.add(tailStrobe);

  let contrail: THREE.Mesh | undefined;
  if (withContrail) {
    const cMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(cMat);
    contrail = new THREE.Mesh(sharedGeos.contrail, cMat);
    contrail.rotation.x = -Math.PI / 2;
    contrail.scale.set(2.2, 26, 1);
    contrail.position.set(0, 1.7, -21);
    g.add(contrail);
  }

  g.userData.nexusVehicle = 'plane';
  return { group: g, strobes: [topStrobe, tailStrobe], contrail };
}

export function buildNexusAirport(): AirportController {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const allStrobes: THREE.Mesh[] = [];
  const runwayRabbitLights: THREE.Mesh[] = [];

  // Shared geometries
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const coneGeo = new THREE.ConeGeometry(0.5, 1, 10);
  const sphereGeo = new THREE.SphereGeometry(0.5, 8, 6);
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const fuseGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const engGeo = new THREE.CylinderGeometry(0.5, 0.46, 1, 10);
  disposables.push(boxGeo, cylGeo, coneGeo, sphereGeo, planeGeo, fuseGeo, engGeo);

  const sharedPlaneGeos = {
    fuse: fuseGeo,
    nose: coneGeo,
    box: boxGeo,
    eng: engGeo,
    strobe: sphereGeo,
    contrail: planeGeo,
  };

  // Materials (tiered polygonOffset prevents Z-fighting across field, apron, taxiways, expressway & runways)
  const tarmacMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x2f7a53,
    roughness: 0.92,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const yellowLineMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.12 });
  const roofCyanMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.3, metalness: 0.35 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.65 });
  const darkCabMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.6,
  });
  const warmGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const cyanGlowMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
  const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const termGlassTex = makeGlassTerminalTex();
  const termGlassMat = new THREE.MeshStandardMaterial({
    map: termGlassTex,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    roughness: 0.16,
    metalness: 0.42,
  });
  disposables.push(
    tarmacMat,
    apronMat,
    grassMat,
    roadMat,
    yellowLineMat,
    whiteMat,
    roofCyanMat,
    steelMat,
    darkCabMat,
    warmGlowMat,
    cyanGlowMat,
    redGlowMat,
    termGlassTex,
    termGlassMat
  );

  // Airport center X=256, Z=0 (Huge footprint: 184 × 268!)
  const AX = 256;

  // =========================================================================
  // 1. MASSIVE GRASS AIRFIELD & CONCRETE APRON + EXPRESSWAY CONNECTOR
  // =========================================================================
  const field = new THREE.Mesh(boxGeo, grassMat);
  field.scale.set(188, 0.1, 276);
  field.position.set(AX, 0.05, 0);
  root.add(field);

  const apron = new THREE.Mesh(boxGeo, apronMat);
  apron.scale.set(82, 0.2, 210);
  apron.position.set(240, 0.1, 0);
  root.add(apron);

  // Grand 4-lane Airport Expressway connecting East City Boulevard (x=91) -> Terminal Drop-off (x=199)
  const expway = new THREE.Mesh(boxGeo, roadMat);
  expway.scale.set(108, 0.3, 16);
  expway.position.set(145, 0.15, 0);
  root.add(expway);

  // Expressway center yellow dashes
  for (let ex = 98; ex <= 190; ex += 10) {
    const dash = new THREE.Mesh(boxGeo, yellowLineMat);
    dash.scale.set(5, 0.04, 0.45);
    dash.position.set(ex, 0.36, 0);
    root.add(dash);
  }

  // Grand welcome highway arch at Airport entrance
  const archL = new THREE.Mesh(boxGeo, steelMat);
  archL.scale.set(1.2, 11.5, 1.2);
  archL.position.set(174, 5.75, -9.2);
  root.add(archL);
  const archR = new THREE.Mesh(boxGeo, steelMat);
  archR.scale.set(1.2, 11.5, 1.2);
  archR.position.set(174, 5.75, 9.2);
  root.add(archR);

  const archSignTex = makeSignTex(
    'SÂN BAY QUỐC TẾ NEXUS',
    'NEXUS INTERNATIONAL AIRPORT · T1 & T2',
    '#0c4a6e',
    '#041226',
    '#00f5ff'
  );
  const archSignMat = new THREE.MeshBasicMaterial({ map: archSignTex });
  disposables.push(archSignTex, archSignMat);
  const archSign = new THREE.Mesh(boxGeo, archSignMat);
  archSign.scale.set(0.7, 3.6, 20.5);
  archSign.position.set(174, 11.2, 0);
  root.add(archSign);

  // =========================================================================
  // 2. TWO HUGE PARALLEL RUNWAYS (01L/19R & 01R/19L — 244 units long!)
  // =========================================================================
  const rwyTexL = makeRunwayTex('01L', '19R');
  const rwyTexR = makeRunwayTex('01R', '19L');
  const rwyMatL = new THREE.MeshStandardMaterial({
    map: rwyTexL,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  const rwyMatR = new THREE.MeshStandardMaterial({
    map: rwyTexR,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  disposables.push(rwyTexL, rwyTexR, rwyMatL, rwyMatR);

  const RWY_LEN = 244;
  const RWY_X_L = 290;
  const RWY_X_R = 324;

  const rwyL = new THREE.Mesh(boxGeo, rwyMatL);
  rwyL.scale.set(16, 0.34, RWY_LEN);
  rwyL.position.set(RWY_X_L, 0.17, 0);
  root.add(rwyL);

  const rwyR = new THREE.Mesh(boxGeo, rwyMatR);
  rwyR.scale.set(16, 0.34, RWY_LEN);
  rwyR.position.set(RWY_X_R, 0.17, 0);
  root.add(rwyR);

  // Yellow Taxiway connectors linking apron -> both runways (cleanly under runway deck top)
  for (const tz of [-92, -46, 0, 46, 92]) {
    const tConn = new THREE.Mesh(boxGeo, tarmacMat);
    tConn.scale.set(58, 0.24, 7.5);
    tConn.position.set(296, 0.12, tz);
    root.add(tConn);
    const tLine = new THREE.Mesh(boxGeo, yellowLineMat);
    tLine.scale.set(56, 0.04, 0.45);
    tLine.position.set(296, 0.28, tz);
    root.add(tLine);
  }
  // Parallel main taxiway spine
  const mainTaxi = new THREE.Mesh(boxGeo, yellowLineMat);
  mainTaxi.scale.set(0.45, 0.04, 198);
  mainTaxi.position.set(270, 0.30, 0);
  root.add(mainTaxi);

  // Animated glowing runway edge & approach lights
  for (const rx of [RWY_X_L - 8.8, RWY_X_L + 8.8, RWY_X_R - 8.8, RWY_X_R + 8.8]) {
    for (let rz = -114; rz <= 114; rz += 19) {
      const lamp = new THREE.Mesh(sphereGeo, Math.abs(rz) > 95 ? redGlowMat : warmGlowMat);
      lamp.scale.setScalar(0.75);
      lamp.position.set(rx, 0.45, rz);
      root.add(lamp);
    }
  }
  // Sequenced rabbit approach lights leading into both runways from South (+Z)
  for (const rx of [RWY_X_L, RWY_X_R]) {
    for (let k = 0; k < 6; k++) {
      const rl = new THREE.Mesh(sphereGeo, cyanGlowMat);
      rl.scale.setScalar(0.95);
      rl.position.set(rx, 0.5, 128 + k * 7);
      root.add(rl);
      runwayRabbitLights.push(rl);
    }
  }

  // =========================================================================
  // 3. GRAND PASSENGER TERMINAL (T1 QUỐC NỘI & T2 QUỐC TẾ) + 8 JET BRIDGES
  // =========================================================================
  const termG = new THREE.Group();
  termG.position.set(212, 0, 0);
  root.add(termG);

  // Drop-off roadway curb
  const curb = new THREE.Mesh(boxGeo, roadMat);
  curb.scale.set(16, 0.14, 168);
  curb.position.set(-18, 0.07, 0);
  termG.add(curb);

  // Massive glass concourse hull
  const hull = new THREE.Mesh(boxGeo, termGlassMat);
  hull.scale.set(26, 13, 152);
  hull.position.set(0, 6.6, 0);
  termG.add(hull);

  // Iconic sculpted curved white/cyan roof canopies (multi-bay wave roof!)
  for (let i = -3; i <= 3; i++) {
    const canopy = new THREE.Mesh(boxGeo, i % 2 === 0 ? whiteMat : roofCyanMat);
    canopy.scale.set(32, 1.4, 20.5);
    canopy.position.set(1, 13.6 + (i % 2 === 0 ? 1.1 : 0), i * 21);
    termG.add(canopy);
  }
  // Central soaring skylight dome atrium
  const dome = new THREE.Mesh(sphereGeo, roofCyanMat);
  dome.scale.set(22, 8.5, 36);
  dome.position.set(0, 15.2, 0);
  termG.add(dome);

  // Giant Departures / Flight Routes Board facing the city (West)
  const boardTex = makeFlightBoardTex();
  const boardMat = new THREE.MeshBasicMaterial({ map: boardTex });
  disposables.push(boardTex, boardMat);
  const board = new THREE.Mesh(boxGeo, boardMat);
  board.scale.set(0.6, 11, 24);
  board.position.set(-13.4, 9.2, 0);
  termG.add(board);

  // T1 & T2 roof signage (both West & East faces!)
  const t1Tex = makeSignTex('GA T1 · QUỐC NỘI', 'HAN · SGN · DAD · PQC · CXR · DLI', '#0284c7', '#0f172a', '#fde047');
  const t2Tex = makeSignTex('GA T2 · QUỐC TẾ', 'NRT · ICN · SIN · BKK · CDG · JFK', '#be123c', '#1e1b4b', '#7dd3fc');
  const t1Mat = new THREE.MeshBasicMaterial({ map: t1Tex });
  const t2Mat = new THREE.MeshBasicMaterial({ map: t2Tex });
  disposables.push(t1Tex, t2Tex, t1Mat, t2Mat);

  for (const [texMat, tz] of [[t1Mat, -46], [t2Mat, 46]] as const) {
    const sW = new THREE.Mesh(boxGeo, texMat);
    sW.scale.set(0.55, 4.4, 24);
    sW.position.set(-13.5, 16.5, tz);
    termG.add(sW);
    const sE = new THREE.Mesh(boxGeo, texMat);
    sE.scale.set(0.55, 4.4, 24);
    sE.position.set(14.5, 16.5, tz);
    termG.add(sE);
  }

  // 8 Jet Bridges extending East toward parked wide-body airliners
  const gateZs = [-63, -45, -27, -9, 9, 27, 45, 63];
  gateZs.forEach((gz) => {
    const bridge = new THREE.Mesh(boxGeo, whiteMat);
    bridge.scale.set(14, 2.5, 2.8);
    bridge.position.set(19, 5.2, gz);
    termG.add(bridge);
    const pillar = new THREE.Mesh(cylGeo, steelMat);
    pillar.scale.set(0.9, 5.2, 0.9);
    pillar.position.set(25, 2.6, gz);
    termG.add(pillar);
  });

  // =========================================================================
  // 4. TALL AIR TRAFFIC CONTROL TOWER (56 units tall + rotating radar!)
  // =========================================================================
  const towerG = new THREE.Group();
  towerG.position.set(234, 0, -96);
  root.add(towerG);

  const tBase = new THREE.Mesh(cylGeo, whiteMat);
  tBase.scale.set(10, 4, 10);
  tBase.position.y = 2;
  towerG.add(tBase);

  const tShaft = new THREE.Mesh(cylGeo, whiteMat);
  tShaft.scale.set(5.4, 42, 5.4);
  tShaft.position.y = 23;
  towerG.add(tShaft);

  const tCollar = new THREE.Mesh(cylGeo, roofCyanMat);
  tCollar.scale.set(11.5, 2.5, 11.5);
  tCollar.position.y = 44;
  towerG.add(tCollar);

  const tCab = new THREE.Mesh(cylGeo, darkCabMat);
  tCab.scale.set(13.2, 5.2, 13.2);
  tCab.position.y = 47.6;
  towerG.add(tCab);

  const tRoof = new THREE.Mesh(cylGeo, whiteMat);
  tRoof.scale.set(14.0, 1.4, 14.0);
  tRoof.position.y = 50.8;
  towerG.add(tRoof);

  // Rotating Radar Dish
  const radarPivot = new THREE.Group();
  radarPivot.position.y = 54.5;
  towerG.add(radarPivot);
  const rMast = new THREE.Mesh(cylGeo, steelMat);
  rMast.scale.set(0.9, 4.5, 0.9);
  rMast.position.y = -1.8;
  radarPivot.add(rMast);
  const rDish = new THREE.Mesh(boxGeo, roofCyanMat);
  rDish.scale.set(8.5, 1.6, 0.7);
  radarPivot.add(rDish);
  const tBeacon = new THREE.Mesh(sphereGeo, redGlowMat);
  tBeacon.scale.setScalar(1.3);
  tBeacon.position.y = 2.6;
  radarPivot.add(tBeacon);
  allStrobes.push(tBeacon);

  // =========================================================================
  // 5. HANGARS, CARGO TERMINAL, FUEL TANKS & HELIPAD + HELICOPTER
  // =========================================================================
  for (const hz of [98, 120]) {
    const hangar = new THREE.Mesh(boxGeo, steelMat);
    hangar.scale.set(28, 12, 18);
    hangar.position.set(240, 6, hz);
    root.add(hangar);
    const door = new THREE.Mesh(boxGeo, darkCabMat);
    door.scale.set(0.6, 10, 15);
    door.position.set(254.2, 5.1, hz);
    root.add(door);
  }

  // Fuel Farm Tanks
  for (let i = 0; i < 4; i++) {
    const tank = new THREE.Mesh(cylGeo, whiteMat);
    tank.scale.set(6.5, 7.5, 6.5);
    tank.position.set(200 + (i % 2) * 9, 3.75, -106 - Math.floor(i / 2) * 9);
    root.add(tank);
  }

  // Dedicated Helipad + Animated Helicopter
  const heliTex = makeHelipadTex();
  const heliMat = new THREE.MeshBasicMaterial({ map: heliTex });
  disposables.push(heliTex, heliMat);
  const hPad = new THREE.Mesh(boxGeo, heliMat);
  hPad.scale.set(16, 0.2, 16);
  hPad.position.set(204, 0.14, 108);
  root.add(hPad);

  const heliG = new THREE.Group();
  heliG.position.set(204, 0.25, 108);
  const hBody = new THREE.Mesh(sphereGeo, roofCyanMat);
  hBody.scale.set(3.2, 2.2, 5.4);
  hBody.position.y = 1.6;
  heliG.add(hBody);
  const hTail = new THREE.Mesh(boxGeo, whiteMat);
  hTail.scale.set(0.55, 0.7, 5.2);
  hTail.position.set(0, 1.8, -4.4);
  heliG.add(hTail);
  const mainRotor = new THREE.Mesh(boxGeo, darkCabMat);
  mainRotor.scale.set(8.6, 0.14, 0.45);
  mainRotor.position.set(0, 3.1, 0);
  heliG.add(mainRotor);
  heliG.userData.nexusVehicle = 'plane';
  heliG.userData.nexusCategory = 'heli';
  heliG.userData.nexusLabel = 'Trực thăng Sân bay NEXUS';
  heliG.userData.nexusColor = 0x06b6d4;
  heliG.userData.nexusMoving = false;
  root.add(heliG);

  // =========================================================================
  // 6. SPACIOUS AIRPORT PARKING LOT (48 Colorful Parked Cars - Instanced!)
  // =========================================================================
  const carCount = 48;
  const carInst = new THREE.InstancedMesh(boxGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }), carCount);
  const carDummy = new THREE.Object3D();
  const carColor = new THREE.Color();
  const carPalette = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xf8fafc, 0x64748b, 0xa855f7];
  const lotPad = new THREE.Mesh(boxGeo, roadMat);
  lotPad.scale.set(26, 0.12, 92);
  lotPad.position.set(174, 0.06, -62);
  root.add(lotPad);
  const carInstColors: number[] = [];
  for (let i = 0; i < carCount; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    carDummy.position.set(166 + col * 5.2, 0.72, -100 + row * 7.0);
    carDummy.scale.set(2.8, 1.1, 1.7);
    carDummy.updateMatrix();
    carInst.setMatrixAt(i, carDummy.matrix);
    const hex = carPalette[i % carPalette.length];
    carInstColors.push(hex);
    carColor.setHex(hex);
    carInst.setColorAt(i, carColor);
  }
  carInst.instanceMatrix.needsUpdate = true;
  if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
  carInst.frustumCulled = false;
  carInst.userData.nexusVehicle = 'car';
  carInst.userData.nexusCategory = 'car';
  carInst.userData.nexusLabelPrefix = 'Ô tô bãi đỗ Sân bay';
  carInst.userData.nexusColors = carInstColors;
  carInst.userData.nexusMoving = false;
  root.add(carInst);
  disposables.push(carInst, carInst.material as THREE.Material);

  // =========================================================================
  // 7. 6 PARKED WIDE-BODY AIRLINERS DOCKED AT JET BRIDGES
  // =========================================================================
  const liveries: Array<[number, number]> = [
    [0xf8fafc, 0x0284c7], // Nexus Air Cyan
    [0xf8fafc, 0xdc2626], // Crimson Jet
    [0xfef3c7, 0xd97706], // Sky Gold
    [0xf8fafc, 0x0f766e], // Vietnam Emerald
    [0xe0f2fe, 0x4f46e5], // Pacific Indigo
    [0xfce7f3, 0xdb2777], // Sakura Pink
  ];
  const liveryNames = [
    'Nexus Air Cyan (Cổng A1)',
    'Crimson Jet (Cổng A2)',
    'Sky Gold (Cổng A3)',
    'Vietnam Emerald (Cổng B1)',
    'Pacific Indigo (Cổng B2)',
    'Sakura Pink (Cổng B3)',
  ];
  const parkedGates = [-63, -45, -27, 9, 27, 63];
  parkedGates.forEach((gz, i) => {
    const [bc, tc] = liveries[i % liveries.length];
    const p = createAirliner(bc, tc, 1.05, false, sharedPlaneGeos, disposables);
    p.group.position.set(250, 0.2, gz);
    p.group.rotation.y = Math.PI / 2; // nose pointing East toward runway
    p.group.userData.nexusLabel = liveryNames[i % liveryNames.length];
    p.group.userData.nexusCategory = 'plane';
    p.group.userData.nexusColor = bc;
    p.group.userData.nexusTailColor = tc;
    p.group.userData.nexusMoving = false;
    root.add(p.group);
    allStrobes.push(...p.strobes);
  });

  // =========================================================================
  // 8. 2 TAKE-OFF & LANDING AIRLINERS (Full Runway Cycle on 01L & 01R!)
  // =========================================================================
  const cyclePlanes = [
    {
      ...createAirliner(0xf8fafc, 0x00a8e8, 1.15, true, sharedPlaneGeos, disposables),
      rwyX: RWY_X_L,
      offset: 0.0,
      label: 'Chuyến bay 01L (Cất/Hạ cánh)',
      tailHex: 0x00a8e8,
    },
    {
      ...createAirliner(0xf8fafc, 0xe11d48, 1.15, true, sharedPlaneGeos, disposables),
      rwyX: RWY_X_R,
      offset: 0.5,
      label: 'Chuyến bay 01R (Cất/Hạ cánh)',
      tailHex: 0xe11d48,
    },
  ];
  cyclePlanes.forEach((cp) => {
    cp.group.userData.nexusLabel = cp.label;
    cp.group.userData.nexusCategory = 'plane';
    cp.group.userData.nexusColor = 0xf8fafc;
    cp.group.userData.nexusTailColor = cp.tailHex;
    cp.group.userData.nexusMoving = true;
    root.add(cp.group);
    allStrobes.push(...cp.strobes);
  });

  // =========================================================================
  // 9. 4 HIGH-ALTITUDE INTERNATIONAL & DOMESTIC ROUTE AIRLINERS!
  // =========================================================================
  const cruisePlanes = [
    {
      ...createAirliner(0xf8fafc, 0x0284c7, 1.18, true, sharedPlaneGeos, disposables), // HAN / NRT route
      cx: 120,
      cz: 0,
      rx: 210,
      rz: 175,
      alt: 78,
      speed: 0.14,
      phase: 0.2,
      label: 'Máy bay quốc tế HAN → NRT',
      bodyHex: 0xf8fafc,
      tailHex: 0x0284c7,
    },
    {
      ...createAirliner(0xf8fafc, 0xf59e0b, 1.12, true, sharedPlaneGeos, disposables), // SGN / SIN route
      cx: 80,
      cz: 20,
      rx: 185,
      rz: 205,
      alt: 94,
      speed: -0.11,
      phase: 2.1,
      label: 'Máy bay quốc tế SGN → SIN',
      bodyHex: 0xf8fafc,
      tailHex: 0xf59e0b,
    },
    {
      ...createAirliner(0xe0f2fe, 0x10b981, 1.1, true, sharedPlaneGeos, disposables), // DAD / ICN route
      cx: 150,
      cz: -20,
      rx: 195,
      rz: 160,
      alt: 112,
      speed: 0.095,
      phase: 4.0,
      label: 'Máy bay quốc tế DAD → ICN',
      bodyHex: 0xe0f2fe,
      tailHex: 0x10b981,
    },
    {
      ...createAirliner(0xf8fafc, 0xa855f7, 1.22, true, sharedPlaneGeos, disposables), // CDG / JFK route
      cx: 110,
      cz: 10,
      rx: 245,
      rz: 210,
      alt: 128,
      speed: -0.085,
      phase: 1.3,
      label: 'Máy bay quốc tế CDG → JFK',
      bodyHex: 0xf8fafc,
      tailHex: 0xa855f7,
    },
  ];
  cruisePlanes.forEach((cp) => {
    cp.group.userData.nexusLabel = cp.label;
    cp.group.userData.nexusCategory = 'plane';
    cp.group.userData.nexusColor = cp.bodyHex;
    cp.group.userData.nexusTailColor = cp.tailHex;
    cp.group.userData.nexusMoving = true;
    root.add(cp.group);
    allStrobes.push(...cp.strobes);
  });

  // =========================================================================
  // 10. 48 AIRPORT TRAVELERS (InstancedMesh outside T1 & T2!)
  // =========================================================================
  const paxCount = 48;
  const paxGeo = new THREE.CylinderGeometry(0.28, 0.36, 1.2, 6);
  const paxHeadGeo = new THREE.SphereGeometry(0.32, 7, 6);
  const paxBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
  const paxHeadMat = new THREE.MeshStandardMaterial({ color: 0xffdfc4, roughness: 0.65 });
  const paxBodyInst = new THREE.InstancedMesh(paxGeo, paxBodyMat, paxCount);
  const paxHeadInst = new THREE.InstancedMesh(paxHeadGeo, paxHeadMat, paxCount);
  for (let i = 0; i < paxCount; i++) {
    carColor.setHex(carPalette[i % carPalette.length]);
    paxBodyInst.setColorAt(i, carColor);
  }
  if (paxBodyInst.instanceColor) paxBodyInst.instanceColor.needsUpdate = true;
  root.add(paxBodyInst, paxHeadInst);
  disposables.push(paxGeo, paxHeadGeo, paxBodyMat, paxHeadMat, paxBodyInst, paxHeadInst);

  const animDummy = new THREE.Object3D();

  function update(_dt: number, wallElapsedSec: number) {
    // Rotate ATC radar dish & helicopter rotor
    radarPivot.rotation.y = wallElapsedSec * 1.1;
    mainRotor.rotation.y = wallElapsedSec * 16;

    // Animated runway approach rabbit lights wave
    const step = Math.floor(wallElapsedSec * 8) % 6;
    for (let i = 0; i < runwayRabbitLights.length; i++) {
      const idx = i % 6;
      runwayRabbitLights[i].scale.setScalar(idx === step ? 1.45 : 0.6);
    }

    // Blinking aviation strobes
    const strobeOn = Math.sin(wallElapsedSec * 9.5) > 0.65;
    for (let i = 0; i < allStrobes.length; i++) {
      allStrobes[i].visible = (i % 2 === 0) ? strobeOn : !strobeOn;
    }

    // Full Takeoff -> Climb -> Cruise Loop -> Approach -> Touchdown Cycle!
    for (const cp of cyclePlanes) {
      const t = ((wallElapsedSec * 0.042 + cp.offset) % 1 + 1) % 1;
      let px = cp.rwyX;
      let py = 0.25;
      let pz = 105;
      let pitch = 0;
      let yaw = Math.PI; // facing North (-Z) along runway
      let bank = 0;

      if (t < 0.22) {
        // Accelerating takeoff roll down runway (-Z)
        const u = t / 0.22;
        pz = 105 - u * u * 185;
        py = 0.25;
        pitch = u > 0.72 ? -((u - 0.72) / 0.28) * 0.22 : 0;
      } else if (t < 0.44) {
        // Dramatic climb out into sky
        const u = (t - 0.22) / 0.22;
        pz = -80 - u * 140;
        py = 0.25 + u * 66;
        pitch = -0.22 * (1 - u * 0.6);
      } else if (t < 0.72) {
        // Wide graceful sky turnaround loop overlooking the city
        const u = (t - 0.44) / 0.28;
        const a = u * Math.PI;
        px = cp.rwyX - Math.sin(a) * 140;
        pz = -220 + (1 - Math.cos(a)) * 220;
        py = 66 + Math.sin(a) * 14;
        yaw = Math.PI + a;
        bank = 0.28 * Math.sin(a);
        pitch = 0;
      } else {
        // Smooth descending final approach & flare landing
        const u = (t - 0.72) / 0.28;
        pz = 220 - u * 125;
        py = Math.max(0.25, (1 - u) * 66);
        pitch = u < 0.88 ? 0.14 : -0.05;
        yaw = Math.PI;
        bank = 0;
      }

      cp.group.position.set(px, py, pz);
      cp.group.rotation.set(pitch, yaw, bank, 'YXZ');
      if (cp.contrail) cp.contrail.visible = py > 18;
    }

    // High-altitude international & domestic route planes
    for (const cp of cruisePlanes) {
      const a = wallElapsedSec * cp.speed + cp.phase;
      const x = cp.cx + Math.cos(a) * cp.rx;
      const z = cp.cz + Math.sin(a) * cp.rz;
      const dx = -Math.sin(a) * cp.rx * cp.speed;
      const dz = Math.cos(a) * cp.rz * cp.speed;
      cp.group.position.set(x, cp.alt + Math.sin(wallElapsedSec * 0.6 + cp.phase) * 3, z);
      cp.group.rotation.set(0, Math.atan2(dx, dz), cp.speed > 0 ? -0.14 : 0.14, 'YXZ');
    }

    // Animate terminal travelers
    for (let i = 0; i < paxCount; i++) {
      const zBase = -68 + (i / paxCount) * 136;
      const xWalk = 195 + Math.sin(wallElapsedSec * 1.4 + i * 1.3) * 4.2;
      const zWalk = zBase + Math.cos(wallElapsedSec * 0.9 + i * 0.7) * 2.0;
      const bob = Math.abs(Math.sin(wallElapsedSec * 6.0 + i)) * 0.12;
      animDummy.position.set(xWalk, 0.72 + bob, zWalk);
      animDummy.scale.setScalar(1);
      animDummy.rotation.set(0, 0, 0);
      animDummy.updateMatrix();
      paxBodyInst.setMatrixAt(i, animDummy.matrix);
      animDummy.position.set(xWalk, 1.56 + bob, zWalk);
      animDummy.updateMatrix();
      paxHeadInst.setMatrixAt(i, animDummy.matrix);
    }
    paxBodyInst.instanceMatrix.needsUpdate = true;
    paxHeadInst.instanceMatrix.needsUpdate = true;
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
