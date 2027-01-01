/**
 * Stylized 3D Northern Vietnamese Characters, Antique River Lantern & Bloom GhostLights
 * for Film 03: "Ma trơi bên bờ sông" (420 seconds / 8 scenes).
 * Matches attached character design sheets:
 * - Minh: sky-blue collared short-sleeve shirt, belt, dark navy trousers
 * - Ông lão: cream open jacket, warm brown vest, slate-blue scarf, grey hair
 * - Người bí ẩn: flowing ivory traditional robe with trailing silk ribbons & warm glowing lantern
 * - GhostLights: cyan/gold wisp orbs with additive Bloom glow halos, rising flame wisps & water reflections
 */
import * as THREE from 'three';

const PALETTE = {
  skin: [0xefc4a2, 0xe5b897, 0xd5a078, 0xb9825c],
  shirt: [0x3498db, 0xe74c3c, 0xecf0f1, 0x27ae60, 0xf39c12, 0x9b59b6],
  pants: [0x273449, 0x444444, 0x625547],
  hair: [0x171717, 0x302219, 0x493326],
};

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

let sharedSphereGeo: THREE.SphereGeometry | null = null;
let sharedCapsuleGeo: THREE.CapsuleGeometry | null = null;
let sharedBoxGeo: THREE.BoxGeometry | null = null;
let sharedCylGeo: THREE.CylinderGeometry | null = null;
let sharedGlowTex: THREE.CanvasTexture | null = null;
let sharedWispTex: THREE.CanvasTexture | null = null;
const matCache = new Map<string, THREE.MeshStandardMaterial>();

function getGeos() {
  if (!sharedSphereGeo) sharedSphereGeo = new THREE.SphereGeometry(1, 20, 16);
  if (!sharedCapsuleGeo) sharedCapsuleGeo = new THREE.CapsuleGeometry(0.5, 1, 6, 12);
  if (!sharedBoxGeo) sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  if (!sharedCylGeo) sharedCylGeo = new THREE.CylinderGeometry(0.5, 0.62, 1, 18);
  return {
    sphere: sharedSphereGeo,
    capsule: sharedCapsuleGeo,
    box: sharedBoxGeo,
    cyl: sharedCylGeo,
  };
}

