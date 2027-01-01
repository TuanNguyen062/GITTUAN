/**
 * Procedural Web Audio Horror Soundscape & Vietnamese Dialogue Engine
 * for "Chuyến xe buýt cuối cùng" (60s).
 * Includes: cold night wind, eerie minor drone, diesel bus engine,
 * pneumatic door hiss, electrical blackout hit, and haunted ticket chime.
 */
import { film3dVoiceActing } from './film3dVoiceActing';

interface LastBusVoiceCue {
  key: string;
  startSec: number;
  endSec: number;
  speaker: string;
  voice: string;
  style: string;
  text: string;
  fallbackPitch: number;
  fallbackRate: number;
}

const LAST_BUS_VOICE_CUES: LastBusVoiceCue[] = [
  {
    key: 'lastbus-n1',
    startSec: 1.0,
    endSec: 6.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện trầm ấm, chậm rãi, gợi không khí đêm sương mù bí ẩn',
    text: 'Nửa đêm trên con phố quen, sương mù phủ kín từng ánh đèn đường.',
    fallbackPitch: 1.2,
    fallbackRate: 0.9,
  },
  {
    key: 'lastbus-n2',
    startSec: 11.2,
    endSec: 17.5,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện khẽ xuống, hồi hộp ma mị khi xe buýt cũ xuất hiện',
    text: 'Từ phía cuối con đường, một chuyến xe buýt cũ lặng lẽ lướt ra...',
    fallbackPitch: 1.18,
    fallbackRate: 0.88,
  },
  {
    key: 'lastbus-n3',
    startSec: 23.0,
    endSec: 28.8,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện thì thầm căng thẳng, lạnh sống lưng',
    text: 'Trên xe, tất cả hành khách đều cúi đầu im lặng không một tiếng động.',
    fallbackPitch: 1.16,
    fallbackRate: 0.87,
  },
  {
    key: 'lastbus-q',
    startSec: 30.8,
    endSec: 34.8,
    speaker: 'MINH',
    voice: 'Puck',
    style: 'Giọng nam thanh niên hơi ngạc nhiên, lo lắng, thì thầm trong đêm vắng',
    text: 'Bác tài ơi, xe này đi đâu vậy?',
    fallbackPitch: 1.12,
    fallbackRate: 1.02,
  },
  {
    key: 'lastbus-a',
    startSec: 35.4,
    endSec: 39.6,
    speaker: 'TÀI XẾ',
    voice: 'Charon',
    style: 'Giọng nam lớn tuổi trầm khàn, chậm rãi, lạnh lùng bí ẩn như từ quá khứ vọng về',
    text: 'Về nơi mà chúng ta đã từng sống.',
    fallbackPitch: 0.68,
    fallbackRate: 0.78,
  },
  {
    key: 'lastbus-n4',
    startSec: 46.0,
    endSec: 49.6,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện bàng hoàng, run nhẹ sau khi đèn vụt tắt',
    text: 'Không còn ai cả... Chuyến xe hoàn toàn trống rỗng.',
    fallbackPitch: 1.22,
    fallbackRate: 0.86,
  },
  {
    key: 'lastbus-n5',
    startSec: 52.0,
    endSec: 58.6,
    speaker: 'LỜI DẪN',
    voice: 'Kore',
    style: 'Giọng nữ kể chuyện sâu lắng, ám ảnh, vang vọng ở đoạn kết phim ma',
    text: 'Ngày 14 tháng 8 năm 1996... Chuyến xe ấy đã ngừng chạy từ 30 năm trước.',
    fallbackPitch: 1.16,
    fallbackRate: 0.85,
  },
];

