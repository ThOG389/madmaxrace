class WastelandAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private isInitialized: boolean = false;

  // Continuous engine nodes
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private superchargerOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private superchargerGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  public init() {
    if (this.isInitialized) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master engine filter
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 180;
      this.engineFilter.Q.value = 3.5;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;

      // V8 primary growl (sawtooth)
      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc1.frequency.value = 42;

      // V8 cross-plane sub-rumble (triangle detuned)
      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 63;

      // Supercharger blower whine
      this.superchargerOsc = this.ctx.createOscillator();
      this.superchargerOsc.type = 'sine';
      this.superchargerOsc.frequency.value = 420;

      this.superchargerGain = this.ctx.createGain();
      this.superchargerGain.gain.value = 0.0;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);

      this.superchargerOsc.connect(this.superchargerGain);
      this.superchargerGain.connect(this.ctx.destination);

      this.engineOsc1.start();
      this.engineOsc2.start();
      this.superchargerOsc.start();

      this.isInitialized = true;
    } catch {
      // Ignore if Web Audio is blocked
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(muted ? 0 : 0.09, this.ctx.currentTime, 0.08);
    }
    if (this.superchargerGain && this.ctx && muted) {
      this.superchargerGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public updateEngine(mph: number, rpmRatio: number, isBoosting: boolean) {
    if (!this.isInitialized || !this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineFilter || !this.engineGain || !this.superchargerOsc || !this.superchargerGain) {
      return;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.isMuted) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.superchargerGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      return;
    }

    const now = this.ctx.currentTime;
    const baseFreq = 34 + rpmRatio * 58 + (mph / 140) * 28 + (isBoosting ? 22 : 0);
    // Slight V8 lope modulation
    const lope = Math.sin(now * 28) * 1.8;

    this.engineOsc1.frequency.setTargetAtTime(baseFreq + lope, now, 0.04);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.48 - lope, now, 0.04);
    this.engineFilter.frequency.setTargetAtTime(140 + rpmRatio * 340 + (isBoosting ? 260 : 0), now, 0.05);

    const targetGain = 0.055 + rpmRatio * 0.045 + (isBoosting ? 0.035 : 0);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.06);

    // Supercharger whine
    const whineFreq = 380 + rpmRatio * 950 + (isBoosting ? 550 : 0);
    this.superchargerOsc.frequency.setTargetAtTime(whineFreq, now, 0.04);
    this.superchargerGain.gain.setTargetAtTime(isBoosting ? 0.028 : rpmRatio * 0.012, now, 0.06);
  }

  public playVulcanShot() {
    this.init();
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // Ignore
    }
  }

  public playThunderpoonLaunch() {
    this.init();
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // Heavy harpoon cannon thump + rocket hiss
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.32);

      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    } catch {
      // Ignore
    }
  }

  public playRamImpact(intensity: number = 1) {
    this.init();
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(110 * intensity, now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 0.22);

      gain.gain.setValueAtTime(Math.min(0.25, 0.14 * intensity), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // Ignore
    }
  }

  public playExplosion(isLarge: boolean = false) {
    this.init();
    if (this.isMuted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const duration = isLarge ? 0.85 : 0.45;

      // Noise buffer for fiery blast
      const bufferSize = this.ctx.sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * (isLarge ? 0.28 : 0.14)));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isLarge ? 320 : 480, now);
      filter.frequency.exponentialRampToValueAtTime(55, now + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(isLarge ? 0.38 : 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(now);
    } catch {
      // Ignore
    }
  }
}

export const wastelandAudio = new WastelandAudioEngine();
