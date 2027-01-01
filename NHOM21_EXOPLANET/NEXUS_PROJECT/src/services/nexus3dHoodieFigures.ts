import * as THREE from 'three';

export interface HoodieFigureRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  eyesGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  accentMeshes: THREE.Mesh[];
  blinkOffset: number;
  baseHipY: number;
}

export interface HoodieCitizenRig {
  root: THREE.Group;
  hips: THREE.Group;
  head: THREE.Group;
  eyesGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  mode: 'patrol' | 'chat' | 'concert';
  waypoints: Array<[number, number]>;
  speed: number;
  phase: number;
  blinkOffset: number;
  baseX: number;
  baseZ: number;
  faceAngle: number;
  baseHipY: number;
  isCrawling: boolean;
}

export type HoodieBellyCharm =
  | 'bowtie'
  | 'milk_badge'
  | 'belly_patch'
  | 'star_plush'
  | 'heart_patch'
  | 'buttons'
  | 'crescent_moon'
  | 'clover';

export type HoodieHeadDetail =
  | 'dino_curl'
  | 'tiny_ears'
  | 'bunny_lop'
  | 'cat_nub'
  | 'side_fin'
  | 'smooth';

// 48 completely distinct glossy pastel & vivid vinyl figurine colors
// First 6 closely honor the reference photo (Orange, Milk White, Matcha Lime, Sakura Pink, Sky Cyan, Sunny Yellow)
export const UNIQUE_HOODIE_PALETTE: number[] = [
  0xff8b2c, // 0: Tangerine Orange (Chairman / Hero ref 1)
  0xf8f9fc, // 1: Milk Cream White (Director / Hero ref 2)
  0xa9e05f, // 2: Matcha Lime Green (Gia Linh / Hero ref 3)
  0xf9bdd0, // 3: Sakura Pastel Pink (Crew 2 / Hero ref 4)
  0x5ec6e6, // 4: Sky Baby Cyan (Crew 1 / Hero ref 5)
  0xffc928, // 5: Sunny Star Yellow (Dancer Center / Hero ref 6)
  0xc084fc, // 6: Lavender Purple (Dancer 2)
  0xff6b8b, // 7: Strawberry Rose (Dancer 3)
  0x34d399, // 8: Fresh Mint Emerald (Dancer 4)
  0xfb7185, // 9: Coral Watermelon (Dancer 5)
  // 36+ completely distinct colors for every single resident citizen
  0x60a5fa, // 10: Periwinkle Sky
  0xfbbf24, // 11: Honey Marigold
  0xf472b6, // 12: Bubblegum Pink
  0x2dd4bf, // 13: Aqua Turquoise
  0xa78bfa, // 14: Soft Iris Violet
  0xfb923c, // 15: Apricot Peach
  0x4ade80, // 16: Spring Meadow Green
  0xe879f9, // 17: Orchid Magenta
  0x38bdf8, // 18: Cerulean Breeze
  0xfacc15, // 19: Buttercup Lemon
  0xfda4af, // 20: Blush Peony
  0x818cf8, // 21: Twilight Indigo
  0x86efac, // 22: Pistachio Cream
  0xfde047, // 23: Daffodil Glow
  0xd946ef, // 24: Berry Fuchsia
  0x22d3ee, // 25: Ice Cyan
  0xfca5a5, // 26: Pastel Melon
  0x93c5fd, // 27: Powder Blue
  0xd8b4fe, // 28: Lilac Mist
  0xfed7aa, // 29: Peach Yogurt
  0x6ee7b7, // 30: Jade Sorbet
  0xc4b5fd, // 31: Wisteria Pearl
  0xf9a8d4, // 32: Cotton Candy
  0x67e8f9, // 33: Glacier Mint
  0xfcd34d, // 34: Custard Gold
  0xbef264, // 35: Pear Lime
  0xef4444, // 36: Tết Lucky Red
  0x3b82f6, // 37: Cobalt Toy Blue
  0x10b981, // 38: Clover Green
  0xa855f7, // 39: Grape Jelly
  0xec4899, // 40: Raspberry Cream
  0x14b8a6, // 41: Teal Lagoon
  0xf59e0b, // 42: Amber Caramel
  0x6366f1, // 43: Blueberry Milk
  0x84cc16, // 44: Kiwi Splash
  0xe11d48, // 45: Ruby Lantern
  0x0ea5e9, // 46: Ocean Soda
  0x7c3aed, // 47: Velvet Plum
];

