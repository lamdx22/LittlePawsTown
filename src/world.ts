// The town itself: ground, water, where everything stands, what blocks the way, and the light of the day.
// x runs right, z runs towards the camera.
import * as THREE from 'three';
import { cropMat, glowMat, grassMat, make, model, paint, treeMat } from './assets';

export const FARM = { x: -13.2, z: 7.4, pitch: 1.62 };
export const STALL = { x: -3.1, z: -2.6, r: 0.28 };
export const SHOP_SPOT = new THREE.Vector3(-6.1, 0, -4.55);
export const STOVE = new THREE.Vector3(11.7, 0, -5.4);
export const POND = { x: 14.2, z: 8, rx: 6.2, rz: 4.7 };
export const DOCK = { x: 13.6, z0: 2.9, z1: 6.75, w: 0.72 };
export const FISH_SPOT = new THREE.Vector3(13.6, 0, 6.3);
export const SPAWN = new THREE.Vector3(-8.6, 0, 4.2);
const BOUNDS = { x0: -22, x1: 22, z0: -10.5, z1: 14.5 };

type Block = { x: number; z: number; r: number } | { x: number; z: number; hx: number; hz: number; a: number };
const blocks: Block[] = [];
/** Decorations the player put down; game.ts keeps it in step. */
export const decorBlocks: { x: number; z: number; r: number }[] = [];

export const scene = new THREE.Scene();
export const hemi = new THREE.HemisphereLight('#e6f4ff', '#c4cf8e', 2.5);
export const sun = new THREE.DirectionalLight('#fff0cf', 3.0);

let seed = 11;
const rand = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const span = (a: number, b: number): number => a + rand() * (b - a);
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const pondDist = (x: number, z: number): number => {
  const a = Math.atan2((z - POND.z) / POND.rz, (x - POND.x) / POND.rx);
  const wob = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5);
  return Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) / wob;
};

export function height(x: number, z: number): number {
  let h = 0;
  const out = Math.max(smooth(24, 46, Math.abs(x)), smooth(17, 40, z));
  h += out * (4.5 + 2.2 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) + 1.4 * Math.sin(x * 0.27 + z * 0.2));
  h += 0.1 * Math.sin(x * 0.7) * Math.cos(z * 0.6) * smooth(13, 20, Math.hypot(x, z));
  const shore = smooth(-17, -25, z + 1.6 * Math.sin(x * 0.17));
  h = h * (1 - shore) - 2.6 * shore;
  h -= 1.3 * (1 - smooth(0.8, 1.12, pondDist(x, z)));
  return h;
}

/** Ground under someone's feet: the dock is a little higher. */
export function floor(x: number, z: number): number {
  return Math.abs(x - DOCK.x) < DOCK.w + 0.15 && z > DOCK.z0 && z < DOCK.z1 + 0.4 ? 0.34 : 0;
}

export function onLand(x: number, z: number): boolean {
  if (x < BOUNDS.x0 || x > BOUNDS.x1 || z < BOUNDS.z0 || z > BOUNDS.z1) return false;
  return pondDist(x, z) > 1.06;
}

