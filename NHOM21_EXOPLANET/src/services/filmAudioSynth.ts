// Bộ tổng hợp âm thanh nguyên bản (WAV 16-bit PCM) phục vụ hậu kỳ NEXUS – THE FUTURE
// Không trích xuất âm thanh bản quyền từ YouTube; tạo nhạc nền điện ảnh & hiệu ứng chuẩn bản quyền.

export type SynthPresetId =
  | 'sci_fi_ambient'
  | 'corporate_cinematic'
  | 'suspense_ambient'
  | 'emotional_piano'
  | 'triumphant_finale'
  | 'kpop_electronic_original'
  | 'sfx_hologram'
  | 'sfx_applause';

export interface SynthPresetMeta {
  id: SynthPresetId;
  category: 'music' | 'sfx';
  label: string;
  durationSec: number;
  description: string;
}

export const SYNTH_PRESETS: SynthPresetMeta[] = [
  {
    id: 'sci_fi_ambient',
    category: 'music',
    label: 'Sci-fi Ambient (Cảnh 01–02)',
    durationSec: 20,
    description: 'Hòa âm không gian tương lai nhẹ nhàng với dải trầm ấm và lấp lánh tần cao.',
  },
  {
    id: 'corporate_cinematic',
    category: 'music',
    label: 'Giao hưởng Công nghệ (Cảnh 03–05)',
    durationSec: 25,
    description: 'Nhịp điện tử kết hợp hợp âm mở rộng mang cảm giác kiến tạo tương lai.',
  },
  {
    id: 'suspense_ambient',
    category: 'music',
    label: 'Cảnh báo & Căng thẳng (Cảnh 06)',
    durationSec: 25,
    description: 'Âm trầm căng thẳng và nhịp xung điện tử báo hiệu sự cố đồng bộ.',
  },
  {
    id: 'emotional_piano',
    category: 'music',
    label: 'Piano & Cello Sâu lắng (Cảnh 07)',
    durationSec: 30,
    description: 'Hợp âm piano mộc mạc kết hợp dây trầm cho quyết định của Chủ tịch.',
  },
  {
    id: 'triumphant_finale',
    category: 'music',
    label: 'Giao hưởng Chiến thắng (Cảnh 08–10, 12)',
    durationSec: 25,
    description: 'Hợp âm hùng tráng, dàn dây dày và cao trào truyền cảm hứng.',
  },
  {
    id: 'kpop_electronic_original',
    category: 'music',
    label: 'Nhạc Dance Điện tử Nguyên bản (Cảnh 11)',
    durationSec: 25,
    description: 'Nhạc K-pop electronic dance 124 BPM bản quyền gốc thay thế khi chưa có bản quyền NEON.',
  },
  {
    id: 'sfx_hologram',
    category: 'sfx',
    label: 'Hiệu ứng Khởi động Hologram & AI',
    durationSec: 4,
    description: 'Âm thanh lướt tần số và chuông tinh thể cho giao diện NEXUS AI.',
  },
  {
    id: 'sfx_applause',
    category: 'sfx',
    label: 'Tiếng Vỗ tay Hội trường (Cảnh 10–11)',
    durationSec: 6,
    description: 'Âm thanh khán giả vỗ tay tán thưởng trong lễ công bố PROJECT FUTURE.',
  },
];

