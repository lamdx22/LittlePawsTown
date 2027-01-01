// Loads the models built by tools/art/build_town.py, build_city.py, build_shop.py, build_room.py, build_farm.py and build_play.py, and the animals of build_folk.py and build_heroes.py. Every model is plain geometry with
// painted vertex colours; the parts named "glow" (windows, lamps, embers) are kept apart so they can light up at dusk, and the parts named
// "roof" and "wall" come in grey and take any colour (`Dye`).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import cityUrl from '../assets/city.glb?url&inline';
import farmUrl from '../assets/farm.glb?url&inline';
import folkUrl from '../assets/folk.glb?url&inline';
import heroesUrl from '../assets/heroes.glb?url&inline';
import playUrl from '../assets/play.glb?url&inline';
import roomUrl from '../assets/room.glb?url&inline';
import shopUrl from '../assets/shop.glb?url&inline';
import townUrl from '../assets/town.glb?url&inline';
import { LAMPLIGHT, WARM, hero, lampUniforms } from './lamplight';
import { hush, soften } from './palette';

/** Colours for the grey parts of a model: roofs, leaves and awnings; walls and boxes. `bold`: may stand out among the other buildings, which `hush` tones down. */
export interface Dye { roof?: string; wall?: string; bold?: true }
type Part = 'roof' | 'wall';
export interface Model { paint?: THREE.BufferGeometry; glow?: THREE.BufferGeometry; pivot: THREE.Vector3; /** which vertices take a colour: first, how many */ grey?: Partial<Record<Part, [number, number]>>; /** stands in the town: its colours keep to the palette */ town?: boolean }
const models = new Map<string, Model>();
const newFolk = new Map<string, Model>();

/** Trees in front of the player turn see-through there. */
const PEEK = `
  { vec3 at = -vViewPosition, h = uHero;
    float gap = distance(at.xy / at.z, h.xy / h.z) * -h.z;
    float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (at.z > h.z + 0.9 && grain > 0.12 + smoothstep(0.9, 2.1, gap)) discard; }`;

export { hero };
/** Shared clock of the swaying plants. */
export const wind = { value: 0 };

const RIM = `
  { float rim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
    outgoingLight += diffuseColor.rgb * (rim * vec3(0.55, 0.6, 0.75) * (1.0 - 0.72 * uDark) + vLamp * ${WARM}); }
  #include <opaque_fragment>`;

/** `flat`: thin things seen from both sides, lit the same on both. */
function paintMaterial(sway: number, flat = false, peek = false): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: flat ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    Object.assign(s.uniforms, lampUniforms);
    s.vertexShader = `varying float vLamp;\n${LAMPLIGHT}\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 lw = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            lw = instanceMatrix * lw;
          #endif
          lw = modelMatrix * lw;
          vLamp = lamplight(lw.xz, lw.y, mvPosition.xyz); }`);
    s.fragmentShader = 'varying float vLamp;\nuniform float uDark;\n' + s.fragmentShader.replace('#include <opaque_fragment>', RIM);
    if (peek) {
      s.fragmentShader = 'uniform vec3 uHero;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${PEEK}`);
    }
    if (flat) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    if (sway) {
      s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { mat4 mm = modelMatrix;
          #ifdef USE_INSTANCING
            mm = modelMatrix * instanceMatrix;
          #endif
          float bend = position.y * position.y * ${sway.toFixed(4)};
          float ph = mm[3].x * 0.6 + mm[3].z * 0.8 + position.x * 0.5;
          transformed.x += bend * sin(uWind * 1.5 + ph);
          transformed.z += bend * 0.6 * cos(uWind * 1.1 + ph); }`);
    }
  };
  m.customProgramCacheKey = () => `paint${sway}${flat}${peek}`;
  return m;
}
export const paint = paintMaterial(0);
export const treeMat = paintMaterial(0.007, false, true);
export const grassMat = paintMaterial(0.9, true);
export const cropMat = paintMaterial(0.12);
/** Watered soil. */
export const wetMat = paintMaterial(0);
wetMat.color.set('#a58a7c');
/** For houses: like `treeMat`, but it stands still. */
export const houseMat = paintMaterial(0, false, true);
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
/** The windows of those houses. */
export const paneMat = new THREE.MeshBasicMaterial({ vertexColors: true });
paneMat.onBeforeCompile = (s) => {
  s.uniforms.uHero = hero;
  s.vertexShader = 'varying vec3 vViewPosition;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvViewPosition = -mvPosition.xyz;');
  s.fragmentShader = 'uniform vec3 uHero; varying vec3 vViewPosition;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${PEEK}`);
};
paneMat.color = glowMat.color;

