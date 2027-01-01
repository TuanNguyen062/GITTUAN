import * as THREE from 'three';

export interface HumanCharacterRig {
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

export interface HumanCitizenRig {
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
}

export type HumanHairStyle =
  | 'executive'
  | 'quiff'
  | 'long_silky'
  | 'bob'
  | 'ponytail'
  | 'twin_buns'
  | 'curly_crop';

export type HumanOutfitStyle =
  | 'suit'
  | 'jacket'
  | 'dress_skirt'
  | 'ao_dai'
  | 'hoodie';

export type HumanAccessory =
  | 'none'
  | 'glasses'
  | 'cat_headset'
  | 'goggles'
  | 'cap'
  | 'beret';

export const DIVERSE_SKIN_TONES = [
  0xffe4d0, // Fair porcelain
  0xf8d2b4, // Light peach
  0xf1c29b, // Warm Vietnamese golden
  0xe2aa80, // Soft sunlit honey
  0xcd8e63, // Warm caramel tan
  0xa96f49, // Warm bronze
  0x845238, // Rich cocoa
];

export const DIVERSE_HAIR_COLORS = [
  0x171923, // Natural jet black
  0x2c201b, // Deep espresso
  0x4f3327, // Warm chestnut
  0x7a4e32, // Honey brown
  0x8f3a2e, // Auburn copper
  0x3b3552, // Soft plum slate
  0x6b7280, // Silver charcoal
  0xc98a55, // Caramel blonde
  0xd16b93, // Rose tint
];

export const DIVERSE_IRIS_COLORS = [
  0x2b1d14, // Deep brown
  0x523420, // Amber hazel
  0x1f3a52, // Deep slate blue
  0x274d3d, // Emerald hazel
  0x3a2b54, // Soft violet
];

function makeMaterial(
  color: number,
  roughness: number,
  metalness = 0.04,
  emissive?: number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
  if (emissive !== undefined && emissiveIntensity > 0) {
    mat.emissive = new THREE.Color(emissive);
    mat.emissiveIntensity = emissiveIntensity;
  }
  return mat;
}

function buildFaceFeatures(opts: {
  head: THREE.Group;
  skinMat: THREE.Material;
  hairMat: THREE.Material;
  irisColor: number;
  lipColor: number;
  blushIntensity: number;
  femaleStyle: boolean;
  glasses?: boolean;
  isHero: boolean;
}): { eyesGroup: THREE.Group } {
  const {
    head,
    skinMat,
    hairMat,
    irisColor,
    lipColor,
    blushIntensity,
    femaleStyle,
    glasses = false,
    isHero,
  } = opts;

  const seg = isHero ? 16 : 10;

  // Sculpted ears
  const earGeo = new THREE.SphereGeometry(0.048, seg, 8);
  ([-1, 1] as const).forEach((s) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.45, 0.95, 0.65);
    ear.position.set(s * 0.215, 0.215, -0.008);
    head.add(ear);
  });

  // Cute sculpted nose bridge & tip
  const noseMat = skinMat;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, seg, 8), noseMat);
  nose.scale.set(0.88, 0.78, 1.15);
  nose.position.set(0, 0.185, 0.212);
  head.add(nose);

  // Expressive Eyes with Sclera, Colored Iris, Pupil, Catchlights, Eyelashes & Eyebrows
  const eyesGroup = new THREE.Group();
  eyesGroup.position.set(0, 0.23, 0.188);
  head.add(eyesGroup);

  const scleraMat = makeMaterial(0xffffff, 0.18, 0.05);
  const irisMat = makeMaterial(irisColor, 0.12, 0.12);
  const pupilMat = makeMaterial(0x0c0e14, 0.08, 0.2);
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashMat = makeMaterial(0x14131c, 0.6, 0.02);

  ([-1, 1] as const).forEach((side) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.082, 0, 0);
    eyesGroup.add(eyePivot);

    // White sclera almond
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.044, seg, 10), scleraMat);
    sclera.scale.set(1.06, 0.92, 0.45);
    eyePivot.add(sclera);

    // Colored Iris
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.032, seg, 10), irisMat);
    iris.scale.set(0.95, 1.0, 0.35);
    iris.position.set(0, -0.002, 0.015);
    eyePivot.add(iris);

    // Dark Pupil
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pupilMat);
    pupil.scale.set(1, 1, 0.3);
    pupil.position.set(0, -0.002, 0.023);
    eyePivot.add(pupil);

    // Glossy dual catchlights (makes eyes lively & cute!)
    const sparkBig = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), shineMat);
    sparkBig.position.set(-0.011, 0.011, 0.029);
    eyePivot.add(sparkBig);

    if (isHero) {
      const sparkTiny = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), shineMat);
      sparkTiny.position.set(0.01, -0.009, 0.029);
      eyePivot.add(sparkTiny);
    }

    // Upper Eyelid / Cute Lash Arc
    const lash = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, femaleStyle ? 0.009 : 0.006, 6, 12, Math.PI),
      lashMat
    );
    lash.position.set(0, 0.002, 0.014);
    lash.rotation.z = side * -0.08;
    eyePivot.add(lash);
  });

  // Soft expressive eyebrows (sit right on head above eyes)
  ([-1, 1] as const).forEach((side) => {
    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(femaleStyle ? 0.0085 : 0.011, 0.056, 4, 6),
      hairMat
    );
    brow.rotation.z = Math.PI / 2 + side * (femaleStyle ? -0.14 : -0.08);
    brow.position.set(side * 0.082, 0.305, 0.194);
    head.add(brow);
  });

  // Subtle rosy cheeks (soft warm blush)
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf48ea6,
    emissive: 0xe66485,
    emissiveIntensity: blushIntensity,
    roughness: 0.9,
    transparent: true,
    opacity: femaleStyle ? 0.42 : 0.24,
    depthWrite: false,
  });
  ([-1, 1] as const).forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), blushMat);
    cheek.scale.set(1.25, 0.65, 0.35);
    cheek.position.set(side * 0.125, 0.165, 0.176);
    head.add(cheek);
  });

  // Natural warm smile / lips
  const lipMat = makeMaterial(lipColor, 0.42, 0.04);
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.03, femaleStyle ? 0.0095 : 0.008, 6, 12, Math.PI),
    lipMat
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.14, 0.196);
  head.add(smile);

  // Thin stylish eyeglasses option
  if (glasses) {
    const frameMat = makeMaterial(0x27272a, 0.25, 0.85);
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.2,
      roughness: 0.05,
      metalness: 0.6,
    });
    ([-1, 1] as const).forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0055, 6, 16), frameMat);
      rim.position.set(side * 0.082, 0.228, 0.224);
      head.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.048, 14), lensMat);
      lens.position.set(side * 0.082, 0.228, 0.222);
      head.add(lens);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.18), frameMat);
      arm.position.set(side * 0.145, 0.23, 0.13);
      head.add(arm);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.007, 0.007), frameMat);
    bridge.position.set(0, 0.232, 0.226);
    head.add(bridge);
  }

  return { eyesGroup };
}

