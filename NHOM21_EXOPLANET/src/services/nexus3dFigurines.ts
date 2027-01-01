import * as THREE from 'three';

export interface FigurineRig {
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

export interface FigurineCitizenRig {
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
  isSitting: boolean;
}

export type FigurineHairStyle =
  | 'boy_bangs'
  | 'girl_long_bangs'
  | 'twin_pigtails'
  | 'low_ponytail'
  | 'bob_ribbon'
  | 'beanie_blue'
  | 'beanie_red'
  | 'blonde_bun';

export type FigurineOutfitStyle =
  | 'suit_formal'
  | 'wedding_gown'
  | 'sweater_jeans'
  | 'summer_dress_hat'
  | 'overalls'
  | 'mini_skirt_top'
  | 'coat_scarf';

export const FIGURINE_SKIN_TONES = [
  0xfce0ce, // Warm porcelain peach (dominant in reference photo)
  0xf7d2ba, // Soft ivory rose
  0xf1c7a7, // Natural light golden
  0xe7b691, // Gentle honey
  0xd69e78, // Warm tan
];

export const FIGURINE_HAIR_COLORS = [
  0x4f3526, // Rich chestnut brown (very common in ref photo!)
  0x36241b, // Deep espresso
  0x1e1918, // Natural soft black
  0x6b4730, // Warm walnut brown
  0x7a5138, // Soft cocoa
  0xc89a67, // Honey blonde (top right in ref photo!)
  0x452b3b, // Dark plum-brown (center-right gown girl in ref photo!)
];

function makeMat(
  color: number,
  roughness = 0.48,
  metalness = 0.03,
  emissive?: number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  if (emissive !== undefined && emissiveIntensity > 0) {
    m.emissive = new THREE.Color(emissive);
    m.emissiveIntensity = emissiveIntensity;
  }
  return m;
}

// Soft airbrushed peach cheek texture matching hand-painted PVC dollhouse figurines
let cachedCheekTex: THREE.CanvasTexture | null = null;
function getSoftCheekTex(): THREE.CanvasTexture {
  if (cachedCheekTex) return cachedCheekTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  grad.addColorStop(0, 'rgba(244, 132, 136, 0.72)');
  grad.addColorStop(0.6, 'rgba(244, 152, 156, 0.32)');
  grad.addColorStop(1, 'rgba(244, 172, 176, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  cachedCheekTex = new THREE.CanvasTexture(c);
  cachedCheekTex.colorSpace = THREE.SRGBColorSpace;
  return cachedCheekTex;
}

function addPaintedFace(
  head: THREE.Group,
  skinMat: THREE.MeshStandardMaterial,
  hairColor: number,
  lipColor: number
): THREE.Group {
  const scleraMat = makeMat(0xffffff, 0.25, 0.02);
  const irisMat = makeMat(0x281b15, 0.14, 0.1);
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = makeMat(hairColor, 0.65);
  const lipMat = makeMat(lipColor, 0.45);
  const cheekMat = new THREE.MeshBasicMaterial({
    map: getSoftCheekTex(),
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });

  // Rounded realistic-cute figurine head (soft cheek fullness + subtle chin)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.285, 22, 18), skinMat);
  cranium.scale.set(1.03, 1.0, 0.96);
  cranium.position.set(0, 0.29, 0);
  cranium.castShadow = true;
  head.add(cranium);

  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), skinMat);
  lowerJaw.scale.set(1.08, 0.74, 0.88);
  lowerJaw.position.set(0, 0.16, 0.03);
  head.add(lowerJaw);

