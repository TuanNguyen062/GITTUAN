import * as THREE from 'three';

export interface Human3DOptions {
  skinColor?: number;
  shirtColor?: number;
  pantsColor?: number;
  hairColor?: number;
  shoeColor?: number;
  mouthColor?: number;
  emissiveColor?: number;
  emissiveIntensity?: number;
  scale?: number;
  addHaloRing?: boolean;
}

export interface Human3DAnimateOptions {
  walking?: boolean;
  talking?: boolean;
  gesturing?: boolean;
  headYawTarget?: number;
}

export type Human3DGroup = THREE.Group & {
  userData: {
    animate: (time: number, walkingOrOptions?: boolean | Human3DAnimateOptions) => void;
    setBaseY: (y: number) => void;
  };
};

/**
 * Creates a realistic stylized articulated 3D human figure with torso, neck, head,
 * face, hair cap, eyes, pupils, ears, nose, animated mouth, arms with elbows,
 * legs with knees, and shoes. Based directly on the user's createHuman3D design.
 */
export function createHuman3D(options: Human3DOptions = {}): Human3DGroup {
  const human = new THREE.Group() as Human3DGroup;

  const skin = new THREE.MeshStandardMaterial({
    color: options.skinColor ?? 0xd9a780,
    roughness: 0.68,
    metalness: 0.04,
  });

  const shirt = new THREE.MeshStandardMaterial({
    color: options.shirtColor ?? 0x2196f3,
    roughness: 0.78,
    metalness: 0.08,
    emissive: options.emissiveColor ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
  });

  const pants = new THREE.MeshStandardMaterial({
    color: options.pantsColor ?? 0x26354a,
    roughness: 0.85,
  });

  const hair = new THREE.MeshStandardMaterial({
    color: options.hairColor ?? 0x211915,
    roughness: 0.82,
  });

  const white = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.4,
  });

  const black = new THREE.MeshStandardMaterial({
    color: options.shoeColor ?? 0x171717,
    roughness: 0.6,
  });

  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x171717,
    roughness: 0.2,
  });

  const mouthMat = new THREE.MeshStandardMaterial({
    color: options.mouthColor ?? 0x995c4c,
    roughness: 0.6,
  });

  function addMesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D
  ): THREE.Mesh {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function addSphere(
    radius: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D
  ): THREE.Mesh {
    return addMesh(new THREE.SphereGeometry(radius, 24, 16), material, x, y, z, parent);
  }

  function addCapsule(
    radius: number,
    length: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D
  ): THREE.Mesh {
    return addMesh(new THREE.CapsuleGeometry(radius, length, 8, 16), material, x, y, z, parent);
  }

  // Phần thân mặc áo
  const torso = addCapsule(0.18, 0.32, shirt, 0, 1.19, 0, human);
  torso.scale.set(1.3, 1, 0.8);

  // Cổ
  addCapsule(0.075, 0.1, skin, 0, 1.52, 0, human);

  // Đầu và khuôn mặt
  const head = new THREE.Group();
  head.position.y = 1.73;
  human.add(head);

  const face = addSphere(0.215, skin, 0, 0, 0, head);
  face.scale.set(1, 1.12, 0.93);

  // Tóc
  addMesh(
    new THREE.SphereGeometry(0.224, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hair,
    0,
    0.035,
    0,
    head
  );

  // Hai mắt, đồng tử và tai
  for (const side of [-1, 1] as const) {
    addSphere(0.032, white, side * 0.075, 0.025, 0.18, head);
    addSphere(0.015, pupilMat, side * 0.075, 0.025, 0.207, head);

    const ear = addSphere(0.054, skin, side * 0.2, -0.014, 0, head);
    ear.scale.set(0.6, 1, 0.65);
  }

  // Mũi
  addSphere(0.035, skin, 0, -0.032, 0.2, head);

  // Miệng (co giãn khi nhân vật nói chuyện)
  const mouth = addSphere(0.026, mouthMat, 0, -0.095, 0.18, head);
  mouth.scale.set(1.5, 0.3, 0.4);

  // Tạo cánh tay
  function createArm(side: -1 | 1) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.255, 1.4, 0);

    addCapsule(0.074, 0.18, shirt, 0, -0.12, 0, arm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.29;
    arm.add(elbow);

    addCapsule(0.052, 0.17, skin, 0, -0.1, 0, elbow);
    addSphere(0.062, skin, 0, -0.24, 0, elbow);

    human.add(arm);
    return { arm, elbow };
  }

  // Tạo chân và giày
  function createLeg(side: -1 | 1) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.115, 0.89, 0);

    addCapsule(0.095, 0.23, pants, 0, -0.17, 0, leg);

    const knee = new THREE.Group();
    knee.position.y = -0.38;
    leg.add(knee);

    addCapsule(0.077, 0.21, pants, 0, -0.16, 0, knee);
    addMesh(new THREE.BoxGeometry(0.16, 0.13, 0.26), black, 0, -0.445, 0.065, knee);

    human.add(leg);
    return { leg, knee };
  }

  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);

  // Tùy chọn vòng sáng hologram cho nhân vật NEXUS AI
  let haloRing: THREE.Mesh | null = null;
  if (options.addHaloRing) {
    const haloGeo = new THREE.TorusGeometry(0.46, 0.018, 12, 48);
    const haloMat = new THREE.MeshBasicMaterial({
      color: options.emissiveColor ?? 0x00f5ff,
      transparent: true,
      opacity: 0.72,
    });
    haloRing = new THREE.Mesh(haloGeo, haloMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.04;
    human.add(haloRing);
  }

  if (options.scale && options.scale !== 1) {
    human.scale.setScalar(options.scale);
  }

  let baseY = 0;

  human.userData = {
    setBaseY(y: number) {
      baseY = y;
    },
    animate(time: number, walkingOrOptions: boolean | Human3DAnimateOptions = true) {
      const opts: Human3DAnimateOptions =
        typeof walkingOrOptions === 'boolean'
          ? { walking: walkingOrOptions }
          : walkingOrOptions;

      const walking = Boolean(opts.walking);
      const talking = Boolean(opts.talking);
      const gesturing = Boolean(opts.gesturing || talking);
      const headYawTarget = opts.headYawTarget ?? 0;

      const swing = walking ? Math.sin(time * 7) * 0.48 : 0;

      if (walking) {
        leftArm.arm.rotation.x = -swing;
        rightArm.arm.rotation.x = swing;
        leftArm.elbow.rotation.x = -0.15;
        rightArm.elbow.rotation.x = -0.15;
        leftArm.arm.rotation.z = -0.04;
        rightArm.arm.rotation.z = 0.04;
      } else if (gesturing) {
        // Expressive speaking gestures
        leftArm.arm.rotation.x = -0.45 + Math.sin(time * 3.1) * 0.16;
        rightArm.arm.rotation.x = -0.62 + Math.cos(time * 3.8) * 0.24;
        leftArm.elbow.rotation.x = -0.55 + Math.sin(time * 2.7) * 0.14;
        rightArm.elbow.rotation.x = -0.78 + Math.cos(time * 4.2) * 0.2;
        leftArm.arm.rotation.z = -0.12 - Math.abs(Math.sin(time * 2.3)) * 0.08;
        rightArm.arm.rotation.z = 0.14 + Math.abs(Math.cos(time * 2.8)) * 0.1;
      } else {
        // Calm idle stance with subtle breathing
        leftArm.arm.rotation.x = Math.sin(time * 1.3) * 0.04;
        rightArm.arm.rotation.x = -Math.sin(time * 1.3) * 0.04;
        leftArm.elbow.rotation.x = -0.14;
        rightArm.elbow.rotation.x = -0.14;
        leftArm.arm.rotation.z = -0.04;
        rightArm.arm.rotation.z = 0.04;
      }

      leftLeg.leg.rotation.x = swing;
      rightLeg.leg.rotation.x = -swing;
      leftLeg.knee.rotation.x = Math.max(0, -swing);
      rightLeg.knee.rotation.x = Math.max(0, swing);

      const breathe = Math.sin(time * 2.1) * 0.008;
      human.position.y = baseY + (walking ? Math.abs(Math.sin(time * 7)) * 0.025 : breathe);

      // Lip-sync mouth animation while speaking
      if (talking) {
        const talkWave = Math.abs(Math.sin(time * 13.5)) * 0.85 + Math.abs(Math.cos(time * 9.2)) * 0.35;
        mouth.scale.set(1.5 + talkWave * 0.22, 0.35 + talkWave * 1.05, 0.45);
        head.rotation.x = Math.sin(time * 4.1) * 0.045;
      } else {
        mouth.scale.set(1.5, 0.3, 0.4);
        head.rotation.x = Math.sin(time * 1.2) * 0.015;
      }

      head.rotation.y = headYawTarget + Math.sin(time * 1.5) * 0.04;

      if (haloRing) {
        const pulse = 1 + Math.sin(time * 3.6) * 0.08;
        haloRing.scale.set(pulse, pulse, 1);
      }
    },
  };

  return human;
}

export function disposeHuman3D(human: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  human.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      if (mesh.geometry) geos.add(mesh.geometry);
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => mats.add(m));
      } else if (mesh.material) {
        mats.add(mesh.material);
      }
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}
