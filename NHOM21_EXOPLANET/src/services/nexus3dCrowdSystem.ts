import * as THREE from 'three';

export type PersonRole = 'walker' | 'student' | 'tourist' | 'vendor' | 'shopper';
export type PersonActivity = 'walk' | 'idle' | 'sit' | 'chat' | 'shop' | 'wave';

export interface PathPoint {
  x: number;
  y: number;
  z: number;
}

export interface CrowdActivitySpot {
  x: number;
  y: number;
  z: number;
  rotY: number;
  role: PersonRole;
  activity: PersonActivity;
  scale?: number;
}

export interface CreatePersonOptions {
  role?: PersonRole;
  castShadow?: boolean;
  scale?: number;
}

export interface CrowdManagerOptions {
  isSoftwareGl?: boolean;
  activitySpots?: CrowdActivitySpot[];
}

const PALETTE = {
  skin: [0xf0c7a5, 0xe5b897, 0xd5a078, 0xc38c65, 0xb9825c],
  shirt: [
    0x3498db,
    0xe74c3c,
    0xecf0f1,
    0x27ae60,
    0xf39c12,
    0x9b59b6,
    0x1abc9c,
    0xff6b81,
    0x5f27cd,
    0xfeca57,
  ],
  studentShirt: [0xf8fafc, 0xdbeafe, 0xe0f2fe],
  studentBottom: [0x1e3a5f, 0x2c3e50, 0x334155],
  touristShirt: [0xf97316, 0x06b6d4, 0xfacc15, 0xec4899, 0x10b981],
  vendorApron: [0xd97706, 0x059669, 0xb91c1c, 0x2563eb],
  pants: [0x273449, 0x444444, 0x625547, 0x2c3e50, 0x475569],
  hair: [0x171717, 0x302219, 0x493326, 0x5c3d2e, 0x1f2937],
  hat: [0xf5deb3, 0xfef08a, 0x38bdf8, 0xf43f5e, 0xf8fafc],
  bag: [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xa855f7, 0xf472b6],
  backpack: [0x2563eb, 0xdc2626, 0x16a34a, 0xf59e0b, 0x7c3aed],
  cheek: 0xf2a699,
};

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// Shared geometries across ALL crowd characters (drastically reduces VRAM & draw overhead)
let sharedGeos: {
  sphere: THREE.SphereGeometry;
  capsule: THREE.CapsuleGeometry;
  box: THREE.BoxGeometry;
  cone: THREE.ConeGeometry;
  cyl: THREE.CylinderGeometry;
} | null = null;

function getSharedGeos() {
  if (!sharedGeos) {
    sharedGeos = {
      sphere: new THREE.SphereGeometry(1, 16, 12),
      capsule: new THREE.CapsuleGeometry(0.5, 1, 5, 10),
      box: new THREE.BoxGeometry(1, 1, 1),
      cone: new THREE.ConeGeometry(1, 1, 10),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
    };
  }
  return sharedGeos;
}

const materialCache = new Map<number, THREE.MeshStandardMaterial>();

function getMaterial(color: number): THREE.MeshStandardMaterial {
  let mat = materialCache.get(color);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.78,
      metalness: 0.04,
    });
    materialCache.set(color, mat);
  }
  return mat;
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  color: number,
  size: [number, number, number],
  position: [number, number, number],
  castShadow: boolean
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, getMaterial(color));
  mesh.scale.set(size[0], size[1], size[2]);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = castShadow;
  parent.add(mesh);
  return mesh;
}

export type AnimatePersonFn = (time: number, state: boolean | PersonActivity) => void;

/**
 * Stylized 3D animated-film human character builder with articulated neck, head,
 * eyes, pupils, ears, nose, mouth, arms, legs, knees, shoes, and role accessories.
 */
