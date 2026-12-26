// The ground of a stage outdoors: a painted meadow, ways with soft edges and stones along them, and tufts and flowers wherever there is room.
import * as THREE from 'three';
import { paint, paintOf } from '../core/assets';

/** Numbers that look thrown, and are the same every time. */
const some = (i: number, k: number): number => (((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1) + 1) % 1;

/** So many metres are painted; then it begins anew. */
const TILE = 6;
let painted: THREE.CanvasTexture | null = null;
function meadow(): THREE.CanvasTexture {
  if (painted) return painted;
  const N = 768, cv = document.createElement('canvas'), c = cv.getContext('2d')!;
  cv.width = cv.height = N;
  c.fillStyle = '#a5cf68';
  c.fillRect(0, 0, N, N);
  // everything that crosses an edge is drawn on the other side as well
  const around = (x: number, y: number, r: number, f: (x: number, y: number) => void): void => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) if (x + ox > -r && x + ox < N + r && y + oy > -r && y + oy < N + r) f(x + ox, y + oy); };
  for (let i = 0; i < 26; i++) {
    const r = 70 + some(i, 1) * 130, tone = i % 2 ? '184,220,120' : '142,191,86';
    around(some(i, 2) * N, some(i, 3) * N, r, (x, y) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${tone},.5)`);
      g.addColorStop(1, `rgba(${tone},0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
  c.lineCap = 'round';
  for (let i = 0; i < 2600; i++) {
    const h = 9 + some(i, 4) * 15, lean = (some(i, 5) - 0.5) * 9;
    c.strokeStyle = `rgba(${['190,226,124', '132,182,78', '176,214,112', '120,170,72'][i % 4]},${0.25 + some(i, 6) * 0.4})`;
    c.lineWidth = 1.4 + some(i, 7) * 2;
    around(some(i, 8) * N, some(i, 9) * N, 26, (x, y) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, x + lean, y - h); c.stroke(); });
  }
  painted = new THREE.CanvasTexture(cv);
  painted.colorSpace = THREE.SRGBColorSpace;
  painted.wrapS = painted.wrapT = THREE.RepeatWrapping;
  painted.anisotropy = 8;
  return painted;
}

/** Grass from x to x and from z to z. */
export function lawn(s: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, y = -0.02): void {
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / TILE, -(z0 + (1 - uv.getY(i)) * (z1 - z0)) / TILE);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: meadow() }));
  m.rotation.x = -Math.PI / 2;
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = true;
  s.add(m);
}

/** A sandy way along some points, with stones at its edges. */
export function way(s: THREE.Object3D, points: [number, number][], wide = 1.3): void {
  const line: [number, number, number, number][] = [];
  points.slice(1).forEach(([x1, z1], k) => {
    const [x0, z0] = points[k], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 0.32));
    for (let i = k ? 1 : 0; i <= n; i++) line.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, -(z1 - z0) / l, (x1 - x0) / l]);
  });
  const strip = (half: number, y: number, color: string): void => {
    const at: number[] = [], faces: number[] = [];
    line.forEach(([x, z, nx, nz], i) => {
      // both ends are round
      const end = Math.min(i, line.length - 1 - i) * 0.32, h = half * Math.min(1, Math.sqrt(Math.max(0.02, end / half) * (2 - Math.min(1, end / half))));
      for (const side of [1, -1]) { const w = h + (some(i, side + 3) - 0.5) * 0.09; at.push(x + nx * w * side, y, z + nz * w * side); }
      if (i) { const a = i * 2; faces.push(a - 2, a - 1, a, a - 1, a + 1, a); }
    });
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setIndex(faces);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    s.add(m);
  };
  strip(wide / 2 + 0.09, 0.001, '#d3ba88');
  strip(wide / 2, 0.006, '#ecd9b4');
  const stones = line.flatMap(([x, z, nx, nz], i) => (i % 2 || i < 2 || i > line.length - 3 ? [] : [1, -1].filter((q) => some(i, q + 5) < 0.8).map((q) => [x + nx * q * (wide / 2 + 0.02), z + nz * q * (wide / 2 + 0.02), some(i, q + 7)] as const)));
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 9), new THREE.MeshLambertMaterial(), stones.length), o = new THREE.Object3D(), c = new THREE.Color();
  stones.forEach(([x, z, k], i) => {
    const r = 0.075 + k * 0.075;
    o.position.set(x, 0, z);
    o.scale.set(r * 1.25, 0.045 + k * 0.03, r);
    o.rotation.y = i * 1.7;
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(['#efe6d4', '#ddd2bd', '#e8dcc4', '#d2c8b6'][i % 4]));
  });
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  s.add(m);
}

/** One thing many times: [x, z, turned, size]. */
export function scatter(s: THREE.Object3D, name: string, list: [number, number, number, number][], y = 0): void {
  const geo = paintOf(name);
  if (!geo || !list.length) return;
  const m = new THREE.InstancedMesh(geo, paint, list.length), o = new THREE.Object3D();
  list.forEach(([x, z, r, k], i) => { o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.receiveShadow = true;
  m.frustumCulled = false;
  s.add(m);
}
/** `n` tufts and flowers from x to x and from z to z, where `free` has room for them. */
export function grow(s: THREE.Object3D, n: number, [x0, x1, z0, z1]: [number, number, number, number], free: (x: number, z: number) => boolean, y = 0): void {
  const tufts: [number, number, number, number][] = [], petals: [number, number, number, number][][] = [[], [], [], [], [], []];
  for (let i = 0; i < n; i++) {
    const a = (i * 0.618034) % 1, x = x0 + a * (x1 - x0), z = z0 + ((i * 0.754878) % 1) * (z1 - z0);
    if (!free(x, z)) continue;
    if (i % 5) tufts.push([x, z, i, 0.8 + some(i, 1) * 0.5]); else petals[Math.floor(some(i, 2) * 6)].push([x, z, i, 0.6 + some(i, 3) * 0.2]);
  }
  scatter(s, 'grass', tufts, y);
  petals.forEach((l, i) => scatter(s, `flower${i}`, l, y));
}
