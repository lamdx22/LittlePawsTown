// All sound is played by the synth below; there are no audio files.
let ctx: AudioContext | null = null;
let master: GainNode;
let on = true;
let held = false;
let next = 0;
let step = 0;

const hz = (n: number): number => 440 * 2 ** ((n - 69) / 12);

function pluck(n: number, at: number, len: number, vol: number, type: OscillatorType = 'triangle'): void {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.value = hz(n);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0004, at + len);
  o.connect(g).connect(master);
  o.start(at);
  o.stop(at + len + 0.02);
}
function noise(at: number, len: number, vol: number, f0: number, f1: number): void {
  if (!ctx) return;
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b;
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(f0, at);
  f.frequency.exponentialRampToValueAtTime(f1, at + len);
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0004, at + len);
  s.connect(f).connect(g).connect(master);
  s.start(at);
}

const SFX = {
  voice: (t: number) => pluck(74 + Math.random() * 7, t, 0.05, 0.035, 'sine'),
  page: (t: number) => noise(t, 0.09, 0.09, 1500, 3200),
  gift: (t: number) => [67, 74, 79, 83, 86, 91].forEach((n, i) => pluck(n, t + i * 0.07, 0.5, 0.13)),
  tap: (t: number) => pluck(79, t, 0.08, 0.1),
  dig: (t: number) => { noise(t, 0.14, 0.35, 500, 160); pluck(50, t, 0.12, 0.2, 'sine'); },
  water: (t: number) => { noise(t, 0.4, 0.16, 2400, 1200); for (let i = 0; i < 4; i++) pluck(84 + ((i * 5) % 9), t + i * 0.07, 0.07, 0.05, 'sine'); },
  pop: (t: number) => { pluck(72, t, 0.12, 0.2, 'sine'); pluck(79, t + 0.05, 0.14, 0.18, 'sine'); },
  coin: (t: number) => { pluck(88, t, 0.12, 0.14); pluck(93, t + 0.07, 0.3, 0.14); },
  bad: (t: number) => { pluck(58, t, 0.16, 0.16); pluck(54, t + 0.1, 0.22, 0.16); },
  splash: (t: number) => { noise(t, 0.35, 0.35, 900, 300); pluck(60, t, 0.16, 0.16, 'sine'); },
  bite: (t: number) => { pluck(86, t, 0.1, 0.22, 'square'); pluck(86, t + 0.13, 0.1, 0.22, 'square'); },
  good: (t: number) => [72, 76, 79].forEach((n, i) => pluck(n, t + i * 0.06, 0.3, 0.16)),
  heart: (t: number) => [76, 81, 88].forEach((n, i) => pluck(n, t + i * 0.09, 0.4, 0.13, 'sine')),
  bell: (t: number) => [86, 81, 86].forEach((n, i) => pluck(n, t + i * 0.16, 0.6, 0.12, 'sine')),
  whistle: (t: number) => [0, 0.34].forEach((d, i) => { pluck(77, t + d, 0.3 + i * 0.3, 0.09, 'square'); pluck(81, t + d, 0.3 + i * 0.3, 0.07, 'square'); noise(t + d, 0.2 + i * 0.2, 0.05, 3000, 2600); }),
  honk: (t: number) => { pluck(65, t, 0.12, 0.09, 'square'); pluck(69, t + 0.15, 0.16, 0.09, 'square'); },
  ring: (t: number) => [0, 0.09, 0.2, 0.29].forEach((d) => pluck(96, t + d, 0.16, 0.07, 'sine')),
  quack: (t: number) => [0, 0.17].forEach((d) => { pluck(62, t + d, 0.09, 0.05, 'sawtooth'); noise(t + d, 0.08, 0.05, 1200, 700); }),
  cluck: (t: number) => [0, 0.11, 0.24].forEach((d, i) => { pluck(69 + (i % 2) * 5, t + d, 0.06, 0.045, 'sawtooth'); noise(t + d, 0.04, 0.05, 1900, 1100); }),
  moo: (t: number) => { pluck(46, t, 0.55, 0.09, 'sawtooth'); pluck(43, t + 0.28, 0.75, 0.08, 'sawtooth'); },
  kick: (t: number) => { noise(t, 0.07, 0.22, 380, 140); pluck(43, t, 0.12, 0.22, 'sine'); },
  fizz: (t: number) => noise(t, 0.8, 0.07, 3200, 5200),
  whoosh: (t: number) => { noise(t, 0.9, 0.12, 500, 3400); pluck(72, t, 0.5, 0.03, 'sine'); },
  boom: (t: number) => { noise(t, 0.5, 0.42, 240, 60); pluck(36, t, 0.5, 0.3, 'sine'); for (let i = 0; i < 9; i++) noise(t + 0.22 + Math.random() * 0.7, 0.03, 0.07, 4200, 2600); },
  giggle: (t: number) => [84, 88, 84, 89].forEach((n, i) => pluck(n + Math.random(), t + i * 0.085, 0.07, 0.07, 'sine')),
  swish: (t: number) => noise(t, 0.16, 0.12, 900, 2600),
  knock: (t: number) => [0, 0.19, 0.38].forEach((d) => { noise(t + d, 0.06, 0.4, 420, 160); pluck(47, t + d, 0.09, 0.3, 'sine'); }),
  door: (t: number) => { noise(t, 0.05, 0.2, 1400, 700); pluck(55, t + 0.02, 0.1, 0.14, 'sine'); noise(t + 0.09, 0.34, 0.05, 500, 900); },
  hammer: (t: number) => [0, 0.22].forEach((d) => { noise(t + d, 0.05, 0.16, 1800, 900); pluck(70, t + d, 0.06, 0.1, 'square'); }),
  win: (t: number) => [67, 72, 76, 79, 84, 79, 84, 88].forEach((n, i) => { pluck(n, t + i * 0.12, 0.6, 0.18); pluck(n - 12, t + i * 0.12, 0.5, 0.08, 'sine'); }),
};
export function sfx(k: keyof typeof SFX): void { if (ctx && on && !held) SFX[k](ctx.currentTime + 0.005); }

