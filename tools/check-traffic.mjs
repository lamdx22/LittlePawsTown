// Drives the vehicles of the city for half an hour, far faster than real time, and fails when one of them leaves its road,
// touches another one or never gets on. Boats and ducks must keep clear of each other too. Part of `npm run check`.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = (path) => JSON.stringify(`${root}src/${path}`.replaceAll('\\', '/'));
const entry = '\0traffic';
const out = await build({
  root, configFile: false, logLevel: 'silent',
  plugins: [{
    name: 'traffic', enforce: 'pre', resolveId: (_, from) => (from ? null : entry),
    load: (id) => (id === entry ? `export * from ${src('core/roads.ts')}; export * from ${src('core/citymap.ts')}; export { round } from ${src('core/lines.ts')}; export * from ${src('modules/traffic/data.ts')};` : null),
  }],
  build: { write: false, minify: false, lib: { entry: 'traffic', formats: ['es'] } },
});
const code = (Array.isArray(out) ? out[0] : out).output[0].code;
const dir = mkdtempSync(join(tmpdir(), 'traffic-')), file = join(dir, 'traffic.mjs');
writeFileSync(file, code);
const { Traffic, LANES_BY_ID, ROAD_LINES, CYCLES, VEHICLES, SIZES, BOATS, FLOCKS, BOAT_LENGTH, round } = await import(pathToFileURL(file).href).finally(() => rmSync(dir, { recursive: true }));

const wrong = [];
const say = (text) => { if (wrong.length < 12 && !wrong.includes(text)) wrong.push(text); };

// ── the network: every lane leads on, and the whole city can be reached from everywhere
for (const l of LANES_BY_ID.values()) if (!l.next.length) say(`${l.id} is a dead end`);
const city = [...LANES_BY_ID.values()].filter((l) => !(l.id in CYCLES));
for (const from of city) { const seen = new Set([from]); for (const l of seen) for (const n of l.next) seen.add(n); if (seen.size < city.length) { say(`from ${from.id} one gets to only ${seen.size} of ${city.length} lanes`); break; } }

// ── on the road
const corners = (p, len, wide) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => { const s = Math.sin(p.heading), c = Math.cos(p.heading), f = (a * len) / 2, r = (b * wide) / 2; return [p.x + s * f + c * r, p.z + c * f - s * r]; });
const touch = (a, b) => {
  for (const q of [a, b]) for (let i = 0; i < 2; i++) {
    const nx = q[i + 1][1] - q[i][1], nz = q[i][0] - q[i + 1][0], on = (p) => p.map(([x, z]) => x * nx + z * nz), u = on(a), v = on(b);
    if (Math.max(...u) < Math.min(...v) || Math.max(...v) < Math.min(...u)) return false;
  }
  return true;
};
const offRoad = ([x, z]) => {
  let best = 1e9;
  for (const { pts, w } of ROAD_LINES) for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    if (Math.abs(ax - x) > 4 || Math.abs(az - z) > 4) continue;
    const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) - w / 2);
  }
  return best;
};
/** Lets `list` drive about for so many minutes. */
function drive(list, minutes, seed) {
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647, traffic = new Traffic(dice), DT = 1 / 20;
  const cars = list.map((v) => ({ v, it: traffic.add(v.lane, v.at, v.top, ...SIZES[v.by], v.beat), idle: 0, metres: 0, lanes: new Set() }));
  let worst = 0, stopped = 0;
  for (let n = 0; n < (minutes * 60) / DT; n++) {
    // now and then somebody walks over the street in front of the first one
    const at = traffic.at(cars[0].it, 2.4), things = n % 1200 < 80 ? [{ x: at.x, z: at.z, r: 0.3 }] : [];
    traffic.tick(DT, things);
    cars.forEach((c, i) => { const m = c.it.v * DT; c.metres += m; c.idle = m > 0.002 ? 0 : c.idle + DT; c.lanes.add(c.it.lane.id); if (c.it.v < 0.05) stopped++; if (c.idle > 60) say(`${c.v.by} ${i} has been standing on ${c.it.lane.id} for a minute`); });
    const boxes = cars.map((c) => corners(traffic.pose(c.it), c.it.len, c.it.wide));
    for (let i = 0; i < cars.length; i++) for (let k = 0; k < i; k++) if (Math.abs(boxes[i][0][0] - boxes[k][0][0]) < 8 && Math.abs(boxes[i][0][1] - boxes[k][0][1]) < 8 && touch(boxes[i], boxes[k])) say(`${cars[k].v.by} ${k} and ${cars[i].v.by} ${i} touch on ${cars[k].it.lane.id} / ${cars[i].it.lane.id}`);
    if (n % 4 === 0) boxes.forEach((b, i) => { if (cars[i].v.lane in CYCLES) return; const o = Math.max(...b.map(offRoad)); if (o > worst) worst = o; if (o > 0.15) say(`${cars[i].v.by} ${i} is ${o.toFixed(2)} m off the road on ${cars[i].it.lane.id}`); });
  }
  if (process.argv.includes('-v')) for (const [i, c] of cars.entries()) console.log(`${c.v.by} ${i}: ${Math.round(c.metres)} m, ${c.lanes.size} lanes`);
  return `${cars.length} vehicles for ${minutes} minutes, ${Math.round(cars.reduce((a, c) => a + c.metres, 0) / 100) / 10} km, ${Math.round((stopped / cars.length / ((minutes * 60) / DT)) * 100)}% of it waiting, never more than ${worst.toFixed(2)} m over the edge`;
}
const usual = drive(VEHICLES, 30, 7);
// twice as many, so that there is room for new ones: the others start all over the city, wherever 7 m of a lane are free
const more = VEHICLES.filter((v) => !(v.lane in CYCLES));
const free = city.filter((l) => !l.over).flatMap((l) => Array.from({ length: Math.floor((l.length - 3) / 7) }, (_, i) => ({ lane: l.id, at: 3 + i * 7 }))).filter((q) => !VEHICLES.some((v) => v.lane === q.lane && Math.abs(v.at - q.at) < 5));
const rush = drive([...VEHICLES, ...more.map((v, i) => ({ ...v, ...free[Math.floor((i * free.length) / more.length)] }))], 10, 11);

// ── on the water: the ways themselves stay apart, so it does not matter who is where
const ways = [...BOATS.map((b, i) => ({ name: `boat ${i}`, r: BOAT_LENGTH / 2, way: round(b.way) })), ...FLOCKS.map((f, i) => ({ name: `flock ${i}`, r: 0.4, way: round(f.way) }))].map((w) => ({ ...w, pts: Array.from({ length: Math.ceil(w.way.length / 0.5) }, (_, i) => w.way.at(i * 0.5)) }));
for (const a of ways) for (const b of ways) if (a !== b) { const d = Math.min(...a.pts.map((p) => Math.min(...b.pts.map((q) => Math.hypot(p.x - q.x, p.z - q.z))))); if (d < a.r + b.r) say(`${a.name} and ${b.name} come as close as ${d.toFixed(1)} m`); }

if (wrong.length) { console.error(`Traffic:\n  ${wrong.join('\n  ')}`); process.exit(1); }
console.log(`Traffic: ${usual}. Rush hour: ${rush}.`);