// Cached procedural soft rosy blush texture (zero hard circles!)
let cachedBlushTex: THREE.CanvasTexture | null = null;
function getSoftBlushTexture(): THREE.CanvasTexture {
  if (cachedBlushTex) return cachedBlushTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 118, 134, 0.88)');
  grad.addColorStop(0.55, 'rgba(255, 146, 158, 0.45)');
  grad.addColorStop(1, 'rgba(255, 170, 180, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  cachedBlushTex = new THREE.CanvasTexture(c);
  cachedBlushTex.colorSpace = THREE.SRGBColorSpace;
  return cachedBlushTex;
}

// Cached cute chest badge texture ("Milk", "NEXUS", "2050")
const cachedBadgeTextures = new Map<string, THREE.CanvasTexture>();
function getMilkBadgeTexture(label = 'Milk', bg = '#e11d48'): THREE.CanvasTexture {
  const key = `${label}_${bg}`;
  const existing = cachedBadgeTextures.get(key);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 160, 80);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 80, 42);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBadgeTextures.set(key, tex);
  return tex;
}

function makeStarGeometry(outerR = 0.145, innerR = 0.072, depth = 0.07): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
}

function makeHeartGeometry(size = 0.095): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -size * 0.85);
  s.bezierCurveTo(-size * 1.15, -size * 0.1, -size * 1.05, size * 0.9, 0, size * 0.35);
  s.bezierCurveTo(size * 1.05, size * 0.9, size * 1.15, -size * 0.1, 0, -size * 0.85);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
}

function buildBellyCharm(
  parent: THREE.Object3D,
  charm: HoodieBellyCharm,
  hoodieColor: number,
  accentColor: number,
  badgeLabel = 'Milk'
): THREE.Mesh[] {
  const extras: THREE.Mesh[] = [];
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.32,
    metalness: 0.06,
  });

  if (charm === 'bowtie') {
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 });
    const leftWing = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.11, 6), bowMat);
    leftWing.rotation.z = -Math.PI / 2;
    leftWing.position.set(-0.05, 0.16, 0.255);
    const rightWing = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.11, 6), bowMat);
    rightWing.rotation.z = Math.PI / 2;
    rightWing.position.set(0.05, 0.16, 0.255);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), bowMat);
    knot.position.set(0, 0.16, 0.27);
    parent.add(leftWing, rightWing, knot);

    // Cute green buttons down tummy (matches orange figurine!)
    const btnMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.28 });
    [0.05, -0.045].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), btnMat);
      btn.scale.set(1, 1, 0.55);
      btn.position.set(0, by, 0.258);
      parent.add(btn);
    });
    extras.push(knot);
  } else if (charm === 'milk_badge') {
    // Dark cute wing-ears badge with bright "Milk" / label center (matches white figurine!)
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.35 });
    const leftEar = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), darkMat);
    leftEar.scale.set(1.25, 0.85, 0.45);
    leftEar.position.set(-0.12, 0.04, 0.245);
    const rightEar = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), darkMat);
    rightEar.scale.set(1.25, 0.85, 0.45);
    rightEar.position.set(0.12, 0.04, 0.245);
    const centerGeo = new THREE.BoxGeometry(0.16, 0.085, 0.035);
    const centerMat = new THREE.MeshStandardMaterial({
      map: getMilkBadgeTexture(badgeLabel, hoodieColor === 0xf8f9fc ? '#e11d48' : '#0f172a'),
      roughness: 0.35,
    });
    const center = new THREE.Mesh(centerGeo, centerMat);
    center.position.set(0, 0.04, 0.26);
    parent.add(leftEar, rightEar, center);
    extras.push(center);
  } else if (charm === 'belly_patch') {
    // Big sunny yellow round patch (matches lime green figurine!)
    const patchMat = new THREE.MeshStandardMaterial({
      color: hoodieColor === 0xa9e05f ? 0xfacc15 : 0xfff7ed,
      roughness: 0.38,
    });
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), patchMat);
    patch.scale.set(1.05, 1.12, 0.32);
    patch.position.set(0, 0.03, 0.23);
    parent.add(patch);
    extras.push(patch);
  } else if (charm === 'star_plush') {
    // Plump 3D golden star held right in front (matches yellow figurine!)
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffe14d,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.22,
      roughness: 0.24,
    });
    const star = new THREE.Mesh(makeStarGeometry(0.135, 0.072, 0.065), starMat);
    star.position.set(0, 0.04, 0.25);
    parent.add(star);
    extras.push(star);
  } else if (charm === 'heart_patch') {
    const heartMat = new THREE.MeshStandardMaterial({
      color: hoodieColor === 0xf9bdd0 || hoodieColor === 0xf472b6 ? 0xffffff : 0xff5c8a,
      roughness: 0.3,
    });
    const heart = new THREE.Mesh(makeHeartGeometry(0.088), heartMat);
    heart.position.set(0, 0.06, 0.24);
    parent.add(heart);
    extras.push(heart);
  } else if (charm === 'buttons') {
    [0.12, 0.03, -0.06].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), accentMat);
      btn.scale.set(1, 1, 0.55);
      btn.position.set(0, by, 0.255);
      parent.add(btn);
      extras.push(btn);
    });
  } else if (charm === 'crescent_moon') {
    const moonMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.22,
      roughness: 0.26,
    });
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 8, 16, Math.PI * 1.35), moonMat);
    moon.rotation.z = Math.PI * 0.7;
    moon.position.set(0, 0.05, 0.26);
    parent.add(moon);
    extras.push(moon);
  } else {
    // clover / dot trio
    const cMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.3 });
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), cMat);
      leaf.scale.set(1, 1, 0.5);
      leaf.position.set(Math.cos(ang) * 0.048, 0.05 + Math.sin(ang) * 0.045, 0.255);
      parent.add(leaf);
    }
  }
  return extras;
}

