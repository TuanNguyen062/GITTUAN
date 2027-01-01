import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const IMG_DIR = path.join(ROOT, 'src', 'assets', 'images');
const OUT_SCENES_DIR = path.join(ROOT, 'public', 'assets', 'scenes');
const OUT_FILM_DIR = path.join(ROOT, 'public', 'Nexus_phim', 'assets');
const TMP_DIR = '/tmp/nexus_render_ai';

fs.mkdirSync(OUT_SCENES_DIR, { recursive: true });
fs.mkdirSync(OUT_FILM_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const IMG = {
  cityHq: path.join(IMG_DIR, 'env_city_hq_2050_1797409500425.jpg'),
  lobby: path.join(IMG_DIR, 'scene_lobby_hq_1797410864302.jpg'),
  boardroom: path.join(IMG_DIR, 'scene_boardroom_planet_1797410865471.jpg'),
  devTeam: path.join(IMG_DIR, 'scene_dev_team_1797410864612.jpg'),
  aiRoom: path.join(IMG_DIR, 'scene_ai_control_room_1797410867967.jpg'),
  glitch: path.join(IMG_DIR, 'scene_amber_glitch_1797410885150.jpg'),
  chairmanOffice: path.join(IMG_DIR, 'scene_chairman_office_1797410886146.jpg'),
  worldReborn: path.join(IMG_DIR, 'scene_world_reborn_1797410867294.jpg'),
  keynote: path.join(IMG_DIR, 'scene_keynote_launch_1797410885120.jpg'),
  concert: path.join(IMG_DIR, 'scene_dance_concert_1797410867715.jpg'),
  nightFinale: path.join(IMG_DIR, 'scene_night_finale_1797410901439.jpg'),
  khang: path.join(IMG_DIR, 'char_nguyen_minh_khang_1797409495739.jpg'),
  nam: path.join(IMG_DIR, 'char_tran_hoang_nam_1797409498526.jpg'),
  linh: path.join(IMG_DIR, 'char_le_gia_linh_1797409499401.jpg'),
  nexusAi: path.join(IMG_DIR, 'char_nexus_ai_1797409499116.jpg'),
};

for (const [key, filePath] of Object.entries(IMG)) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing source image [${key}]: ${filePath}`);
  }
}

const FONT_BOLD = '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf';
const FONT_REG = '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf';

function runFfmpeg(args) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
}

// ---------------------------------------------------------------------------
// 1. Stereo PCM WAV Soundtrack Synthesizer (44100 Hz, 16-bit Stereo)
// ---------------------------------------------------------------------------
function generateSceneWav(sceneNum, durationSec, outPath) {
  const sr = 44100;
  const totalSamples = Math.round(durationSec * sr);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const presets = {
    1: { chords: [[220, 277.18, 329.63], [196, 246.94, 293.66], [174.61, 220, 261.63], [196, 261.63, 329.63]], tempo: 72, style: 'ambient' },
    2: { chords: [[261.63, 329.63, 392.0], [293.66, 369.99, 440], [246.94, 329.63, 392], [220, 261.63, 329.63]], tempo: 84, style: 'corporate' },
    3: { chords: [[196, 246.94, 293.66], [220, 261.63, 329.63], [174.61, 220, 261.63], [164.81, 246.94, 293.66]], tempo: 78, style: 'piano' },
    4: { chords: [[220, 261.63, 329.63], [261.63, 329.63, 392], [293.66, 349.23, 440], [246.94, 329.63, 392]], tempo: 112, style: 'elec' },
    5: { chords: [[220, 277.18, 329.63, 440], [246.94, 311.13, 369.99, 493.88], [261.63, 329.63, 392, 523.25], [293.66, 369.99, 440, 587.33]], tempo: 96, style: 'swell' },
    6: { chords: [[146.83, 207.65, 220], [138.59, 196, 220], [130.81, 185, 220], [123.47, 174.61, 220]], tempo: 88, style: 'suspense' },
    7: { chords: [[174.61, 220, 261.63], [164.81, 196, 246.94], [146.83, 196, 261.63], [130.81, 196, 246.94]], tempo: 68, style: 'emotional' },
    8: { chords: [[196, 246.94, 293.66], [220, 261.63, 329.63], [246.94, 293.66, 369.99], [261.63, 329.63, 392]], tempo: 116, style: 'hybrid' },
    9: { chords: [[261.63, 329.63, 392, 523.25], [293.66, 369.99, 440, 587.33], [329.63, 392, 493.88, 659.25], [261.63, 329.63, 392, 523.25]], tempo: 102, style: 'triumph' },
    10: { chords: [[220, 277.18, 329.63, 440], [246.94, 311.13, 369.99, 493.88], [261.63, 329.63, 392, 523.25], [293.66, 369.99, 440, 587.33]], tempo: 96, style: 'triumph' },
    11: { chords: [[246.94, 293.66, 369.99], [220, 261.63, 329.63], [196, 246.94, 293.66], [220, 277.18, 329.63]], tempo: 126, style: 'kpop' },
    12: { chords: [[220, 261.63, 329.63, 440], [196, 246.94, 293.66, 392], [174.61, 220, 261.63, 349.23], [261.63, 329.63, 392, 523.25]], tempo: 72, style: 'finale' },
  };

  const cfg = presets[sceneNum];
  const beatSec = 60 / cfg.tempo;
  let noiseSeed = sceneNum * 9973 + 17;
  const rand = () => {
    noiseSeed = (noiseSeed * 1664525 + 1013904223) >>> 0;
    return (noiseSeed / 4294967296) * 2 - 1;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const progress = t / durationSec;
    const chordIdx = Math.min(cfg.chords.length - 1, Math.floor(progress * cfg.chords.length));
    const chord = cfg.chords[chordIdx];

    const fadeIn = Math.min(1, t / 0.35);
    const fadeOut = Math.min(1, (durationSec - t) / (sceneNum === 12 ? 1.2 : 0.35));
    const masterEnv = fadeIn * fadeOut;

    let l = 0;
    let r = 0;

    const bassFreq = chord[0] * 0.5;
    const bassPulse =
      cfg.style === 'suspense'
        ? 0.6 + 0.4 * Math.sin(2 * Math.PI * 1.4 * t)
        : 0.8 + 0.2 * Math.sin(2 * Math.PI * 0.5 * t);
    const bassSig = Math.sin(2 * Math.PI * bassFreq * t) * 0.22 * bassPulse;
    l += bassSig;
    r += bassSig;

    for (let c = 0; c < chord.length; c++) {
      const f = chord[c];
      const detune = (c % 2 === 0 ? 1 : -1) * 0.0025;
      const panL = 0.5 + 0.25 * Math.sin(c + t * 0.4);
      const panR = 1 - panL;
      const wave =
        Math.sin(2 * Math.PI * f * (1 + detune) * t) * 0.65 +
        Math.sin(2 * Math.PI * f * 2 * t) * 0.12;
      l += wave * 0.11 * panL;
      r += wave * 0.11 * panR;
    }

    const beatPos = (t % beatSec) / beatSec;
    const beatNum = Math.floor(t / beatSec);

    if (cfg.style === 'kpop') {
      const kickEnv = Math.exp(-beatPos * 14);
      const kickFreq = 48 + 110 * Math.exp(-beatPos * 28);
      const kick = Math.sin(2 * Math.PI * kickFreq * t) * kickEnv * 0.42;
      l += kick;
      r += kick;

      const subPos = ((t * 4) % beatSec) / beatSec;
      const hatEnv = Math.exp(-subPos * 28) * (beatNum % 2 === 1 ? 0.1 : 0.05);
      const n = rand() * hatEnv;
      l += n * 0.85;
      r += n * 1.15;

      const arpNote = chord[beatNum % chord.length] * (beatNum % 4 === 3 ? 2 : 1);
      const arpEnv = Math.exp(-beatPos * 5.5);
      const arp = Math.tanh(Math.sin(2 * Math.PI * arpNote * t) * 1.5) * arpEnv * 0.18;
      l += arp * 0.9;
      r += arp * 1.1;
    } else if (cfg.style === 'elec' || cfg.style === 'hybrid') {
      const kickEnv = beatNum % 2 === 0 ? Math.exp(-beatPos * 11) : Math.exp(-beatPos * 15) * 0.5;
      const kick = Math.sin(2 * Math.PI * (52 + 75 * Math.exp(-beatPos * 20)) * t) * kickEnv * 0.25;
      l += kick;
      r += kick;

      const arpNote = chord[(beatNum + 1) % chord.length] * 2;
      const arpEnv = Math.exp(-beatPos * 6);
      const arp = Math.sin(2 * Math.PI * arpNote * t) * arpEnv * 0.11;
      l += arp * (beatNum % 2 === 0 ? 1.1 : 0.7);
      r += arp * (beatNum % 2 === 0 ? 0.7 : 1.1);
    } else if (cfg.style === 'piano' || cfg.style === 'emotional' || cfg.style === 'corporate') {
      const noteFreq = chord[beatNum % chord.length] * (beatNum % 3 === 0 ? 2 : 1);
      const pEnv = Math.exp(-beatPos * 3.8);
      const piano =
        (Math.sin(2 * Math.PI * noteFreq * t) + 0.3 * Math.sin(4 * Math.PI * noteFreq * t)) *
        pEnv *
        0.15;
      l += piano * 0.9;
      r += piano * 1.05;
    } else if (cfg.style === 'suspense') {
      const pingT = t % 2.0;
      if (pingT < 0.8) {
        const pingEnv = Math.exp(-pingT * 5.5);
        const ping = Math.sin(2 * Math.PI * 660 * pingT) * pingEnv * 0.12;
        l += ping * 0.85;
        r += ping * 1.15;
      }
    } else if (cfg.style === 'triumph' || cfg.style === 'swell') {
      const chimeFreq = chord[beatNum % chord.length] * 2;
      const chimeEnv = Math.exp(-beatPos * 4.5);
      const shimmer = Math.sin(2 * Math.PI * chimeFreq * t) * chimeEnv * 0.13 * (0.6 + 0.4 * progress);
      l += shimmer;
      r += shimmer * 0.92;
      if (sceneNum === 10 && progress > 0.65) {
        const appEnv = Math.sin(((progress - 0.65) / 0.35) * Math.PI) * 0.06;
        l += rand() * appEnv;
        r += rand() * appEnv;
      }
    } else if (cfg.style === 'finale') {
      if (t > durationSec - 3.2 && t < durationSec - 0.3) {
        const dt = t - (durationSec - 3.2);
        const f = dt < 0.7 ? 523.25 : dt < 1.4 ? 659.25 : 783.99;
        const loc = dt < 0.7 ? dt : dt < 1.4 ? dt - 0.7 : dt - 1.4;
        const chime = Math.sin(2 * Math.PI * f * t) * Math.exp(-loc * 3.2) * 0.22;
        l += chime;
        r += chime;
      }
    }

    left[i] = Math.max(-0.92, Math.min(0.92, l * masterEnv * 0.85));
    right[i] = Math.max(-0.92, Math.min(0.92, r * masterEnv * 0.85));
  }

  const byteRate = sr * 4;
  const dataSize = totalSamples * 4;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  let off = 44;
  for (let i = 0; i < totalSamples; i++) {
    buf.writeInt16LE(Math.round(left[i] * 32767), off);
    buf.writeInt16LE(Math.round(right[i] * 32767), off + 2);
    off += 4;
  }
  fs.writeFileSync(outPath, buf);
}

// ---------------------------------------------------------------------------
// 2. Build Feathered Transparent AI Avatar & Hologram Portrait Sprites
// ---------------------------------------------------------------------------
function ensureAiAvatarSprite(name, size, tintFilter) {
  const out = path.join(TMP_DIR, `sprite_ai_${name}_${size}.png`);
  if (fs.existsSync(out)) return out;
  // Crop tight around the luminous holographic AI sphere, boost glow, and apply soft circular + luminance alpha so pure black vanishes seamlessly!
  const filters = [
    `crop=640:640:192:184`,
    `scale=${size}:${size}`,
    tintFilter || null,
    `format=rgba`,
    `geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='clip(max(max(r(X,Y),g(X,Y)),b(X,Y))*1.65*clip(1-pow(hypot(X-W/2,Y-H/2)/(W*0.49),3.4),0,1),0,255)'`,
  ]
    .filter(Boolean)
    .join(',');
  runFfmpeg(['-i', IMG.nexusAi, '-vf', filters, '-frames:v', '1', out]);
  return out;
}

function ensureEnergyRingSprite(name, size, rHex, gHex, bHex) {
  const out = path.join(TMP_DIR, `ring_${name}_${size}.png`);
  if (fs.existsSync(out)) return out;
  // Crisp dashed holographic orbital ring sprite to rotate smoothly around the flying AI character
  const exprA =
    `clip(` +
    `230*exp(-pow((hypot(X-W/2,Y-H/2)-W*0.44)/(W*0.018),2))*(0.45+0.55*gt(sin(atan2(Y-H/2,X-W/2)*3),0))` +
    `+140*exp(-pow((hypot(X-W/2,Y-H/2)-W*0.38)/(W*0.008),2))` +
    `,0,255)`;
  runFfmpeg([
    '-f', 'lavfi',
    '-i', `color=c=black:s=${size}x${size}:d=1`,
    '-vf',
    `format=rgba,geq=r='${rHex}':g='${gHex}':b='${bHex}':a='${exprA}'`,
    '-frames:v', '1',
    out,
  ]);
  return out;
}

function ensureHoloPortraitSprite(name, srcPath, size, rHex, gHex, bHex) {
  const out = path.join(TMP_DIR, `holo_${name}_${size}.png`);
  if (fs.existsSync(out)) return out;
  // Feathered circular holographic character portrait with luminous colored rim ring
  const distExpr = `hypot(X-W/2,Y-H/2)`;
  const rimExpr = `exp(-pow((${distExpr}-W*0.465)/(W*0.022),2))`;
  const innerMask = `clip(1-pow(${distExpr}/(W*0.46),8),0,1)`;
  const alphaExpr = `clip(255*max(${innerMask}*0.92,${rimExpr}),0,255)`;
  runFfmpeg([
    '-i', srcPath,
    '-vf',
    `scale=${size}:${size},format=rgba,geq=` +
      `r='clip(r(X,Y)*${innerMask}+${rHex}*${rimExpr},0,255)':` +
      `g='clip(g(X,Y)*${innerMask}+${gHex}*${rimExpr},0,255)':` +
      `b='clip(b(X,Y)*${innerMask}+${bHex}*${rimExpr},0,255)':` +
      `a='${alphaExpr}'`,
    '-frames:v', '1',
    out,
  ]);
  return out;
}

console.log('[Sprites] Building glowing transparent AI avatar, orbital rings & holographic character portraits...');
const aiCyan = ensureAiAvatarSprite('cyan', 260, 'eq=contrast=1.18:saturation=1.28:brightness=0.05');
const aiCyanHero = ensureAiAvatarSprite('cyan_hero', 360, 'eq=contrast=1.2:saturation=1.32:brightness=0.06');
const aiAmber = ensureAiAvatarSprite('amber', 290, 'hue=h=-155:s=1.35,eq=contrast=1.22:brightness=0.08');
const aiNeon = ensureAiAvatarSprite('neon', 310, 'hue=h=125:s=1.55,eq=contrast=1.22:brightness=0.08');

const ringCyan = ensureEnergyRingSprite('cyan', 300, 0, 245, 255);
const ringCyanHero = ensureEnergyRingSprite('cyan_hero', 410, 0, 245, 255);
const ringAmber = ensureEnergyRingSprite('amber', 330, 245, 168, 24);
const ringNeon = ensureEnergyRingSprite('neon', 350, 255, 64, 210);

const holoKhang = ensureHoloPortraitSprite('khang', IMG.khang, 250, 245, 184, 65);
const holoNam = ensureHoloPortraitSprite('nam', IMG.nam, 250, 0, 245, 255);
const holoLinh = ensureHoloPortraitSprite('linh', IMG.linh, 250, 169, 224, 95);

// ---------------------------------------------------------------------------
// 3. Render Animated AI Character Shot Segment (EVERY scene has real moving AI!)
// ---------------------------------------------------------------------------
function getZoomPanExpr(motionType, frames, fps) {
  switch (motionType) {
    case 'dolly_in':
      return `zoompan=z='1.0+0.16*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`;
    case 'pull_back':
      return `zoompan=z='1.18-0.16*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`;
    case 'pan_right':
      return `zoompan=z='1.14':x='(iw-iw/zoom)*on/${frames}':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`;
    case 'pan_left':
      return `zoompan=z='1.14':x='(iw-iw/zoom)*(1-on/${frames})':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`;
    case 'tilt_up':
      return `zoompan=z='1.15':x='iw/2-(iw/zoom/2)':y='(ih-ih/zoom)*(1-on/${frames})':d=${frames}:s=1280x720:fps=${fps}`;
    case 'orbit_push':
      return `zoompan=z='1.06+0.12*on/${frames}':x='iw/2-(iw/zoom/2)+55*sin(on*3.14159/${frames})':y='ih/2-(ih/zoom/2)-28*cos(on*3.14159/${frames})':d=${frames}:s=1280x720:fps=${fps}`;
    case 'glitch_pulse':
      return `zoompan=z='1.08+0.08*on/${frames}':x='iw/2-(iw/zoom/2)+18*sin(on*0.85)':y='ih/2-(ih/zoom/2)+8*cos(on*1.1)':d=${frames}:s=1280x720:fps=${fps}`;
    default:
      return `zoompan=z='1.04+0.08*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1280x720:fps=${fps}`;
  }
}

