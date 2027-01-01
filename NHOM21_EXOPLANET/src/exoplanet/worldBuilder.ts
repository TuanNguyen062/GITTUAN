import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { createExoplanetTextures } from './textures';
import { getTerrainHeight, getTerrainNormal, WATER_LEVEL, WORLD_SIZE } from './terrain';
import { SEASONS, SeasonId, WEATHERS, WeatherId } from './seasonsWeather';
import { SeasonEngine } from './SeasonEngine';
import { BUILDING_BLUEPRINTS, BuildingTypeId } from './survivalSystems';
import { GraphicsQuality, PlacedBuilding, WorldCollider } from './types';

function seededRand(seed: number): number {
  const s = Math.sin(seed * 91.3458 + 17.13) * 47453.5453;
  return s - Math.floor(s);
}

function perturbGeometry(
  geo: THREE.BufferGeometry,
  amp: number,
  freq: number,
  seed = 1
): THREE.BufferGeometry {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n =
      Math.sin(x * freq + seed) *
      Math.cos(y * freq * 1.3 + seed * 1.7) *
      Math.sin(z * freq * 0.9 - seed * 0.8);
    const scale = 1 + n * amp;
    pos.setXYZ(i, x * scale, y * scale, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

export interface ResourceTarget {
  label: string;
  itemId: string;
  count: number;
  x: number;
  z: number;
}

export interface ExoplanetWorldHandle {
  colliders: WorldCollider[];
  sunLight: THREE.DirectionalLight;
  findNearestResource: (px: number, pz: number) => ResourceTarget | null;
  syncBuildings: (buildings: PlacedBuilding[]) => void;
  updateBuildPreview: (
    active: boolean,
    type: BuildingTypeId | null,
    x: number,
    y: number,
    z: number,
    rotY: number,
    valid: boolean
  ) => void;
  update: (
    elapsedSec: number,
    dt: number,
    season: SeasonId,
    weather: WeatherId,
    timeOfDayHour: number,
    playerPos: THREE.Vector3
  ) => { isNight: boolean; temperatureC: number };
  setQuality: (q: GraphicsQuality) => void;
  dispose: () => void;
}

export function buildExoplanetWorld(scene: THREE.Scene): ExoplanetWorldHandle {
  const disposables: Array<{ dispose: () => void }> = [];
  const colliders: WorldCollider[] = [];
  const resourceNodes: ResourceTarget[] = [];
  const textures = createExoplanetTextures();

  // Dynamic Atmospheric Sky & Fog
  const fogColor = new THREE.Color(0x162838);
  scene.background = fogColor.clone();
  const fog = new THREE.FogExp2(0x162838, 0.0056);
  scene.fog = fog;

  // Starfield
  const starCount = 900;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = seededRand(i * 3 + 11) * Math.PI * 2;
    const phi = Math.acos(0.15 + seededRand(i * 3 + 12) * 0.85);
    const r = 415;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xdbeafe,
    size: 1.15,
    transparent: true,
    opacity: 0.7,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);
  disposables.push(starGeo, starMat);

  // Aurora Borealis Ribbon
  const auroraGeo = new THREE.PlaneGeometry(360, 48, 32, 4);
  const auroraMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
  auroraMesh.position.set(0, 145, -180);
  auroraMesh.rotation.x = 0.35;
  scene.add(auroraMesh);
  disposables.push(auroraGeo, auroraMat);

  // Two Textured Moons
  const moon1Geo = new THREE.SphereGeometry(28, 32, 24);
  const moon1Mat = new THREE.MeshStandardMaterial({
    map: textures.moon1Map,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.82,
    fog: false,
  });
  const moon1 = new THREE.Mesh(moon1Geo, moon1Mat);
  moon1.position.set(175, 195, -245);
  scene.add(moon1);

  const moon2Geo = new THREE.SphereGeometry(15, 28, 20);
  const moon2Mat = new THREE.MeshStandardMaterial({
    map: textures.moon2Map,
    emissive: 0x9333ea,
    emissiveIntensity: 0.32,
    roughness: 0.85,
    fog: false,
  });
  const moon2 = new THREE.Mesh(moon2Geo, moon2Mat);
  moon2.position.set(-145, 155, -265);
  scene.add(moon2);
  disposables.push(moon1Geo, moon1Mat, moon2Geo, moon2Mat);

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1b2832, 0.8);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffedd5, 2.2);
  sunLight.position.set(140, 125, -120);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 430;
  const dShadow = 145;
  sunLight.shadow.camera.left = -dShadow;
  sunLight.shadow.camera.right = dShadow;
  sunLight.shadow.camera.top = dShadow;
  sunLight.shadow.camera.bottom = -dShadow;
  sunLight.shadow.bias = -0.00045;
  scene.add(sunLight);

  // Terrain (210x210)
  const segs = 210;
  const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);
  const cSand = new THREE.Color(0x2a444d);
  const cMoss = new THREE.Color(0x184344);
  const cRust = new THREE.Color(0x523932);
  const cRock = new THREE.Color(0x3a404a);
  const normTmp = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const y = getTerrainHeight(x, z);
    tPos.setY(i, y);

    getTerrainNormal(x, z, normTmp);
    const slope = 1 - normTmp.y;
    if (y < WATER_LEVEL + 0.65) {
      tmpCol.copy(cSand);
    } else if (slope > 0.25 || y > 13) {
      tmpCol.copy(cRock).lerp(cRust, THREE.MathUtils.clamp((y - 10) / 14, 0, 0.55));
    } else if (y > 5.5) {
      tmpCol.copy(cMoss).lerp(cRust, THREE.MathUtils.clamp((y - 5.5) / 7, 0, 0.65));
    } else {
      tmpCol.copy(cMoss);
    }
    tColors[i * 3] = tmpCol.r;
    tColors[i * 3 + 1] = tmpCol.g;
    tColors[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0xffffff,
    map: textures.groundMap,
    normalMap: textures.groundNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.groundRoughness,
    roughness: 0.9,
    metalness: 0.05,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // Real-Time Reflective Lake Water + Winter Ice Cap
  const waterGeo = new THREE.CircleGeometry(48, 48);
  const water = new Water(waterGeo, {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals: textures.waterNormal,
    sunDirection: sunLight.position.clone().normalize(),
    sunColor: 0xffedd5,
    waterColor: 0x064e63,
    distortionScale: 2.8,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(75, WATER_LEVEL, 65);
  scene.add(water);

  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xcffafe,
    roughness: 0.18,
    metalness: 0.1,
    transmission: 0.25,
    transparent: true,
    opacity: 0.88,
  });
  const iceMesh = new THREE.Mesh(waterGeo, iceMat);
  iceMesh.rotation.x = -Math.PI / 2;
  iceMesh.position.set(75, WATER_LEVEL + 0.04, 65);
  iceMesh.visible = false;
  scene.add(iceMesh);
  disposables.push(waterGeo, iceMat);

  // Crashed Spaceship "ARES-IX"
  const shipGroup = new THREE.Group();
  const shipX = -14;
  const shipZ = -18;
  const shipY = getTerrainHeight(shipX, shipZ);
  shipGroup.position.set(shipX, shipY + 1.85, shipZ);
  shipGroup.rotation.set(0.14, 0.65, -0.2);

  const hullMat = new THREE.MeshStandardMaterial({
    map: textures.hullMap,
    normalMap: textures.hullNormal,
    roughnessMap: textures.hullRoughness,
    roughness: 0.44,
    metalness: 0.72,
  });
  const darkHullMat = new THREE.MeshStandardMaterial({
    color: 0x1c222b,
    normalMap: textures.hullNormal,
    roughness: 0.62,
    metalness: 0.68,
  });
  const reactorMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x00f5ff,
    emissiveIntensity: 2.8,
    roughness: 0.15,
  });
  const cockpitMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a2538,
    roughness: 0.08,
    metalness: 0.25,
    transmission: 0.35,
    clearcoat: 1.0,
  });
  disposables.push(hullMat, darkHullMat, reactorMat, cockpitMat);

  const fuselageGeo = new THREE.CylinderGeometry(3.1, 4.2, 23, 20);
  fuselageGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  shipGroup.add(fuselage);

  const ribGeo = new THREE.TorusGeometry(4.05, 0.18, 8, 24);
  for (let r = -8; r <= 8; r += 4) {
    const rib = new THREE.Mesh(ribGeo, darkHullMat);
    rib.position.z = r;
    rib.scale.setScalar(1 - (r + 10) * 0.012);
    shipGroup.add(rib);
  }

  const noseGeo = new THREE.ConeGeometry(3.1, 8.0, 20);
  noseGeo.rotateX(Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, hullMat);
  nose.position.z = 15.2;
  nose.castShadow = true;
  shipGroup.add(nose);

  const cockpitGeo = new THREE.BoxGeometry(2.5, 1.35, 4.8);
  const cockpit = new THREE.Mesh(cockpitGeo, cockpitMat);
  cockpit.position.set(0, 2.55, 8.6);
  shipGroup.add(cockpit);

  const wingGeo = new THREE.BoxGeometry(16, 0.55, 6.4);
  const wingL = new THREE.Mesh(wingGeo, hullMat);
  wingL.position.set(-7.0, -0.35, -2.5);
  wingL.rotation.set(0.05, -0.15, 0.16);
  wingL.castShadow = true;
  shipGroup.add(wingL);

  const wingR = new THREE.Mesh(wingGeo, darkHullMat);
  wingR.position.set(5.8, -1.2, -3.5);
  wingR.rotation.set(-0.08, 0.2, -0.38);
  wingR.scale.x = 0.62;
  wingR.castShadow = true;
  shipGroup.add(wingR);

  const nozzleGeo = new THREE.CylinderGeometry(1.1, 1.45, 2.4, 16, 1, true);
  nozzleGeo.rotateX(Math.PI / 2);
  const nozzleL = new THREE.Mesh(nozzleGeo, darkHullMat);
  nozzleL.position.set(-1.45, 0.2, -12.0);
  const nozzleR = nozzleL.clone();
  nozzleR.position.x = 1.45;
  shipGroup.add(nozzleL, nozzleR);

  const coreRingGeo = new THREE.TorusGeometry(1.8, 0.28, 12, 24);
  const coreRing = new THREE.Mesh(coreRingGeo, reactorMat);
  coreRing.position.set(0, 0.4, -11.4);
  shipGroup.add(coreRing);

  const shipLight = new THREE.PointLight(0x00f5ff, 14, 38);
  shipLight.position.set(0, 2.2, -11.8);
  shipGroup.add(shipLight);

  scene.add(shipGroup);
  disposables.push(fuselageGeo, ribGeo, noseGeo, cockpitGeo, wingGeo, nozzleGeo, coreRingGeo);

  const shipFwdX = Math.sin(0.65);
  const shipFwdZ = Math.cos(0.65);
  for (let s = -11; s <= 15; s += 4) {
    colliders.push({
      x: shipX + shipFwdX * s,
      z: shipZ + shipFwdZ * s,
      radius: 4.6,
      minY: shipY - 2,
      maxY: shipY + 8,
      kind: 'ship',
    });
  }
  resourceNodes.push({
    label: 'Linh kiện tàu Ares-IX',
    itemId: 'electronics',
    count: 1,
    x: shipX + 6,
    z: shipZ + 6,
  });

  // Cave Archway Formation
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.rockMap,
    normalMap: textures.rockNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.9,
    metalness: 0.08,
  });
  disposables.push(rockMat);
  const caveGroup = new THREE.Group();
  const caveBaseY = getTerrainHeight(-105, 90);
  caveGroup.position.set(-105, caveBaseY, 90);
  const caveRockGeo = perturbGeometry(new THREE.IcosahedronGeometry(6.5, 2), 0.22, 0.7, 3);
  const pillarL = new THREE.Mesh(caveRockGeo, rockMat);
  pillarL.position.set(-7.6, 4.2, 0);
  pillarL.scale.set(1, 1.55, 1.2);
  pillarL.castShadow = true;
  pillarL.receiveShadow = true;
  const pillarR = pillarL.clone();
  pillarR.position.set(7.6, 4.2, 0);
  const archTop = new THREE.Mesh(caveRockGeo, rockMat);
  archTop.position.set(0, 11.8, 0);
  archTop.scale.set(2.15, 0.75, 1.3);
  archTop.castShadow = true;
  caveGroup.add(pillarL, pillarR, archTop);
  scene.add(caveGroup);
  disposables.push(caveRockGeo);
  colliders.push(
    { x: -112.6, z: 90, radius: 6.2, minY: caveBaseY - 2, maxY: caveBaseY + 14, kind: 'rock' },
    { x: -97.4, z: 90, radius: 6.2, minY: caveBaseY - 2, maxY: caveBaseY + 14, kind: 'rock' }
  );

  // Multi-Part Alien Trees (with Seasonal Canopy Tint)
  const treeCount = 135;
  const trunkGeo = perturbGeometry(new THREE.CylinderGeometry(0.28, 0.78, 8.2, 10, 4), 0.14, 1.4, 7);
  trunkGeo.translate(0, 4.1, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    normalMap: textures.barkNormal,
    roughness: 0.88,
  });
  const branchGeo = new THREE.CylinderGeometry(0.12, 0.28, 4.2, 7);
  branchGeo.translate(0, 2.1, 0);
  const canopyGeo = perturbGeometry(new THREE.IcosahedronGeometry(2.7, 2), 0.24, 1.2, 11);
  canopyGeo.scale(1.35, 0.58, 1.25);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x064e3b,
    emissiveIntensity: 0.25,
    roughness: 0.72,
  });
  const podGeo = new THREE.SphereGeometry(0.45, 10, 8);
  podGeo.scale(1.3, 0.45, 1.1);
  const podMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const branchInst = new THREE.InstancedMesh(branchGeo, trunkMat, treeCount * 2);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount * 2);
  const podInst = new THREE.InstancedMesh(podGeo, podMat, treeCount * 2);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;
  branchInst.castShadow = true;
  canopyInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const canopyColor = new THREE.Color();
  let placedTrees = 0;

  for (let i = 0; i < 300 && placedTrees < treeCount; i++) {
    const angle = seededRand(i * 3 + 1) * Math.PI * 2;
    const dist = 28 + seededRand(i * 3 + 2) * 185;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;
    if (Math.hypot(tx - 75, tz - 65) < 50) continue;
    if (Math.hypot(tx - shipX, tz - shipZ) < 22) continue;
    if (Math.hypot(tx, tz) < 15) continue;

    const ty = getTerrainHeight(tx, tz);
    if (ty < WATER_LEVEL + 0.45) continue;

    const sc = 0.85 + seededRand(i * 3 + 3) * 0.95;
    const yaw = seededRand(i * 7) * Math.PI * 2;

    dummy.position.set(tx, ty - 0.3, tz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(placedTrees, dummy.matrix);

    for (let b = 0; b < 2; b++) {
      const bYaw = yaw + (b === 0 ? 0.6 : -2.1);
      const bTilt = 0.68;
      dummy.position.set(tx, ty + 5.1 * sc, tz);
      dummy.rotation.set(Math.sin(bYaw) * bTilt, bYaw, Math.cos(bYaw) * bTilt);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      branchInst.setMatrixAt(placedTrees * 2 + b, dummy.matrix);

      const cx = tx + Math.cos(bYaw) * 2.2 * sc;
      const cz = tz - Math.sin(bYaw) * 2.2 * sc;
      dummy.position.set(cx, ty + (7.8 + b * 0.9) * sc, cz);
      dummy.rotation.set(0, bYaw, 0);
      dummy.scale.set(sc * (1.1 - b * 0.15), sc, sc * (1.1 - b * 0.15));
      dummy.updateMatrix();
      canopyInst.setMatrixAt(placedTrees * 2 + b, dummy.matrix);

      dummy.position.set(
        tx + Math.cos(bYaw) * 0.55 * sc,
        ty + (2.1 + b * 1.4) * sc,
        tz + Math.sin(bYaw) * 0.55 * sc
      );
      dummy.rotation.set(0, bYaw, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      podInst.setMatrixAt(placedTrees * 2 + b, dummy.matrix);
      canopyColor.setHex(placedTrees % 2 === 0 ? 0xc084fc : 0x22d3ee);
      podInst.setColorAt(placedTrees * 2 + b, canopyColor);
    }

    colliders.push({
      x: tx,
      z: tz,
      radius: 0.8 * sc,
      minY: ty - 1,
      maxY: ty + 10 * sc,
      kind: 'tree',
    });
    if (placedTrees % 3 === 0) {
      resourceNodes.push({
        label: 'Thực phẩm & Sợi thực vật',
        itemId: placedTrees % 2 === 0 ? 'alien_food' : 'plant_fiber',
        count: 2,
        x: tx,
        z: tz,
      });
    }
    placedTrees++;
  }
  trunkInst.count = placedTrees;
  branchInst.count = placedTrees * 2;
  canopyInst.count = placedTrees * 2;
  podInst.count = placedTrees * 2;
  trunkInst.instanceMatrix.needsUpdate = true;
  branchInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  podInst.instanceMatrix.needsUpdate = true;
  if (podInst.instanceColor) podInst.instanceColor.needsUpdate = true;
  scene.add(trunkInst, branchInst, canopyInst, podInst);
  disposables.push(trunkGeo, trunkMat, branchGeo, canopyGeo, canopyMat, podGeo, podMat);

  // Spring Blooming Flowers (Instanced)
  const flowerCount = 180;
  const flowerGeo = new THREE.OctahedronGeometry(0.28, 0);
  flowerGeo.translate(0, 0.35, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xa855f7,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  let placedFlowers = 0;
  for (let i = 0; i < 320 && placedFlowers < flowerCount; i++) {
    const fx = (seededRand(i * 4 + 901) - 0.5) * 260;
    const fz = (seededRand(i * 4 + 902) - 0.5) * 260;
    const fy = getTerrainHeight(fx, fz);
    if (fy < WATER_LEVEL + 0.4) continue;
    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(0, seededRand(i) * 6, 0);
    dummy.scale.setScalar(0.8 + seededRand(i + 2) * 0.7);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(placedFlowers, dummy.matrix);
    placedFlowers++;
  }
  flowerInst.count = placedFlowers;
  flowerInst.instanceMatrix.needsUpdate = true;
  scene.add(flowerInst);
  disposables.push(flowerGeo, flowerMat);

  // Glowing Crystals (55)
  const crystalCount = 55;
  const crystalGeo = new THREE.OctahedronGeometry(0.95, 0);
  crystalGeo.scale(0.55, 2.2, 0.55);
  crystalGeo.translate(0, 1.35, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x00f5ff,
    emissiveIntensity: 1.8,
    roughness: 0.14,
    metalness: 0.25,
  });
  const crystalInst = new THREE.InstancedMesh(crystalGeo, crystalMat, crystalCount);
  let placedCrystals = 0;
  for (let i = 0; i < 140 && placedCrystals < crystalCount; i++) {
    const cx = (seededRand(i * 5 + 101) - 0.5) * 360;
    const cz = (seededRand(i * 5 + 102) - 0.5) * 360;
    const cy = getTerrainHeight(cx, cz);
    if (cy < WATER_LEVEL + 0.35) continue;
    const sc = 0.65 + seededRand(i * 5 + 103) * 1.15;
    dummy.position.set(cx, cy - 0.2, cz);
    dummy.rotation.set(
      (seededRand(i * 5 + 104) - 0.5) * 0.38,
      seededRand(i * 5 + 105) * Math.PI * 2,
      (seededRand(i * 5 + 106) - 0.5) * 0.38
    );
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    crystalInst.setMatrixAt(placedCrystals, dummy.matrix);
    canopyColor.setHex(placedCrystals % 4 === 0 ? 0xc084fc : 0x22d3ee);
    crystalInst.setColorAt(placedCrystals, canopyColor);

    colliders.push({
      x: cx,
      z: cz,
      radius: 0.85 * sc,
      minY: cy - 1,
      maxY: cy + 3 * sc,
      kind: 'crystal',
    });
    resourceNodes.push({
      label: 'Tinh thể năng lượng',
      itemId: 'energy_crystal',
      count: 1,
      x: cx,
      z: cz,
    });
    placedCrystals++;
  }
  crystalInst.count = placedCrystals;
  crystalInst.instanceMatrix.needsUpdate = true;
  if (crystalInst.instanceColor) crystalInst.instanceColor.needsUpdate = true;
  scene.add(crystalInst);
  disposables.push(crystalGeo, crystalMat);

  // Jagged Mineral Boulders (75)
  const boulderCount = 75;
  const boulderGeo = perturbGeometry(new THREE.IcosahedronGeometry(1.55, 1), 0.28, 1.1, 19);
  const boulderInst = new THREE.InstancedMesh(boulderGeo, rockMat, boulderCount);
  boulderInst.castShadow = true;
  boulderInst.receiveShadow = true;
  let placedBoulders = 0;
  const mineralCycle = ['iron_ore', 'copper_ore', 'stone', 'titanium'] as const;
  const mineralNames: Record<string, string> = {
    iron_ore: 'Quặng sắt',
    copper_ore: 'Quặng đồng',
    stone: 'Đá X-47',
    titanium: 'Quặng Titan',
  };
  for (let i = 0; i < 160 && placedBoulders < boulderCount; i++) {
    const rx = (seededRand(i * 7 + 301) - 0.5) * 390;
    const rz = (seededRand(i * 7 + 302) - 0.5) * 390;
    if (Math.hypot(rx, rz) < 16) continue;
    const ry = getTerrainHeight(rx, rz);
    if (ry < WATER_LEVEL - 0.5) continue;
    const isSpire = i % 5 === 0;
    const sc = 0.8 + seededRand(i * 7 + 303) * 1.5;
    dummy.position.set(rx, ry + (isSpire ? 1.2 * sc : 0.3 * sc), rz);
    dummy.rotation.set(seededRand(i) * 0.4, seededRand(i + 1) * 3.14, 0);
    dummy.scale.set(sc * 1.15, sc * (isSpire ? 2.4 : 0.8), sc);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(placedBoulders, dummy.matrix);

    colliders.push({
      x: rx,
      z: rz,
      radius: 1.45 * sc,
      minY: ry - 1,
      maxY: ry + 4 * sc,
      kind: 'rock',
    });
    const mId = mineralCycle[placedBoulders % mineralCycle.length];
    resourceNodes.push({
      label: mineralNames[mId],
      itemId: mId,
      count: 2,
      x: rx,
      z: rz,
    });
    placedBoulders++;
  }
  boulderInst.count = placedBoulders;
  boulderInst.instanceMatrix.needsUpdate = true;
  scene.add(boulderInst);
  disposables.push(boulderGeo);

  // Wind-Swaying Ferns (320)
  const fernCount = 320;
  const fernGeo = perturbGeometry(new THREE.CylinderGeometry(0.05, 0.52, 1.5, 5, 2), 0.15, 2.0, 5);
  fernGeo.translate(0, 0.75, 0);
  const fernMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.5,
    roughness: 0.6,
  });
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
  const fernBase: Array<{ x: number; y: number; z: number; rotY: number; sc: number }> = [];
  for (let i = 0; i < 520 && fernBase.length < fernCount; i++) {
    const fx = (seededRand(i * 4 + 501) - 0.5) * 330;
    const fz = (seededRand(i * 4 + 502) - 0.5) * 330;
    const fy = getTerrainHeight(fx, fz);
    if (fy < WATER_LEVEL + 0.35) continue;
    const sc = 0.6 + seededRand(i * 4 + 503) * 0.95;
    const rotY = seededRand(i * 4 + 504) * Math.PI * 2;
    fernBase.push({ x: fx, y: fy - 0.1, z: fz, rotY, sc });
    dummy.position.set(fx, fy - 0.1, fz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    fernInst.setMatrixAt(fernBase.length - 1, dummy.matrix);
  }
  fernInst.count = fernBase.length;
  fernInst.instanceMatrix.needsUpdate = true;
  scene.add(fernInst);
  disposables.push(fernGeo, fernMat);

  // Weather Particle System (Rain / Snow / Blizzard / Dust / Acid Rain / Autumn Leaves)
  const weatherCount = 1200;
  const weatherGeo = new THREE.BufferGeometry();
  const weatherPos = new Float32Array(weatherCount * 3);
  for (let i = 0; i < weatherCount; i++) {
    weatherPos[i * 3] = (seededRand(i * 3 + 801) - 0.5) * 90;
    weatherPos[i * 3 + 1] = seededRand(i * 3 + 802) * 36;
    weatherPos[i * 3 + 2] = (seededRand(i * 3 + 803) - 0.5) * 90;
  }
  weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPos, 3));
  const weatherMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.25,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
  weatherPoints.visible = false;
  scene.add(weatherPoints);
  disposables.push(weatherGeo, weatherMat);

  // Friendly Alien Creatures AI (12 glowing bioluminescent grazers)
  const creatureGroup = new THREE.Group();
  const creatureBodyGeo = new THREE.CapsuleGeometry(0.42, 0.7, 6, 12);
  creatureBodyGeo.rotateX(Math.PI / 2);
  const creatureMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const creatures: Array<{
    mesh: THREE.Mesh;
    x: number;
    z: number;
    yaw: number;
    timer: number;
    resting: boolean;
  }> = [];
  for (let i = 0; i < 12; i++) {
    const cx = (seededRand(i * 2 + 610) - 0.5) * 140;
    const cz = (seededRand(i * 2 + 611) - 0.5) * 140;
    const m = new THREE.Mesh(creatureBodyGeo, creatureMat);
    m.castShadow = true;
    m.position.set(cx, getTerrainHeight(cx, cz) + 0.65, cz);
    creatureGroup.add(m);
    creatures.push({
      mesh: m,
      x: cx,
      z: cz,
      yaw: seededRand(i + 620) * Math.PI * 2,
      timer: 2 + seededRand(i + 630) * 4,
      resting: false,
    });
  }
  scene.add(creatureGroup);
  disposables.push(creatureBodyGeo, creatureMat);

  // Placed Buildings Group & Translucent Build Preview
  const buildingsGroup = new THREE.Group();
  scene.add(buildingsGroup);

  const previewGeo = new THREE.BoxGeometry(1, 1, 1);
  const previewMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.45,
    wireframe: false,
  });
  const previewMesh = new THREE.Mesh(previewGeo, previewMat);
  previewMesh.visible = false;
  scene.add(previewMesh);
  disposables.push(previewGeo, previewMat);

  const dayBg = new THREE.Color(0x284b5c);
  const duskBg = new THREE.Color(0x2b1d2e);
  const nightBg = new THREE.Color(0x050b16);
  const daySun = new THREE.Color(0xfff1d6);
  const duskSun = new THREE.Color(0xff9e5e);
  const seasonEngine = new SeasonEngine(15);
  const seasonFoliageCol = new THREE.Color();
  const seasonTerrainCol = new THREE.Color();
  const baseTerrainTint = new THREE.Color(0xffffff);
  let lastSeasonApplied: SeasonId | null = null;
  let lastBuildingCount = -1;
  let lastBuildingSnow = false;

  return {
    colliders,
    sunLight,
    findNearestResource: (px, pz) => {
      // Check lake water shoreline
      const distLake = Math.hypot(px - 75, pz - 65);
      if (distLake < 50 && distLake > 32) {
        return { label: 'Nước tinh thể', itemId: 'water_raw', count: 1, x: 75, z: 65 };
      }
      let best: ResourceTarget | null = null;
      let bestDist = 5.2;
      for (let i = 0; i < resourceNodes.length; i++) {
        const r = resourceNodes[i];
        const d = Math.hypot(px - r.x, pz - r.z);
        if (d < bestDist) {
          bestDist = d;
          best = r;
        }
      }
      return best;
    },
    syncBuildings: (buildings) => {
      if (buildings.length === lastBuildingCount) return;
      lastBuildingCount = buildings.length;
      while (buildingsGroup.children.length > 0) {
        const c = buildingsGroup.children.pop()!;
        buildingsGroup.remove(c);
      }
      // Remove old building colliders & re-add
      for (let i = colliders.length - 1; i >= 0; i--) {
        if (colliders[i].kind === 'building') colliders.splice(i, 1);
      }
      for (const b of buildings) {
        const bp = BUILDING_BLUEPRINTS.find((x) => x.id === b.type);
        if (!bp) continue;
        const geo = new THREE.BoxGeometry(bp.size[0], bp.size[1], bp.size[2]);
        const mat = new THREE.MeshStandardMaterial({
          color: bp.colorHex,
          roughness: 0.35,
          metalness: 0.65,
          transparent: b.type === 'glass_door' || b.type === 'greenhouse',
          opacity: b.type === 'glass_door' || b.type === 'greenhouse' ? 0.65 : 1,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(b.x, b.y + bp.size[1] / 2, b.z);
        mesh.rotation.y = b.rotY;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        buildingsGroup.add(mesh);
        if (b.type !== 'foundation' && b.type !== 'roof') {
          colliders.push({
            x: b.x,
            z: b.z,
            radius: Math.max(bp.size[0], bp.size[2]) * 0.42,
            minY: b.y - 1,
            maxY: b.y + bp.size[1],
            kind: 'building',
          });
        }
      }
    },
    updateBuildPreview: (active, type, x, y, z, rotY, valid) => {
      if (!active || !type) {
        previewMesh.visible = false;
        return;
      }
      const bp = BUILDING_BLUEPRINTS.find((b) => b.id === type);
      if (!bp) {
        previewMesh.visible = false;
        return;
      }
      previewMesh.visible = true;
      previewMesh.scale.set(bp.size[0], bp.size[1], bp.size[2]);
      previewMesh.position.set(x, y + bp.size[1] / 2, z);
      previewMesh.rotation.y = rotY;
      previewMat.color.setHex(valid ? 0x22c55e : 0xef4444);
    },
    setQuality: (q) => {
      sunLight.castShadow = q !== 'low';
      fernInst.visible = q !== 'low';
      weatherPoints.visible = q !== 'low' && weatherPoints.visible;
    },
    update: (elapsedSec, dt, season, weather, timeOfDayHour, playerPos) => {
      const seasonMeta = SEASONS[season];
      const weatherMeta = WEATHERS[weather];

      // Seasonal color & lake freeze updates (using SeasonEngine smoothstep interpolation)
      const sIdx = season === 'spring' ? 0 : season === 'summer' ? 1 : season === 'autumn' ? 2 : 3;
      const seState = seasonEngine.update(sIdx * 15 + 7);
      if (lastSeasonApplied !== season) {
        lastSeasonApplied = season;
        seasonFoliageCol.setHex(seasonMeta.foliageHex).lerp(seState.foliage, 0.45);
        canopyMat.color.copy(seasonFoliageCol);
        flowerInst.visible = season === 'spring' || season === 'summer';
        iceMesh.visible = season === 'winter';
        water.visible = season !== 'winter';
        if (season === 'winter') {
          seasonTerrainCol.setHex(0xdbeafe);
        } else if (season === 'autumn') {
          seasonTerrainCol.setHex(0xd6b48c);
        } else {
          seasonTerrainCol.copy(baseTerrainTint);
        }
        terrainMat.color.copy(seasonTerrainCol);
      }

      // Snow cap tint on placed buildings in winter
      const wantSnow = season === 'winter';
      if (wantSnow !== lastBuildingSnow) {
        lastBuildingSnow = wantSnow;
        buildingsGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (mat.emissive) {
              mat.emissive.setHex(wantSnow ? 0x334155 : 0x000000);
              mat.emissiveIntensity = wantSnow ? 0.35 : 0;
            }
          }
        });
      }

      // Sun & Sky from timeOfDayHour
      const cycle = (timeOfDayHour % 24) / 24;
      const sunAngle = cycle * Math.PI * 2 - Math.PI / 2;
      const sunElev = Math.sin(sunAngle);
      const dayFactor = THREE.MathUtils.clamp((sunElev + 0.15) / 0.65, 0, 1);
      const duskFactor = THREE.MathUtils.clamp(1 - Math.abs(sunElev) * 3.5, 0, 1);
      const nightFactor = 1 - dayFactor;
      const isNight = timeOfDayHour < 6 || timeOfDayHour >= 18.5;

      // Double Eclipse dims sun and shifts moons near sun
      const eclipseMult = weather === 'double_eclipse' ? 0.18 : 1.0;
      const lightning =
        (weather === 'thunderstorm' || weather === 'ion_storm') &&
        Math.sin(elapsedSec * 19.3) * Math.sin(elapsedSec * 7.1) > 0.88
          ? 2.8
          : 0;

      sunLight.position.set(Math.cos(sunAngle) * 160, Math.max(-25, sunElev * 165), -115);
      sunLight.intensity =
        (0.28 + dayFactor * 2.1 * seasonMeta.solarMultiplier * weatherMeta.solarFactor) *
          eclipseMult +
        lightning;
      sunLight.color.copy(daySun).lerp(duskSun, duskFactor * 0.85);
      hemiLight.intensity = (0.35 + dayFactor * 0.55) * eclipseMult;

      // Sky & Fog
      fogColor.copy(nightBg).lerp(dayBg, dayFactor * eclipseMult).lerp(duskBg, duskFactor * 0.55);
      if (weather === 'dust_storm') fogColor.lerp(new THREE.Color(0x7c4a26), 0.55);
      if (weather === 'acid_rain') fogColor.lerp(new THREE.Color(0x1f3a24), 0.5);
      (scene.background as THREE.Color).copy(fogColor);
      fog.color.copy(fogColor);
      fog.density = weatherMeta.fogDensity;
      starMat.opacity = 0.15 + nightFactor * 0.8 + (weather === 'double_eclipse' ? 0.65 : 0);

      // Aurora Borealis
      auroraMat.opacity = weather === 'aurora' ? 0.42 + Math.sin(elapsedSec * 1.3) * 0.15 : 0;
      auroraMesh.visible = weather === 'aurora';
      if (auroraMesh.visible) {
        auroraMat.color.setHSL(0.48 + Math.sin(elapsedSec * 0.3) * 0.12, 0.85, 0.58);
      }

      // Bioluminescence at night
      podMat.emissiveIntensity = 0.7 + nightFactor * 2.4;
      crystalMat.emissiveIntensity = 1.0 + nightFactor * 2.0;
      fernMat.emissiveIntensity = 0.22 + nightFactor * 1.15;
      canopyMat.emissiveIntensity = 0.1 + nightFactor * 0.45;

      // Weather Particles (Rain / Snow / Blizzard / Dust / Acid / Autumn Leaves)
      const showWeatherParticles =
        weather === 'rain' ||
        weather === 'thunderstorm' ||
        weather === 'acid_rain' ||
        weather === 'snow' ||
        weather === 'blizzard' ||
        weather === 'dust_storm' ||
        (season === 'autumn' && weather === 'windy');
      weatherPoints.visible = showWeatherParticles;
      if (showWeatherParticles) {
        weatherPoints.position.set(playerPos.x, playerPos.y, playerPos.z);
        const isRain = weather === 'rain' || weather === 'thunderstorm' || weather === 'acid_rain';
        const isSnow = weather === 'snow' || weather === 'blizzard';
        weatherMat.color.setHex(
          weather === 'acid_rain'
            ? 0x84cc16
            : isRain
            ? 0x93c5fd
            : isSnow
            ? 0xf8fafc
            : weather === 'dust_storm'
            ? 0xd97706
            : 0xf59e0b
        );
        weatherMat.size = isRain ? 0.22 : isSnow ? 0.34 : 0.38;
        const fallSpeed = isRain ? 26 : weather === 'blizzard' ? 12 : 4.5;
        const driftX = weatherMeta.windStrength * 3.5;
        const posAttr = weatherGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < weatherCount; i++) {
          let wx = posAttr.getX(i) + driftX * dt;
          let wy = posAttr.getY(i) - fallSpeed * dt;
          if (wy < -4) wy = 32;
          if (wx > 45) wx = -45;
          posAttr.setXY(i, wx, wy);
        }
        posAttr.needsUpdate = true;
      }

      // Water shader
      const wUniforms = (water.material as THREE.ShaderMaterial).uniforms;
      if (wUniforms?.time) wUniforms.time.value = elapsedSec * 0.65;
      if (wUniforms?.sunDirection) wUniforms.sunDirection.value.copy(sunLight.position).normalize();

      // Reactor pulse
      shipLight.intensity = 10 + Math.sin(elapsedSec * 3.5) * 4.0;
      reactorMat.emissiveIntensity = 2.2 + Math.sin(elapsedSec * 3.5) * 0.8;

      // Wind-swaying ferns
      const wind = weatherMeta.windStrength;
      for (let i = 0; i < fernBase.length; i += 2) {
        const f = fernBase[i];
        const sway = Math.sin(elapsedSec * (1.8 + wind) + f.x * 0.14 + f.z * 0.12) * (0.12 * wind);
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(sway, f.rotY, sway * 0.6);
        dummy.scale.set(f.sc, f.sc, f.sc);
        dummy.updateMatrix();
        fernInst.setMatrixAt(i, dummy.matrix);
      }
      fernInst.instanceMatrix.needsUpdate = true;

      // Friendly Alien Creatures AI (wander, rest at night, gently avoid player)
      for (const c of creatures) {
        c.timer -= dt;
        const distPlayer = Math.hypot(c.x - playerPos.x, c.z - playerPos.z);
        if (distPlayer < 6.5) {
          c.yaw = Math.atan2(c.x - playerPos.x, c.z - playerPos.z);
          c.resting = false;
          c.timer = 2.5;
        } else if (c.timer <= 0) {
          c.resting = isNight ? Math.random() < 0.65 : Math.random() < 0.25;
          c.yaw += (Math.random() - 0.5) * 2.2;
          c.timer = 3 + Math.random() * 5;
        }
        if (!c.resting) {
          const spd = distPlayer < 6.5 ? 4.2 : 1.6;
          c.x = THREE.MathUtils.clamp(c.x + Math.sin(c.yaw) * spd * dt, -140, 140);
          c.z = THREE.MathUtils.clamp(c.z + Math.cos(c.yaw) * spd * dt, -140, 140);
        }
        const cy = getTerrainHeight(c.x, c.z);
        c.mesh.position.set(c.x, cy + (c.resting ? 0.35 : 0.65 + Math.sin(elapsedSec * 5) * 0.08), c.z);
        c.mesh.rotation.y = c.yaw;
      }

      const temperatureC = Math.round(
        seasonMeta.baseTempC + weatherMeta.tempDeltaC + dayFactor * 6 - nightFactor * 7
      );
      return { isNight, temperatureC };
    },
    dispose: () => {
      textures.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
