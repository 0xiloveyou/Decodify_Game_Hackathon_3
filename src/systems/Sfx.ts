import type Phaser from 'phaser';

const MUTE_KEY = 'decodify.muted.v1';

export type SfxName =
  | 'jump'
  | 'land'
  | 'coin'
  | 'shard'
  | 'stomp'
  | 'hurt'
  | 'shift'
  | 'denied'
  | 'gate'
  | 'cannon'
  | 'checkpoint'
  | 'levelClear'
  | 'select';

/**
 * Tiny procedural WebAudio synth. No audio files, no licensing risk.
 *
 * Every call is wrapped so a missing AudioContext (SSR, tests, a browser that
 * blocks audio) can never throw. Mute is persisted to localStorage.
 */
class Sfx {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      if (typeof localStorage !== 'undefined') {
        this.muted = localStorage.getItem(MUTE_KEY) === '1';
      }
    } catch {
      this.muted = false;
    }
  }

  /** Grab the AudioContext from the scene's WebAudio sound manager. */
  attach(scene: Phaser.Scene): void {
    try {
      const manager = scene.sound as { context?: AudioContext };
      if (manager && manager.context) this.ctx = manager.context;
    } catch {
      this.ctx = null;
    }
  }

  get isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      }
    } catch {
      // ignore
    }
    return this.muted;
  }

  play(name: SfxName, variant = 0): void {
    if (this.muted || !this.ctx) return;
    try {
      this.render(name, variant);
    } catch {
      // Audio must never break gameplay.
    }
  }

  private render(name: SfxName, variant: number): void {
    switch (name) {
      case 'jump':
        this.tone('square', 320, 640, 0.1, 0.05);
        break;
      case 'land':
        this.tone('sine', 180, 90, 0.08, 0.08);
        break;
      case 'coin':
        this.tone('square', 880, 880, 0.07, 0.045);
        this.tone('square', 1320, 1320, 0.09, 0.04, 0.07);
        break;
      case 'shard': {
        const base = 520 + Math.min(variant, 6) * 90;
        this.tone('triangle', base, base, 0.08, 0.05);
        this.tone('triangle', base * 1.25, base * 1.25, 0.08, 0.05, 0.07);
        this.tone('triangle', base * 1.5, base * 1.5, 0.12, 0.05, 0.14);
        break;
      }
      case 'stomp':
        this.noise(0.14, 0.12);
        this.tone('square', 220, 110, 0.12, 0.05);
        break;
      case 'hurt':
        this.tone('sawtooth', 340, 70, 0.28, 0.09);
        break;
      case 'shift':
        if (variant === 1) this.tone('sawtooth', 220, 720, 0.16, 0.06);
        else this.tone('sawtooth', 720, 220, 0.16, 0.06);
        break;
      case 'denied':
        this.tone('square', 140, 120, 0.16, 0.07);
        break;
      case 'gate':
        this.tone('triangle', 523, 523, 0.25, 0.05);
        this.tone('triangle', 659, 659, 0.25, 0.05, 0.05);
        this.tone('triangle', 784, 784, 0.3, 0.05, 0.1);
        break;
      case 'cannon':
        this.noise(0.2, 0.16);
        this.tone('sawtooth', 190, 55, 0.28, 0.08);
        break;
      case 'checkpoint':
        this.tone('sine', 880, 880, 0.12, 0.05);
        this.tone('sine', 1175, 1175, 0.18, 0.05, 0.1);
        break;
      case 'levelClear':
        [523, 659, 784, 1046].forEach((f, i) => {
          this.tone('triangle', f, f, 0.22, 0.05, i * 0.1);
        });
        break;
      case 'select':
        this.tone('square', 660, 660, 0.05, 0.035);
        break;
      default:
        break;
    }
  }

  private tone(
    type: OscillatorType,
    from: number,
    to: number,
    duration: number,
    gain: number,
    delay = 0,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, from), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + duration);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, gain: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const frames = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const amp = ctx.createGain();
    const now = ctx.currentTime;
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(amp);
    amp.connect(ctx.destination);
    source.start(now);
  }
}

export const sfx = new Sfx();