function getAiMotionCoords(flightStyle, durSec) {
  switch (flightStyle) {
    case 'sky_glide':
      return {
        x: `120+820*(t/${durSec})+35*sin(t*1.6)`,
        y: `185+48*sin(t*1.9)`,
      };
    case 'lobby_welcome':
      return {
        x: `880-660*(t/${durSec})+32*cos(t*1.7)`,
        y: `225+55*sin(t*2.1)`,
      };
    case 'hero_figure8':
      return {
        x: `(W-w)/2+210*sin(t*1.15)`,
        y: `(H-h)/2+72*sin(t*2.3)`,
      };
    case 'side_right':
      return {
        x: `W-w-95+40*sin(t*1.4)`,
        y: `170+58*cos(t*1.8)`,
      };
    case 'side_left':
      return {
        x: `95+45*cos(t*1.3)`,
        y: `175+54*sin(t*1.9)`,
      };
    case 'glitch_shake':
      return {
        x: `(W-w)/2+230*sin(t*1.6)+14*sin(t*28)`,
        y: `(H-h)/2+65*cos(t*2.2)+10*cos(t*31)`,
      };
    case 'rise_sky':
      return {
        x: `(W-w)/2+260*sin(t*1.0)`,
        y: `390-240*(t/${durSec})+35*cos(t*2.0)`,
      };
    case 'dance_beat':
      // Energetic bounce synchronized to 126 BPM concert energy (~2.1 beats/sec)
      return {
        x: `(W-w)/2+340*sin(t*1.75)`,
        y: `200+85*abs(sin(t*6.6))`,
      };
    default:
      return {
        x: `(W-w)/2+180*sin(t*1.2)`,
        y: `(H-h)/2+48*cos(t*1.7)`,
      };
  }
}

