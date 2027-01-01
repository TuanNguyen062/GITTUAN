/**
 * Procedural Web Audio Horror Soundscape & Vietnamese Multi-Character Voice Engine
 * for Film 02: "Bí mật chiếc gương lúc nửa đêm" (420 seconds / 9 scenes).
 * Includes: rain ambience, daytime breeze, eerie minor drone, antique wall clock tick-tock,
 * brass shop door bell, footstep thuds, metallic key chime, shock stings, and distinct TTS voices.
 */
import { film3dVoiceActing } from './film3dVoiceActing';

export interface MirrorVoiceCue {
  id: string;
  startSec: number;
  endSec: number;
  speaker: 'LỜI DẪN' | 'NAM' | 'NGƯỜI THỢ' | 'GIỌNG TRONG GƯƠNG' | 'NGƯỜI DÂN';
  voice: string;
  style: string;
  text: string;
}

export class MirrorMidnightAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private streetGain: GainNode | null = null;
  private started = false;
  private muted = false;
  private volume = 0.75;

  private lastTickSecond = -1;
  private lastStepIndex = -1;
  private firedEvents = new Set<string>();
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

    // Shared 3s looping noise buffer
    const bufLen = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // 1. Daytime Neighborhood Soft Breeze / Murmur
    const streetSrc = ctx.createBufferSource();
    streetSrc.buffer = noiseBuf;
    streetSrc.loop = true;
    const streetFilter = ctx.createBiquadFilter();
    streetFilter.type = 'bandpass';
    streetFilter.frequency.value = 520;
    streetFilter.Q.value = 1.2;
    const streetGain = ctx.createGain();
    streetGain.gain.value = 0;
    streetSrc.connect(streetFilter);
    streetFilter.connect(streetGain);
    streetGain.connect(master);
    streetSrc.start();
    this.streetGain = streetGain;

    // 2. Midnight Rain Ambience (bandpass + slight high hiss)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const rainFilt = ctx.createBiquadFilter();
    rainFilt.type = 'bandpass';
    rainFilt.frequency.value = 1650;
    rainFilt.Q.value = 0.65;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilt);
    rainFilt.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start();
    this.rainGain = rainGain;

    // 3. Eerie Horror Music Drone (D2 + A2 + F#3 unsettling minor/diminished pad)
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0;
    droneGain.connect(master);
    this.droneGain = droneGain;

    [73.42, 110.0, 146.83, 174.61].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.value = freq;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = idx === 0 ? 190 : 320;
      const og = ctx.createGain();
      og.gain.value = idx === 0 ? 0.14 : idx === 3 ? 0.08 : 0.1;
      osc.connect(filt);
      filt.connect(og);
      og.connect(droneGain);
      osc.start();
    });

    return ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.06);
    }
    if (this.ttsAudio) this.ttsAudio.muted = muted;
    if (muted) this.stopVoice();
  }

  public setVolume(vol0to1: number): void {
    this.volume = Math.max(0, Math.min(1, vol0to1));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.06);
    }
    if (this.ttsAudio) this.ttsAudio.volume = this.muted ? 0 : this.volume;
  }

  private playClockTick(isOdd: boolean): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isOdd ? 1320 : 1040, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.025);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  private playFootstep(wet: boolean): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(wet ? 140 : 110, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  private playBrassBell(): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    [880, 1768, 2490].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.06, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (i === 0 ? 2.6 : 1.4));
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 2.7);
    });
  }

  private playKeyChime(): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    [1046.5, 1318.5, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t0 = now + i * 0.18;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.11, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.5);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + 1.55);
    });
  }

  private playShockSting(): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(102, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 1.5);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 340;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.7);
  }

  public resetTriggers(): void {
    this.firedEvents.clear();
    this.lastTickSecond = -1;
    this.lastStepIndex = -1;
    this.lastSpokenKey = '';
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

  private getMoodOverrides(cue: MirrorVoiceCue): { pitch: number; rate: number } {
    if (cue.speaker === 'LỜI DẪN') {
      if (cue.startSec < 45) return { pitch: 1.24, rate: 0.96 }; // warm afternoon
      if (cue.startSec < 135) return { pitch: 1.19, rate: 0.9 }; // rain & antique shop
      if (cue.startSec < 285) return { pitch: 1.16, rate: 0.87 }; // tense mirror mystery
      if (cue.startSec < 330) return { pitch: 1.22, rate: 0.93 }; // golden key hope
      return { pitch: 1.15, rate: 0.86 }; // haunted ending
    }
    if (cue.speaker === 'GIỌNG TRONG GƯƠNG') {
      return { pitch: 1.32, rate: 0.78 }; // ethereal ghostly female echo
    }
    if (cue.speaker === 'NGƯỜI THỢ') {
      return cue.startSec >= 180
        ? { pitch: 0.68, rate: 0.78 } // grave chilling warning
        : { pitch: 0.74, rate: 0.84 }; // calm mysterious barber
    }
    if (cue.speaker === 'NGƯỜI DÂN') {
      return { pitch: 0.82, rate: 0.9 }; // calm eerie local elder
    }
    // NAM adapts to emotional arc across all 9 scenes
    if (cue.startSec < 45) return { pitch: 1.09, rate: 1.04 }; // relaxed happy
    if (cue.startSec < 90) return { pitch: 1.11, rate: 1.08 }; // surprised by rain
    if (cue.startSec < 135) return { pitch: 1.05, rate: 0.98 }; // polite & curious
    if (cue.startSec < 225) return { pitch: 1.16, rate: 1.1 }; // startled panic
    if (cue.startSec < 305) return { pitch: 1.1, rate: 1.02 }; // trembling but determined
    if (cue.startSec < 330) return { pitch: 1.06, rate: 0.95 }; // relieved whisper
    if (cue.startSec < 375) return { pitch: 1.18, rate: 1.14 }; // breathless shock
    return { pitch: 1.02, rate: 0.92 }; // tired relief before twist
  }

  private speakFallback(cue: MirrorVoiceCue): void {
    if (this.muted) return;
    this.ttsActive = true;
    film3dVoiceActing.setEnabled(true);
    film3dVoiceActing.setMuted(false);
    film3dVoiceActing.setVolume(Math.min(1, this.volume * 1.15));
    film3dVoiceActing.speakCue(cue.speaker, cue.text, this.getMoodOverrides(cue));
  }

  private speakCue(cue: MirrorVoiceCue): void {
    if (this.muted || this.lastSpokenKey === cue.id) return;
    this.lastSpokenKey = cue.id;
    this.stopVoice();
    this.ttsActive = true;
    const myGen = this.ttsGen;

    const playUrl = (url: string) => {
      if (this.ttsGen !== myGen || this.muted) return;
      if (!this.ttsAudio) this.ttsAudio = new Audio();
      this.ttsAudio.src = url;
      this.ttsAudio.volume = this.volume;
      this.ttsAudio.muted = this.muted;
      void this.ttsAudio.play().catch(() => {
        if (this.ttsGen === myGen && !this.muted) {
          this.speakFallback(cue);
        }
      });
    };

    const cacheKey = `${cue.voice}|${cue.text}`;
    const cached = this.ttsCache.get(cacheKey);
    if (cached) {
      playUrl(cached);
      return;
    }

    // Fast path: when server TTS is in rate-limit/error cooldown, speak immediately via browser Vietnamese voice
    if (Date.now() < this.ttsCooldownUntil) {
      this.speakFallback(cue);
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
            this.speakFallback(cue);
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
          this.speakFallback(cue);
        }
      } finally {
        if (this.ttsTimeoutId !== null && this.ttsGen === myGen) {
          clearTimeout(this.ttsTimeoutId);
          this.ttsTimeoutId = null;
        }
      }
    })();
  }

  public update(
    t: number,
    isPlaying: boolean,
    sfxEnabled: boolean,
    voiceEnabled: boolean,
    activeCue: MirrorVoiceCue | null
  ): void {
    // 1. Voice acting is independent of SFX toggle so turning off ambience never silences characters
    if (isPlaying && voiceEnabled && !this.muted) {
      if (activeCue) {
        this.speakCue(activeCue);
      } else {
        this.lastSpokenKey = '';
      }
    } else if (this.lastSpokenKey !== '' || this.ttsActive) {
      this.lastSpokenKey = '';
      this.stopVoice();
    }

    // 2. Environmental & story SFX
    if (!isPlaying || !sfxEnabled || this.muted) {
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.streetGain?.gain.setTargetAtTime(0, now, 0.1);
        this.rainGain?.gain.setTargetAtTime(0, now, 0.1);
        this.droneGain?.gain.setTargetAtTime(0, now, 0.1);
      }
      return;
    }

    const ctx = this.ensureGraph();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 3. Dynamic environmental audio beds across 420s
    const streetLvl = t < 45 ? 0.08 : t < 75 ? 0.03 : 0;
    const rainLvl =
      t < 48 ? 0 : t < 90 ? 0.19 : t < 330 ? 0.055 : t < 375 ? 0.16 : 0.04;
    const droneLvl =
      t < 45 ? 0 : t < 90 ? 0.045 : t < 135 ? 0.068 : t < 225 ? 0.09 : t < 285 ? 0.125 : t < 330 ? 0.075 : t < 375 ? 0.095 : 0.11;

    this.streetGain?.gain.setTargetAtTime(streetLvl, now, 0.35);
    this.rainGain?.gain.setTargetAtTime(rainLvl, now, 0.35);
    this.droneGain?.gain.setTargetAtTime(droneLvl, now, 0.35);

    // 4. Rhythmic Antique Wall Clock ticking inside Barbershop (Scenes 3–7)
    if (t >= 90 && t < 330) {
      const secInt = Math.floor(t);
      if (secInt !== this.lastTickSecond) {
        this.lastTickSecond = secInt;
        this.playClockTick(secInt % 2 === 1);
      }
    }

    // 5. Synchronized Footsteps when Nam walks
    const walking =
      (t >= 0 && t < 42) ||
      (t >= 48 && t < 86) ||
      (t >= 92 && t < 102) ||
      (t >= 288 && t < 304) ||
      (t >= 330 && t < 344) ||
      (t >= 377 && t < 388);
    if (walking) {
      const stepIdx = Math.floor(t * 2.1);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        this.playFootstep((t >= 45 && t < 90) || (t >= 330 && t < 375));
      }
    }

    // 6. One-shot story sound cues
    const fireOnce = (key: string, triggerAt: number, fn: () => void) => {
      if (t >= triggerAt && t < triggerAt + 2 && !this.firedEvents.has(key)) {
        this.firedEvents.add(key);
        fn();
      }
    };

    fireOnce('bell-enter', 91.5, () => this.playBrassBell());
    fireOnce('mirror-diverge', 152.0, () => this.playShockSting());
    fireOnce('bell-warn', 186.0, () => this.playBrassBell());
    fireOnce('bell-secret', 225.8, () => this.playBrassBell());
    fireOnce('key-find', 301.0, () => this.playKeyChime());
    fireOnce('key-place', 312.0, () => this.playKeyChime());
    fireOnce('shop-vanish', 332.0, () => this.playShockSting());
    fireOnce('final-twist', 397.5, () => {
      this.playShockSting();
      this.playKeyChime();
    });
  }

  public dispose(): void {
    this.stopVoice();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.started = false;
    this.masterGain = null;
    this.rainGain = null;
    this.droneGain = null;
    this.streetGain = null;
    this.firedEvents.clear();
  }
}