function buildHair(opts: {
  head: THREE.Group;
  hairMat: THREE.Material;
  trimMat: THREE.Material;
  style: HumanHairStyle;
  accentMeshes?: THREE.Mesh[];
  isHero: boolean;
}) {
  const { head, hairMat, trimMat, style, accentMeshes, isHero } = opts;
  const seg = isHero ? 20 : 14;

  // Base sculpted hair cap fitting realistic oval cranium
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.232, seg, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  cap.scale.set(1.01, 1.07, 1.05);
  cap.position.set(0, 0.255, -0.018);
  cap.rotation.x = -0.22;
  head.add(cap);

  // Back nape coverage so head looks fully natural from behind
  const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.215, seg, 12), hairMat);
  backCap.scale.set(0.96, 0.85, 0.72);
  backCap.position.set(0, 0.2, -0.105);
  head.add(backCap);

  // Soft side-framing wisps
  ([-1, 1] as const).forEach((s) => {
    const wisp = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.14, 4, 8), hairMat);
    wisp.position.set(s * 0.188, 0.205, 0.075);
    wisp.rotation.z = s * -0.12;
    wisp.rotation.x = 0.08;
    head.add(wisp);
  });

  if (style === 'executive') {
    const sweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.19, 4, 8), hairMat);
    sweep.position.set(0.045, 0.405, 0.125);
    sweep.rotation.z = 1.18;
    sweep.rotation.y = 0.22;
    head.add(sweep);

    const sideWave = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), hairMat);
    sideWave.scale.set(1.3, 0.55, 0.9);
    sideWave.position.set(-0.08, 0.405, 0.115);
    head.add(sideWave);
  } else if (style === 'quiff') {
    const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), hairMat);
    quiff.scale.set(1.45, 0.72, 1.1);
    quiff.position.set(0, 0.435, 0.12);
    quiff.rotation.x = -0.3;
    head.add(quiff);
    [-0.08, 0.02, 0.1].forEach((bx) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 8), hairMat);
      tuft.position.set(bx, 0.395, 0.18);
      tuft.rotation.x = Math.PI * 0.78;
      tuft.rotation.z = -bx * 1.4;
      head.add(tuft);
    });
  } else if (style === 'bob') {
    const backBob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.215, 0.245, 0.28, seg, 1, false, Math.PI * 0.65, Math.PI * 1.7),
      hairMat
    );
    backBob.position.set(0, 0.15, -0.025);
    head.add(backBob);

    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), hairMat);
    bangs.scale.set(1.55, 0.5, 0.68);
    bangs.position.set(0, 0.38, 0.145);
    head.add(bangs);
  } else if (style === 'long_silky') {
    const curtain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.27, 0.56, seg, 1, false, Math.PI * 0.7, Math.PI * 1.6),
      hairMat
    );
    curtain.position.set(0, 0.01, -0.065);
    head.add(curtain);

    ([-1, 1] as const).forEach((s) => {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 4, 8), hairMat);
      lock.position.set(s * 0.2, 0.04, 0.04);
      lock.rotation.z = s * 0.06;
      head.add(lock);
    });

    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), hairMat);
    bangs.scale.set(1.5, 0.44, 0.62);
    bangs.position.set(0, 0.385, 0.148);
    head.add(bangs);
  } else if (style === 'ponytail') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 8, 14), trimMat);
    band.position.set(0, 0.35, -0.2);
    band.rotation.x = 0.5;
    head.add(band);
    if (accentMeshes) accentMeshes.push(band);

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 6, 10), hairMat);
    tail.position.set(0, 0.18, -0.26);
    tail.rotation.x = 0.28;
    head.add(tail);

    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), hairMat);
    bangs.scale.set(1.42, 0.45, 0.62);
    bangs.position.set(0.02, 0.385, 0.145);
    head.add(bangs);
  } else if (style === 'twin_buns') {
    ([-1, 1] as const).forEach((s) => {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hairMat);
      bun.position.set(s * 0.22, 0.39, -0.04);
      head.add(bun);

      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.018, 6, 12), trimMat);
      tie.position.set(s * 0.21, 0.365, -0.04);
      tie.rotation.y = Math.PI / 2;
      head.add(tie);
      if (accentMeshes) accentMeshes.push(tie);

      const drop = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.16, 4, 8), hairMat);
      drop.position.set(s * 0.23, 0.23, -0.04);
      drop.rotation.z = s * 0.18;
      head.add(drop);
    });
    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), hairMat);
    bangs.scale.set(1.42, 0.42, 0.62);
    bangs.position.set(0, 0.385, 0.145);
    head.add(bangs);
  } else {
    // 'curly_crop'
    const puffCoords: Array<[number, number, number, number]> = [
      [0, 0.44, 0.05, 0.095],
      [-0.1, 0.42, 0.09, 0.085],
      [0.1, 0.42, 0.08, 0.085],
      [-0.16, 0.36, 0.02, 0.08],
      [0.16, 0.36, 0.02, 0.08],
      [0, 0.41, -0.09, 0.09],
      [-0.1, 0.38, -0.12, 0.085],
      [0.1, 0.38, -0.12, 0.085],
    ];
    puffCoords.forEach(([px, py, pz, pr]) => {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), hairMat);
      curl.position.set(px, py, pz);
      head.add(curl);
    });
  }
}