function renderAnimatedAiShot(segOutPath, shotCfg) {
  const fps = 24;
  const { dur, img, motion, fx = '', aiStyle = 'hero_figure8', aiVariant = 'cyan', companion = null } = shotCfg;
  const frames = Math.round(dur * fps);

  const aiSprite =
    aiVariant === 'amber'
      ? aiAmber
      : aiVariant === 'neon'
        ? aiNeon
        : aiVariant === 'cyan_hero'
          ? aiCyanHero
          : aiCyan;
  const ringSprite =
    aiVariant === 'amber'
      ? ringAmber
      : aiVariant === 'neon'
        ? ringNeon
        : aiVariant === 'cyan_hero'
          ? ringCyanHero
          : ringCyan;

  const { x: axExpr, y: ayExpr } = getAiMotionCoords(aiStyle, dur);
  const ringOffset = aiVariant === 'cyan_hero' ? 25 : 20;
  const spinSpeed = aiVariant === 'neon' ? 2.4 : aiVariant === 'amber' ? -2.2 : 1.05;

  const inputs = [
    '-loop', '1', '-i', img,
    '-loop', '1', '-i', ringSprite,
    '-loop', '1', '-i', aiSprite,
  ];

  const zp = getZoomPanExpr(motion, frames, fps);
  const filterParts = [
    `[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,${zp}${fx ? ',' + fx : ''},format=rgba[bg]`,
    `[1:v]fps=${fps},rotate='${spinSpeed}*t':fillcolor=none:ow=iw:oh=ih[ring]`,
    `[2:v]fps=${fps}[ai]`,
  ];

  let lastLabel = 'bg';

  // Optional animated floating holographic companion character portrait (Khang / Nam / Linh)
  if (companion) {
    const compPath =
      companion.who === 'khang' ? holoKhang : companion.who === 'nam' ? holoNam : holoLinh;
    inputs.push('-loop', '1', '-i', compPath);
    const cx = companion.side === 'right' ? `W-w-90+18*sin(t*1.1)` : `90+18*cos(t*1.1)`;
    const cy = `200+36*sin(t*1.55)`;
    filterParts.push(`[3:v]fps=${fps}[comp]`);
    filterParts.push(`[${lastLabel}][comp]overlay=x='${cx}':y='${cy}':eval=frame:format=auto[withcomp]`);
    lastLabel = 'withcomp';
  }

  // Layer rotating holographic ring then glowing floating AI avatar on top!
  filterParts.push(
    `[${lastLabel}][ring]overlay=x='(${axExpr})-${ringOffset}':y='(${ayExpr})-${ringOffset}':eval=frame:format=auto[withring]`
  );
  filterParts.push(
    `[withring][ai]overlay=x='${axExpr}':y='${ayExpr}':eval=frame:format=auto,format=yuv420p[outv]`
  );

  runFfmpeg([
    ...inputs,
    '-filter_complex', filterParts.join(';'),
    '-map', '[outv]',
    '-t', String(dur),
    '-r', String(fps),
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '21',
    '-movflags', '+faststart',
    segOutPath,
  ]);
}

