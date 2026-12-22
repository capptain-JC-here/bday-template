/**
 * Gentle Web Audio API music-box fallback ("Happy Birthday" lullaby).
 * Used ONLY after the user clicks Play when no custom MP3 is provided.
 */

const MELODY = [
  // [frequency Hz, beats]
  [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [349.23, 1], [329.63, 2],
  [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [392.00, 1], [349.23, 2],
  [261.63, 0.75], [261.63, 0.25], [523.25, 1], [440.00, 1], [349.23, 1], [329.63, 1], [293.66, 2],
  [466.16, 0.75], [466.16, 0.25], [440.00, 1], [349.23, 1], [392.00, 1], [349.23, 2.5],
];

const BEAT_MS = 460;

export class GentleMusicBox {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.timerId = null;
    this.noteIndex = 0;
    this.isPlaying = false;
    this.isMuted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.16;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  playTone(freq, durationSec) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 2, now); // sweet music-box octave

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 4, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.08, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.55, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.55, durationSec * 1.4));

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + durationSec * 1.6 + 0.15);
    overtone.stop(now + durationSec * 1.6 + 0.15);
  }

  scheduleNext() {
    if (!this.isPlaying) return;
    const [freq, beats] = MELODY[this.noteIndex];
    const durationMs = beats * BEAT_MS;
    this.playTone(freq, durationMs / 1000);
    this.noteIndex = (this.noteIndex + 1) % MELODY.length;

    const gap = this.noteIndex === 0 ? 1100 : durationMs;
    this.timerId = window.setTimeout(() => this.scheduleNext(), gap);
  }

  start() {
    if (this.isPlaying) return;
    if (!this.ensureContext()) return;
    this.isPlaying = true;
    this.scheduleNext();
  }

  pause() {
    this.isPlaying = false;
    if (this.timerId) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  setMuted(muted) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.16, this.ctx.currentTime, 0.04);
    }
  }

  dispose() {
    this.pause();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