function buildAccessory(opts: {
  head: THREE.Group;
  accessory: HumanAccessory;
  suitMat: THREE.Material;
  trimMat: THREE.Material;
  accentMeshes?: THREE.Mesh[];
}) {
  const { head, accessory, suitMat, trimMat, accentMeshes } = opts;
  if (accessory === 'cat_headset') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.02, 8, 22, Math.PI), trimMat);
    band.position.set(0, 0.255, 0);
    head.add(band);
    accentMeshes?.push(band);

    ([-1, 1] as const).forEach((s) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 12), suitMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.245, 0.22, 0);
      head.add(cup);

      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 4), trimMat);
      ear.position.set(s * 0.155, 0.48, 0);
      ear.rotation.z = s * -0.35;
      ear.rotation.y = Math.PI / 4;
      head.add(ear);
      accentMeshes?.push(ear);
    });
  } else if (accessory === 'goggles') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.072, 0.1), trimMat);
    frame.position.set(0, 0.375, 0.185);
    frame.rotation.x = -0.22;
    head.add(frame);
    accentMeshes?.push(frame);
  } else if (accessory === 'cap') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.238, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
      trimMat
    );
    dome.position.set(0, 0.295, -0.01);
    head.add(dome);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 14, 1, false, -0.7, 1.4), trimMat);
    visor.position.set(0, 0.365, 0.13);
    visor.rotation.x = 0.12;
    head.add(visor);
  } else if (accessory === 'beret') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 10), trimMat);
    beret.scale.set(1.12, 0.34, 1.05);
    beret.position.set(0.03, 0.44, -0.02);
    beret.rotation.z = -0.18;
    head.add(beret);
  }
}

