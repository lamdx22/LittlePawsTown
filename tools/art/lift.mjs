// Two faces in the very same plane flicker when the camera moves: the graphics card cannot tell which of them is in front.
// Finds them in the models as Blender wrote them, and lifts one by a few millimetres: the one that already lies a hair higher, or else
// the smaller one, which is the detail on the larger one; of two that are about as large, the one that was made later.
//   node tools/art/lift.mjs town city …    before they are packed (`npm run art:pack…` does it)
//   node tools/art/lift.mjs --look town    only says what it would do
// Doing it twice changes nothing.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** How far one face is lifted off the other, and how close two may be before that, in metres. */
const LIFT = 0.004, CLOSE = 0.0015;
/** Below this no hand has put one above the other: it is how numbers are rounded. */
const SAME = 0.0001, SKIN = 0.04;
/** Overlaps smaller than this are not seen, in square metres. */
const SPECK = 0.00002;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Whether a point lies just under the skin of something: whoever leaves it in this direction soon comes out through a face from behind.
 * Deeper down it does not matter, because nothing is lifted that far; and a roof further out hides nothing from whoever stands in the street. */
function buried(p, dir, tris) {
  let near = SKIN, out = false;
  for (const { n, d, a, e, f } of tris) {
    const s = dot(n, dir);
    if (Math.abs(s) < 1e-6) continue;
    const t = (d - dot(n, p)) / s;
    if (t <= 0 || t >= near) continue;
    const w = [p[0] + dir[0] * t - a[0], p[1] + dir[1] * t - a[1], p[2] + dir[2] * t - a[2]], ee = dot(e, e), ef = dot(e, f), ff = dot(f, f), we = dot(w, e), wf = dot(w, f), q = ee * ff - ef * ef, u = (we * ff - wf * ef) / q, v = (wf * ee - we * ef) / q;
    if (u >= 0 && v >= 0 && u + v <= 1) { near = t; out = s > 0; }
  }
  return out;
}

/** The area that two triangles in a plane share, and its middle. */
function shared(a, b) {
  let p = a;
  for (let i = 0; i < 3 && p.length; i++) {
    const [x0, y0] = b[i], [x1, y1] = b[(i + 1) % 3], side = ([x, y]) => (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0), out = [];
    p.forEach((q, k) => {
      const r = p[(k + 1) % p.length], s = side(q), t = side(r);
      if (s >= 0) out.push(q);
      if ((s > 0 && t < 0) || (s < 0 && t > 0)) out.push([q[0] + ((r[0] - q[0]) * s) / (s - t), q[1] + ((r[1] - q[1]) * s) / (s - t)]);
    });
    p = out;
  }
  let area = 0; const mid = [0, 0];
  p.forEach(([x, y], k) => { const [u, v] = p[(k + 1) % p.length]; area += x * v - u * y; mid[0] += x / p.length; mid[1] += y / p.length; });
  return { area: area / 2, mid };
}