function renderAnimatedTitleCard(segOutPath, durSec) {
  const fps = 24;
  const inputs = [
    '-f', 'lavfi', '-i', `color=c=0x050510:s=1280x720:r=${fps}:d=${durSec}`,
    '-loop', '1', '-i', ringCyan,
    '-loop', '1', '-i', aiCyan,
  ];
  const filterParts = [
    `[0:v]drawtext=fontfile=${FONT_BOLD}:text='NEXUS  –  THE FUTURE':fontsize=52:fontcolor=0xEAF6FF:x=(w-text_w)/2:y=415,` +
      `drawtext=fontfile=${FONT_REG}:text='12 CANH NHAN VAT AI CHUYEN DONG  •  NHOM 21':fontsize=24:fontcolor=0xF5B841:x=(w-text_w)/2:y=486,` +
      `drawtext=fontfile=${FONT_REG}:text='NEXUS GAME STUDIO  |  2050  |  MASTER EDITION':fontsize=18:fontcolor=0x94A3B8:x=(w-text_w)/2:y=530,fade=t=in:st=0:d=0.6,format=rgba[bg]`,
    `[1:v]fps=${fps},rotate='1.2*t':fillcolor=none:ow=iw:oh=ih[ring]`,
    `[2:v]fps=${fps}[ai]`,
    `[bg][ring]overlay=x='(W-w)/2+16*sin(t*1.2)':y='82+20*sin(t*2.1)':eval=frame:format=auto[wr]`,
    `[wr][ai]overlay=x='(W-w)/2+16*sin(t*1.2)':y='102+20*sin(t*2.1)':eval=frame:format=auto,format=yuv420p[outv]`,
  ];
  runFfmpeg([
    ...inputs,
    '-filter_complex', filterParts.join(';'),
    '-map', '[outv]',
    '-t', String(durSec),
    '-r', String(fps),
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '20',
    segOutPath,
  ]);
}

