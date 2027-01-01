import * as THREE from 'three';
import { createPerson, type LastBusPersonGroup } from './nexusLastBusCharacters';

export const LAST_BUS_DURATION_SEC = 60;

export interface LastBusSceneInfo {
  sceneNumber: number;
  title: string;
  startSec: number;
  endSec: number;
  summary: string;
}

export const LAST_BUS_SCENES: LastBusSceneInfo[] = [
  {
    sceneNumber: 1,
    title: 'Đêm vắng tại trạm chờ',
    startSec: 0,
    endSec: 10,
    summary: 'Một nam thanh niên đứng chờ xe buýt trên khu phố về đêm.',
  },
  {
    sceneNumber: 2,
    title: 'Chuyến xe trong sương mù',
    startSec: 10,
    endSec: 20,
    summary: 'Một chiếc xe buýt cũ xuất hiện trong làn sương mù dày đặc.',
  },
  {
    sceneNumber: 3,
    title: 'Những hành khách im lặng',
    startSec: 20,
    endSec: 30,
    summary: 'Nhân vật bước lên xe, nhìn thấy những hành khách đang ngồi bất động.',
  },
  {
    sceneNumber: 4,
    title: 'Cuộc đối thoại bí ẩn',
    startSec: 30,
    endSec: 40,
    summary: 'Nhân vật hỏi bác tài về điểm đến của chuyến xe cuối cùng.',
  },
  {
    sceneNumber: 5,
    title: 'Đèn tắt & sự biến mất',
    startSec: 40,
    endSec: 50,
    summary: 'Đèn trong xe vụt tắt; khi sáng lại, tất cả hành khách đã biến mất.',
  },
  {
    sceneNumber: 6,
    title: 'Tấm vé 30 năm trước',
    startSec: 50,
    endSec: 60,
    summary: 'Nhân vật tỉnh lại tại trạm chờ, tay cầm tấm vé từ năm 1996.',
  },
];

export interface LastBusSubtitleCue {
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
}

export const LAST_BUS_SUBTITLES: LastBusSubtitleCue[] = [
  {
    startSec: 1.0,
    endSec: 6.5,
    speaker: 'LỜI DẪN',
    text: 'Nửa đêm trên con phố quen, sương mù phủ kín từng ánh đèn đường.',
  },
  {
    startSec: 11.2,
    endSec: 17.5,
    speaker: 'LỜI DẪN',
    text: 'Từ phía cuối con đường, một chuyến xe buýt cũ lặng lẽ lướt ra...',
  },
  {
    startSec: 23.0,
    endSec: 28.8,
    speaker: 'LỜI DẪN',
    text: 'Trên xe, tất cả hành khách đều cúi đầu im lặng không một tiếng động.',
  },
  {
    startSec: 30.8,
    endSec: 34.8,
    speaker: 'MINH',
    text: 'Bác tài ơi, xe này đi đâu vậy?',
  },
  {
    startSec: 35.4,
    endSec: 39.6,
    speaker: 'TÀI XẾ',
    text: 'Về nơi mà chúng ta đã từng sống.',
  },
  {
    startSec: 46.0,
    endSec: 49.6,
    speaker: 'LỜI DẪN',
    text: 'Không còn ai cả... Chuyến xe hoàn toàn trống rỗng.',
  },
  {
    startSec: 52.0,
    endSec: 58.6,
    speaker: 'LỜI DẪN',
    text: 'Ngày 14 tháng 8 năm 1996... Chuyến xe ấy đã ngừng chạy từ 30 năm trước.',
  },
];

export interface LastBusFilmController {
  setActive: (active: boolean) => void;
  update: (filmTimeSec: number, wallElapsedSec: number) => void;
  getCameraPose: (
    filmTimeSec: number,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3
  ) => void;
  getBlackoutOpacity: (filmTimeSec: number) => number;
  getFlashOpacity: (filmTimeSec: number) => number;
  dispose: () => void;
}

function makeSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  fgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 56);
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Builds the "Chuyến xe buýt cuối cùng" (60s) 3D horror short film set
 * directly on the REAL South Ring Boulevard sidewalk & roadway of the existing city
 * without altering any building, road, or neighborhood.
 */
