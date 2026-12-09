// Peaceful acoustic chime synthesizer using Web Audio API.
// Exact melody order required: E5 -> B5 -> C6 -> E6 -> G5
const MELODY_FREQUENCIES_HZ = [
  659.25, // E5
  987.77, // B5
  1046.5, // C6
  1318.51, // E6
  783.99, // G5
] as const;

const NOTE_SPACING_SEC = 0.36;

class PeacefulBellPlayer {
  private ctx: AudioContext | null = null;
  private keepAliveOsc: OscillatorNode | null = null;
  private keepAliveGain: GainNode | null = null;
  private chimeBusGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureChimeBus(ctx: AudioContext): GainNode {
    if (!this.chimeBusGain) {
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(1, ctx.currentTime);
      bus.connect(ctx.destination);
      this.chimeBusGain = bus;
    }
    return this.chimeBusGain;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
  }

  /**
   * Keeps an ultra-quiet (-100 dB) oscillator running while the timer is active
   * so browsers do not suspend audio or freeze background tab execution.
   */
  public startKeepAlive(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.keepAliveOsc) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 120;
      gain.gain.value = 0.00001; // Effectively silent (-100 dB)
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.keepAliveOsc = osc;
      this.keepAliveGain = gain;
    } catch {
      // Ignore audio errors on restricted environments
    }
  }

  public stopKeepAlive(): void {
    if (this.keepAliveOsc) {
      try {
        this.keepAliveOsc.stop();
        this.keepAliveOsc.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.keepAliveOsc = null;
    }
    if (this.keepAliveGain) {
      try {
        this.keepAliveGain.disconnect();
      } catch {
        // Ignore
      }
      this.keepAliveGain = null;
    }
  }

  /**
   * Gracefully fades out any currently sounding bell notes when Stop or Pause is pressed.
   */
  public fadeOutCurrentNotes(): void {
    if (!this.ctx || !this.chimeBusGain) return;
    const oldBus = this.chimeBusGain;
    this.chimeBusGain = null;
    try {
      const now = this.ctx.currentTime;
      oldBus.gain.cancelScheduledValues(now);
      oldBus.gain.setValueAtTime(oldBus.gain.value, now);
      oldBus.gain.linearRampToValueAtTime(0.0001, now + 0.14);
      window.setTimeout(() => {
        try {
          oldBus.disconnect();
        } catch {
          // Ignore
        }
      }, 180);
    } catch {
      // Ignore
    }
  }

  private triggerBellNote(
    ctx: AudioContext,
    bus: GainNode,
    freq: number,
    startTime: number,
  ): void {
    // Master gentle lowpass to eliminate any harsh high transients
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, startTime);
    filter.Q.setValueAtTime(0.6, startTime);

    const noteMaster = ctx.createGain();
    noteMaster.gain.setValueAtTime(0.0001, startTime);
    noteMaster.gain.linearRampToValueAtTime(0.24, startTime + 0.022);
    noteMaster.gain.exponentialRampToValueAtTime(0.0008, startTime + 2.1);

    // Warm fundamental tone
    const fundamental = ctx.createOscillator();
    fundamental.type = 'sine';
    fundamental.frequency.setValueAtTime(freq, startTime);

    // Soft octave shimmer overtone
    const harmonic2 = ctx.createOscillator();
    harmonic2.type = 'sine';
    harmonic2.frequency.setValueAtTime(freq * 2, startTime);
    const harmonic2Gain = ctx.createGain();
    harmonic2Gain.gain.setValueAtTime(0.18, startTime);
    harmonic2Gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.85);

    // Delicate bell partial (subtle warmth, fast decay)
    const harmonic3 = ctx.createOscillator();
    harmonic3.type = 'sine';
    harmonic3.frequency.setValueAtTime(freq * 2.98, startTime);
    const harmonic3Gain = ctx.createGain();
    harmonic3Gain.gain.setValueAtTime(0.045, startTime);
    harmonic3Gain.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.35);

    fundamental.connect(noteMaster);
    harmonic2.connect(harmonic2Gain);
    harmonic2Gain.connect(noteMaster);
    harmonic3.connect(harmonic3Gain);
    harmonic3Gain.connect(noteMaster);

    noteMaster.connect(filter);
    filter.connect(bus);

    const stopAt = startTime + 2.2;
    fundamental.start(startTime);
    harmonic2.start(startTime);
    harmonic3.start(startTime);

    fundamental.stop(stopAt);
    harmonic2.stop(stopAt);
    harmonic3.stop(stopAt);
  }

  /**
   * Plays one complete cycle of E5 -> B5 -> C6 -> E6 -> G5.
   */
  public playMelodyOnce(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const play = () => {
      const bus = this.ensureChimeBus(ctx);
      const now = ctx.currentTime + 0.03;
      MELODY_FREQUENCIES_HZ.forEach((freq, idx) => {
        this.triggerBellNote(ctx, bus, freq, now + idx * NOTE_SPACING_SEC);
      });
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(play);
    } else {
      play();
    }
  }
}

export const bellPlayer = new PeacefulBellPlayer();
