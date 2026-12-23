// Loads the models built by tools/art/build_town.py and the animals of build_folk.py. Every model is plain geometry with painted vertex colours;
// the parts named "glow" (windows, lamps, embers) are kept apart so they can light up at dusk.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import folkUrl from '../assets/folk.glb?url&inline';
import townUrl from '../assets/town.glb?url&inline';

export interface Model { paint?: THREE.BufferGeometry; glow?: THREE.BufferGeometry; pivot: THREE.Vector3 }
const models = new Map<string, Model>();
const newFolk = new Map<string, Model>();

/** Shared clock of the swaying plants. */
export const wind = { value: 0 };

const RIM = `
  { float rim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
    outgoingLight += diffuseColor.rgb * rim * vec3(0.55, 0.6, 0.75); }
  #include <opaque_fragment>`;

function paintMaterial(sway: number): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', RIM);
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
  m.customProgramCacheKey = () => `paint${sway}`;
  return m;
}
export const paint = paintMaterial(0);
export const treeMat = paintMaterial(0.007);
export const grassMat = paintMaterial(0.9);
export const cropMat = paintMaterial(0.12);
/** Watered soil. */
export const wetMat = paintMaterial(0);
wetMat.color.set('#a58a7c');
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });

const LIFT = 0.8;
function toFloat(src: THREE.BufferGeometry, m: THREE.Matrix4, pivot: THREE.Vector3): THREE.BufferGeometry {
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
  await Promise.all([load(townUrl, models), load(folkUrl, newFolk)]);
  const old = new Set([...models.keys()].filter((k) => k.endsWith('_body')).map((k) => k.slice(0, -5)));
  for (const [key, m] of newFolk) {
    const name = key.slice(2);      // the second cast is named n_<animal>_<part>
    if (!FIRST_CAST || !old.has(name.split('_')[0])) models.set(name, m);
  }
}

async function load(url: string, into: Map<string, Model>): Promise<void> {
  const bin = atob(url.slice(url.indexOf(',') + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(bytes.buffer, '');
  const nodes = gltf.parser.json.nodes as { name: string; extras?: { pivot?: number[] } }[];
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
    const entry = into.get(name) ?? { pivot };
    const geo = toFloat(o.geometry, o.matrixWorld, pivot);
    if ((o.material as THREE.Material).name.includes('glow')) entry.glow = geo;
    else entry.paint = geo;
    into.set(name, entry);
  });
}

export const hasModel = (name: string): boolean => models.has(name);

export function model(name: string): Model {
  const m = models.get(name);
  if (!m) throw new Error(`No model named "${name}"`);
  return m;
}

/** One drawable copy of a model. */
export function make(name: string, mat: THREE.Material = paint, shadow = true): THREE.Group {
  const m = model(name);
  const g = new THREE.Group();
  g.name = name;
  if (m.paint) {
    const a = new THREE.Mesh(m.paint, mat);
    a.castShadow = shadow;
    a.receiveShadow = true;
    g.add(a);
  }
  if (m.glow) g.add(new THREE.Mesh(m.glow, glowMat));
  return g;
}