export function buildLastBusFilmSet(scene: THREE.Scene): LastBusFilmController {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const localDisposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    localDisposables.push(item);
    return item;
  };

  // Real South Ring Boulevard coordinates (matches nexus3dCrowdSystem.ts)
  const SHELTER_X = -8;
  const SHELTER_Z = 77.6;
  const SIDEWALK_Y = 0.16;
  const BUS_LANE_Z = 83.2;

  // -------------------------------------------------------------------------
  // 1. Vintage Foggy Bus Stop Shelter on real inner sidewalk (z = 77.6, y = 0.16)
  // -------------------------------------------------------------------------
  const shelterGroup = new THREE.Group();
  shelterGroup.position.set(SHELTER_X, SIDEWALK_Y, SHELTER_Z);
  root.add(shelterGroup);

  const steelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x26323a, roughness: 0.65, metalness: 0.45 })
  );
  const woodMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.85, metalness: 0.05 })
  );
  const shelterGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7fb4c4,
      transparent: true,
      opacity: 0.28,
      roughness: 0.18,
      metalness: 0.4,
      side: THREE.DoubleSide,
    })
  );
  const shelterLampMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdffbff,
      emissive: 0x67e8f9,
      emissiveIntensity: 2.1,
      roughness: 0.2,
    })
  );

  // 4 pillars
  const pillarGeo = track(new THREE.BoxGeometry(0.14, 2.75, 0.14));
  [
    [-2.4, 1.375, -0.95],
    [2.4, 1.375, -0.95],
    [-2.4, 1.375, 0.85],
    [2.4, 1.375, 0.85],
  ].forEach(([px, py, pz]) => {
    const p = new THREE.Mesh(pillarGeo, steelMat);
    p.position.set(px, py, pz);
    p.castShadow = true;
    p.receiveShadow = true;
    shelterGroup.add(p);
  });

  // Roof canopy
  const roof = new THREE.Mesh(track(new THREE.BoxGeometry(5.4, 0.16, 2.35)), steelMat);
  roof.position.set(0, 2.78, -0.05);
  roof.castShadow = true;
  shelterGroup.add(roof);

  // Glass back & side panels
  const backPanel = new THREE.Mesh(track(new THREE.BoxGeometry(4.7, 2.25, 0.06)), shelterGlassMat);
  backPanel.position.set(0, 1.25, -0.95);
  shelterGroup.add(backPanel);

  const sidePanelGeo = track(new THREE.BoxGeometry(0.06, 2.25, 1.72));
  [-2.4, 2.4].forEach((sx) => {
    const sp = new THREE.Mesh(sidePanelGeo, shelterGlassMat);
    sp.position.set(sx, 1.25, -0.05);
    shelterGroup.add(sp);
  });

  // Wooden bench
  const benchSeat = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.09, 0.48)), woodMat);
  benchSeat.position.set(0, 0.48, -0.58);
  benchSeat.castShadow = true;
  shelterGroup.add(benchSeat);
  [-1.2, 1.2].forEach((bx) => {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.46, 0.42)), steelMat);
    leg.position.set(bx, 0.23, -0.58);
    shelterGroup.add(leg);
  });

  // Overhead fluorescent canopy light + cyan pool light
  const canopyTube = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.06, 0.16)), shelterLampMat);
  canopyTube.position.set(0, 2.68, -0.05);
  shelterGroup.add(canopyTube);

  const shelterLight = new THREE.PointLight(0x8ee8f5, 6.2, 14, 1.6);
  shelterLight.position.set(0, 2.55, 0.3);
  shelterGroup.add(shelterLight);

  // Route sign pole ("TRẠM XE BUÝT · TUYẾN 09")
  const signPole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.055, 3.0, 12)),
    steelMat
  );
  signPole.position.set(3.2, 1.5, 0.95);
  shelterGroup.add(signPole);

  const busStopTex = track(
    makeSignTexture('TUYẾN 09', 'CHUYẾN CUỐI · BẾN CŨ', '#0c2331', '#e0f2fe', '#38bdf8')
  );
  const signBoard = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.15, 0.42, 0.06)),
    track(
      new THREE.MeshStandardMaterial({
        map: busStopTex,
        emissiveMap: busStopTex,
        emissive: new THREE.Color(0x52c4e2),
        emissiveIntensity: 0.45,
        roughness: 0.4,
      })
    )
  );
  signBoard.position.set(3.2, 2.65, 0.95);
  shelterGroup.add(signBoard);

  // -------------------------------------------------------------------------
  // 2. Two Atmospheric Streetlamps with volumetric teal cones
  // -------------------------------------------------------------------------
  const lampConeGeo = track(new THREE.ConeGeometry(3.8, 6.2, 20, 1, true));
  const lampConeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x6ce5f2,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const lampBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6fcff,
      emissive: 0x67e8f9,
      emissiveIntensity: 2.5,
    })
  );
  const lampPoleGeo = track(new THREE.CylinderGeometry(0.08, 0.11, 6.1, 10));

  [SHELTER_X - 7.8, SHELTER_X + 8.4].forEach((lx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, SIDEWALK_Y, 79.0);
    const pole = new THREE.Mesh(lampPoleGeo, steelMat);
    pole.position.y = 3.05;
    lg.add(pole);
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.12, 1.8)), steelMat);
    arm.position.set(0, 6.05, 0.85);
    lg.add(arm);
    const bulb = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.12, 0.28)), lampBulbMat);
    bulb.position.set(0, 5.95, 1.55);
    lg.add(bulb);
    const cone = new THREE.Mesh(lampConeGeo, lampConeMat);
    cone.position.set(0, 2.85, 1.55);
    lg.add(cone);
    const pl = new THREE.PointLight(0x83e8f2, 10.5, 22, 1.4);
    pl.position.set(0, 5.4, 1.55);
    lg.add(pl);
    root.add(lg);
  });

  // -------------------------------------------------------------------------
  // 3. Vintage Teal-Blue City Bus (inspired by attached reference images)
  //    Local coords: length along X (+X = front, -X = rear), width along Z (+Z = door side)
  //    Placed in world with rotation.y = Math.PI so it drives -X & door opens onto sidewalk (-Z)!
  // -------------------------------------------------------------------------
  const busGroup = new THREE.Group();
  busGroup.position.set(54, 0, BUS_LANE_Z);
  busGroup.rotation.y = Math.PI;
  root.add(busGroup);

  const busBodyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e5368, roughness: 0.72, metalness: 0.25 })
  );
  const busTrimMat = track(
    new THREE.MeshStandardMaterial({ color: 0x163847, roughness: 0.8, metalness: 0.2 })
  );
  const busChromeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8b98a2, roughness: 0.42, metalness: 0.72 })
  );
  const busInteriorMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e2c33, roughness: 0.88 })
  );
  const busFloorMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1b2b2b, roughness: 0.55, metalness: 0.2 })
  );
  const seatMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2f5355, roughness: 0.82 })
  );
  const windowGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x99d1dc,
      transparent: true,
      opacity: 0.22,
      roughness: 0.14,
      metalness: 0.35,
      side: THREE.DoubleSide,
    })
  );
  const headlightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffc66d,
      emissiveIntensity: 3.0,
    })
  );
  const cabinTubeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdff8f5,
      emissive: 0x79e2d8,
      emissiveIntensity: 1.4,
    })
  );
  const redSconceMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff7088,
      emissive: 0xff1e42,
      emissiveIntensity: 1.8,
    })
  );
  const tireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.92 })
  );

  // Chassis & interior floor
  const floorMesh = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 0.22, 2.72)), busFloorMat);
  floorMesh.position.set(0, 0.62, 0);
  floorMesh.receiveShadow = true;
  busGroup.add(floorMesh);

  // Lower skirt walls (front, rear, left, right minus doorway gap)
  const frontLower = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 1.05, 2.76)), busBodyMat);
  frontLower.position.set(5.28, 1.24, 0);
  busGroup.add(frontLower);

  // Classic front radiator grille + bumper
  const grille = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.72, 1.05)), busChromeMat);
  grille.position.set(5.4, 1.15, 0);
  busGroup.add(grille);
  const bumper = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.2, 2.86)), busChromeMat);
  bumper.position.set(5.42, 0.68, 0);
  busGroup.add(bumper);

  // Rear wall
  const rearWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 2.48, 2.76)), busBodyMat);
  rearWall.position.set(-5.25, 1.92, 0);
  busGroup.add(rearWall);

  // Left wall (driver side, -Z) lower & upper frame + pillars
  const leftLower = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 0.98, 0.16)), busBodyMat);
  leftLower.position.set(0, 1.2, -1.33);
  busGroup.add(leftLower);
  const leftUpper = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 0.28, 0.16)), busTrimMat);
  leftUpper.position.set(0, 2.98, -1.33);
  busGroup.add(leftUpper);
  const leftGlass = new THREE.Mesh(track(new THREE.BoxGeometry(10.1, 1.16, 0.05)), windowGlassMat);
  leftGlass.position.set(0, 2.26, -1.32);
  busGroup.add(leftGlass);

  // Right wall (door side, +Z) with doorway cutout at x = 2.6..4.1
  const rightLowerRear = new THREE.Mesh(track(new THREE.BoxGeometry(7.7, 0.98, 0.16)), busBodyMat);
  rightLowerRear.position.set(-1.45, 1.2, 1.33);
  busGroup.add(rightLowerRear);
  const rightLowerFront = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.98, 0.16)), busBodyMat);
  rightLowerFront.position.set(4.78, 1.2, 1.33);
  busGroup.add(rightLowerFront);
  const rightUpper = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 0.28, 0.16)), busTrimMat);
  rightUpper.position.set(0, 2.98, 1.33);
  busGroup.add(rightUpper);
  const rightGlassRear = new THREE.Mesh(track(new THREE.BoxGeometry(7.4, 1.16, 0.05)), windowGlassMat);
  rightGlassRear.position.set(-1.45, 2.26, 1.32);
  busGroup.add(rightGlassRear);

  // Window mullions along both sides
  const pillarGeoBus = track(new THREE.BoxGeometry(0.14, 1.28, 0.17));
  [-4.9, -3.2, -1.5, 0.2, 1.9, 2.55, 4.2, 5.2].forEach((px) => {
    const lp = new THREE.Mesh(pillarGeoBus, busTrimMat);
    lp.position.set(px, 2.26, -1.33);
    busGroup.add(lp);
    if (px !== 3.4) {
      const rp = new THREE.Mesh(pillarGeoBus, busTrimMat);
      rp.position.set(px, 2.26, 1.33);
      busGroup.add(rp);
    }
  });

  // Sliding passenger folding door (+Z at x = 2.6..4.15)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(3.38, 1.78, 1.35);
  const doorLeafL = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 2.18, 0.08)), busTrimMat);
  doorLeafL.position.set(-0.38, 0, 0);
  const doorLeafR = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 2.18, 0.08)), busTrimMat);
  doorLeafR.position.set(0.38, 0, 0);
  const doorGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.95, 0.09)), windowGlassMat);
  doorGlass.position.set(0, 0.45, 0);
  doorLeafL.add(doorGlass.clone());
  doorLeafR.add(doorGlass);
  doorPivot.add(doorLeafL);
  doorPivot.add(doorLeafR);
  busGroup.add(doorPivot);

  // Rounded vintage roof + destination header sign ("09 · BẾN CŨ")
  const roofShell = new THREE.Mesh(track(new THREE.BoxGeometry(10.75, 0.22, 2.86)), busTrimMat);
  roofShell.position.set(0, 3.16, 0);
  busGroup.add(roofShell);
  const roofCrown = new THREE.Mesh(track(new THREE.BoxGeometry(10.1, 0.16, 2.2)), busBodyMat);
  roofCrown.position.set(0, 3.31, 0);
  busGroup.add(roofCrown);

  const destTex = track(
    makeSignTexture('09 · CHUYẾN CUỐI', 'BẾN CŨ 1996', '#0c1218', '#fde68a', '#f59e0b')
  );
  const destBoard = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.12, 0.34, 1.65)),
    track(
      new THREE.MeshStandardMaterial({
        map: destTex,
        emissiveMap: destTex,
        emissive: new THREE.Color(0xfbbf24),
        emissiveIntensity: 0.75,
      })
    )
  );
  destBoard.position.set(5.38, 2.98, 0);
  busGroup.add(destBoard);

  // Front windshield glass
  const windshield = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.18, 2.48)), windowGlassMat);
  windshield.position.set(5.32, 2.28, 0);
  busGroup.add(windshield);
  const wsDivider = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.24, 0.08)), busTrimMat);
  wsDivider.position.set(5.34, 2.28, 0);
  busGroup.add(wsDivider);

  // Warm amber round headlights + volumetric fog beams!
  const beamGeo = track(new THREE.ConeGeometry(2.8, 16, 20, 1, true));
  beamGeo.rotateZ(Math.PI / 2);
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffd584,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const hlGeo = track(new THREE.SphereGeometry(0.18, 14, 12));
  [-0.95, 0.95].forEach((hz) => {
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(5.38, 1.05, hz);
    busGroup.add(hl);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(13.2, 1.0, hz);
    busGroup.add(beam);
  });
  const headlightSpot = new THREE.SpotLight(0xffd284, 34, 48, 0.56, 0.65, 1.2);
  headlightSpot.position.set(5.45, 1.15, 0);
  headlightSpot.target.position.set(18, 0.2, 0);
  busGroup.add(headlightSpot);
  busGroup.add(headlightSpot.target);

  // Red taillights
  const tlMat = track(
    new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xdc2626, emissiveIntensity: 2.2 })
  );
  [-0.95, 0.95].forEach((tz) => {
    const tl = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.18, 0.34)), tlMat);
    tl.position.set(-5.36, 1.02, tz);
    busGroup.add(tl);
  });

  // 4 rotating wheels
  const wheelGeo = track(new THREE.CylinderGeometry(0.54, 0.54, 0.34, 20));
  wheelGeo.rotateX(Math.PI / 2);
  const wheels: THREE.Mesh[] = [];
  [
    [3.15, 0.54, 1.28],
    [3.15, 0.54, -1.28],
    [-3.15, 0.54, 1.28],
    [-3.15, 0.54, -1.28],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, wy, wz);
    w.castShadow = true;
    busGroup.add(w);
    wheels.push(w);
  });

  // Dashboard & steering wheel
  const dash = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.72, 2.48)), busInteriorMat);
  dash.position.set(4.88, 1.1, 0);
  busGroup.add(dash);

  const steerWheel = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.24, 0.032, 8, 18)),
    tireMat
  );
  steerWheel.position.set(4.52, 1.62, -0.78);
  steerWheel.rotation.y = Math.PI / 2;
  steerWheel.rotation.x = 0.55;
  busGroup.add(steerWheel);

  // Driver seat + 6 passenger seats in 2 eerie symmetrical rows
  const makeBusSeat = (sx: number, sz: number) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0.73, sz);
    const cushion = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.14, 0.62)), seatMat);
    cushion.position.y = 0.36;
    const backrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.78, 0.62)), seatMat);
    backrest.position.set(-0.26, 0.72, 0);
    const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.36, 0.12)), steelMat);
    ped.position.y = 0.18;
    sg.add(cushion, backrest, ped);
    busGroup.add(sg);
  };
  makeBusSeat(4.02, -0.78); // Driver seat
  const passengerSeats: Array<[number, number]> = [
    [0.9, -0.82],
    [0.9, 0.82],
    [-1.1, -0.82],
    [-1.1, 0.82],
    [-3.1, -0.82],
    [-3.1, 0.82],
  ];
  passengerSeats.forEach(([sx, sz]) => makeBusSeat(sx, sz));

  // Interior overhead fluorescent strips + dim red emergency wall sconces (matches image_501c92c7.png!)
  const cabinTubeMeshes: THREE.Mesh[] = [];
  [2.5, 0.0, -2.6].forEach((tx) => {
    const strip = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.06, 0.22)), cabinTubeMat);
    strip.position.set(tx, 3.01, 0);
    busGroup.add(strip);
    cabinTubeMeshes.push(strip);
  });
  const redSconceMeshes: THREE.Mesh[] = [];
  const sconceGeo = track(new THREE.BoxGeometry(0.28, 0.12, 0.06));
  [1.4, -0.8, -3.0].forEach((sx) => {
    [-1.24, 1.24].forEach((sz) => {
      const sc = new THREE.Mesh(sconceGeo, redSconceMat);
      sc.position.set(sx, 2.58, sz);
      busGroup.add(sc);
      redSconceMeshes.push(sc);
    });
  });

  const cabinLightFront = new THREE.PointLight(0x8ae8dc, 4.8, 9, 1.4);
  cabinLightFront.position.set(3.2, 2.75, 0);
  busGroup.add(cabinLightFront);

  const cabinLightRear = new THREE.PointLight(0x74d8cc, 4.2, 10, 1.4);
  cabinLightRear.position.set(-1.5, 2.75, 0);
  busGroup.add(cabinLightRear);

  const cabinRedGlow = new THREE.PointLight(0xff2e4c, 1.8, 9, 1.5);
  cabinRedGlow.position.set(-0.8, 2.3, 0);
  busGroup.add(cabinRedGlow);

  // -------------------------------------------------------------------------
  // 4. Consistent 3D Cast (User's exact createPerson() blueprint!)
  // -------------------------------------------------------------------------
  const mainCharacter: LastBusPersonGroup = createPerson({
    skinColor: 0xd9a780,
    shirtColor: 0x355d85,
    pantsColor: 0x222222,
    hairColor: 0x1a1614,
    scale: 1,
    addTicket: true,
  });
  root.add(mainCharacter);

  const driver: LastBusPersonGroup = createPerson({
    skinColor: 0xc2987e,
    shirtColor: 0x37474f,
    pantsColor: 0x252525,
    hairColor: 0x38322e,
    scale: 1,
  });
  driver.position.set(4.02, 0.72, -0.78);
  driver.rotation.y = Math.PI / 2;
  busGroup.add(driver);

  // 6 silent ghostly passengers seated rigidly (pale desaturated tones — eerie, NO blood/gore!)
  const passengerPalettes = [
    { skinColor: 0xc8c7c2, shirtColor: 0x4b5563, pantsColor: 0x27272a, hairColor: 0x1f1f21 },
    { skinColor: 0xbcbab5, shirtColor: 0x6b7280, pantsColor: 0x2e3138, hairColor: 0x3a322d },
    { skinColor: 0xc5c3be, shirtColor: 0x52525b, pantsColor: 0x1f2937, hairColor: 0x171717 },
    { skinColor: 0xbebcb6, shirtColor: 0x5b6472, pantsColor: 0x23272f, hairColor: 0x292524 },
    { skinColor: 0xcac8c3, shirtColor: 0x475569, pantsColor: 0x1e242e, hairColor: 0x332c28 },
    { skinColor: 0xb7b5b0, shirtColor: 0x64686d, pantsColor: 0x262626, hairColor: 0x18181b },
  ];
  const passengers: LastBusPersonGroup[] = passengerPalettes.map((pal, i) => {
    const [sx, sz] = passengerSeats[i];
    const p = createPerson({ ...pal, scale: 0.94 });
    p.position.set(sx, 0.72, sz);
    p.rotation.y = Math.PI / 2;
    busGroup.add(p);
    return p;
  });

  // Helper to compute flicker/blackout multiplier inside bus cabin
  function getCabinLightFactor(t: number): number {
    if (t < 40) return 1.0;
    if (t < 42.4) {
      // Unsteady electrical flicker warning
      const flick = Math.sin(t * 48) * Math.sin(t * 17);
      return flick > 0.25 ? 0.15 : 1.0;
    }
    if (t < 45.6) {
      // Total blackout!
      return 0.0;
    }
    if (t < 47.0) {
      // Stuttering weak recovery
      return Math.sin(t * 36) > 0.1 ? 0.72 : 0.12;
    }
    return 0.78;
  }

  function update(filmTimeSec: number, wallElapsedSec: number) {
    const t = Math.max(0, Math.min(LAST_BUS_DURATION_SEC, filmTimeSec));

    // Subtle shelter light flicker during eerie scenes
    const shelterFlicker =
      t >= 50 && t < 53 ? (Math.sin(t * 28) > -0.3 ? 1.0 : 0.35) : 0.92 + Math.sin(wallElapsedSec * 3.2) * 0.08;
    shelterLight.intensity = 6.2 * shelterFlicker;
    shelterLampMat.emissiveIntensity = 2.0 * shelterFlicker;

    // Bus visibility (present Scenes 2–5, vanished in Scene 6!)
    const showBus = t >= 9.0 && t < 50.2;
    busGroup.visible = showBus;

    // Bus position & wheel spin along westbound South Ring Boulevard (z = 83.2)
    let busX = 54;
    if (t < 10) {
      busX = 58;
    } else if (t < 19.2) {
      const k = smoothstep(10, 19.2, t);
      busX = 58 - k * 66; // +58 -> -8 (aligned right at shelter x = -8!)
    } else {
      busX = -8;
    }
    busGroup.position.set(busX, 0, BUS_LANE_Z);

    const wheelRot = (58 - busX) / 0.54;
    wheels.forEach((w) => {
      w.rotation.y = 0;
      w.rotation.z = wheelRot;
    });

    // Folding passenger door opens at t = 19.2..20.4s
    const doorOpen = smoothstep(19.2, 20.5, t) * (1 - smoothstep(24.0, 25.0, t));
    doorLeafL.position.x = -0.38 - doorOpen * 0.56;
    doorLeafR.position.x = 0.38 + doorOpen * 0.56;

    // Cabin light blackout & passenger disappearance at t = 43.2s!
    const cabLight = getCabinLightFactor(t);
    cabinLightFront.intensity = 5.2 * cabLight;
    cabinLightRear.intensity = 4.6 * cabLight;
    cabinRedGlow.intensity = 2.2 * cabLight;
    cabinTubeMat.emissiveIntensity = 1.45 * cabLight;
    redSconceMat.emissiveIntensity = 1.85 * cabLight;
    cabinTubeMeshes.forEach((m) => {
      m.visible = cabLight > 0.04;
    });
    redSconceMeshes.forEach((m) => {
      m.visible = cabLight > 0.04;
    });

    const vanished = t >= 43.5;
    driver.visible = !vanished;
    passengers.forEach((p) => {
      p.visible = !vanished;
    });

    // Animate driver & silent passengers
    if (driver.visible) {
      const driverSpeaking = t >= 35.4 && t < 39.6;
      const turnToMain = smoothstep(34.5, 36.0, t) * (1 - smoothstep(39.4, 41.0, t));
      driver.userData.animate(wallElapsedSec, {
        driving: true,
        speaking: driverSpeaking,
        headYaw: -turnToMain * 0.85,
        headPitch: 0.04,
      });
    }
    passengers.forEach((p, idx) => {
      if (!p.visible) return;
      p.userData.animate(wallElapsedSec + idx * 0.4, {
        sitting: true,
        headPitch: idx % 2 === 0 ? 0.16 : 0.11,
        headYaw: idx % 3 === 0 ? 0.06 : -0.05,
      });
    });

    // Attach mainCharacter inside bus during Scenes 3–5, back at shelter for Scenes 1–2 & 6
    const insideBus = t >= 23.2 && t < 50.2;
    if (insideBus) {
      if (mainCharacter.parent !== busGroup) {
        busGroup.add(mainCharacter);
      }
      // Standing in front aisle near driver cab (local x = 2.55 -> slightly toward cabin)
      const aisleStep = smoothstep(23.2, 26.2, t);
      const localX = 3.25 - aisleStep * 1.1; // walks gently from doorway into aisle
      const walkingAisle = t >= 23.2 && t < 26.2;
      mainCharacter.position.set(localX, 0.72, 0.12);

      // Turn face: backward toward passengers in Scene 3, forward toward driver in Scene 4, left/right panicky in Scene 5
      if (t < 30) {
        mainCharacter.rotation.y = -Math.PI / 2; // looking back at silent passengers
      } else if (t < 40) {
        mainCharacter.rotation.y = Math.PI / 2 + 0.25; // facing driver seat
      } else {
        mainCharacter.rotation.y = -Math.PI / 2 + Math.sin(t * 2.1) * 0.55; // looking around empty bus
      }

      const mainSpeaking = t >= 30.8 && t < 34.8;
      mainCharacter.userData.animate(wallElapsedSec, {
        walking: walkingAisle,
        speaking: mainSpeaking,
        holdingTicket: false,
        headYaw: t >= 45.6 ? Math.sin(t * 3.0) * 0.35 : 0,
      });
    } else {
      if (mainCharacter.parent !== root) {
        root.add(mainCharacter);
      }

      if (t < 20.4) {
        // Scene 1 & 2: Waiting at bus stop shelter
        mainCharacter.position.set(SHELTER_X, SIDEWALK_Y, SHELTER_Z + 0.55);
        const turnToBus = smoothstep(10.5, 13.5, t);
        mainCharacter.rotation.y = turnToBus * 0.88; // turns east watching bus emerge from fog
        mainCharacter.userData.animate(wallElapsedSec, {
          walking: false,
          speaking: false,
          holdingTicket: false,
          headYaw: Math.sin(wallElapsedSec * 0.65) * 0.16,
        });
      } else if (t < 23.2) {
        // Scene 3 start: Walks from shelter toward the open bus door (-11.38, 81.85)
        const k = smoothstep(20.4, 23.2, t);
        const mx = SHELTER_X + (-11.38 - SHELTER_X) * k;
        const mz = SHELTER_Z + 0.55 + (81.85 - (SHELTER_Z + 0.55)) * k;
        const stepUp = smoothstep(22.4, 23.2, t) * 0.48;
        mainCharacter.position.set(mx, SIDEWALK_Y + stepUp, mz);
        mainCharacter.rotation.y = Math.atan2(-11.38 - SHELTER_X, 81.85 - (SHELTER_Z + 0.55));
        mainCharacter.userData.animate(wallElapsedSec, {
          walking: t < 22.4,
          boarding: t >= 22.4,
          holdingTicket: false,
        });
      } else {
        // Scene 6 (50–60s): Back alone at the shelter holding the 1996 vintage bus ticket!
        mainCharacter.position.set(SHELTER_X, SIDEWALK_Y, SHELTER_Z + 0.55);
        mainCharacter.rotation.y = 0.25;
        mainCharacter.userData.animate(wallElapsedSec, {
          walking: false,
          speaking: false,
          holdingTicket: true,
          headPitch: 0.26,
          headYaw: -0.15,
        });
      }
    }
  }

  function getCameraPose(
    filmTimeSec: number,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3
  ) {
    const t = Math.max(0, Math.min(LAST_BUS_DURATION_SEC, filmTimeSec));

    if (t < 10) {
      // Scene 1: Slow eerie push toward lone young man waiting at foggy bus shelter
      const k = smoothstep(0, 10, t);
      outPos.set(
        SHELTER_X - 9.5 + k * 5.2,
        3.6 - k * 1.4,
        SHELTER_Z + 11.5 - k * 3.8
      );
      outTarget.set(SHELTER_X + 0.4, 1.55, SHELTER_Z + 0.4);
    } else if (t < 20) {
      // Scene 2: Low road shot watching headlights emerge from thick fog & arrive at shelter
      const k = smoothstep(10, 20, t);
      outPos.set(
        SHELTER_X - 8.5 + k * 2.5,
        1.75 + k * 0.35,
        BUS_LANE_Z + 4.8 - k * 1.2
      );
      const busFocusX = t < 19.2 ? 58 - smoothstep(10, 19.2, t) * 66 : SHELTER_X;
      outTarget.set(busFocusX * 0.72 + SHELTER_X * 0.28, 1.45, BUS_LANE_Z);
    } else if (t < 23.2) {
      // Scene 3a: Protagonist walks across curb & steps onto bus
      outPos.set(SHELTER_X - 7.8, 2.0, SHELTER_Z + 2.8);
      outTarget.set(-10.0, 1.45, 80.5);
    } else if (t < 30) {
      // Scene 3b: INSIDE bus looking down the eerie dim aisle past Minh at the 6 silent passengers
      const k = smoothstep(23.2, 30, t);
      outPos.set(-11.4 + k * 0.65, 2.25, BUS_LANE_Z - 0.15);
      outTarget.set(-5.0, 1.65, BUS_LANE_Z);
    } else if (t < 40) {
      // Scene 4: Over-the-shoulder two-shot between Minh & Driver
      if (t < 35.0) {
        outPos.set(-11.45, 2.18, BUS_LANE_Z - 0.55);
        outTarget.set(-10.1, 2.15, BUS_LANE_Z - 0.05);
      } else {
        outPos.set(-10.2, 2.18, BUS_LANE_Z + 0.45);
        outTarget.set(-12.05, 2.18, BUS_LANE_Z + 0.72);
      }
    } else if (t < 50) {
      // Scene 5: Cabin lights flicker -> blackout -> sweep down completely empty bus!
      const k = smoothstep(45.5, 50, t);
      outPos.set(-11.6 + k * 1.1, 2.32, BUS_LANE_Z);
      outTarget.set(-4.8, 1.65, BUS_LANE_Z + Math.sin(k * Math.PI) * 0.55);
    } else {
      // Scene 6: Back at empty shelter -> close push onto the 30-year-old 1996 bus ticket in his right hand!
      const k = smoothstep(50, 58.5, t);
      const handWorldX = SHELTER_X - 0.25;
      const handWorldY = SIDEWALK_Y + 1.18;
      const handWorldZ = SHELTER_Z + 1.25;
      outPos.set(
        SHELTER_X + 2.8 - k * 2.55,
        2.15 - k * 0.72,
        SHELTER_Z + 4.4 - k * 2.45
      );
      outTarget.set(
        SHELTER_X + (handWorldX - SHELTER_X) * k,
        1.45 + (handWorldY - 1.45) * k,
        SHELTER_Z + 0.55 + (handWorldZ - (SHELTER_Z + 0.55)) * k
      );
    }
  }

  function getBlackoutOpacity(filmTimeSec: number): number {
    if (filmTimeSec >= 42.45 && filmTimeSec < 45.45) {
      return smoothstep(42.45, 42.8, filmTimeSec) * (1 - smoothstep(45.1, 45.45, filmTimeSec)) * 0.96;
    }
    return 0;
  }

  function getFlashOpacity(filmTimeSec: number): number {
    // Brief eerie white/blue transition flash returning to the bus stop at t=50s
    if (filmTimeSec >= 49.7 && filmTimeSec < 50.6) {
      return Math.sin(((filmTimeSec - 49.7) / 0.9) * Math.PI) * 0.85;
    }
    return 0;
  }

  function setActive(active: boolean) {
    root.visible = active;
  }

  function dispose() {
    root.removeFromParent();
    localDisposables.forEach((d) => {
      try {
        d.dispose();
      } catch {
        // Ignore already disposed
      }
    });
    if (mainCharacter.userData.ticketMesh) {
      mainCharacter.userData.ticketMesh.geometry?.dispose();
      const mat = mainCharacter.userData.ticketMesh.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    }
  }

  return {
    setActive,
    update,
    getCameraPose,
    getBlackoutOpacity,
    getFlashOpacity,
    dispose,
  };
}