function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const dataSize = length * numChannels * bytesPerSample;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) channels.push(buffer.getChannelData(c));

  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function synthesizePresetWav(presetId: SynthPresetId): Promise<{
  blob: Blob;
  preset: SynthPresetMeta;
}> {
  const preset = SYNTH_PRESETS.find((p) => p.id === presetId) ?? SYNTH_PRESETS[0];
  const sampleRate = 24000;
  const totalSamples = Math.floor(sampleRate * preset.durationSec);
  const ctx = new OfflineAudioContext(2, totalSamples, sampleRate);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, 0);
  master.gain.exponentialRampToValueAtTime(0.6, 0.8);
  master.gain.setValueAtTime(0.6, Math.max(0.9, preset.durationSec - 1.2));
  master.gain.exponentialRampToValueAtTime(0.001, preset.durationSec);
  master.connect(ctx.destination);

  const scheduleTone = (
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    panVal = 0
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    panner.pan.value = panVal;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + Math.min(0.35, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(panner).connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  };

  if (presetId === 'sci_fi_ambient') {
    const chords = [
      [110, 164.81, 220, 329.63],
      [130.81, 196, 261.63, 392],
      [98, 146.83, 196, 293.66],
      [110, 164.81, 246.94, 329.63],
    ];
    chords.forEach((chord, ci) => {
      const st = ci * 5;
      chord.forEach((f, fi) => scheduleTone(f, st, 5.2, fi === 0 ? 'triangle' : 'sine', 0.14, (fi - 1.5) * 0.25));
    });
  } else if (presetId === 'corporate_cinematic') {
    const chords = [
      [130.81, 196, 261.63, 329.63],
      [146.83, 220, 293.66, 349.23],
      [164.81, 246.94, 329.63, 392],
      [130.81, 196, 261.63, 392],
    ];
    chords.forEach((chord, ci) => {
      const st = ci * 6.25;
      chord.forEach((f, fi) => scheduleTone(f, st, 6.4, 'sawtooth', 0.06, (fi - 1.5) * 0.2));
      for (let beat = 0; beat < 12; beat++) {
        scheduleTone(chord[beat % chord.length] * 2, st + beat * 0.5, 0.42, 'sine', 0.08, (beat % 2 === 0 ? -0.3 : 0.3));
      }
    });
  } else if (presetId === 'suspense_ambient') {
    scheduleTone(55, 0, preset.durationSec, 'sawtooth', 0.11, 0);
    scheduleTone(58.27, 0, preset.durationSec, 'sine', 0.18, 0);
    for (let t = 0; t < preset.durationSec; t += 1.25) {
      scheduleTone(440, t, 0.22, 'sine', 0.12, -0.3);
      scheduleTone(415.3, t + 0.35, 0.2, 'sine', 0.09, 0.3);
    }
  } else if (presetId === 'emotional_piano') {
    const notes = [261.63, 329.63, 392, 493.88, 220, 261.63, 329.63, 392, 174.61, 220, 261.63, 349.23];
    for (let i = 0; i < 24; i++) {
      const st = i * 1.25;
      scheduleTone(notes[i % notes.length], st, 1.8, 'triangle', 0.18, (i % 3 - 1) * 0.2);
      if (i % 4 === 0) {
        scheduleTone(notes[i % notes.length] * 0.5, st, 4.8, 'sine', 0.18, 0);
      }
    }
  } else if (presetId === 'triumphant_finale') {
    const prog = [
      [130.81, 261.63, 329.63, 392],
      [146.83, 293.66, 369.99, 440],
      [164.81, 329.63, 415.3, 493.88],
      [196, 392, 493.88, 587.33],
    ];
    prog.forEach((chord, idx) => {
      const st = idx * 6.25;
      chord.forEach((f, fi) => {
        scheduleTone(f, st, 6.4, fi === 0 ? 'sawtooth' : 'triangle', 0.1, (fi - 1.5) * 0.22);
      });
    });
  } else if (presetId === 'kpop_electronic_original') {
    const step = 60 / 124 / 2;
    const bassScale = [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98];
    const leadScale = [440, 523.25, 659.25, 587.33, 523.25, 659.25, 783.99, 659.25];
    const steps = Math.floor(preset.durationSec / step);
    for (let i = 0; i < steps; i++) {
      const t = i * step;
      if (i % 2 === 0) {
        const kick = ctx.createOscillator();
        const kg = ctx.createGain();
        kick.frequency.setValueAtTime(140, t);
        kick.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        kg.gain.setValueAtTime(0.45, t);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        kick.connect(kg).connect(master);
        kick.start(t);
        kick.stop(t + 0.2);
      }
      if (i % 2 === 1) {
        scheduleTone(bassScale[Math.floor(i / 2) % bassScale.length], t, step * 0.9, 'sawtooth', 0.14, 0);
      }
      scheduleTone(leadScale[i % leadScale.length], t, step * 0.75, 'square', 0.055, (i % 2 === 0 ? -0.35 : 0.35));
    }
  } else if (presetId === 'sfx_hologram') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, 0);
    osc.frequency.exponentialRampToValueAtTime(1320, 1.4);
    osc.frequency.exponentialRampToValueAtTime(660, 3.6);
    g.gain.setValueAtTime(0.001, 0);
    g.gain.linearRampToValueAtTime(0.35, 0.5);
    g.gain.exponentialRampToValueAtTime(0.001, 3.8);
    osc.connect(g).connect(master);
    osc.start(0);
    osc.stop(3.9);
    scheduleTone(880, 0.7, 1.5, 'triangle', 0.15, -0.4);
    scheduleTone(1318.5, 1.1, 1.8, 'sine', 0.15, 0.4);
  } else {
    // sfx_applause: filtered burst of crowd noise
    const noiseLen = totalSamples;
    const noiseBuf = ctx.createBuffer(2, noiseLen, sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = noiseBuf.getChannelData(c);
      for (let i = 0; i < noiseLen; i++) {
        const mod = 0.65 + 0.35 * Math.sin((i / sampleRate) * 14 + c * 1.4);
        ch[i] = (Math.random() * 2 - 1) * mod;
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1350;
    filter.Q.value = 0.9;
    src.connect(filter).connect(master);
    src.start(0);
  }

  const rendered = await ctx.startRendering();
  return {
    blob: encodeWavFromAudioBuffer(rendered),
    preset,
  };
}