/** Push a walker of radius `r` out of whatever it stands in. */
export function collide(p: THREE.Vector3, r: number): void {
  for (let pass = 0; pass < 2; pass++) {
    for (const list of [blocks, decorBlocks]) {
      for (const b of list) {
        const dx = p.x - b.x, dz = p.z - b.z;
        if ('r' in b) {
          const d = Math.hypot(dx, dz), m = b.r + r;
          if (d < m) { const k = d > 1e-4 ? m / d : 1; p.x = b.x + (d > 1e-4 ? dx * k : m); p.z = b.z + dz * k; }
        } else {
          const c = Math.cos(b.a), s = Math.sin(b.a);
          const lx = dx * c - dz * s, lz = dx * s + dz * c;
          const ox = b.hx + r - Math.abs(lx), oz = b.hz + r - Math.abs(lz);
          if (ox > 0 && oz > 0) {
            let nx = lx, nz = lz;
            if (ox < oz) nx = Math.sign(lx || 1) * (b.hx + r); else nz = Math.sign(lz || 1) * (b.hz + r);
            p.x = b.x + nx * c + nz * s;
            p.z = b.z - nx * s + nz * c;
          }
        }
      }
    }
    // the pond, except along the dock
    const onDock = Math.abs(p.x - DOCK.x) < DOCK.w + 0.12 && p.z > DOCK.z0 - 0.4;
    if (onDock && pondDist(p.x, p.z) < 1.1) {
      p.x = Math.min(DOCK.x + DOCK.w - 0.2, Math.max(DOCK.x - DOCK.w + 0.2, p.x));
      p.z = Math.min(DOCK.z1 - 0.2, p.z);
    } else {
      const d = pondDist(p.x, p.z);
      if (d < 1.08) { const k = 1.08 / Math.max(d, 0.05); p.x = POND.x + (p.x - POND.x) * k; p.z = POND.z + (p.z - POND.z) * k; }
    }
    p.x = Math.min(BOUNDS.x1, Math.max(BOUNDS.x0, p.x));
    p.z = Math.min(BOUNDS.z1, Math.max(BOUNDS.z0, p.z));
  }
}

/** Is a circle free of buildings, water, beds and other decorations? */
export function isFree(x: number, z: number, r: number): boolean {
  if (!onLand(x, z) || (Math.abs(x - DOCK.x) < 1.4 && z > 1.4)) return false;
  if (Math.abs(x - FARM.x) < 3.6 + r && Math.abs(z - FARM.z) < 3.6 + r) return false;
  const p = new THREE.Vector3(x, 0, z);
  collide(p, r * 0.9);
  return Math.hypot(p.x - x, p.z - z) < 0.02;
}

export const bedPos = (i: number): THREE.Vector3 => {
  // the first six beds are the middle two rows, then the garden grows around them
  const order = [[0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3]];
  const [c, r] = order[i];
  return new THREE.Vector3(FARM.x + (c - 1.5) * FARM.pitch, 0, FARM.z + (r - 1.5) * FARM.pitch);
};

// ───────────────────────── ground ─────────────────────────
const GW = 150, GD = 120, GZ = -4;

const PATHS: [number, number][][] = [
  [[-17, 0.6], [-13, 1.7], [-8.6, 1.6], [-4, 0.4], [0, -0.6]],
  [[-9.4, 1.6], [-9.2, 4], [-9.2, 8.5]],
  [[0, -0.6], [5, 0], [9, 0.3], [13.6, 1.3], [13.6, 3.4]],
  [[0, -1], [0.2, -5], [0.3, -9.4]],
  [[-2, -1], [-5, -3], [-6.8, -5]],
  [[2, -1], [6, -2.6], [9, -4.6], [11.7, -4.4]],
  [[0, 0], [0.6, 5], [-1, 10], [0.5, 16], [0, 30]],
  [[9, 0.3], [14, -2], [17.5, -8.5]],
];

