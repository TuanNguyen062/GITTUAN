import * as THREE from 'three';
import { SKY_ISLAND_SURFACES } from './nexus3dSkyIslands';

export type PlayerControlMode = 'off' | 'walk' | 'car' | 'bus' | 'plane';

export type CityFleetCategory = 'plane' | 'heli' | 'blimp' | 'bus' | 'car' | 'train' | 'ship';

export interface CityFleetEntry {
  id: string;
  label: string;
  category: CityFleetCategory;
  controlKind: 'car' | 'bus' | 'plane';
  isMoving: boolean;
  colorHex?: number;
  tailColorHex?: number;
  object?: THREE.Object3D;
  instanced?: {
    mesh: THREE.InstancedMesh;
    instanceId: number;
    yaw?: number;
  };
}

export interface PlayerInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  boost: boolean;
  brake: boolean;
}

export interface PlayerTelemetry {
  mode: PlayerControlMode;
  autopilot: boolean;
  insideView: boolean;
  speedKmh: number;
  altitudeM: number;
  zoneLabel: string;
  vehicleLabel: string;
  vehicleCategory: CityFleetCategory | 'walk';
  ridingRealVehicle: boolean;
  activeFleetId: string | null;
}

export interface PlayerSpawnSpot {
  id: 'city' | 'airport' | 'sky';
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export const PLAYER_SPAWN_SPOTS: Record<PlayerSpawnSpot['id'], PlayerSpawnSpot> = {
  city: { id: 'city', label: 'Thành phố', x: 0, y: 0.35, z: 86, yaw: Math.PI / 2 },
  airport: { id: 'airport', label: 'Sân bay', x: 290, y: 0.35, z: 82, yaw: 0 },
  sky: { id: 'sky', label: 'Đảo trên trời', x: -90, y: 90.2, z: -93, yaw: Math.PI / 2 },
};

export interface PlayerController {
  root: THREE.Group;
  setMode: (mode: PlayerControlMode, spawn?: PlayerSpawnSpot['id'], autoPilot?: boolean) => void;
  switchVehicleKeepingPosition: (kind: 'walk' | 'car' | 'bus' | 'plane') => void;
  boardFleetEntry: (entry: CityFleetEntry) => void;
  autoEnterAt: (
    kind: 'car' | 'bus' | 'plane',
    x: number,
    y: number,
    z: number,
    yaw: number,
    colorHex?: number,
    tailColorHex?: number
  ) => void;
  setAutopilot: (on: boolean) => void;
  setInsideView: (on: boolean) => void;
  teleport: (spot: PlayerSpawnSpot['id']) => void;
  getTelemetry: () => PlayerTelemetry;
  update: (
    dt: number,
    wallElapsedSec: number,
    input: PlayerInputState,
    camera: THREE.PerspectiveCamera,
    controlsTarget: THREE.Vector3
  ) => boolean;
  dispose: () => void;
}

/**
 * Discovers EVERY rideable vehicle & aircraft in the loaded NEXUS 3D scene:
 * all airliners (parked, takeoff/landing, international), capital jet, helicopter,
 * giant blimp, metro sky trains, river cruise ship, fire truck, police car,
 * intercity buses, school buses, ring-road cars/buses, downtown shuttles,
 * outer-highway traffic, and airport parked cars.
 */
export function collectCityFleet(scene: THREE.Scene): CityFleetEntry[] {
  const entries: CityFleetEntry[] = [];
  const seenObjects = new Set<THREE.Object3D>();
  let idx = 0;

  let neighborhoodCarCount = 0;
  let schoolBusCount = 0;
  let airportCarAdded = 0;
  let highwayBusAdded = 0;
  let highwayCarAdded = 0;

  scene.traverse((obj) => {
    if (obj.userData?.isPlayerControllerRoot) return;
    // Skip any descendant of an already-skipped player controller root
    let p: THREE.Object3D | null = obj.parent;
    while (p) {
      if (p.userData?.isPlayerControllerRoot) return;
      p = p.parent;
    }

    const rawKind = obj.userData?.nexusVehicle as
      | 'car'
      | 'bus'
      | 'plane'
      | 'instanced_traffic'
      | undefined;
    if (!rawKind) return;

    if (obj instanceof THREE.InstancedMesh && (rawKind === 'instanced_traffic' || rawKind === 'car')) {
      // Avoid listing both carBodyInst and carCabInst duplicates for the same highway fleet
      if (seenObjects.has(obj)) return;
      if (rawKind === 'instanced_traffic' && obj.userData?.isCabPass) return;
      if (obj.geometry && rawKind === 'instanced_traffic') {
        const isFirstTraffic = !entries.some((e) => e.id.startsWith('hw_'));
        if (!isFirstTraffic) return;
      }
      const isBusFlags = obj.userData?.isBusFlags as boolean[] | undefined;
      const colors = obj.userData?.nexusColors as number[] | undefined;
      const yaws = obj.userData?.nexusYaws as number[] | undefined;
      const prefix = (obj.userData?.nexusLabelPrefix as string | undefined) || 'Xe';
      const isMoving = Boolean(obj.userData?.nexusMoving);

      for (let i = 0; i < obj.count; i++) {
        const isBus = rawKind === 'instanced_traffic' && Boolean(isBusFlags?.[i]);
        if (rawKind === 'car') {
          // Keep first 8 airport parked cars in the quick picker (all 48 stay directly clickable in 3D!)
          if (airportCarAdded >= 8) continue;
          airportCarAdded++;
          entries.push({
            id: `ap_car_${i}`,
            label: `${prefix} #${airportCarAdded}`,
            category: 'car',
            controlKind: 'car',
            isMoving,
            colorHex: colors?.[i],
            instanced: { mesh: obj, instanceId: i, yaw: Math.PI / 2 },
          });
        } else if (isBus) {
          highwayBusAdded++;
          entries.push({
            id: `hw_bus_${i}`,
            label: `Xe buýt đại lộ #${highwayBusAdded}`,
            category: 'bus',
            controlKind: 'bus',
            isMoving,
            colorHex: colors?.[i],
            instanced: { mesh: obj, instanceId: i, yaw: yaws?.[i] },
          });
        } else {
          // Include 10 representative highway cars in picker (all 64 stay clickable in 3D!)
          if (highwayCarAdded >= 10) continue;
          highwayCarAdded++;
          entries.push({
            id: `hw_car_${i}`,
            label: `Ô tô đại lộ #${highwayCarAdded}`,
            category: 'car',
            controlKind: 'car',
            isMoving,
            colorHex: colors?.[i],
            instanced: { mesh: obj, instanceId: i, yaw: yaws?.[i] },
          });
        }
      }
      seenObjects.add(obj);
      return;
    }

    if (rawKind === 'car' || rawKind === 'bus' || rawKind === 'plane') {
      if (seenObjects.has(obj)) return;
      seenObjects.add(obj);
      const category = (obj.userData?.nexusCategory as CityFleetCategory | undefined) || rawKind;
      let label = (obj.userData?.nexusLabel as string | undefined) || (
        rawKind === 'plane' ? `Máy bay #${++idx}` : rawKind === 'bus' ? `Xe buýt #${++idx}` : `Ô tô #${++idx}`
      );
      if (label === 'Ô tô khu phố') {
        neighborhoodCarCount++;
        // Keep picker compact (first 6 neighborhood parked cars; all remain clickable in 3D!)
        if (neighborhoodCarCount > 6) return;
        label = `Ô tô khu phố #${neighborhoodCarCount}`;
      } else if (label === 'Xe buýt học sinh') {
        schoolBusCount++;
        label = `Xe buýt học sinh #${schoolBusCount}`;
      }
      entries.push({
        id: `obj_${obj.id}`,
        label,
        category,
        controlKind: rawKind,
        isMoving: Boolean(obj.userData?.nexusMoving),
        colorHex: obj.userData?.nexusColor as number | undefined,
        tailColorHex: obj.userData?.nexusTailColor as number | undefined,
        object: obj,
      });
    }
  });

  // Sort neatly: Flying/Airliners -> Heli/Blimp -> Trains/Ship -> Buses -> Cars
  const order: Record<CityFleetCategory, number> = {
    plane: 0,
    heli: 1,
    blimp: 2,
    train: 3,
    ship: 4,
    bus: 5,
    car: 6,
  };
  entries.sort((a, b) => {
    const d = order[a.category] - order[b.category];
    if (d !== 0) return d;
    if (a.isMoving !== b.isMoving) return a.isMoving ? -1 : 1;
    return a.label.localeCompare(b.label, 'vi');
  });

  return entries;
}

// Smooth Catmull-Rom scenic flight path: Runway 01L -> Sky Islands -> Greater Metropolis -> Airport approach!
const PLANE_AUTO_ROUTE = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(290, 0.5, 92),     // Runway 01L start
    new THREE.Vector3(290, 2.2, -35),    // Liftoff roll
    new THREE.Vector3(270, 56, -135),    // Initial climb out North
    new THREE.Vector3(220, 108, -75),    // Pass Đảo Không Cảng
    new THREE.Vector3(105, 118, -112),   // Soar past Đảo Vườn Mây
    new THREE.Vector3(-88, 108, -112),   // Fly right over Đảo Thiên Đường NEXUS!
    new THREE.Vector3(-188, 102, 48),    // Sweep past Làng Trên Mây & Windmill
    new THREE.Vector3(-85, 128, 138),    // Bank toward South horizon
    new THREE.Vector3(18, 132, 126),     // Circle Đảo Thiên Văn
    new THREE.Vector3(135, 94, 155),     // Descend over SE Airport Hotel City
    new THREE.Vector3(260, 46, 178),     // Turn onto final approach
    new THREE.Vector3(290, 12, 140),     // Final glide slope
  ],
  true,
  'catmullrom',
  0.5
);

