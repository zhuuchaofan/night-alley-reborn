/**
 * 纯 WebAudio API 合成音效系统（零外部音频依赖）
 * 支持：挥砍、命中、击杀、受击、跳跃、翻滚、格挡弹反、选强化、爆炸、Boss 警告
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume = 0.14
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }

  private playNoise(durationSec: number, volume = 0.12): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleRate = ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playSwing(): void {
    this.playTone(420, 140, 0.09, 'triangle', 0.11);
    this.playNoise(0.06, 0.06);
  }

  public playHit(isCrit = false): void {
    if (isCrit) {
      this.playTone(760, 190, 0.12, 'square', 0.16);
      this.playNoise(0.09, 0.12);
    } else {
      this.playTone(280, 90, 0.08, 'sawtooth', 0.13);
      this.playNoise(0.05, 0.09);
    }
  }

  public playKill(): void {
    this.playTone(320, 680, 0.11, 'square', 0.12);
    setTimeout(() => this.playTone(540, 880, 0.12, 'triangle', 0.1), 50);
  }

  public playPlayerHurt(): void {
    this.playTone(180, 65, 0.18, 'sawtooth', 0.18);
    this.playNoise(0.12, 0.14);
  }

  public playJump(): void {
    this.playTone(220, 480, 0.09, 'square', 0.08);
  }

  public playRoll(): void {
    this.playNoise(0.08, 0.08);
    this.playTone(180, 110, 0.08, 'sine', 0.08);
  }

  public playBlock(): void {
    this.playTone(920, 640, 0.12, 'square', 0.14);
    this.playTone(1240, 880, 0.1, 'triangle', 0.1);
  }

  public playSelectUpgrade(): void {
    this.playTone(440, 660, 0.09, 'triangle', 0.12);
    setTimeout(() => this.playTone(660, 880, 0.14, 'triangle', 0.12), 70);
  }

  public playExplosion(): void {
    this.playTone(130, 38, 0.28, 'sawtooth', 0.2);
    this.playNoise(0.24, 0.18);
  }

  public playBossWarning(): void {
    this.playTone(160, 110, 0.25, 'sawtooth', 0.16);
    setTimeout(() => this.playTone(150, 95, 0.32, 'sawtooth', 0.18), 240);
  }
}

export const sound = new SoundEngine();
