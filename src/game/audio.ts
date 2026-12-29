import { AudioSettings, MapId, SfxStyle } from './types';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  sfxVolume: 0.85,
  ambientVolume: 0.45,
  ambientEnabled: true,
  uiSounds: true,
  combatSounds: true,
  footstepSounds: true,
  sfxStyle: 'classic',
};

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private settings: AudioSettings;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientDrone: OscillatorNode | null = null;
  private ambientDroneGain: GainNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientLfoGain: GainNode | null = null;
  private currentBiome: MapId = 'savanna';
  private chirpTimer: number | null = null;

  constructor(initialSettings: Partial<AudioSettings> | boolean = {}) {
    if (typeof initialSettings === 'boolean') {
      this.settings = { ...DEFAULT_AUDIO_SETTINGS, muted: initialSettings };
    } else {
      this.settings = { ...DEFAULT_AUDIO_SETTINGS, ...initialSettings };
    }
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  public setMuted(muted: boolean): void {
    this.settings.muted = muted;
    this.applyGainLevels();
  }

  public updateSettings(partial: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...partial };
    if (this.settings.sfxVolume < 0) this.settings.sfxVolume = 0;
    if (this.settings.sfxVolume > 1) this.settings.sfxVolume = 1;
    if (this.settings.ambientVolume < 0) this.settings.ambientVolume = 0;
    if (this.settings.ambientVolume > 1) this.settings.ambientVolume = 1;
    this.applyGainLevels();
  }

  public setSfxStyle(style: SfxStyle): void {
    this.settings.sfxStyle = style;
  }

  public setBiome(biome: MapId): void {
    this.currentBiome = biome;
    this.configureAmbientForBiome(biome);
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.0);
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.ambientGain.connect(this.ctx.destination);
      this.startAmbientLoop();
      this.applyGainLevels();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public destroy(): void {
    if (this.chirpTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.chirpTimer);
      this.chirpTimer = null;
    }
    try {
      this.ambientSource?.stop();
      this.ambientDrone?.stop();
      this.ambientLfo?.stop();
    } catch {
      // ignore
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number = 0.5): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish blend for warmer ambient textures
      lastOut = (lastOut + 0.08 * white) / 1.08;
      data[i] = white * 0.55 + lastOut * 1.4;
    }
    return buffer;
  }

  private startAmbientLoop(): void {
    if (!this.ctx || !this.noiseBuffer || !this.ambientGain) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.1;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const noiseLevel = this.ctx.createGain();
    noiseLevel.gain.value = 0.24;

    src.connect(filter);
    filter.connect(noiseLevel);
    noiseLevel.connect(this.ambientGain);

    const drone = this.ctx.createOscillator();
    const droneGain = this.ctx.createGain();
    drone.type = 'sine';
    drone.frequency.value = 72;
    droneGain.gain.value = 0.03;
    drone.connect(droneGain);
    droneGain.connect(this.ambientGain);

    src.start();
    lfo.start();
    drone.start();

    this.ambientSource = src;
    this.ambientFilter = filter;
    this.ambientLfo = lfo;
    this.ambientLfoGain = lfoGain;
    this.ambientDrone = drone;
    this.ambientDroneGain = droneGain;

    this.configureAmbientForBiome(this.currentBiome);

    if (typeof window !== 'undefined' && this.chirpTimer === null) {
      this.chirpTimer = window.setInterval(() => {
        this.playBiomeChirp();
      }, 3600);
    }
  }

  private configureAmbientForBiome(biome: MapId): void {
    if (!this.ctx || !this.ambientFilter || !this.ambientLfo || !this.ambientLfoGain || !this.ambientDrone || !this.ambientDroneGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const cfg: Record<MapId, { freq: number; q: number; lfo: number; lfoAmt: number; drone: number; droneAmt: number }> = {
      savanna: { freq: 380, q: 0.9, lfo: 0.12, lfoAmt: 110, drone: 110, droneAmt: 0.025 },
      jungle: { freq: 680, q: 0.8, lfo: 0.22, lfoAmt: 190, drone: 98, droneAmt: 0.03 },
      desert: { freq: 520, q: 2.2, lfo: 0.16, lfoAmt: 210, drone: 123, droneAmt: 0.02 },
      tundra: { freq: 620, q: 3.1, lfo: 0.2, lfoAmt: 260, drone: 146, droneAmt: 0.025 },
      mountains: { freq: 480, q: 2.4, lfo: 0.14, lfoAmt: 180, drone: 130, droneAmt: 0.02 },
      swamp: { freq: 290, q: 1.5, lfo: 0.3, lfoAmt: 90, drone: 68, droneAmt: 0.045 },
      volcano: { freq: 190, q: 1.8, lfo: 0.18, lfoAmt: 75, drone: 52, droneAmt: 0.075 },
      ocean: { freq: 430, q: 0.7, lfo: 0.18, lfoAmt: 280, drone: 82, droneAmt: 0.035 },
      bamboo: { freq: 540, q: 1.4, lfo: 0.15, lfoAmt: 150, drone: 196, droneAmt: 0.015 },
      nightwood: { freq: 310, q: 1.9, lfo: 0.11, lfoAmt: 120, drone: 73, droneAmt: 0.04 },
      crystal: { freq: 720, q: 3.4, lfo: 0.19, lfoAmt: 260, drone: 164, droneAmt: 0.025 },
      sky_ruins: { freq: 810, q: 2.2, lfo: 0.13, lfoAmt: 290, drone: 174, droneAmt: 0.022 },
      shadow_citadel: { freq: 240, q: 2.1, lfo: 0.09, lfoAmt: 110, drone: 61, droneAmt: 0.055 },
    };
    const c = cfg[biome];
    this.ambientFilter.frequency.setTargetAtTime(c.freq, now, 0.35);
    this.ambientFilter.Q.setTargetAtTime(c.q, now, 0.35);
    this.ambientLfo.frequency.setTargetAtTime(c.lfo, now, 0.35);
    this.ambientLfoGain.gain.setTargetAtTime(c.lfoAmt, now, 0.35);
    this.ambientDrone.frequency.setTargetAtTime(c.drone, now, 0.45);
    this.ambientDroneGain.gain.setTargetAtTime(c.droneAmt, now, 0.35);
  }

  private playBiomeChirp(): void {
    if (!this.ctx || !this.ambientGain || this.settings.muted || !this.settings.ambientEnabled || this.ctx.state !== 'running') {
      return;
    }
    if (this.settings.ambientVolume <= 0.02) return;
    if (Math.random() > 0.65) return;
    const now = this.ctx.currentTime;
    const biome = this.currentBiome;

    if (biome === 'swamp') {
      // Soft frog croak
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.18);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.ambientGain);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (biome === 'bamboo' || biome === 'nightwood' || biome === 'crystal') {
      // Pentatonic wooden chime / owl hoot / crystalline bell
      const notes =
        biome === 'crystal'
          ? [659.25, 783.99, 987.77, 1174.66, 1318.51]
          : biome === 'bamboo'
          ? [523.25, 587.33, 659.25, 783.99, 880]
          : [261.63, 293.66, 329.63];
      const f = notes[Math.floor(Math.random() * notes.length)];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      osc.connect(gain);
      gain.connect(this.ambientGain);
      osc.start(now);
      osc.stop(now + 0.95);
    } else if (biome === 'volcano') {
      // Soft ember pop
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.ambientGain);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      // Gentle bird / breeze whistle
      const base = biome === 'jungle' ? 1150 : biome === 'ocean' ? 780 : 940;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(base * 0.95, now + 0.24);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.ambientGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  private applyGainLevels(): void {
    if (!this.ctx || !this.sfxGain || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const sfxTarget = this.settings.muted ? 0 : this.settings.sfxVolume;
    const ambTarget = this.settings.muted || !this.settings.ambientEnabled ? 0 : this.settings.ambientVolume * 0.65;
    this.sfxGain.gain.setTargetAtTime(sfxTarget, now, 0.04);
    this.ambientGain.gain.setTargetAtTime(ambTarget, now, 0.08);
  }

  private styleParams(): { pitch: number; gain: number; wave: OscillatorType } {
    if (this.settings.sfxStyle === 'punchy') {
      return { pitch: 0.88, gain: 1.2, wave: 'sawtooth' };
    }
    if (this.settings.sfxStyle === 'soft') {
      return { pitch: 1.12, gain: 0.72, wave: 'sine' };
    }
    return { pitch: 1.0, gain: 1.0, wave: 'triangle' };
  }

  private ready(category: 'combat' | 'ui' | 'footstep' = 'combat'): { ctx: AudioContext; out: AudioNode } | null {
    if (this.settings.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return null;
    if (this.settings.sfxVolume <= 0.01) return null;
    if (category === 'combat' && !this.settings.combatSounds) return null;
    if (category === 'ui' && !this.settings.uiSounds) return null;
    if (category === 'footstep' && !this.settings.footstepSounds) return null;
    return { ctx: this.ctx, out: this.sfxGain };
  }

  public playTestSfx(): void {
    this.unlock();
    this.playBonk(3);
  }

  public playFootstep(): void {
    const r = this.ready('footstep');
    if (!r || !this.noiseBuffer) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.currentBiome === 'tundra' ? 1400 : this.currentBiome === 'ocean' ? 900 : 480;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now, Math.random() * 1.2, 0.06);
  }

  public playStart(): void {
    const r = this.ready('ui');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const notes = [392, 523.25, 659.25];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.07 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.38);
    });
  }

  public playSlash(isSweep: boolean = false): void {
    const r = this.ready('combat');
    if (!r || !this.noiseBuffer) return;
    const { ctx, out } = r;
    const sp = this.styleParams();
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = isSweep ? 1.4 : 2.1;
    filter.frequency.setValueAtTime((isSweep ? 900 : 1200) * sp.pitch, now);
    filter.frequency.exponentialRampToValueAtTime((isSweep ? 260 : 380) * sp.pitch, now + (isSweep ? 0.16 : 0.1));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime((isSweep ? 0.14 : 0.1) * sp.gain, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isSweep ? 0.18 : 0.11));
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now);
    noise.stop(now + (isSweep ? 0.2 : 0.13));
  }

  public playBonk(combo: number = 1): void {
    const r = this.ready('combat');
    if (!r) return;
    const { ctx, out } = r;
    const sp = this.styleParams();
    const now = ctx.currentTime;
    const pitchBoost = Math.min(1.4, 1 + (combo - 1) * 0.06) * sp.pitch;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = sp.wave;
    osc.frequency.setValueAtTime(210 * pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(75 * sp.pitch, now + 0.09);
    gain.gain.setValueAtTime(0.16 * sp.gain, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playKnockout(isBoss: boolean = false): void {
    const r = this.ready('combat');
    if (!r) return;
    const { ctx, out } = r;
    const sp = this.styleParams();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = this.settings.sfxStyle === 'soft' ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime((isBoss ? 140 : 280) * sp.pitch, now);
    osc.frequency.exponentialRampToValueAtTime(48 * sp.pitch, now + (isBoss ? 0.35 : 0.18));
    gain.gain.setValueAtTime((isBoss ? 0.16 : 0.1) * sp.gain, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isBoss ? 0.38 : 0.2));
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + (isBoss ? 0.4 : 0.22));

    const chirp = ctx.createOscillator();
    const cGain = ctx.createGain();
    chirp.type = 'sine';
    chirp.frequency.setValueAtTime((isBoss ? 520 : 680) * sp.pitch, now + 0.03);
    chirp.frequency.exponentialRampToValueAtTime((isBoss ? 180 : 260) * sp.pitch, now + (isBoss ? 0.38 : 0.18));
    cGain.gain.setValueAtTime(0.06 * sp.gain, now + 0.03);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + (isBoss ? 0.4 : 0.2));
    chirp.connect(cGain);
    cGain.connect(out);
    chirp.start(now + 0.03);
    chirp.stop(now + (isBoss ? 0.42 : 0.22));
  }

  public playBurrowDive(): void {
    const r = this.ready('combat');
    if (!r || !this.noiseBuffer) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.22);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now);
    noise.stop(now + 0.26);
  }

  public playBurrowPop(): void {
    const r = this.ready('combat');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.12);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playDart(): void {
    const r = this.ready('combat');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playPickup(kind: 'beetle' | 'chili' | 'heart'): void {
    const r = this.ready('ui');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const notes =
      kind === 'chili' ? [523.25, 659.25, 783.99, 1046.5] : kind === 'heart' ? [440, 554.37, 659.25] : [659.25, 880];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'chili' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.05);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.05 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.24);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.26);
    });
  }

  public playPlayerHurt(): void {
    const r = this.ready('combat');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.2);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playWaveClear(): void {
    const r = this.ready('ui');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.075);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.085, now + idx * 0.075 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.075 + 0.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 0.38);
    });
  }

  public playCoin(): void {
    const r = this.ready('ui');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now);
    osc.frequency.setValueAtTime(1318.51, now + 0.05);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playJingleBells(soft: boolean = false): void {
    const r = this.ready('combat');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const freqs = soft ? [2637.02, 3135.96, 3951.07] : [2637.02, 3135.96, 3520.0, 4186.01, 5274.04];
    const peak = soft ? 0.028 : 0.068;
    const dur = soft ? 0.16 : 0.34;
    freqs.forEach((f, idx) => {
      const start = now + idx * (soft ? 0.018 : 0.024);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 28, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak * (1 - idx * 0.1), start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  public playShieldBlock(): void {
    const r = this.ready('combat');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playPurchase(): void {
    const r = this.ready('ui');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    [523.25, 659.25, 1046.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.1, now + idx * 0.055 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.3);
    });
  }

  public playRescue(): void {
    const r = this.ready('ui');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.1, now + idx * 0.08 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.45);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.48);
    });
  }

  public playCageDrop(): void {
    const r = this.ready('combat');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.25);

    const lock = ctx.createOscillator();
    const lGain = ctx.createGain();
    lock.type = 'square';
    lock.frequency.setValueAtTime(620, now + 0.08);
    lock.frequency.exponentialRampToValueAtTime(290, now + 0.16);
    lGain.gain.setValueAtTime(0.05, now + 0.08);
    lGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    lock.connect(lGain);
    lGain.connect(out);
    lock.start(now + 0.08);
    lock.stop(now + 0.19);
  }

  public playCageBreak(): void {
    const r = this.ready('ui');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const snap = ctx.createOscillator();
    const sGain = ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(320, now);
    snap.frequency.exponentialRampToValueAtTime(90, now + 0.14);
    sGain.gain.setValueAtTime(0.18, now);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    snap.connect(sGain);
    sGain.connect(out);
    snap.start(now);
    snap.stop(now + 0.17);

    [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + 0.06 + idx * 0.075);
      gain.gain.setValueAtTime(0.0001, now + 0.06 + idx * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.095, now + 0.06 + idx * 0.075 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06 + idx * 0.075 + 0.5);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + 0.06 + idx * 0.075);
      osc.stop(now + 0.06 + idx * 0.075 + 0.54);
    });
  }

  public playHeroSwap(): void {
    const r = this.ready('ui');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    [523.25, 783.99, 1046.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.04 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.04 + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.24);
    });
  }

  public playFreeze(): void {
    const r = this.ready('combat');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.28);
      gain.gain.setValueAtTime(0.09, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.03);
      osc.stop(now + 0.36);
    });
  }

  public playSwoop(): void {
    const r = this.ready('combat');
    if (!r || !this.noiseBuffer) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.32);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now);
    noise.stop(now + 0.35);
  }

  public playGameOver(): void {
    const r = this.ready('ui');
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    const notes = [329.63, 293.66, 246.94, 196];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.42);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.45);
    });
  }
}