function buildHoodDetail(
  head: THREE.Group,
  detail: HoodieHeadDetail,
  hoodMat: THREE.MeshStandardMaterial
) {
  if (detail === 'dino_curl' || detail === 'side_fin') {
    // Cute molded back hood curl/tail-like bump seen on the pastel figurines
    const fin1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), hoodMat);
    fin1.scale.set(0.68, 1.15, 0.9);
    fin1.position.set(-0.34, 0.35, -0.14);
    fin1.rotation.z = 0.45;
    head.add(fin1);

    const fin2 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), hoodMat);
    fin2.position.set(0, 0.62, -0.22);
    head.add(fin2);
  } else if (detail === 'tiny_ears') {
    ([-1, 1] as const).forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), hoodMat);
      ear.scale.set(0.95, 1.0, 0.65);
      ear.position.set(s * 0.28, 0.62, -0.05);
      head.add(ear);
    });
  } else if (detail === 'bunny_lop') {
    ([-1, 1] as const).forEach((s) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 6, 10), hoodMat);
      ear.position.set(s * 0.39, 0.34, -0.12);
      ear.rotation.z = s * 0.35;
      ear.rotation.x = 0.25;
      head.add(ear);
    });
  } else if (detail === 'cat_nub') {
    ([-1, 1] as const).forEach((s) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.17, 6), hoodMat);
      ear.position.set(s * 0.26, 0.64, -0.02);
      ear.rotation.z = s * -0.35;
      head.add(ear);
    });
  }
}

