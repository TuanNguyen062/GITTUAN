import * as THREE from 'three';
import { buildMetropolisDistricts } from './nexus3dMetropolisDistricts';

export interface NeighborhoodExpandMaterials {
  foliageMat: THREE.MeshStandardMaterial;
  foliageAccentMat: THREE.MeshStandardMaterial;
  snowCapMat: THREE.MeshStandardMaterial;
}

export interface NeighborhoodExpandController {
  root: THREE.Group;
  snowCaps: THREE.Mesh[];
  trees: THREE.Group[];
  update: (dt: number, wallElapsedSec: number) => void;
  dispose: () => void;
}

function createSignCanvasTex(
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
  ctx.font = 'bold 40px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 256, 56);

  ctx.fillStyle = accent;
  ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 256, 106);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStripedAwningTex(colorA: string, colorB: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createWindowBandTex(cols: number, rows: number, warmTint: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.clearRect(0, 0, 256, 256);

  const cw = 256 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const lit = ((r * 7 + k * 13) % 5) !== 0;
      ctx.fillStyle = lit
        ? warmTint
          ? '#ffe9a8'
          : '#bae6fd'
        : '#1e293b';
      ctx.fillRect(k * cw + cw * 0.18, r * rh + rh * 0.22, cw * 0.64, rh * 0.56);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildNeighborhoodExpansion(
  scene: THREE.Scene,
  mats: NeighborhoodExpandMaterials,
  isSoftwareGl: boolean
): NeighborhoodExpandController {
  const root = new THREE.Group();
  scene.add(root);

  const disposables: Array<{ dispose: () => void }> = [];
  const snowCaps: THREE.Mesh[] = [];
  const trees: THREE.Group[] = [];
  const flagCloths: THREE.Mesh[] = [];

  // Shared Geometries
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const coneGeo = new THREE.ConeGeometry(0.76, 1, 4);
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1, 6);
  const crownGeo = new THREE.DodecahedronGeometry(1, 0);
  const snowCapGeo = new THREE.SphereGeometry(0.86, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 8);
  disposables.push(boxGeo, coneGeo, trunkGeo, crownGeo, snowCapGeo, wheelGeo);

  // Shared Materials
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.92 });
  const roofTerracotta = new THREE.MeshStandardMaterial({ color: 0xb94a3e, roughness: 0.72 });
  const roofSlate = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const roofTeal = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.62 });
  const roofGold = new THREE.MeshStandardMaterial({ color: 0xc28a2e, roughness: 0.58 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.78 });
  const windowWarmMat = new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0xffca6b,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  const glassStoreMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.35,
    transparent: true,
    opacity: 0.88,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xdbe5ef, roughness: 0.75 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.85 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.9 });
  const courtMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72 });
  const metalPoleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.3 });
  const busYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const flagRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6, side: THREE.DoubleSide });

  const houseWallColors = [
    0xfef3c7, // warm cream
    0xe0f2fe, // sky pastel
    0xfce7f3, // soft blush
    0xdcfce7, // mint pastel
    0xffedd5, // peach
    0xede9fe, // lavender
    0xf8fafc, // clean white
    0xfef08a, // butter yellow
  ];
  const houseWallMats = houseWallColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: 0.04 })
  );
  const roofMats = [roofTerracotta, roofSlate, roofTeal, roofGold];

  const aptWinWarmTex = createWindowBandTex(5, 8, true);
  const aptWinCoolTex = createWindowBandTex(5, 8, false);
  const aptOverlayWarm = new THREE.MeshStandardMaterial({
    map: aptWinWarmTex,
    emissiveMap: aptWinWarmTex,
    emissive: 0xffd580,
    emissiveIntensity: 0.85,
    transparent: true,
    roughness: 0.2,
  });
  const aptOverlayCool = new THREE.MeshStandardMaterial({
    map: aptWinCoolTex,
    emissiveMap: aptWinCoolTex,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.75,
    transparent: true,
    roughness: 0.2,
  });

  const awningRedTex = createStripedAwningTex('#ef4444', '#ffffff');
  const awningGreenTex = createStripedAwningTex('#10b981', '#fef9c3');
  const awningBlueTex = createStripedAwningTex('#2563eb', '#e0f2fe');
  const awningRedMat = new THREE.MeshStandardMaterial({ map: awningRedTex, roughness: 0.55 });
  const awningGreenMat = new THREE.MeshStandardMaterial({ map: awningGreenTex, roughness: 0.55 });
  const awningBlueMat = new THREE.MeshStandardMaterial({ map: awningBlueTex, roughness: 0.55 });

  disposables.push(
    trunkMat,
    roofTerracotta,
    roofSlate,
    roofTeal,
    roofGold,
    doorMat,
    windowWarmMat,
    glassStoreMat,
    concreteMat,
    asphaltMat,
    lawnMat,
    courtMat,
    metalPoleMat,
    busYellowMat,
    wheelMat,
    whiteMat,
    flagRedMat,
    ...houseWallMats,
    aptWinWarmTex,
    aptWinCoolTex,
    aptOverlayWarm,
    aptOverlayCool,
    awningRedTex,
    awningGreenTex,
    awningBlueTex,
    awningRedMat,
    awningGreenMat,
    awningBlueMat
  );

  // Helper: Seasonal tree matching global 5-season + real-time weather engine!
  function addSeasonalTree(x: number, z: number, scale = 1, useAccent = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunkH = 2.0 * scale;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.scale.set(scale, trunkH, scale);
    trunk.position.y = trunkH / 2;
    g.add(trunk);

    const crownR = 1.45 * scale;
    const mat = useAccent ? mats.foliageAccentMat : mats.foliageMat;
    const crown = new THREE.Mesh(crownGeo, mat);
    crown.scale.set(crownR, crownR * 0.92, crownR);
    crown.position.y = trunkH + crownR * 0.62;
    g.add(crown);

    const cap = new THREE.Mesh(snowCapGeo, mats.snowCapMat);
    cap.scale.set(crownR * 0.98, crownR * 0.68, crownR * 0.98);
    cap.position.y = trunkH + crownR * 0.95;
    cap.visible = false;
    g.add(cap);
    snowCaps.push(cap);

    root.add(g);
    trees.push(g);
  }

  // Helper: Cozy residential house / townhouse with pitched roof, glowing windows, door & front yard
  function addHouse(
    x: number,
    z: number,
    rotY: number,
    w: number,
    h: number,
    d: number,
    wallIdx: number,
    roofIdx: number,
    withYard = true
  ) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    if (withYard) {
      const yard = new THREE.Mesh(boxGeo, lawnMat);
      yard.scale.set(w + 1.8, 0.08, d + 2.2);
      yard.position.set(0, 0.04, 0.35);
      g.add(yard);
    }

    const body = new THREE.Mesh(boxGeo, houseWallMats[wallIdx % houseWallMats.length]);
    body.scale.set(w, h, d);
    body.position.y = h / 2 + 0.06;
    g.add(body);

    const roofH = Math.min(2.6, h * 0.5 + 0.8);
    const roof = new THREE.Mesh(coneGeo, roofMats[roofIdx % roofMats.length]);
    roof.scale.set(Math.max(w, d) * 1.06, roofH, Math.max(w, d) * 1.06);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + roofH / 2 + 0.04;
    g.add(roof);

    // Front door
    const door = new THREE.Mesh(boxGeo, doorMat);
    door.scale.set(0.95, Math.min(1.85, h * 0.45), 0.14);
    door.position.set(0, door.scale.y / 2 + 0.06, d / 2 + 0.05);
    g.add(door);

    // Glowing front & side windows
    const winW = Math.min(1.15, w * 0.24);
    const winH = Math.min(1.1, h * 0.26);
    const rows = h >= 5.2 ? 2 : 1;
    for (let r = 0; r < rows; r++) {
      const wy = r === 0 ? Math.min(2.2, h * 0.38) : h * 0.72;
      const offsets = r === 0 ? [-w * 0.28, w * 0.28] : [-w * 0.26, 0, w * 0.26];
      for (const ox of offsets) {
        const win = new THREE.Mesh(boxGeo, windowWarmMat);
        win.scale.set(winW, winH, 0.12);
        win.position.set(ox, wy, d / 2 + 0.04);
        g.add(win);
      }
      // Back window for full 360° camera look
      const bWin = new THREE.Mesh(boxGeo, windowWarmMat);
      bWin.scale.set(w * 0.45, winH, 0.12);
      bWin.position.set(0, wy, -d / 2 - 0.04);
      g.add(bWin);
    }

    // Small snow dusting slab on front yard edge
    const roofCap = new THREE.Mesh(boxGeo, mats.snowCapMat);
    roofCap.scale.set(w * 0.9, 0.18, d * 0.9);
    roofCap.position.y = h + roofH * 0.55;
    roofCap.visible = false;
    g.add(roofCap);
    snowCaps.push(roofCap);

    root.add(g);
  }

  // Helper: Vibrant modern apartment tower with balconies & rooftop greenery
  function addApartmentTower(
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    wallIdx: number,
    warm: boolean
  ) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const base = new THREE.Mesh(boxGeo, concreteMat);
    base.scale.set(w + 1.4, 0.35, d + 1.4);
    base.position.y = 0.175;
    g.add(base);

    const tower = new THREE.Mesh(boxGeo, houseWallMats[wallIdx % houseWallMats.length]);
    tower.scale.set(w, h, d);
    tower.position.y = h / 2 + 0.35;
    g.add(tower);

    const winOverlayMat = warm ? aptOverlayWarm : aptOverlayCool;
    const fOverlay = new THREE.Mesh(boxGeo, winOverlayMat);
    fOverlay.scale.set(w + 0.08, h - 1.2, d + 0.08);
    fOverlay.position.y = h / 2 + 0.45;
    g.add(fOverlay);

    const trim = new THREE.Mesh(boxGeo, roofSlate);
    trim.scale.set(w + 0.5, 0.55, d + 0.5);
    trim.position.y = h + 0.55;
    g.add(trim);

    // Rooftop garden strip
    const roofGarden = new THREE.Mesh(boxGeo, mats.foliageMat);
    roofGarden.scale.set(w * 0.72, 0.85, d * 0.65);
    roofGarden.position.y = h + 1.1;
    g.add(roofGarden);

    root.add(g);
  }

  // Helper: Parked colorful mini car
  function addParkedCar(x: number, z: number, rotY: number, colorHex: number) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    g.rotation.y = rotY;
    g.userData.nexusVehicle = 'car';
    g.userData.nexusCategory = 'car';
    g.userData.nexusLabel = 'Ô tô khu phố';
    g.userData.nexusColor = colorHex;
    g.userData.nexusMoving = false;
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.35 });
    disposables.push(bodyMat);

    const chassis = new THREE.Mesh(boxGeo, bodyMat);
    chassis.scale.set(1.6, 0.58, 3.1);
    chassis.position.y = 0.46;
    g.add(chassis);

    const cab = new THREE.Mesh(boxGeo, glassStoreMat);
    cab.scale.set(1.38, 0.48, 1.55);
    cab.position.set(0, 0.94, -0.1);
    g.add(cab);

    const wheelCoords: Array<[number, number]> = [
      [-0.78, 0.9],
      [0.78, 0.9],
      [-0.78, -0.9],
      [0.78, -0.9],
    ];
    for (const [wx, wz] of wheelCoords) {
      const wMesh = new THREE.Mesh(wheelGeo, wheelMat);
      wMesh.rotation.z = Math.PI / 2;
      wMesh.position.set(wx, 0.24, wz);
      g.add(wMesh);
    }
    root.add(g);
  }

  // Helper: Yellow School Bus
  function addSchoolBus(x: number, z: number, rotY: number) {
    const g = new THREE.Group();
    g.position.set(x, 0.12, z);
    g.rotation.y = rotY;
    g.userData.nexusVehicle = 'bus';
    g.userData.nexusCategory = 'bus';
    g.userData.nexusLabel = 'Xe buýt học sinh';
    g.userData.nexusColor = 0xfacc15;
    g.userData.nexusMoving = false;
    const bus = new THREE.Mesh(boxGeo, busYellowMat);
    bus.scale.set(2.3, 2.0, 6.2);
    bus.position.y = 1.25;
    g.add(bus);

    const strip = new THREE.Mesh(boxGeo, glassStoreMat);
    strip.scale.set(2.36, 0.65, 5.2);
    strip.position.set(0, 1.58, 0.1);
    g.add(strip);

    for (const wx of [-1.12, 1.12]) {
      for (const wz of [1.85, -1.85]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.scale.set(1.3, 1.2, 1.3);
        w.position.set(wx, 0.34, wz);
        g.add(w);
      }
    }
    root.add(g);
  }

  // Helper: Full School Campus (U-shape building + flagpole + green yard + sports court + bus + sign!)
  function addSchoolCampus(
    x: number,
    z: number,
    rotY: number,
    title: string,
    subtitle: string,
    accentColor: string,
    wallIdx: number,
    roofIdx: number
  ) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // Campus courtyard pad
    const yard = new THREE.Mesh(boxGeo, lawnMat);
    yard.scale.set(26, 0.12, 22);
    yard.position.y = 0.06;
    g.add(yard);

    // Basketball / playground court
    const court = new THREE.Mesh(boxGeo, courtMat);
    court.scale.set(9.5, 0.14, 6.2);
    court.position.set(6.5, 0.09, 4.5);
    g.add(court);

    // Main school hall
    const main = new THREE.Mesh(boxGeo, houseWallMats[wallIdx % houseWallMats.length]);
    main.scale.set(17, 7.6, 5.8);
    main.position.set(-2, 3.85, -5.8);
    g.add(main);

    const mainRoof = new THREE.Mesh(boxGeo, roofMats[roofIdx % roofMats.length]);
    mainRoof.scale.set(18, 0.9, 6.6);
    mainRoof.position.set(-2, 8.05, -5.8);
    g.add(mainRoof);

    // Classroom wing
    const wing = new THREE.Mesh(boxGeo, houseWallMats[(wallIdx + 1) % houseWallMats.length]);
    wing.scale.set(5.4, 6.2, 11.5);
    wing.position.set(-8.2, 3.15, 1.2);
    g.add(wing);

    const wingRoof = new THREE.Mesh(boxGeo, roofMats[roofIdx % roofMats.length]);
    wingRoof.scale.set(6.2, 0.8, 12.2);
    wingRoof.position.set(-8.2, 6.6, 1.2);
    g.add(wingRoof);

    // Window strips
    for (const fy of [2.4, 5.2]) {
      const fWin = new THREE.Mesh(boxGeo, windowWarmMat);
      fWin.scale.set(15.2, 1.15, 0.16);
      fWin.position.set(-2, fy, -2.85);
      g.add(fWin);

      const wWin = new THREE.Mesh(boxGeo, windowWarmMat);
      wWin.scale.set(0.16, 1.1, 9.6);
      wWin.position.set(-5.45, fy - 0.3, 1.2);
      g.add(wWin);
    }

    // Readable Vietnamese Signboard above main entrance
    const signTex = createSignCanvasTex(title, subtitle, '#1e3a8a', '#0f172a', '#ffffff', accentColor);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    disposables.push(signTex, signMat);
    const sign = new THREE.Mesh(boxGeo, signMat);
    sign.scale.set(10.8, 2.5, 0.35);
    sign.position.set(-2, 9.8, -2.6);
    g.add(sign);

    // School flagpole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 9.5, 8), metalPoleMat);
    disposables.push(pole.geometry);
    pole.position.set(-1.5, 4.75, 4.8);
    g.add(pole);

    const clothGeo = new THREE.PlaneGeometry(2.4, 1.5, 3, 2);
    disposables.push(clothGeo);
    const cloth = new THREE.Mesh(clothGeo, flagRedMat);
    cloth.position.set(-0.3, 8.6, 4.8);
    g.add(cloth);
    flagCloths.push(cloth);

    root.add(g);

    // Park a bright yellow school bus in front
    const busOffset = new THREE.Vector3(6.5, 0, 12.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    addSchoolBus(x + busOffset.x, z + busOffset.z, rotY + Math.PI / 2);

    // Surround school with shaded seasonal trees
    const treeLocs: Array<[number, number, number]> = [
      [-11.8, -8.5, 1.2],
      [9.2, -8.8, 1.25],
      [11.8, -1.0, 1.08],
      [-11.6, 9.2, 1.1],
      [0.5, 9.4, 0.95],
    ];
    treeLocs.forEach(([tx, tz, sc], i) => {
      const p = new THREE.Vector3(tx, 0, tz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      addSeasonalTree(x + p.x, z + p.z, sc, i % 2 === 0);
    });
  }

  // Helper: Full Supermarket (glass storefront + striped awning + sign + parking lot + cars!)
  function addSupermarket(
    x: number,
    z: number,
    rotY: number,
    title: string,
    subtitle: string,
    bgA: string,
    bgB: string,
    accent: string,
    awningMat: THREE.MeshStandardMaterial
  ) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    // Paved parking lot & entry plaza
    const lot = new THREE.Mesh(boxGeo, asphaltMat);
    lot.scale.set(22, 0.1, 19);
    lot.position.set(0, 0.05, 1.5);
    g.add(lot);

    const sidewalk = new THREE.Mesh(boxGeo, concreteMat);
    sidewalk.scale.set(19, 0.14, 11.2);
    sidewalk.position.set(0, 0.07, -3.5);
    g.add(sidewalk);

    // Main supermarket box
    const body = new THREE.Mesh(boxGeo, whiteMat);
    body.scale.set(17.5, 6.2, 9.5);
    body.position.set(0, 3.2, -3.5);
    g.add(body);

    // Glass front window
    const glass = new THREE.Mesh(boxGeo, glassStoreMat);
    glass.scale.set(14.5, 3.6, 0.2);
    glass.position.set(0, 2.0, 1.32);
    g.add(glass);

    // Striped canopy awning
    const awning = new THREE.Mesh(boxGeo, awningMat);
    awning.scale.set(16.6, 0.55, 2.4);
    awning.position.set(0, 4.15, 2.1);
    g.add(awning);

    // Illuminated Vietnamese rooftop sign
    const sTex = createSignCanvasTex(title, subtitle, bgA, bgB, '#ffffff', accent);
    const sMat = new THREE.MeshBasicMaterial({ map: sTex });
    disposables.push(sTex, sMat);
    const roofSign = new THREE.Mesh(boxGeo, sMat);
    roofSign.scale.set(14.0, 2.8, 0.45);
    roofSign.position.set(0, 7.6, 1.0);
    g.add(roofSign);

    root.add(g);

    // Painted cars parked neatly outside supermarket
    const carColors = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15, 0xf8fafc, 0xa855f7];
    const carOffsets: Array<[number, number]> = [
      [-6.5, 7.2],
      [-2.2, 7.2],
      [2.2, 7.2],
      [6.5, 7.2],
    ];
    carOffsets.forEach(([cx, cz], i) => {
      const p = new THREE.Vector3(cx, 0, cz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      addParkedCar(x + p.x, z + p.z, rotY, carColors[i % carColors.length]);
    });

    // Framing plaza trees
    const treeOffsets: Array<[number, number]> = [
      [-9.8, -6.5],
      [9.8, -6.5],
      [-9.8, 8.2],
      [9.8, 8.2],
    ];
    treeOffsets.forEach(([tx, tz], i) => {
      const p = new THREE.Vector3(tx, 0, tz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      addSeasonalTree(x + p.x, z + p.z, 1.08, i % 2 === 1);
    });
  }

  // =========================================================================
  // 1. 3 FULL SCHOOLS (Distributed cleanly across open mid-ring zones)
  // =========================================================================
  addSchoolCampus(
    52,
    46,
    -Math.PI / 4,
    'TRƯỜNG TIỂU HỌC NEXUS',
    'THÂN THIỆN · SÁNG TẠO',
    '#FDE047',
    0,
    0
  );
  addSchoolCampus(
    -56,
    60,
    Math.PI / 6,
    'MẦM NON ÁNH DƯƠNG',
    'NGÔI NHÀ HẠNH PHÚC',
    '#FF9ECF',
    2,
    2
  );
  addSchoolCampus(
    -54,
    -52,
    Math.PI * 0.72,
    'TRƯỜNG QUỐC TẾ HORIZON',
    'TRÍ TUỆ · TƯƠNG LAI',
    '#7DD3FC',
    1,
    1
  );

  // =========================================================================
  // 2. 4 FULL SUPERMARKETS (Accessible from every neighborhood)
  // =========================================================================
  addSupermarket(
    36,
    60,
    Math.PI,
    'SIÊU THỊ NEXUS MART',
    'MỞ CỬA 24/7 · TƯƠI NGON',
    '#b91c1c',
    '#7f1d1d',
    '#fde047',
    awningRedMat
  );
  addSupermarket(
    -34,
    62,
    Math.PI,
    'METRO FRESH MART',
    'THỰC PHẨM SẠCH MỖI NGÀY',
    '#047857',
    '#064e3b',
    '#a7f3d0',
    awningGreenMat
  );
  addSupermarket(
    46,
    -50,
    0,
    'GREEN PLAZA MART',
    'MUA SẮM · ẨM THỰC',
    '#1d4ed8',
    '#1e3a8a',
    '#bae6fd',
    awningBlueMat
  );
  addSupermarket(
    -68,
    16,
    Math.PI / 2,
    'FAMILY MART NEXUS',
    'TIỆN LỢI NGAY GÓC PHỐ',
    '#be123c',
    '#881337',
    '#fecdd3',
    awningRedMat
  );

  // =========================================================================
  // 3. DENSE RESIDENTIAL HOUSES & TOWNHOUSES (~44 charming homes!)
  // =========================================================================
  const houseSpecs: Array<[number, number, number, number, number, number, number, number]> = [
    // South-East residential block (hero opening right side!)
    [42, 30, Math.PI, 4.6, 3.8, 4.6, 0, 0],
    [49, 30, Math.PI, 4.4, 4.6, 4.5, 1, 1],
    [56, 30, Math.PI, 4.8, 3.6, 4.6, 3, 2],
    [63, 30, Math.PI, 4.4, 4.8, 4.5, 4, 0],
    [66, 38, -Math.PI / 2, 4.8, 3.9, 4.6, 2, 3],
    [66, 46, -Math.PI / 2, 4.5, 5.1, 4.6, 5, 1],
    [66, 54, -Math.PI / 2, 4.6, 3.7, 4.6, 7, 0],
    [58, 66, Math.PI, 4.8, 4.5, 4.8, 6, 2],
    [66, 66, Math.PI, 4.6, 4.1, 4.6, 0, 3],
    [22, 54, Math.PI, 4.5, 4.2, 4.5, 4, 0],
    [22, 62, Math.PI, 4.6, 5.0, 4.4, 1, 2],
    [14, 54, 0, 4.4, 3.8, 4.5, 3, 1],
    [6, 54, 0, 4.6, 4.4, 4.6, 2, 0],
    [-2, 54, 0, 4.4, 3.9, 4.5, 5, 3],
    [-10, 54, 0, 4.6, 4.9, 4.6, 7, 1],
    [-18, 54, 0, 4.4, 4.0, 4.4, 0, 2],

    // South-West residential neighborhood (strictly inside South Ring sidewalk z < 78.8)
    [-42, 46, Math.PI, 4.6, 4.4, 4.6, 2, 0],
    [-50, 46, Math.PI, 4.8, 3.8, 4.8, 3, 2],
    [-58, 46, Math.PI, 4.4, 4.8, 4.5, 4, 1],
    [-64, 52, Math.PI / 2, 4.6, 3.9, 4.6, 7, 3],
    [-56, 71, 0, 4.8, 4.6, 4.8, 1, 0],
    [-48, 71, 0, 4.5, 4.0, 4.6, 5, 2],
    [-40, 71, 0, 4.8, 4.8, 4.6, 0, 1],
    [-32, 71, 0, 4.4, 3.8, 4.5, 6, 3],

    // North-West cozy villas near Horizon School
    [-36, -38, 0, 4.8, 4.4, 4.8, 4, 0],
    [-44, -38, 0, 4.6, 5.2, 4.6, 1, 1],
    [-52, -38, 0, 4.5, 3.9, 4.6, 3, 2],
    [-62, -38, 0, 4.6, 4.6, 4.6, 2, 3],
    [-34, -46, Math.PI / 2, 4.8, 4.0, 4.6, 5, 0],
    [-34, -54, Math.PI / 2, 4.5, 4.9, 4.6, 7, 2],
    [-34, -62, Math.PI / 2, 4.6, 3.8, 4.6, 0, 1],
    [-64, -66, 0, 4.8, 4.7, 4.6, 6, 0],

    // North-East houses near Green Plaza Mart
    [22, -48, 0, 4.6, 4.5, 4.6, 3, 0],
    [22, -56, 0, 4.6, 5.0, 4.6, 2, 2],
    [22, -64, 0, 4.5, 4.1, 4.6, 7, 1],
    [30, -66, Math.PI, 4.8, 4.7, 4.8, 0, 3],
    [38, -66, Math.PI, 4.5, 3.9, 4.6, 4, 0],
    [46, -66, Math.PI, 4.8, 4.9, 4.6, 1, 2],
    [54, -66, Math.PI, 4.5, 4.2, 4.5, 5, 1],
    [62, -66, Math.PI, 4.6, 4.6, 4.6, 6, 3],

    // Extra side homes near East & West avenues
    [62, -14, -Math.PI / 2, 4.6, 4.2, 4.6, 2, 0],
    [62, -6, -Math.PI / 2, 4.6, 5.1, 4.6, 0, 2],
    [62, 2, -Math.PI / 2, 4.5, 4.0, 4.5, 3, 1],
    [-58, -14, Math.PI / 2, 4.6, 4.5, 4.6, 7, 0],
  ];

  houseSpecs.forEach(([hx, hz, rot, w, h, d, wi, ri]) => {
    addHouse(hx, hz, rot, w, h, d, wi, ri, true);
  });

  // =========================================================================
  // 4. 12 MODERN RESIDENTIAL APARTMENT TOWERS (Dense vertical skyline!)
  // =========================================================================
  const aptSpecs: Array<[number, number, number, number, number, number, boolean]> = [
    [68, 26, 7.6, 19, 7.6, 1, true],
    [68, 40, 8.2, 24, 8.0, 6, false],
    [68, 54, 7.8, 17, 7.4, 4, true],
    [22, 69, 8.4, 21, 7.8, 0, true],
    [36, 69, 8.0, 26, 7.8, 1, false],
    [-22, 69, 8.2, 22, 7.8, 5, true],
    [-66, 38, 8.4, 23, 8.0, 3, false],
    [-66, 52, 7.8, 18, 7.6, 2, true],
    [-66, -24, 8.6, 25, 8.2, 1, false],
    [-26, -68, 8.2, 20, 7.8, 4, true],
    [12, -68, 8.6, 27, 8.2, 6, false],
    [64, -52, 8.0, 21, 7.8, 7, true],
  ];
  aptSpecs.forEach(([ax, az, w, h, d, wi, warm]) => {
    addApartmentTower(ax, az, w, h, d, wi, warm);
  });

  // =========================================================================
  // 5. LUSH GREEN PARKS & TREE-LINED BOULEVARDS (~110 seasonal trees!)
  // =========================================================================
  const treeLimit = isSoftwareGl ? 68 : 112;
  const parkAndAvenueTrees: Array<[number, number, number, boolean]> = [
    // South-Central green park lawn between Plaza & South residential block
    [-16, 46, 1.25, false],
    [-10, 46, 1.15, true],
    [-4, 46, 1.32, false],
    [2, 46, 1.18, true],
    [8, 46, 1.28, false],
    [14, 46, 1.15, true],
    [20, 46, 1.22, false],
    [26, 46, 1.16, true],
    // Tree-lined boulevard heading East toward Nexus Mart & Elementary School
    [35, 36, 1.1, false],
    [41, 36, 1.22, true],
    [47, 36, 1.15, false],
    [53, 36, 1.25, true],
    [59, 36, 1.18, false],
    // Green strip south of Nexus Mart
    [28, 69, 1.2, true],
    [34, 69, 1.3, false],
    [40, 69, 1.15, true],
    [46, 69, 1.22, false],
    [52, 69, 1.28, true],
    // Lush park west side
    [-28, 46, 1.25, false],
    [-34, 46, 1.18, true],
    [-40, 54, 1.3, false],
    [-46, 54, 1.12, true],
    [-52, 54, 1.24, false],
    [-38, 63, 1.18, true],
    [-44, 63, 1.32, false],
    [-50, 63, 1.2, true],
    // North avenue trees near Horizon School & Green Plaza Mart
    [-26, -38, 1.22, false],
    [-26, -46, 1.16, true],
    [-26, -54, 1.28, false],
    [-26, -62, 1.14, true],
    [-16, -46, 1.25, false],
    [-8, -46, 1.18, true],
    [0, -46, 1.32, false],
    [8, -46, 1.2, true],
    [16, -46, 1.28, false],
    [28, -40, 1.16, true],
    [36, -40, 1.26, false],
    [44, -40, 1.18, true],
    [52, -40, 1.28, false],
    [60, -40, 1.15, true],
    // Extra outer ring green belt around city blocks
    [76, 12, 1.35, false],
    [76, 20, 1.22, true],
    [76, 34, 1.3, false],
    [76, 48, 1.24, true],
    [76, 60, 1.28, false],
    [-76, 2, 1.32, true],
    [-76, 10, 1.18, false],
    [-76, 24, 1.28, true],
    [-76, 34, 1.22, false],
    [-76, 46, 1.3, false],
    [-76, 58, 1.24, true],
    // Cozy pocket trees tucked between neighborhood houses
    [45.5, 25.5, 0.92, true],
    [52.5, 25.5, 0.96, false],
    [59.5, 25.5, 0.92, true],
    [18, 58, 0.98, false],
    [10, 60, 1.05, true],
    [2, 60, 1.0, false],
    [-6, 60, 1.04, true],
    [-14, 60, 0.96, false],
    [60, 60, 1.0, true],
    [62, -22, 1.15, false],
    [62, -30, 1.2, true],
    [-58, -22, 1.18, true],
    [-58, -30, 1.22, false],
    [-40, -30, 1.15, false],
    [-48, -30, 1.22, true],
    [-56, -30, 1.16, false],
    // Fill extra outer green clusters
    [4, 72, 1.35, false],
    [10, 74, 1.22, true],
    [-4, 72, 1.28, true],
    [-10, 74, 1.2, false],
    [24, -74, 1.3, false],
    [32, -74, 1.22, true],
    [40, -74, 1.28, false],
    [48, -74, 1.2, true],
    [56, -74, 1.3, false],
    [-36, -72, 1.26, true],
    [-44, -72, 1.2, false],
    [-52, -72, 1.28, true],
    [-60, -74, 1.22, false],
    [-2, -62, 1.25, false],
    [4, -62, 1.18, true],
    [10, -62, 1.26, false],
    [-8, -62, 1.2, true],
    [-14, -62, 1.24, false],
    [68, -26, 1.25, true],
    [68, -36, 1.2, false],
    [68, 12, 1.28, false],
    [68, 20, 1.18, true],
    [-28, 36, 1.05, true],
    [32, 22, 1.02, false],
    [38, 22, 1.08, true],
    [44, 22, 1.04, false],
    [50, 22, 1.1, true],
    [56, 22, 1.02, false],
  ];

  parkAndAvenueTrees.slice(0, treeLimit).forEach(([tx, tz, sc, acc]) => {
    addSeasonalTree(tx, tz, sc, acc);
  });

  // Mount the bustling outer-ring metropolis districts (Cinema, Ferris Wheel Park,
  // Stadium, Hospital, Grand Mall, Outdoor Cafés, EV & Fire Stations, Skyscrapers,
  // 24 Moving Vehicles & 144 Dense Animated Residents!)
  const metropolis = buildMetropolisDistricts(mats);
  root.add(metropolis.root);
  snowCaps.push(...metropolis.snowCaps);

  function update(dt: number, wallElapsedSec: number) {
    // Gentle breeze sway on school flags
    for (let i = 0; i < flagCloths.length; i++) {
      const cloth = flagCloths[i];
      cloth.rotation.y = Math.sin(wallElapsedSec * 3.1 + i * 1.4) * 0.22;
    }
    // Gentle breeze sway on neighborhood trees
    for (let i = 0; i < trees.length; i++) {
      trees[i].rotation.z = Math.sin(wallElapsedSec * 1.25 + i * 0.6) * 0.024;
    }
    metropolis.update(dt, wallElapsedSec);
  }

  function dispose() {
    metropolis.dispose();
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
