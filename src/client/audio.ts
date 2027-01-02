/**
 * Procedural Web Audio synthesizer for ocean surf & wind ambience, cannon broadsides,
 * timber impacts, water splashes, chest pickups, harbor chimes, storm thunder,
 * Northern Demon boss war-horns, drift relic chimes, auto-sail compass bells,
 * celebratory tavern tankard toasts, magical Sea Wonder discovery fanfares,
 * ceremonial Naval Officer recruitment gong & brass calls,
 * Port Guild investment seal-stamps & cascading gold-coin chimes,
 * and legendary treasure chest latch pops with golden chime glissando fanfares.
 */
export class NavalAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private surfGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private lastAmbientBaseGain = 0.024;
  private muted = false;
  private volume = 0.7;

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private ensureNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.noiseBuffer) {
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    return this.noiseBuffer;
  }

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : this.volume;
    master.connect(ctx.destination);

    // Reusable 2-second white noise buffer
    const buf = this.createNoiseBuffer(ctx);

    // Subtle rolling ocean surf bed
    const surf = ctx.createBufferSource();
    surf.buffer = buf;
    surf.loop = true;
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 340;
    const surfLfo = ctx.createOscillator();
    const surfLfoGain = ctx.createGain();
    surfLfo.frequency.value = 0.14;
    surfLfoGain.gain.value = 130;
    surfLfo.connect(surfLfoGain);
    surfLfoGain.connect(surfFilter.frequency);
    surfLfo.start();

    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.09;
    surf.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(master);
    surf.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.surfGain = surfGain;
    this.noiseBuffer = buf;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx) {
      const t = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, t, 0.05);
      }
      if (this.ambientGain && muted) {
        this.ambientGain.gain.setTargetAtTime(0, t, 0.05);
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private computeAmbientGain(baseGain: number): number {
    if (this.volume <= 0) return 0;
    return Math.min(0.065, Math.max(0.015, baseGain) * (0.4 + 0.6 * this.volume));
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && !this.muted) {
      const t = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.volume, t, 0.05);
      }
      if (this.ambientGain) {
        this.ambientGain.gain.setTargetAtTime(this.computeAmbientGain(this.lastAmbientBaseGain), t, 0.08);
      }
    }
  }

  public updateAmbient(speedRatio: number, weather: string): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;

    if (this.muted) {
      if (this.ambientGain) {
        this.ambientGain.gain.setTargetAtTime(0, t, 0.06);
      }
      return;
    }

    if (!this.ambientGain || !this.ambientFilter) {
      const buf = this.ensureNoiseBuffer();
      if (!buf) return;

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      filter.Q.value = 0.7;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);

      this.ambientSource = src;
      this.ambientFilter = filter;
      this.ambientGain = gain;
    }

    const s = Math.max(0, Math.min(1, Number.isFinite(speedRatio) ? speedRatio : 0));
    let targetFreq = 320 + s * 60;
    let baseGain = 0.022 + s * 0.016;

    if (weather === 'storm') {
      targetFreq = 640 + s * 60;
      baseGain = 0.044 + s * 0.021;
    } else if (weather === 'monsoon') {
      targetFreq = 450 + s * 60;
      baseGain = 0.032 + s * 0.018;
    } else if (weather === 'frost_mist') {
      targetFreq = 205 + s * 30;
      baseGain = 0.015 + s * 0.010;
    } else {
      // 'clear' and fallback
      targetFreq = 295 + s * 55;
      baseGain = 0.022 + s * 0.014;
    }

    this.lastAmbientBaseGain = baseGain;
    const effectiveGain = this.computeAmbientGain(baseGain);

    this.ambientFilter.frequency.setTargetAtTime(targetFreq, t, 0.25);
    this.ambientGain.gain.setTargetAtTime(effectiveGain, t, 0.25);
  }

  public playCannon(distanceFactor?: number, ammoType?: 'round' | 'chain' | 'fire'): void;
  public playCannon(ammoType: 'round' | 'chain' | 'fire', distanceFactor?: number): void;
  public playCannon(
    arg1: number | 'round' | 'chain' | 'fire' = 1,
    arg2?: number | 'round' | 'chain' | 'fire',
  ): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    let distanceFactor = 1;
    let ammoType: 'round' | 'chain' | 'fire' = 'round';
    if (typeof arg1 === 'number') {
      distanceFactor = arg1;
      if (arg2 === 'round' || arg2 === 'chain' || arg2 === 'fire') {
        ammoType = arg2;
      }
    } else if (arg1 === 'round' || arg1 === 'chain' || arg1 === 'fire') {
      ammoType = arg1;
      if (typeof arg2 === 'number') {
        distanceFactor = arg2;
      }
    }
    const gainScale = Math.max(0.08, Math.min(1, distanceFactor));
    const t = this.ctx.currentTime;

    // Boom thump ('round' base shared by all broadside ammo)
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118 + Math.random() * 14, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.36);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.45 * gainScale, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.42);

    // Powder roar
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, t);
    filter.frequency.exponentialRampToValueAtTime(160, t + 0.55);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.42 * gainScale, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.65);

    // 'chain': crisp high-metallic whistling whip-clank overtone (1200 -> 680 Hz bandpass triangle)
    if (ammoType === 'chain') {
      const chainOsc = this.ctx.createOscillator();
      chainOsc.type = 'triangle';
      chainOsc.frequency.setValueAtTime(1200 + Math.random() * 55, t);
      chainOsc.frequency.exponentialRampToValueAtTime(680, t + 0.34);

      const chainBp = this.ctx.createBiquadFilter();
      chainBp.type = 'bandpass';
      chainBp.frequency.setValueAtTime(1200, t);
      chainBp.frequency.exponentialRampToValueAtTime(680, t + 0.34);
      chainBp.Q.value = 3.2;

      const chainGain = this.ctx.createGain();
      chainGain.gain.setValueAtTime(0.001, t);
      chainGain.gain.linearRampToValueAtTime(0.24 * gainScale, t + 0.014);
      chainGain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

      chainOsc.connect(chainBp);
      chainBp.connect(chainGain);
      chainGain.connect(this.masterGain);
      chainOsc.start(t);
      chainOsc.stop(t + 0.38);

      const clankOsc = this.ctx.createOscillator();
      clankOsc.type = 'sine';
      clankOsc.frequency.setValueAtTime(1780 + Math.random() * 90, t + 0.018);
      clankOsc.frequency.exponentialRampToValueAtTime(1120, t + 0.11);
      const clankGain = this.ctx.createGain();
      clankGain.gain.setValueAtTime(0.001, t + 0.018);
      clankGain.gain.linearRampToValueAtTime(0.095 * gainScale, t + 0.023);
      clankGain.gain.exponentialRampToValueAtTime(0.001, t + 0.125);
      clankOsc.connect(clankGain);
      clankGain.connect(this.masterGain);
      clankOsc.start(t + 0.018);
      clankOsc.stop(t + 0.14);
    } else if (ammoType === 'fire') {
      // 'fire': roaring incendiary flame-whoosh burst (bandpass 450 Hz noise tail)
      const fireNoise = this.ctx.createBufferSource();
      fireNoise.buffer = this.noiseBuffer;

      const fireBp = this.ctx.createBiquadFilter();
      fireBp.type = 'bandpass';
      fireBp.frequency.setValueAtTime(450 + Math.random() * 35, t);
      fireBp.frequency.exponentialRampToValueAtTime(310, t + 0.72);
      fireBp.Q.value = 1.05;

      const fireGain = this.ctx.createGain();
      fireGain.gain.setValueAtTime(0.001, t);
      fireGain.gain.linearRampToValueAtTime(0.36 * gainScale, t + 0.045);
      fireGain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);

      fireNoise.connect(fireBp);
      fireBp.connect(fireGain);
      fireGain.connect(this.masterGain);
      fireNoise.start(t);
      fireNoise.stop(t + 0.78);
    }
  }

  public playHit(distanceFactor = 1): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const g = Math.max(0.1, Math.min(1, distanceFactor));
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620 + Math.random() * 200, t);
    bp.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.32 * g, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.26);
  }

  public playSplash(distanceFactor = 0.6): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const g = Math.max(0.05, Math.min(0.6, distanceFactor));
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(900 + Math.random() * 400, t);
    hp.Q.value = 0.7;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.18 * g, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(t);
    noise.stop(t + 0.3);
  }

  public playPickup(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.055);
      g.gain.linearRampToValueAtTime(0.18, t + i * 0.055 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.24);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.26);
    });
  }

  public playBank(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + i * 0.07);
      g.gain.linearRampToValueAtTime(0.16, t + i * 0.07 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.65);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.68);
    });
  }

  public playSink(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.playCannon(1.0);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.75);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.85);
  }

  public playThunder(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const buf = this.ensureNoiseBuffer();
    if (!buf) return;
    const t = this.ctx.currentTime;

    // Subtle lightning crackle transient
    const crackle = this.ctx.createBufferSource();
    crackle.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950 + Math.random() * 450, t);
    bp.Q.value = 1.3;
    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(0.18, t);
    cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    crackle.connect(bp);
    bp.connect(cGain);
    cGain.connect(this.masterGain);
    crackle.start(t);
    crackle.stop(t + 0.15);

    // Deep low-frequency rumble (1.4s decay)
    const rumble = this.ctx.createBufferSource();
    rumble.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, t);
    lp.frequency.exponentialRampToValueAtTime(55, t + 1.38);
    lp.Q.value = 0.9;
    const rGain = this.ctx.createGain();
    rGain.gain.setValueAtTime(0.001, t);
    rGain.gain.linearRampToValueAtTime(0.52, t + 0.06);
    rGain.gain.exponentialRampToValueAtTime(0.001, t + 1.42);
    rumble.connect(lp);
    lp.connect(rGain);
    rGain.connect(this.masterGain);
    rumble.start(t);
    rumble.stop(t + 1.46);
  }

  public playBossHorn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;

    const saw = this.ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(110, t);
    saw.frequency.setValueAtTime(110, t + 0.25);
    saw.frequency.exponentialRampToValueAtTime(98, t + 1.05);

    const tri = this.ctx.createOscillator();
    tri.type = 'triangle';
    tri.frequency.setValueAtTime(110.7, t);
    tri.frequency.setValueAtTime(110.7, t + 0.25);
    tri.frequency.exponentialRampToValueAtTime(98.4, t + 1.05);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 3.0;
    filter.frequency.setValueAtTime(220, t);
    filter.frequency.linearRampToValueAtTime(500, t + 0.18);
    filter.frequency.exponentialRampToValueAtTime(185, t + 1.1);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.14);
    g.gain.setValueAtTime(0.24, t + 0.7);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);

    saw.connect(filter);
    tri.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);

    saw.start(t);
    tri.start(t);
    saw.stop(t + 1.12);
    tri.stop(t + 1.12);
  }

  public playRelicChime(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66]; // D5 -> F#5 -> A5 -> D6

    // Gentle 2-tap delay shimmer
    const delay1 = this.ctx.createDelay(0.5);
    delay1.delayTime.value = 0.16;
    const delay2 = this.ctx.createDelay(0.6);
    delay2.delayTime.value = 0.19;
    const delayLp = this.ctx.createBiquadFilter();
    delayLp.type = 'lowpass';
    delayLp.frequency.value = 2600;
    const wet1 = this.ctx.createGain();
    wet1.gain.value = 0.3;
    const wet2 = this.ctx.createGain();
    wet2.gain.value = 0.14;

    delay1.connect(delayLp);
    delayLp.connect(wet1);
    wet1.connect(this.masterGain);
    delayLp.connect(delay2);
    delay2.connect(wet2);
    wet2.connect(this.masterGain);

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + i * 0.085;

      const sine = this.ctx.createOscillator();
      sine.type = 'sine';
      sine.frequency.value = freq;

      const tri = this.ctx.createOscillator();
      tri.type = 'triangle';
      tri.frequency.value = freq;

      const sineGain = this.ctx.createGain();
      sineGain.gain.setValueAtTime(0.001, start);
      sineGain.gain.linearRampToValueAtTime(0.15, start + 0.015);
      sineGain.gain.exponentialRampToValueAtTime(0.001, start + 0.56);

      const triGain = this.ctx.createGain();
      triGain.gain.setValueAtTime(0.001, start);
      triGain.gain.linearRampToValueAtTime(0.065, start + 0.015);
      triGain.gain.exponentialRampToValueAtTime(0.001, start + 0.48);

      sine.connect(sineGain);
      tri.connect(triGain);
      sineGain.connect(this.masterGain);
      triGain.connect(this.masterGain);
      sineGain.connect(delay1);
      triGain.connect(delay1);

      sine.start(start);
      tri.start(start);
      sine.stop(start + 0.58);
      tri.stop(start + 0.5);
    });
  }

  public playAutoSail(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const bells = [
      { freq: 880.0, offset: 0, dur: 0.34 }, // A5
      { freq: 1318.51, offset: 0.11, dur: 0.42 }, // E6
    ];

    bells.forEach(({ freq, offset, dur }) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + offset;

      const body = this.ctx.createOscillator();
      body.type = 'triangle';
      body.frequency.value = freq;

      const shimmer = this.ctx.createOscillator();
      shimmer.type = 'sine';
      shimmer.frequency.value = freq * 2;

      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.001, start);
      bGain.gain.linearRampToValueAtTime(0.16, start + 0.008);
      bGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.001, start);
      sGain.gain.linearRampToValueAtTime(0.06, start + 0.006);
      sGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.55);

      body.connect(bGain);
      shimmer.connect(sGain);
      bGain.connect(this.masterGain);
      sGain.connect(this.masterGain);

      body.start(start);
      shimmer.start(start);
      body.stop(start + dur + 0.02);
      shimmer.stop(start + dur * 0.58);
    });
  }

  public playTavernToast(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const noiseBuf = this.ensureNoiseBuffer();

    // 1. Warm woody tankard clink pair (two mugs meeting in a toast)
    const clinks = [
      { offset: 0, bodyFreq: 255, ringFreq: 1380 },
      { offset: 0.075, bodyFreq: 295, ringFreq: 1560 },
    ];
    clinks.forEach(({ offset, bodyFreq, ringFreq }) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + offset;

      // Warm oak mug thump
      const woodOsc = this.ctx.createOscillator();
      woodOsc.type = 'triangle';
      woodOsc.frequency.setValueAtTime(bodyFreq, start);
      woodOsc.frequency.exponentialRampToValueAtTime(bodyFreq * 0.55, start + 0.065);
      const woodGain = this.ctx.createGain();
      woodGain.gain.setValueAtTime(0.001, start);
      woodGain.gain.linearRampToValueAtTime(0.22, start + 0.004);
      woodGain.gain.exponentialRampToValueAtTime(0.001, start + 0.075);
      woodOsc.connect(woodGain);
      woodGain.connect(this.masterGain);
      woodOsc.start(start);
      woodOsc.stop(start + 0.085);

      // Subtle rim clink overtone
      const rimOsc = this.ctx.createOscillator();
      rimOsc.type = 'sine';
      rimOsc.frequency.setValueAtTime(ringFreq, start);
      const rimGain = this.ctx.createGain();
      rimGain.gain.setValueAtTime(0.001, start);
      rimGain.gain.linearRampToValueAtTime(0.085, start + 0.003);
      rimGain.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
      rimOsc.connect(rimGain);
      rimGain.connect(this.masterGain);
      rimOsc.start(start);
      rimOsc.stop(start + 0.07);

      // Short wooden tap transient
      if (noiseBuf) {
        const tap = this.ctx.createBufferSource();
        tap.buffer = noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(880 + offset * 900, start);
        bp.Q.value = 3.2;
        const tapGain = this.ctx.createGain();
        tapGain.gain.setValueAtTime(0.14, start);
        tapGain.gain.exponentialRampToValueAtTime(0.001, start + 0.032);
        tap.connect(bp);
        bp.connect(tapGain);
        tapGain.connect(this.masterGain);
        tap.start(start);
        tap.stop(start + 0.04);
      }
    });

    // 2. Cheerful pentatonic major triad chime (C5 -> E5 -> G5 -> C6)
    const chimeNotes = [523.25, 659.25, 783.99, 1046.5];
    chimeNotes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + 0.13 + i * 0.068;
      const dur = i === chimeNotes.length - 1 ? 0.54 : 0.36;

      const warmTri = this.ctx.createOscillator();
      warmTri.type = 'triangle';
      warmTri.frequency.value = freq;

      const brightSine = this.ctx.createOscillator();
      brightSine.type = 'sine';
      brightSine.frequency.value = freq * 2;

      const triGain = this.ctx.createGain();
      triGain.gain.setValueAtTime(0.001, start);
      triGain.gain.linearRampToValueAtTime(0.14, start + 0.012);
      triGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const sineGain = this.ctx.createGain();
      sineGain.gain.setValueAtTime(0.001, start);
      sineGain.gain.linearRampToValueAtTime(0.045, start + 0.01);
      sineGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.65);

      warmTri.connect(triGain);
      brightSine.connect(sineGain);
      triGain.connect(this.masterGain);
      sineGain.connect(this.masterGain);

      warmTri.start(start);
      brightSine.start(start);
      warmTri.stop(start + dur + 0.02);
      brightSine.stop(start + dur * 0.68);
    });
  }

  public playDiscoveryFanfare(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;

    // 1. Warm triumphant brass-like swell (C4 + G4 fifth)
    const brassNotes = [
      { freq: 261.63, gain: 0.068 }, // C4
      { freq: 392.0, gain: 0.055 }, // G4
    ];
    const brassFilter = this.ctx.createBiquadFilter();
    brassFilter.type = 'lowpass';
    brassFilter.Q.value = 1.6;
    brassFilter.frequency.setValueAtTime(300, t);
    brassFilter.frequency.linearRampToValueAtTime(1180, t + 0.34);
    brassFilter.frequency.exponentialRampToValueAtTime(480, t + 1.48);

    const brassBus = this.ctx.createGain();
    brassBus.gain.setValueAtTime(0.001, t);
    brassBus.gain.linearRampToValueAtTime(1.0, t + 0.24);
    brassBus.gain.setValueAtTime(0.9, t + 0.65);
    brassBus.gain.exponentialRampToValueAtTime(0.001, t + 1.5);

    brassFilter.connect(brassBus);
    brassBus.connect(this.masterGain);

    brassNotes.forEach(({ freq, gain }) => {
      if (!this.ctx) return;
      const saw = this.ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.value = freq;

      const tri = this.ctx.createOscillator();
      tri.type = 'triangle';
      tri.frequency.value = freq * 1.003; // subtle warm chorus detune

      const voiceGain = this.ctx.createGain();
      voiceGain.gain.value = gain;

      saw.connect(voiceGain);
      tri.connect(voiceGain);
      voiceGain.connect(brassFilter);

      saw.start(t);
      tri.start(t);
      saw.stop(t + 1.54);
      tri.stop(t + 1.54);
    });

    // 2. Shimmering harp-like ascending pentatonic arpeggio (C5 -> D5 -> E5 -> G5 -> A5 -> C6 -> E6)
    const harpNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51];

    const delay1 = this.ctx.createDelay(0.5);
    delay1.delayTime.value = 0.15;
    const delay2 = this.ctx.createDelay(0.5);
    delay2.delayTime.value = 0.18;
    const shimmerLp = this.ctx.createBiquadFilter();
    shimmerLp.type = 'lowpass';
    shimmerLp.frequency.value = 2900;
    const wet1 = this.ctx.createGain();
    wet1.gain.value = 0.24;
    const wet2 = this.ctx.createGain();
    wet2.gain.value = 0.11;

    delay1.connect(shimmerLp);
    shimmerLp.connect(wet1);
    wet1.connect(this.masterGain);
    shimmerLp.connect(delay2);
    delay2.connect(wet2);
    wet2.connect(this.masterGain);

    harpNotes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + 0.03 + i * 0.075;
      const isCrown = i >= harpNotes.length - 2;
      const dur = isCrown ? 0.92 : 0.62;

      // Plucked string body (triangle) + airy harmonic overtone (sine 2x)
      const bodyOsc = this.ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.value = freq;

      const overtoneOsc = this.ctx.createOscillator();
      overtoneOsc.type = 'sine';
      overtoneOsc.frequency.value = freq * 2;

      const pluckFilter = this.ctx.createBiquadFilter();
      pluckFilter.type = 'lowpass';
      pluckFilter.frequency.setValueAtTime(Math.min(6000, freq * 4.5), start);
      pluckFilter.frequency.exponentialRampToValueAtTime(Math.max(900, freq * 1.4), start + dur * 0.75);

      const bodyGain = this.ctx.createGain();
      bodyGain.gain.setValueAtTime(0.001, start);
      bodyGain.gain.linearRampToValueAtTime(isCrown ? 0.145 : 0.125, start + 0.01);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.001, start);
      overtoneGain.gain.linearRampToValueAtTime(0.048, start + 0.008);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.55);

      bodyOsc.connect(pluckFilter);
      pluckFilter.connect(bodyGain);
      overtoneOsc.connect(overtoneGain);

      bodyGain.connect(this.masterGain);
      overtoneGain.connect(this.masterGain);
      bodyGain.connect(delay1);
      overtoneGain.connect(delay1);

      bodyOsc.start(start);
      overtoneOsc.start(start);
      bodyOsc.stop(start + dur + 0.03);
      overtoneOsc.stop(start + dur * 0.58);
    });
  }

  public playOfficerRecruit(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const noiseBuf = this.ensureNoiseBuffer();

    // 1. Resonant ceremonial bronze gong shimmer
    if (noiseBuf) {
      const mallet = this.ctx.createBufferSource();
      mallet.buffer = noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(540, t);
      bp.Q.value = 2.0;
      const mGain = this.ctx.createGain();
      mGain.gain.setValueAtTime(0.001, t);
      mGain.gain.linearRampToValueAtTime(0.16, t + 0.008);
      mGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      mallet.connect(bp);
      bp.connect(mGain);
      mGain.connect(this.masterGain);
      mallet.start(t);
      mallet.stop(t + 0.1);
    }

    const gongPartials: { freq: number; type: OscillatorType; peak: number; dur: number }[] = [
      { freq: 130.81, type: 'sine', peak: 0.2, dur: 1.75 },     // C3 deep bronze body
      { freq: 196.0, type: 'triangle', peak: 0.11, dur: 1.55 }, // G3 fifth resonance
      { freq: 298.5, type: 'sine', peak: 0.075, dur: 1.35 },    // inharmonic bronze partial
      { freq: 468.0, type: 'sine', peak: 0.045, dur: 1.1 },     // warm shimmer partial
      { freq: 692.0, type: 'sine', peak: 0.025, dur: 0.85 },    // high bell sheen
    ];

    const gongShimmerLfo = this.ctx.createOscillator();
    gongShimmerLfo.frequency.value = 4.2;
    const gongShimmerDepth = this.ctx.createGain();
    gongShimmerDepth.gain.value = 2.4;
    gongShimmerLfo.connect(gongShimmerDepth);
    gongShimmerLfo.start(t);
    gongShimmerLfo.stop(t + 1.8);

    gongPartials.forEach(({ freq, type, peak, dur }) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * 1.015, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
      gongShimmerDepth.connect(osc.frequency);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });

    // 2. Bold ascending 3-note brass horn call (G4 -> C5 -> E5)
    const hornDelay = this.ctx.createDelay(0.5);
    hornDelay.delayTime.value = 0.14;
    const hornDelayLp = this.ctx.createBiquadFilter();
    hornDelayLp.type = 'lowpass';
    hornDelayLp.frequency.value = 1850;
    const hornWet = this.ctx.createGain();
    hornWet.gain.value = 0.22;
    hornDelay.connect(hornDelayLp);
    hornDelayLp.connect(hornWet);
    hornWet.connect(this.masterGain);

    const hornNotes = [
      { freq: 392.0, offset: 0.14, dur: 0.26, peak: 0.14 },  // G4
      { freq: 523.25, offset: 0.34, dur: 0.28, peak: 0.155 }, // C5
      { freq: 659.25, offset: 0.56, dur: 0.86, peak: 0.175 }, // E5
    ];

    hornNotes.forEach(({ freq, offset, dur, peak }) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + offset;

      const saw = this.ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq * 0.985, start);
      saw.frequency.linearRampToValueAtTime(freq, start + 0.035);

      const tri = this.ctx.createOscillator();
      tri.type = 'triangle';
      tri.frequency.setValueAtTime(freq * 1.004, start);

      const brassFilter = this.ctx.createBiquadFilter();
      brassFilter.type = 'lowpass';
      brassFilter.Q.value = 1.9;
      brassFilter.frequency.setValueAtTime(420, start);
      brassFilter.frequency.linearRampToValueAtTime(Math.min(2600, freq * 3.6), start + 0.075);
      brassFilter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 1.65), start + dur);

      const noteGain = this.ctx.createGain();
      noteGain.gain.setValueAtTime(0.001, start);
      noteGain.gain.linearRampToValueAtTime(peak, start + 0.045);
      noteGain.gain.setValueAtTime(peak * 0.86, start + dur * 0.55);
      noteGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      saw.connect(brassFilter);
      tri.connect(brassFilter);
      brassFilter.connect(noteGain);
      noteGain.connect(this.masterGain);
      noteGain.connect(hornDelay);

      saw.start(start);
      tri.start(start);
      saw.stop(start + dur + 0.03);
      tri.stop(start + dur + 0.03);
    });
  }

  public playInvestChime(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const noiseBuf = this.ensureNoiseBuffer();

    // 1. Crisp wooden seal-stamp thump
    const stampOsc = this.ctx.createOscillator();
    stampOsc.type = 'triangle';
    stampOsc.frequency.setValueAtTime(168, t);
    stampOsc.frequency.exponentialRampToValueAtTime(62, t + 0.09);

    const stampGain = this.ctx.createGain();
    stampGain.gain.setValueAtTime(0.001, t);
    stampGain.gain.linearRampToValueAtTime(0.24, t + 0.004);
    stampGain.gain.exponentialRampToValueAtTime(0.001, t + 0.105);

    stampOsc.connect(stampGain);
    stampGain.connect(this.masterGain);
    stampOsc.start(t);
    stampOsc.stop(t + 0.115);

    // Subtle lacquer/brass seal strike snap
    const snapOsc = this.ctx.createOscillator();
    snapOsc.type = 'sine';
    snapOsc.frequency.setValueAtTime(920, t);
    snapOsc.frequency.exponentialRampToValueAtTime(640, t + 0.045);

    const snapGain = this.ctx.createGain();
    snapGain.gain.setValueAtTime(0.001, t);
    snapGain.gain.linearRampToValueAtTime(0.065, t + 0.002);
    snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

    snapOsc.connect(snapGain);
    snapGain.connect(this.masterGain);
    snapOsc.start(t);
    snapOsc.stop(t + 0.065);

    if (noiseBuf) {
      const tap = this.ctx.createBufferSource();
      tap.buffer = noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1060, t);
      bp.Q.value = 2.2;
      const tapGain = this.ctx.createGain();
      tapGain.gain.setValueAtTime(0.16, t);
      tapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      tap.connect(bp);
      bp.connect(tapGain);
      tapGain.connect(this.masterGain);
      tap.start(t);
      tap.stop(t + 0.048);
    }

    // 2. Sparkling cascading gold-coin arpeggio (E5 -> G#5 -> B5 -> E6)
    const coinNotes = [659.25, 830.61, 987.77, 1318.51];

    const delay1 = this.ctx.createDelay(0.4);
    delay1.delayTime.value = 0.12;
    const delay2 = this.ctx.createDelay(0.5);
    delay2.delayTime.value = 0.16;
    const shimmerLp = this.ctx.createBiquadFilter();
    shimmerLp.type = 'lowpass';
    shimmerLp.frequency.value = 3800;
    const wet1 = this.ctx.createGain();
    wet1.gain.value = 0.2;
    const wet2 = this.ctx.createGain();
    wet2.gain.value = 0.09;

    delay1.connect(shimmerLp);
    shimmerLp.connect(wet1);
    wet1.connect(this.masterGain);
    shimmerLp.connect(delay2);
    delay2.connect(wet2);
    wet2.connect(this.masterGain);

    coinNotes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + 0.075 + i * 0.068;
      const isCrown = i === coinNotes.length - 1;
      const dur = isCrown ? 0.58 : 0.36;

      // Metallic chime body (triangle) + bright octave shimmer (sine 2x) + crisp coin clink partial (sine 3.01x)
      const bodyOsc = this.ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.value = freq;

      const overtoneOsc = this.ctx.createOscillator();
      overtoneOsc.type = 'sine';
      overtoneOsc.frequency.value = freq * 2;

      const clinkOsc = this.ctx.createOscillator();
      clinkOsc.type = 'sine';
      clinkOsc.frequency.value = freq * 3.01;

      const bodyGain = this.ctx.createGain();
      bodyGain.gain.setValueAtTime(0.001, start);
      bodyGain.gain.linearRampToValueAtTime(isCrown ? 0.145 : 0.125, start + 0.006);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.001, start);
      overtoneGain.gain.linearRampToValueAtTime(isCrown ? 0.085 : 0.07, start + 0.004);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.72);

      const clinkGain = this.ctx.createGain();
      clinkGain.gain.setValueAtTime(0.001, start);
      clinkGain.gain.linearRampToValueAtTime(0.028, start + 0.003);
      clinkGain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);

      bodyOsc.connect(bodyGain);
      overtoneOsc.connect(overtoneGain);
      clinkOsc.connect(clinkGain);

      bodyGain.connect(this.masterGain);
      overtoneGain.connect(this.masterGain);
      clinkGain.connect(this.masterGain);

      bodyGain.connect(delay1);
      overtoneGain.connect(delay1);

      bodyOsc.start(start);
      overtoneOsc.start(start);
      clinkOsc.start(start);
      bodyOsc.stop(start + dur + 0.03);
      overtoneOsc.stop(start + dur * 0.75);
      clinkOsc.stop(start + 0.12);
    });
  }

  public playTreasureFound(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const noiseBuf = this.ensureNoiseBuffer();

    // 1. Rich wooden chest-latch pop (brass clasp snap + oak lid thump)
    const claspOsc = this.ctx.createOscillator();
    claspOsc.type = 'sine';
    claspOsc.frequency.setValueAtTime(1180, t);
    claspOsc.frequency.exponentialRampToValueAtTime(420, t + 0.048);

    const claspGain = this.ctx.createGain();
    claspGain.gain.setValueAtTime(0.001, t);
    claspGain.gain.linearRampToValueAtTime(0.11, t + 0.003);
    claspGain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

    claspOsc.connect(claspGain);
    claspGain.connect(this.masterGain);
    claspOsc.start(t);
    claspOsc.stop(t + 0.06);

    const chestWoodOsc = this.ctx.createOscillator();
    chestWoodOsc.type = 'triangle';
    chestWoodOsc.frequency.setValueAtTime(155, t + 0.012);
    chestWoodOsc.frequency.exponentialRampToValueAtTime(64, t + 0.105);

    const chestWoodGain = this.ctx.createGain();
    chestWoodGain.gain.setValueAtTime(0.001, t + 0.012);
    chestWoodGain.gain.linearRampToValueAtTime(0.24, t + 0.018);
    chestWoodGain.gain.exponentialRampToValueAtTime(0.001, t + 0.115);

    chestWoodOsc.connect(chestWoodGain);
    chestWoodGain.connect(this.masterGain);
    chestWoodOsc.start(t + 0.012);
    chestWoodOsc.stop(t + 0.125);

    if (noiseBuf) {
      const popNoise = this.ctx.createBufferSource();
      popNoise.buffer = noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(980, t);
      bp.Q.value = 2.4;
      const popGain = this.ctx.createGain();
      popGain.gain.setValueAtTime(0.18, t);
      popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
      popNoise.connect(bp);
      bp.connect(popGain);
      popGain.connect(this.masterGain);
      popNoise.start(t);
      popNoise.stop(t + 0.055);
    }

    // 2. Warm resonant bass swell (C3 + G3 + C4 lush pad)
    const bassFilter = this.ctx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.Q.value = 1.4;
    bassFilter.frequency.setValueAtTime(220, t + 0.04);
    bassFilter.frequency.linearRampToValueAtTime(940, t + 0.36);
    bassFilter.frequency.exponentialRampToValueAtTime(340, t + 1.45);

    const bassBus = this.ctx.createGain();
    bassBus.gain.setValueAtTime(0.001, t + 0.04);
    bassBus.gain.linearRampToValueAtTime(1.0, t + 0.24);
    bassBus.gain.setValueAtTime(0.86, t + 0.65);
    bassBus.gain.exponentialRampToValueAtTime(0.001, t + 1.48);

    bassFilter.connect(bassBus);
    bassBus.connect(this.masterGain);

    const bassVoices: { freq: number; type: OscillatorType; peak: number }[] = [
      { freq: 130.81, type: 'triangle', peak: 0.14 }, // C3 fundamental
      { freq: 196.0, type: 'triangle', peak: 0.085 }, // G3 fifth
      { freq: 261.63, type: 'sawtooth', peak: 0.045 }, // C4 warm upper harmonic
    ];
    bassVoices.forEach(({ freq, type, peak }) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const vGain = this.ctx.createGain();
      vGain.gain.value = peak;
      osc.connect(vGain);
      vGain.connect(bassFilter);
      osc.start(t + 0.04);
      osc.stop(t + 1.52);
    });

    // 3. Jubilant rapid golden chime glissando (C5 -> E5 -> G5 -> B5 -> C6 -> E6 -> G6)
    const chimeNotes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];

    const delay1 = this.ctx.createDelay(0.45);
    delay1.delayTime.value = 0.13;
    const delay2 = this.ctx.createDelay(0.5);
    delay2.delayTime.value = 0.17;
    const shimmerLp = this.ctx.createBiquadFilter();
    shimmerLp.type = 'lowpass';
    shimmerLp.frequency.value = 3600;
    const wet1 = this.ctx.createGain();
    wet1.gain.value = 0.22;
    const wet2 = this.ctx.createGain();
    wet2.gain.value = 0.1;

    delay1.connect(shimmerLp);
    shimmerLp.connect(wet1);
    wet1.connect(this.masterGain);
    shimmerLp.connect(delay2);
    delay2.connect(wet2);
    wet2.connect(this.masterGain);

    chimeNotes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + 0.08 + i * 0.052;
      const isCrown = i === chimeNotes.length - 1;
      const dur = isCrown ? 0.88 : 0.44;

      const bodyOsc = this.ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.value = freq;

      const chimeOsc = this.ctx.createOscillator();
      chimeOsc.type = 'sine';
      chimeOsc.frequency.value = freq * 2;

      const sparkleOsc = this.ctx.createOscillator();
      sparkleOsc.type = 'sine';
      sparkleOsc.frequency.value = freq * 3;

      const bodyGain = this.ctx.createGain();
      bodyGain.gain.setValueAtTime(0.001, start);
      bodyGain.gain.linearRampToValueAtTime(isCrown ? 0.145 : 0.115, start + 0.007);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const chimeGain = this.ctx.createGain();
      chimeGain.gain.setValueAtTime(0.001, start);
      chimeGain.gain.linearRampToValueAtTime(isCrown ? 0.078 : 0.055, start + 0.005);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.72);

      const sparkleGain = this.ctx.createGain();
      sparkleGain.gain.setValueAtTime(0.001, start);
      sparkleGain.gain.linearRampToValueAtTime(0.022, start + 0.003);
      sparkleGain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);

      bodyOsc.connect(bodyGain);
      chimeOsc.connect(chimeGain);
      sparkleOsc.connect(sparkleGain);

      bodyGain.connect(this.masterGain);
      chimeGain.connect(this.masterGain);
      sparkleGain.connect(this.masterGain);

      bodyGain.connect(delay1);
      chimeGain.connect(delay1);

      bodyOsc.start(start);
      chimeOsc.start(start);
      sparkleOsc.start(start);
      bodyOsc.stop(start + dur + 0.03);
      chimeOsc.stop(start + dur * 0.75);
      sparkleOsc.stop(start + 0.12);
    });
  }

  public playBoardingClash(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const noiseBuf = this.ensureNoiseBuffer();

    // 1. Metallic crossed-swords clangs (staggered pair of ringing steel impacts)
    const clashes = [
      {
        offset: 0,
        partials: [1380, 2140, 3190, 4420],
        scrapeFreq: 2700,
        peak: 0.14,
        dur: 0.36,
      },
      {
        offset: 0.085,
        partials: [1540, 2390, 3520, 4880],
        scrapeFreq: 3100,
        peak: 0.155,
        dur: 0.44,
      },
    ];

    clashes.forEach(({ offset, partials, scrapeFreq, peak, dur }) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + offset;

      // Steel-on-steel scrape transient
      if (noiseBuf) {
        const scrape = this.ctx.createBufferSource();
        scrape.buffer = noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(scrapeFreq, start);
        bp.frequency.exponentialRampToValueAtTime(scrapeFreq * 0.62, start + 0.09);
        bp.Q.value = 4.2;

        const sGain = this.ctx.createGain();
        sGain.gain.setValueAtTime(0.001, start);
        sGain.gain.linearRampToValueAtTime(0.2, start + 0.004);
        sGain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);

        scrape.connect(bp);
        bp.connect(sGain);
        sGain.connect(this.masterGain);
        scrape.start(start);
        scrape.stop(start + 0.12);
      }

      // Inharmonic ringing steel blade partials
      partials.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq * 1.02, start);
        osc.frequency.exponentialRampToValueAtTime(freq, start + 0.035);

        const g = this.ctx.createGain();
        const partialPeak = peak / (1 + idx * 0.65);
        const partialDur = dur * (1 - idx * 0.14);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(partialPeak, start + 0.003);
        g.gain.exponentialRampToValueAtTime(0.001, start + partialDur);

        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(start);
        osc.stop(start + partialDur + 0.02);
      });
    });

    // 2. Commanding naval war-horn blast (D3 + A3 fifth brass swell)
    const hornStart = t + 0.09;
    const hornDur = 0.88;
    const hornDelay = this.ctx.createDelay(0.4);
    hornDelay.delayTime.value = 0.12;
    const hornDelayLp = this.ctx.createBiquadFilter();
    hornDelayLp.type = 'lowpass';
    hornDelayLp.frequency.value = 1450;
    const hornWet = this.ctx.createGain();
    hornWet.gain.value = 0.2;
    hornDelay.connect(hornDelayLp);
    hornDelayLp.connect(hornWet);
    hornWet.connect(this.masterGain);

    const hornFilter = this.ctx.createBiquadFilter();
    hornFilter.type = 'lowpass';
    hornFilter.Q.value = 2.4;
    hornFilter.frequency.setValueAtTime(280, hornStart);
    hornFilter.frequency.linearRampToValueAtTime(1180, hornStart + 0.14);
    hornFilter.frequency.exponentialRampToValueAtTime(360, hornStart + hornDur);

    const hornBus = this.ctx.createGain();
    hornBus.gain.setValueAtTime(0.001, hornStart);
    hornBus.gain.linearRampToValueAtTime(0.24, hornStart + 0.075);
    hornBus.gain.setValueAtTime(0.22, hornStart + hornDur * 0.55);
    hornBus.gain.exponentialRampToValueAtTime(0.001, hornStart + hornDur);

    hornFilter.connect(hornBus);
    hornBus.connect(this.masterGain);
    hornBus.connect(hornDelay);

    const hornVoices: { freq: number; type: OscillatorType; gain: number }[] = [
      { freq: 146.83, type: 'sawtooth', gain: 0.52 }, // D3
      { freq: 147.6, type: 'triangle', gain: 0.42 },  // D3 detuned body
      { freq: 220.0, type: 'sawtooth', gain: 0.34 },  // A3 fifth power
    ];

    hornVoices.forEach(({ freq, type, gain }) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * 0.93, hornStart);
      osc.frequency.linearRampToValueAtTime(freq, hornStart + 0.065);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, hornStart + hornDur);

      const vGain = this.ctx.createGain();
      vGain.gain.value = gain;
      osc.connect(vGain);
      vGain.connect(hornFilter);
      osc.start(hornStart);
      osc.stop(hornStart + hornDur + 0.03);
    });
  }

  public playPortCapture(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const noiseBuf = this.ensureNoiseBuffer();

    // 1. Triumphant booming twin cannon salute
    const saluteOffsets = [0, 0.21];
    saluteOffsets.forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + offset;
      const scale = idx === 0 ? 0.78 : 0.92;

      const boom = this.ctx.createOscillator();
      boom.type = 'triangle';
      boom.frequency.setValueAtTime(114 - idx * 8, start);
      boom.frequency.exponentialRampToValueAtTime(32, start + 0.4);

      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.001, start);
      bGain.gain.linearRampToValueAtTime(0.38 * scale, start + 0.008);
      bGain.gain.exponentialRampToValueAtTime(0.001, start + 0.44);

      boom.connect(bGain);
      bGain.connect(this.masterGain);
      boom.start(start);
      boom.stop(start + 0.46);

      if (noiseBuf) {
        const roar = this.ctx.createBufferSource();
        roar.buffer = noiseBuf;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(980, start);
        lp.frequency.exponentialRampToValueAtTime(140, start + 0.56);

        const rGain = this.ctx.createGain();
        rGain.gain.setValueAtTime(0.001, start);
        rGain.gain.linearRampToValueAtTime(0.34 * scale, start + 0.012);
        rGain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);

        roar.connect(lp);
        lp.connect(rGain);
        rGain.connect(this.masterGain);
        roar.start(start);
        roar.stop(start + 0.63);
      }
    });

    // 2. Royal brass fanfare (G4 -> C5 -> E5 -> G5 with victorious C-major crown)
    const fanfareDelay = this.ctx.createDelay(0.5);
    fanfareDelay.delayTime.value = 0.145;
    const fanfareDelayLp = this.ctx.createBiquadFilter();
    fanfareDelayLp.type = 'lowpass';
    fanfareDelayLp.frequency.value = 2300;
    const fanfareWet = this.ctx.createGain();
    fanfareWet.gain.value = 0.22;
    fanfareDelay.connect(fanfareDelayLp);
    fanfareDelayLp.connect(fanfareWet);
    fanfareWet.connect(this.masterGain);

    const fanfareNotes = [
      { freq: 392.0, offset: 0.28, dur: 0.22, peak: 0.13 },   // G4
      { freq: 523.25, offset: 0.45, dur: 0.22, peak: 0.14 },  // C5
      { freq: 659.25, offset: 0.62, dur: 0.26, peak: 0.15 },  // E5
      { freq: 783.99, offset: 0.82, dur: 1.08, peak: 0.165 }, // G5 crown
    ];

    fanfareNotes.forEach(({ freq, offset, dur, peak }) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + offset;

      const saw = this.ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq * 0.985, start);
      saw.frequency.linearRampToValueAtTime(freq, start + 0.03);

      const tri = this.ctx.createOscillator();
      tri.type = 'triangle';
      tri.frequency.setValueAtTime(freq * 1.003, start);

      const brassLp = this.ctx.createBiquadFilter();
      brassLp.type = 'lowpass';
      brassLp.Q.value = 1.8;
      brassLp.frequency.setValueAtTime(480, start);
      brassLp.frequency.linearRampToValueAtTime(Math.min(2800, freq * 3.5), start + 0.065);
      brassLp.frequency.exponentialRampToValueAtTime(Math.max(820, freq * 1.7), start + dur);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, start);
      nGain.gain.linearRampToValueAtTime(peak, start + 0.032);
      nGain.gain.setValueAtTime(peak * 0.86, start + dur * 0.58);
      nGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      saw.connect(brassLp);
      tri.connect(brassLp);
      brassLp.connect(nGain);
      nGain.connect(this.masterGain);
      nGain.connect(fanfareDelay);

      saw.start(start);
      tri.start(start);
      saw.stop(start + dur + 0.03);
      tri.stop(start + dur + 0.03);
    });

    // Supporting royal chord harmony on the final crown (C5 + E5 + bright G6 bell shimmer)
    const crownStart = t + 0.82;
    const crownHarmonies = [
      { freq: 523.25, type: 'triangle' as OscillatorType, peak: 0.095, dur: 1.04 },
      { freq: 659.25, type: 'triangle' as OscillatorType, peak: 0.085, dur: 1.04 },
      { freq: 1567.98, type: 'sine' as OscillatorType, peak: 0.055, dur: 0.72 },
    ];
    crownHarmonies.forEach(({ freq, type, peak, dur }) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, crownStart);
      g.gain.linearRampToValueAtTime(peak, crownStart + 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, crownStart + dur);
      osc.connect(g);
      g.connect(this.masterGain);
      g.connect(fanfareDelay);
      osc.start(crownStart);
      osc.stop(crownStart + dur + 0.03);
    });
  }

  public playBountyClaimed(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const noiseBuf = this.ensureNoiseBuffer();

    // 1. Dramatic accelerating victory drum roll leading into a heavy war-drum slam
    const rollOffsets = [0, 0.075, 0.14, 0.195, 0.24, 0.28, 0.32];
    rollOffsets.forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + offset;
      const isFinalSlam = idx === rollOffsets.length - 1;
      const hitScale = isFinalSlam ? 1.0 : 0.42 + idx * 0.08;

      const drumOsc = this.ctx.createOscillator();
      drumOsc.type = 'triangle';
      drumOsc.frequency.setValueAtTime(isFinalSlam ? 148 : 130 + idx * 6, start);
      drumOsc.frequency.exponentialRampToValueAtTime(isFinalSlam ? 46 : 64, start + (isFinalSlam ? 0.34 : 0.095));

      const drumGain = this.ctx.createGain();
      drumGain.gain.setValueAtTime(0.001, start);
      drumGain.gain.linearRampToValueAtTime(0.28 * hitScale, start + 0.006);
      drumGain.gain.exponentialRampToValueAtTime(0.001, start + (isFinalSlam ? 0.38 : 0.11));

      drumOsc.connect(drumGain);
      drumGain.connect(this.masterGain);
      drumOsc.start(start);
      drumOsc.stop(start + (isFinalSlam ? 0.4 : 0.12));

      if (noiseBuf) {
        const snare = this.ctx.createBufferSource();
        snare.buffer = noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isFinalSlam ? 920 : 1280 + idx * 70, start);
        bp.Q.value = isFinalSlam ? 1.3 : 2.1;

        const sGain = this.ctx.createGain();
        sGain.gain.setValueAtTime(0.001, start);
        sGain.gain.linearRampToValueAtTime((isFinalSlam ? 0.28 : 0.14) * hitScale, start + 0.004);
        sGain.gain.exponentialRampToValueAtTime(0.001, start + (isFinalSlam ? 0.24 : 0.075));

        snare.connect(bp);
        bp.connect(sGain);
        sGain.connect(this.masterGain);
        snare.start(start);
        snare.stop(start + (isFinalSlam ? 0.26 : 0.085));
      }
    });

    // 2. Bright triumphant brass chord (D4 -> A4 -> D5 -> F#5 -> A5) with golden chime shimmer
    const chordDelay = this.ctx.createDelay(0.5);
    chordDelay.delayTime.value = 0.135;
    const delayLp = this.ctx.createBiquadFilter();
    delayLp.type = 'lowpass';
    delayLp.frequency.value = 2600;
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.22;
    chordDelay.connect(delayLp);
    delayLp.connect(wetGain);
    wetGain.connect(this.masterGain);

    const fanfareStart = t + 0.31;
    const brassChord: { freq: number; delay: number; dur: number; peak: number }[] = [
      { freq: 293.66, delay: 0.0, dur: 1.05, peak: 0.115 },   // D4 root
      { freq: 440.0, delay: 0.03, dur: 1.02, peak: 0.105 },   // A4 fifth
      { freq: 587.33, delay: 0.06, dur: 1.05, peak: 0.12 },   // D5 octave
      { freq: 739.99, delay: 0.095, dur: 1.08, peak: 0.11 },  // F#5 bright major third
      { freq: 880.0, delay: 0.14, dur: 1.12, peak: 0.125 },   // A5 crown
    ];

    brassChord.forEach(({ freq, delay, dur, peak }) => {
      if (!this.ctx || !this.masterGain) return;
      const start = fanfareStart + delay;

      const saw = this.ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(freq * 0.99, start);
      saw.frequency.linearRampToValueAtTime(freq, start + 0.028);

      const tri = this.ctx.createOscillator();
      tri.type = 'triangle';
      tri.frequency.setValueAtTime(freq * 1.003, start);

      const brassFilter = this.ctx.createBiquadFilter();
      brassFilter.type = 'lowpass';
      brassFilter.Q.value = 1.9;
      brassFilter.frequency.setValueAtTime(620, start);
      brassFilter.frequency.linearRampToValueAtTime(Math.min(3400, freq * 3.8), start + 0.075);
      brassFilter.frequency.exponentialRampToValueAtTime(Math.max(950, freq * 1.85), start + dur);

      const voiceGain = this.ctx.createGain();
      voiceGain.gain.setValueAtTime(0.001, start);
      voiceGain.gain.linearRampToValueAtTime(peak, start + 0.032);
      voiceGain.gain.setValueAtTime(peak * 0.85, start + dur * 0.56);
      voiceGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      saw.connect(brassFilter);
      tri.connect(brassFilter);
      brassFilter.connect(voiceGain);
      voiceGain.connect(this.masterGain);
      voiceGain.connect(chordDelay);

      saw.start(start);
      tri.start(start);
      saw.stop(start + dur + 0.03);
      tri.stop(start + dur + 0.03);
    });

    // High triumphant bell sparkle (D6 + A6)
    [1174.66, 1760.0].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = fanfareStart + 0.14 + i * 0.055;
      const bell = this.ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.value = freq;
      const bGain = this.ctx.createGain();
      bGain.gain.setValueAtTime(0.001, start);
      bGain.gain.linearRampToValueAtTime(0.065, start + 0.01);
      bGain.gain.exponentialRampToValueAtTime(0.001, start + 0.72);
      bell.connect(bGain);
      bGain.connect(this.masterGain);
      bGain.connect(chordDelay);
      bell.start(start);
      bell.stop(start + 0.75);
    });
  }

  public playSupplySplash(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const noiseBuf = this.ensureNoiseBuffer();

    // 1. Gentle ocean splash (bandpass filtered noise burst)
    if (noiseBuf) {
      const splash = this.ctx.createBufferSource();
      splash.buffer = noiseBuf;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(860 + Math.random() * 140, t);
      bp.frequency.exponentialRampToValueAtTime(380, t + 0.25);
      bp.Q.value = 1.15;

      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.001, t);
      sGain.gain.linearRampToValueAtTime(0.14, t + 0.025);
      sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

      splash.connect(bp);
      bp.connect(sGain);
      sGain.connect(this.masterGain);
      splash.start(t);
      splash.stop(t + 0.28);
    }

    // 2. Bright two-note pentatonic water-drop chime (523Hz -> 659Hz)
    const dropNotes = [
      { freq: 523, offset: 0.045, dur: 0.22, peak: 0.135 },
      { freq: 659, offset: 0.135, dur: 0.28, peak: 0.145 },
    ];
    dropNotes.forEach(({ freq, offset, dur, peak }) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + offset;

      const dropOsc = this.ctx.createOscillator();
      dropOsc.type = 'sine';
      dropOsc.frequency.setValueAtTime(freq * 0.94, start);
      dropOsc.frequency.exponentialRampToValueAtTime(freq, start + 0.022);

      const shimmerOsc = this.ctx.createOscillator();
      shimmerOsc.type = 'triangle';
      shimmerOsc.frequency.value = freq * 2;

      const dGain = this.ctx.createGain();
      dGain.gain.setValueAtTime(0.001, start);
      dGain.gain.linearRampToValueAtTime(peak, start + 0.01);
      dGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const shGain = this.ctx.createGain();
      shGain.gain.setValueAtTime(0.001, start);
      shGain.gain.linearRampToValueAtTime(0.035, start + 0.008);
      shGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.55);

      dropOsc.connect(dGain);
      shimmerOsc.connect(shGain);
      dGain.connect(this.masterGain);
      shGain.connect(this.masterGain);

      dropOsc.start(start);
      shimmerOsc.start(start);
      dropOsc.stop(start + dur + 0.02);
      shimmerOsc.stop(start + dur * 0.58);
    });
  }

  public playBankChime(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const noiseBuf = this.ensureNoiseBuffer();

    // 1. Warm brass vault lock click
    const boltOsc = this.ctx.createOscillator();
    boltOsc.type = 'triangle';
    boltOsc.frequency.setValueAtTime(215, t);
    boltOsc.frequency.exponentialRampToValueAtTime(86, t + 0.068);

    const boltGain = this.ctx.createGain();
    boltGain.gain.setValueAtTime(0.001, t);
    boltGain.gain.linearRampToValueAtTime(0.18, t + 0.004);
    boltGain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

    boltOsc.connect(boltGain);
    boltGain.connect(this.masterGain);
    boltOsc.start(t);
    boltOsc.stop(t + 0.085);

    const latchOsc = this.ctx.createOscillator();
    latchOsc.type = 'sine';
    latchOsc.frequency.setValueAtTime(1480, t);
    latchOsc.frequency.exponentialRampToValueAtTime(920, t + 0.032);

    const latchGain = this.ctx.createGain();
    latchGain.gain.setValueAtTime(0.001, t);
    latchGain.gain.linearRampToValueAtTime(0.07, t + 0.002);
    latchGain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);

    latchOsc.connect(latchGain);
    latchGain.connect(this.masterGain);
    latchOsc.start(t);
    latchOsc.stop(t + 0.045);

    if (noiseBuf) {
      const clickNoise = this.ctx.createBufferSource();
      clickNoise.buffer = noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1680, t);
      bp.Q.value = 3.2;

      const cGain = this.ctx.createGain();
      cGain.gain.setValueAtTime(0.001, t);
      cGain.gain.linearRampToValueAtTime(0.1, t + 0.002);
      cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.028);

      clickNoise.connect(bp);
      bp.connect(cGain);
      cGain.connect(this.masterGain);
      clickNoise.start(t);
      clickNoise.stop(t + 0.034);
    }

    // 2. Crisp metallic silver coin triad (784Hz -> 988Hz -> 1175Hz)
    const triad = [784, 988, 1175];
    triad.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + 0.062 + i * 0.06;
      const dur = i === triad.length - 1 ? 0.42 : 0.28;

      const bodyOsc = this.ctx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.value = freq;

      const overtoneOsc = this.ctx.createOscillator();
      overtoneOsc.type = 'sine';
      overtoneOsc.frequency.value = freq * 2;

      const clinkOsc = this.ctx.createOscillator();
      clinkOsc.type = 'sine';
      clinkOsc.frequency.value = freq * 3.01;

      const bodyGain = this.ctx.createGain();
      bodyGain.gain.setValueAtTime(0.001, start);
      bodyGain.gain.linearRampToValueAtTime(i === triad.length - 1 ? 0.135 : 0.115, start + 0.005);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, start + dur);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.001, start);
      overtoneGain.gain.linearRampToValueAtTime(0.055, start + 0.004);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.68);

      const clinkGain = this.ctx.createGain();
      clinkGain.gain.setValueAtTime(0.001, start);
      clinkGain.gain.linearRampToValueAtTime(0.024, start + 0.002);
      clinkGain.gain.exponentialRampToValueAtTime(0.001, start + 0.085);

      bodyOsc.connect(bodyGain);
      overtoneOsc.connect(overtoneGain);
      clinkOsc.connect(clinkGain);

      bodyGain.connect(this.masterGain);
      overtoneGain.connect(this.masterGain);
      clinkGain.connect(this.masterGain);

      bodyOsc.start(start);
      overtoneOsc.start(start);
      clinkOsc.start(start);
      bodyOsc.stop(start + dur + 0.02);
      overtoneOsc.stop(start + dur * 0.7);
      clinkOsc.stop(start + 0.095);
    });
  }

  public dispose(): void {
    if (this.surfGain) {
      this.surfGain.disconnect();
      this.surfGain = null;
    }
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
      } catch {
        // Ignore if already stopped
      }
      this.ambientSource.disconnect();
      this.ambientSource = null;
    }
    if (this.ambientFilter) {
      this.ambientFilter.disconnect();
      this.ambientFilter = null;
    }
    if (this.ambientGain) {
      this.ambientGain.disconnect();
      this.ambientGain = null;
    }
    void this.ctx?.close();
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
  }
}