export function createHoodieFigureRig(opts: {
  hoodieColor: number;
  accentColor?: number;
  faceTone?: number;
  charm?: HoodieBellyCharm;
  badgeLabel?: string;
  headDetail?: HoodieHeadDetail;
  scale?: number;
  hasHoloPad?: boolean;
  hasBackTail?: boolean;
  blinkOffset?: number;
  isCrawling?: boolean;
  isSoftwareGl?: boolean;
}): HoodieFigureRig {
  const {
    hoodieColor,
    accentColor = 0xffffff,
    faceTone = 0xfff0e6,
    charm = 'bowtie',
    badgeLabel = 'Milk',
    headDetail = 'dino_curl',
    scale = 1,
    hasHoloPad = false,
    hasBackTail = true,
    blinkOffset = 0,
    isCrawling = false,
    isSoftwareGl = false,
  } = opts;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Glossy ceramic-vinyl blind-box material!
  const hoodMat = new THREE.MeshStandardMaterial({
    color: hoodieColor,
    roughness: 0.26,
    metalness: 0.04,
  });
  const hoodRimMat = new THREE.MeshStandardMaterial({
    color: hoodieColor,
    roughness: 0.22,
    metalness: 0.06,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    color: faceTone,
    roughness: 0.42,
    metalness: 0.01,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x161217,
    roughness: 0.05,
    metalness: 0.18,
  });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x7c5346, roughness: 0.65 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x8f434f, roughness: 0.5 });
  const blushMat = new THREE.MeshBasicMaterial({
    map: getSoftBlushTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });

  const accentMeshes: THREE.Mesh[] = [];
  const baseHipY = isCrawling ? 0.24 : 0.28;

  const hips = new THREE.Group();
  hips.position.y = baseHipY;
  root.add(hips);

  // Plump rounded onesie torso
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const bellyGeo = new THREE.CapsuleGeometry(0.245, 0.25, 8, 18);
  const belly = new THREE.Mesh(bellyGeo, hoodMat);
  belly.scale.set(1.06, 1.0, 0.94);
  belly.position.y = 0.16;
  belly.castShadow = !isSoftwareGl;
  torso.add(belly);

  // Cute tiny back dino/bunny tail (matches lime green/pink figurines!)
  if (hasBackTail) {
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), hoodMat);
    tail.scale.set(0.85, 0.95, 1.25);
    tail.position.set(0, 0.06, -0.25);
    torso.add(tail);
  }

  // Belly charm (bowtie, Milk badge, belly patch, 3D star, heart, buttons, etc.)
  const charmMeshes = buildBellyCharm(torso, charm, hoodieColor, accentColor, badgeLabel);
  accentMeshes.push(...charmMeshes);

  // Soft neck seam ring separating head from onesie body
  const neckSeam = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 8, 22), hoodRimMat);
  neckSeam.rotation.x = Math.PI / 2;
  neckSeam.position.set(0, 0.36, 0.01);
  torso.add(neckSeam);

  // Big glossy rounded Hooded Baby Head
  const head = new THREE.Group();
  head.position.set(0, 0.36, 0);
  torso.add(head);

  const hoodShell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), hoodMat);
  hoodShell.scale.set(1.06, 1.08, 0.98);
  hoodShell.position.set(0, 0.36, -0.02);
  hoodShell.castShadow = !isSoftwareGl;
  head.add(hoodShell);

  // Rolled soft front hood edge framing the ivory face cutout
  const hoodFrame = new THREE.Mesh(new THREE.TorusGeometry(0.328, 0.056, 10, 28), hoodRimMat);
  hoodFrame.scale.set(1.0, 1.08, 0.88);
  hoodFrame.position.set(0, 0.34, 0.25);
  head.add(hoodFrame);

  // Sculpted cute hood ears / dino curl / fin
  buildHoodDetail(head, headDetail, hoodMat);

  // Smooth ivory-peach chubby baby face recessed gently inside hood frame
  const faceMesh = new THREE.Mesh(new THREE.SphereGeometry(0.335, 22, 18), faceMat);
  faceMesh.scale.set(1.02, 1.08, 0.62);
  faceMesh.position.set(0, 0.335, 0.205);
  head.add(faceMesh);

  // Wide soft airbrushed rosy cheek blushes
  const blushGeo = new THREE.PlaneGeometry(0.21, 0.16);
  ([-1, 1] as const).forEach((s) => {
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(s * 0.185, 0.255, 0.398);
    blush.rotation.y = s * 0.26;
    head.add(blush);
  });

  // Tiny cute pinched baby nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), faceMat);
  nose.scale.set(1.15, 0.85, 0.85);
  nose.position.set(0, 0.3, 0.415);
  head.add(nose);

  // Tiny sweet arched "u" smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.011, 6, 14, Math.PI),
    mouthMat
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.24, 0.405);
  head.add(smile);

  // Soft tiny curved eyebrows
  ([-1, 1] as const).forEach((s) => {
    const brow = new THREE.Mesh(
      new THREE.TorusGeometry(0.042, 0.008, 6, 10, Math.PI * 0.7),
      browMat
    );
    brow.position.set(s * 0.12, 0.445, 0.382);
    brow.rotation.z = Math.PI * 0.15 + s * -0.06;
    head.add(brow);
  });

  // Eyes inside eyesGroup for blinking (closed sleepy ovals on crawling baby matching ref photo!)
  const eyesGroup = new THREE.Group();
  eyesGroup.position.set(0, 0.35, 0);
  head.add(eyesGroup);

  if (isCrawling) {
    const sleepyLineMat = new THREE.MeshStandardMaterial({ color: 0x7c5346, roughness: 0.55 });
    ([-1, 1] as const).forEach((s) => {
      const ovalEye = new THREE.Mesh(
        new THREE.TorusGeometry(0.052, 0.008, 6, 18),
        sleepyLineMat
      );
      ovalEye.scale.set(0.95, 1.18, 0.6);
      ovalEye.position.set(s * 0.118, 0, 0.402);
      eyesGroup.add(ovalEye);
    });
  } else {
    ([-1, 1] as const).forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), eyeMat);
      eye.scale.set(0.92, 1.15, 0.62);
      eye.position.set(s * 0.118, 0, 0.398);
      eyesGroup.add(eye);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), shineMat);
      shine.position.set(s * 0.118 - 0.014, 0.022, 0.428);
      eyesGroup.add(shine);
    });
  }

  // Chubby stubby rounded onesie arms
  const makeArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.255, 0.28, 0.02);
    torso.add(armPivot);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.14, 6, 12), hoodMat);
    sleeve.position.set(side * 0.03, -0.09, 0.03);
    sleeve.rotation.z = side * 0.55;
    sleeve.rotation.x = -0.35;
    sleeve.castShadow = !isSoftwareGl;
    armPivot.add(sleeve);

    return armPivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  if (hasHoloPad) {
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x00f5ff,
      emissive: 0x00f5ff,
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.9,
      roughness: 0.15,
    });
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.18), padMat);
    pad.position.set(0.08, -0.14, 0.22);
    pad.rotation.x = -0.45;
    rightArm.add(pad);
    accentMeshes.push(pad);
  }

  // Chubby stubby onesie legs / rounded feet sitting flush at y = 0
  const makeLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.115, 0.0, 0);
    hips.add(legPivot);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.12, 6, 12), hoodMat);
    leg.position.set(0, -0.14, 0.02);
    leg.castShadow = !isSoftwareGl;
    legPivot.add(leg);

    return legPivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Tummy-time adorable crawling pose (matches the blue figurine in the center bottom of the photo!)
  if (isCrawling) {
    torso.rotation.x = 1.25;
    torso.position.set(0, 0.02, -0.06);
    head.rotation.x = -1.18;
    head.position.set(0, 0.34, 0.06);
    leftArm.rotation.x = -1.1;
    rightArm.rotation.x = -1.1;
    leftLeg.rotation.x = 1.1;
    rightLeg.rotation.x = 1.1;
  }

  return {
    root,
    hips,
    torso,
    head,
    eyesGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    accentMeshes,
    blinkOffset,
    baseHipY,
  };
}

