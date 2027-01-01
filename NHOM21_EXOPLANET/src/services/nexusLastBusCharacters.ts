import * as THREE from 'three';

export interface LastBusPersonOptions {
  skinColor?: number;
  shirtColor?: number;
  pantsColor?: number;
  hairColor?: number;
  shoeColor?: number;
  scale?: number;
  addTicket?: boolean;
}

export interface LastBusPersonAnimState {
  walking?: boolean;
  speaking?: boolean;
  sitting?: boolean;
  driving?: boolean;
  boarding?: boolean;
  holdingTicket?: boolean;
  headYaw?: number;
  headPitch?: number;
  turnSpeed?: number;
}

export type LastBusPersonGroup = THREE.Group & {
  userData: {
    animate: (
      time: number,
      walkingOrState?: boolean | LastBusPersonAnimState,
      speaking?: boolean
    ) => void;
    ticketMesh: THREE.Mesh | null;
  };
};

const PALETTE = {
  skin: [0xe5b897, 0xd5a078, 0xb9825c],
  shirt: [0x3498db, 0xe74c3c, 0xecf0f1, 0x27ae60, 0xf39c12, 0x9b59b6],
  pants: [0x273449, 0x444444, 0x625547],
  hair: [0x171717, 0x302219, 0x493326],
};

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// Shared geometry & cached material singletons (kept safe from scene.traverse dispose)
let sharedSphereGeo: THREE.SphereGeometry | null = null;
let sharedCapsuleGeo: THREE.CapsuleGeometry | null = null;
let sharedBoxGeo: THREE.BoxGeometry | null = null;
const cachedMaterials = new Map<number, THREE.MeshStandardMaterial>();
let cachedTicketTex: THREE.CanvasTexture | null = null;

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