// ---------------------------------------------------------------------------
// 4. All 12 Scenes Shot Plans — EVERY SINGLE SCENE Features Moving AI Character!
// ---------------------------------------------------------------------------
const SCENE_PLANS = [
  {
    sceneNumber: 1,
    durationSec: 20,
    shots: [
      { dur: 7, img: IMG.cityHq, motion: 'pan_right', aiStyle: 'sky_glide', aiVariant: 'cyan', fx: 'eq=contrast=1.06:saturation=1.1,fade=t=in:st=0:d=0.6' },
      { dur: 7, img: IMG.cityHq, motion: 'dolly_in', aiStyle: 'hero_figure8', aiVariant: 'cyan' },
      { dur: 6, img: IMG.cityHq, motion: 'tilt_up', aiStyle: 'rise_sky', aiVariant: 'cyan' },
    ],
  },
  {
    sceneNumber: 2,
    durationSec: 20,
    shots: [
      { dur: 6, img: IMG.lobby, motion: 'dolly_in', aiStyle: 'lobby_welcome', aiVariant: 'cyan', companion: { who: 'nam', side: 'left' } },
      { dur: 7, img: IMG.lobby, motion: 'pan_left', aiStyle: 'side_right', aiVariant: 'cyan', companion: { who: 'nam', side: 'left' } },
      { dur: 7, img: IMG.lobby, motion: 'tilt_up', aiStyle: 'hero_figure8', aiVariant: 'cyan' },
    ],
  },
  {
    sceneNumber: 3,
    durationSec: 25,
    shots: [
      { dur: 7, img: IMG.boardroom, motion: 'pan_right', aiStyle: 'hero_figure8', aiVariant: 'cyan' },
      { dur: 6, img: IMG.boardroom, motion: 'dolly_in', aiStyle: 'side_right', aiVariant: 'cyan', companion: { who: 'khang', side: 'left' } },
      { dur: 6, img: IMG.boardroom, motion: 'dolly_in', aiStyle: 'side_left', aiVariant: 'cyan', companion: { who: 'nam', side: 'right' } },
      { dur: 6, img: IMG.boardroom, motion: 'orbit_push', aiStyle: 'hero_figure8', aiVariant: 'cyan_hero' },
    ],
  },
  {
    sceneNumber: 4,
    durationSec: 25,
    shots: [
      { dur: 6, img: IMG.devTeam, motion: 'pan_right', aiStyle: 'sky_glide', aiVariant: 'cyan' },
      { dur: 6, img: IMG.devTeam, motion: 'dolly_in', aiStyle: 'side_right', aiVariant: 'cyan', companion: { who: 'linh', side: 'left' } },
      { dur: 6, img: IMG.devTeam, motion: 'pan_left', aiStyle: 'lobby_welcome', aiVariant: 'cyan' },
      { dur: 7, img: IMG.devTeam, motion: 'pull_back', aiStyle: 'side_left', aiVariant: 'cyan', companion: { who: 'linh', side: 'right' } },
    ],
  },
  {
    sceneNumber: 5,
    durationSec: 25,
    shots: [
      { dur: 7, img: IMG.aiRoom, motion: 'dolly_in', aiStyle: 'hero_figure8', aiVariant: 'cyan_hero' },
      { dur: 8, img: IMG.aiRoom, motion: 'orbit_push', aiStyle: 'rise_sky', aiVariant: 'cyan_hero' },
      { dur: 10, img: IMG.worldReborn, motion: 'dolly_in', aiStyle: 'hero_figure8', aiVariant: 'cyan' },
    ],
  },
  {
    sceneNumber: 6,
    durationSec: 25,
    shots: [
      { dur: 6, img: IMG.glitch, motion: 'glitch_pulse', aiStyle: 'glitch_shake', aiVariant: 'amber', fx: 'eq=contrast=1.12:saturation=1.2' },
      { dur: 7, img: IMG.glitch, motion: 'pan_left', aiStyle: 'glitch_shake', aiVariant: 'amber', fx: 'colorbalance=rs=0.14:gs=0.04:bs=-0.08,eq=contrast=1.12' },
      { dur: 7, img: IMG.glitch, motion: 'dolly_in', aiStyle: 'side_right', aiVariant: 'amber', companion: { who: 'linh', side: 'left' } },
      { dur: 5, img: IMG.glitch, motion: 'dolly_in', aiStyle: 'side_left', aiVariant: 'amber', companion: { who: 'nam', side: 'right' } },
    ],
  },
  {
    sceneNumber: 7,
    durationSec: 30,
    shots: [
      { dur: 8, img: IMG.chairmanOffice, motion: 'pan_right', aiStyle: 'sky_glide', aiVariant: 'cyan' },
      { dur: 8, img: IMG.chairmanOffice, motion: 'dolly_in', aiStyle: 'side_right', aiVariant: 'cyan', companion: { who: 'khang', side: 'left' } },
      { dur: 9, img: IMG.chairmanOffice, motion: 'dolly_in', aiStyle: 'side_left', aiVariant: 'cyan', companion: { who: 'khang', side: 'right' } },
      { dur: 5, img: IMG.chairmanOffice, motion: 'tilt_up', aiStyle: 'rise_sky', aiVariant: 'cyan' },
    ],
  },
  {
    sceneNumber: 8,
    durationSec: 30,
    shots: [
      { dur: 7, img: IMG.boardroom, motion: 'dolly_in', aiStyle: 'side_right', aiVariant: 'cyan', companion: { who: 'nam', side: 'left' } },
      { dur: 8, img: IMG.devTeam, motion: 'pan_right', aiStyle: 'sky_glide', aiVariant: 'cyan' },
      { dur: 8, img: IMG.devTeam, motion: 'orbit_push', aiStyle: 'side_right', aiVariant: 'cyan_hero', companion: { who: 'linh', side: 'left' } },
      { dur: 7, img: IMG.boardroom, motion: 'dolly_in', aiStyle: 'hero_figure8', aiVariant: 'cyan' },
    ],
  },
  {
    sceneNumber: 9,
    durationSec: 30,
    shots: [
      { dur: 8, img: IMG.worldReborn, motion: 'pull_back', aiStyle: 'rise_sky', aiVariant: 'cyan_hero' },
      { dur: 8, img: IMG.worldReborn, motion: 'pull_back', aiStyle: 'sky_glide', aiVariant: 'cyan' },
      { dur: 8, img: IMG.worldReborn, motion: 'orbit_push', aiStyle: 'hero_figure8', aiVariant: 'cyan_hero' },
      { dur: 6, img: IMG.devTeam, motion: 'pan_left', aiStyle: 'lobby_welcome', aiVariant: 'cyan', companion: { who: 'linh', side: 'left' } },
    ],
  },
  {
    sceneNumber: 10,
    durationSec: 25,
    shots: [
      { dur: 5, img: IMG.keynote, motion: 'pull_back', aiStyle: 'sky_glide', aiVariant: 'cyan' },
      { dur: 11, img: IMG.keynote, motion: 'dolly_in', aiStyle: 'side_right', aiVariant: 'cyan_hero', companion: { who: 'khang', side: 'left' } },
      { dur: 5, img: IMG.keynote, motion: 'orbit_push', aiStyle: 'hero_figure8', aiVariant: 'cyan' },
      { dur: 4, img: IMG.keynote, motion: 'pan_right', aiStyle: 'rise_sky', aiVariant: 'cyan' },
    ],
  },
  {
    sceneNumber: 11,
    durationSec: 25,
    shots: [
      { dur: 5, img: IMG.concert, motion: 'pull_back', aiStyle: 'dance_beat', aiVariant: 'neon', fx: 'eq=contrast=1.08:saturation=1.2' },
      { dur: 7, img: IMG.concert, motion: 'dolly_in', aiStyle: 'dance_beat', aiVariant: 'neon', fx: 'eq=contrast=1.12:saturation=1.24' },
      { dur: 7, img: IMG.concert, motion: 'orbit_push', aiStyle: 'hero_figure8', aiVariant: 'neon', fx: 'eq=contrast=1.12:saturation=1.24' },
      { dur: 6, img: IMG.concert, motion: 'pan_left', aiStyle: 'dance_beat', aiVariant: 'neon', fx: 'eq=contrast=1.1:saturation=1.2' },
    ],
  },
  {
    sceneNumber: 12,
    durationSec: 20,
    shots: [
      { dur: 7, img: IMG.nightFinale, motion: 'pull_back', aiStyle: 'sky_glide', aiVariant: 'cyan' },
      { dur: 6, img: IMG.nightFinale, motion: 'pan_left', aiStyle: 'rise_sky', aiVariant: 'cyan_hero', fx: 'fade=t=out:st=5.2:d=0.8' },
      { dur: 7, type: 'title_card' },
    ],
  },
];

