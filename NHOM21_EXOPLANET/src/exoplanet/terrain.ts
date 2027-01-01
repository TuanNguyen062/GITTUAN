import * as THREE from 'three';

export const WORLD_SIZE = 500;
export const WORLD_HALF = WORLD_SIZE / 2; // 250m each direction
export const WATER_LEVEL = -1.8;

function fract(v: number): number {
  return v - Math.floor(v);
}

function hash2(ix: number, iz: number): number {
  return fract(Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number, octaves = 5): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.08;
    amp *= 0.49;
  }
  return value;
}

function ridgedNoise(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
    sum += n * n * amp;
    freq *= 2.15;
    amp *= 0.46;
  }
  return sum;
}

/**
 * Rich, non-monotonous 500x500m procedural terrain heightmap for Planet X-47:
 * - Rolling valleys + ridged canyon spires
 * - Crash site trench & landing clearing around (-14, -18)
 * - Crystal lake basin around (75, 65)
 * - Rocky cave ridge around (-105, 90)
 * - Dramatic mountain rim near ±235m
 */
export function getTerrainHeight(x: number, z: number): number {
  const rolling = fbm(x * 0.0095 + 4.2, z * 0.0095 - 1.7, 5) * 12.5;
  const detail = fbm(x * 0.042, z * 0.042, 3) * 2.4;
  const ridges = Math.max(0, ridgedNoise(x * 0.008 - 2.1, z * 0.008 + 3.4, 4) - 0.58) * 22;

  // Crash site clearing & impact trench near (-14, -18) -> (8, 12)
  const distCrash = Math.hypot(x + 4, z + 4);
  const crashFlatten = Math.exp(-(distCrash * distCrash) / (36 * 36));
  const distImpact = Math.hypot(x + 14, z + 18);
  const impactDip = Math.exp(-(distImpact * distImpact) / (15 * 15)) * 1.8;

  // Carve crystal lake basin around (75, 65)
  const distLake = Math.hypot(x - 75, z - 65);
  const lakeCarve = Math.exp(-(distLake * distLake) / (34 * 34)) * 8.6;

  // Raise rocky cave ridge around (-105, 90)
  const distCave = Math.hypot(x + 105, z - 90);
  const caveRise = Math.exp(-(distCave * distCave) / (38 * 38)) * 13.0;

  // Raise dramatic canyon rim near world edges
  const edgeDist = Math.max(Math.abs(x), Math.abs(z));
  const rimT = Math.max(0, (edgeDist - 188) / 62);
  const rimLift = rimT * rimT * 32;

  let h = (rolling + ridges) * (1 - crashFlatten * 0.78) + detail * (1 - crashFlatten * 0.55);
  h = h - impactDip - lakeCarve + caveRise + rimLift + crashFlatten * 0.5;
  return h;
}

export function getTerrainNormal(x: number, z: number, out = new THREE.Vector3()): THREE.Vector3 {
  const eps = 0.55;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return out.set(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getZoneName(x: number, z: number, y: number): string {
  if (Math.hypot(x + 14, z + 18) < 40) {
    return 'Vùng Tàu Vũ Trụ Gặp Sự Cố';
  }
  if (Math.hypot(x - 75, z - 65) < 40) {
    return y < WATER_LEVEL + 0.5 ? 'Hồ Nước Tinh Thể X-47' : 'Bờ Hồ Tinh Thể';
  }
  if (Math.hypot(x + 105, z - 90) < 38) {
    return 'Vùng Hang Động Đá Cổ';
  }
  if (Math.hypot(x - 95, z + 85) < 44) {
    return 'Đồi Khoáng Sản & Tinh Thể';
  }
  if (Math.max(Math.abs(x), Math.abs(z)) > 188) {
    return 'Dãy Núi Rìa Thung Lũng';
  }
  return 'Rừng Phát Quang X-47';
}
