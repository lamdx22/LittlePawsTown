// The look of the whole town in one place: which colours roofs and painted things may have, and how the finished picture is toned.
// One family of colours fills the picture (meadow green and honey); everything else is a softer guest in it, so that the player,
// what grows and what one came for are what stands out. Nobody else has to think of this: the data keeps its plain colours,
// and `assets.ts` asks here whenever it paints a building.
import * as THREE from 'three';

/** Lightness 0 to 1, how strong (0 is grey, about 0.25 the loudest), and the hue in degrees: 30 red, 85 yellow, 130 green, 240 blue, 310 purple. As the eye sees them (OKLCH). */
type Tone = [light: number, strong: number, hue: number];
const toTone = (r: number, g: number, b: number): Tone => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
};
const clamp = (v: number): number => Math.min(1, Math.max(0, v));
const toLinear = ([L, C, h]: Tone): [number, number, number] => {
  const A = C * Math.cos((h * Math.PI) / 180), B = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const ease = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** What a table says about a hue; between two lines of it, something in between. The last line leads round to the first. */
function around<T extends number[]>(table: [hue: number, ...T][], hue: number): number[] {
  const n = table.findIndex(([h]) => h > hue), b = table[n < 0 ? 0 : n], a = table[(n < 0 ? table.length : n || table.length) - 1];
  const gap = (b[0] - a[0] + 360) % 360, t = ((hue - a[0] + 360) % 360) / gap;
  return a.slice(1).map((v, i) => mix(v, b[i + 1], t));
}

// ───────────────────────── roofs, awnings, banners, carriages ─────────────────────────
/** Whatever hue was asked for → how far round it is turned, how strong it gets, how light. Few hues, all about equally light: honey, clay, dusty rose, sage, slate. */
const ROOFS: [asked: number, turn: number, strong: number, light: number][] = [
  [8, 16, 0.07, 0.75],     // pink → dusty rose
  [32, 12, 0.092, 0.72],     // red → clay
  [55, 10, 0.095, 0.77],     // orange → apricot
  [80, 4, 0.095, 0.83],      // yellow → honey
  [140, -24, 0.07, 0.77],   // green → sage
  [215, -3, 0.05, 0.71],    // teal → slate
  [250, -22, 0.045, 0.71],   // blue → slate
  [300, 60, 0.05, 0.72],    // purple → mauve
  [350, 32, 0.066, 0.75],
];
const roofs = new Map<string, string>();
/** The colour a building gets when `colour` is asked for; pale and grey ones stay as they are. `bold`: one that may stand out a little. */
export function hush(colour: string, bold = false): string {
  const key = `${colour}${bold}`;
  let out = roofs.get(key);
  if (!out) {
    const c = new THREE.Color(colour), [L, C, h] = toTone(c.r, c.g, c.b), [turn, strong, light] = around(ROOFS, h), k = ease(0.05, 0.1, C) * (bold ? 0.6 : 1);
    out = `#${c.setRGB(...toLinear([mix(L, mix(light, L, 0.2), k), mix(C, strong, k), h + turn * k])).getHexString()}`;
    roofs.set(key, out);
  }
  return out;
}

// ───────────────────────── what the models were painted with ─────────────────────────
/** Hue → how strong it may be on things people built. Greens and yellows carry the picture and stay; purple, blue and signal red step back. */
const LOUD: [hue: number, strong: number][] = [[20, 0.1], [45, 0.115], [85, 0.14], [125, 0.15], [165, 0.065], [210, 0.05], [250, 0.065], [300, 0.055], [345, 0.085]];
/** Beams and door frames do not draw black lines over the picture, deep colours do not make holes in it, and white paint does not burn: what is beyond these goes back half the way. */
const DARKEST = 0.5, DEEPEST = 0.66, LIGHTEST = 0.9;
const painted = new Map<number, number>();
/** A painted colour, 0 to 255 and linear, as it looks in the town; packed as 0xrrggbb. */
export function soften(r: number, g: number, b: number): number {
  const key = (r << 16) | (g << 8) | b;
  let out = painted.get(key);
  if (out === undefined) {
    const [L, C, h] = toTone(r / 255, g / 255, b / 255), [most] = around(LOUD, h);
    const over = Math.max(0, C - most * 0.7), strong = C - over + over / (1 + over / (most * 0.3));
    const low = mix(DARKEST, DEEPEST, ease(0.06, 0.11, C));
    const [x, y, z] = toLinear([L < low ? mix(low, L, 0.55) : L > LIGHTEST ? mix(LIGHTEST, L, 0.5) : L, strong, h]);
    out = (Math.round(x * 255) << 16) | (Math.round(y * 255) << 8) | Math.round(z * 255);
    painted.set(key, out);
  }
  return out;
}

// ───────────────────────── the finished picture ─────────────────────────
/** Shadows end in a soft teal instead of black, lights in cream instead of white, as if one evening sun lay on everything. Part of the
 *  drawing of every surface, so it costs no extra pass. Set `toneMapping` to `THREE.CustomToneMapping` to use it. */
const SHADE = 'vec3(.045, .12, .14)', LIGHT = 'vec3(1.01, .985, .925)', LIVELY = 1.2;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 color ) {
  vec3 c = pow(NeutralToneMapping(color), vec3(1. / 2.2));
  c = mix(${SHADE}, ${LIGHT}, c);
  float l = dot(c, vec3(.3, .59, .11));
  return pow(clamp(mix(vec3(l), c, ${LIVELY.toFixed(2)}), 0., 1.), vec3(2.2));
}`);