// Smooth rounded loop around the bustling City Outer Ring Boulevard (±84)!
const BUS_AUTO_ROUTE = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(-76, 0.34, 84),
    new THREE.Vector3(0, 0.34, 84),
    new THREE.Vector3(76, 0.34, 84),
    new THREE.Vector3(84, 0.34, 76),
    new THREE.Vector3(84, 0.34, 0),
    new THREE.Vector3(84, 0.34, -76),
    new THREE.Vector3(76, 0.34, -84),
    new THREE.Vector3(0, 0.34, -84),
    new THREE.Vector3(-76, 0.34, -84),
    new THREE.Vector3(-84, 0.34, -76),
    new THREE.Vector3(-84, 0.34, 0),
    new THREE.Vector3(-84, 0.34, 76),
  ],
  true,
  'catmullrom',
  0.35
);

function findNearestCurveT(curve: THREE.CatmullRomCurve3, target: THREE.Vector3): number {
  let bestT = 0;
  let bestDistSq = Infinity;
  const samples = 72;
  const pt = new THREE.Vector3();
  for (let i = 0; i < samples; i++) {
    const t = i / samples;
    curve.getPointAt(t, pt);
    const dSq = pt.distanceToSquared(target);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestT = t;
    }
  }
  return bestT;
}

function resolveGroundHeight(x: number, z: number, currentY: number): { y: number; zone: string } {
  for (const isl of SKY_ISLAND_SURFACES) {
    const nx = (x - isl.x) / isl.rx;
    const nz = (z - isl.z) / isl.rz;
    if (nx * nx + nz * nz <= 1.0 && currentY >= isl.topY - 6) {
      return { y: isl.topY + 0.32, zone: isl.name };
    }
  }
  if (x > 162 && x < 350 && Math.abs(z) < 138) {
    return { y: 0.34, zone: 'Sân bay Quốc tế NEXUS' };
  }
  if (Math.abs(x) < 150 && Math.abs(z) < 150) {
    return { y: 0.32, zone: 'Trung tâm NEXUS' };
  }
  if (z < -150) return { y: 0.32, zone: 'Khu Đô thị phía Bắc' };
  if (z > 150) return { y: 0.32, zone: 'Khu Đô thị phía Nam' };
  if (x < -150) return { y: 0.32, zone: 'Khu Đô thị phía Tây' };
  return { y: 0.32, zone: 'Đại đô thị NEXUS' };
}

