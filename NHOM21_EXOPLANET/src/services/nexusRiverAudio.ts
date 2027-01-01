/**
 * Procedural Web Audio Vietnamese Folklore Soundscape & Multi-Character Voice Engine
 * for Film 03: "Ma trơi bên bờ sông" (420 seconds / 8 scenes).
 * Includes: flowing river water, night breeze & rustling bamboo, riverside crickets,
 * eerie pentatonic drone, lantern chimes, golden harmony chord, and Northern Vietnamese TTS.
 * Voice acting is decoupled from SFX toggle and uses fast 2.5s timeout + 60s circuit breaker.
 */
import { film3dVoiceActing } from './film3dVoiceActing';

export interface RiverVoiceCue {
  id: string;
  startSec: number;
  endSec: number;
  speaker: 'LỜI DẪN' | 'MINH' | 'ÔNG LÃO' | 'NGƯỜI BÍ ẨN';
  voice: string;
  style: string;
  text: string;
}

export class RiverWispAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private riverGain: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private started = false;
  private muted = false;
  private volume = 0.75;

  private lastCricketTime = -1;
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

    // Shared noise buffer for flowing water & rustling breeze
    const bufLen = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // 1. Flowing River Water Bed (soft warm low-mid bandpass noise)
    const riverSrc = ctx.createBufferSource();
    riverSrc.buffer = noiseBuf;
    riverSrc.loop = true;
    const riverFilt = ctx.createBiquadFilter();
    riverFilt.type = 'bandpass';
    riverFilt.frequency.value = 340;
    riverFilt.Q.value = 0.7;
    const riverG = ctx.createGain();
    riverG.gain.value = 0;
    riverSrc.connect(riverFilt);
    riverFilt.connect(riverG);
    riverG.connect(master);
    riverSrc.start();
    this.riverGain = riverG;

    // 2. Cool Night Breeze & Bamboo Leaves
    const breezeSrc = ctx.createBufferSource();
    breezeSrc.buffer = noiseBuf;
    breezeSrc.loop = true;
    const breezeFilt = ctx.createBiquadFilter();
    breezeFilt.type = 'bandpass';
    breezeFilt.frequency.value = 820;
    breezeFilt.Q.value = 1.6;
    const breezeG = ctx.createGain();
    breezeG.gain.value = 0;
    breezeSrc.connect(breezeFilt);
    breezeFilt.connect(breezeG);
    breezeG.connect(master);
    breezeSrc.start();
    this.breezeGain = breezeG;

    // 3. Eerie Vietnamese folklore pentatonic minor drone (D2 + A2)
    const droneG = ctx.createGain();
    droneG.gain.value = 0;
    const droneFilt = ctx.createBiquadFilter();
    droneFilt.type = 'lowpass';
    droneFilt.frequency.value = 260;
    [73.42, 110.0, 146.83].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = freq;
      const og = ctx.createGain();
      og.gain.value = i === 0 ? 0.3 : 0.16;
      osc.connect(og);
      og.connect(droneFilt);
      osc.start();
    });
    droneFilt.connect(droneG);
    droneG.connect(master);
    this.droneGain = droneG;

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
      this.ttsAudio.volume = this.volume;
    }
  }

  private playCricketChirp(): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 4150 + (Math.random() - 0.5) * 180;
      const g = ctx.createGain();
      const t0 = now + i * 0.075;
      g.gain.setValueAtTime(0.0004, t0);
      g.gain.linearRampToValueAtTime(0.012, t0 + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.055);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.06);
    }
  }

  private playFootstep(): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playLanternChime(golden = false): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = golden ? [587.33, 739.99, 880.0, 1174.66] : [587.33, 880.0, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      const t0 = now + i * 0.12;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(golden ? 0.1 : 0.065, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + 2.4);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + 2.5);
    });
  }

  private playMysticSwell(): void {
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    [146.83, 220.0, 329.63].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.96, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 1.6);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.06 / (i + 1), now + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 3.2);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 3.4);
    });
  }

  public resetTriggers(): void {
    this.firedEvents.clear();
    this.lastCricketTime = -1;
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

  private getMoodOverrides(cue: RiverVoiceCue): { pitch: number; rate: number } {
    if (cue.speaker === 'LỜI DẪN') {
      if (cue.startSec < 45) return { pitch: 1.22, rate: 0.95 }; // warm bustling dusk
      if (cue.startSec < 140) return { pitch: 1.18, rate: 0.89 }; // mysterious riverbank
      if (cue.startSec < 250) return { pitch: 1.16, rate: 0.86 }; // ghostly ancient village
      if (cue.startSec < 310) return { pitch: 1.22, rate: 0.92 }; // warm golden lantern discovery
      return { pitch: 1.16, rate: 0.86 }; // serene haunting outro
    }
    if (cue.speaker === 'NGƯỜI BÍ ẨN') {
      return { pitch: 1.29, rate: 0.8 }; // gentle echoing traditional female spirit
    }
    if (cue.speaker === 'ÔNG LÃO') {
      return cue.startSec >= 310
        ? { pitch: 0.75, rate: 0.86 } // thoughtful warm elder
        : { pitch: 0.72, rate: 0.84 }; // mysterious elder tale
    }
    // MINH emotional arc
    if (cue.startSec < 90) return { pitch: 1.07, rate: 1.0 }; // curious respectful young man
    if (cue.startSec < 190) return { pitch: 1.12, rate: 0.96 }; // hushed awe at village
    if (cue.startSec < 250) return { pitch: 1.08, rate: 0.98 }; // calm sincere
    return { pitch: 1.05, rate: 0.95 }; // quiet wonder
  }

  private speakFallback(cue: RiverVoiceCue): void {
    if (this.muted) return;
    this.ttsActive = true;
    film3dVoiceActing.setEnabled(true);
    film3dVoiceActing.setMuted(false);
    film3dVoiceActing.setVolume(Math.min(1, this.volume * 1.15));
    const fallbackSpeaker =
      cue.speaker === 'ÔNG LÃO'
        ? 'NGƯỜI THỢ'
        : cue.speaker === 'NGƯỜI BÍ ẨN'
          ? 'GIỌNG TRONG GƯƠNG'
          : cue.speaker;
    film3dVoiceActing.speakCue(fallbackSpeaker, cue.text, this.getMoodOverrides(cue));
  }

  private speakCue(cue: RiverVoiceCue): void {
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
        if (!resp.ok) {
          this.ttsCooldownUntil = Date.now() + 60_000;
          throw new Error(`TTS ${resp.status}`);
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
        this.ttsCooldownUntil = Date.now() + (timedOut ? 20_000 : 60_000);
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
    activeCue: RiverVoiceCue | null
  ): void {
    // 1. Voice acting runs independently of SFX toggle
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

    // 2. Environmental folklore audio beds
    if (!isPlaying || !sfxEnabled || this.muted) {
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.riverGain?.gain.setTargetAtTime(0, now, 0.12);
        this.breezeGain?.gain.setTargetAtTime(0, now, 0.12);
        this.droneGain?.gain.setTargetAtTime(0, now, 0.12);
      }
      return;
    }

    const ctx = this.ensureGraph();
    if (!ctx) return;
    const now = ctx.currentTime;

    const riverLvl = t < 90 ? 0.035 : t < 310 ? 0.145 : t < 365 ? 0.06 : 0.09;
    const breezeLvl = t < 45 ? 0.04 : t < 190 ? 0.085 : t < 270 ? 0.12 : 0.055;
    const droneLvl =
      t < 45 ? 0.0 : t < 90 ? 0.045 : t < 140 ? 0.075 : t < 250 ? 0.105 : t < 275 ? 0.09 : t < 365 ? 0.055 : 0.04;

    this.riverGain?.gain.setTargetAtTime(riverLvl, now, 0.4);
    this.breezeGain?.gain.setTargetAtTime(breezeLvl, now, 0.4);
    this.droneGain?.gain.setTargetAtTime(droneLvl, now, 0.4);

    // 3. Riverside night crickets (Scenes 2–8)
    if (t >= 48 && Math.floor(t / 2.6) !== this.lastCricketTime) {
      this.lastCricketTime = Math.floor(t / 2.6);
      this.playCricketChirp();
    }

    // 4. Footsteps when Minh walks
    const walking =
      (t >= 0 && t < 44) ||
      (t >= 90 && t < 126) ||
      (t >= 252 && t < 270) ||
      (t >= 312 && t < 332) ||
      (t >= 365 && t < 380);
    if (walking) {
      const stepIdx = Math.floor(t * 2.0);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        this.playFootstep();
      }
    }

    // 5. Key folklore story sound cues
    const fireOnce = (key: string, at: number, fn: () => void) => {
      if (t >= at && t < at + 2.2 && !this.firedEvents.has(key)) {
        this.firedEvents.add(key);
        fn();
      }
    };
    fireOnce('wisps-appear', 92.0, () => this.playMysticSwell());
    fireOnce('village-rise', 142.0, () => this.playLanternChime(false));
    fireOnce('spirit-appear', 191.5, () => this.playMysticSwell());
    fireOnce('lantern-found', 256.0, () => this.playLanternChime(false));
    fireOnce('golden-turn', 270.0, () => this.playLanternChime(true));
    fireOnce('village-fade', 314.0, () => this.playMysticSwell());
    fireOnce('final-thank', 402.0, () => this.playLanternChime(true));
  }

  public dispose(): void {
    this.stopVoice();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.started = false;
    this.masterGain = null;
    this.riverGain = null;
    this.breezeGain = null;
    this.droneGain = null;
    this.firedEvents.clear();
  }
}
