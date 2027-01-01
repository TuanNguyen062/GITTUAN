import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SeasonId } from './seasonsWeather';

export type HumanEmotion = 'neutral' | 'happy' | 'surprised' | 'sad';
export type HumanGender = 'male' | 'female';
export type HumanFacePreset = 'explorer' | 'scientist' | 'commander';
export type HumanHairStyle = 'short' | 'bob' | 'ponytail' | 'helmet';
export type HumanAnimationName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'crouch_idle'
  | 'crouch_walk'
  | 'jump'
  | 'swim';

export interface CharacterCustomization {
  gender: HumanGender;
  facePreset: HumanFacePreset;
  hairStyle: HumanHairStyle;
  hairColor: string;
  eyeColor: string;
  skinTone: string;
  outfitSeason: SeasonId;
}

export const DEFAULT_CHARACTER_CUSTOMIZATION: CharacterCustomization = {
  gender: 'male',
  facePreset: 'explorer',
  hairStyle: 'short',
  hairColor: '#2c1e16',
  eyeColor: '#4a3520',
  skinTone: '#e0ac8b',
  outfitSeason: 'spring',
};

const CHAR_CUSTOM_KEY = 'exoplanet_character_custom_v1';

export function loadCharacterCustomization(): CharacterCustomization {
  try {
    const raw = window.localStorage.getItem(CHAR_CUSTOM_KEY);
    if (!raw) return { ...DEFAULT_CHARACTER_CUSTOMIZATION };
    return { ...DEFAULT_CHARACTER_CUSTOMIZATION, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_CHARACTER_CUSTOMIZATION };
  }
}

export function saveCharacterCustomization(cfg: CharacterCustomization): void {
  try {
    window.localStorage.setItem(CHAR_CUSTOM_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

export interface SkinTextureBundle {
  color: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  ao: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates high-resolution procedural PBR skin textures (albedo with pores/subsurface warmth,
 * tangent-space normal map, roughness map, and ambient occlusion map) with exact color spaces.
 */
export function createSkinTextures(baseHex = '#e0ac8b'): SkinTextureBundle {
  const S = 512;
  const makeC = () => {
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    return [c, c.getContext('2d')!] as const;
  };

  const [cCan, cCtx] = makeC();
  const [nCan, nCtx] = makeC();
  const [rCan, rCtx] = makeC();
  const [aCan, aCtx] = makeC();

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, S, S);
  // Subtle subsurface blush warmth on cheeks/nose
  const blush = cCtx.createRadialGradient(S * 0.5, S * 0.52, 20, S * 0.5, S * 0.52, S * 0.42);
  blush.addColorStop(0, 'rgba(224, 118, 102, 0.22)');
  blush.addColorStop(1, 'rgba(224, 118, 102, 0)');
  cCtx.fillStyle = blush;
  cCtx.fillRect(0, 0, S, S);

  nCtx.fillStyle = 'rgb(128,128,255)';
  nCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(168,168,168)';
  rCtx.fillRect(0, 0, S, S);
  aCtx.fillStyle = 'rgb(240,240,240)';
  aCtx.fillRect(0, 0, S, S);

  // Micro skin pores & natural freckles
  for (let i = 0; i < 4800; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 43758.5453;
    const x = (s1 - Math.floor(s1)) * S;
    const y = (s2 - Math.floor(s2)) * S;
    const rad = 0.8 + ((i % 7) / 7) * 1.4;
    cCtx.fillStyle = i % 11 === 0 ? 'rgba(130, 74, 52, 0.14)' : 'rgba(255, 224, 204, 0.08)';
    cCtx.fillRect(x, y, rad, rad);

    nCtx.fillStyle = i % 2 === 0 ? 'rgb(134,132,255)' : 'rgb(122,124,255)';
    nCtx.fillRect(x, y, 1.5, 1.5);
  }

  const color = new THREE.CanvasTexture(cCan);
  color.colorSpace = THREE.SRGBColorSpace;
  color.needsUpdate = true;

  const normal = new THREE.CanvasTexture(nCan);
  normal.colorSpace = THREE.NoColorSpace;
  normal.needsUpdate = true;

  const roughness = new THREE.CanvasTexture(rCan);
  roughness.colorSpace = THREE.NoColorSpace;
  roughness.needsUpdate = true;

  const ao = new THREE.CanvasTexture(aCan);
  ao.colorSpace = THREE.NoColorSpace;
  ao.needsUpdate = true;

  return {
    color,
    normal,
    roughness,
    ao,
    dispose: () => {
      color.dispose();
      normal.dispose();
      roughness.dispose();
      ao.dispose();
    },
  };
}

export function createSkinMaterial(textures: {
  color?: THREE.Texture | null;
  normal?: THREE.Texture | null;
  roughness?: THREE.Texture | null;
  ao?: THREE.Texture | null;
}): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    map: textures.color || null,
    normalMap: textures.normal || null,
    roughnessMap: textures.roughness || null,
    aoMap: textures.ao || null,
    roughness: 0.65,
    metalness: 0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.5,
    sheen: 0.1,
    sheenRoughness: 0.7,
    specularIntensity: 0.35,
    normalScale: new THREE.Vector2(0.8, 0.8),
  });
}

