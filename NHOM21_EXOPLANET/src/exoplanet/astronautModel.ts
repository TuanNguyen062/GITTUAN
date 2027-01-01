import * as THREE from 'three';

export interface AstronautRig {
  root: THREE.Group;
  updateAnimation: (dt: number, speed: number, crouching: boolean, grounded: boolean) => void;
  dispose: () => void;
}

/**
 * Builds a realistic sci-fi astronaut model (white/dark-grey suit, cyan energy lines,
 * oxygen backpack, reflective helmet visor) for TPS mode.
 */
export function createAstronautModel(): AstronautRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const suitMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ec,
    roughness: 0.42,
    metalness: 0.18,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e252d,
    roughness: 0.65,
    metalness: 0.25,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00d9ff,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0xffa87a,
    roughness: 0.12,
    metalness: 0.85,
  });
  disposables.push(suitMat, darkMat, cyanMat, visorMat);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Torso
  const torsoGeo = new THREE.BoxGeometry(0.5, 0.64, 0.3);
  const torso = new THREE.Mesh(torsoGeo, suitMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  bodyGroup.add(torso);
  disposables.push(torsoGeo);

  // Chest harness + cyan energy core
  const chestGeo = new THREE.BoxGeometry(0.42, 0.34, 0.33);
  const chest = new THREE.Mesh(chestGeo, darkMat);
  chest.position.set(0, 1.24, 0.01);
  chest.castShadow = true;
  bodyGroup.add(chest);
  disposables.push(chestGeo);

  const coreGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16);
  const core = new THREE.Mesh(coreGeo, cyanMat);
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 1.26, 0.17);
  bodyGroup.add(core);
  disposables.push(coreGeo);

  // Oxygen Backpack + cyan strips
  const packGeo = new THREE.BoxGeometry(0.42, 0.56, 0.24);
  const pack = new THREE.Mesh(packGeo, darkMat);
  pack.position.set(0, 1.22, -0.24);
  pack.castShadow = true;
  bodyGroup.add(pack);
  disposables.push(packGeo);

  const stripGeo = new THREE.BoxGeometry(0.035, 0.42, 0.02);
  const stripL = new THREE.Mesh(stripGeo, cyanMat);
  stripL.position.set(-0.12, 1.22, -0.365);
  const stripR = stripL.clone();
  stripR.position.x = 0.12;
  bodyGroup.add(stripL, stripR);
  disposables.push(stripGeo);

  // Helmet + Visor
  const helmetGeo = new THREE.SphereGeometry(0.21, 20, 16);
  const helmet = new THREE.Mesh(helmetGeo, suitMat);
  helmet.position.set(0, 1.66, 0);
  helmet.castShadow = true;
  bodyGroup.add(helmet);
  disposables.push(helmetGeo);

  const visorGeo = new THREE.SphereGeometry(0.165, 18, 14, -Math.PI * 0.42, Math.PI * 0.84, 0.35, 1.45);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 1.66, 0.08);
  bodyGroup.add(visor);
  disposables.push(visorGeo);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.42, 6, 10);
  disposables.push(armGeo);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 1.44, 0);
  const leftArm = new THREE.Mesh(armGeo, suitMat);
  leftArm.position.y = -0.24;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  bodyGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 1.44, 0);
  const rightArm = new THREE.Mesh(armGeo, suitMat);
  rightArm.position.y = -0.24;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  bodyGroup.add(rightArmPivot);

  // Legs
  const legGeo = new THREE.CapsuleGeometry(0.105, 0.56, 6, 10);
  const bootGeo = new THREE.BoxGeometry(0.18, 0.14, 0.28);
  disposables.push(legGeo, bootGeo);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.14, 0.86, 0);
  const leftLeg = new THREE.Mesh(legGeo, suitMat);
  leftLeg.position.y = -0.34;
  leftLeg.castShadow = true;
  const leftBoot = new THREE.Mesh(bootGeo, darkMat);
  leftBoot.position.set(0, -0.75, 0.04);
  leftBoot.castShadow = true;
  leftLegPivot.add(leftLeg, leftBoot);
  bodyGroup.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.14, 0.86, 0);
  const rightLeg = new THREE.Mesh(legGeo, suitMat);
  rightLeg.position.y = -0.34;
  rightLeg.castShadow = true;
  const rightBoot = new THREE.Mesh(bootGeo, darkMat);
  rightBoot.position.set(0, -0.75, 0.04);
  rightBoot.castShadow = true;
  rightLegPivot.add(rightLeg, rightBoot);
  bodyGroup.add(rightLegPivot);

  let walkPhase = 0;

  return {
    root,
    updateAnimation: (dt, speed, crouching, grounded) => {
      const targetBodyY = crouching ? -0.32 : 0;
      bodyGroup.position.y = THREE.MathUtils.damp(bodyGroup.position.y, targetBodyY, 12, dt);

      if (!grounded) {
        leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0.35, 10, dt);
        rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -0.25, 10, dt);
        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, -0.45, 10, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.45, 10, dt);
        return;
      }

      if (speed > 0.35) {
        walkPhase += dt * speed * 1.45;
        const swing = Math.sin(walkPhase) * Math.min(0.75, speed * 0.085);
        leftLegPivot.rotation.x = swing;
        rightLegPivot.rotation.x = -swing;
        leftArmPivot.rotation.x = -swing * 0.8;
        rightArmPivot.rotation.x = swing * 0.8;
      } else {
        leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0, 10, dt);
        rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, 0, 10, dt);
        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, 0, 10, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, 0, 10, dt);
      }
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