function groundTexture(): THREE.Texture {
  const W = 2048, H = 1640;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  const X = (x: number): number => (x / GW + 0.5) * W;
  const Y = (z: number): number => ((z - GZ) / GD + 0.5) * H;
  const U = W / GW;
  const blob = (x: number, z: number, r: number, col: string, a: number): void => {
    c.globalAlpha = a; c.fillStyle = col;
    c.beginPath(); c.ellipse(X(x), Y(z), r * U, r * U * span(0.55, 0.9), rand() * 3, 0, 7); c.fill();
  };
  c.fillStyle = '#97bf62'; c.fillRect(0, 0, W, H);
  const greens = ['#a3c96a', '#8bb658', '#b0d376', '#82ad54', '#9bc261', '#bcd982'];
  for (let i = 0; i < 5200; i++) blob(span(-75, 75), span(-64, 56), span(0.3, 2.2), greens[(rand() * 6) | 0], 0.16);
  // far wheat fields, as strips
  for (const [x, z, w, d, a] of [[33, -9, 13, 8, 0.3], [-36, 4, 12, 9, -0.2], [36, 6, 12, 7, 0.1], [-33, -10, 11, 6, 0.25]]) {
    c.save(); c.translate(X(x), Y(z)); c.rotate(a);
    for (let i = 0; i < 12; i++) {
      c.globalAlpha = 0.85; c.fillStyle = i % 2 ? '#f2cb62' : '#e3b44e';
      c.fillRect((-w / 2 + (i * w) / 12) * U, (-d / 2) * U, (w / 12) * U + 1, d * U);
    }
    c.restore();
  }
  const stroke = (pts: [number, number][], w: number, cols: string[], a: number, j: number): void => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.16);
      for (let k = 0; k < n; k++) {
        const t = k / n;
        blob(x0 + (x1 - x0) * t + span(-j, j), z0 + (z1 - z0) * t + span(-j, j), w * span(0.75, 1.05), cols[(rand() * cols.length) | 0], a);
      }
    }
  };
  // paths: a dark grassy rim, then sand
  for (const p of PATHS) stroke(p, 1.12, ['#7fae48', '#8ab950'], 0.25, 0.22);
  blob(-0.6, -1.6, 7.4, '#86b54c', 0.5);
  for (const p of PATHS) stroke(p, 0.82, ['#e8cc9c', '#dfc08d', '#f0d8ac'], 0.55, 0.16);
  // the square: sand, then cobbles in rings
  for (let i = 0; i < 240; i++) { const a = rand() * 6.3, r = Math.sqrt(rand()) * 6; blob(-0.6 + Math.cos(a) * r, -1.6 + Math.sin(a) * r * 0.86, span(0.5, 1.1), ['#e6cc9f', '#dcbf92', '#edd6ad'][(rand() * 3) | 0], 0.6); }
  for (let ring = 0.45; ring < 6.6; ring += 0.52) {
    const n = Math.round(ring * 11);
    for (let i = 0; i < n; i++) {
      if (rand() < 0.1 + ring * 0.035) continue;
      const a = (i / n) * 6.283 + ring;
      const x = -0.6 + Math.cos(a) * ring + span(-0.05, 0.05), z = -1.6 + Math.sin(a) * ring * 0.88 + span(-0.05, 0.05);
      const r = span(0.19, 0.25);
      blob(x, z + 0.05, r * 1.08, '#c2a478', 0.7);
      blob(x, z, r, ['#f4e7cc', '#eadbbd', '#fbf1db', '#e2d2b4'][(rand() * 4) | 0], 1);
    }
  }
  // stepping stones along the paths
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) {
    const n = Math.ceil(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) / 0.55);
    for (let k = 0; k < n; k++) if (rand() < 0.6) {
      const t = k / n, x = p[i][0] + (p[i + 1][0] - p[i][0]) * t + span(-0.45, 0.45), z = p[i][1] + (p[i + 1][1] - p[i][1]) * t + span(-0.3, 0.3);
      const r = span(0.12, 0.26);
      blob(x, z + 0.04, r * 1.1, '#c2a478', 0.55); blob(x, z, r, ['#f6ead0', '#eadcbe'][(rand() * 2) | 0], 0.95);
    }
  }
  // tilled earth of the garden
  for (let i = 0; i < 420; i++) blob(FARM.x + span(-3.6, 3.6), FARM.z + span(-3.6, 3.6), span(0.3, 0.8), ['#bd8d5b', '#b08253', '#c99a67'][(rand() * 3) | 0], 0.5);
  // shores
  for (let i = 0; i < 900; i++) {
    const a = rand() * 6.3, k = span(0.8, 1.13);
    blob(POND.x + Math.cos(a) * POND.rx * k, POND.z + Math.sin(a) * POND.rz * k, span(0.25, 0.6), ['#f0dba8', '#e6ce98', '#d6c98a'][(rand() * 3) | 0], 0.5);
  }
  for (let i = 0; i < 2600; i++) { const x = span(-75, 75); blob(x, span(-64, -18.4) - 1.6 * Math.sin(x * 0.17), span(0.5, 1.6), ['#f6e4b2', '#eed8a0'][(rand() * 2) | 0], 0.6); }
  c.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function ground(): void {
  const g = new THREE.PlaneGeometry(GW, GD, 150, 120);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, GZ);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: groundTexture() }));
  m.receiveShadow = true;
  scene.add(m);
}