export function createPerson(options: CreatePersonOptions = {}): THREE.Group {
  const role: PersonRole = options.role ?? 'walker';
  const castShadow = options.castShadow ?? false;
  const geos = getSharedGeos();

  const person = new THREE.Group();
  person.userData.role = role;

  const skin = pick(PALETTE.skin);
  const shirt =
    role === 'student'
      ? pick(PALETTE.studentShirt)
      : role === 'tourist'
        ? pick(PALETTE.touristShirt)
        : pick(PALETTE.shirt);
  const pants = role === 'student' ? pick(PALETTE.studentBottom) : pick(PALETTE.pants);
  const hair = pick(PALETTE.hair);

  // Soft stylized torso wrapper so hip/sit/bob motion stays natural
  const bodyRoot = new THREE.Group();
  person.add(bodyRoot);

  // Torso (thân người mặc áo)
  addPart(bodyRoot, geos.capsule, shirt, [0.43, 0.34, 0.28], [0, 1.17, 0], castShadow);

  // Role-specific torso accessories
  if (role === 'student') {
    // Backpack (cặp sách học sinh)
    const bpColor = pick(PALETTE.backpack);
    addPart(bodyRoot, geos.box, bpColor, [0.34, 0.36, 0.16], [0, 1.2, -0.22], castShadow);
    addPart(bodyRoot, geos.box, 0xfef08a, [0.22, 0.08, 0.04], [0, 1.26, -0.31], false);
  } else if (role === 'vendor') {
    // Apron (tạp dề tiểu thương)
    const apronColor = pick(PALETTE.vendorApron);
    addPart(bodyRoot, geos.box, apronColor, [0.36, 0.44, 0.06], [0, 0.98, 0.155], castShadow);
    addPart(bodyRoot, geos.box, apronColor, [0.24, 0.18, 0.05], [0, 1.24, 0.15], false);
  } else if (role === 'tourist') {
    // Camera hanging on chest strap
    addPart(bodyRoot, geos.box, 0x1e293b, [0.16, 0.11, 0.09], [0, 1.14, 0.18], false);
    addPart(bodyRoot, geos.cyl, 0x94a3b8, [0.04, 0.05, 0.04], [0, 1.14, 0.23], false).rotation.x =
      Math.PI / 2;
  }

  // Neck (cổ)
  addPart(bodyRoot, geos.capsule, skin, [0.13, 0.09, 0.13], [0, 1.51, 0], castShadow);

  // Head group (đầu)
  const head = new THREE.Group();
  head.position.set(0, 1.73, 0);
  bodyRoot.add(head);

  addPart(head, geos.sphere, skin, [0.2, 0.23, 0.19], [0, 0, 0], castShadow);

  // Hair cap + varied hair styles for animated-film charm
  const hairStyle = Math.floor(Math.random() * 3);
  addPart(head, geos.sphere, hair, [0.208, 0.13, 0.198], [0, 0.145, -0.015], castShadow);
  if (hairStyle === 1) {
    // Hair bun / ponytail back
    addPart(head, geos.sphere, hair, [0.09, 0.09, 0.09], [0, 0.1, -0.21], false);
  } else if (hairStyle === 2) {
    // Soft bob framing sides
    addPart(head, geos.sphere, hair, [0.075, 0.14, 0.14], [-0.16, 0.02, -0.06], false);
    addPart(head, geos.sphere, hair, [0.075, 0.14, 0.14], [0.16, 0.02, -0.06], false);
  }

  // Hat accessories for tourists & street vendors
  if (role === 'tourist') {
    const hatCol = pick(PALETTE.hat);
    addPart(head, geos.cyl, hatCol, [0.28, 0.025, 0.28], [0, 0.21, 0], castShadow);
    addPart(head, geos.cyl, hatCol, [0.18, 0.1, 0.18], [0, 0.26, 0], castShadow);
  } else if (role === 'vendor') {
    // Traditional conical woven hat (nón lá)
    addPart(head, geos.cone, 0xf2d99b, [0.34, 0.2, 0.34], [0, 0.28, 0], castShadow);
  }

  // Eyes, pupils, eyebrows, rosy cheeks & ears
  for (const side of [-1, 1] as const) {
    addPart(head, geos.sphere, 0xffffff, [0.032, 0.036, 0.02], [side * 0.071, 0.03, 0.17], false);
    addPart(head, geos.sphere, 0x151515, [0.015, 0.02, 0.012], [side * 0.071, 0.03, 0.189], false);
    // Tiny eye specular highlight
    addPart(head, geos.sphere, 0xffffff, [0.006, 0.006, 0.005], [side * 0.066, 0.038, 0.197], false);
    // Eyebrow
    addPart(head, geos.box, hair, [0.052, 0.012, 0.012], [side * 0.071, 0.082, 0.175], false);
    // Soft blush cheek
    addPart(head, geos.sphere, PALETTE.cheek, [0.034, 0.018, 0.014], [side * 0.105, -0.04, 0.16], false);
    // Ear
    addPart(head, geos.sphere, skin, [0.035, 0.06, 0.035], [side * 0.195, 0, 0], false);
  }

  // Nose & smiling mouth
  addPart(head, geos.sphere, skin, [0.035, 0.045, 0.035], [0, -0.025, 0.19], false);
  addPart(head, geos.sphere, 0xa8584a, [0.048, 0.014, 0.015], [0, -0.092, 0.175], false);

  function makeArm(side: -1 | 1, withBag: boolean) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.25, 1.4, 0);
    bodyRoot.add(arm);

    addPart(arm, geos.capsule, shirt, [0.14, 0.14, 0.14], [0, -0.12, 0], castShadow);
    addPart(arm, geos.capsule, skin, [0.1, 0.14, 0.1], [0, -0.34, 0], castShadow);
    addPart(arm, geos.sphere, skin, [0.055, 0.07, 0.045], [0, -0.48, 0], false);

    if (withBag) {
      const bagCol = pick(PALETTE.bag);
      addPart(arm, geos.box, bagCol, [0.18, 0.24, 0.1], [side * 0.06, -0.63, 0], castShadow);
      addPart(arm, geos.box, 0xf8fafc, [0.1, 0.06, 0.02], [side * 0.06, -0.49, 0], false);
    }
    return arm;
  }

  function makeLeg(side: -1 | 1) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, 0.88, 0);
    bodyRoot.add(leg);

    addPart(leg, geos.capsule, pants, [0.17, 0.21, 0.17], [0, -0.18, 0], castShadow);

    const knee = new THREE.Group();
    knee.position.y = -0.38;
    leg.add(knee);

    addPart(knee, geos.capsule, pants, [0.145, 0.18, 0.145], [0, -0.17, 0], castShadow);
    addPart(knee, geos.box, 0x222222, [0.15, 0.13, 0.26], [0, -0.435, 0.06], castShadow);

    return { leg, knee };
  }

  const leftArm = makeArm(-1, false);
  const rightArm = makeArm(1, role === 'shopper');
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Full multi-state animation controller (walk, idle, sit, chat, shop, wave)
  const animate: AnimatePersonFn = (time: number, state: boolean | PersonActivity) => {
    const mode: PersonActivity =
      typeof state === 'boolean' ? (state ? 'walk' : 'idle') : state;

    if (mode === 'walk') {
      const swing = Math.sin(time * 7) * 0.45;
      bodyRoot.position.y = Math.abs(Math.cos(time * 7)) * 0.032;
      leftArm.rotation.set(-swing, 0, 0.06);
      rightArm.rotation.set(swing, 0, -0.06);
      leftLeg.leg.rotation.x = swing;
      rightLeg.leg.rotation.x = -swing;
      leftLeg.knee.rotation.x = Math.max(0, -swing * 0.9);
      rightLeg.knee.rotation.x = Math.max(0, swing * 0.9);
      head.rotation.set(0, Math.sin(time * 1.5) * 0.06, Math.cos(time * 3.5) * 0.02);
    } else if (mode === 'sit') {
      // Seated cleanly on park bench (hip dropped so legs bend 90°)
      bodyRoot.position.y = -0.35;
      leftLeg.leg.rotation.x = -Math.PI / 2 + 0.08;
      rightLeg.leg.rotation.x = -Math.PI / 2 + 0.08;
      leftLeg.knee.rotation.x = Math.PI / 2 - 0.12;
      rightLeg.knee.rotation.x = Math.PI / 2 - 0.12;
      leftArm.rotation.set(-0.35 + Math.sin(time * 1.2) * 0.05, 0, 0.12);
      rightArm.rotation.set(-0.35 + Math.cos(time * 1.4) * 0.06, 0, -0.12);
      head.rotation.set(Math.sin(time * 1.1) * 0.04, Math.sin(time * 0.8) * 0.22, 0);
    } else if (mode === 'wave') {
      bodyRoot.position.y = Math.abs(Math.sin(time * 3.2)) * 0.03;
      leftLeg.leg.rotation.x = 0;
      rightLeg.leg.rotation.x = 0;
      leftLeg.knee.rotation.x = 0;
      rightLeg.knee.rotation.x = 0;
      leftArm.rotation.set(-0.1, 0, 0.12);
      rightArm.rotation.set(-0.2, 0, -2.35 + Math.sin(time * 8.5) * 0.32);
      head.rotation.set(-0.04, Math.sin(time * 2.0) * 0.14, Math.sin(time * 4.2) * 0.05);
    } else if (mode === 'chat') {
      bodyRoot.position.y = Math.abs(Math.sin(time * 1.8)) * 0.018;
      leftLeg.leg.rotation.x = 0.04;
      rightLeg.leg.rotation.x = -0.04;
      leftLeg.knee.rotation.x = 0;
      rightLeg.knee.rotation.x = 0;
      leftArm.rotation.set(-0.32 + Math.sin(time * 2.6) * 0.2, 0, 0.14);
      rightArm.rotation.set(-0.48 + Math.cos(time * 3.1) * 0.28, 0, -0.16);
      head.rotation.set(Math.sin(time * 2.3) * 0.08, Math.sin(time * 1.3) * 0.18, 0);
    } else if (mode === 'shop') {
      bodyRoot.position.y = Math.abs(Math.sin(time * 2.1)) * 0.015;
      leftLeg.leg.rotation.x = 0;
      rightLeg.leg.rotation.x = 0;
      leftLeg.knee.rotation.x = 0;
      rightLeg.knee.rotation.x = 0;
      leftArm.rotation.set(-0.55 + Math.sin(time * 2.8) * 0.16, 0, 0.1);
      rightArm.rotation.set(-0.72 + Math.sin(time * 2.8 + 1.0) * 0.25, 0, -0.12);
      head.rotation.set(0.08 + Math.sin(time * 2.0) * 0.05, Math.sin(time * 1.2) * 0.12, 0);
    } else {
      // idle breathing
      bodyRoot.position.y = Math.sin(time * 2.0) * 0.012;
      leftLeg.leg.rotation.x = 0;
      rightLeg.leg.rotation.x = 0;
      leftLeg.knee.rotation.x = 0;
      rightLeg.knee.rotation.x = 0;
      leftArm.rotation.set(0, 0, 0.08 + Math.sin(time * 1.8) * 0.02);
      rightArm.rotation.set(0, 0, -0.08 - Math.sin(time * 1.8) * 0.02);
      head.rotation.set(0, Math.sin(time * 0.9) * 0.12, 0);
    }
  };

  person.userData.animate = animate;

  const baseScale =
    options.scale ??
    (role === 'student' ? 0.78 + Math.random() * 0.14 : 0.88 + Math.random() * 0.18);
  person.scale.setScalar(baseScale);

  return person;
}

