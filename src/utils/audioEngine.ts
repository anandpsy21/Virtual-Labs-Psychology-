// Calibrated Web Audio API stimulus synthesizer for Auditory Reaction Time trials

export interface AudioDiagnostics {
  supported: boolean;
  state: AudioContextState | 'unavailable';
  sampleRate: number | null;
  outputLatencyMs: number | null;
}

class LabAudioEngine {
  private ctx: AudioContext | null = null;

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public async initializeAndUnlock(): Promise<AudioDiagnostics> {
    const ctx = this.getOrCreateContext();
    if (!ctx) {
      return {
        supported: false,
        state: 'unavailable',
        sampleRate: null,
        outputLatencyMs: null,
      };
    }

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    // Play a calibrated 1000 Hz test tone so the participant verifies speaker/headphone volume
    this.playToneInternal(ctx, 1000, 0.18, 0.25);

    return this.getDiagnostics();
  }

  public async ensureRunning(): Promise<boolean> {
    const ctx = this.getOrCreateContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx.state === 'running';
  }

  public triggerStimulusTone(frequencyHz = 1000, durationSec = 0.16): {
    stimulusTriggerTimeMs: number;
    audioContextTimeSec: number;
  } | null {
    const ctx = this.getOrCreateContext();
    if (!ctx || ctx.state !== 'running') {
      return null;
    }

    const triggerPerfNow = performance.now();
    const audioCtxTime = this.playToneInternal(ctx, frequencyHz, durationSec, 0.35);

    return {
      stimulusTriggerTimeMs: triggerPerfNow,
      audioContextTimeSec: audioCtxTime,
    };
  }

  private playToneInternal(
    ctx: AudioContext,
    frequencyHz: number,
    durationSec: number,
    peakGain: number
  ): number {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequencyHz, now);

    // Smooth 5ms attack and 12ms release to prevent speaker pop
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.005);
    gain.gain.setValueAtTime(peakGain, now + Math.max(0.01, durationSec - 0.015));
    gain.gain.linearRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.01);

    return now;
  }

  public getDiagnostics(): AudioDiagnostics {
    if (!this.ctx) {
      const supported =
        typeof window !== 'undefined' &&
        Boolean(
          window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        );
      return {
        supported,
        state: supported ? 'suspended' : 'unavailable',
        sampleRate: null,
        outputLatencyMs: null,
      };
    }

    const rawLatency = (this.ctx as AudioContext & { outputLatency?: number }).outputLatency;
    return {
      supported: true,
      state: this.ctx.state,
      sampleRate: this.ctx.sampleRate,
      outputLatencyMs: typeof rawLatency === 'number' ? rawLatency * 1000 : null,
    };
  }
}

export const labAudioEngine = new LabAudioEngine();