// ───────────────────────── water ─────────────────────────
const waterTime = { value: 0 };
export const waterTint = { value: new THREE.Color(1, 1, 1) };
function water(geo: THREE.BufferGeometry, shallow: string, deep: string, shore: string): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { t: waterTime, tint: waterTint, a: { value: new THREE.Color(shallow) }, b: { value: new THREE.Color(deep) } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `
      uniform float t; uniform vec3 a; uniform vec3 b; uniform vec3 tint; varying vec3 w;
      vec2 h2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5); }
      float cell(vec2 p){ vec2 i=floor(p), f=fract(p); float d=1., e=1.;
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=h2(i+g); o=.5+.4*sin(t*.7+6.28*o); float q=length(g+o-f); if(q<d){e=d;d=q;} else e=min(e,q); }
        return e-d; }
      void main(){
        float depth = ${shore};
        vec2 p = w.xz;
        float c = 1. - smoothstep(.02,.1, cell(p*.75 + vec2(sin(p.y*.7+t*.4), cos(p.x*.6+t*.3))*.25));
        vec3 col = mix(a,b,smoothstep(0.,1.,depth));
        col += c * .16 * vec3(.8,1.,1.);
        float edge = depth + .035*sin(p.x*3.+t)*cos(p.y*2.6-t*.8);
        float foam = smoothstep(.085,.05,edge) + .55*smoothstep(.03,.0,abs(edge-.17-.03*sin(t*.9)));
        col = mix(col, vec3(1.,.99,.94), clamp(foam,0.,1.)*.75);
        gl_FragColor = vec4(col*tint, mix(.78,.96,smoothstep(0.,.5,depth)) * smoothstep(-.012,.012,depth + .02*sin(p.x*2.2+t*.7)*sin(p.y*2.+t*.5)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  scene.add(m);
  return m;
}

// ───────────────────────── placing things ─────────────────────────
export function put(name: string, x: number, z: number, rot = 0, s = 1, mat: THREE.Material = paint, y = 0): THREE.Group {
  const g = make(name, mat);
  g.position.set(x, y, z);
  g.rotation.y = rot;
  g.scale.setScalar(s);
  g.traverse((o) => { o.updateMatrix(); });
  scene.add(g);
  return g;
}
const wall = (x: number, z: number, r: number): void => { blocks.push({ x, z, r }); };
const box = (x: number, z: number, hx: number, hz: number, a = 0): void => { blocks.push({ x, z, hx, hz, a }); };

function scatter(name: string, mat: THREE.Material, spots: { x: number; z: number; s: number; r?: number }[], shadow = false): void {
  const g = model(name).paint!;
  // one draw per region, so what is off screen is skipped
  const cells = new Map<string, typeof spots>();
  for (const s of spots) { const k = `${Math.floor(s.x / 16)},${Math.floor(s.z / 16)}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(s); }
  const o = new THREE.Object3D();
  for (const list of cells.values()) {
    const m = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach((s, i) => {
      o.position.set(s.x, height(s.x, s.z), s.z);
      o.rotation.y = s.r ?? rand() * 6.3;
      o.scale.setScalar(s.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    scene.add(m);
  }
}

const nearPath = (x: number, z: number): number => {
  let best = 99;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1];
    const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return best;
};

export let blades: THREE.Object3D;
let boat: THREE.Group;
const smokes: { m: THREE.Mesh; o: THREE.Vector3; t: number }[] = [];
const flies: { g: THREE.Group; c: THREE.Vector3; p: number }[] = [];

export function buildWorld(): void {
  scene.background = new THREE.Color('#bfe6fa');
  scene.fog = new THREE.Fog('#b9dbe6', 38, 95);
  scene.add(hemi, sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 3;
  sun.shadow.intensity = 0.72;
  const sc = sun.shadow.camera;
  sc.left = -19; sc.right = 19; sc.top = 19; sc.bottom = -19; sc.near = 1; sc.far = 70;

  ground();
  const pond = new THREE.CircleGeometry(1, 48);
  pond.rotateX(-Math.PI / 2); pond.scale(POND.rx * 1.12, 1, POND.rz * 1.12); pond.translate(POND.x, -0.2, POND.z);
  const ang = `atan((w.z-${POND.z.toFixed(2)})/${POND.rz.toFixed(2)},(w.x-${POND.x.toFixed(2)})/${POND.rx.toFixed(2)})`;
  water(pond, '#a5ebe0', '#52b9d2', `(.965 - length((w.xz-vec2(${POND.x.toFixed(2)},${POND.z.toFixed(2)}))/vec2(${POND.rx.toFixed(2)},${POND.rz.toFixed(2)}))/(1.+.05*sin(${ang}*3.+1.)+.035*sin(${ang}*5.)))*1.6`);
  const sea = new THREE.PlaneGeometry(260, 110); sea.rotateX(-Math.PI / 2); sea.translate(0, -0.75, -76);
  water(sea, '#96e4e4', '#4aaada', '(-(w.z + 1.6*sin(w.x*.17)) - 20.2)*.07');

  // buildings; each block reaches back, so nobody walks where the camera cannot see them
  put('hall', 0.4, -12.2); box(0.4, -12.4, 2.7, 2.6);
  put('shop', -8.2, -7.9, 0.3); box(-8.2, -8.4, 2.6, 2.4, 0.3); wall(-5.2, -7.6, 0.8);
  put('kitchen', 9.0, -8.2, -0.3); box(9, -8.7, 2.1, 2.2, -0.3); wall(11.95, -6.2, 0.62);
  put('home', -17.2, -3.2, 0.32); box(-17.2, -4.4, 2.3, 2.9, 0.32); box(-18.1, -0.9, 0.85, 0.5, 0.32);
  const mill = put('windmill_body', 18.6, -11.5, -0.25); wall(18.6, -11.5, 1.75);
  blades = make('windmill_blades');
  blades.position.copy(model('windmill_blades').pivot);
  mill.add(blades);

  // the square
  put('stall', STALL.x, STALL.z, STALL.r); box(STALL.x, STALL.z, 1.55, 0.62, STALL.r);
  put('stall2', 3.7, -4.0, -0.42); box(3.7, -4.0, 1.3, 0.62, -0.42);
  put('stall3', 5.6, 0.9 - 2.2, -1.0); box(5.6, -1.3, 1.3, 0.62, -1.0);
  put('well', -0.2, -6.2, 0.1, 0.92); wall(-0.2, -6.2, 0.85);
  const goods = (x: number, z: number, r: number, list: [string, number][]): void => {
    const g = new THREE.Group();
    list.forEach(([n, ox]) => { const c = make(n); c.position.set(ox, 0.9, 0.1); c.scale.setScalar(0.95); c.rotation.x = 0.12; g.add(c); });
    g.position.set(x, 0, z); g.rotation.y = r; scene.add(g);
  };
  goods(3.7, -4.0, -0.42, [['crate0', -0.75], ['crate2', 0.02], ['crate1', 0.78]]);
  goods(5.6, -1.3, -1.0, [['crate3', -0.75], ['crate1', 0.02], ['crate2', 0.78]]);
  for (const [n, x, z, r] of [['barrel', -5.2, -3.3, 0], ['crate1', -5.5, -2.35, 0.7], ['barrel', 2.1, -5.1, 0], ['crate0', 5.7, -3.4, -0.9], ['crate2', 6.9, 0.3, -0.4]] as const) { put(n, x, z, r); wall(x, z, 0.4); }
  for (const [x, z] of [[-6.4, 1.5], [4.6, 2.6], [-2.8, -8.3], [3.9, -8.2], [-14.3, 0.3], [11.4, 1.9]]) { put('lantern', x, z, x < 0 ? 0 : Math.PI); wall(x, z, 0.2); }
  for (const [x, z, r] of [[-4.6, 2.9, 2.7], [2.6, 3.5, -2.8]]) { put('bench', x, z, r); wall(x, z, 0.5); }
  // bunting between poles
  for (const [ax, az, bx, bz] of [[-6.9, -0.6, -0.3, 1.9], [-0.3, 1.9, 6.6, 1.5]]) {
    const L = Math.hypot(bx - ax, bz - az);
    const b = put('bunting', (ax + bx) / 2, (az + bz) / 2, -Math.atan2(bz - az, bx - ax), 1, paint, 3.25);
    b.scale.x = L / 7;
  }
  for (const [x, z] of [[-6.9, -0.6], [-0.3, 1.9], [6.6, 1.5]]) { put('pole', x, z); wall(x, z, 0.2); }
  put('signpost', 0.95, 4.2, 0.2); wall(0.95, 4.2, 0.2);

  // home and garden
  put('mailbox', -14.9, -1.1, 0.4); wall(-14.9, -1.1, 0.25);
  for (const x of [-16.1, -14.1, -12.1]) put('fence', x, 3.55 + 0.2);
  for (const x of [-16.1, -14.1, -12.1, -10.1]) put('fence', x, 11.15);
  for (const z of [4.8, 6.8, 8.8, 10.2]) put('fence', -17.15, z, Math.PI / 2);
  box(-14.1, 3.75, 3.1, 0.1); box(-13.1, 11.15, 4.1, 0.1); box(-17.15, 7.5, 0.1, 3.8);
  put('scarecrow', -16.55, 4.4, 0.35); wall(-16.55, 4.4, 0.2);
  put('barrel', -9.7, 10.5); wall(-9.7, 10.5, 0.35);

  // the pond
  put('dock', DOCK.x, DOCK.z0);
  boat = put('boat', 17.4, 8.6, 0.7, 1.1, paint, -0.32);
  for (const [x, z, s] of [[11.2, 10.3, 1.1], [11.8, 10.8, 0.8], [18.2, 5.9, 1], [10.1, 8.9, 0.7], [16.2, 11.1, 0.9]]) put('lily', x, z, rand() * 6, s, paint, -0.17);
  scatter('reed', cropMat, [[8.1, 6.9], [8.0, 9.6], [9.4, 11.6], [19.9, 10], [20.3, 7.2], [18.6, 4.1], [10.6, 4.3], [16.6, 12.4]].map(([x, z]) => ({ x, z, s: span(0.9, 1.3) })));

  // trees: a few in town, a ring around it
  const trees: [string, number, number, number][] = [
    ['tree0', -12.2, -5.8, 1.15], ['tree1', -21, 1.6, 1.1], ['tree0', -4.6, -10.4, 0.95], ['tree1', 5.1, -11, 1.05], ['tree0', 14.2, -6.2, 1.05], ['tree1', 7.4, -9.9, 0.85],
    ['tree0', -20.6, 12.4, 1.25], ['tree1', -7.4, 18.4, 0.95], ['tree0', 8.4, 18.6, 1.1], ['tree0', 21.4, 2.2, 1.2], ['tree1', 21.6, 13.6, 1.2], ['tree1', -13.5, -9.6, 1.15],
    ['cypress', -11.6, -8.8, 1.2], ['cypress', -4.6, -8.3, 0.95], ['cypress', 4.6, -9.5, 1.1], ['cypress', 13.7, -9.8, 1.3], ['cypress', 14.9, -9.2, 1.05], ['cypress', -21, -5.4, 1.3], ['cypress', -20.9, -3.6, 1.05], ['cypress', 22, -4, 1.2],
  ];
  for (const [n, x, z, s] of trees) { put(n, x, z, rand() * 6, s, treeMat); wall(x, z, n === 'cypress' ? 0.45 * s : 0.42 * s); }
  const far: Record<string, { x: number; z: number; s: number }[]> = { tree0: [], tree1: [], cypress: [] };
  for (let i = 0; i < 150 && far.tree0.length + far.tree1.length < 46; i++) {
    const a = rand() * 6.283, d = span(25, 44);
    const x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d * 0.72 + 1;
    if (z < -15.5 || (Math.abs(x) < 25 && z > -14 && z < 17) || (z > 17 && Math.abs(x) < 14)) continue;
    far[rand() < 0.3 ? 'cypress' : rand() < 0.5 ? 'tree0' : 'tree1'].push({ x, z, s: span(1, 1.6) });
  }
  for (const n of Object.keys(far)) if (far[n].length) scatter(n, treeMat, far[n], false);

  // low green, kept off paths, beds and buildings
  const open = (x: number, z: number, r: number): boolean => nearPath(x, z) > 0.95 + r && Math.hypot(x + 0.6, (z + 1.6) * 1.1) > 6.6 + r && pondDist(x, z) > 1.12
    && !(Math.abs(x - FARM.x) < 3.9 && Math.abs(z - FARM.z) < 3.9) && z > -17;
  const pick = (n: number, r: number, s0: number, s1: number, town = false): { x: number; z: number; s: number }[] => {
    const out: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < n * 6 && out.length < n; i++) {
      const x = span(-27, 27), z = span(-15, 17);
      const p = new THREE.Vector3(x, 0, z);
      if (!open(x, z, r)) continue;
      if (town) { let bad = false; for (const b of blocks) if (Math.hypot(x - b.x, z - b.z) < ('r' in b ? b.r : Math.max(b.hx, b.hz)) + 0.3) { bad = true; break; } if (bad) continue; }
      out.push({ x: p.x, z: p.z, s: span(s0, s1) });
    }
    return out;
  };
  scatter('grass', grassMat, pick(1500, 0, 0.7, 1.35));
  for (let i = 0; i < 4; i++) {
    // flowers grow in drifts
    const spots = pick(14, 0.2, 1, 1).flatMap((c) => Array.from({ length: 7 }, () => ({ x: c.x + span(-0.9, 0.9), z: c.z + span(-0.7, 0.7), s: span(0.8, 1.25) }))).filter((s) => open(s.x, s.z, 0));
    scatter(`flower${i}`, grassMat, spots);
  }
  // bushes hug the edges and the walls
  const bush = [[-14.2, -5.4], [-19.9, -0.2], [-11, -7.3], [-5.0, -9.2], [6.3, -9.9], [12.6, -8.2], [21, -1], [20.8, 12], [-21.3, 8.5], [-6.6, 12.6], [5.4, 12.9], [16.3, -10.6], [-20.8, 5.2], [7.3, 11.4], [-3.1, 7.6]];
  const rose = [[-14.6, -3.9], [-20, 0.6], [2.9, -10], [-2.5, -10], [6.4, -7.4], [-11.5, -5.0], [3.2, 5.8]];
  scatter('bush', treeMat, bush.map(([x, z]) => ({ x, z, s: span(0.95, 1.4) })), true);
  scatter('flowerbush', treeMat, rose.map(([x, z]) => ({ x, z, s: span(0.9, 1.2) })), true);
  for (const [x, z] of [...bush, ...rose]) wall(x, z, 0.55);
  const rocks = [[9.6, 3.9, 0.7], [19.6, 4.4, 0.9], [8.6, 11.9, 0.8], [-22, -8, 1.4], [15.6, 13.2, 0.8], [20.9, -7.6, 1.2]];
  scatter('rock0', paint, rocks.filter((_, i) => i % 2 === 0).map(([x, z, s]) => ({ x, z, s })), true);
  scatter('rock1', paint, rocks.filter((_, i) => i % 2 === 1).map(([x, z, s]) => ({ x, z, s })), true);
  for (const [x, z, s] of rocks) wall(x, z, 0.55 * s);

  // far hills over the sea, soft in the haze
  const hill = new THREE.MeshLambertMaterial({ color: '#a5cf94' });
  for (const [x, z, r, h] of [[-62, -62, 24, 15], [-34, -78, 20, 10], [58, -60, 26, 18], [30, -84, 18, 9]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), hill);
    m.position.set(x, -3, z); m.scale.set(r, h, r * 0.6); scene.add(m);
  }

  // chimney smoke and butterflies
  const puff = new THREE.IcosahedronGeometry(0.2, 2);
  for (const [x, y, z] of [[-15.7, 5.4, -3.0], [8.2, 5.2, -7.4], [11.95, 1.2, -6.2]]) for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(puff, new THREE.MeshLambertMaterial({ color: '#fff6ea', emissive: '#6b6470', transparent: true }));
    smokes.push({ m, o: new THREE.Vector3(x, y, z), t: i / 4 }); scene.add(m);
  }
  const wing = new THREE.CircleGeometry(0.09, 8); wing.scale(1, 1.3, 1); wing.translate(0.08, 0, 0); wing.rotateX(-Math.PI / 2);
  for (const [x, z, col] of [[-10.5, 2.8, '#fff3c4'], [3.4, 6, '#f5a9c0'], [-5, 7.4, '#fff3c4'], [9.6, 2.4, '#b9d4ff'], [-15, 1.4, '#f5a9c0']] as const) {
    const mat = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide });
    const g = new THREE.Group();
    const a = new THREE.Mesh(wing, mat), b = new THREE.Mesh(wing, mat); b.scale.x = -1;
    g.add(a, b); scene.add(g);
    flies.push({ g, c: new THREE.Vector3(x, 1, z), p: rand() * 9 });
  }
}