const LIFT = 0.8;
/** What keeps the colours it was painted with though it is in the town: what one grows, picks, cooks, finds or gives, the player's stall, whoever lives there, and everything green. */
const VIVID = /^(stall$|crate|crop|item|find|wish|flower\d|fl_|wild|kite|hen|chick|cow|duck|swan|lily|grass|straw|bush|flowerbush|tree\d|citytree|blossom|poplar|pine|cypress|appletree|maplepile|hydrangea|sunflowers|trellis|border|pots|flowerbed|topiary|hedge|balloons|giftbox|letter|bobber|can|ball$|bug_|marsh|flowerhoop|rocket|(cat|bunny|fox|bear|pig|mouse|dog)(_|$))/;
function toFloat(src: THREE.BufferGeometry, m: THREE.Matrix4, pivot: THREE.Vector3, soft: boolean): THREE.BufferGeometry {
  const p = src.getAttribute('position'), n = src.getAttribute('normal'), c = src.getAttribute('color');
  const N = p.count;
  const P = new Float32Array(N * 3), Q = new Float32Array(N * 3), C = new Uint8Array(N * 4);
  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < N; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(m).sub(pivot).toArray(P, i * 3);
    v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(Q, i * 3);
    // the models were painted for a dusky scene: open up the mid tones, leave black and white alone
    C[i * 4] = Math.round(c.getX(i) ** LIFT * 255);
    C[i * 4 + 1] = Math.round(c.getY(i) ** LIFT * 255);
    C[i * 4 + 2] = Math.round(c.getZ(i) ** LIFT * 255);
    C[i * 4 + 3] = 255;
    if (soft) { const k = soften(C[i * 4], C[i * 4 + 1], C[i * 4 + 2]); C[i * 4] = k >> 16; C[i * 4 + 1] = (k >> 8) & 255; C[i * 4 + 2] = k & 255; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  g.setIndex(src.getIndex());
  return g;
}

/** `?folk=old` brings back the first cast, which is still in town.glb. */
const FIRST_CAST = new URLSearchParams(location.search).get('folk') === 'old';

export async function loadAssets(): Promise<void> {
  await Promise.all([load(townUrl, models, true), load(cityUrl, models, true), load(shopUrl, models), load(roomUrl, models), load(farmUrl, models, true), load(playUrl, models, true), load(folkUrl, newFolk), load(heroesUrl, newFolk)]);
  const old = new Set([...models.keys()].filter((k) => k.endsWith('_body')).map((k) => k.slice(0, -5)));
  for (const [key, m] of newFolk) {
    const name = key.slice(2);      // the second cast is named n_<animal>_<part>
    if (!FIRST_CAST || !old.has(name.split('_')[0])) models.set(name, m);
  }
}

/** `town`: these models stand in the town, side by side, and have to get on with each other. */
async function load(url: string, into: Map<string, Model>, town = false): Promise<void> {
  const bin = atob(url.slice(url.indexOf(',') + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(bytes.buffer, '');
  const nodes = gltf.parser.json.nodes as { name: string; extras?: { pivot?: number[] } }[];
  const grey = new Map<string, Partial<Record<'paint' | Part, THREE.BufferGeometry>>>();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    let at: THREE.Object3D | null = o;
    let node: number | undefined;
    while (at && node === undefined) {
      node = (gltf.parser.associations.get(at) as { nodes?: number } | undefined)?.nodes;
      at = at.parent;
    }
    if (node === undefined) return;
    const { name, extras } = nodes[node];
    const pivot = new THREE.Vector3(...((extras?.pivot ?? [0, 0, 0]) as [number, number, number]));
    const entry = into.get(name) ?? { pivot, town: town && !VIVID.test(name) };
    const mat = (o.material as THREE.Material).name;
    const geo = toFloat(o.geometry, o.matrixWorld, pivot, !!entry.town && !/glow|roof|wall/.test(mat));
    if (mat.includes('glow')) entry.glow = geo;
    else (grey.get(name) ?? grey.set(name, {}).get(name)!)[mat.includes('roof') ? 'roof' : mat.includes('wall') ? 'wall' : 'paint'] = geo;
    into.set(name, entry);
  });
  for (const [name, parts] of grey) {
    const entry = into.get(name)!;
    if (!parts.roof && !parts.wall) { entry.paint = parts.paint; continue; }
    entry.grey = {};
    entry.paint = join(['paint', 'roof', 'wall'].flatMap((k) => (parts[k as Part] ? [[k, parts[k as Part]!] as const] : [])), entry.grey);
  }
}

/** One geometry out of several, so a house is one thing to draw; `grey` learns where its roof and walls begin. */
function join(parts: (readonly [string, THREE.BufferGeometry])[], grey: NonNullable<Model['grey']>): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), size = (k: string): number => parts.reduce((n, [, q]) => n + q.getAttribute(k).array.length, 0);
  const P = new Float32Array(size('position')), N = new Float32Array(size('normal')), C = new Uint8Array(size('color'));
  const I: number[] = [];
  let at = 0;
  for (const [k, q] of parts) {
    P.set(q.getAttribute('position').array, at * 3);
    N.set(q.getAttribute('normal').array, at * 3);
    C.set(q.getAttribute('color').array, at * 4);
    for (const i of q.getIndex()!.array) I.push(i + at);
    const n = q.getAttribute('position').count;
    if (k !== 'paint') grey[k as Part] = [at, n];
    at += n;
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  g.setIndex(I);
  return g;
}

