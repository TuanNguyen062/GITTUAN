class NexusAmbientEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private lfo: OscillatorNode | null = null;
  private isPlaying = false;

  start(): void {
    if (this.isPlaying) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const master = this.ctx.createGain();
    master.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.045, this.ctx.currentTime + 1.2);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    filter.Q.value = 1.4;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Futuristic minor9 cyber pad frequencies (A2, E3, B3, C4)
    const freqs = [110, 164.81, 246.94, 261.63];
    const oscList: OscillatorNode[] = [];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      const oscGain = this.ctx.createGain();
      oscGain.gain.value = idx === 0 ? 0.35 : 0.2;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      oscList.push(osc);
    });

    filter.connect(master);
    master.connect(this.ctx.destination);

    this.masterGain = master;
    this.oscillators = oscList;
    this.lfo = lfo;
    this.isPlaying = true;
  }

  stop(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

      const oldOscs = this.oscillators;
      const oldLfo = this.lfo;
      window.setTimeout(() => {
        oldOscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // ignore
          }
        });
        try {
          oldLfo?.stop();
          oldLfo?.disconnect();
        } catch {
          // ignore
        }
      }, 380);
    } catch {
      // ignore
    }
    this.oscillators = [];
    this.lfo = null;
    this.isPlaying = false;
  }

  get active(): boolean {
    return this.isPlaying;
  }
}

export const ambientAudio = new NexusAmbientEngine();