export class LastBusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private started = false;
  private muted = false;
  private volume = 0.75;
  private lastDoorHiss = false;
  private lastBlackoutHit = false;
  private lastTicketChime = false;
  private lastSpokenKey = '';
  private ttsCache = new Map<string, string>();
  private ttsAudio: HTMLAudioElement | null = null;
  private ttsAbort: AbortController | null = null;
  private ttsTimeoutId: number | null = null;
  private ttsCooldownUntil = 0;
  private ttsActive = false;
  private ttsGen = 0;

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (this.started) return this.ctx;
    this.started = true;

    const ctx = this.ctx;
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : this.volume;
    master.connect(ctx.destination);
    this.masterGain = master;

    // 1. Cold Midnight Wind (looping filtered white noise)
    const bufLen = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 2.4;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.14;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 140;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start();

    const windGain = ctx.createGain();
    windGain.gain.value = 0.08;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();
    this.windGain = windGain;

    // 2. Mysterious Horror Drone (D2 + F2 + C#3 dissonant shimmer)
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.07;
    droneGain.connect(master);
    this.droneGain = droneGain;

    [73.42, 87.31, 138.59].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.value = freq;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 240;
      const og = ctx.createGain();
      og.gain.value = idx === 0 ? 0.16 : 0.12;
      osc.connect(filt);
      filt.connect(og);
      og.connect(droneGain);
      osc.start();
    });

    // 3. Vintage Diesel Bus Engine Rumble
    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 42;
    const engineFilt = ctx.createBiquadFilter();
    engineFilt.type = 'lowpass';
    engineFilt.frequency.value = 115;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilt);
    engineFilt.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start();
    this.engineOsc = engineOsc;
    this.engineGain = engineGain;

    return ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.06);
    }
    if (this.ttsAudio) {
      this.ttsAudio.muted = muted;
    }
    if (muted) {
      this.stopVoice();
    }
  }

  public setVolume(vol0to1: number): void {
    this.volume = Math.max(0, Math.min(1, vol0to1));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.06);
    }
    if (this.ttsAudio) {
      this.ttsAudio.volume = this.muted ? 0 : this.volume;
    }
  }

  private playDoorHiss(): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const len = Math.floor(ctx.sampleRate * 0.9);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.85);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start();
  }

  private playBlackoutHit(): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 1.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.65);

    // Subtle electrical crackle burst
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = Math.random() > 0.82 ? (Math.random() * 2 - 1) * 0.6 : 0;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const cg = ctx.createGain();
    cg.gain.value = 0.22;
    src.connect(cg);
    cg.connect(this.masterGain);
    src.start(now);
  }

  private playTicketChime(): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    [587.33, 554.37, 440, 293.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      const t0 = now + i * 0.52;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.11, t0 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.8);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + 1.9);
    });
  }

  public clearLastSpoken(): void {
    this.lastSpokenKey = '';
  }

  public unlockVoice(): void {
    film3dVoiceActing.setEnabled(true);
    film3dVoiceActing.setMuted(this.muted);
    film3dVoiceActing.setVolume(Math.min(1, this.volume * 1.15));
  }

  public stopVoice(): void {
    this.ttsGen += 1;
    this.ttsActive = false;
    if (this.ttsTimeoutId !== null) {
      clearTimeout(this.ttsTimeoutId);
      this.ttsTimeoutId = null;
    }
    if (this.ttsAbort) {
      this.ttsAbort.abort();
      this.ttsAbort = null;
    }
    if (this.ttsAudio) {
      this.ttsAudio.pause();
      this.ttsAudio.currentTime = 0;
    }
    film3dVoiceActing.stop();
  }

  private speakFallback(
    speaker: string,
    text: string,
    overrides?: { pitch?: number; rate?: number }
  ): void {
    if (this.muted) return;
    this.ttsActive = true;
    film3dVoiceActing.setEnabled(true);
    film3dVoiceActing.setMuted(false);
    film3dVoiceActing.setVolume(Math.min(1, this.volume * 1.15));
    film3dVoiceActing.speakCue(speaker, text, overrides);
  }

  private speakDialogue(cue: LastBusVoiceCue): void {
    if (this.muted || this.lastSpokenKey === cue.key) return;
    this.lastSpokenKey = cue.key;
    this.stopVoice();
    this.ttsActive = true;
    const myGen = this.ttsGen;
    const overrides = { pitch: cue.fallbackPitch, rate: cue.fallbackRate };

    const playUrl = (url: string) => {
      if (this.ttsGen !== myGen || this.muted) return;
      if (!this.ttsAudio) this.ttsAudio = new Audio();
      this.ttsAudio.src = url;
      this.ttsAudio.volume = this.volume;
      this.ttsAudio.muted = this.muted;
      void this.ttsAudio.play().catch(() => {
        if (this.ttsGen === myGen && !this.muted) {
          this.speakFallback(cue.speaker, cue.text, overrides);
        }
      });
    };

    const cacheKey = `${cue.voice}|${cue.text}`;
    const cached = this.ttsCache.get(cacheKey);
    if (cached) {
      playUrl(cached);
      return;
    }

    if (Date.now() < this.ttsCooldownUntil) {
      this.speakFallback(cue.speaker, cue.text, overrides);
      return;
    }

    const controller = new AbortController();
    this.ttsAbort = controller;
    let timedOut = false;
    this.ttsTimeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 2500);

    void (async () => {
      try {
        const resp = await fetch('/api/film/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ text: cue.text, voice: cue.voice, style: cue.style }),
        });
        if (resp.status === 429 || resp.status === 503) {
          this.ttsCooldownUntil = Date.now() + 60_000;
          throw new Error(`TTS ${resp.status}`);
        }
        if (!resp.ok) {
          this.ttsCooldownUntil = Date.now() + 15_000;
          throw new Error('TTS unavailable');
        }
        const data = (await resp.json()) as { audioDataUrl?: string | null; fallback?: boolean };
        if (data.fallback || !data.audioDataUrl) {
          this.ttsCooldownUntil = Date.now() + 60_000;
          if (this.ttsGen === myGen && !this.muted) {
            this.speakFallback(cue.speaker, cue.text, overrides);
          }
          return;
        }
        this.ttsCache.set(cacheKey, data.audioDataUrl);
        playUrl(data.audioDataUrl);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' && !timedOut) return;
        if (timedOut) {
          this.ttsCooldownUntil = Date.now() + 20_000;
        }
        if (this.ttsGen === myGen && !this.muted) {
          this.speakFallback(cue.speaker, cue.text, overrides);
        }
      } finally {
        if (this.ttsTimeoutId !== null && this.ttsGen === myGen) {
          clearTimeout(this.ttsTimeoutId);
          this.ttsTimeoutId = null;
        }
      }
    })();
  }

  public update(t: number, isPlaying: boolean, sfxEnabled: boolean, voiceEnabled: boolean): void {
    // 1. Female narration + contextual character dialogue across the 60s film, independent of SFX toggle
    if (isPlaying && voiceEnabled && !this.muted) {
      const activeCue = LAST_BUS_VOICE_CUES.find((c) => t >= c.startSec && t < c.endSec);
      if (activeCue) {
        this.speakDialogue(activeCue);
      } else {
        this.lastSpokenKey = '';
      }
    } else if (this.lastSpokenKey !== '' || this.ttsActive) {
      this.lastSpokenKey = '';
      this.stopVoice();
    }

    // 2. Ambient & SFX audio
    if (!isPlaying || !sfxEnabled || this.muted) {
      if (this.windGain && this.ctx) this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      if (this.droneGain && this.ctx) this.droneGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      if (this.engineGain && this.ctx) this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      return;
    }

    const ctx = this.ensureGraph();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Wind & Horror Drone intensity curve across the 60s story
    const windLevel = t < 20 ? 0.12 : t < 40 ? 0.05 : t < 50 ? 0.15 : 0.11;
    const droneLevel = t < 10 ? 0.06 : t < 30 ? 0.08 : t < 40 ? 0.095 : t < 50 ? 0.13 : 0.085;
    this.windGain?.gain.setTargetAtTime(windLevel, now, 0.25);
    this.droneGain?.gain.setTargetAtTime(droneLevel, now, 0.25);

    // Diesel bus engine rumble (fades in during Scene 2, idles in 3–4, fades out in 6)
    let engLevel = 0;
    let engFreq = 40;
    if (t >= 10 && t < 19) {
      engLevel = 0.22 * Math.min(1, (t - 10) / 3);
      engFreq = 48 - Math.max(0, (t - 15) / 4) * 12;
    } else if (t >= 19 && t < 42.5) {
      engLevel = 0.09;
      engFreq = 35;
    } else if (t >= 42.5 && t < 50) {
      engLevel = 0.04;
      engFreq = 31;
    }
    this.engineGain?.gain.setTargetAtTime(engLevel, now, 0.2);
    this.engineOsc?.frequency.setTargetAtTime(engFreq, now, 0.2);

    // Reset one-shot triggers when rewinding
    if (t < 18.5) this.lastDoorHiss = false;
    if (t < 42) this.lastBlackoutHit = false;
    if (t < 51) this.lastTicketChime = false;

    if (t >= 19.2 && t < 20.5 && !this.lastDoorHiss) {
      this.lastDoorHiss = true;
      this.playDoorHiss();
    }
    if (t >= 42.4 && t < 44 && !this.lastBlackoutHit) {
      this.lastBlackoutHit = true;
      this.playBlackoutHit();
    }
    if (t >= 52.0 && t < 54 && !this.lastTicketChime) {
      this.lastTicketChime = true;
      this.playTicketChime();
    }
  }

  public dispose(): void {
    this.stopVoice();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.started = false;
    this.masterGain = null;
    this.windGain = null;
    this.droneGain = null;
    this.engineGain = null;
    this.engineOsc = null;
  }
}