interface WalkerAgent {
  mesh: THREE.Group;
  curve: THREE.CurvePath<THREE.Vector3>;
  length: number;
  progress: number;
  direction: 1 | -1;
  speed: number;
  phase: number;
  avoidX: number;
  avoidZ: number;
  curX: number;
  curY: number;
  curZ: number;
}

interface ActivityAgent {
  mesh: THREE.Group;
  activity: PersonActivity;
  phase: number;
  baseRotY: number;
}

const WALKER_ROLES: PersonRole[] = [
  'walker',
  'walker',
  'shopper',
  'student',
  'tourist',
  'walker',
  'shopper',
  'tourist',
];

/**
 * CrowdManager handles articulated pedestrians walking along real city sidewalks
 * with smooth spatial-grid collision avoidance, distance-based LOD animation,
 * plus stationary role-specific crowd activities (sitting, chatting, trading, waving).
 */
export class CrowdManager {
  public people: WalkerAgent[] = [];
  public actors: ActivityAgent[] = [];
  private time = 0;
  private frameCounter = 0;
  private scene: THREE.Scene;
  private paths: PathPoint[][];
  private grid = new Map<string, WalkerAgent[]>();
  private tmpPos = new THREE.Vector3();
  private tmpDir = new THREE.Vector3();

  constructor(
    scene: THREE.Scene,
    paths: PathPoint[][],
    count = 80,
    options: CrowdManagerOptions = {}
  ) {
    this.scene = scene;
    this.paths = paths.filter((path) => path.length >= 2);
    const castShadow = !options.isSoftwareGl;

    // 1. Spawn articulated walkers strictly along real city pedestrianPaths
    if (this.paths.length > 0) {
      const targetCount = options.isSoftwareGl ? Math.min(count, 54) : count;
      for (let i = 0; i < targetCount; i++) {
        const path = this.paths[i % this.paths.length];
        const points = path.map((p) => new THREE.Vector3(p.x, p.y, p.z));
        const curve = new THREE.CurvePath<THREE.Vector3>();
        for (let j = 0; j < points.length - 1; j++) {
          if (points[j].distanceTo(points[j + 1]) > 0.001) {
            curve.add(new THREE.LineCurve3(points[j], points[j + 1]));
          }
        }
        const length = curve.getLength();
        if (length < 0.1) continue;

        const role = WALKER_ROLES[i % WALKER_ROLES.length];
        const person = createPerson({ role, castShadow });
        const progress = ((i * 0.37) % 1 + Math.random() * 0.18) % 1;
        const startPos = curve.getPointAt(progress);
        person.position.copy(startPos);
        scene.add(person);

        this.people.push({
          mesh: person,
          curve,
          length,
          progress,
          direction: i % 2 === 0 ? 1 : -1,
          speed: role === 'student' ? 1.05 + Math.random() * 0.45 : 0.8 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          avoidX: 0,
          avoidZ: 0,
          curX: startPos.x,
          curY: startPos.y,
          curZ: startPos.z,
        });
      }
    }

    // 2. Spawn role-specific seated/chatting/trading/waving residents at real benches, markets, shops & schools
    const spots = options.activitySpots ?? [];
    const maxSpots = options.isSoftwareGl ? Math.min(spots.length, 32) : spots.length;
    for (let i = 0; i < maxSpots; i++) {
      const s = spots[i];
      const person = createPerson({
        role: s.role,
        castShadow,
        scale: s.scale,
      });
      person.position.set(s.x, s.y, s.z);
      person.rotation.y = s.rotY;
      scene.add(person);
      this.actors.push({
        mesh: person,
        activity: s.activity,
        phase: Math.random() * Math.PI * 2,
        baseRotY: s.rotY,
      });
    }
  }