const dyed = new Map<string, THREE.BufferGeometry>();
const PLAIN = { roof: '#dd6a4c', wall: '#fff0d6' };
/** How light the grey of a roof is on average, and how much of the play of its tiles is left: a roof is one calm plane, not a hundred tiles. */
const TILES = { light: 196, play: 0.45 };
/** The painted part of a model in these colours. Every copy in the same colours shares it. */
export function paintOf(name: string, dye?: Dye): THREE.BufferGeometry | undefined {
  const m = model(name);
  if (!m.grey || !m.paint) return m.paint;
  const want = { ...PLAIN, ...dye }, key = `${name} ${want.roof} ${want.wall} ${want.bold ?? ''}`;
  let g = dyed.get(key);
  if (!g) {
    g = new THREE.BufferGeometry();
    const was = m.paint.getAttribute('color').array, c = new Uint8Array(was), tone = new THREE.Color(), rgb: number[] = [];
    for (const k of ['roof', 'wall'] as const) {
      const [from, n] = m.grey[k] ?? [0, 0];
      tone.set(m.town ? hush(want[k], want.bold) : want[k]).toArray(rgb);
      let mean = 0;
      const calm = m.town && k === 'roof' && n > 0;
      if (calm) for (let i = from; i < from + n; i++) mean += was[i * 4] / n;
      for (let i = from; i < from + n; i++) for (let q = 0; q < 3; q++) {
        const grey = was[i * 4 + q];
        c[i * 4 + q] = (calm ? Math.min(255, TILES.light + ((grey - mean) * TILES.play * TILES.light) / mean) : grey) * rgb[q];
      }
    }
    g.setAttribute('position', m.paint.getAttribute('position'));
    g.setAttribute('normal', m.paint.getAttribute('normal'));
    g.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
    g.setIndex(m.paint.getIndex());
    dyed.set(key, g);
  }
  return g;
}

