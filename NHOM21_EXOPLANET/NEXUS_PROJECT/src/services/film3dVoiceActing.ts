export type VoiceCharacterKey =
  | 'narrator'
  | 'nexus_ai'
  | 'chairman'
  | 'director'
  | 'gia_linh';

export interface VoiceProfile {
  key: VoiceCharacterKey;
  label: string;
  accentHex: string;
  pitch: number;
  rate: number;
  preferFemale: boolean;
  chirpNotes: number[];
  chirpType: OscillatorType;
}

export const VOICE_PROFILES: Record<VoiceCharacterKey, VoiceProfile> = {
  narrator: {
    key: 'narrator',
    label: 'Lời dẫn',
    accentHex: '#e9c78c',
    pitch: 0.96,
    rate: 0.96,
    preferFemale: false,
    chirpNotes: [293.66, 369.99],
    chirpType: 'sine',
  },
  nexus_ai: {
    key: 'nexus_ai',
    label: 'NEXUS AI',
    accentHex: '#00f5ff',
    pitch: 1.48,
    rate: 1.08,
    preferFemale: true,
    chirpNotes: [587.33, 783.99, 1046.5],
    chirpType: 'triangle',
  },
  chairman: {
    key: 'chairman',
    label: 'Chủ tịch Minh Khang',
    accentHex: '#ff8b2c',
    pitch: 0.78,
    rate: 0.92,
    preferFemale: false,
    chirpNotes: [220, 261.63, 329.63],
    chirpType: 'sine',
  },
  director: {
    key: 'director',
    label: 'Giám đốc Hoàng Nam',
    accentHex: '#bae6fd',
    pitch: 0.92,
    rate: 1.02,
    preferFemale: false,
    chirpNotes: [261.63, 329.63, 392],
    chirpType: 'triangle',
  },
  gia_linh: {
    key: 'gia_linh',
    label: 'Gia Linh',
    accentHex: '#a9e05f',
    pitch: 1.32,
    rate: 1.06,
    preferFemale: true,
    chirpNotes: [440, 554.37, 659.25],
    chirpType: 'sine',
  },
};

export function resolveVoiceCharacter(speaker: string): VoiceCharacterKey {
  const s = speaker.toUpperCase();
  if (s.includes('NEXUS AI')) return 'nexus_ai';
  if (s.includes('CHỦ TỊCH') || s.includes('MINH KHANG')) return 'chairman';
  if (s.includes('GIÁM ĐỐC') || s.includes('HOÀNG NAM')) return 'director';
  if (s.includes('GIA LINH')) return 'gia_linh';
  return 'narrator';
}