  public update(deltaTime: number, cameraPos?: THREE.Vector3) {
    const dt = Math.min(Math.max(deltaTime, 0), 0.05);
    this.time += dt;
    this.frameCounter++;

    // Rebuild lightweight spatial hash grid (cellSize = 2.6) for collision avoidance
    this.grid.clear();
    const cellSize = 2.6;
    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      const key = `${Math.floor(p.curX / cellSize)},${Math.floor(p.curZ / cellSize)}`;
      let bucket = this.grid.get(key);
      if (!bucket) {
        bucket = [];
        this.grid.set(key, bucket);
      }
      bucket.push(p);
    }

    // Update walking pedestrians with smooth separation steering + LOD throttling
    const minDist = 1.05;
    const minDistSq = minDist * minDist;

    for (let i = 0; i < this.people.length; i++) {
      const p = this.people[i];
      p.progress += (p.direction * p.speed * dt) / p.length;

      if (p.progress >= 1) {
        p.progress = 1;
        p.direction = -1;
      } else if (p.progress <= 0) {
        p.progress = 0;
        p.direction = 1;
      }

      p.curve.getPointAt(p.progress, this.tmpPos);
      p.curve.getTangentAt(p.progress, this.tmpDir).multiplyScalar(p.direction);

      // Check neighboring cells for gentle collision avoidance
      let sepX = 0;
      let sepZ = 0;
      const cx = Math.floor(p.curX / cellSize);
      const cz = Math.floor(p.curZ / cellSize);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const bucket = this.grid.get(`${cx + ox},${cz + oz}`);
          if (!bucket) continue;
          for (let j = 0; j < bucket.length; j++) {
            const other = bucket[j];
            if (other === p) continue;
            const dx = p.curX - other.curX;
            const dz = p.curZ - other.curZ;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.0001 && dSq < minDistSq) {
              const d = Math.sqrt(dSq);
              const push = ((minDist - d) / minDist) * 0.55;
              sepX += (dx / d) * push;
              sepZ += (dz / d) * push;
            }
          }
        }
      }

      // Smoothly damp avoidance offset so people glide naturally around each other
      p.avoidX = THREE.MathUtils.clamp(p.avoidX + (sepX - p.avoidX) * Math.min(1, dt * 5), -0.95, 0.95);
      p.avoidZ = THREE.MathUtils.clamp(p.avoidZ + (sepZ - p.avoidZ) * Math.min(1, dt * 5), -0.95, 0.95);

      p.curX = this.tmpPos.x + p.avoidX;
      p.curY = this.tmpPos.y;
      p.curZ = this.tmpPos.z + p.avoidZ;
      p.mesh.position.set(p.curX, p.curY, p.curZ);
      p.mesh.rotation.y = Math.atan2(this.tmpDir.x, this.tmpDir.z);

      // Distance-based LOD: animate distant characters at half rate for silky FPS
      if (cameraPos) {
        const distSq = cameraPos.distanceToSquared(p.mesh.position);
        if (distSq > 140 * 140 && (i + this.frameCounter) % 3 !== 0) continue;
        if (distSq > 85 * 85 && (i + this.frameCounter) % 2 !== 0) continue;
      }

      const anim = p.mesh.userData.animate as AnimatePersonFn | undefined;
      if (anim) anim(this.time + p.phase, 'walk');
    }

    // Update seated, chatting, trading & waving actors
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i];
      if (cameraPos) {
        const distSq = cameraPos.distanceToSquared(a.mesh.position);
        if (distSq > 110 * 110 && (i + this.frameCounter) % 2 !== 0) continue;
      }
      if (a.activity === 'chat') {
        a.mesh.rotation.y = a.baseRotY + Math.sin(this.time * 0.7 + a.phase) * 0.14;
      }
      const anim = a.mesh.userData.animate as AnimatePersonFn | undefined;
      if (anim) anim(this.time + a.phase, a.activity);
    }
  }

  public setMidnightSparseMode(enabled: boolean) {
    for (let i = 0; i < this.people.length; i++) {
      this.people[i].mesh.visible = !enabled || i % 13 === 0;
    }
    for (let i = 0; i < this.actors.length; i++) {
      this.actors[i].mesh.visible = !enabled;
    }
  }

  public setVisibleCount(count: number) {
    const safeCount = Math.max(0, Math.floor(count));
    for (let i = 0; i < this.people.length; i++) {
      this.people[i].mesh.visible = i < safeCount;
    }
    // Keep bustling plaza actors alive when street crowd is high (>20), hide them indoors/rainy night
    const showActors = safeCount >= 30;
    for (let i = 0; i < this.actors.length; i++) {
      this.actors[i].mesh.visible = showActors;
    }
  }

  public dispose() {
    for (const p of this.people) {
      this.scene.remove(p.mesh);
    }
    for (const a of this.actors) {
      this.scene.remove(a.mesh);
    }
    this.people = [];
    this.actors = [];
    this.grid.clear();
  }
}