export function createPlayerController(): PlayerController {
  const root = new THREE.Group();
  root.userData.isPlayerControllerRoot = true;
  const disposables: Array<{ dispose: () => void }> = [];

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const coneGeo = new THREE.ConeGeometry(0.5, 1, 10);
  const sphereGeo = new THREE.SphereGeometry(0.5, 10, 8);
  disposables.push(boxGeo, cylGeo, coneGeo, sphereGeo);

  // =========================================================================
  // 1. WALKING HERO AVATAR
  // =========================================================================
  const avatar = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdfc4, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const haloMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff, side: THREE.DoubleSide });
  disposables.push(suitMat, skinMat, hairMat, pantMat, haloMat);

  const torso = new THREE.Mesh(boxGeo, suitMat);
  torso.scale.set(0.95, 1.35, 0.55);
  torso.position.y = 2.05;
  avatar.add(torso);

  const head = new THREE.Mesh(sphereGeo, skinMat);
  head.scale.setScalar(0.82);
  head.position.y = 3.2;
  avatar.add(head);

  const hair = new THREE.Mesh(sphereGeo, hairMat);
  hair.scale.set(0.88, 0.52, 0.88);
  hair.position.y = 3.45;
  avatar.add(hair);

  const legL = new THREE.Mesh(boxGeo, pantMat);
  legL.scale.set(0.38, 1.35, 0.38);
  legL.position.set(-0.24, 0.68, 0);
  avatar.add(legL);
  const legR = new THREE.Mesh(boxGeo, pantMat);
  legR.scale.set(0.38, 1.35, 0.38);
  legR.position.set(0.24, 0.68, 0);
  avatar.add(legR);

  const armL = new THREE.Mesh(boxGeo, suitMat);
  armL.scale.set(0.3, 1.15, 0.3);
  armL.position.set(-0.68, 2.05, 0);
  avatar.add(armL);
  const armR = new THREE.Mesh(boxGeo, suitMat);
  armR.scale.set(0.3, 1.15, 0.3);
  armR.position.set(0.68, 2.05, 0);
  avatar.add(armR);

  const footRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.32, 24), haloMat);
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.08;
  avatar.add(footRing);

  avatar.visible = false;
  root.add(avatar);

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  disposables.push(wheelMat, headLightMat, tailLightMat);

  // =========================================================================
  // 2. DRIVABLE / FAST CITY SPORTS CAR ("Ô tô")
  // =========================================================================
  const car = new THREE.Group();
  car.userData.nexusVehicle = 'car';
  const carBodyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25, metalness: 0.55 });
  const carGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.35,
  });
  const carTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 });
  disposables.push(carBodyMat, carGlassMat, carTrimMat);

  const carChassis = new THREE.Mesh(boxGeo, carBodyMat);
  carChassis.scale.set(2.25, 0.78, 4.9);
  carChassis.position.y = 0.76;
  car.add(carChassis);

  const carCabin = new THREE.Mesh(boxGeo, carBodyMat);
  carCabin.scale.set(1.92, 0.68, 2.5);
  carCabin.position.set(0, 1.44, -0.18);
  car.add(carCabin);

  const carWindshield = new THREE.Mesh(boxGeo, carGlassMat);
  carWindshield.scale.set(1.98, 0.56, 2.15);
  carWindshield.position.set(0, 1.44, -0.15);
  car.add(carWindshield);

  const carSpoiler = new THREE.Mesh(boxGeo, carTrimMat);
  carSpoiler.scale.set(2.05, 0.12, 0.48);
  carSpoiler.position.set(0, 1.28, -2.32);
  car.add(carSpoiler);

  for (const sx of [-0.74, 0.74]) {
    const hl = new THREE.Mesh(boxGeo, headLightMat);
    hl.scale.set(0.46, 0.22, 0.12);
    hl.position.set(sx, 0.84, 2.48);
    car.add(hl);
    const tl = new THREE.Mesh(boxGeo, tailLightMat);
    tl.scale.set(0.48, 0.2, 0.12);
    tl.position.set(sx, 0.86, -2.48);
    car.add(tl);
  }

  const carWheels: THREE.Mesh[] = [];
  for (const wx of [-1.14, 1.14]) {
    for (const wz of [1.55, -1.55]) {
      const w = new THREE.Mesh(cylGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.scale.set(0.76, 0.34, 0.76);
      w.position.set(wx, 0.38, wz);
      car.add(w);
      carWheels.push(w);
    }
  }
  car.visible = false;
  root.add(car);

  // =========================================================================
  // 3. DRIVABLE / AUTOPILOT NEXUS METRO BUS
  // =========================================================================
  const bus = new THREE.Group();
  bus.userData.nexusVehicle = 'bus';
  const busYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.25 });
  const busAccentMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.4 });
  const busGlassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  disposables.push(busYellowMat, busAccentMat, busGlassMat);

  const busBody = new THREE.Mesh(boxGeo, busYellowMat);
  busBody.scale.set(3.2, 3.0, 9.2);
  busBody.position.y = 2.0;
  bus.add(busBody);

  const busStripe = new THREE.Mesh(boxGeo, busAccentMat);
  busStripe.scale.set(3.26, 0.72, 9.26);
  busStripe.position.y = 1.45;
  bus.add(busStripe);

  const busWin = new THREE.Mesh(boxGeo, busGlassMat);
  busWin.scale.set(3.28, 1.08, 8.2);
  busWin.position.y = 2.62;
  bus.add(busWin);

  const busRoof = new THREE.Mesh(boxGeo, busAccentMat);
  busRoof.scale.set(2.4, 0.42, 6.2);
  busRoof.position.y = 3.68;
  bus.add(busRoof);

  for (const sx of [-1.05, 1.05]) {
    const hl = new THREE.Mesh(boxGeo, headLightMat);
    hl.scale.set(0.55, 0.38, 0.16);
    hl.position.set(sx, 1.1, 4.65);
    bus.add(hl);
    const tl = new THREE.Mesh(boxGeo, tailLightMat);
    tl.scale.set(0.55, 0.38, 0.16);
    tl.position.set(sx, 1.1, -4.65);
    bus.add(tl);
  }

  const busWheels: THREE.Mesh[] = [];
  for (const wx of [-1.62, 1.62]) {
    for (const wz of [2.9, -2.9]) {
      const w = new THREE.Mesh(cylGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.scale.set(1.15, 0.45, 1.15);
      w.position.set(wx, 0.58, wz);
      bus.add(w);
      busWheels.push(w);
    }
  }
  bus.visible = false;
  root.add(bus);

  // =========================================================================
  // 4. FLYABLE / AUTOPILOT NEXUS SKY JET
  // =========================================================================
  const plane = new THREE.Group();
  plane.userData.nexusVehicle = 'plane';
  const planeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.35 });
  const planeBlueMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.28, metalness: 0.4 });
  const planeDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.6 });
  const strobeRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const strobeGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide,
  });
  disposables.push(planeWhiteMat, planeBlueMat, planeDarkMat, strobeRedMat, strobeGreenMat, trailMat);

  const fuse = new THREE.Mesh(cylGeo, planeWhiteMat);
  fuse.rotation.x = Math.PI / 2;
  fuse.scale.set(2.4, 14.5, 2.4);
  fuse.position.y = 2.0;
  plane.add(fuse);

  const nose = new THREE.Mesh(coneGeo, planeWhiteMat);
  nose.rotation.x = Math.PI / 2;
  nose.scale.set(2.4, 4.2, 2.4);
  nose.position.set(0, 2.0, 9.35);
  plane.add(nose);

  const cockpit = new THREE.Mesh(boxGeo, planeDarkMat);
  cockpit.scale.set(1.85, 0.72, 2.4);
  cockpit.position.set(0, 2.75, 7.6);
  plane.add(cockpit);

  const wing = new THREE.Mesh(boxGeo, planeWhiteMat);
  wing.scale.set(17.5, 0.34, 3.8);
  wing.position.set(0, 1.85, 0.8);
  plane.add(wing);

  for (const ex of [-4.2, 4.2]) {
    const eng = new THREE.Mesh(cylGeo, planeBlueMat);
    eng.rotation.x = Math.PI / 2;
    eng.scale.set(1.25, 3.2, 1.25);
    eng.position.set(ex, 1.2, 1.6);
    plane.add(eng);
  }

  const tailFin = new THREE.Mesh(boxGeo, planeBlueMat);
  tailFin.scale.set(0.36, 4.2, 3.2);
  tailFin.position.set(0, 4.1, -6.2);
  plane.add(tailFin);
  const tailWing = new THREE.Mesh(boxGeo, planeWhiteMat);
  tailWing.scale.set(7.4, 0.28, 2.0);
  tailWing.position.set(0, 2.2, -6.4);
  plane.add(tailWing);

  const stL = new THREE.Mesh(sphereGeo, strobeRedMat);
  stL.scale.setScalar(0.55);
  stL.position.set(-8.8, 1.9, 0.4);
  plane.add(stL);
  const stR = new THREE.Mesh(sphereGeo, strobeGreenMat);
  stR.scale.setScalar(0.55);
  stR.position.set(8.8, 1.9, 0.4);
  plane.add(stR);

  const contrail = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 24), trailMat);
  contrail.rotation.x = -Math.PI / 2;
  contrail.position.set(0, 2.0, -19);
  plane.add(contrail);

  plane.visible = false;
  root.add(plane);

  // State
  let mode: PlayerControlMode = 'off';
  let autopilot = false;
  let insideView = false;
  let routeT = 0;
  let useRingLoopAuto = true;

  // Real city vehicle attachment state (allows riding ANY actual 3D plane/blimp/train/ship/bus/car!)
  let attachedObject: THREE.Object3D | null = null;
  let attachedInst: { mesh: THREE.InstancedMesh; instanceId: number; yaw?: number } | null = null;
  let attachedIsMoving = false;
  let activeFleetId: string | null = null;
  let vehicleLabel = 'Xe của bạn';
  let vehicleCategory: CityFleetCategory | 'walk' = 'walk';
  const lastAttachPos = new THREE.Vector3();
  let hasLastAttachPos = false;
  const attachPosTmp = new THREE.Vector3();
  const attachDirTmp = new THREE.Vector3();
  const attachMatTmp = new THREE.Matrix4();
  const attachQuatTmp = new THREE.Quaternion();
  const attachScaleTmp = new THREE.Vector3();

  const pos = new THREE.Vector3(0, 0.35, 86);
  let yaw = Math.PI / 2;
  let pitch = 0;
  let roll = 0;
  let speed = 0;
  let walkPhase = 0;
  let zoneLabel = 'Trung tâm NEXUS';

  const desiredCamPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const routePt = new THREE.Vector3();
  const routeNext = new THREE.Vector3();

  function isRidingReal(): boolean {
    return (attachedObject !== null || attachedInst !== null) && autopilot;
  }

  function applyVisibility() {
    const ridingReal = isRidingReal();
    avatar.visible = mode === 'walk';
    car.visible = mode === 'car' && !insideView && !ridingReal;
    bus.visible = mode === 'bus' && !insideView && !ridingReal;
    plane.visible = mode === 'plane' && !insideView && !ridingReal;
  }

  function applyVehicleColor(kind: 'car' | 'bus' | 'plane', colorHex?: number, tailColorHex?: number) {
    if (kind === 'car' && colorHex !== undefined && Number.isFinite(colorHex)) {
      carBodyMat.color.setHex(colorHex);
    } else if (kind === 'bus' && colorHex !== undefined && Number.isFinite(colorHex)) {
      busYellowMat.color.setHex(colorHex);
    } else if (kind === 'plane') {
      if (tailColorHex !== undefined && Number.isFinite(tailColorHex)) {
        planeBlueMat.color.setHex(tailColorHex);
      } else if (colorHex !== undefined && Number.isFinite(colorHex)) {
        planeBlueMat.color.setHex(colorHex);
      }
      if (colorHex !== undefined && Number.isFinite(colorHex) && tailColorHex !== undefined) {
        planeWhiteMat.color.setHex(colorHex);
      } else {
        planeWhiteMat.color.setHex(0xf8fafc);
      }
    }
  }

  function clearAttachment() {
    attachedObject = null;
    attachedInst = null;
    attachedIsMoving = false;
    hasLastAttachPos = false;
  }

  function teleport(spotId: PlayerSpawnSpot['id']) {
    clearAttachment();
    activeFleetId = null;
    const sp = PLAYER_SPAWN_SPOTS[spotId];
    pos.set(sp.x, sp.y, sp.z);
    yaw = sp.yaw;
    pitch = 0;
    roll = 0;
    speed = 0;
    useRingLoopAuto = spotId === 'city';
    if (spotId === 'sky' && mode === 'plane') {
      pos.y = 96;
      routeT = findNearestCurveT(PLANE_AUTO_ROUTE, pos);
    } else if (spotId === 'airport' && mode === 'plane') {
      pos.set(290, 0.5, 92);
      yaw = Math.PI;
      routeT = 0;
    } else if (mode === 'bus' || mode === 'car') {
      routeT = findNearestCurveT(BUS_AUTO_ROUTE, pos);
    }
    applyVisibility();
  }

  function setMode(nextMode: PlayerControlMode, spawn?: PlayerSpawnSpot['id'], autoPilot?: boolean) {
    clearAttachment();
    activeFleetId = null;
    mode = nextMode;
    vehicleCategory = nextMode === 'off' ? 'walk' : nextMode;
    vehicleLabel =
      nextMode === 'walk'
        ? 'Đi bộ khám phá'
        : nextMode === 'car'
        ? 'Ô tô thể thao'
        : nextMode === 'bus'
        ? 'Xe buýt thành phố'
        : nextMode === 'plane'
        ? 'Máy bay NEXUS'
        : '';
    speed = 0;
    pitch = 0;
    roll = 0;
    if (nextMode === 'bus' || nextMode === 'plane' || nextMode === 'car') {
      autopilot = autoPilot !== undefined ? autoPilot : true;
    } else {
      autopilot = false;
      insideView = false;
    }
    if (spawn) {
      teleport(spawn);
    } else if (nextMode === 'plane') {
      teleport('airport');
    } else if (nextMode === 'bus' || nextMode === 'car') {
      if (pos.y > 10) teleport('city');
      else {
        const g = resolveGroundHeight(pos.x, pos.z, pos.y);
        pos.y = g.y;
        useRingLoopAuto = Math.hypot(pos.x, pos.z) < 120;
        routeT = findNearestCurveT(BUS_AUTO_ROUTE, pos);
      }
    } else if (nextMode === 'walk') {
      const g = resolveGroundHeight(pos.x, pos.z, pos.y);
      pos.y = g.y;
    }
    applyVisibility();
  }

  // Smoothly switch straight from Airplane -> Car/Bus (drops cleanly to road right below!)
  // or Car <-> Bus <-> Walk <-> Plane at the player's current location!
  function switchVehicleKeepingPosition(kind: 'walk' | 'car' | 'bus' | 'plane') {
    const prevMode = mode;
    clearAttachment();
    activeFleetId = null;
    mode = kind;
    vehicleCategory = kind;
    vehicleLabel =
      kind === 'walk'
        ? 'Đi bộ khám phá'
        : kind === 'car'
        ? 'Ô tô thể thao'
        : kind === 'bus'
        ? 'Xe buýt thành phố'
        : 'Máy bay NEXUS';
    pitch = 0;
    roll = 0;

    if (kind === 'walk') {
      const g = resolveGroundHeight(pos.x, pos.z, pos.y);
      pos.y = g.y;
      speed = 0;
      autopilot = false;
      insideView = false;
    } else if (kind === 'car' || kind === 'bus') {
      const g = resolveGroundHeight(pos.x, pos.z, pos.y);
      pos.y = g.y;
      speed = kind === 'car' ? 38 : 26;
      autopilot = false;
      useRingLoopAuto = Math.hypot(pos.x, pos.z) < 120;
      routeT = findNearestCurveT(BUS_AUTO_ROUTE, pos);
    } else {
      if (prevMode !== 'plane' && pos.y < 24) {
        pos.y = Math.max(pos.y + 18, 22);
      }
      speed = 68;
      autopilot = false;
      routeT = findNearestCurveT(PLANE_AUTO_ROUTE, pos);
    }
    applyVisibility();
  }

  function boardFleetEntry(entry: CityFleetEntry) {
    clearAttachment();
    activeFleetId = entry.id;
    mode = entry.controlKind;
    vehicleLabel = entry.label;
    vehicleCategory = entry.category;
    attachedIsMoving = entry.isMoving;
    autopilot = true; // Stay riding the real 3D vehicle until user presses WASD or T!
    pitch = 0;
    roll = 0;
    applyVehicleColor(entry.controlKind, entry.colorHex, entry.tailColorHex);

    if (entry.object) {
      attachedObject = entry.object;
      entry.object.getWorldPosition(pos);
      entry.object.getWorldDirection(attachDirTmp);
      yaw = Math.atan2(attachDirTmp.x, attachDirTmp.z);
      lastAttachPos.copy(pos);
      hasLastAttachPos = true;
    } else if (entry.instanced) {
      attachedInst = entry.instanced;
      entry.instanced.mesh.getMatrixAt(entry.instanced.instanceId, attachMatTmp);
      attachMatTmp.premultiply(entry.instanced.mesh.matrixWorld);
      attachMatTmp.decompose(pos, attachQuatTmp, attachScaleTmp);
      if (entry.instanced.yaw !== undefined) {
        yaw = entry.instanced.yaw;
      } else {
        attachDirTmp.set(0, 0, 1).applyQuaternion(attachQuatTmp);
        yaw = Math.atan2(attachDirTmp.x, attachDirTmp.z);
      }
      lastAttachPos.copy(pos);
      hasLastAttachPos = true;
    }

    speed = entry.isMoving ? (entry.controlKind === 'plane' ? 58 : entry.controlKind === 'car' ? 32 : 24) : 0;
    useRingLoopAuto = Math.hypot(pos.x, pos.z) < 125;
    routeT = findNearestCurveT(entry.controlKind === 'plane' ? PLANE_AUTO_ROUTE : BUS_AUTO_ROUTE, pos);
    applyVisibility();
  }

  function autoEnterAt(
    kind: 'car' | 'bus' | 'plane',
    x: number,
    y: number,
    z: number,
    nextYaw: number,
    colorHex?: number,
    tailColorHex?: number
  ) {
    clearAttachment();
    activeFleetId = null;
    mode = kind;
    vehicleCategory = kind;
    vehicleLabel =
      kind === 'plane' ? 'Máy bay NEXUS' : kind === 'bus' ? 'Xe buýt thành phố' : 'Ô tô thành phố';
    autopilot = true;
    pos.set(x, Math.max(0.34, y), z);
    yaw = nextYaw;
    pitch = 0;
    roll = 0;
    applyVehicleColor(kind, colorHex, tailColorHex);
    if (kind === 'plane') {
      speed = 64;
      useRingLoopAuto = true;
      routeT = findNearestCurveT(PLANE_AUTO_ROUTE, pos);
    } else {
      const g = resolveGroundHeight(x, z, y);
      pos.y = g.y;
      speed = kind === 'car' ? 36 : 26;
      useRingLoopAuto = Math.hypot(x, z) < 125;
      routeT = findNearestCurveT(BUS_AUTO_ROUTE, pos);
    }
    applyVisibility();
  }

  function setAutopilot(on: boolean) {
    autopilot = on;
    if (!on && (attachedObject || attachedInst)) {
      // Smooth handoff: keep exact world pos/yaw/color when taking manual control!
      clearAttachment();
      if (mode === 'plane' && speed < 32 && pos.y > 4) speed = 44;
    } else if (on) {
      if (mode === 'plane') {
        routeT = findNearestCurveT(PLANE_AUTO_ROUTE, pos);
      } else if (mode === 'bus' || mode === 'car') {
        useRingLoopAuto = Math.hypot(pos.x, pos.z) < 125;
        routeT = findNearestCurveT(BUS_AUTO_ROUTE, pos);
      }
    }
    applyVisibility();
  }

  function setInsideView(on: boolean) {
    insideView = on;
    applyVisibility();
  }

  function getTelemetry(): PlayerTelemetry {
    const factor = mode === 'plane' ? 9.5 : mode === 'car' ? 3.2 : mode === 'bus' ? 2.5 : 1.0;
    return {
      mode,
      autopilot,
      insideView,
      speedKmh: Math.round(Math.abs(speed) * factor),
      altitudeM: Math.max(0, Math.round(pos.y)),
      zoneLabel,
      vehicleLabel,
      vehicleCategory,
      ridingRealVehicle: isRidingReal(),
      activeFleetId,
    };
  }

  function update(
    dt: number,
    wallElapsedSec: number,
    input: PlayerInputState,
    camera: THREE.PerspectiveCamera,
    controlsTarget: THREE.Vector3
  ): boolean {
    if (mode === 'off') return false;

    const hasManualInput =
      input.forward || input.backward || input.left || input.right || input.up || input.down;
    // Allow instant seamless manual takeover if the user holds any steering/throttle key!
    if (autopilot && hasManualInput && (mode === 'car' || mode === 'bus' || mode === 'plane')) {
      autopilot = false;
      if (attachedObject || attachedInst) {
        clearAttachment();
        if (mode === 'plane' && pos.y > 6 && speed < 35) speed = 48;
      }
      applyVisibility();
    }

    // LIVE RIDE-ALONG: follow the ACTUAL 3D vehicle or aircraft in the city!
    if (isRidingReal()) {
      if (attachedObject) {
        attachedObject.getWorldPosition(attachPosTmp);
      } else if (attachedInst) {
        attachedInst.mesh.getMatrixAt(attachedInst.instanceId, attachMatTmp);
        attachMatTmp.premultiply(attachedInst.mesh.matrixWorld);
        attachMatTmp.decompose(attachPosTmp, attachQuatTmp, attachScaleTmp);
      }

      if (hasLastAttachPos) {
        const dx = attachPosTmp.x - lastAttachPos.x;
        const dy = attachPosTmp.y - lastAttachPos.y;
        const dz = attachPosTmp.z - lastAttachPos.z;
        const moveDist = Math.hypot(dx, dz);
        const instSpeed = dt > 0.0005 ? Math.hypot(dx, dy, dz) / dt : 0;
        if (attachedIsMoving && moveDist > 0.03) {
          const targetYaw = Math.atan2(dx, dz);
          const diffYaw = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
          yaw += diffYaw * Math.min(1, dt * 8.5);
          speed = THREE.MathUtils.damp(speed, Math.min(120, instSpeed), 6, dt);
        } else if (!attachedIsMoving) {
          speed = 0;
        }
      }
      lastAttachPos.copy(attachPosTmp);
      hasLastAttachPos = true;
      pos.copy(attachPosTmp);

      if (pos.y > 70) {
        const nearIsl = SKY_ISLAND_SURFACES.find((s) => Math.hypot(pos.x - s.x, pos.z - s.z) < 62);
        zoneLabel = `${nearIsl ? `Không phận ${nearIsl.name}` : 'Bầu trời NEXUS'}${attachedIsMoving ? ' · Đang theo xe' : ' · Đang đỗ'}`;
      } else {
        zoneLabel = `${resolveGroundHeight(pos.x, pos.z, pos.y).zone}${attachedIsMoving ? ' · Đang theo xe' : ' · Đang đỗ'}`;
      }

      const isAir = vehicleCategory === 'plane' || vehicleCategory === 'blimp' || vehicleCategory === 'heli';
      const isLarge = isAir || vehicleCategory === 'ship' || vehicleCategory === 'train';
      const chaseDist =
        vehicleCategory === 'blimp' ? 46 :
        vehicleCategory === 'plane' ? 38 :
        vehicleCategory === 'ship' ? 32 :
        vehicleCategory === 'train' ? 28 :
        vehicleCategory === 'heli' ? 22 :
        vehicleCategory === 'bus' ? 24 : 15;
      const chaseHeight =
        vehicleCategory === 'blimp' ? 14 :
        vehicleCategory === 'plane' ? 12 :
        vehicleCategory === 'ship' ? 11 :
        vehicleCategory === 'train' ? 9 :
        vehicleCategory === 'heli' ? 9 :
        vehicleCategory === 'bus' ? 10 : 6.2;

      if (insideView) {
        const eyeFwd = isLarge ? 5.2 : 1.1;
        const eyeUp =
          vehicleCategory === 'blimp' ? 1.5 :
          vehicleCategory === 'plane' ? 2.4 :
          vehicleCategory === 'ship' ? 4.2 :
          vehicleCategory === 'train' ? 2.2 :
          vehicleCategory === 'bus' ? 2.8 : 1.8;
        desiredCamPos.set(pos.x + Math.sin(yaw) * eyeFwd, pos.y + eyeUp, pos.z + Math.cos(yaw) * eyeFwd);
        desiredTarget.set(pos.x + Math.sin(yaw) * 42, pos.y + eyeUp - 0.5, pos.z + Math.cos(yaw) * 42);
      } else {
        desiredCamPos.set(
          pos.x - Math.sin(yaw) * chaseDist,
          pos.y + chaseHeight,
          pos.z - Math.cos(yaw) * chaseDist
        );
        desiredTarget.set(pos.x + Math.sin(yaw) * (isLarge ? 12 : 6), pos.y + (isAir ? 1.8 : 2.2), pos.z + Math.cos(yaw) * (isLarge ? 12 : 6));
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, insideView ? 14 : 6.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, insideView ? 14 : 6.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, insideView ? 14 : 6.5, dt);
      controlsTarget.x = THREE.MathUtils.damp(controlsTarget.x, desiredTarget.x, insideView ? 16 : 8.0, dt);
      controlsTarget.y = THREE.MathUtils.damp(controlsTarget.y, desiredTarget.y, insideView ? 16 : 8.0, dt);
      controlsTarget.z = THREE.MathUtils.damp(controlsTarget.z, desiredTarget.z, insideView ? 16 : 8.0, dt);
      return true;
    }

    if (mode === 'walk') {
      const turnInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      yaw += turnInput * 2.5 * dt;

      const moveDir = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
      const maxSpd = input.boost ? 28 : 13;
      speed = THREE.MathUtils.damp(speed, moveDir * maxSpd, 10, dt);

      pos.x = THREE.MathUtils.clamp(pos.x + Math.sin(yaw) * speed * dt, -460, 460);
      pos.z = THREE.MathUtils.clamp(pos.z + Math.cos(yaw) * speed * dt, -460, 460);

      const g = resolveGroundHeight(pos.x, pos.z, pos.y);
      pos.y = THREE.MathUtils.damp(pos.y, g.y, 12, dt);
      zoneLabel = g.zone;

      avatar.position.copy(pos);
      avatar.rotation.set(0, yaw, 0);

      if (Math.abs(speed) > 0.5) {
        walkPhase += Math.abs(speed) * 0.9 * dt;
        const swing = Math.sin(walkPhase) * 0.55;
        legL.rotation.x = swing;
        legR.rotation.x = -swing;
        armL.rotation.x = -swing * 0.8;
        armR.rotation.x = swing * 0.8;
      } else {
        legL.rotation.x *= 0.8;
        legR.rotation.x *= 0.8;
        armL.rotation.x *= 0.8;
        armR.rotation.x *= 0.8;
      }
      footRing.scale.setScalar(1 + Math.sin(wallElapsedSec * 3.5) * 0.08);

      desiredCamPos.set(pos.x - Math.sin(yaw) * 14, pos.y + 7.2, pos.z - Math.cos(yaw) * 14);
      desiredTarget.set(pos.x + Math.sin(yaw) * 3.5, pos.y + 2.8, pos.z + Math.cos(yaw) * 3.5);
    } else if (mode === 'car') {
      if (autopilot) {
        if (useRingLoopAuto) {
          const autoSpd = input.boost ? 0.072 : 0.048;
          routeT = (routeT + autoSpd * dt) % 1;
          BUS_AUTO_ROUTE.getPointAt(routeT, routePt);
          BUS_AUTO_ROUTE.getPointAt((routeT + 0.015) % 1, routeNext);

          pos.x = THREE.MathUtils.damp(pos.x, routePt.x, 5.2, dt);
          pos.z = THREE.MathUtils.damp(pos.z, routePt.z, 5.2, dt);
          pos.y = 0.34;
          const targetYaw = Math.atan2(routeNext.x - routePt.x, routeNext.z - routePt.z);
          const diff = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
          yaw += diff * Math.min(1, dt * 7);
          speed = input.boost ? 56 : 36;
        } else {
          speed = input.boost ? 54 : 34;
          const nextX = pos.x + Math.sin(yaw) * speed * dt;
          const nextZ = pos.z + Math.cos(yaw) * speed * dt;
          if (Math.abs(nextX) > 420 || Math.abs(nextZ) > 420) {
            yaw += Math.PI * 0.5;
          } else {
            pos.x = nextX;
            pos.z = nextZ;
          }
          pos.y = resolveGroundHeight(pos.x, pos.z, pos.y).y;
        }
        zoneLabel = `${resolveGroundHeight(pos.x, pos.z, pos.y).zone} · Tự lái`;
      } else {
        const accel = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
        const maxSpd = input.boost ? 76 : 48;
        const targetSpd = input.brake ? 0 : accel * maxSpd;
        speed = THREE.MathUtils.damp(speed, targetSpd, input.brake ? 10 : 4.2, dt);

        const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
        const steerGain = Math.min(1, Math.abs(speed) / 6) * (speed >= -0.1 ? 1 : -1);
        yaw += steerInput * 2.4 * steerGain * dt;

        pos.x = THREE.MathUtils.clamp(pos.x + Math.sin(yaw) * speed * dt, -460, 460);
        pos.z = THREE.MathUtils.clamp(pos.z + Math.cos(yaw) * speed * dt, -460, 460);
        const g = resolveGroundHeight(pos.x, pos.z, pos.y);
        pos.y = THREE.MathUtils.damp(pos.y, g.y, 12, dt);
        zoneLabel = g.zone;
      }

      car.position.copy(pos);
      car.rotation.set(0, yaw, 0);
      for (const w of carWheels) {
        w.rotation.x += speed * 2.2 * dt;
      }

      if (insideView) {
        desiredCamPos.set(pos.x + Math.sin(yaw) * 0.9, pos.y + 1.85, pos.z + Math.cos(yaw) * 0.9);
        desiredTarget.set(pos.x + Math.sin(yaw) * 28, pos.y + 1.45, pos.z + Math.cos(yaw) * 28);
      } else {
        desiredCamPos.set(pos.x - Math.sin(yaw) * 16, pos.y + 6.8, pos.z - Math.cos(yaw) * 16);
        desiredTarget.set(pos.x + Math.sin(yaw) * 7, pos.y + 1.6, pos.z + Math.cos(yaw) * 7);
      }
    } else if (mode === 'bus') {
      if (autopilot) {
        if (useRingLoopAuto) {
          const busAutoSpeed = input.boost ? 0.064 : 0.04;
          routeT = (routeT + busAutoSpeed * dt) % 1;
          BUS_AUTO_ROUTE.getPointAt(routeT, routePt);
          BUS_AUTO_ROUTE.getPointAt((routeT + 0.015) % 1, routeNext);

          pos.x = THREE.MathUtils.damp(pos.x, routePt.x, 4.5, dt);
          pos.z = THREE.MathUtils.damp(pos.z, routePt.z, 4.5, dt);
          pos.y = 0.34;
          const targetYaw = Math.atan2(routeNext.x - routePt.x, routeNext.z - routePt.z);
          const diff = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
          yaw += diff * Math.min(1, dt * 6);
          speed = input.boost ? 44 : 28;
        } else {
          speed = input.boost ? 42 : 26;
          const nextX = pos.x + Math.sin(yaw) * speed * dt;
          const nextZ = pos.z + Math.cos(yaw) * speed * dt;
          if (Math.abs(nextX) > 420 || Math.abs(nextZ) > 420) {
            yaw += Math.PI * 0.5;
          } else {
            pos.x = nextX;
            pos.z = nextZ;
          }
          pos.y = resolveGroundHeight(pos.x, pos.z, pos.y).y;
        }
        zoneLabel = `${resolveGroundHeight(pos.x, pos.z, pos.y).zone} · Tự lái`;
      } else {
        const accel = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
        const maxSpd = input.boost ? 66 : 42;
        const targetSpd = input.brake ? 0 : accel * maxSpd;
        speed = THREE.MathUtils.damp(speed, targetSpd, input.brake ? 8.5 : 3.6, dt);

        const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
        const steerGain = Math.min(1, Math.abs(speed) / 7) * (speed >= -0.1 ? 1 : -1);
        yaw += steerInput * 1.95 * steerGain * dt;

        pos.x = THREE.MathUtils.clamp(pos.x + Math.sin(yaw) * speed * dt, -460, 460);
        pos.z = THREE.MathUtils.clamp(pos.z + Math.cos(yaw) * speed * dt, -460, 460);
        const g = resolveGroundHeight(pos.x, pos.z, pos.y);
        pos.y = THREE.MathUtils.damp(pos.y, g.y, 12, dt);
        zoneLabel = g.zone;
      }

      bus.position.copy(pos);
      bus.rotation.set(0, yaw, 0);
      for (const w of busWheels) {
        w.rotation.x += speed * 1.4 * dt;
      }

      if (insideView) {
        desiredCamPos.set(pos.x + Math.sin(yaw) * 3.8, pos.y + 3.0, pos.z + Math.cos(yaw) * 3.8);
        desiredTarget.set(pos.x + Math.sin(yaw) * 28, pos.y + 2.4, pos.z + Math.cos(yaw) * 28);
      } else {
        desiredCamPos.set(pos.x - Math.sin(yaw) * 26, pos.y + 11.5, pos.z - Math.cos(yaw) * 26);
        desiredTarget.set(pos.x + Math.sin(yaw) * 8, pos.y + 3.0, pos.z + Math.cos(yaw) * 8);
      }
    } else if (mode === 'plane') {
      if (autopilot) {
        const planeAutoSpeed = input.boost ? 0.056 : 0.034;
        routeT = (routeT + planeAutoSpeed * dt) % 1;
        PLANE_AUTO_ROUTE.getPointAt(routeT, routePt);
        PLANE_AUTO_ROUTE.getPointAt((routeT + 0.018) % 1, routeNext);

        pos.x = THREE.MathUtils.damp(pos.x, routePt.x, 3.8, dt);
        pos.y = THREE.MathUtils.damp(pos.y, routePt.y, 3.8, dt);
        pos.z = THREE.MathUtils.damp(pos.z, routePt.z, 3.8, dt);

        const dx = routeNext.x - routePt.x;
        const dy = routeNext.y - routePt.y;
        const dz = routeNext.z - routePt.z;
        const targetYaw = Math.atan2(dx, dz);
        const diffYaw = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
        yaw += diffYaw * Math.min(1, dt * 4.5);
        const horiz = Math.max(0.01, Math.hypot(dx, dz));
        pitch = THREE.MathUtils.damp(pitch, Math.atan2(dy, horiz), 3.5, dt);
        roll = THREE.MathUtils.damp(roll, THREE.MathUtils.clamp(-diffYaw * 1.4, -0.42, 0.42), 3.5, dt);
        speed = input.boost ? 96 : 62;
      } else {
        const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
        const maxSpd = input.boost ? 128 : 84;
        if (input.brake) {
          speed = THREE.MathUtils.damp(speed, 0, 3.0, dt);
        } else if (throttle !== 0) {
          speed = THREE.MathUtils.clamp(speed + throttle * 52 * dt, 0, maxSpd);
        } else if (pos.y > 4) {
          speed = THREE.MathUtils.damp(speed, 44, 0.7, dt);
        }

        const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
        const pitchInput = (input.up ? 1 : 0) - (input.down ? 1 : 0);
        const airFactor = Math.min(1, speed / 14);
        yaw += steerInput * 1.55 * (0.45 + 0.55 * airFactor) * dt;
        roll = THREE.MathUtils.damp(roll, -steerInput * 0.5 * airFactor, 5.5, dt);
        pitch = THREE.MathUtils.damp(pitch, pitchInput * 0.4, 4.8, dt);

        const climbRate = input.up ? 42 : input.down ? -38 : 0;
        const fwdHoriz = Math.cos(pitch) * speed;
        pos.x = THREE.MathUtils.clamp(pos.x + Math.sin(yaw) * fwdHoriz * dt, -520, 520);
        pos.z = THREE.MathUtils.clamp(pos.z + Math.cos(yaw) * fwdHoriz * dt, -520, 520);
        pos.y += climbRate * Math.max(0.5, airFactor) * dt;

        const g = resolveGroundHeight(pos.x, pos.z, pos.y);
        if (pos.y < g.y) {
          pos.y = g.y;
          if (pitch < 0) pitch = 0;
        }
        pos.y = Math.min(pos.y, 240);
      }

      if (pos.y > 70) {
        const nearIsl = SKY_ISLAND_SURFACES.find((s) => Math.hypot(pos.x - s.x, pos.z - s.z) < 62);
        zoneLabel = `${nearIsl ? `Không phận ${nearIsl.name}` : 'Vùng trời Đảo Mây NEXUS'}${autopilot ? ' · Tự lái' : ''}`;
      } else {
        zoneLabel = `${resolveGroundHeight(pos.x, pos.z, pos.y).zone}${autopilot ? ' · Tự lái' : ''}`;
      }

      plane.position.copy(pos);
      plane.rotation.order = 'YXZ';
      plane.rotation.set(-pitch, yaw, roll);
      contrail.visible = speed > 18 && !insideView;
      stL.visible = Math.sin(wallElapsedSec * 8) > 0;
      stR.visible = Math.sin(wallElapsedSec * 8 + 1.5) > 0;

      if (insideView) {
        desiredCamPos.set(pos.x + Math.sin(yaw) * 7.2, pos.y + 3.0, pos.z + Math.cos(yaw) * 7.2);
        desiredTarget.set(
          pos.x + Math.sin(yaw) * 48,
          pos.y + 2.6 + Math.sin(pitch) * 32,
          pos.z + Math.cos(yaw) * 48
        );
      } else {
        desiredCamPos.set(pos.x - Math.sin(yaw) * 38, pos.y + 13.5 - pitch * 12, pos.z - Math.cos(yaw) * 38);
        desiredTarget.set(pos.x + Math.sin(yaw) * 18, pos.y + 2.5 + pitch * 8, pos.z + Math.cos(yaw) * 18);
      }
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, insideView ? 12 : 6.0, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, insideView ? 12 : 6.0, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, insideView ? 12 : 6.0, dt);
    controlsTarget.x = THREE.MathUtils.damp(controlsTarget.x, desiredTarget.x, insideView ? 14 : 7.5, dt);
    controlsTarget.y = THREE.MathUtils.damp(controlsTarget.y, desiredTarget.y, insideView ? 14 : 7.5, dt);
    controlsTarget.z = THREE.MathUtils.damp(controlsTarget.z, desiredTarget.z, insideView ? 14 : 7.5, dt);

    return true;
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

  return {
    root,
    setMode,
    switchVehicleKeepingPosition,
    boardFleetEntry,
    autoEnterAt,
    setAutopilot,
    setInsideView,
    teleport,
    getTelemetry,
    update,
    dispose,
  };
}
