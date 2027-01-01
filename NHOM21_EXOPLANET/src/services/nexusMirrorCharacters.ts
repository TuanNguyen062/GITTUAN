import * as THREE from 'three';

export interface MirrorPersonOptions {
  skinColor?: number;
  shirtColor?: number;
  pantsColor?: number;
  hairColor?: number;
  shoeColor?: number;
  scale?: number;
  isBarber?: boolean;
  hasKey?: boolean;
  hasUmbrella?: boolean;
  isGhostMirror?: boolean;
}

export interface MirrorPersonAnimState {
  walking?: boolean;
  speaking?: boolean;
  sitting?: boolean;
  headYaw?: number;
  headPitch?: number;
  headTilt?: number;
  rightArmPitch?: number;
  rightArmRoll?: number;
  leftArmPitch?: number;
  leftArmRoll?: number;
  torsoPitch?: number;
  torsoYaw?: number;
  holdingKey?: boolean;
  holdUmbrella?: boolean;
}

export type MirrorPersonGroup = THREE.Group & {
  userData: {
    animate: (
      time: number,
      walkingOrState?: boolean | MirrorPersonAnimState,
      speaking?: boolean
    ) => void;
    keyMesh: THREE.Group | null;
    umbrellaGroup: THREE.Group | null;
    disposeLocalProps: () => void;
  };
};

const PALETTE = {
  skin: [0xe5b897, 0xd5a078, 0xb9825c],
  shirt: [0x3498db, 0xe74c3c, 0xecf0f1, 0x27ae60, 0xf39c12, 0x9b59b6],
  pants: [0x273449, 0x444444, 0x625547],
  hair: [0x171717, 0x302219, 0x493326],
};

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// Shared base geometry & cached material singletons (kept safe from scene.traverse dispose)
let sharedSphereGeo: THREE.SphereGeometry | null = null;
let sharedCapsuleGeo: THREE.CapsuleGeometry | null = null;
let sharedBoxGeo: THREE.BoxGeometry | null = null;
const cachedMaterials = new Map<number, THREE.MeshStandardMaterial>();

function getGeos() {
  if (!sharedSphereGeo) sharedSphereGeo = new THREE.SphereGeometry(1, 20, 16);
  if (!sharedCapsuleGeo) sharedCapsuleGeo = new THREE.CapsuleGeometry(0.5, 1, 6, 12);
  if (!sharedBoxGeo) sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  return { sphereGeo: sharedSphereGeo, capsuleGeo: sharedCapsuleGeo, boxGeo: sharedBoxGeo };
}

function getMat(color: number): THREE.MeshStandardMaterial {
  let mat = cachedMaterials.get(color);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
    cachedMaterials.set(color, mat);
  }
  return mat;
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  color: number,
  size: [number, number, number],
  position: [number, number, number]
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, getMat(color));
  mesh.scale.set(size[0], size[1], size[2]);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Builds a stylized vintage ornate brass key prop (composite 5-part THREE.Group).
 */
export function createAntiqueBrassKey(scale = 1): {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.34,
    metalness: 0.88,
    emissive: 0x45300b,
    emissiveIntensity: 0.45,
  });
  const patinaMat = new THREE.MeshStandardMaterial({
    color: 0x7c6230,
    roughness: 0.65,
    metalness: 0.55,
  });

  const ringGeo = new THREE.TorusGeometry(0.055, 0.014, 10, 20);
  const ring = new THREE.Mesh(ringGeo, brassMat);
  ring.position.set(0, 0, -0.09);
  group.add(ring);

  const collarGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10);
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, patinaMat);
  collar.position.set(0, 0, -0.032);
  group.add(collar);

  const shaftGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.19, 10);
  shaftGeo.rotateX(Math.PI / 2);
  const shaft = new THREE.Mesh(shaftGeo, brassMat);
  shaft.position.set(0, 0, 0.065);
  group.add(shaft);

  const bitGeo = new THREE.BoxGeometry(0.016, 0.048, 0.055);
  const bit = new THREE.Mesh(bitGeo, brassMat);
  bit.position.set(0, -0.024, 0.13);
  group.add(bit);

  const toothGeo = new THREE.BoxGeometry(0.018, 0.024, 0.018);
  const tooth = new THREE.Mesh(toothGeo, patinaMat);
  tooth.position.set(0, -0.048, 0.145);
  group.add(tooth);

  group.scale.setScalar(scale);

  return {
    group,
    disposables: [brassMat, patinaMat, ringGeo, collarGeo, shaftGeo, bitGeo, toothGeo],
  };
}