/**
 * Real pedestrianPaths extracted strictly from the actual sidewalks, plazas,
 * schools, markets, supermarkets & parks of the current NEXUS city layout!
 * ZERO random coordinates.
 */
export function buildRealCityPedestrianPaths(): PathPoint[][] {
  const swY = 0.16; // Matches raised Ring Boulevard sidewalk top height
  const plazaY = 0.04;

  return [
    // Inner Ring Boulevard (±86) raised INNER sidewalks (inside ±79.4)
    [
      { x: -78, y: swY, z: -79.4 },
      { x: 78, y: swY, z: -79.4 },
    ],
    [
      { x: 78, y: swY, z: 79.4 },
      { x: -78, y: swY, z: 79.4 },
    ],
    [
      { x: -79.4, y: swY, z: 78 },
      { x: -79.4, y: swY, z: -78 },
    ],
    [
      { x: 79.4, y: swY, z: -78 },
      { x: 79.4, y: swY, z: 78 },
    ],

    // Inner Ring Boulevard (±86) raised OUTER sidewalks (±92.6)
    [
      { x: -92.6, y: swY, z: -92.6 },
      { x: 92.6, y: swY, z: -92.6 },
    ],
    [
      { x: 92.6, y: swY, z: 92.6 },
      { x: -92.6, y: swY, z: 92.6 },
    ],
    [
      { x: -92.6, y: swY, z: 92.6 },
      { x: -92.6, y: swY, z: -92.6 },
    ],
    [
      { x: 92.6, y: swY, z: -92.6 },
      { x: 92.6, y: swY, z: 92.6 },
    ],

    // Central Civic Plaza & Nexus HQ front promenade
    [
      { x: -16, y: plazaY, z: 16 },
      { x: 14, y: plazaY, z: 16 },
      { x: 14, y: plazaY, z: -14 },
      { x: -16, y: plazaY, z: -14 },
    ],

    // West Neighborhood Park Fountain walkway (-24, -2)
    [
      { x: -31, y: plazaY, z: 5 },
      { x: -17, y: plazaY, z: 5 },
      { x: -17, y: plazaY, z: -9 },
      { x: -31, y: plazaY, z: -9 },
    ],

    // South Park tree-lined boulevard sidewalk
    [
      { x: -18, y: plazaY, z: 46.5 },
      { x: 24, y: plazaY, z: 46.5 },
    ],

    // School: Trường Tiểu học Nexus front promenade (52, 46)
    [
      { x: 38, y: plazaY, z: 36 },
      { x: 56, y: plazaY, z: 36 },
    ],

    // School: Mầm non Ánh Dương front walkway (-56, 60)
    [
      { x: -64, y: plazaY, z: 51 },
      { x: -46, y: plazaY, z: 51 },
    ],

    // School: Trường Quốc tế Horizon (-54, -52)
    [
      { x: -64, y: plazaY, z: -43 },
      { x: -44, y: plazaY, z: -43 },
    ],

    // Supermarket: Siêu thị Nexus Mart front walkway (36, 60)
    [
      { x: 25, y: plazaY, z: 52.5 },
      { x: 47, y: plazaY, z: 52.5 },
    ],

    // Supermarket: Metro Fresh Mart front walkway (-34, 62)
    [
      { x: -44, y: plazaY, z: 54 },
      { x: -24, y: plazaY, z: 54 },
    ],

    // Supermarket: Green Plaza Mart (46, -50)
    [
      { x: 35, y: plazaY, z: -42 },
      { x: 57, y: plazaY, z: -42 },
    ],

    // Grand Shopping Mall front plaza (0, -106)
    [
      { x: -19, y: swY, z: -96.5 },
      { x: 19, y: swY, z: -96.5 },
    ],

    // Grand Cinema IMAX red carpet plaza (0, 106)
    [
      { x: -16, y: swY, z: 97.5 },
      { x: 16, y: swY, z: 97.5 },
    ],

    // Phố Café & Bánh Ngọt outdoor walkway (64, 106)
    [
      { x: 52, y: swY, z: 99.5 },
      { x: 76, y: swY, z: 99.5 },
    ],

    // Chợ Đêm & Ẩm Thực outdoor food street (-64, 106)
    [
      { x: -76, y: swY, z: 99.5 },
      { x: -52, y: swY, z: 99.5 },
    ],

    // Công viên & Vòng Quay Ferris Wheel promenade (111, -34)
    [
      { x: 99, y: plazaY, z: -49 },
      { x: 99, y: plazaY, z: -19 },
    ],

    // Outer North & South Ring 1 raised sidewalks (z = ±166.5)
    [
      { x: -140, y: swY, z: -166.5 },
      { x: 140, y: swY, z: -166.5 },
    ],
    [
      { x: -140, y: swY, z: 166.5 },
      { x: 140, y: swY, z: 166.5 },
    ],

    // Dance Studio Cyber Stage approach plaza (24, 12)
    [
      { x: 16, y: plazaY, z: 22.8 },
      { x: 31, y: plazaY, z: 22.8 },
    ],
  ];
}