export function createHumanHeroRig(opts: {
  suitColor: number;
  shirtColor?: number;
  pantsColor?: number;
  accentColor: number;
  skinColor?: number;
  hairColor?: number;
  irisColor?: number;
  lipColor?: number;
  scale?: number;
  build?: 'slim' | 'standard' | 'athletic';
  femaleStyle?: boolean;
  hairStyle?: HumanHairStyle;
  outfitStyle?: HumanOutfitStyle;
  accessory?: HumanAccessory;
  hasHoloPad?: boolean;
  blinkOffset?: number;
}): HumanCharacterRig {
  const {
    suitColor,
    shirtColor = 0xf8fafc,
    pantsColor = suitColor,
    accentColor,
    skinColor = 0xf4caa6,
    hairColor = 0x1d202b,
    irisColor = 0x2b1d14,
    lipColor = 0xc86475,
    scale = 1,
    build = 'standard',
    femaleStyle = false,
    hairStyle = 'executive',
    outfitStyle = 'suit',
    accessory = 'none',
    hasHoloPad = false,
    blinkOffset = 0,
  } = opts;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const shoulderW = build === 'slim' ? 0.215 : build === 'athletic' ? 0.255 : 0.235;
  const torsoScaleX = build === 'slim' ? 0.88 : build === 'athletic' ? 1.08 : 0.98;
  const baseHipY = 0.94;

  const suitMat = makeMaterial(suitColor, 0.56, 0.08);
  const shirtMat = makeMaterial(shirtColor, 0.65, 0.02);
  const pantsMat = makeMaterial(pantsColor, 0.6, 0.05);
  const trimMat = makeMaterial(accentColor, 0.28, 0.55, accentColor, 0.65);
  const skinMat = makeMaterial(skinColor, 0.58, 0.02);
  const hairMat = makeMaterial(hairColor, 0.64, 0.06);
  const shoeMat = makeMaterial(0x161922, 0.34, 0.25);
  const soleMat = makeMaterial(0xf1f5f9, 0.48, 0.05);

  const accentMeshes: THREE.Mesh[] = [];

  // Realistic human waist/hips pivot (~50% body height)
  const hips = new THREE.Group();
  hips.position.y = baseHipY;
  root.add(hips);

  const pelvis = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 16, 12),
    outfitStyle === 'ao_dai' ? suitMat : pantsMat
  );
  pelvis.scale.set(torsoScaleX * 1.04, 0.65, 0.78);
  pelvis.castShadow = true;
  hips.add(pelvis);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 8, 22), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(torsoScaleX, 0.78, 1);
  belt.position.y = 0.06;
  hips.add(belt);
  accentMeshes.push(belt);

  if (outfitStyle === 'dress_skirt') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.295, 0.34, 20), suitMat);
    skirt.scale.set(1, 1, 0.88);
    skirt.position.y = -0.11;
    skirt.castShadow = true;
    hips.add(skirt);

    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.288, 0.016, 8, 28), trimMat);
    hem.rotation.x = Math.PI / 2;
    hem.scale.set(1, 0.88, 1);
    hem.position.y = -0.27;
    hips.add(hem);
    accentMeshes.push(hem);
  } else if (outfitStyle === 'ao_dai') {
    // Graceful flowing front & back Vietnamese Áo Dài silk flaps
    const flapGeo = new THREE.BoxGeometry(0.25, 0.56, 0.025);
    const flapF = new THREE.Mesh(flapGeo, suitMat);
    flapF.position.set(0, -0.24, 0.115);
    flapF.rotation.x = -0.06;
    hips.add(flapF);

    const flapB = new THREE.Mesh(flapGeo, suitMat);
    flapB.position.set(0, -0.24, -0.115);
    flapB.rotation.x = 0.06;
    hips.add(flapB);

    const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), trimMat);
    emblem.position.set(0, -0.08, 0.132);
    hips.add(emblem);
    accentMeshes.push(emblem);
  }

  // Torso (Tapered natural human ribcage, chest, shirt/lapels & neck)
  const torso = new THREE.Group();
  torso.position.y = 0.07;
  hips.add(torso);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.142, 0.24, 16), suitMat);
  waist.scale.set(torsoScaleX, 1, 0.72);
  waist.position.y = 0.12;
  waist.castShadow = true;
  torso.add(waist);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.22, 6, 16), suitMat);
  chest.scale.set(torsoScaleX * 1.12, 0.92, 0.72);
  chest.position.y = 0.34;
  chest.castShadow = true;
  torso.add(chest);

  // Inner shirt V-front & tie/collar accent for realistic layered clothing
  if (outfitStyle === 'suit' || outfitStyle === 'jacket') {
    const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.045), shirtMat);
    shirtV.position.set(0, 0.37, 0.112);
    torso.add(shirtV);

    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.22, 0.025), trimMat);
    tie.position.set(0, 0.36, 0.132);
    torso.add(tie);
    accentMeshes.push(tie);

    ([-1, 1] as const).forEach((s) => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.24, 0.04), suitMat);
      lapel.position.set(s * 0.072, 0.38, 0.118);
      lapel.rotation.z = s * 0.2;
      torso.add(lapel);
    });
  } else {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.02, 8, 18), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.505;
    torso.add(collar);
    accentMeshes.push(collar);
  }

  // Real sculpted neck connecting torso to head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.14, 12), skinMat);
  neck.position.y = 0.565;
  torso.add(neck);

  // Natural Human-Cute Head (~1:5.6 head-to-body ratio, sculpted jawline & chin)
  const head = new THREE.Group();
  head.position.y = 0.625;
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 24, 20), skinMat);
  cranium.scale.set(0.96, 1.08, 0.98);
  cranium.position.y = 0.225;
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), skinMat);
  jaw.scale.set(0.94, 0.78, 0.85);
  jaw.position.set(0, 0.12, 0.042);
  head.add(jaw);

  const { eyesGroup } = buildFaceFeatures({
    head,
    skinMat,
    hairMat,
    irisColor,
    lipColor,
    blushIntensity: femaleStyle ? 0.28 : 0.14,
    femaleStyle,
    glasses: accessory === 'glasses',
    isHero: true,
  });

  buildHair({
    head,
    hairMat,
    trimMat,
    style: hairStyle,
    accentMeshes,
    isHero: true,
  });

  buildAccessory({
    head,
    accessory,
    suitMat,
    trimMat,
    accentMeshes,
  });

  // Articulated realistic arms (upper sleeve, forearm, cuff, sculpted hand + thumb)
  const makeArm = (side: -1 | 1, includePad: boolean) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * shoulderW, 0.45, 0);
    torso.add(armPivot);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), suitMat);
    armPivot.add(shoulderCap);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.22, 4, 10), suitMat);
    upperArm.position.y = -0.15;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.2, 4, 10), suitMat);
    foreArm.position.set(side * 0.01, -0.37, 0.02);
    foreArm.rotation.x = -0.08;
    armPivot.add(foreArm);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 6, 12), trimMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.01, -0.47, 0.03);
    armPivot.add(cuff);
    accentMeshes.push(cuff);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), skinMat);
    palm.scale.set(0.76, 1.12, 0.56);
    palm.position.set(side * 0.01, -0.535, 0.035);
    armPivot.add(palm);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.03, 4, 6), skinMat);
    thumb.position.set(-side * 0.028, -0.525, 0.052);
    thumb.rotation.z = side * 0.5;
    armPivot.add(thumb);

    if (includePad) {
      const holoPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.018, 0.17),
        new THREE.MeshStandardMaterial({
          color: 0x00f5ff,
          emissive: 0x00f5ff,
          emissiveIntensity: 1.35,
          transparent: true,
          opacity: 0.88,
        })
      );
      holoPad.position.set(0, -0.52, 0.18);
      armPivot.add(holoPad);
      accentMeshes.push(holoPad);
    }

    return armPivot;
  };

  const leftArm = makeArm(-1, false);
  const rightArm = makeArm(1, hasHoloPad);

  // Realistic human-proportioned legs (thigh, knee, calf, ankle, detailed sneaker/shoe)
  const makeLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.095, -0.02, 0);
    hips.add(legPivot);

    const legMat = outfitStyle === 'dress_skirt' ? skinMat : pantsMat;
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 4, 10), legMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const calf = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.058, 0.34, 4, 10),
      outfitStyle === 'dress_skirt' ? skinMat : pantsMat
    );
    calf.position.y = -0.62;
    calf.castShadow = true;
    legPivot.add(calf);

    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.078, 0.215), shoeMat);
    shoeUpper.position.set(0, -0.845, 0.048);
    shoeUpper.castShadow = true;
    legPivot.add(shoeUpper);

    const shoeToe = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), shoeMat);
    shoeToe.scale.set(1.0, 0.72, 1.15);
    shoeToe.position.set(0, -0.85, 0.145);
    legPivot.add(shoeToe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.028, 0.25), soleMat);
    sole.position.set(0, -0.892, 0.06);
    legPivot.add(sole);

    return legPivot;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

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