  // Cute small rounded ears
  ([-1, 1] as const).forEach((s) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), skinMat);
    ear.scale.set(0.55, 0.95, 0.75);
    ear.position.set(s * 0.28, 0.24, 0.0);
    head.add(ear);
  });

  // Small sculpted nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skinMat);
  nose.scale.set(0.95, 0.9, 1.2);
  nose.position.set(0, 0.22, 0.275);
  head.add(nose);

  // Soft blush cheeks
  const blushGeo = new THREE.PlaneGeometry(0.145, 0.1);
  ([-1, 1] as const).forEach((s) => {
    const cheek = new THREE.Mesh(blushGeo, cheekMat);
    cheek.position.set(s * 0.15, 0.185, 0.242);
    cheek.rotation.y = s * 0.42;
    head.add(cheek);
  });

  // Gentle painted smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI),
    lipMat
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.152, 0.248);
  head.add(smile);

  // Expressive painted resin eyes (sclera + dark iris + catchlight)
  const eyesGroup = new THREE.Group();
  eyesGroup.position.set(0, 0.258, 0);
  head.add(eyesGroup);

  ([-1, 1] as const).forEach((s) => {
    const ex = s * 0.1;
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), scleraMat);
    sclera.scale.set(1.08, 0.95, 0.48);
    sclera.position.set(ex, 0, 0.248);
    eyesGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), irisMat);
    iris.scale.set(0.92, 1.04, 0.45);
    iris.position.set(ex, -0.002, 0.262);
    eyesGroup.add(iris);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), shineMat);
    shine.position.set(ex - 0.01, 0.012, 0.278);
    eyesGroup.add(shine);

    // Upper lash curve
    const lash = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.008, 6, 12, Math.PI * 0.8),
      browMat
    );
    lash.position.set(ex, 0.016, 0.256);
    lash.rotation.z = Math.PI * 0.1;
    eyesGroup.add(lash);

    // Soft curved eyebrow
    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.01, 0.06, 4, 6),
      browMat
    );
    brow.position.set(ex, 0.34, 0.246);
    brow.rotation.z = Math.PI / 2 + s * -0.1;
    head.add(brow);
  });

  return eyesGroup;
}

function addFigurineHairAndHat(
  head: THREE.Group,
  hairStyle: FigurineHairStyle,
  hairColor: number,
  accentColor: number
) {
  const hairMat = makeMat(hairColor, 0.56, 0.06);
  const whiteTrimMat = makeMat(0xf8fafc, 0.65);

  // Full sculpted crown cap wrapping smoothly around back & top of head
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.304, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  cap.scale.set(1.04, 1.03, 1.0);
  cap.position.set(0, 0.3, -0.018);
  cap.rotation.x = -0.22;
  cap.castShadow = true;
  head.add(cap);

  // Soft back volume filling behind ears & neck
  const backFill = new THREE.Mesh(new THREE.SphereGeometry(0.275, 16, 12), hairMat);
  backFill.scale.set(1.05, 0.96, 0.78);
  backFill.position.set(0, 0.21, -0.11);
  head.add(backFill);

  // Soft layered straight/feathered bangs framing forehead (hallmark of reference photo!)
  const bangCount = hairStyle === 'boy_bangs' ? 4 : 5;
  for (let i = 0; i < bangCount; i++) {
    const t = i / (bangCount - 1) - 0.5;
    const bang = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.044, 0.125, 4, 8),
      hairMat
    );
    bang.position.set(t * 0.34, 0.415 - Math.abs(t) * 0.04, 0.225 - Math.abs(t) * 0.06);
    bang.rotation.z = t * -0.25;
    bang.rotation.x = 0.28;
    head.add(bang);
  }

  if (hairStyle === 'girl_long_bangs') {
    const backCurtain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.44, 16, 1, false, Math.PI * 0.65, Math.PI * 1.7),
      hairMat
    );
    backCurtain.position.set(0, 0.09, -0.05);
    head.add(backCurtain);
    ([-1, 1] as const).forEach((s) => {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.28, 6, 8), hairMat);
      sideLock.position.set(s * 0.275, 0.12, 0.06);
      sideLock.rotation.z = s * 0.08;
      head.add(sideLock);
    });
  } else if (hairStyle === 'twin_pigtails') {
    // Super cute fluffy high brown pigtails (center of reference photo!)
    ([-1, 1] as const).forEach((s) => {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 10), hairMat);
      tail.position.set(s * 0.38, 0.42, -0.06);
      tail.rotation.z = s * -1.05;
      tail.rotation.x = 0.12;
      head.add(tail);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 6, 12), makeMat(accentColor, 0.4));
      band.position.set(s * 0.26, 0.38, -0.04);
      band.rotation.y = Math.PI / 2;
      head.add(band);
    });
  } else if (hairStyle === 'bob_ribbon') {
    ([-1, 1] as const).forEach((s) => {
      const bob = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.16, 6, 8), hairMat);
      bob.position.set(s * 0.265, 0.18, 0.02);
      bob.rotation.z = s * 0.14;
      head.add(bob);
    });
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), makeMat(accentColor, 0.38));
    bow.scale.set(1.5, 0.8, 0.55);
    bow.position.set(-0.22, 0.46, 0.12);
    bow.rotation.z = 0.35;
    head.add(bow);
  } else if (hairStyle === 'low_ponytail') {
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 6, 10), hairMat);
    tail.position.set(0.24, 0.12, -0.2);
    tail.rotation.z = -0.35;
    tail.rotation.x = -0.35;
    head.add(tail);
  } else if (hairStyle === 'blonde_bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), hairMat);
    bun.position.set(0, 0.52, -0.15);
    head.add(bun);
  } else if (hairStyle === 'beanie_blue' || hairStyle === 'beanie_red') {
    // Cozy knitted winter beanie with thick white fur trim & top pom-pom (exact ref photo!)
    const hatColor = hairStyle === 'beanie_blue' ? 0x0284c7 : 0xdc2626;
    const hatMat = makeMat(hatColor, 0.68);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.328, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hatMat
    );
    dome.scale.set(1.02, 1.15, 1.0);
    dome.position.set(0, 0.34, -0.02);
    head.add(dome);

    const furRim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.055, 8, 24), whiteTrimMat);
    furRim.rotation.x = Math.PI / 2 - 0.15;
    furRim.position.set(0, 0.42, 0.0);
    head.add(furRim);

    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), hatMat);
    pom.position.set(0, 0.72, -0.04);
    head.add(pom);
  }
}