/**
 * Exact real-world activity placements across benches (sit), markets/cafés (vendor/shop),
 * supermarkets (shopper), schools (student/wave), parks (tourist), and plazas (chat).
 */
export function buildRealCityActivitySpots(): CrowdActivitySpot[] {
  return [
    // === 6 REAL PARK BENCHES (Seated citizens!) ===
    { x: -24, y: 0.0, z: 2.75, rotY: Math.PI, role: 'walker', activity: 'sit', scale: 0.94 },
    { x: -24, y: 0.0, z: -6.75, rotY: 0, role: 'tourist', activity: 'sit', scale: 0.92 },
    { x: -28.75, y: 0.0, z: -2, rotY: Math.PI / 2, role: 'walker', activity: 'sit', scale: 0.9 },
    { x: -19.25, y: 0.0, z: -2, rotY: -Math.PI / 2, role: 'student', activity: 'sit', scale: 0.84 },
    { x: 18, y: 0.0, z: -19, rotY: 0.4, role: 'walker', activity: 'sit', scale: 0.95 },
    { x: -14, y: 0.0, z: 30, rotY: -0.3, role: 'shopper', activity: 'sit', scale: 0.91 },

    // === CHỢ ĐÊM & ẨM THỰC (-64, 106): Vendors & Shoppers ===
    { x: -72, y: 0.14, z: 103.5, rotY: Math.PI, role: 'vendor', activity: 'shop' },
    { x: -72, y: 0.14, z: 101.6, rotY: 0, role: 'shopper', activity: 'shop' },
    { x: -64, y: 0.14, z: 103.5, rotY: Math.PI, role: 'vendor', activity: 'wave' },
    { x: -64, y: 0.14, z: 101.5, rotY: 0, role: 'shopper', activity: 'chat' },
    { x: -56, y: 0.14, z: 103.5, rotY: Math.PI, role: 'vendor', activity: 'shop' },
    { x: -56, y: 0.14, z: 101.5, rotY: 0, role: 'tourist', activity: 'shop' },

    // === PHỐ CAFÉ & BÁNH NGỌT (64, 106): Vendors & Friends Chatting ===
    { x: 56, y: 0.14, z: 103.5, rotY: Math.PI, role: 'vendor', activity: 'shop' },
    { x: 56, y: 0.14, z: 101.4, rotY: 0, role: 'shopper', activity: 'chat' },
    { x: 64, y: 0.14, z: 103.5, rotY: Math.PI, role: 'vendor', activity: 'wave' },
    { x: 65, y: 0.14, z: 101.2, rotY: -0.5, role: 'tourist', activity: 'chat' },
    { x: 72, y: 0.14, z: 101.4, rotY: 0.4, role: 'walker', activity: 'chat' },

    // === SUPERMARKETS: Shoppers & Vendors trading ===
    { x: 32, y: 0.14, z: 54.0, rotY: Math.PI, role: 'vendor', activity: 'wave' },
    { x: 33.4, y: 0.14, z: 52.6, rotY: 0.2, role: 'shopper', activity: 'shop' },
    { x: 39.5, y: 0.14, z: 52.8, rotY: -0.6, role: 'shopper', activity: 'chat' },
    { x: -32, y: 0.14, z: 55.2, rotY: Math.PI, role: 'vendor', activity: 'shop' },
    { x: -34.2, y: 0.14, z: 53.6, rotY: 0.1, role: 'shopper', activity: 'shop' },
    { x: 44, y: 0.14, z: -43.0, rotY: 0, role: 'shopper', activity: 'shop' },
    { x: 45.6, y: 0.14, z: -43.2, rotY: -2.4, role: 'shopper', activity: 'chat' },
    { x: -62, y: 0.14, z: 16, rotY: Math.PI / 2, role: 'shopper', activity: 'shop' },

    // === SCHOOLS: Students chatting & waving ===
    { x: 48, y: 0.08, z: 38, rotY: -0.8, role: 'student', activity: 'wave' },
    { x: 49.5, y: 0.08, z: 37.5, rotY: 1.9, role: 'student', activity: 'chat' },
    { x: -53, y: 0.08, z: 53, rotY: 0.5, role: 'student', activity: 'wave' },
    { x: -51.5, y: 0.08, z: 52.8, rotY: -2.1, role: 'student', activity: 'chat' },
    { x: -52, y: 0.08, z: -44, rotY: 0.4, role: 'student', activity: 'chat' },
    { x: -50.6, y: 0.08, z: -44.2, rotY: -2.3, role: 'student', activity: 'wave' },

    // === PARK & FERRIS WHEEL TOURISTS (111, -34) ===
    { x: 102, y: 0.12, z: -30, rotY: Math.PI / 2, role: 'tourist', activity: 'wave' },
    { x: 101.5, y: 0.12, z: -26, rotY: 1.1, role: 'tourist', activity: 'chat' },
    { x: 101.8, y: 0.12, z: -24.5, rotY: -1.6, role: 'walker', activity: 'chat' },

    // === GRAND MALL (0, -106) & CINEMA IMAX (0, 106) ===
    { x: -4, y: 0.14, z: -96.5, rotY: 0, role: 'shopper', activity: 'wave' },
    { x: 4, y: 0.14, z: -96.5, rotY: -0.4, role: 'shopper', activity: 'chat' },
    { x: 5.4, y: 0.14, z: -96.3, rotY: 2.3, role: 'tourist', activity: 'chat' },
    { x: -3.2, y: 0.14, z: 97.5, rotY: Math.PI, role: 'tourist', activity: 'wave' },
    { x: 3.4, y: 0.14, z: 97.5, rotY: -2.5, role: 'walker', activity: 'chat' },
    { x: 4.8, y: 0.14, z: 97.7, rotY: 0.9, role: 'tourist', activity: 'chat' },

    // === DANCE STUDIO STAGE CHEERING AUDIENCE (24, 12) ===
    { x: 19.2, y: 0.04, z: 21.8, rotY: 2.75, role: 'tourist', activity: 'wave' },
    { x: 21.4, y: 0.04, z: 22.3, rotY: 2.9, role: 'student', activity: 'wave' },
    { x: 23.6, y: 0.04, z: 22.5, rotY: Math.PI, role: 'walker', activity: 'wave' },
    { x: 25.8, y: 0.04, z: 22.3, rotY: -2.9, role: 'shopper', activity: 'wave' },
    { x: 28.0, y: 0.04, z: 21.9, rotY: -2.7, role: 'tourist', activity: 'wave' },
    { x: 29.8, y: 0.04, z: 21.2, rotY: -2.5, role: 'walker', activity: 'chat' },

    // === HOSPITAL (-109, 42) & STADIUM (-110, -28) ===
    { x: -97, y: 0.14, z: 41, rotY: Math.PI / 2, role: 'walker', activity: 'chat' },
    { x: -97, y: 0.14, z: 42.5, rotY: -Math.PI / 2, role: 'shopper', activity: 'chat' },
  ];
}