// A slow music box over four chords; notes are picked from the chord, so it never repeats exactly. After dark it plays lower and slower, and the crickets join in.
const CHORDS = [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [55, 59, 62, 67], [60, 64, 67, 72], [64, 67, 71, 74], [65, 69, 72, 74], [55, 60, 62, 65]];
export function tickMusic(night = 0): void {
  if (!ctx || !on || held) return;
  const late = night > 0.5;
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.4) {
    const c = CHORDS[Math.floor(step / 8) % CHORDS.length], b = step % 8;
    if (b === 0) { pluck(c[0] - 12, next, 2.4, 0.07, 'sine'); pluck(c[2] - 12, next, 2.2, 0.035, 'sine'); }
    if (b === 4) pluck(c[1] - 12, next, 1.4, 0.04, 'sine');
    if (late && b % 4 === 1) { const n = 100 + Math.random() * 3; for (let i = 0; i < 3; i++) pluck(n, next + i * 0.055, 0.045, 0.007, 'sine'); }
    if (b % 2 === 0 || Math.random() < 0.28) if (Math.random() < (late ? 0.55 : 0.8)) pluck(c[(Math.random() * 4) | 0] + (late ? 0 : 12), next, 1.1, 0.035 + Math.random() * 0.02);
    next += late ? 0.4 : 0.29;
    step++;
  }
}

function apply(): void { if (ctx) master.gain.setTargetAtTime(on && !held ? 0.8 : 0, ctx.currentTime, 0.05); }
export function setSound(v: boolean): void { on = v; apply(); }
export function holdSound(v: boolean): void { held = v; apply(); }
/** Browsers only let sound start from a touch or a key. */
export function unlock(): void {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
    apply();
  }
  if (ctx.state === 'suspended') void ctx.resume();
}