export function createDiverseHumanCitizen(opts: {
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
}): HumanCitizenRig {
  const { idx, mode, waypoints, baseX, baseZ, faceAngle = 0, speed = 1.9, accentMats, isSoftwareGl } = opts;

  const isKid = opts.scale !== undefined && opts.scale < 0.85;
  const femaleStyle = idx % 2 === 1;
  const skinColor = DIVERSE_SKIN_TONES[(idx * 3 + 1) % DIVERSE_SKIN_TONES.length];
  const hairColor = DIVERSE_HAIR_COLORS[(idx * 2 + 3) % DIVERSE_HAIR_COLORS.length];
  const irisColor = DIVERSE_IRIS_COLORS[idx % DIVERSE_IRIS_COLORS.length];

  const hairStyles: HumanHairStyle[] = femaleStyle
    ? ['long_silky', 'bob', 'ponytail', 'twin_buns']
    : ['executive', 'quiff', 'curly_crop', 'executive'];
  const hairStyle = hairStyles[idx % hairStyles.length];

  // Rich wardrobe mix including festive Vietnamese Áo Dài!
  const outfitPalette = [
    { top: 0xe11d48, pants: 0xfef2f2, style: 'ao_dai' as HumanOutfitStyle, trim: 0xfacc15 }, // Red Tết Áo Dài
    { top: 0x2563eb, pants: 0x1e293b, style: 'jacket' as HumanOutfitStyle, trim: 0x38bdf8 },
    { top: 0xf59e0b, pants: 0xfffbeb, style: 'ao_dai' as HumanOutfitStyle, trim: 0xe11d48 }, // Yellow Mai Áo Dài
    { top: 0xec4899, pants: 0x312e81, style: 'dress_skirt' as HumanOutfitStyle, trim: 0xf9a8d4 },
    { top: 0x10b981, pants: 0x1e293b, style: 'hoodie' as HumanOutfitStyle, trim: 0xa7f3d0 },
    { top: 0x8b5cf6, pants: 0x1f2937, style: 'suit' as HumanOutfitStyle, trim: 0xc4b5fd },
    { top: 0x059669, pants: 0xf0fdf4, style: 'ao_dai' as HumanOutfitStyle, trim: 0xfbbf24 }, // Emerald Áo Dài
    { top: 0xf97316, pants: 0x1e293b, style: 'hoodie' as HumanOutfitStyle, trim: 0xfde68a },
    { top: 0xf472b6, pants: 0xfff1f2, style: 'ao_dai' as HumanOutfitStyle, trim: 0xfde047 }, // Pink Peach Áo Dài
    { top: 0x0ea5e9, pants: 0x0f172a, style: 'jacket' as HumanOutfitStyle, trim: 0xbae6fd },
  ];
  const outfit = outfitPalette[idx % outfitPalette.length];

  const accessories: HumanAccessory[] = ['none', 'glasses', 'none', 'cap', 'none', 'beret', 'none', 'none'];
  const accessory = accessories[idx % accessories.length];

  const heightScale = opts.scale ?? (0.9 + (idx % 5) * 0.045);
  const root = new THREE.Group();
  root.position.set(baseX, 0, baseZ);
  root.scale.setScalar(heightScale);

  const skinMat = makeMaterial(skinColor, 0.6, 0.02);
  const hairMat = makeMaterial(hairColor, 0.65, 0.05);
  const topMat = makeMaterial(outfit.top, 0.56, 0.06);
  const pantsMat = makeMaterial(outfit.pants, 0.62, 0.04);
  const trimMat = makeMaterial(outfit.trim, 0.35, 0.35);
  const shoeMat = makeMaterial(idx % 3 === 0 ? 0xf8fafc : 0x181c28, 0.42, 0.1);
  const bagMat = makeMaterial(0x3b2c26, 0.72, 0.08);

  const baseHipY = isKid ? 0.84 : 0.92;
  const hips = new THREE.Group();
  hips.position.y = baseHipY;
  root.add(hips);

  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);

  const chest = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.155, 0.25, 4, 12),
    topMat
  );
  chest.scale.set(femaleStyle ? 0.9 : 1.02, 1.0, 0.74);
  chest.position.y = 0.25;
  chest.castShadow = !isSoftwareGl;
  torso.add(chest);

  // Cute outfit silhouettes (Ao Dai silk flaps, pleated skirt, or casual hoodie backpack)
  if (outfit.style === 'ao_dai') {
    const flapGeo = new THREE.BoxGeometry(0.24, 0.52, 0.024);
    const flapF = new THREE.Mesh(flapGeo, topMat);
    flapF.position.set(0, -0.22, 0.105);
    hips.add(flapF);
    const flapB = new THREE.Mesh(flapGeo, topMat);
    flapB.position.set(0, -0.22, -0.105);
    hips.add(flapB);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 14), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.46;
    torso.add(collar);
  } else if (outfit.style === 'dress_skirt') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.28, 0.32, 14), topMat);
    skirt.position.y = -0.1;
    hips.add(skirt);
  } else if (idx % 3 === 1) {
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.11), bagMat);
    backpack.position.set(0, 0.24, -0.16);
    torso.add(backpack);
  }

  // Real neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.13, 10), skinMat);
  neck.position.y = 0.5;
  torso.add(neck);

  // Sculpted cute human head
  const head = new THREE.Group();
  head.position.y = 0.555;
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 14), skinMat);
  cranium.scale.set(0.96, 1.08, 0.98);
  cranium.position.y = 0.215;
  cranium.castShadow = !isSoftwareGl;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 10), skinMat);
  jaw.scale.set(0.94, 0.78, 0.85);
  jaw.position.set(0, 0.115, 0.04);
  head.add(jaw);

  const { eyesGroup } = buildFaceFeatures({
    head,
    skinMat,
    hairMat,
    irisColor,
    lipColor: femaleStyle ? 0xc8647c : 0xb56868,
    blushIntensity: femaleStyle ? 0.26 : 0.12,
    femaleStyle,
    glasses: accessory === 'glasses',
    isHero: false,
  });

  buildHair({
    head,
    hairMat,
    trimMat,
    style: hairStyle,
    isHero: false,
  });

  if (accessory === 'cap' || accessory === 'beret') {
    buildAccessory({
      head,
      accessory,
      suitMat: topMat,
      trimMat,
    });
  }

  // Articulated arms
  const makeCitizenArm = (side: -1 | 1, withStick: boolean, withRedEnvelope: boolean) => {
    const p = new THREE.Group();
    p.position.set(side * (femaleStyle ? 0.195 : 0.215), 0.4, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.34, 4, 8), topMat);
    arm.position.y = -0.21;
    p.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
    hand.position.y = -0.43;
    p.add(hand);
    if (withStick) {
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.34, 6),
        accentMats[idx % accentMats.length]
      );
      stick.position.set(0, -0.46, 0.14);
      stick.rotation.x = Math.PI * 0.35;
      p.add(stick);
    } else if (withRedEnvelope) {
      // Cute lucky red Tết envelope (bao lì xì)!
      const env = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.115, 0.015),
        makeMaterial(0xdc2626, 0.4, 0.12, 0xdc2626, 0.25)
      );
      env.position.set(0, -0.44, 0.07);
      p.add(env);
    }
    torso.add(p);
    return p;
  };

  const leftArm = makeCitizenArm(-1, false, false);
  const rightArm = makeCitizenArm(
    1,
    mode === 'concert',
    mode !== 'concert' && outfit.style === 'ao_dai' && idx % 2 === 0
  );

  // Articulated legs
  const makeCitizenLeg = (side: -1 | 1) => {
    const p = new THREE.Group();
    p.position.set(side * 0.088, -0.02, 0);
    const legMat = outfit.style === 'dress_skirt' ? skinMat : pantsMat;
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.62, 4, 8), legMat);
    limb.position.y = -0.39;
    limb.castShadow = !isSoftwareGl;
    p.add(limb);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.075, 0.21), shoeMat);
    shoe.position.set(0, -0.82, 0.045);
    p.add(shoe);
    hips.add(p);
    return p;
  };

  const leftLeg = makeCitizenLeg(-1);
  const rightLeg = makeCitizenLeg(1);

  return {
    root,
    hips,
    head,
    eyesGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    mode,
    waypoints,
    speed,
    phase: idx * 0.78,
    blinkOffset: (idx * 0.63) % 3.6,
    baseX,
    baseZ,
    faceAngle,
    baseHipY,
  };
}