// ---------------------------------------------------------------------------
// 5. Render All 12 Scene MP4s + Master 300s film.mp4
// ---------------------------------------------------------------------------
const sceneMp4List = [];

for (const plan of SCENE_PLANS) {
  const numStr = String(plan.sceneNumber).padStart(2, '0');
  const sceneOut = path.join(OUT_SCENES_DIR, `scene_${numStr}.mp4`);
  const wavOut = path.join(TMP_DIR, `audio_${numStr}.wav`);
  const videoOnlyOut = path.join(TMP_DIR, `video_${numStr}.mp4`);

  console.log(`[Render AI] Scene ${numStr} (${plan.durationSec}s, ${plan.shots.length} shots)...`);
  generateSceneWav(plan.sceneNumber, plan.durationSec, wavOut);

  const segPaths = [];
  for (let idx = 0; idx < plan.shots.length; idx++) {
    const shot = plan.shots[idx];
    const segPath = path.join(TMP_DIR, `seg_${numStr}_${idx}.mp4`);
    if (shot.type === 'title_card') {
      renderAnimatedTitleCard(segPath, shot.dur);
    } else {
      renderAnimatedAiShot(segPath, shot);
    }
    segPaths.push(segPath);
  }

  const concatTxt = path.join(TMP_DIR, `concat_${numStr}.txt`);
  fs.writeFileSync(concatTxt, segPaths.map((p) => `file '${p}'`).join('\n'));
  runFfmpeg(['-f', 'concat', '-safe', '0', '-i', concatTxt, '-c', 'copy', videoOnlyOut]);

  runFfmpeg([
    '-i', videoOnlyOut,
    '-i', wavOut,
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '160k',
    '-ar', '44100',
    '-ac', '2',
    '-shortest',
    '-movflags', '+faststart',
    sceneOut,
  ]);
  sceneMp4List.push(sceneOut);
}

console.log('[Render AI] Concatenating 12 scenes into public/Nexus_phim/assets/film.mp4 (300s)...');
const masterConcatTxt = path.join(TMP_DIR, 'master_concat.txt');
fs.writeFileSync(masterConcatTxt, sceneMp4List.map((p) => `file '${p}'`).join('\n'));
const masterOut = path.join(OUT_FILM_DIR, 'film.mp4');
runFfmpeg([
  '-f', 'concat',
  '-safe', '0',
  '-i', masterConcatTxt,
  '-c', 'copy',
  '-movflags', '+faststart',
  masterOut,
]);

console.log('DONE! Rendered all 12 animated AI scenes + master film.mp4!');