export interface HumanAnimationState {
  isSwimming?: boolean;
  isJumping?: boolean;
  isCrouching?: boolean;
  isMoving?: boolean;
  isRunning?: boolean;
}

export function updateAnimation(character: HumanEngine, state: HumanAnimationState): void {
  if (state.isSwimming) {
    character.play('swim');
  } else if (state.isJumping) {
    character.play('jump');
  } else if (state.isCrouching) {
    character.play(state.isMoving ? 'crouch_walk' : 'crouch_idle');
  } else if (state.isRunning) {
    character.play('run');
  } else if (state.isMoving) {
    character.play('walk');
  } else {
    character.play('idle');
  }
}

const OUTFIT_COLORS: Record<SeasonId, { primary: number; secondary: number; accent: number }> = {
  spring: { primary: 0x5c6443, secondary: 0x252b22, accent: 0x22d3ee },
  summer: { primary: 0xd8e0e8, secondary: 0x1e293b, accent: 0x38bdf8 },
  autumn: { primary: 0xc24924, secondary: 0x302826, accent: 0xfbbf24 },
  winter: { primary: 0xe2e8f0, secondary: 0x334155, accent: 0x67e8f9 },
};

interface MorphTargetBinding {
  mesh: THREE.Mesh;
  index: number;
}

export class HumanEngine {
  public scene: THREE.Scene;
  public loader: GLTFLoader;
  public model: THREE.Group | null = null;
  public mixer: THREE.AnimationMixer | null = null;
  public actions = new Map<string, THREE.AnimationAction>();
  public bones = new Map<string, THREE.Object3D>();
  public morphs = new Map<string, MorphTargetBinding[]>();
  public currentAction: THREE.AnimationAction | null = null;
  public elapsed = 0;
  public blinkClock = 0;
  public blinkInterval = 3;

  private disposables: Array<{ dispose: () => void }> = [];
  private skinBundle: SkinTextureBundle | null = null;
  private proceduralAnimName: HumanAnimationName = 'idle';
  private proceduralMorphValues = new Map<string, number>();

