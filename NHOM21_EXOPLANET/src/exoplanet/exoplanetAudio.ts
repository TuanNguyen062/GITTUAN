class ExoplanetAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private running = false;

  private masterVol = 0.8;
  private musicVol = 0.65;
  private sfxVol = 0.85;

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVol;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol * 0.25;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol * 0.45;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return true;
  }

  public setVolumes(master: number, music: number, sfx: number): void {
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain?.gain.setTargetAtTime(master, now, 0.05);
    this.musicGain?.gain.setTargetAtTime(music * 0.25, now, 0.05);
    this.sfxGain?.gain.setTargetAtTime(sfx * 0.45, now, 0.05);
  }

  public startAmbient(): void {
    if (!this.ensureContext() || !this.ctx || !this.musicGain) return;
    if (this.running) return;
    this.running = true;

    const now = this.ctx.currentTime;
    // Deep alien sci-fi ambient pad
    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sine';
    this.droneOsc1.frequency.setValueAtTime(55, now);
    this.droneOsc1.connect(this.musicGain);
    this.droneOsc1.start(now);

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.setValueAtTime(82.41, now);
    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.28;
    this.droneOsc2.connect(padGain);
    padGain.connect(this.musicGain);
    this.droneOsc2.start(now);

    // Subtle alien wind noise
    const bufLen = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.windSource = this.ctx.createBufferSource();
    this.windSource.buffer = noiseBuf;
    this.windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.setValueAtTime(340, now);
    this.windFilter.Q.value = 2.4;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.22;

    this.windSource.connect(this.windFilter);
    this.windFilter.connect(windGain);
    windGain.connect(this.musicGain);
    this.windSource.start(now);
  }

  public stopAmbient(): void {
    this.running = false;
    try {
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
      this.windSource?.stop();
    } catch {
      // Ignore already stopped
    }
    this.droneOsc1?.disconnect();
    this.droneOsc2?.disconnect();
    this.windSource?.disconnect();
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.windSource = null;
  }

  public playFootstep(sprinting: boolean, inWater: boolean): void {
    if (!this.ensureContext() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = inWater ? 'sine' : 'triangle';
    const base = inWater ? 260 : sprinting ? 135 : 105;
    osc.frequency.setValueAtTime(base + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(inWater ? 0.22 : 0.16, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playJump(): void {
    if (!this.ensureContext() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.12);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playFlashlightClick(): void {
    if (!this.ensureContext() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const exoplanetAudio = new ExoplanetAudioEngine();