// ───────────────────────── time of day ─────────────────────────
interface Mood { sun: THREE.Color; sky: THREE.Color; amb: THREE.Color; i: number; h: number; glow: number }
const mood = (s: string, k: string, a: string, i: number, h: number, glow: number): Mood => ({ sun: new THREE.Color(s), sky: new THREE.Color(k), amb: new THREE.Color(a), i, h, glow });
const DAY: Mood[] = [
  // always a bright day: morning, noon, golden afternoon, pink evening; never night
  mood('#fff4dc', '#bfe6fa', '#e6f4ff', 3.3, 2.5, 1),
  mood('#fffaf0', '#b4e2fb', '#eaf6ff', 3.5, 2.6, 1),
  mood('#ffe2b0', '#ffe3c0', '#fff0dc', 3.3, 2.4, 1.15),
  mood('#ffd0b8', '#f7cfdc', '#ffe6f0', 2.8, 2.4, 1.3),
];
export const DAY_LENGTH = 300;
const tmp = new THREE.Color();
export function setTime(sec: number): void {
  const f = ((sec % DAY_LENGTH) / DAY_LENGTH) * DAY.length;
  const a = DAY[Math.floor(f) % DAY.length], b = DAY[(Math.floor(f) + 1) % DAY.length];
  const t = smooth(0.35, 1, f % 1);
  const n = (p: number, q: number): number => p + (q - p) * t;
  sun.color.lerpColors(a.sun, b.sun, t);
  hemi.color.lerpColors(a.amb, b.amb, t);
  sun.intensity = n(a.i, b.i);
  hemi.intensity = n(a.h, b.h);
  (scene.background as THREE.Color).lerpColors(a.sky, b.sky, t);
  (scene.fog as THREE.Fog).color.lerpColors(a.sky, b.sky, t).lerp(tmp.set('#ffffff'), 0.12);
  glowMat.color.setScalar(n(a.glow, b.glow));
  waterTint.value.copy(sun.color).lerp(tmp.set('#ffffff'), 0.5).multiplyScalar(0.62 + 0.15 * sun.intensity);
}