/** `parts`: [{ pos: Float32Array, index }] of one model, changed in place. Gives back how much of it lay twice in one plane. */
function settle(parts) {
  let first = 0;
  for (let round = 0; round < 6; round++) {
    // corners in the same place are one corner; what hangs together by its corners is one piece
    const ids = new Map(), at = [], root = [], find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
    const corner = parts.map(({ pos }) => Array.from({ length: pos.length / 3 }, (_, i) => {
      const q = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], key = q.map((c) => Math.round(c * 2e4)).join();
      if (!ids.has(key)) { ids.set(key, at.length); root.push(at.length); at.push(q); }
      return ids.get(key);
    }));
    const tris = [];
    parts.forEach(({ index }, k) => {
      for (let i = 0; i < index.length; i += 3) {
        const v = [corner[k][index[i]], corner[k][index[i + 1]], corner[k][index[i + 2]]], [a, b, c] = v.map((q) => at[q]);
        root[find(v[0])] = find(v[1]); root[find(v[1])] = find(v[2]);
        const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n);
        // nobody ever looks at a face from below
        if (l < 1e-8 || n[1] < -0.6 * l) continue;
        tris.push({ v, n: n.map((q) => q / l), area: l / 2, d: dot(n, a) / l, a, e: sub(b, a), f: sub(c, a), made: tris.length });
      }
    });
    // by plane: the way it faces, and how far out it lies
    const planes = new Map();
    for (const t of tris) {
      const key = t.n.map((c) => Math.round(c * 50)).join();
      (planes.get(key) ?? planes.set(key, []).get(key)).push(t);
    }
    const moves = new Map(); let twice = 0;
    for (const list of planes.values()) {
      list.sort((a, b) => a.d - b.d);
      // each piece's share of this plane, and which pieces lie over each other
      const pairs = new Map(), over = new Map(), size = new Map(), high = new Map(), faces = new Map(), key = (t) => `${find(t.v[0])} ${Math.round(t.d / CLOSE / 2)}`;
      for (const t of list) { t.key = key(t); size.set(t.key, (size.get(t.key) ?? 0) + t.area); high.set(t.key, Math.max(high.get(t.key) ?? -Infinity, t.d)); (faces.get(t.key) ?? faces.set(t.key, []).get(t.key)).push(t); }
      const n = list[0].n, u = Math.abs(n[1]) < 0.9 ? cross(n, [0, 1, 0]) : cross(n, [1, 0, 0]), lu = Math.hypot(...u), U = u.map((c) => c / lu), W = cross(n, U);
      for (const t of list) { t.flat = t.v.map((q) => [dot(at[q], U), dot(at[q], W)]); t.box = [0, 1].flatMap((k) => [Math.min(...t.flat.map((q) => q[k])), Math.max(...t.flat.map((q) => q[k]))]); }
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j].d - list[i].d < CLOSE; j++) {
        const a = list[i], b = list[j];
        if (a.key === b.key || dot(a.n, b.n) < 0.9998 || a.box[0] >= b.box[1] || b.box[0] >= a.box[1] || a.box[2] >= b.box[3] || b.box[2] >= a.box[3]) continue;
        const { area: both, mid } = shared(a.flat, b.flat);
        if (both < SPECK) continue;
        const two = [a.key, b.key].sort().join('|'), sum = pairs.get(two) ?? pairs.set(two, { a, b, all: 0, seen: 0 }).get(two);
        sum.all += both;
        if (!buried([0, 1, 2].map((k) => U[k] * mid[0] + W[k] * mid[1] + n[k] * (b.d + CLOSE)), n, tris)) sum.seen += both;
      }
      // what lies inside something else is never seen
      for (const { a, b, all, seen } of pairs.values()) {
        if (seen < all * 0.15) continue;
        twice += seen;
        for (const [p, q] of [[a, b], [b, a]]) (over.get(p.key) ?? over.set(p.key, new Set()).get(p.key)).add(q.key);
      }
      // from the lowest up, and the largest first: each comes to lie clear of what is under it
      const to = new Map(), alike = (a, b) => Math.abs(Math.log(size.get(a) / size.get(b))) < 0.2;
      for (const k of [...over.keys()].sort((a, b) => Math.round((high.get(a) - high.get(b)) / SAME) || (!alike(a, b) ? size.get(b) - size.get(a) : faces.get(a)[0].made - faces.get(b)[0].made))) {
        const now = high.get(k), under = [...over.get(k)].filter((q) => to.has(q));
        let up = Math.max(now, ...under.filter((q) => !alike(k, q) || now - high.get(q) > SAME).map((q) => to.get(q) + LIFT));
        // beside its like it only has to be on another level, or a row of them would climb like stairs
        while (under.some((q) => Math.abs(to.get(q) - up) < LIFT * 0.9)) up += LIFT;
        to.set(k, up);
        if (up > now) for (const t of faces.get(k)) for (const v of t.v) { const m = moves.get(v) ?? moves.set(v, []).get(v); if (!m.some((q) => dot(q.n, t.n) > 0.99)) m.push({ n: t.n, by: up - now }); }
      }
    }
    if (!round) first = twice;
    if (!moves.size) return { first, left: 0, rounds: round };
    parts.forEach(({ pos }, k) => corner[k].forEach((c, i) => { for (const { n, by } of moves.get(c) ?? []) for (let q = 0; q < 3; q++) pos[i * 3 + q] += n[q] * by; }));
    if (round === 5) return { first, left: twice, rounds: 6 };
  }
}

const args = process.argv.slice(2), look = args.includes('--look');
for (const name of args.filter((a) => !a.startsWith('--'))) {
  const file = fileURLToPath(new URL(`./${name}.raw.glb`, import.meta.url)), bytes = readFileSync(file), long = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + long)), bin = 28 + long;
  const read = (i, Kind) => { const a = gltf.accessors[i], v = gltf.bufferViews[a.bufferView], n = a.count * (a.type === 'VEC3' ? 3 : 1); return { from: bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), a, data: new Kind(bytes.buffer.slice(bytes.byteOffset + bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), bytes.byteOffset + bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + n * Kind.BYTES_PER_ELEMENT)) }; };
  const told = []; let changed = 0;
  gltf.meshes.forEach((mesh) => {
    const parts = mesh.primitives.map((p) => ({ from: read(p.attributes.POSITION, Float32Array), pos: null, index: read(p.indices, gltf.accessors[p.indices].componentType === 5125 ? Uint32Array : Uint16Array).data }));
    for (const p of parts) p.pos = p.from.data;
    const { first, left, rounds } = settle(parts);
    if (!first) return;
    changed++;
    told.push([first, `${mesh.name} ${(first * 1e4).toFixed(0)} cm²${left ? `, ${(left * 1e4).toFixed(1)} left` : ''} (${rounds})`]);
    for (const { from, pos } of parts) {
      Buffer.from(pos.buffer).copy(bytes, from.from);
      for (let k = 0; k < 3; k++) { let lo = Infinity, hi = -Infinity; for (let i = k; i < pos.length; i += 3) { lo = Math.min(lo, pos[i]); hi = Math.max(hi, pos[i]); } from.a.min[k] = lo; from.a.max[k] = hi; }
    }
  });
  console.log(`${name}: faces that lay in one plane in ${changed} of ${gltf.meshes.length} models${changed ? `: ${told.sort((a, b) => b[0] - a[0]).map((t) => t[1]).join(', ')}` : ''}`);
  if (look || !changed) continue;
  // the bounds are longer or shorter now, so the text in front of the numbers is written anew
  let text = Buffer.from(JSON.stringify(gltf)); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
  const rest = bytes.subarray(20 + long), head = Buffer.alloc(20);
  bytes.copy(head, 0, 0, 20); head.writeUInt32LE(20 + text.length + rest.length, 8); head.writeUInt32LE(text.length, 12);
  writeFileSync(file, Buffer.concat([head, text, rest]));
}
