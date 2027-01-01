export type VoiceChannel = 'greeting' | 'narration' | 'chatter';

export type VoiceCharacterKey =
  | 'narrator'
  | 'nexus_ai'
  | 'chairman'
  | 'director'
  | 'gia_linh'
  | 'chef'
  | 'staff_male'
  | 'staff_female'
  | 'citizen_male'
  | 'citizen_female'
  | 'nam'
  | 'barber'
  | 'mirror_ghost'
  | 'minh'
  | 'bus_driver'
  | 'crowd_citizen';

export interface VoiceProfile {
  key: VoiceCharacterKey;
  label: string;
  accentHex: string;
  pitch: number;
  rate: number;
  preferFemale: boolean;
  chirpNotes: number[];
  chirpType: OscillatorType;
  playChirp?: boolean;
}

export const VOICE_PROFILES: Record<VoiceCharacterKey, VoiceProfile> = {
  narrator: {
    key: 'narrator',
    label: 'Lời dẫn (Nữ)',
    accentHex: '#e9c78c',
    pitch: 1.2,
    rate: 0.94,
    preferFemale: true,
    chirpNotes: [392, 493.88],
    chirpType: 'sine',
    playChirp: false,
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
  chef: {
    key: 'chef',
    label: 'Nhân viên Nhà ăn',
    accentHex: '#fbbf24',
    pitch: 1.14,
    rate: 1.02,
    preferFemale: true,
    chirpNotes: [392, 493.88, 587.33],
    chirpType: 'sine',
  },
  staff_male: {
    key: 'staff_male',
    label: 'Nhân viên nam',
    accentHex: '#60a5fa',
    pitch: 1.03,
    rate: 1.05,
    preferFemale: false,
    chirpNotes: [293.66, 349.23, 440],
    chirpType: 'triangle',
  },
  staff_female: {
    key: 'staff_female',
    label: 'Nhân viên nữ',
    accentHex: '#f472b6',
    pitch: 1.24,
    rate: 1.06,
    preferFemale: true,
    chirpNotes: [493.88, 587.33, 659.25],
    chirpType: 'sine',
  },
  citizen_male: {
    key: 'citizen_male',
    label: 'Người dân nam',
    accentHex: '#38bdf8',
    pitch: 0.98,
    rate: 1.04,
    preferFemale: false,
    chirpNotes: [277.18, 329.63],
    chirpType: 'triangle',
  },
  citizen_female: {
    key: 'citizen_female',
    label: 'Người dân nữ',
    accentHex: '#fb7185',
    pitch: 1.18,
    rate: 1.05,
    preferFemale: true,
    chirpNotes: [440, 523.25],
    chirpType: 'sine',
  },
  nam: {
    key: 'nam',
    label: 'Nam',
    accentHex: '#38bdf8',
    pitch: 1.08,
    rate: 1.0,
    preferFemale: false,
    chirpNotes: [293.66, 349.23],
    chirpType: 'sine',
    playChirp: false,
  },
  barber: {
    key: 'barber',
    label: 'Người thợ',
    accentHex: '#d4a373',
    pitch: 0.74,
    rate: 0.86,
    preferFemale: false,
    chirpNotes: [196, 233.08],
    chirpType: 'sine',
    playChirp: false,
  },
  mirror_ghost: {
    key: 'mirror_ghost',
    label: 'Giọng trong gương',
    accentHex: '#a5b4fc',
    pitch: 0.68,
    rate: 0.79,
    preferFemale: true,
    chirpNotes: [220, 207.65],
    chirpType: 'sine',
    playChirp: false,
  },
  minh: {
    key: 'minh',
    label: 'Minh',
    accentHex: '#60a5fa',
    pitch: 1.1,
    rate: 1.02,
    preferFemale: false,
    chirpNotes: [311.13, 369.99],
    chirpType: 'sine',
    playChirp: false,
  },
  bus_driver: {
    key: 'bus_driver',
    label: 'Tài xế',
    accentHex: '#94a3b8',
    pitch: 0.7,
    rate: 0.82,
    preferFemale: false,
    chirpNotes: [174.61, 207.65],
    chirpType: 'sine',
    playChirp: false,
  },
  crowd_citizen: {
    key: 'crowd_citizen',
    label: 'Người dân',
    accentHex: '#fbbf24',
    pitch: 0.98,
    rate: 1.03,
    preferFemale: false,
    chirpNotes: [277.18, 329.63],
    chirpType: 'sine',
    playChirp: false,
  },
};

const VI_FEMALE_NAMES = new Set([
  'ngọc', 'trâm', 'mai', 'lan', 'linh', 'vy', 'my', 'nhi',
  'thảo', 'hà', 'huyền', 'duyên', 'yến', 'trang', 'hương', 'anh',
  'phương', 'ngân', 'quỳnh', 'thu', 'hoa', 'ly', 'tâm', 'uyên',
]);

export function isLikelyFemaleStaffName(name: string): boolean {
  const firstWord = name.split(/[·\s]+/)[0]?.toLocaleLowerCase('vi') ?? '';
  return VI_FEMALE_NAMES.has(firstWord);
}

export function resolveVoiceCharacter(speaker: string): VoiceCharacterKey {
  const s = speaker.toUpperCase().trim();
  if (s.includes('TRONG GƯƠNG') || s.includes('BÓNG TRONG GƯƠNG')) return 'mirror_ghost';
  if (s.includes('NGƯỜI THỢ') || s.includes('THỢ CẮT TÓC')) return 'barber';
  if (s.includes('TÀI XẾ')) return 'bus_driver';
  if (s.includes('NGƯỜI DÂN')) return 'crowd_citizen';
  if (s === 'NAM' || s.startsWith('NAM ')) return 'nam';
  if (s === 'MINH' || s.startsWith('MINH ')) return 'minh';
  if (s.includes('NEXUS AI')) return 'nexus_ai';
  if (s.includes('CHỦ TỊCH') || s.includes('MINH KHANG') || s.includes('PHẠM ĐỨC VIỆT')) return 'chairman';
  if (s.includes('GIÁM ĐỐC') || s.includes('HOÀNG NAM') || s.includes('ĐÀO ANH TUẤN')) return 'director';
  if (s.includes('GIA LINH') || s.includes('LỄ TÂN')) return 'gia_linh';
  if (s.includes('BẾP') || s.includes('NHÀ ĂN')) return 'chef';
  if (s.startsWith('NV_NU:')) return 'staff_female';
  if (s.startsWith('NV_NAM:')) return 'staff_male';
  if (s.startsWith('DAN_NU:')) return 'citizen_female';
  if (s.startsWith('DAN_NAM:')) return 'citizen_male';
  if (isLikelyFemaleStaffName(speaker)) return 'staff_female';
  return 'narrator';
}

export function getStaffVoiceSpeakerTag(staffName: string, floorIndex: number): string {
  const upper = staffName.toUpperCase();
  if (upper.includes('GIÁM ĐỐC') || upper.includes('ĐÀO ANH TUẤN')) return 'GIÁM ĐỐC';
  if (upper.includes('CHỦ TỊCH') || upper.includes('PHẠM ĐỨC VIỆT')) return 'CHỦ TỊCH';
  if (floorIndex === 1) return 'NHÀ ĂN';
  return isLikelyFemaleStaffName(staffName) ? `NV_NU:${staffName}` : `NV_NAM:${staffName}`;
}

class Film3DVoiceActingEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private muted = false;
  private volume = 0.85;
  private speed = 1;
  private activeKey: VoiceCharacterKey | null = null;
  private activeText = '';
  private activeChannel: VoiceChannel | null = null;
  private channelEnabled: Record<VoiceChannel, boolean> = {
    greeting: true,
    narration: true,
    chatter: true,
  };
  private fallbackTimer: number | null = null;
  private safetyTimer: number | null = null;
  private queue: Array<{ speaker: string; text: string; channel: VoiceChannel; label?: string }> = [];
  private queueDelayMs = 240;
  private queueTimer: number | null = null;
  private onSpeakingChange: ((key: VoiceCharacterKey | null) => void) | null = null;
  private onCueStart: ((cue: { channel: VoiceChannel; speaker: string; text: string; label?: string } | null) => void) | null = null;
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
      this.viVoices = all.filter(
        (v) =>
          v.lang.toLowerCase().startsWith('vi') ||
          /(vietnam|tiếng việt|hoaimy|namminh)/i.test(v.name)
      );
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

    const femaleHint = /(female|nữ|hoaimy|hoài my|linh|mai|an|my|nhi|thu|trang|huong|google tiếng việt)/i;
    const maleHint = /(male|namminh|nam minh|nam|minh|hung|tuan|khoa|duc|hoang|phong)/i;

    if (profile.preferFemale) {
      const found = this.viVoices.find((v) => femaleHint.test(v.name));
      if (found) return found;
    } else {
      const found = this.viVoices.find((v) => maleHint.test(v.name) && !/hoai\s?my/i.test(v.name));
      if (found) return found;
    }
    return this.viVoices[0];
  }

  public setSpeakingListener(cb: ((key: VoiceCharacterKey | null) => void) | null): void {
    this.onSpeakingChange = cb;
  }

  public setCueListener(
    cb: ((cue: { channel: VoiceChannel; speaker: string; text: string; label?: string } | null) => void) | null
  ): void {
    this.onCueStart = cb;
  }

  public isBusy(): boolean {
    return Boolean(this.activeText || this.queue.length > 0 || this.queueTimer !== null);
  }

  private notifySpeaking(key: VoiceCharacterKey | null): void {
    if (this.activeKey === key) return;
    this.activeKey = key;
    this.onSpeakingChange?.(key);
  }

  public setChannelEnabled(channel: VoiceChannel, enabled: boolean): void {
    this.channelEnabled[channel] = enabled;
    if (enabled) {
      this.bindVoices();
      this.ensureContext();
    } else {
      this.stopChannel(channel);
    }
  }

  public stopChannel(channel: VoiceChannel): void {
    this.queue = this.queue.filter((item) => item.channel !== channel);
    if (this.activeChannel === channel) {
      this.stop();
    }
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
      key === 'bus_driver'
        ? 165
        : key === 'mirror_ghost'
          ? 185
          : key === 'barber'
            ? 195
            : key === 'chairman'
              ? 220
              : key === 'director' || key === 'crowd_citizen'
                ? 265
                : key === 'staff_male' || key === 'nam' || key === 'minh'
                  ? 300
                  : key === 'narrator'
                    ? 420
                    : key === 'chef'
                      ? 370
                      : key === 'staff_female'
                        ? 410
                        : key === 'gia_linh'
                          ? 440
                          : 540;

    const syllables = Math.min(18, Math.max(6, Math.round(text.split(/\s+/).length * 0.9)));
    const stepMs = Math.round(135 / this.speed);
    let idx = 0;

    const emit = () => {
      const chOk = this.activeChannel ? this.channelEnabled[this.activeChannel] : this.enabled && !this.muted;
      if (!chOk || this.activeText !== text) {
        return;
      }
      if (idx >= syllables) {
        this.finishCurrentCue(text);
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

  private canPlayChannel(channel: VoiceChannel): boolean {
    return this.channelEnabled[channel];
  }

  private finishCurrentCue(text: string): void {
    if (this.activeText !== text) return;
    if (this.safetyTimer !== null) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    this.activeText = '';
    this.activeChannel = null;
    this.notifySpeaking(null);
    if (this.queue.length > 0) {
      const nextChannel = this.queue[0].channel;
      if (this.canPlayChannel(nextChannel)) {
        this.queueTimer = window.setTimeout(() => {
          this.queueTimer = null;
          this.advanceQueue();
        }, this.queueDelayMs);
      } else {
        this.queue = [];
        this.onCueStart?.(null);
      }
    } else {
      this.onCueStart?.(null);
    }
  }

  private advanceQueue(): void {
    while (this.queue.length > 0 && !this.canPlayChannel(this.queue[0].channel)) {
      this.queue.shift();
    }
    if (this.queue.length === 0) {
      this.onCueStart?.(null);
      return;
    }
    const next = this.queue.shift()!;
    this.speakSingleCue(next.speaker, next.text, next.channel, next.label);
  }

  public speakSequence(
    lines: Array<{ speaker: string; text: string }>,
    delayBetweenMs = 240
  ): void {
    if (!this.enabled || this.muted || lines.length === 0) return;
    this.channelEnabled.narration = true;
    this.speakSequenceOnChannel('narration', lines, delayBetweenMs);
  }

  public speakSequenceOnChannel(
    channel: VoiceChannel,
    lines: Array<{ speaker: string; text: string; label?: string }>,
    delayBetweenMs = 240
  ): void {
    if (!this.canPlayChannel(channel) || lines.length === 0) return;
    this.bindVoices();
    this.ensureContext();
    this.stop();
    this.queue = lines.map((l) => ({ ...l, channel }));
    this.queueDelayMs = delayBetweenMs;
    this.advanceQueue();
  }

  public queueIfIdleOnChannel(
    channel: VoiceChannel,
    lines: Array<{ speaker: string; text: string; label?: string }>,
    delayBetweenMs = 380
  ): boolean {
    if (!this.canPlayChannel(channel) || lines.length === 0 || this.isBusy()) return false;
    this.speakSequenceOnChannel(channel, lines, delayBetweenMs);
    return true;
  }

  public speakCue(
    speaker: string,
    text: string,
    overrides?: { pitch?: number; rate?: number }
  ): void {
    if (!this.enabled || this.muted) return;
    this.channelEnabled.narration = true;
    this.speakCueOnChannel('narration', speaker, text, undefined, overrides);
  }

  public speakCueOnChannel(
    channel: VoiceChannel,
    speaker: string,
    text: string,
    label?: string,
    overrides?: { pitch?: number; rate?: number }
  ): void {
    if (!this.canPlayChannel(channel)) return;
    if (text === this.activeText && this.activeKey !== null && this.activeChannel === channel) return;
    this.bindVoices();
    this.ensureContext();
    this.stop();
    this.speakSingleCue(speaker, text, channel, label, overrides);
  }

  private speakSingleCue(
    speaker: string,
    text: string,
    channel: VoiceChannel,
    label?: string,
    overrides?: { pitch?: number; rate?: number }
  ): void {
    if (!this.canPlayChannel(channel)) return;
    this.activeText = text;
    this.activeChannel = channel;
    const key = resolveVoiceCharacter(speaker);
    const profile = VOICE_PROFILES[key];

    // Play signature animated voice-intro chime for stylized NEXUS characters; skip for horror film realism
    const shouldChirp = profile.playChirp !== false;
    if (shouldChirp) {
      this.playCharacterChirp(key, channel === 'chatter' ? 0.65 : 1.0);
    }
    this.notifySpeaking(key);
    this.onCueStart?.({ channel, speaker, text, label });

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.playCuteGibberishSequence(key, text);
      return;
    }

    const viVoice = this.pickVoice(profile);
    // Use real Vietnamese TTS whenever a vi-VN voice is available; otherwise speak with soft syllable SFX
    if (!viVoice) {
      const delayMs = shouldChirp ? 210 : 0;
      if (delayMs === 0) {
        this.playCuteGibberishSequence(key, text);
      } else {
        this.fallbackTimer = window.setTimeout(() => {
          if (this.canPlayChannel(channel) && this.activeText === text) {
            this.playCuteGibberishSequence(key, text);
          }
        }, delayMs);
      }
      return;
    }

    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = viVoice.lang || 'vi-VN';
      utter.voice = viVoice;
      const basePitch = overrides?.pitch ?? profile.pitch;
      const baseRate = overrides?.rate ?? profile.rate;
      utter.pitch = Math.max(0.5, Math.min(1.6, basePitch));
      utter.rate = Math.max(0.68, Math.min(1.45, baseRate * this.speed));
      utter.volume = Math.max(0, Math.min(1, this.volume));

      utter.onstart = () => {
        this.notifySpeaking(key);
      };
      utter.onend = () => {
        this.finishCurrentCue(text);
      };
      utter.onerror = () => {
        this.finishCurrentCue(text);
      };

      const startSpeaking = () => {
        if (!this.canPlayChannel(channel) || this.activeText !== text) return;
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.speak(utter);
          const estMs = Math.max(4500, Math.min(16000, text.length * 115));
          if (this.safetyTimer !== null) clearTimeout(this.safetyTimer);
          this.safetyTimer = window.setTimeout(() => {
            this.safetyTimer = null;
            this.finishCurrentCue(text);
          }, estMs);
        } catch {
          this.playCuteGibberishSequence(key, text);
        }
      };

      if (shouldChirp) {
        this.fallbackTimer = window.setTimeout(startSpeaking, 170);
      } else {
        startSpeaking();
      }
    } catch {
      this.playCuteGibberishSequence(key, text);
    }
  }

  public stop(): void {
    this.activeText = '';
    this.activeChannel = null;
    this.queue = [];
    if (this.queueTimer !== null) {
      clearTimeout(this.queueTimer);
      this.queueTimer = null;
    }
    if (this.fallbackTimer !== null) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.safetyTimer !== null) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    this.notifySpeaking(null);
    this.onCueStart?.(null);
  }
}

export const film3dVoiceActing = new Film3DVoiceActingEngine();
