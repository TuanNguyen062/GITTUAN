import * as THREE from 'three';

function hash2d(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a grayscale height canvas into a true RGB tangent-space normal map.
 */
function heightCanvasToNormalMap(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d')!;
  const src = hCtx.getImageData(0, 0, w, h).data;

  const [nCanvas, nCtx] = makeCanvas(w);
  const dstImg = nCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nCtx.putImageData(dstImg, 0, 0);
  return finalizeTexture(nCanvas, repeatX, repeatY, false);
}

export interface ExoplanetPbrTextureSet {
  groundMap: THREE.CanvasTexture;
  groundNormal: THREE.CanvasTexture;
  groundRoughness: THREE.CanvasTexture;
  hullMap: THREE.CanvasTexture;
  hullNormal: THREE.CanvasTexture;
  hullRoughness: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  rockMap: THREE.CanvasTexture;
  rockNormal: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  moon1Map: THREE.CanvasTexture;
  moon2Map: THREE.CanvasTexture;
  dispose: () => void;
}

export function createExoplanetTextures(): ExoplanetPbrTextureSet {
  const S = 512;

  // 1. Alien ground albedo + height -> normal + roughness
  const [gCanvas, gCtx] = makeCanvas(S);
  const [ghCanvas, ghCtx] = makeCanvas(S);
  const [grCanvas, grCtx] = makeCanvas(S);
  gCtx.fillStyle = '#26363c';
  gCtx.fillRect(0, 0, S, S);
  ghCtx.fillStyle = '#808080';
  ghCtx.fillRect(0, 0, S, S);
  grCtx.fillStyle = '#d4d4d4';
  grCtx.fillRect(0, 0, S, S);

  for (let i = 0; i < 8500; i++) {
    const x = hash2d(i, 1) * S;
    const y = hash2d(i, 2) * S;
    const r = 1.2 + hash2d(i, 3) * 6.5;
    const tone = hash2d(i, 4);
    gCtx.fillStyle =
      tone > 0.78
        ? 'rgba(22, 95, 98, 0.36)'
        : tone > 0.45
        ? 'rgba(64, 58, 52, 0.34)'
        : 'rgba(18, 26, 33, 0.42)';
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();

    const hv = Math.floor(80 + tone * 145);
    ghCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    ghCtx.beginPath();
    ghCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    ghCtx.fill();

    const rv = Math.floor(175 + (1 - tone) * 65);
    grCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    grCtx.fillRect(x, y, r, r);
  }
  const groundMap = finalizeTexture(gCanvas, 52, 52, true);
  const groundNormal = heightCanvasToNormalMap(ghCanvas, 2.4, 52, 52);
  const groundRoughness = finalizeTexture(grCanvas, 52, 52, false);

  // 2. Spaceship hull plating + normal + roughness
  const [hCanvas, hCtx] = makeCanvas(S);
  const [hhCanvas, hhCtx] = makeCanvas(S);
  const [hrCanvas, hrCtx] = makeCanvas(S);
  hCtx.fillStyle = '#aeb9c4';
  hCtx.fillRect(0, 0, S, S);
  hhCtx.fillStyle = '#909090';
  hhCtx.fillRect(0, 0, S, S);
  hrCtx.fillStyle = '#787878';
  hrCtx.fillRect(0, 0, S, S);

  for (let p = 0; p < S; p += 128) {
    for (let q = 0; q < S; q += 128) {
      hCtx.strokeStyle = '#475569';
      hCtx.lineWidth = 4;
      hCtx.strokeRect(p + 2, q + 2, 124, 124);
      hhCtx.strokeStyle = '#303030';
      hhCtx.lineWidth = 4;
      hhCtx.strokeRect(p + 2, q + 2, 124, 124);
      hrCtx.fillStyle = hash2d(p, q) > 0.5 ? '#5c5c5c' : '#969696';
      hrCtx.fillRect(p + 5, q + 5, 118, 118);
    }
  }
  for (let i = 0; i < 900; i++) {
    const x = hash2d(i, 7) * S;
    const y = hash2d(i, 8) * S;
    hCtx.fillStyle = i % 4 === 0 ? 'rgba(20, 24, 30, 0.3)' : 'rgba(255, 255, 255, 0.12)';
    hCtx.fillRect(x, y, 5, 4);
  }
  const hullMap = finalizeTexture(hCanvas, 4, 2, true);
  const hullNormal = heightCanvasToNormalMap(hhCanvas, 2.2, 4, 2);
  const hullRoughness = finalizeTexture(hrCanvas, 4, 2, false);

  // 3. Alien tree bark + normal
  const [bCanvas, bCtx] = makeCanvas(S);
  const [bhCanvas, bhCtx] = makeCanvas(S);
  bCtx.fillStyle = '#241e29';
  bCtx.fillRect(0, 0, S, S);
  bhCtx.fillStyle = '#808080';
  bhCtx.fillRect(0, 0, S, S);
  for (let i = 0; i < 180; i++) {
    const x = hash2d(i, 11) * S;
    const w = 1.5 + hash2d(i, 12) * 4.5;
    bCtx.strokeStyle = i % 9 === 0 ? 'rgba(0, 235, 255, 0.32)' : 'rgba(10, 9, 14, 0.72)';
    bCtx.lineWidth = w;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.bezierCurveTo(x + 14, 170, x - 14, 340, x, S);
    bCtx.stroke();

    bhCtx.strokeStyle = i % 2 === 0 ? '#b8b8b8' : '#404040';
    bhCtx.lineWidth = w;
    bhCtx.beginPath();
    bhCtx.moveTo(x, 0);
    bhCtx.bezierCurveTo(x + 14, 170, x - 14, 340, x, S);
    bhCtx.stroke();
  }
  const barkMap = finalizeTexture(bCanvas, 2, 4, true);
  const barkNormal = heightCanvasToNormalMap(bhCanvas, 2.8, 2, 4);

  // 4. Rocky cliff & mineral stone + normal
  const [rCanvas, rCtx] = makeCanvas(S);
  const [rhCanvas, rhCtx] = makeCanvas(S);
  rCtx.fillStyle = '#3c4149';
  rCtx.fillRect(0, 0, S, S);
  rhCtx.fillStyle = '#808080';
  rhCtx.fillRect(0, 0, S, S);
  for (let i = 0; i < 4200; i++) {
    const x = hash2d(i, 15) * S;
    const y = hash2d(i, 16) * S;
    const w = 3 + hash2d(i, 17) * 14;
    const h = 2 + hash2d(i, 18) * 9;
    const v = Math.floor(38 + hash2d(i, 19) * 68);
    rCtx.fillStyle = `rgb(${v + 4},${v + 2},${v + 6})`;
    rCtx.fillRect(x, y, w, h);
    const hv = Math.floor(60 + hash2d(i, 19) * 160);
    rhCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    rhCtx.fillRect(x, y, w, h);
  }
  const rockMap = finalizeTexture(rCanvas, 3, 3, true);
  const rockNormal = heightCanvasToNormalMap(rhCanvas, 3.0, 3, 3);

  // 5. Water ripple normal map (for Water.js)
  const [whCanvas, whCtx] = makeCanvas(S);
  whCtx.fillStyle = '#808080';
  whCtx.fillRect(0, 0, S, S);
  for (let i = 0; i < 650; i++) {
    const x = hash2d(i, 21) * S;
    const y = hash2d(i, 22) * S;
    const rad = 10 + hash2d(i, 23) * 32;
    const grad = whCtx.createRadialGradient(x, y, 1, x, y, rad);
    grad.addColorStop(0, 'rgba(210, 210, 210, 0.45)');
    grad.addColorStop(1, 'rgba(128, 128, 128, 0)');
    whCtx.fillStyle = grad;
    whCtx.beginPath();
    whCtx.arc(x, y, rad, 0, Math.PI * 2);
    whCtx.fill();
  }
  const waterNormal = heightCanvasToNormalMap(whCanvas, 2.5, 4, 4);

  // 6. Moon surface textures (craters + alien bands)
  const buildMoonTex = (baseHex: string, tintHex: string, seedOffset: number) => {
    const [mCanvas, mCtx] = makeCanvas(256);
    mCtx.fillStyle = baseHex;
    mCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 180; i++) {
      const x = hash2d(i + seedOffset, 31) * 256;
      const y = hash2d(i + seedOffset, 32) * 256;
      const r = 3 + hash2d(i + seedOffset, 33) * 22;
      mCtx.fillStyle = tintHex;
      mCtx.beginPath();
      mCtx.arc(x, y, r, 0, Math.PI * 2);
      mCtx.fill();
    }
    return finalizeTexture(mCanvas, 1, 1, true);
  };
  const moon1Map = buildMoonTex('#b7d8eb', 'rgba(32, 66, 92, 0.28)', 100);
  const moon2Map = buildMoonTex('#c89d8a', 'rgba(65, 28, 48, 0.34)', 400);

  return {
    groundMap,
    groundNormal,
    groundRoughness,
    hullMap,
    hullNormal,
    hullRoughness,
    barkMap,
    barkNormal,
    rockMap,
    rockNormal,
    waterNormal,
    moon1Map,
    moon2Map,
    dispose: () => {
      groundMap.dispose();
      groundNormal.dispose();
      groundRoughness.dispose();
      hullMap.dispose();
      hullNormal.dispose();
      hullRoughness.dispose();
      barkMap.dispose();
      barkNormal.dispose();
      rockMap.dispose();
      rockNormal.dispose();
      waterNormal.dispose();
      moon1Map.dispose();
      moon2Map.dispose();
    },
  };
}