function getMat(color: number, roughness = 0.78, metalness = 0.04): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}`;
  let mat = matCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    matCache.set(key, mat);
  }
  return mat;
}

function getGlowTexture(): THREE.CanvasTexture {
  if (sharedGlowTex) return sharedGlowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.5, 'rgba(200,245,255,0.32)');
  grad.addColorStop(0.8, 'rgba(120,210,255,0.08)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  sharedGlowTex = new THREE.CanvasTexture(canvas);
  sharedGlowTex.colorSpace = THREE.SRGBColorSpace;
  return sharedGlowTex;
}

function getWispFlameTexture(): THREE.CanvasTexture {
  if (sharedWispTex) return sharedWispTex;
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Ethereal teardrop rising flame tendril inspired by reference image
  const core = ctx.createRadialGradient(w * 0.5, h * 0.78, 4, w * 0.5, h * 0.68, w * 0.46);
  core.addColorStop(0.0, 'rgba(255,255,255,1)');
  core.addColorStop(0.35, 'rgba(210,250,255,0.75)');
  core.addColorStop(0.7, 'rgba(110,220,255,0.18)');
  core.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 4; i++) {
    const grad = ctx.createLinearGradient(0, h * 0.85, 0, h * 0.08);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.8)');
    grad.addColorStop(0.45, 'rgba(160,240,255,0.42)');
    grad.addColorStop(1.0, 'rgba(100,210,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 8 - i * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const ox = w * 0.5 + (i - 1.5) * 9;
    ctx.moveTo(ox, h * 0.82);
    ctx.bezierCurveTo(
      ox - 18 + i * 10,
      h * 0.56,
      ox + 22 - i * 8,
      h * 0.34,
      w * 0.5 + Math.sin(i * 1.9) * 16,
      h * 0.08
    );
    ctx.stroke();
  }

  sharedWispTex = new THREE.CanvasTexture(canvas);
  sharedWispTex.colorSpace = THREE.SRGBColorSpace;
  return sharedWispTex;
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  color: number,
  size: [number, number, number],
  position: [number, number, number],
  roughness = 0.78,
  metalness = 0.04
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, getMat(color, roughness, metalness));
  mesh.scale.set(size[0], size[1], size[2]);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export interface RiverPersonOptions {
  skinColor?: number;
  shirtColor?: number;
  pantsColor?: number;
  hairColor?: number;
  scale?: number;
  role?: 'citizen' | 'minh' | 'old_man' | 'mysterious_woman';
}

export interface RiverPersonRig extends THREE.Group {
  userData: {
    animate: (
      time: number,
      walking?: boolean,
      speaking?: boolean,
      extra?: {
        sit?: boolean;
        headTilt?: number;
        headYaw?: number;
        armRightRaise?: number;
        armLeftRaise?: number;
        leanForward?: number;
      }
    ) => void;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    lanternMount?: THREE.Group;
  };
}

/**
 * Creates a composite 3D stylized Vietnamese lantern with bamboo handle,
 * dark wood top/bottom rims, warm glowing rice-paper body, candle wick & brass tassel.
 */
export function createAntiqueRiverLantern(withNote = false): {
  group: THREE.Group;
  flameLight: THREE.PointLight;
  paperMat: THREE.MeshStandardMaterial;
  halo: THREE.Sprite;
  noteMesh: THREE.Mesh | null;
} {
  const g = new THREE.Group();
  const geos = getGeos();

  // Bamboo handle / bail
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.012, 8, 18, Math.PI),
    getMat(0x8b6a43, 0.72, 0.08)
  );
  handle.position.set(0, 0.28, 0);
  g.add(handle);

  // Top & bottom dark wooden rims
  const topRim = new THREE.Mesh(geos.cyl, getMat(0x3a2618, 0.62, 0.15));
  topRim.scale.set(0.17, 0.045, 0.17);
  topRim.position.set(0, 0.26, 0);
  g.add(topRim);

  const botRim = new THREE.Mesh(geos.cyl, getMat(0x3a2618, 0.62, 0.15));
  botRim.scale.set(0.16, 0.045, 0.16);
  botRim.position.set(0, 0.025, 0);
  g.add(botRim);

  // Glowing translucent rice-paper lantern chamber
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xffa838,
    emissiveIntensity: 2.3,
    roughness: 0.48,
    transparent: true,
    opacity: 0.92,
  });
  const shade = new THREE.Mesh(geos.sphere, paperMat);
  shade.scale.set(0.115, 0.145, 0.115);
  shade.position.set(0, 0.145, 0);
  g.add(shade);

  // Vertical bamboo ribs around lantern
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(geos.box, getMat(0x4a311e, 0.72));
    rib.scale.set(0.012, 0.23, 0.012);
    rib.position.set(Math.cos(a) * 0.112, 0.145, Math.sin(a) * 0.112);
    g.add(rib);
  }

  // Bottom brass tassel finial
  const finial = new THREE.Mesh(geos.sphere, getMat(0xc99c3c, 0.34, 0.72));
  finial.scale.set(0.024, 0.045, 0.024);
  finial.position.set(0, -0.025, 0);
  g.add(finial);

  // Additive soft Bloom-style halo sprite
  const haloMat = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color: 0xffba52,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(0.95, 0.95, 1);
  halo.position.set(0, 0.145, 0);
  g.add(halo);

  // Local warm candle point light
  const flameLight = new THREE.PointLight(0xffb44c, 2.2, 7.5, 2);
  flameLight.position.set(0, 0.145, 0);
  g.add(flameLight);

  // Optional folded parchment message note tucked inside lantern
  let noteMesh: THREE.Mesh | null = null;
  if (withNote) {
    noteMesh = new THREE.Mesh(geos.box, getMat(0xf4e3ba, 0.85));
    noteMesh.scale.set(0.11, 0.065, 0.012);
    noteMesh.position.set(0.02, 0.11, 0.125);
    noteMesh.rotation.z = -0.18;
    g.add(noteMesh);
  }

  return { group: g, flameLight, paperMat, halo, noteMesh };
}

/**
 * Required createPerson() factory upgraded for Northern Vietnamese animated 3D quality.
 * Bottom-centered at y = 0 so every actor rests flush on the ground.
 */
export function createPerson(options: RiverPersonOptions = {}): RiverPersonRig {
  const person = new THREE.Group() as RiverPersonRig;
  const geos = getGeos();
  const role = options.role ?? 'citizen';

  const skin =
    options.skinColor ??
    (role === 'minh'
      ? 0xf0c7a8
      : role === 'old_man'
        ? 0xdab08c
        : role === 'mysterious_woman'
          ? 0xf5d6bf
          : pick(PALETTE.skin));

  const shirt =
    options.shirtColor ??
    (role === 'minh'
      ? 0x57b8e8
      : role === 'old_man'
        ? 0xe3dcc8
        : role === 'mysterious_woman'
          ? 0xf0ece2
          : pick(PALETTE.shirt));

  const pants =
    options.pantsColor ??
    (role === 'minh'
      ? 0x202b36
      : role === 'old_man'
        ? 0x33373d
        : role === 'mysterious_woman'
          ? 0xdad6ce
          : pick(PALETTE.pants));

  const hair =
    options.hairColor ??
    (role === 'old_man' ? 0xcfd4da : role === 'minh' || role === 'mysterious_woman' ? 0x171717 : pick(PALETTE.hair));

  const isWoman = role === 'mysterious_woman';

  // Inner body pivot allows smooth crouch/sit/lean
  const body = new THREE.Group();
  person.add(body);

  // Torso
  if (role === 'old_man') {
    // Terracotta knit vest inside + cream open jacket flanks + slate-blue scarf
    addPart(body, geos.capsule, 0x9c6238, [0.39, 0.34, 0.25], [0, 1.15, 0.015], 0.86);
    addPart(body, geos.capsule, shirt, [0.16, 0.35, 0.27], [-0.155, 1.15, 0], 0.84);
    addPart(body, geos.capsule, shirt, [0.16, 0.35, 0.27], [0.155, 1.15, 0], 0.84);
    // Slate-blue draped Northern vest scarf
    addPart(body, geos.box, 0x4b5f7a, [0.065, 0.56, 0.06], [-0.125, 1.24, 0.14], 0.82);
    addPart(body, geos.box, 0x4b5f7a, [0.065, 0.56, 0.06], [0.125, 1.24, 0.14], 0.82);
    // Inner cream shirt collar
    addPart(body, geos.box, 0xeee9dc, [0.14, 0.12, 0.08], [0, 1.38, 0.1], 0.8);
  } else if (isWoman) {
    // Traditional flowing ivory Ao Giao Linh upper robe with subtle blue collar trim
    addPart(body, geos.capsule, shirt, [0.36, 0.38, 0.24], [0, 1.18, 0], 0.56);
    addPart(body, geos.box, 0x8ea9be, [0.19, 0.055, 0.04], [0, 1.39, 0.11], 0.58);
    // Flowing layered silk skirt (bottom rests cleanly on ground!)
    const skirtGeo = new THREE.ConeGeometry(0.46, 1.05, 22, 1, false);
    const skirt = new THREE.Mesh(skirtGeo, getMat(0xe8e4da, 0.52));
    skirt.scale.set(0.95, 1, 0.88);
    skirt.position.set(0, 0.53, 0);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    body.add(skirt);
    // Inner pale celadon hem peeking gently
    const innerHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 0.16, 18),
      getMat(0x9fb8c7, 0.58)
    );
    innerHem.position.set(0, 0.08, 0);
    body.add(innerHem);
    // Two animated trailing silk ribbons floating from shoulders
    const ribbonL = new THREE.Mesh(geos.box, getMat(0xf4f0e8, 0.48));
    ribbonL.scale.set(0.055, 0.92, 0.015);
    ribbonL.position.set(-0.14, 1.05, -0.2);
    ribbonL.rotation.x = 0.24;
    body.add(ribbonL);
    const ribbonR = new THREE.Mesh(geos.box, getMat(0xf4f0e8, 0.48));
    ribbonR.scale.set(0.055, 0.85, 0.015);
    ribbonR.position.set(0.14, 1.08, -0.2);
    ribbonR.rotation.x = 0.2;
    body.add(ribbonR);
    body.userData.ribbonL = ribbonL;
    body.userData.ribbonR = ribbonR;
  } else {
    // Minh & general citizens (with collar & belt buckle for Minh)
    addPart(body, geos.capsule, shirt, [0.42, 0.34, 0.27], [0, 1.17, 0], 0.72);
    if (role === 'minh') {
      // Neat shirt collar + chest pocket + buttons + dark belt with buckle
      addPart(body, geos.box, 0x4caee0, [0.11, 0.06, 0.08], [-0.075, 1.4, 0.1], 0.68);
      addPart(body, geos.box, 0x4caee0, [0.11, 0.06, 0.08], [0.075, 1.4, 0.1], 0.68);
      addPart(body, geos.box, 0x42a1d1, [0.075, 0.075, 0.015], [0.1, 1.24, 0.135], 0.7);
      for (let i = 0; i < 3; i++) {
        addPart(body, geos.sphere, 0x1e2b3a, [0.012, 0.012, 0.012], [0, 1.32 - i * 0.085, 0.14], 0.4);
      }
      addPart(body, geos.box, 0x161a1e, [0.41, 0.06, 0.28], [0, 0.96, 0], 0.46, 0.2);
      addPart(body, geos.box, 0xcad0d6, [0.06, 0.048, 0.025], [0, 0.96, 0.145], 0.28, 0.85);
    }
  }

  // Neck
  addPart(body, geos.capsule, skin, [0.125, 0.09, 0.125], [0, 1.5, 0], 0.68);

  // Head & expressive animated face
  const head = new THREE.Group();
  head.position.set(0, 1.72, 0);
  body.add(head);

  addPart(head, geos.sphere, skin, [0.195, 0.22, 0.185], [0, 0, 0], 0.66);

  if (isWoman) {
    // Sleek pinned traditional bun + white ribbon tie
    addPart(head, geos.sphere, hair, [0.206, 0.14, 0.198], [0, 0.12, -0.02], 0.68);
    addPart(head, geos.sphere, hair, [0.09, 0.09, 0.09], [0, 0.16, -0.18], 0.65);
    addPart(head, geos.box, 0xf2eee4, [0.055, 0.024, 0.024], [0, 0.21, -0.16], 0.55);
  } else if (role === 'old_man') {
    // Swept silver-grey hair with slightly receding crown
    addPart(head, geos.sphere, hair, [0.205, 0.1, 0.192], [0, 0.14, -0.04], 0.84);
    addPart(head, geos.sphere, hair, [0.065, 0.085, 0.085], [-0.185, 0.08, -0.04], 0.84);
    addPart(head, geos.sphere, hair, [0.065, 0.085, 0.085], [0.185, 0.08, -0.04], 0.84);
  } else {
    // Stylized slicked animated hair
    addPart(head, geos.sphere, hair, [0.206, 0.125, 0.196], [0, 0.145, -0.015], 0.72);
    if (role === 'minh') {
      addPart(head, geos.sphere, hair, [0.14, 0.075, 0.13], [0.02, 0.2, 0.08], 0.65);
    }
  }

  for (const side of [-1, 1]) {
    // Eyes
    addPart(head, geos.sphere, 0xffffff, [0.032, 0.036, 0.02], [side * 0.07, 0.028, 0.168], 0.3);
    addPart(head, geos.sphere, 0x151515, [0.016, 0.021, 0.012], [side * 0.07, 0.028, 0.186], 0.2);
    // Eyebrows
    addPart(
      head,
      geos.box,
      role === 'old_man' ? 0xb4bac2 : 0x201815,
      [0.06, 0.014, 0.016],
      [side * 0.07, 0.082, 0.165],
      0.85
    );
    // Ears
    addPart(head, geos.sphere, skin, [0.034, 0.056, 0.032], [side * 0.192, 0, 0], 0.72);
  }

  // Nose
  addPart(head, geos.sphere, skin, [0.032, 0.042, 0.034], [0, -0.025, 0.188], 0.68);
  // Subtle warm cheeks
  addPart(head, geos.sphere, 0xe8a596, [0.038, 0.022, 0.014], [-0.11, -0.04, 0.15], 0.85);
  addPart(head, geos.sphere, 0xe8a596, [0.038, 0.022, 0.014], [0.11, -0.04, 0.15], 0.85);
  // Mouth (animated for speaking lip-sync)
  const mouth = addPart(head, geos.sphere, 0x995848, [0.046, 0.012, 0.015], [0, -0.09, 0.172], 0.65);

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.245, 1.38, 0);
    body.add(arm);

    if (isWoman) {
      // Wide flowing silk traditional sleeve
      addPart(arm, geos.capsule, shirt, [0.16, 0.34, 0.18], [0, -0.22, 0], 0.54);
      addPart(arm, geos.sphere, skin, [0.048, 0.058, 0.04], [0, -0.46, 0.02], 0.66);
    } else {
      addPart(arm, geos.capsule, shirt, [0.14, 0.14, 0.14], [0, -0.12, 0], 0.74);
      addPart(arm, geos.capsule, skin, [0.095, 0.14, 0.095], [0, -0.34, 0], 0.68);
      addPart(arm, geos.sphere, skin, [0.052, 0.066, 0.044], [0, -0.47, 0], 0.68);
    }
    return arm;
  };

  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.108, 0.88, 0);
    body.add(leg);

    addPart(leg, geos.capsule, pants, [0.165, 0.21, 0.165], [0, -0.18, 0], 0.76);
    const knee = new THREE.Group();
    knee.position.y = -0.38;
    leg.add(knee);

    addPart(knee, geos.capsule, pants, [0.14, 0.18, 0.14], [0, -0.17, 0], 0.76);
    addPart(knee, geos.box, role === 'minh' ? 0x16191e : 0x222222, [0.145, 0.12, 0.25], [0, -0.44, 0.06], 0.42, 0.15);
    return { leg, knee };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const leftLeg = isWoman ? null : makeLeg(-1);
  const rightLeg = isWoman ? null : makeLeg(1);

  let lanternMount: THREE.Group | undefined;
  if (isWoman) {
    lanternMount = new THREE.Group();
    lanternMount.position.set(0, -0.46, 0.12);
    rightArm.add(lanternMount);
  }

  person.userData = {
    leftArm,
    rightArm,
    lanternMount,
    animate: (time, walking = false, speaking = false, extra) => {
      const swing = walking ? Math.sin(time * 6.8) * 0.42 : 0;
      const sit = Boolean(extra?.sit);

      if (sit) {
        body.position.y = -0.32;
        if (leftLeg && rightLeg) {
          leftLeg.leg.rotation.x = -1.35;
          rightLeg.leg.rotation.x = -1.35;
          leftLeg.knee.rotation.x = 1.38;
          rightLeg.knee.rotation.x = 1.38;
        }
      } else {
        body.position.y = walking ? Math.abs(Math.sin(time * 6.8)) * 0.035 : Math.sin(time * 1.4) * 0.012;
        if (leftLeg && rightLeg) {
          leftLeg.leg.rotation.x = swing;
          rightLeg.leg.rotation.x = -swing;
          leftLeg.knee.rotation.x = Math.max(0, -swing * 1.05);
          rightLeg.knee.rotation.x = Math.max(0, swing * 1.05);
        }
      }

      const armRightRaise = extra?.armRightRaise ?? 0;
      const armLeftRaise = extra?.armLeftRaise ?? 0;
      leftArm.rotation.x = -swing - armLeftRaise;
      rightArm.rotation.x = swing - armRightRaise;

      body.rotation.x = extra?.leanForward ?? 0;
      head.rotation.z = extra?.headTilt ?? 0;
      head.rotation.y = (extra?.headYaw ?? 0) + Math.sin(time * 1.45) * 0.045;

      mouth.scale.y = speaking
        ? 0.012 + Math.abs(Math.sin(time * 12.5)) * 0.022
        : 0.012;

      // Flowing silk ribbons wave gently in river breeze for mysterious woman
      if (isWoman) {
        const ribL = body.userData.ribbonL as THREE.Mesh | undefined;
        const ribR = body.userData.ribbonR as THREE.Mesh | undefined;
        if (ribL) {
          ribL.rotation.x = 0.28 + Math.sin(time * 2.1) * 0.14;
          ribL.rotation.z = -0.14 + Math.cos(time * 1.6) * 0.09;
        }
        if (ribR) {
          ribR.rotation.x = 0.24 + Math.cos(time * 1.9 + 0.8) * 0.14;
          ribR.rotation.z = 0.16 + Math.sin(time * 1.5 + 0.4) * 0.09;
        }
      }
    },
  };

  person.scale.setScalar(options.scale ?? (0.92 + Math.random() * 0.16));
  return person;
}

export interface GhostLightItem {
  group: THREE.Group;
  orb: THREE.Mesh;
  orbMat: THREE.MeshStandardMaterial;
  halo: THREE.Sprite;
  wisp: THREE.Sprite;
  reflect: THREE.Mesh;
  reflectMat: THREE.MeshBasicMaterial;
  light: THREE.PointLight;
  anchor: THREE.Vector3;
  phase: number;
}

/**
 * Required GhostLights class upgraded with Bloom-style additive halos,
 * rising spectral flame tendrils (image_fb32a035.png), and live river water reflections.
 */
export class GhostLights {
  public readonly group = new THREE.Group();
  private readonly geometry = new THREE.SphereGeometry(0.12, 16, 12);
  private readonly reflectGeo = new THREE.CircleGeometry(0.85, 18);
  private readonly lights: GhostLightItem[] = [];
  private readonly cyanCore = new THREE.Color(0x66e8ff);
  private readonly cyanEmissive = new THREE.Color(0x28b8ff);
  private readonly goldCore = new THREE.Color(0xffe094);
  private readonly goldEmissive = new THREE.Color(0xffaa33);
  private readonly scratchCore = new THREE.Color();
  private readonly scratchEm = new THREE.Color();

  constructor(
    scene: THREE.Scene,
    anchors: Array<{ x: number; y: number; z: number }>,
    waterY = 0.08
  ) {
    const glowTex = getGlowTexture();
    const wispTex = getWispFlameTexture();
    this.reflectGeo.rotateX(-Math.PI / 2);

    anchors.forEach((anchor, index) => {
      const base = new THREE.Vector3(anchor.x, anchor.y, anchor.z);
      const itemGroup = new THREE.Group();

      const orbMat = new THREE.MeshStandardMaterial({
        color: 0x66e8ff,
        emissive: 0x28b8ff,
        emissiveIntensity: 3.2,
        roughness: 0.15,
      });
      const orb = new THREE.Mesh(this.geometry, orbMat);

      // Soft Bloom glow sprite surrounding each orb
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0x33ccff,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.scale.set(1.85, 1.85, 1);

      // Rising wispy flame tendril (matches reference image_fb32a035.png)
      const wisp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: wispTex,
          color: 0x66e8ff,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      wisp.scale.set(1.05, 2.05, 1);
      wisp.position.set(0, 0.75, 0);

      // PointLight illuminating reeds, bamboo & nearby stones
      const light = new THREE.PointLight(0x33bfff, 2.8, 12, 2);

      // Dynamic water shimmer reflection pool sitting just above river surface
      const reflectMat = new THREE.MeshBasicMaterial({
        map: glowTex,
        color: 0x33ccff,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const reflect = new THREE.Mesh(this.reflectGeo, reflectMat);
      reflect.position.set(anchor.x, waterY + 0.04, anchor.z);

      itemGroup.add(orb, halo, wisp, light);
      itemGroup.position.copy(base);
      this.group.add(itemGroup, reflect);

      this.lights.push({
        group: itemGroup,
        orb,
        orbMat,
        halo,
        wisp,
        reflect,
        reflectMat,
        light,
        anchor: base,
        phase: index * 1.45,
      });
    });

    this.group.visible = false;
    scene.add(this.group);
  }

  public update(time: number, visible: boolean, goldenBlend = 0, singleIndex = -1): void {
    this.group.visible = visible;
    if (!visible) return;

    const k = Math.max(0, Math.min(1, goldenBlend));
    this.scratchCore.copy(this.cyanCore).lerp(this.goldCore, k);
    this.scratchEm.copy(this.cyanEmissive).lerp(this.goldEmissive, k);

    for (let i = 0; i < this.lights.length; i++) {
      const item = this.lights[i];
      const showItem = singleIndex < 0 || i === singleIndex;
      item.group.visible = showItem;
      item.reflect.visible = showItem;
      if (!showItem) continue;

      const px = item.anchor.x + Math.sin(time * 0.48 + item.phase) * 0.65;
      const py = item.anchor.y + Math.cos(time * 0.85 + item.phase) * 0.28;
      const pz = item.anchor.z + Math.cos(time * 0.42 + item.phase) * 0.65;
      item.group.position.set(px, py, pz);

      const pulse = 0.85 + Math.sin(time * 2.2 + item.phase) * 0.18;
      item.orbMat.color.copy(this.scratchCore);
      item.orbMat.emissive.copy(this.scratchEm);
      item.orbMat.emissiveIntensity = 3.0 * pulse;

      (item.halo.material as THREE.SpriteMaterial).color.copy(this.scratchEm);
      item.halo.scale.setScalar(1.9 * pulse);
      (item.wisp.material as THREE.SpriteMaterial).color.copy(this.scratchCore);
      item.wisp.scale.set(1.0 + Math.sin(time * 3.1 + item.phase) * 0.12, 2.0 + Math.cos(time * 2.4 + item.phase) * 0.22, 1);

      item.light.color.copy(this.scratchEm);
      item.light.intensity = 2.6 + Math.sin(time * 2.0 + item.phase) * 0.8;

      item.reflect.position.x = px;
      item.reflect.position.z = pz;
      item.reflect.scale.set(1.25 + Math.sin(time * 2.8 + item.phase) * 0.22, 1, 1.55 + Math.cos(time * 2.1 + item.phase) * 0.28);
      item.reflectMat.color.copy(this.scratchEm);
      item.reflectMat.opacity = 0.42 + Math.sin(time * 2.6 + item.phase) * 0.12;
    }
  }

  public dispose(): void {
    this.group.removeFromParent();
    this.geometry.dispose();
    this.reflectGeo.dispose();
    this.lights.forEach((item) => {
      item.orbMat.dispose();
      item.halo.material.dispose();
      item.wisp.material.dispose();
      item.reflectMat.dispose();
      item.light.dispose();
    });
    this.lights.length = 0;
  }
}
