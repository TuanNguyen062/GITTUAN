export type Movie3DAudioMood =
  | 'dawn'
  | 'lobby'
  | 'boardroom'
  | 'activation'
  | 'alert'
  | 'teamwork'
  | 'reborn'
  | 'dance';

const MOOD_CONFIG: Record<
  Movie3DAudioMood,
  { notes: number[]; bass: number; tempoMs: number; filterHz: number; pulse: boolean }
> = {
  dawn: { notes: [220, 277.18, 329.63, 440], bass: 110, tempoMs: 680, filterHz: 950, pulse: false },
  lobby: { notes: [246.94, 293.66, 369.99, 493.88], bass: 123.47, tempoMs: 620, filterHz: 1150, pulse: false },
  boardroom: { notes: [196, 246.94, 293.66, 392], bass: 98, tempoMs: 700, filterHz: 850, pulse: false },
  activation: { notes: [261.63, 329.63, 392, 523.25], bass: 130.81, tempoMs: 420, filterHz: 1550, pulse: true },
  alert: { notes: [155.56, 185, 233.08, 311.13], bass: 77.78, tempoMs: 360, filterHz: 700, pulse: true },
  teamwork: { notes: [220, 261.63, 329.63, 440], bass: 110, tempoMs: 480, filterHz: 1280, pulse: true },
  reborn: { notes: [293.66, 369.99, 440, 587.33], bass: 146.83, tempoMs: 520, filterHz: 1750, pulse: false },
  dance: { notes: [261.63, 311.13, 392, 523.25], bass: 130.81, tempoMs: 260, filterHz: 2100, pulse: true },
};

class Film3DAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private padOsc1: OscillatorNode | null = null;
  private padOsc2: OscillatorNode | null = null;
  private padGain: GainNode | null = null;
  private timer: number | null = null;
  private stepIdx = 0;
  private running = false;
  private currentMood: Movie3DAudioMood = 'dawn';
  private volume = 0.72;
  private muted = false;

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.38;

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 1100;
      this.filter.Q.value = 1.4;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return true;
  }

  public start(mood: Movie3DAudioMood = 'dawn'): void {
    this.currentMood = mood;
    if (!this.ensureContext() || !this.ctx || !this.filter) return;
    if (this.running) return;
    this.running = true;

    const now = this.ctx.currentTime;
    this.padGain = this.ctx.createGain();
    this.padGain.gain.setValueAtTime(0.001, now);
    this.padGain.gain.exponentialRampToValueAtTime(0.28, now + 0.9);
    this.padGain.connect(this.filter);

    const cfg = MOOD_CONFIG[this.currentMood];
    this.padOsc1 = this.ctx.createOscillator();
    this.padOsc1.type = 'sine';
    this.padOsc1.frequency.setValueAtTime(cfg.bass, now);
    this.padOsc1.connect(this.padGain);

    this.padOsc2 = this.ctx.createOscillator();
    this.padOsc2.type = 'triangle';
    this.padOsc2.frequency.setValueAtTime(cfg.notes[0], now);
    this.padOsc2.connect(this.padGain);

    this.padOsc1.start(now);
    this.padOsc2.start(now);

    this.scheduleNextTick();
  }

  private scheduleNextTick(): void {
    if (!this.running) return;
    const cfg = MOOD_CONFIG[this.currentMood];
    this.timer = window.setTimeout(() => {
      if (!this.running) return;
      this.playBeat();
      this.scheduleNextTick();
    }, cfg.tempoMs);
  }

  private playBeat(): void {
    if (!this.ctx || !this.filter || !this.running) return;
    const cfg = MOOD_CONFIG[this.currentMood];
    const now = this.ctx.currentTime;

    const note = cfg.notes[this.stepIdx % cfg.notes.length];
    this.stepIdx += 1;

    // Arpeggio / melody pluck
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = this.currentMood === 'dance' ? 'sawtooth' : this.currentMood === 'alert' ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(note, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(this.currentMood === 'dance' ? 0.14 : 0.085, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0008, now + Math.min(0.45, cfg.tempoMs / 1000));
    osc.connect(g);
    g.connect(this.filter);
    osc.start(now);
    osc.stop(now + 0.48);

    // Subtle rhythmic sub-kick on pulse scenes
    if (cfg.pulse && this.stepIdx % 2 === 1) {
      const kick = this.ctx.createOscillator();
      const kg = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(this.currentMood === 'dance' ? 120 : 88, now);
      kick.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      kg.gain.setValueAtTime(0.24, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      kick.connect(kg);
      kg.connect(this.masterGain!);
      kick.start(now);
      kick.stop(now + 0.17);
    }
  }

  public setMood(mood: Movie3DAudioMood): void {
    if (this.currentMood === mood) return;
    this.currentMood = mood;
    if (!this.ctx || !this.running) return;
    const cfg = MOOD_CONFIG[mood];
    const now = this.ctx.currentTime;
    if (this.filter) {
      this.filter.frequency.setTargetAtTime(cfg.filterHz, now, 0.45);
    }
    if (this.padOsc1) {
      this.padOsc1.frequency.setTargetAtTime(cfg.bass, now, 0.35);
    }
    if (this.padOsc2) {
      this.padOsc2.frequency.setTargetAtTime(cfg.notes[0], now, 0.35);
    }
  }

  public triggerCue(cue: 'activate' | 'alert' | 'restore' | 'fanfare'): void {
    if (!this.ensureContext() || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs =
      cue === 'alert'
        ? [311.13, 233.08]
        : cue === 'restore'
          ? [392, 493.88, 587.33]
          : cue === 'fanfare'
            ? [261.63, 329.63, 392, 523.25]
            : [293.66, 440, 587.33];

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = cue === 'alert' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      g.gain.setValueAtTime(0.001, now + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.08 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.55);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.58);
    });
  }

  private ducked = false;

  private applyMasterGain(fadeSec = 0.08): void {
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume * (this.ducked ? 0.14 : 0.38);
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, fadeSec);
    }
  }

  public setDucking(ducked: boolean): void {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.applyMasterGain(0.18);
  }

  public setVolume(vol0to1: number): void {
    this.volume = Math.max(0, Math.min(1, vol0to1));
    this.applyMasterGain(0.08);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain(0.08);
  }

  public stop(): void {
    this.running = false;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    try {
      this.padOsc1?.stop();
      this.padOsc2?.stop();
    } catch {
      // Ignore already stopped
    }
    this.padOsc1?.disconnect();
    this.padOsc2?.disconnect();
    this.padGain?.disconnect();
    this.padOsc1 = null;
    this.padOsc2 = null;
    this.padGain = null;
  }
}

export const film3dAudio = new Film3DAudioEngine();