function getVintageTicketTexture(): THREE.CanvasTexture {
  if (cachedTicketTex) return cachedTicketTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Aged yellowed paper base
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#e8d7a8');
  grad.addColorStop(0.5, '#d8c28c');
  grad.addColorStop(1, '#c4a96e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle vintage stains / creases
  ctx.strokeStyle = 'rgba(92, 64, 32, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 256);
  ctx.stroke();

  // Outer dashed ticket border
  ctx.strokeStyle = '#5c3c20';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(18, 18, 476, 220);
  ctx.setLineDash([]);

  // Header
  ctx.fillStyle = '#7f1d1d';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VÉ XE BUÝT · TUYẾN SỐ 09', 256, 66);

  ctx.fillStyle = '#3b2816';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('CHUYẾN CUỐI CÙNG — BẾN CŨ', 256, 108);

  // The eerie 30-year-old date!
  ctx.fillStyle = '#1f160d';
  ctx.font = 'bold 42px monospace';
  ctx.fillText('14 / 08 / 1996', 256, 168);

  ctx.fillStyle = '#7f1d1d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('(30 NĂM TRƯỚC · GIÁ: 1.000đ)', 256, 208);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTicketTex = tex;
  return tex;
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
 * Exact createPerson() blueprint provided by the user, extended with
 * sitting, driving, boarding, head turn, speaking mouth lip-sync,
 * and an optional vintage 1996 paper bus ticket in the right hand.
 */
export function createPerson(options: LastBusPersonOptions = {}): LastBusPersonGroup {
  const person = new THREE.Group() as LastBusPersonGroup;
  const { sphereGeo, capsuleGeo, boxGeo } = getGeos();

  const skin = options.skinColor ?? pick(PALETTE.skin);
  const shirt = options.shirtColor ?? pick(PALETTE.shirt);
  const pants = options.pantsColor ?? pick(PALETTE.pants);
  const hair = options.hairColor ?? pick(PALETTE.hair);
  const shoe = options.shoeColor ?? 0x222222;

  // Thân người
  addPart(person, capsuleGeo, shirt, [0.43, 0.34, 0.28], [0, 1.17, 0]);

  // Cổ
  addPart(person, capsuleGeo, skin, [0.13, 0.09, 0.13], [0, 1.51, 0]);

  // Đầu
  const head = new THREE.Group();
  head.position.set(0, 1.73, 0);
  person.add(head);

  addPart(head, sphereGeo, skin, [0.2, 0.23, 0.19], [0, 0, 0]);

  // Tóc
  addPart(head, sphereGeo, hair, [0.205, 0.125, 0.195], [0, 0.15, -0.015]);

  // Mắt và tai
  for (const side of [-1, 1] as const) {
    addPart(head, sphereGeo, 0xffffff, [0.032, 0.036, 0.02], [side * 0.071, 0.03, 0.17]);
    addPart(head, sphereGeo, 0x151515, [0.015, 0.02, 0.012], [side * 0.071, 0.03, 0.189]);
    addPart(head, sphereGeo, skin, [0.035, 0.06, 0.035], [side * 0.195, 0, 0]);
  }

  // Mũi
  addPart(head, sphereGeo, skin, [0.035, 0.045, 0.035], [0, -0.025, 0.19]);

  // Miệng (co giãn khi nói)
  const mouth = addPart(head, sphereGeo, 0x995c4c, [0.048, 0.012, 0.015], [0, -0.09, 0.175]);

  function makeArm(side: -1 | 1) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.25, 1.4, 0);
    person.add(arm);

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

  // Tấm vé xe buýt từ 30 năm trước (chỉ tạo cho nhân vật chính ở Cảnh 6)
  let ticketMesh: THREE.Mesh | null = null;
  if (options.addTicket) {
    const tGeo = new THREE.PlaneGeometry(0.32, 0.16);
    const tMat = new THREE.MeshStandardMaterial({
      map: getVintageTicketTexture(),
      roughness: 0.9,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(0xd8c28c),
      emissiveMap: getVintageTicketTexture(),
      emissiveIntensity: 0.28,
    });
    ticketMesh = new THREE.Mesh(tGeo, tMat);
    ticketMesh.position.set(0.02, -0.52, 0.12);
    ticketMesh.rotation.set(-0.35, 0.18, -0.06);
    ticketMesh.visible = false;
    rightArm.add(ticketMesh);
  }

  person.userData = {
    ticketMesh,
    animate(
      time: number,
      walkingOrState: boolean | LastBusPersonAnimState = false,
      speakingFlag = false
    ) {
      const state: LastBusPersonAnimState =
        typeof walkingOrState === 'boolean'
          ? { walking: walkingOrState, speaking: speakingFlag }
          : walkingOrState;

      const walking = Boolean(state.walking);
      const speaking = Boolean(state.speaking);
      const sitting = Boolean(state.sitting);
      const driving = Boolean(state.driving);
      const boarding = Boolean(state.boarding);
      const holdingTicket = Boolean(state.holdingTicket);

      if (ticketMesh) {
        ticketMesh.visible = holdingTicket;
      }

      if (driving) {
        // Seated driver gripping steering wheel with subtle swaying
        leftLeg.leg.rotation.x = -1.32;
        rightLeg.leg.rotation.x = -1.32;
        leftLeg.knee.rotation.x = 1.38;
        rightLeg.knee.rotation.x = 1.38;
        const steer = Math.sin(time * 1.4) * 0.12;
        leftArm.rotation.x = -1.1 + steer;
        rightArm.rotation.x = -1.1 - steer;
        leftArm.rotation.z = 0.16;
        rightArm.rotation.z = -0.16;
        head.rotation.x = state.headPitch ?? 0.04;
        head.rotation.y = (state.headYaw ?? 0) + Math.sin(time * 0.9) * 0.04;
      } else if (sitting) {
        // Silent eerie passengers seated rigidly
        leftLeg.leg.rotation.x = -1.42;
        rightLeg.leg.rotation.x = -1.42;
        leftLeg.knee.rotation.x = 1.45;
        rightLeg.knee.rotation.x = 1.45;
        leftArm.rotation.x = -0.58;
        rightArm.rotation.x = -0.58;
        leftArm.rotation.z = -0.06;
        rightArm.rotation.z = 0.06;
        head.rotation.x = state.headPitch ?? 0.14; // slightly bowed eerie stillness
        head.rotation.y = (state.headYaw ?? 0) + Math.sin(time * 0.55) * 0.015;
      } else if (holdingTicket) {
        // Right arm lifted showing the 1996 bus ticket!
        leftArm.rotation.x = 0.08 + Math.sin(time * 1.5) * 0.03;
        rightArm.rotation.x = -1.15 + Math.sin(time * 2.1) * 0.04;
        leftArm.rotation.z = -0.05;
        rightArm.rotation.z = -0.14;
        leftLeg.leg.rotation.x = 0;
        rightLeg.leg.rotation.x = 0;
        leftLeg.knee.rotation.x = 0;
        rightLeg.knee.rotation.x = 0;
        head.rotation.x = state.headPitch ?? 0.28; // looking down at ticket
        head.rotation.y = state.headYaw ?? -0.18;
      } else if (boarding) {
        const sw = Math.sin(time * 6.5) * 0.55;
        leftArm.rotation.x = -sw * 0.65;
        rightArm.rotation.x = sw * 0.65 - 0.35;
        leftArm.rotation.z = -0.05;
        rightArm.rotation.z = 0.05;
        leftLeg.leg.rotation.x = Math.max(-0.7, sw * 1.15);
        rightLeg.leg.rotation.x = Math.max(-0.7, -sw * 1.15);
        leftLeg.knee.rotation.x = Math.max(0.25, -sw * 0.9);
        rightLeg.knee.rotation.x = Math.max(0.25, sw * 0.9);
        head.rotation.x = state.headPitch ?? -0.06;
        head.rotation.y = state.headYaw ?? 0;
      } else {
        const swing = walking ? Math.sin(time * 7) * 0.45 : 0;
        leftArm.rotation.x = -swing;
        rightArm.rotation.x = speaking
          ? -0.42 + Math.sin(time * 4.5) * 0.14
          : swing;
        leftArm.rotation.z = -0.04;
        rightArm.rotation.z = speaking ? 0.1 : 0.04;
        leftLeg.leg.rotation.x = swing;
        rightLeg.leg.rotation.x = -swing;
        leftLeg.knee.rotation.x = Math.max(0, -swing);
        rightLeg.knee.rotation.x = Math.max(0, swing);
        head.rotation.x = state.headPitch ?? 0;
        head.rotation.y = (state.headYaw ?? 0) + Math.sin(time * 1.5) * 0.05;
      }

      // Chuyển động miệng khi nói
      mouth.scale.y = speaking
        ? 0.012 + Math.abs(Math.sin(time * 12)) * 0.022
        : 0.012;
    },
  };

  person.scale.setScalar(options.scale ?? 0.9 + Math.random() * 0.2);

  return person;
}