export function createFigurineRig(opts: {
  topColor: number;
  bottomColor: number;
  accentColor?: number;
  skinColor?: number;
  hairColor?: number;
  lipColor?: number;
  hairStyle: FigurineHairStyle;
  outfitStyle: FigurineOutfitStyle;
  hasScarf?: boolean;
  hasRoseBouquet?: boolean;
  hasSunHatProp?: boolean;
  hasHoloPad?: boolean;
  isSitting?: boolean;
  scale?: number;
  blinkOffset?: number;
  isSoftwareGl?: boolean;
}): FigurineRig {
  const {
    topColor,
    bottomColor,
    accentColor = 0xfacc15,
    skinColor = FIGURINE_SKIN_TONES[0],
    hairColor = FIGURINE_HAIR_COLORS[0],
    lipColor = 0xc95e6a,
    hairStyle,
    outfitStyle,
    hasScarf = false,
    hasRoseBouquet = false,
    hasSunHatProp = false,
    hasHoloPad = false,
    isSitting = false,
    scale = 1,
    blinkOffset = 0,
    isSoftwareGl = false,
  } = opts;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = makeMat(skinColor, 0.48, 0.02);
  const topMat = makeMat(topColor, 0.52, 0.04);
  const bottomMat = makeMat(bottomColor, 0.54, 0.04);
  const accentMat = makeMat(accentColor, 0.42, 0.08);
  const shoeMat = makeMat(outfitStyle === 'wedding_gown' ? 0xfce7f3 : 0x262124, 0.38, 0.12);

  const accentMeshes: THREE.Mesh[] = [];
  const baseHipY = isSitting ? 0.18 : 0.56;

  const hips = new THREE.Group();
  hips.position.y = baseHipY;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10), bottomMat);
  pelvis.scale.set(1.06, 0.72, 0.88);
  hips.add(pelvis);

  // Cute sculpted torso with neck
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.24, 6, 14), topMat);
  chest.scale.set(1.06, 1.0, 0.84);
  chest.position.y = 0.22;
  chest.castShadow = !isSoftwareGl;
  torso.add(chest);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.12, 10), skinMat);
  neck.position.y = 0.42;
  torso.add(neck);

  // Outfit-specific realistic miniature sculpts matching reference photo!
  if (outfitStyle === 'suit_formal') {
    const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.05), makeMat(0xffffff, 0.6));
    shirtV.position.set(0, 0.29, 0.125);
    torso.add(shirtV);

    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.19, 0.03), accentMat);
    tie.position.set(0, 0.25, 0.145);
    torso.add(tie);
    accentMeshes.push(tie);
  } else if (outfitStyle === 'wedding_gown') {
    // Flowing bell-shaped floor-length princess/evening gown!
    const gown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.36, 0.64, 18),
      bottomMat
    );
    gown.position.set(0, -0.22, 0);
    gown.castShadow = !isSoftwareGl;
    hips.add(gown);

    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.18, 14), topMat);
    bodice.position.set(0, 0.18, 0);
    torso.add(bodice);

    const roseSash = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.025, 6, 18), accentMat);
    roseSash.rotation.x = Math.PI / 2;
    roseSash.position.y = 0.09;
    torso.add(roseSash);
    accentMeshes.push(roseSash);
  } else if (outfitStyle === 'mini_skirt_top' || outfitStyle === 'summer_dress_hat') {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.26, 0.26, 16),
      bottomMat
    );
    skirt.position.set(0, -0.04, 0);
    skirt.castShadow = !isSoftwareGl;
    hips.add(skirt);
  } else if (outfitStyle === 'overalls') {
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.06), bottomMat);
    bib.position.set(0, 0.18, 0.12);
    torso.add(bib);
  }

  if (hasScarf) {
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.042, 8, 18), accentMat);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.set(0, 0.38, 0.01);
    torso.add(scarfRing);

    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.2, 0.04), accentMat);
    scarfTail.position.set(0.06, 0.26, 0.15);
    scarfTail.rotation.z = -0.15;
    torso.add(scarfTail);
  }

  if (hasRoseBouquet) {
    const bouquet = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), makeMat(0xe11d48, 0.45));
    bouquet.position.set(0, 0.2, 0.2);
    torso.add(bouquet);
  }

  // Head with realistic-cute painted face + sculpted hair / beanie
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0);
  torso.add(head);

  const eyesGroup = addPaintedFace(head, skinMat, hairColor, lipColor);
  addFigurineHairAndHat(head, hairStyle, hairColor, accentColor);

  // Arms with cute rounded hands
  const makeArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.2, 0.33, 0);
    torso.add(armPivot);

    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.056, 0.2, 4, 10),
      outfitStyle === 'wedding_gown' || outfitStyle === 'summer_dress_hat' ? skinMat : topMat
    );
    sleeve.position.y = -0.13;
    sleeve.castShadow = !isSoftwareGl;
    armPivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), skinMat);
    hand.position.y = -0.26;
    armPivot.add(hand);

    return armPivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  if (hasSunHatProp) {
    // Iconic bright yellow brimmed sun hat held in front of dress (exact ref photo!)
    const hatMat = makeMat(0xfacc15, 0.36);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.025, 16), hatMat);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), hatMat);
    crown.position.y = 0.04;
    const sunHat = new THREE.Group();
    sunHat.add(brim, crown);
    sunHat.position.set(0, -0.2, 0.16);
    sunHat.rotation.x = Math.PI * 0.4;
    leftArm.add(sunHat);
  }

  if (hasHoloPad) {
    const padMat = makeMat(0x00f5ff, 0.2, 0.3, 0x00f5ff, 1.1);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.026, 0.16), padMat);
    pad.position.set(0.05, -0.22, 0.2);
    pad.rotation.x = -0.45;
    rightArm.add(pad);
    accentMeshes.push(pad);
  }

  // Legs with real shoes flush at y = 0
  const makeLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.09, -0.04, 0);
    hips.add(legPivot);

    const legMat =
      outfitStyle === 'mini_skirt_top' || outfitStyle === 'summer_dress_hat' ? skinMat : bottomMat;
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.32, 4, 10), legMat);
    leg.position.y = -0.23;
    leg.castShadow = !isSoftwareGl;
    legPivot.add(leg);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), shoeMat);
    shoe.scale.set(0.85, 0.72, 1.38);
    shoe.position.set(0, -0.45, 0.035);
    legPivot.add(shoe);

    return legPivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  if (isSitting) {
    leftLeg.rotation.x = -Math.PI * 0.48;
    rightLeg.rotation.x = -Math.PI * 0.48;
    leftArm.rotation.x = -0.25;
    rightArm.rotation.x = -0.25;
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

export function createDiverseFigurineCitizen(opts: {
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
}): FigurineCitizenRig {
  const { idx, mode, waypoints, baseX, baseZ, faceAngle = 0, speed = 1.9, accentMats, isSoftwareGl } = opts;

  const hairStyles: FigurineHairStyle[] = [
    'girl_long_bangs',
    'boy_bangs',
    'twin_pigtails',
    'beanie_blue',
    'beanie_red',
    'bob_ribbon',
    'low_ponytail',
    'blonde_bun',
  ];
  const outfitStyles: FigurineOutfitStyle[] = [
    'wedding_gown',
    'suit_formal',
    'sweater_jeans',
    'summer_dress_hat',
    'overalls',
    'mini_skirt_top',
    'coat_scarf',
  ];
  const tops = [
    0xf472b6, // soft pink
    0x1e293b, // formal black suit
    0xfacc15, // sunny yellow sweater
    0xdc2626, // festive red top
    0x3b82f6, // sky jacket
    0xa855f7, // lavender dress
    0xfce7f3, // ivory bridal top
    0x10b981, // mint green sweater
    0xf97316, // peach coral
    0xffffff, // crisp white shirt
  ];
  const bottoms = [
    0x1e3a8a, // classic jeans
    0x111827, // dark suit trousers
    0xf4a9c0, // rose pink gown
    0x9333ea, // purple skirt
    0xfef3c7, // champagne gown
    0x0284c7, // denim blue
    0xe11d48, // ruby skirt
    0x475569, // slate pants
  ];

  const outfitStyle = outfitStyles[idx % outfitStyles.length];
  const hairStyle =
    outfitStyle === 'suit_formal'
      ? idx % 4 === 1
        ? 'beanie_blue'
        : 'boy_bangs'
      : outfitStyle === 'wedding_gown'
        ? idx % 2 === 0
          ? 'girl_long_bangs'
          : 'blonde_bun'
        : hairStyles[idx % hairStyles.length];

  const isSitting = mode === 'chat' && (idx === 21 || idx === 25);

  const rig = createFigurineRig({
    topColor: tops[idx % tops.length],
    bottomColor: bottoms[(idx * 3) % bottoms.length],
    accentColor: tops[(idx + 3) % tops.length],
    skinColor: FIGURINE_SKIN_TONES[idx % FIGURINE_SKIN_TONES.length],
    hairColor: FIGURINE_HAIR_COLORS[(idx * 2) % FIGURINE_HAIR_COLORS.length],
    hairStyle,
    outfitStyle,
    hasScarf: hairStyle === 'beanie_blue' || hairStyle === 'beanie_red' || outfitStyle === 'coat_scarf',
    hasRoseBouquet: outfitStyle === 'wedding_gown' && idx % 2 === 0,
    hasSunHatProp: outfitStyle === 'summer_dress_hat',
    isSitting,
    scale: (opts.scale ?? 0.96) * 1.18,
    blinkOffset: idx * 0.57,
    isSoftwareGl,
  });

  rig.root.position.set(baseX, 0, baseZ);

  if (mode === 'concert') {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.34, 6),
      accentMats[idx % accentMats.length]
    );
    stick.position.set(0.04, -0.24, 0.14);
    stick.rotation.x = Math.PI * 0.35;
    rig.rightArm.add(stick);
  }

  return {
    root: rig.root,
    hips: rig.hips,
    head: rig.head,
    eyesGroup: rig.eyesGroup,
    leftArm: rig.leftArm,
    rightArm: rig.rightArm,
    leftLeg: rig.leftLeg,
    rightLeg: rig.rightLeg,
    mode,
    waypoints,
    speed,
    phase: idx * 0.85,
    blinkOffset: rig.blinkOffset,
    baseX,
    baseZ,
    faceAngle,
    baseHipY: rig.baseHipY,
    isSitting,
  };
}