export function createDiverseHoodieCitizen(opts: {
  idx: number;
  mode: 'patrol' | 'chat' | 'concert';
  waypoints: Array<[number, number]>;
  baseX: number;
  baseZ: number;
  faceAngle?: number;
  speed?: number;
  scale?: number;
  accentMats: THREE.Material[];
  isSoftwareGl: boolean;
}): HoodieCitizenRig {
  const { idx, mode, waypoints, baseX, baseZ, faceAngle = 0, speed = 1.9, accentMats, isSoftwareGl } = opts;

  // Offset by +10 so heroes (0..4) and dancers (5..9) + all 36 citizens (10..45) EVERY SINGLE ONE has a UNIQUE color!
  const colorIdx = (10 + idx) % UNIQUE_HOODIE_PALETTE.length;
  const hoodieColor = UNIQUE_HOODIE_PALETTE[colorIdx];
  const accentColor = UNIQUE_HOODIE_PALETTE[(colorIdx + 17) % UNIQUE_HOODIE_PALETTE.length];

  const charms: HoodieBellyCharm[] = [
    'bowtie',
    'milk_badge',
    'belly_patch',
    'star_plush',
    'heart_patch',
    'buttons',
    'crescent_moon',
    'clover',
  ];
  const headDetails: HoodieHeadDetail[] = [
    'dino_curl',
    'tiny_ears',
    'bunny_lop',
    'cat_nub',
    'side_fin',
    'smooth',
  ];
  const faceTones = [0xfff2e8, 0xffe8dc, 0xffece2, 0xfee5d8];

  // Put 2 chatting park citizens into the adorable blue-baby crawling pose!
  const isCrawling = mode === 'chat' && (idx === 21 || idx === 25);

  const fig = createHoodieFigureRig({
    hoodieColor,
    accentColor,
    faceTone: faceTones[idx % faceTones.length],
    charm: charms[idx % charms.length],
    badgeLabel: idx % 3 === 0 ? 'Milk' : idx % 3 === 1 ? '2050' : 'Love',
    headDetail: headDetails[idx % headDetails.length],
    scale: (opts.scale ?? 0.96) * 1.15,
    hasBackTail: idx % 2 === 0,
    blinkOffset: idx * 0.61,
    isCrawling,
    isSoftwareGl,
  });

  fig.root.position.set(baseX, 0, baseZ);

  if (mode === 'concert') {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.36, 6),
      accentMats[idx % accentMats.length]
    );
    stick.position.set(0.08, -0.18, 0.14);
    stick.rotation.x = Math.PI * 0.35;
    fig.rightArm.add(stick);
  }

  return {
    root: fig.root,
    hips: fig.hips,
    head: fig.head,
    eyesGroup: fig.eyesGroup,
    leftArm: fig.leftArm,
    rightArm: fig.rightArm,
    leftLeg: fig.leftLeg,
    rightLeg: fig.rightLeg,
    mode,
    waypoints,
    speed,
    phase: idx * 0.85,
    blinkOffset: fig.blinkOffset,
    baseX,
    baseZ,
    faceAngle,
    baseHipY: fig.baseHipY,
    isCrawling,
  };
}
