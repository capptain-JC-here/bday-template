/**
 * Live Web Audio API firecracker & firework synthesizer.
 * Created synchronously inside the gift-box tap handler so mobile & desktop
 * browsers allow sound immediately without any autoplay block.
 */
export class DroneFireworkAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.disposed = false;
    this.timers = [];
  }

  unlock() {
    if (this.disposed) return false;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.005;
        comp.release.value = 0.16;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.7 : 0;

        this.master.connect(comp);
        comp.connect(this.ctx.destination);

        // 2-second white-noise buffer reused across all fireworks
        const len = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.master && this.ctx && !this.disposed) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.7 : 0, this.ctx.currentTime, 0.04);
      if (this.enabled && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
  }

  makePanner(normX) {
    if (!this.ctx || typeof this.ctx.createStereoPanner !== 'function') {
      return this.master;
    }
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, (normX - 0.5) * 1.6));
    p.connect(this.master);
    return p;
  }

  playLaunch(normX, flightSec) {
    if (this.disposed || !this.enabled || !this.ctx || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const out = this.makePanner(normX);
    const dur = Math.max(0.5, Math.min(1.6, flightSec));

    // 55% get a rising sine whistle
    if (Math.random() < 0.55) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const f0 = 700 + Math.random() * 300;
      const f1 = 1800 + Math.random() * 900;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }

    // Band-pass noise hiss 2.5kHz -> 5kHz
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2500, now);
    bp.frequency.exponentialRampToValueAtTime(5000, now + dur);
    bp.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now, Math.random() * 0.4, dur + 0.04);
  }

  playBurst(normX, isWillow, distFactor = 0.5) {
    if (this.disposed || !this.enabled || !this.ctx || !this.noiseBuffer) return;
    if (this.ctx.state !== 'running') return;

    const delay = 0.04 + distFactor * 0.18;
    const vol = 1 - distFactor * 0.42;
    const t0 = this.ctx.currentTime + delay;
    const out = this.makePanner(normX);

    // 1. Sine thump 95 -> 38 Hz over 0.45 s
    const thump = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(95, t0);
    thump.frequency.exponentialRampToValueAtTime(38, t0 + 0.45);
    thumpGain.gain.setValueAtTime(0.0001, t0);
    thumpGain.gain.linearRampToValueAtTime(0.45 * vol, t0 + 0.012);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.48);
    thump.connect(thumpGain);
    thumpGain.connect(out);
    thump.start(t0);
    thump.stop(t0 + 0.5);

    // 2. Low-pass noise rumble 1200 -> 160 Hz over 1.2-2 s
    const rumbleDur = 1.2 + Math.random() * 0.8;
    const rumble = this.ctx.createBufferSource();
    rumble.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1200, t0);
    lp.frequency.exponentialRampToValueAtTime(160, t0 + rumbleDur);
    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.0001, t0);
    rumbleGain.gain.linearRampToValueAtTime(0.38 * vol, t0 + 0.02);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, t0 + rumbleDur);
    rumble.connect(lp);
    lp.connect(rumbleGain);
    rumbleGain.connect(out);
    rumble.start(t0, Math.random() * 0.2, rumbleDur + 0.05);

    // 3. Sharp 0.12 s high-pass crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.42 * vol, t0);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    crack.connect(hp);
    hp.connect(crackGain);
    crackGain.connect(out);
    crack.start(t0, Math.random() * 0.5, 0.14);

    // 4. Crackle pops (all willows and 35% of others)
    if (isWillow || Math.random() < 0.35) {
      const popCount = 26 + Math.floor(Math.random() * 31);
      const startOff = isWillow ? 1.4 : 0.8;
      for (let i = 0; i < popCount; i += 1) {
        const pt = t0 + startOff + Math.random() * 1.1;
        const pd = 0.012 + Math.random() * 0.02;
        const pSrc = this.ctx.createBufferSource();
        pSrc.buffer = this.noiseBuffer;
        const pHp = this.ctx.createBiquadFilter();
        pHp.type = 'highpass';
        pHp.frequency.value = 2200 + Math.random() * 2400;
        const pGain = this.ctx.createGain();
        pGain.gain.setValueAtTime((0.11 + Math.random() * 0.14) * vol, pt);
        pGain.gain.exponentialRampToValueAtTime(0.0001, pt + pd);
        pSrc.connect(pHp);
        pHp.connect(pGain);
        pGain.connect(out);
        pSrc.start(pt, Math.random() * 1.4, pd + 0.01);
      }
    }
  }

  dispose() {
    this.disposed = true;
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
    }
  }
}