class Film3DVoiceActingEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private muted = false;
  private volume = 0.85;
  private speed = 1;
  private activeKey: VoiceCharacterKey | null = null;
  private activeText = '';
  private fallbackTimer: number | null = null;
  private onSpeakingChange: ((key: VoiceCharacterKey | null) => void) | null = null;
  private viVoices: SpeechSynthesisVoice[] = [];
  private voicesBound = false;

  private ensureContext(): AudioContext | null {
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
    return this.ctx;
  }

  private refreshVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const all = window.speechSynthesis.getVoices() || [];
      this.viVoices = all.filter((v) => v.lang.toLowerCase().startsWith('vi'));
    } catch {
      this.viVoices = [];
    }
  }

  private bindVoices(): void {
    if (this.voicesBound || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.voicesBound = true;
    this.refreshVoices();
    try {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        this.refreshVoices();
      });
    } catch {
      // Ignore older browser event fallback
    }
  }

  private pickVoice(profile: VoiceProfile): SpeechSynthesisVoice | null {
    this.refreshVoices();
    if (this.viVoices.length === 0) return null;
    if (this.viVoices.length === 1) return this.viVoices[0];

    const femaleHint = /(female|linh|mai|an|hoai|my|nhi|thu|trang|huong|google tiếng việt)/i;
    const maleHint = /(male|nam|minh|hung|tuan|khoa|duc|hoang|phong)/i;

    if (profile.preferFemale) {
      const found = this.viVoices.find((v) => femaleHint.test(v.name));
      if (found) return found;
    } else {
      const found = this.viVoices.find((v) => maleHint.test(v.name));
      if (found) return found;
    }
    return this.viVoices[0];
  }

  public setSpeakingListener(cb: ((key: VoiceCharacterKey | null) => void) | null): void {
    this.onSpeakingChange = cb;
  }

  private notifySpeaking(key: VoiceCharacterKey | null): void {
    if (this.activeKey === key) return;
    this.activeKey = key;
    this.onSpeakingChange?.(key);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.bindVoices();
      this.ensureContext();
    } else {
      this.stop();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stop();
    }
  }

  public setVolume(vol0to1: number): void {
    this.volume = Math.max(0, Math.min(1, vol0to1));
  }

  public setSpeed(speed: number): void {
    this.speed = Math.max(0.75, Math.min(1.6, speed));
  }

  public playCharacterChirp(key: VoiceCharacterKey, gainScale = 1): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const profile = VOICE_PROFILES[key];
    const now = ctx.currentTime;
    const baseVol = Math.min(0.18, this.volume * 0.14 * gainScale);

    profile.chirpNotes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = profile.chirpType;
      const t0 = now + i * 0.068;
      // Cute slight upward pitch slide characteristic of animated blind-box figurines
      osc.frequency.setValueAtTime(freq * 0.94, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t0 + 0.075);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(baseVol, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    });
  }

  /**
   * Subtle animated syllable boops ("cute figurine talk SFX") when browser lacks a Vietnamese TTS voice
   */
  private playCuteGibberishSequence(key: VoiceCharacterKey, text: string): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const baseFreq =
      key === 'chairman'
        ? 230
        : key === 'director'
          ? 275
          : key === 'narrator'
            ? 250
            : key === 'gia_linh'
              ? 430
              : 540;

    const syllables = Math.min(18, Math.max(6, Math.round(text.split(/\s+/).length * 0.9)));
    const stepMs = Math.round(135 / this.speed);
    let idx = 0;

    const emit = () => {
      if (!this.enabled || this.muted || idx >= syllables) {
        this.notifySpeaking(null);
        return;
      }
      const c = this.ensureContext();
      if (c) {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = key === 'nexus_ai' ? 'triangle' : 'sine';
        const jitter = Math.sin(idx * 2.1 + baseFreq) * 0.16 + 1;
        const f = baseFreq * jitter * (idx % 5 === 4 ? 1.12 : 1.0);
        osc.frequency.setValueAtTime(f * 0.96, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.05, now + 0.065);

        const vol = Math.min(0.08, this.volume * 0.065);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);

        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.1);
      }
      idx += 1;
      this.fallbackTimer = window.setTimeout(emit, stepMs);
    };

    emit();
  }

  public speakCue(speaker: string, text: string): void {
    if (!this.enabled || this.muted) return;
    if (text === this.activeText && this.activeKey !== null) return;

    this.stop();
    this.activeText = text;
    const key = resolveVoiceCharacter(speaker);
    const profile = VOICE_PROFILES[key];

    // Play signature animated voice-intro chime so every character feels lively & distinct
    this.playCharacterChirp(key, 1.0);
    this.notifySpeaking(key);

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.playCuteGibberishSequence(key, text);
      return;
    }

    const viVoice = this.pickVoice(profile);
    // Use real Vietnamese TTS whenever a vi-VN voice is available; otherwise speak with cute figurine sound effects so no harsh English accent ruins Vietnamese lines!
    if (!viVoice) {
      this.fallbackTimer = window.setTimeout(() => {
        if (this.enabled && !this.muted && this.activeText === text) {
          this.playCuteGibberishSequence(key, text);
        }
      }, 210);
      return;
    }

    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'vi-VN';
      utter.voice = viVoice;
      utter.pitch = profile.pitch;
      utter.rate = Math.max(0.75, Math.min(1.45, profile.rate * this.speed));
      utter.volume = Math.max(0, Math.min(1, this.volume));

      utter.onstart = () => {
        this.notifySpeaking(key);
      };
      utter.onend = () => {
        if (this.activeText === text) {
          this.activeText = '';
          this.notifySpeaking(null);
        }
      };
      utter.onerror = () => {
        if (this.activeText === text) {
          this.activeText = '';
          this.notifySpeaking(null);
        }
      };

      // Slight delay lets the character's signature intro chirp land first
      this.fallbackTimer = window.setTimeout(() => {
        if (!this.enabled || this.muted || this.activeText !== text) return;
        try {
          window.speechSynthesis.speak(utter);
        } catch {
          this.playCuteGibberishSequence(key, text);
        }
      }, 170);
    } catch {
      this.playCuteGibberishSequence(key, text);
    }
  }

  public stop(): void {
    this.activeText = '';
    if (this.fallbackTimer !== null) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    this.notifySpeaking(null);
  }
}

export const film3dVoiceActing = new Film3DVoiceActingEngine();