  // Procedural rig references for blinking, breathing, emotions & animation blending
  private rigParts: {
    hips?: THREE.Group;
    chest?: THREE.Group;
    head?: THREE.Group;
    leftArm?: THREE.Group;
    rightArm?: THREE.Group;
    leftLeg?: THREE.Group;
    rightLeg?: THREE.Group;
    eyelidL?: THREE.Mesh;
    eyelidR?: THREE.Mesh;
    browL?: THREE.Mesh;
    browR?: THREE.Mesh;
    mouth?: THREE.Mesh;
  } = {};

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.loader = new GLTFLoader();
  }

  public async load(url: string): Promise<THREE.Group> {
    const gltf = await this.loader.loadAsync(url);
    this.dispose();
    this.model = gltf.scene;

    this.model.traverse((object) => {
      if ((object as THREE.Bone).isBone) {
        this.bones.set(object.name, object);
      }
      if ((object as THREE.Mesh).isMesh) {
        const mesh = object as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.morphTargetDictionary) {
          for (const [name, index] of Object.entries(mesh.morphTargetDictionary)) {
            if (!this.morphs.has(name)) {
              this.morphs.set(name, []);
            }
            this.morphs.get(name)!.push({ mesh, index });
          }
        }
      }
    });

    this.scene.add(this.model);
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const clip of gltf.animations) {
      this.actions.set(clip.name.toLowerCase(), this.mixer.clipAction(clip));
    }
    this.play('idle');
    return this.model;
  }

  /**
   * Builds a high-detail realistic 3D Human Character with PBR skin, eyes, eyebrows,
   * eyelashes, customizable hair, facial morphs, and 4-season astronaut suit.
   */
  public buildRealisticHuman(cfg: CharacterCustomization): THREE.Group {
    this.dispose();
    const root = new THREE.Group();
    this.model = root;

    this.skinBundle = createSkinTextures(cfg.skinTone);
    const skinMat = createSkinMaterial(this.skinBundle);
    const outfit = OUTFIT_COLORS[cfg.outfitSeason] ?? OUTFIT_COLORS.spring;

    const suitMat = new THREE.MeshStandardMaterial({
      color: outfit.primary,
      roughness: 0.46,
      metalness: 0.18,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: outfit.secondary,
      roughness: 0.62,
      metalness: 0.28,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: outfit.accent,
      emissive: outfit.accent,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: cfg.hairColor,
      roughness: 0.72,
      metalness: 0.05,
    });
    const scleraMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.15,
    });
    const irisMat = new THREE.MeshStandardMaterial({
      color: cfg.eyeColor,
      roughness: 0.2,
    });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050508 });
    const lipMat = new THREE.MeshPhysicalMaterial({
      color: cfg.gender === 'female' ? 0xb55d62 : 0x9e5f5a,
      roughness: 0.45,
      clearcoat: 0.2,
    });
    this.disposables.push(
      skinMat,
      suitMat,
      darkMat,
      accentMat,
      hairMat,
      scleraMat,
      irisMat,
      pupilMat,
      lipMat
    );

    const hips = new THREE.Group();
    hips.position.y = 0.9;
    root.add(hips);
    this.bones.set('Hips', hips);

    const chest = new THREE.Group();
    chest.position.y = 0.25;
    hips.add(chest);
    this.bones.set('Spine', chest);

    const torsoW = cfg.gender === 'female' ? 0.42 : 0.48;
    const torsoGeo = new THREE.CapsuleGeometry(torsoW * 0.48, 0.36, 8, 16);
    const torso = new THREE.Mesh(torsoGeo, suitMat);
    torso.position.y = 0.22;
    torso.scale.set(1.15, 1, 0.72);
    torso.castShadow = true;
    chest.add(torso);
    this.disposables.push(torsoGeo);

    // Tactical chest rig + oxygen backpack
    const rigGeo = new THREE.BoxGeometry(torsoW * 0.92, 0.32, 0.31);
    const rigMesh = new THREE.Mesh(rigGeo, darkMat);
    rigMesh.position.set(0, 0.28, 0.01);
    rigMesh.castShadow = true;
    chest.add(rigMesh);

    const packGeo = new THREE.BoxGeometry(0.38, 0.48, 0.22);
    const pack = new THREE.Mesh(packGeo, darkMat);
    pack.position.set(0, 0.26, -0.22);
    pack.castShadow = true;
    chest.add(pack);

    const stripGeo = new THREE.BoxGeometry(0.03, 0.36, 0.02);
    const sL = new THREE.Mesh(stripGeo, accentMat);
    sL.position.set(-0.11, 0.26, -0.34);
    const sR = sL.clone();
    sR.position.x = 0.11;
    chest.add(sL, sR);
    this.disposables.push(rigGeo, packGeo, stripGeo);

    // Neck & Realistic Head (Skin PBR material ONLY on skin meshes)
    const neckGeo = new THREE.CylinderGeometry(0.068, 0.078, 0.14, 14);
    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.y = 0.54;
    chest.add(neck);
    this.disposables.push(neckGeo);

    const head = new THREE.Group();
    head.position.set(0, 0.68, 0.01);
    chest.add(head);
    this.bones.set('Head', head);

    const headScaleX =
      cfg.facePreset === 'commander' ? 0.96 : cfg.facePreset === 'scientist' ? 0.86 : 0.91;
    const headGeo = new THREE.SphereGeometry(0.145, 28, 24);
    headGeo.scale(headScaleX, 1.15, 0.98);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.castShadow = true;
    head.add(headMesh);
    this.disposables.push(headGeo);

    // Nose & Ears (Skin PBR)
    const noseGeo = new THREE.ConeGeometry(0.02, 0.052, 8);
    const nose = new THREE.Mesh(noseGeo, skinMat);
    nose.rotation.x = 0.55;
    nose.position.set(0, -0.01, 0.142);
    head.add(nose);

    const earGeo = new THREE.SphereGeometry(0.028, 10, 8);
    earGeo.scale(0.45, 1.25, 0.75);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.135 * headScaleX, -0.01, -0.01);
    const earR = earL.clone();
    earR.position.x = 0.135 * headScaleX;
    head.add(earL, earR);
    this.disposables.push(noseGeo, earGeo);

    // Eyes (Sclera, Iris, Pupil) + Eyelids + Eyebrows + Eyelashes
    const eyeGeo = new THREE.SphereGeometry(0.022, 14, 12);
    const irisGeo = new THREE.SphereGeometry(0.012, 12, 10);
    const pupilGeo = new THREE.SphereGeometry(0.006, 10, 8);
    const lidGeo = new THREE.SphereGeometry(0.0245, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const browGeo = new THREE.BoxGeometry(0.044, 0.009, 0.012);
    this.disposables.push(eyeGeo, irisGeo, pupilGeo, lidGeo, browGeo);

    const makeEye = (side: -1 | 1) => {
      const ex = side * 0.046;
      const ey = 0.022;
      const ez = 0.118;
      const sclera = new THREE.Mesh(eyeGeo, scleraMat);
      sclera.position.set(ex, ey, ez);
      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.position.set(ex, ey, ez + 0.014);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(ex, ey, ez + 0.021);
      const lid = new THREE.Mesh(lidGeo, skinMat);
      lid.position.set(ex, ey, ez);
      lid.rotation.x = -0.95; // open by default
      const brow = new THREE.Mesh(browGeo, hairMat);
      brow.position.set(ex, ey + 0.036, ez + 0.01);
      brow.rotation.z = side * -0.08;
      head.add(sclera, iris, pupil, lid, brow);
      return { lid, brow };
    };
    const leftEye = makeEye(-1);
    const rightEye = makeEye(1);

    // Mouth / Lips
    const mouthGeo = new THREE.CapsuleGeometry(0.009, 0.042, 4, 8);
    mouthGeo.rotateZ(Math.PI / 2);
    const mouth = new THREE.Mesh(mouthGeo, lipMat);
    mouth.position.set(0, -0.068, 0.128);
    head.add(mouth);
    this.disposables.push(mouthGeo);

    // Hair Styles / Helmet
    if (cfg.hairStyle === 'helmet') {
      const helmGeo = new THREE.SphereGeometry(0.185, 22, 18);
      const helmMat = new THREE.MeshPhysicalMaterial({
        color: outfit.primary,
        roughness: 0.25,
        metalness: 0.45,
      });
      const visorGeo = new THREE.SphereGeometry(0.165, 20, 16, -Math.PI * 0.4, Math.PI * 0.8, 0.45, 1.35);
      const visorMat = new THREE.MeshPhysicalMaterial({
        color: 0xa5f3fc,
        roughness: 0.08,
        metalness: 0.1,
        transmission: 0.72,
        transparent: true,
        opacity: 0.55,
      });
      const helm = new THREE.Mesh(helmGeo, helmMat);
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.z = 0.025;
      head.add(helm, visor);
      this.disposables.push(helmGeo, helmMat, visorGeo, visorMat);
    } else {
      const capGeo = new THREE.SphereGeometry(0.152, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62);
      capGeo.scale(headScaleX * 1.02, 1.12, 1.02);
      const hairCap = new THREE.Mesh(capGeo, hairMat);
      hairCap.position.y = 0.015;
      hairCap.rotation.x = -0.18;
      head.add(hairCap);
      this.disposables.push(capGeo);

      if (cfg.hairStyle === 'bob') {
        const bobGeo = new THREE.CylinderGeometry(0.145, 0.16, 0.22, 16, 1, true, Math.PI * 0.4, Math.PI * 1.2);
        const bob = new THREE.Mesh(bobGeo, hairMat);
        bob.position.set(0, -0.04, -0.015);
        head.add(bob);
        this.disposables.push(bobGeo);
      } else if (cfg.hairStyle === 'ponytail') {
        const tailGeo = new THREE.ConeGeometry(0.055, 0.24, 10);
        const tail = new THREE.Mesh(tailGeo, hairMat);
        tail.position.set(0, -0.03, -0.17);
        tail.rotation.x = -0.45;
        head.add(tail);
        this.disposables.push(tailGeo);
      }
    }

    // Arms & Legs
    const armGeo = new THREE.CapsuleGeometry(0.068, 0.42, 6, 12);
    const legGeo = new THREE.CapsuleGeometry(0.088, 0.56, 6, 12);
    const bootGeo = new THREE.BoxGeometry(0.14, 0.12, 0.24);
    this.disposables.push(armGeo, legGeo, bootGeo);

    const leftArm = new THREE.Group();
    leftArm.position.set(-(torsoW * 0.55 + 0.07), 0.44, 0);
    const lArmMesh = new THREE.Mesh(armGeo, suitMat);
    lArmMesh.position.y = -0.22;
    lArmMesh.castShadow = true;
    leftArm.add(lArmMesh);
    chest.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(torsoW * 0.55 + 0.07, 0.44, 0);
    const rArmMesh = new THREE.Mesh(armGeo, suitMat);
    rArmMesh.position.y = -0.22;
    rArmMesh.castShadow = true;
    rightArm.add(rArmMesh);
    chest.add(rightArm);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.12, 0, 0);
    const lLegMesh = new THREE.Mesh(legGeo, suitMat);
    lLegMesh.position.y = -0.34;
    lLegMesh.castShadow = true;
    const lBoot = new THREE.Mesh(bootGeo, darkMat);
    lBoot.position.set(0, -0.76, 0.04);
    lBoot.castShadow = true;
    leftLeg.add(lLegMesh, lBoot);
    hips.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.12, 0, 0);
    const rLegMesh = new THREE.Mesh(legGeo, suitMat);
    rLegMesh.position.y = -0.34;
    rLegMesh.castShadow = true;
    const rBoot = new THREE.Mesh(bootGeo, darkMat);
    rBoot.position.set(0, -0.76, 0.04);
    rBoot.castShadow = true;
    rightLeg.add(rLegMesh, rBoot);
    hips.add(rightLeg);

    this.rigParts = {
      hips,
      chest,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      eyelidL: leftEye.lid,
      eyelidR: rightEye.lid,
      browL: leftEye.brow,
      browR: rightEye.brow,
      mouth,
    };

    this.scene.add(root);
    return root;
  }

  public play(name: string, fade = 0.3): boolean {
    const key = name.toLowerCase() as HumanAnimationName;
    this.proceduralAnimName = key;

    const next = this.actions.get(key);
    if (!next || next === this.currentAction) {
      return false;
    }
    next.reset();
    next.setEffectiveWeight(1);
    next.setEffectiveTimeScale(1);
    next.play();
    if (this.currentAction) {
      this.currentAction.crossFadeTo(next, fade, false);
    }
    this.currentAction = next;
    return true;
  }

  public setMorph(name: string, value: number): void {
    const clamped = THREE.MathUtils.clamp(value, 0, 1);
    this.proceduralMorphValues.set(name, clamped);

    const targets = this.morphs.get(name);
    if (!targets) return;
    for (const target of targets) {
      if (target.mesh.morphTargetInfluences) {
        target.mesh.morphTargetInfluences[target.index] = clamped;
      }
    }
  }

  public updateBlink(delta: number): void {
    this.blinkClock += delta;
    const t = this.blinkClock - this.blinkInterval;
    const blink = t >= 0 && t < 0.18 ? Math.sin((t / 0.18) * Math.PI) : 0;
    this.setMorph('eyeBlinkLeft', blink);
    this.setMorph('eyeBlinkRight', blink);
    if (t >= 0.18) {
      this.blinkClock = 0;
      this.blinkInterval = 2 + Math.random() * 4;
    }
  }

  public setEmotion(emotion: HumanEmotion, strength = 1): void {
    const emotions: Record<HumanEmotion, Record<string, number>> = {
      neutral: {},
      happy: {
        mouthSmileLeft: 0.7,
        mouthSmileRight: 0.7,
        cheekSquintLeft: 0.3,
        cheekSquintRight: 0.3,
      },
      surprised: {
        browInnerUp: 0.8,
        eyeWideLeft: 0.5,
        eyeWideRight: 0.5,
        jawOpen: 0.4,
      },
      sad: {
        browInnerUp: 0.4,
        mouthFrownLeft: 0.5,
        mouthFrownRight: 0.5,
      },
    };

    const names = new Set(Object.values(emotions).flatMap(Object.keys));
    for (const name of names) {
      this.setMorph(name, 0);
    }
    const values = emotions[emotion] || {};
    for (const [name, value] of Object.entries(values)) {
      this.setMorph(name, value * strength);
    }
  }

  public setPosition(x: number, y: number, z: number): void {
    this.model?.position.set(x, y, z);
  }

  public setRotation(y: number): void {
    if (this.model) {
      this.model.rotation.y = y;
    }
  }

  public update(delta: number): void {
    this.elapsed += delta;
    this.mixer?.update(delta);
    this.updateBlink(delta);

    // Procedural rig animation, breathing & facial morphs
    const p = this.rigParts;
    if (!p.hips || !p.chest) return;

    // Natural breathing motion
    const breath = Math.sin(this.elapsed * 2.2) * 0.018;
    p.chest.scale.set(1 + breath, 1, 1 + breath);

    // Facial morph application
    const blinkL = this.proceduralMorphValues.get('eyeBlinkLeft') ?? 0;
    const blinkR = this.proceduralMorphValues.get('eyeBlinkRight') ?? 0;
    const browUp = this.proceduralMorphValues.get('browInnerUp') ?? 0;
    const smile = this.proceduralMorphValues.get('mouthSmileLeft') ?? 0;
    const frown = this.proceduralMorphValues.get('mouthFrownLeft') ?? 0;
    const jawOpen = this.proceduralMorphValues.get('jawOpen') ?? 0;

    if (p.eyelidL) p.eyelidL.rotation.x = THREE.MathUtils.lerp(-0.95, 0.05, blinkL);
    if (p.eyelidR) p.eyelidR.rotation.x = THREE.MathUtils.lerp(-0.95, 0.05, blinkR);
    if (p.browL) p.browL.position.y = 0.058 + browUp * 0.012 - frown * 0.006;
    if (p.browR) p.browR.position.y = 0.058 + browUp * 0.012 - frown * 0.006;
    if (p.mouth) {
      p.mouth.scale.set(1 + smile * 0.25, 1 + jawOpen * 1.4, 1);
      p.mouth.position.y = -0.068 + smile * 0.005 - frown * 0.005;
    }

    // Blended limb & posture animations
    const anim = this.proceduralAnimName;
    const isCrouch = anim === 'crouch_idle' || anim === 'crouch_walk';
    const isMove = anim === 'walk' || anim === 'run' || anim === 'crouch_walk';
    const freq = anim === 'run' ? 11.5 : anim === 'swim' ? 6.0 : 6.8;
    const amp = anim === 'run' ? 0.72 : anim === 'crouch_walk' ? 0.35 : 0.48;

    const targetHipY = isCrouch ? 0.62 : anim === 'swim' ? 0.75 : 0.9;
    p.hips.position.y = THREE.MathUtils.damp(p.hips.position.y, targetHipY, 10, delta);
    const targetTilt = isCrouch ? 0.28 : anim === 'swim' ? 1.15 : anim === 'run' ? 0.14 : 0;
    p.chest.rotation.x = THREE.MathUtils.damp(p.chest.rotation.x, targetTilt, 10, delta);

    if (anim === 'jump') {
      p.leftLeg!.rotation.x = THREE.MathUtils.damp(p.leftLeg!.rotation.x, 0.4, 10, delta);
      p.rightLeg!.rotation.x = THREE.MathUtils.damp(p.rightLeg!.rotation.x, -0.25, 10, delta);
      p.leftArm!.rotation.x = THREE.MathUtils.damp(p.leftArm!.rotation.x, -0.55, 10, delta);
      p.rightArm!.rotation.x = THREE.MathUtils.damp(p.rightArm!.rotation.x, -0.55, 10, delta);
    } else if (isMove || anim === 'swim') {
      const s = Math.sin(this.elapsed * freq) * amp;
      p.leftLeg!.rotation.x = THREE.MathUtils.damp(p.leftLeg!.rotation.x, s, 14, delta);
      p.rightLeg!.rotation.x = THREE.MathUtils.damp(p.rightLeg!.rotation.x, -s, 14, delta);
      p.leftArm!.rotation.x = THREE.MathUtils.damp(p.leftArm!.rotation.x, -s * 0.85, 14, delta);
      p.rightArm!.rotation.x = THREE.MathUtils.damp(p.rightArm!.rotation.x, s * 0.85, 14, delta);
    } else {
      p.leftLeg!.rotation.x = THREE.MathUtils.damp(p.leftLeg!.rotation.x, 0, 10, delta);
      p.rightLeg!.rotation.x = THREE.MathUtils.damp(p.rightLeg!.rotation.x, 0, 10, delta);
      p.leftArm!.rotation.x = THREE.MathUtils.damp(p.leftArm!.rotation.x, 0, 10, delta);
      p.rightArm!.rotation.x = THREE.MathUtils.damp(p.rightArm!.rotation.x, 0, 10, delta);
    }
  }

  public dispose(): void {
    this.mixer?.stopAllAction();
    if (this.model) {
      this.mixer?.uncacheRoot(this.model);
      this.scene.remove(this.model);
    }
    this.skinBundle?.dispose();
    this.skinBundle = null;
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];
    this.actions.clear();
    this.bones.clear();
    this.morphs.clear();
    this.rigParts = {};
    this.model = null;
    this.mixer = null;
    this.currentAction = null;
  }
}