export function tickWorld(dt: number, now: number): void {
  waterTime.value = now;
  blades.rotation.z -= dt * 0.45;
  boat.position.y = -0.32 + Math.sin(now * 1.1) * 0.035;
  boat.rotation.z = Math.sin(now * 0.8) * 0.04;
  for (const s of smokes) {
    s.t = (s.t + dt * 0.16) % 1;
    s.m.position.set(s.o.x + Math.sin(now * 0.5 + s.t * 4) * 0.2 * s.t + s.t * 0.7, s.o.y + s.t * 2.3, s.o.z);
    s.m.scale.setScalar(0.5 + s.t * 1.7);
    (s.m.material as THREE.MeshLambertMaterial).opacity = 0.75 * Math.sin(Math.PI * Math.min(1, s.t * 1.02));
  }
  for (const f of flies) {
    const t = now * 0.35 + f.p;
    f.g.position.set(f.c.x + Math.sin(t) * 1.8, 0.9 + Math.sin(t * 2.7) * 0.35, f.c.z + Math.sin(t * 1.6) * 1.2);
    f.g.rotation.y = Math.atan2(Math.cos(t) * 1.8, Math.cos(t * 1.6) * 1.9);
    const w = Math.sin(now * 14 + f.p) * 0.9;
    f.g.children[0].rotation.z = w;
    f.g.children[1].rotation.z = -w;
  }
}
