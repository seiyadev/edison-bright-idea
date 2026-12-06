const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const LEAD = [
  76, 0, 79, 0, 81, 79, 76, 0, 74, 0, 76, 79, 0, 0, 0, 0, 72, 0, 74, 0, 76, 79, 81, 0, 79, 0, 76, 74, 72, 0, 0, 0,
  76, 0, 79, 0, 84, 0, 81, 79, 77, 0, 76, 0, 74, 0, 0, 0, 72, 0, 74, 76, 79, 0, 76, 74, 72, 0, 67, 0, 72, 0, 0, 0,
];
const BASS = [
  48, 55, 48, 55, 43, 50, 43, 50, 45, 52, 45, 52, 43, 50, 43, 50,
  48, 55, 48, 55, 41, 48, 41, 48, 48, 55, 48, 55, 43, 50, 48, 48,
];
const EIGHTH = 60 / 140 / 2;

class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private musicTimer = 0;
  private nextStep = 0;
  private nextTime = 0;
  muted = false;

  unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.6;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.55;
      this.musicGain.connect(this.master);
      const len = this.ctx.sampleRate * 0.3;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.6, this.ctx.currentTime, 0.02);
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0, out?: AudioNode): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out ?? this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, delay = 0): void {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(g).connect(this.master);
    s.start(t);
    s.stop(t + dur);
  }

  jump() {
    this.tone(330, 660, 0.14, 'square', 0.12);
  }
  coin() {
    this.tone(988, 988, 0.07, 'square', 0.1);
    this.tone(1319, 1319, 0.22, 'square', 0.1, 0.07);
  }
  bump() {
    this.tone(140, 90, 0.1, 'triangle', 0.3);
  }
  reveal() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.12, 'square', 0.1, i * 0.07));
  }
  stomp() {
    this.tone(600, 150, 0.15, 'square', 0.12);
    this.noise(0.12, 0.15);
  }
  hurt() {
    this.tone(440, 110, 0.35, 'sawtooth', 0.1);
  }
  fall() {
    this.tone(700, 120, 0.5, 'triangle', 0.25);
  }
  card() {
    this.tone(1047, 1047, 0.1, 'triangle', 0.25);
    this.tone(1568, 1568, 0.25, 'triangle', 0.25, 0.1);
  }
  click() {
    this.tone(880, 880, 0.05, 'square', 0.08);
  }
  win() {
    const notes = [60, 64, 67, 72, 67, 72, 76, 79, 84];
    notes.forEach((m, i) => this.tone(midi(m), midi(m), i === notes.length - 1 ? 0.6 : 0.12, 'square', 0.1, i * 0.1));
    this.tone(midi(48), midi(48), 1.2, 'triangle', 0.2, 0.4);
  }
  correct() {
    this.tone(784, 784, 0.1, 'square', 0.1);
    this.tone(1175, 1175, 0.3, 'square', 0.1, 0.1);
  }
  wrong() {
    this.tone(220, 180, 0.35, 'square', 0.08);
  }

  startMusic(): void {
    if (!this.ctx || this.musicTimer) return;
    this.nextStep = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.musicTimer = window.setInterval(() => this.schedule(), 50);
  }

  stopMusic(): void {
    window.clearInterval(this.musicTimer);
    this.musicTimer = 0;
  }

  private schedule(): void {
    if (!this.ctx || !this.musicGain) return;
    while (this.nextTime < this.ctx.currentTime + 0.25) {
      const i = this.nextStep % LEAD.length;
      const delay = this.nextTime - this.ctx.currentTime;
      if (LEAD[i]) this.tone(midi(LEAD[i]), midi(LEAD[i]), EIGHTH * 0.9, 'square', 0.035, delay, this.musicGain);
      if (i % 2 === 0) {
        const b = BASS[(i / 2) % BASS.length];
        this.tone(midi(b), midi(b), EIGHTH * 1.7, 'triangle', 0.12, delay, this.musicGain);
      }
      this.nextStep++;
      this.nextTime += EIGHTH;
    }
  }
}

export const audio = new Audio();