export const hasModel = (name: string): boolean => models.has(name);

export function model(name: string): Model {
  const m = models.get(name);
  if (!m) throw new Error(`No model named "${name}"`);
  return m;
}

const outfits = new Map<string, THREE.BufferGeometry>();
const furOf = new Map<string, number>();
const hsl = { h: 0, s: 0, l: 0 }, tint = new THREE.Color();
const read = (c: ArrayLike<number>, i: number): typeof hsl => tint.setRGB(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255).getHSL(hsl, THREE.LinearSRGBColorSpace);
/** The hue most of the head has: that is fur, and stays as it is. */
function fur(kind: string): number {
  let hue = furOf.get(kind);
  if (hue === undefined) {
    const c = model(`${kind}_head`).paint!.getAttribute('color').array, bins = new Float32Array(24);
    for (let i = 0; i < c.length / 4; i++) { const q = read(c, i); if (q.s > 0.12) bins[Math.floor(q.h * 24) % 24] += 1; }
    hue = (bins.reduce((best, n, i) => (n > bins[best] ? i : best), 0) + 0.5) / 24;
    furOf.set(kind, hue);
  }
  return hue;
}
/** The colour a piece of clothing takes: `turn` (0 to 1) further around the wheel, and never as loud as a street sign. */
export function recolour(c: THREE.Color, turn: number): THREE.Color {
  const { h, s, l } = c.getHSL(hsl, THREE.LinearSRGBColorSpace);
  return turn ? c.setHSL((h + turn) % 1, Math.min(s, 0.62), l, THREE.LinearSRGBColorSpace) : c;
}
/** A part of an animal in other clothes, `turn` as for `recolour`. */
export function clothed(kind: string, part: string, turn: number): THREE.BufferGeometry | undefined {
  const geo = models.get(`${kind}_${part}`)?.paint;
  if (!geo || !turn) return geo;
  const key = `${kind} ${part} ${turn}`;
  let g = outfits.get(key);
  if (!g) {
    const skin = fur(kind), c = new Uint8Array(geo.getAttribute('color').array);
    for (let i = 0; i < c.length / 4; i++) {
      const { h, s } = read(c, i), off = Math.abs(((h - skin + 1.5) % 1) - 0.5);
      if (s < 0.12 || off < 0.055) continue;
      recolour(tint, turn);
      c[i * 4] = tint.r * 255; c[i * 4 + 1] = tint.g * 255; c[i * 4 + 2] = tint.b * 255;
    }
    g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal']) g.setAttribute(k, geo.getAttribute(k));
    g.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
    g.setIndex(geo.getIndex());
    outfits.set(key, g);
  }
  return g;
}

/** One drawable copy of a model. */
/** Part of a character with the colours of the clothes turned; for pictures. */
export function inOtherClothes(name: string, turn: number): THREE.Group {
  const g = make(name, paint, false), [kind, part] = name.split('_'), other = clothed(kind, part, turn);
  if (other && part !== 'eyes') (g.children[0] as THREE.Mesh).geometry = other;
  return g;
}
export function make(name: string, mat: THREE.Material = paint, shadow = true, dye?: Dye): THREE.Group {
  const m = model(name), geo = paintOf(name, dye);
  const g = new THREE.Group();
  g.name = name;
  if (geo) {
    const a = new THREE.Mesh(geo, mat);
    a.castShadow = shadow;
    a.receiveShadow = true;
    g.add(a);
  }
  if (m.glow) g.add(new THREE.Mesh(m.glow, mat === houseMat ? paneMat : glowMat));
  return g;
}