/**
 * Exact user createPerson() blueprint extended for "Bí mật chiếc gương lúc nửa đêm":
 * optional barber mustache/bow tie, antique brass key prop, umbrella for Scene 2 rain,
 * speaking lip-sync, sitting, recoil, head tilt, and independent arm kinematics.
 */
export function createMirrorPerson(options: MirrorPersonOptions = {}): MirrorPersonGroup {
  const person = new THREE.Group() as MirrorPersonGroup;
  const { sphereGeo, capsuleGeo, boxGeo } = getGeos();
  const localDisposables: Array<{ dispose: () => void }> = [];

  const skin = options.skinColor ?? pick(PALETTE.skin);
  const shirt = options.shirtColor ?? pick(PALETTE.shirt);
  const pants = options.pantsColor ?? pick(PALETTE.pants);
  const hair = options.hairColor ?? pick(PALETTE.hair);
  const shoe = options.shoeColor ?? 0x222222;

  // Pivot group for torso/head lean & subtle breathing
  const bodyPivot = new THREE.Group();
  person.add(bodyPivot);

  // Thân người
  addPart(bodyPivot, capsuleGeo, shirt, [0.43, 0.34, 0.28], [0, 1.17, 0]);

  // Subtle polo collar accent or barber coat apron + bow tie
  if (options.isBarber) {
    // Classic vintage cream barber apron front & bow tie
    addPart(bodyPivot, boxGeo, 0xd8d2c5, [0.28, 0.44, 0.05], [0, 1.12, 0.145]);
    addPart(bodyPivot, boxGeo, 0x7f1d1d, [0.11, 0.048, 0.04], [0, 1.44, 0.135]);
  } else {
    // Young man's neat polo collar
    addPart(bodyPivot, capsuleGeo, 0x244266, [0.21, 0.06, 0.17], [0, 1.44, 0.02]);
  }

  // Cổ
  addPart(bodyPivot, capsuleGeo, skin, [0.13, 0.09, 0.13], [0, 1.51, 0]);

  // Đầu
  const head = new THREE.Group();
  head.position.set(0, 1.73, 0);
  bodyPivot.add(head);

  addPart(head, sphereGeo, skin, [0.2, 0.23, 0.19], [0, 0, 0]);

  // Tóc
  addPart(head, sphereGeo, hair, [0.205, 0.125, 0.195], [0, 0.15, -0.015]);

  // Eyebrows + barber mustache
  for (const side of [-1, 1]) {
    addPart(head, boxGeo, hair, [0.056, 0.014, 0.014], [side * 0.072, 0.078, 0.175]);
    // Mắt và tai
    addPart(head, sphereGeo, 0xffffff, [0.032, 0.036, 0.02], [side * 0.071, 0.03, 0.17]);
    addPart(
      head,
      sphereGeo,
      options.isGhostMirror ? 0x0c1a24 : 0x151515,
      [0.015, 0.02, 0.012],
      [side * 0.071, 0.03, 0.189]
    );
    addPart(head, sphereGeo, skin, [0.035, 0.06, 0.035], [side * 0.195, 0, 0]);
  }

  if (options.isBarber) {
    // Signature vintage barber mustache
    addPart(head, sphereGeo, 0x7a7a7a, [0.068, 0.019, 0.02], [0, -0.056, 0.185]);
  }

  // Mũi
  addPart(head, sphereGeo, skin, [0.035, 0.045, 0.035], [0, -0.025, 0.19]);

  // Miệng
  const mouth = addPart(head, sphereGeo, 0x995c4c, [0.048, 0.012, 0.015], [0, -0.09, 0.175]);

  function makeArm(side: -1 | 1) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.25, 1.4, 0);
    bodyPivot.add(arm);

    addPart(arm, capsuleGeo, shirt, [0.14, 0.14, 0.14], [0, -0.12, 0]);
    addPart(arm, capsuleGeo, skin, [0.1, 0.14, 0.1], [0, -0.34, 0]);
    addPart(arm, sphereGeo, skin, [0.055, 0.07, 0.045], [0, -0.48, 0]);
    return arm;
  }

  function makeLeg(side: -1 | 1) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, 0.88, 0);
    person.add(leg);

    addPart(leg, capsuleGeo, pants, [0.17, 0.21, 0.17], [0, -0.18, 0]);

    const knee = new THREE.Group();
    knee.position.y = -0.38;
    leg.add(knee);

    addPart(knee, capsuleGeo, pants, [0.145, 0.18, 0.145], [0, -0.17, 0]);
    addPart(knee, boxGeo, shoe, [0.15, 0.13, 0.26], [0, -0.435, 0.06]);
    return { leg, knee };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Optional antique brass key held in right hand
  let keyMesh: THREE.Group | null = null;
  if (options.hasKey) {
    const builtKey = createAntiqueBrassKey(1.15);
    builtKey.group.position.set(0.01, -0.5, 0.09);
    builtKey.group.rotation.set(0.15, 0, Math.PI / 2);
    builtKey.group.visible = false;
    rightArm.add(builtKey.group);
    keyMesh = builtKey.group;
    localDisposables.push(...builtKey.disposables);
  }

  // Optional dark umbrella held in left hand during rain (Scene 2)
  let umbrellaGroup: THREE.Group | null = null;
  if (options.hasUmbrella) {
    const umb = new THREE.Group();
    const poleGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.92, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.4, metalness: 0.7 });
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(0, 0.36, 0);
    umb.add(pole);

    const canopyGeo = new THREE.ConeGeometry(0.68, 0.28, 12, 1, true);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(0, 0.76, 0);
    canopy.castShadow = true;
    umb.add(canopy);

    umb.position.set(0, -0.46, 0.06);
    umb.rotation.x = 0.22;
    umb.visible = false;
    leftArm.add(umb);
    umbrellaGroup = umb;
    localDisposables.push(poleGeo, poleMat, canopyGeo, canopyMat);
  }

  person.userData = {
    keyMesh,
    umbrellaGroup,
    disposeLocalProps: () => {
      localDisposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      });
    },
    animate: (
      time: number,
      walkingOrState: boolean | MirrorPersonAnimState = false,
      speakingArg = false
    ) => {
      const st: MirrorPersonAnimState =
        typeof walkingOrState === 'boolean'
          ? { walking: walkingOrState, speaking: speakingArg }
          : walkingOrState;

      const walking = Boolean(st.walking);
      const speaking = Boolean(st.speaking);
      const sitting = Boolean(st.sitting);

      if (sitting) {
        bodyPivot.position.y = -0.22;
        leftLeg.leg.position.y = 0.66;
        rightLeg.leg.position.y = 0.66;
        leftLeg.leg.rotation.x = -Math.PI * 0.48;
        rightLeg.leg.rotation.x = -Math.PI * 0.48;
        leftLeg.knee.rotation.x = Math.PI * 0.48;
        rightLeg.knee.rotation.x = Math.PI * 0.48;
      } else {
        bodyPivot.position.y = Math.sin(time * 2.2) * 0.008;
        leftLeg.leg.position.y = 0.88;
        rightLeg.leg.position.y = 0.88;
        const swing = walking ? Math.sin(time * 7) * 0.45 : 0;
        leftLeg.leg.rotation.x = swing;
        rightLeg.leg.rotation.x = -swing;
        leftLeg.knee.rotation.x = Math.max(0, -swing);
        rightLeg.knee.rotation.x = Math.max(0, swing);
      }

      const armSwing = walking ? Math.sin(time * 7) * 0.42 : 0;
      leftArm.rotation.x =
        st.leftArmPitch !== undefined
          ? st.leftArmPitch
          : st.holdUmbrella
            ? -0.95
            : sitting
              ? -0.45
              : -armSwing;
      leftArm.rotation.z = st.leftArmRoll ?? -0.06;

      rightArm.rotation.x =
        st.rightArmPitch !== undefined
          ? st.rightArmPitch
          : st.holdingKey
            ? -1.05
            : sitting
              ? -0.45
              : armSwing;
      rightArm.rotation.z = st.rightArmRoll ?? 0.06;

      bodyPivot.rotation.x = st.torsoPitch ?? 0;
      bodyPivot.rotation.y = st.torsoYaw ?? 0;

      head.rotation.y =
        st.headYaw !== undefined ? st.headYaw : Math.sin(time * 1.5) * 0.05;
      head.rotation.x = st.headPitch ?? 0;
      head.rotation.z = st.headTilt ?? 0;

      mouth.scale.y = speaking
        ? 0.012 + Math.abs(Math.sin(time * 12.5)) * 0.022
        : 0.012;

      if (keyMesh) keyMesh.visible = Boolean(st.holdingKey);
      if (umbrellaGroup) umbrellaGroup.visible = Boolean(st.holdUmbrella);
    },
  };

  person.scale.setScalar(options.scale ?? 0.9 + Math.random() * 0.2);

  return person;
}
