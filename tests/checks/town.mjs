// The lie of the land: nothing on the roads, every place can be reached, houses fit their plots, nobody's way leads through a garden or the player's farm
import { ensure, same } from '../player.mjs';

// these ask the game's own code, so they play the sources and not the build
const visit = (t, level = 12) => t.open({ level, sources: true, off: ['story', 'guide', 'trade', 'reunion'], size: [500, 300] });
/** Puts `window.blocked` in the page: lanes with something solid on them, looked at every 40 cm on both sides and in the middle. */
const inspector = (p) => p.evaluate(async () => {
  const w = await import('/src/core/world.ts'), r = await import('/src/core/roads.ts'), V = __paws.me.pos.constructor;
  window.blocked = () => {
    const out = {}; let points = 0; w.moving.clear();
    for (const lane of r.LANES_BY_ID.values()) for (let s = 0; s < lane.length; s += 0.4) {
      const a = r.on(lane, s), e = r.on(lane, Math.min(lane.length, s + 0.1)), h = Math.atan2(e.x - a.x, e.z - a.z);
      for (const o of [-0.8, 0, 0.8]) { const q = new V(a.x + Math.cos(h) * o, 0, a.z - Math.sin(h) * o), k = q.clone(); w.collide(k, 0.05); points++; if (Math.hypot(k.x - q.x, k.z - q.z) > 0.03) (out[lane.id] ??= []).push([+q.x.toFixed(1), +q.z.toFixed(1)]); }
    }
    return { out, points };
  };
});
/**
 * Runs in the page: lays a keepsake on every spot, and looks at it with the game's own camera from where a cat can stand, 4 to 8 m
 * away. Nearer than that one has found it. It draws the town as the player gets it and counts how much of the thing is left, so
 * leaves and roofs count for what they really cover, and what turns see-through around the cat does so here as well.
 * It sets the camera down itself (`moveCamera`): at the start the camera still flies in, and what is far from the cat is not drawn.
 */
const sights = async () => {
  const [T, v, w, l, f, cm, { findsModule }, { wind }] = await Promise.all(['/@id/three', '/src/core/view.ts', '/src/core/world.ts', '/src/core/lines.ts', '/src/modules/finds/data.ts', '/src/core/citymap.ts', '/src/modules/finds/index.ts', '/src/core/assets.ts'].map((u) => import(u)));
  const N = 96, photo = new T.WebGLRenderTarget(N, N), dots = new Uint8Array(N * N * 4), pink = new T.MeshBasicMaterial({ color: '#ff00ff', fog: false, toneMapped: false, transparent: true }), cam = v.camera, ray = new T.Raycaster(); ray.camera = cam;
  // the same picture every time: no wind in the leaves, and all the grass there is (a slow computer draws less of it)
  v.resize(); wind.value = 0; w.thinMeadow(1); __paws.me.g.visible = false; for (const q of __paws.folk) q.a.g.visible = false;
  const count = (through) => {
    pink.depthTest = !through; v.renderer.setRenderTarget(photo); v.renderer.render(w.scene, cam); v.renderer.readRenderTargetPixels(photo, 0, 0, N, N, dots); v.renderer.setRenderTarget(null);
    let n = 0; for (let i = 0; i < dots.length; i += 4) if (dots[i] > 250 && dots[i + 1] < 5 && dots[i + 2] > 250) n++; return n;
  };
  /** the share of the thing that is seen while the cat stands at (x, z), or null when it is off the screen */
  const share = (thing, x, z) => {
    v.moveCamera(100, new T.Vector3(x, 0, z)); const q = thing.position.clone().project(cam); if (Math.abs(q.x) > 0.95 || Math.abs(q.y) > 0.95) return null;
    // only 1.1 m around the thing are drawn, and those large
    const s = (innerHeight * 1.1) / (2 * thing.position.distanceTo(cam.position) * Math.tan((cam.fov * Math.PI) / 360));
    cam.setViewOffset(innerWidth, innerHeight, ((q.x + 1) / 2) * innerWidth - s / 2, ((1 - q.y) / 2) * innerHeight - s / 2, s, s);
    const part = count(false) / count(true); cam.clearViewOffset(); return part;
  };
  const hider = (thing) => {
    const all = []; w.scene.traverse((o) => { if (o.isMesh && o.visible && o.parent !== thing && !/^(grass|flower\d|straw|light$)/.test(o.name)) all.push(o); });
    ray.set(thing.position, cam.position.clone().sub(thing.position).normalize()); const o = ray.intersectObjects(all, false).find((h) => h.distance > 0.3)?.object; return o && (o.name || o.parent?.name || 'something without a name');
  };
  const look = (x, z, id) => {
    __paws.save.finds.out = [{ id, x, z, got: false }]; findsModule.reset();
    let thing; w.scene.traverse((o) => { if (o.name === `find_${id}` && o.position.x === x && o.position.z === z) thing = o; });
    thing.traverse((o) => { if (o.isMesh) { o.material = pink; o.renderOrder = 99; } });
    const from = [], by = {}; let places = 0;
    for (const r of [4, 5, 6, 7, 8]) for (let k = 0; k < 16; k++) {
      const a = x + Math.sin((k * Math.PI) / 8) * r, b = z + Math.cos((k * Math.PI) / 8) * r, part = w.isFree(a, b, 0.3) ? share(thing, a, b) : null; if (part === null) continue;
      places++; if (part >= 0.4) from.push([+a.toFixed(1), +b.toFixed(1)]); else { const n = hider(thing); if (n) by[n] = (by[n] ?? 0) + 1; }
    }
    const beside = share(thing, x, z); if (beside < 0.2) by[hider(thing) ?? '?'] ??= 1;
    return { at: `${x}, ${z}`, beside, places, from, by: Object.entries(by).sort((p, q) => q[1] - p[1]).slice(0, 2).map(([n]) => n).join(' and '), road: l.roadGap(x, z) < 0 };
  };
  const hall = cm.HOUSES.find((h) => h.m === 'cityhall');
  return [...f.SETS.flatMap((s) => s.spots.map(([x, z]) => look(x, z, s.things[0][0]))), look(hall.x, hall.z - cm.SIZE.cityhall[1] - 0.7, 'acorn')];
};
const full = (backwards) => async (t) => {
  const p = await visit(t); await inspector(p);
  const r = await p.evaluate(async (backwards) => {
    const cm = await import('/src/core/citymap.ts'), w = await import('/src/core/world.ts'), l = await import('/src/core/lines.ts'), d = await import('/src/modules/city/data.ts'), { fits } = await import('/src/modules/city/fits.ts');
    // on every plot the widest building that is allowed there, so nothing roomier can be chosen
    const built = {}, shops = new Set(), wide = Object.keys(d.BUILDINGS).filter((m) => !cm.PLOTS.some((p) => p.mark === m)).sort((a, b) => cm.SIZE[b][0] - cm.SIZE[a][0]), none = [];
    __paws.save.city.rank = d.RANKS.length - 1; __paws.save.bag.coins = 9000;
    for (const p of backwards ? [...cm.PLOTS].reverse() : cm.PLOTS) {
      const m = p.mark ?? wide.find((m) => !shops.has(m) && fits(p, m, (id) => built[id]?.m));
      if (!m) { none.push(p.id); continue; }
      if (d.BUILDINGS[m].kind === 'shop') shops.add(m);
      built[p.id] = { m, roof: '#e8a942', wall: '#fff4dc', done: Date.now() - 1000, rent: Date.now() - 1000, n: Object.keys(built).length, time: 15 };
    }
    __paws.save.city.built = built;
    const before = blocked().out;
    for (const p of cm.PLOTS) { __paws.me.pos.set(p.x, 0, p.z + 6); await new Promise((ok) => setTimeout(ok, 400)); }
    const things = [], bad = [];
    w.scene.traverse((o) => { if (!o.isInstancedMesh || !o.name || /^(grass|flower|flag|straw|clover|petal|pebble|tuft)/.test(o.name)) return; const m = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) things.push([o.name, m[i * 16 + 12], m[i * 16 + 14]]); });
    for (const p of cm.PLOTS.filter((p) => built[p.id])) {
      const m = built[p.id].m, [sx, sz] = cm.SIZE[m];
      for (const n of new Set(things.filter(([, x, z]) => Math.abs(x - p.x) < sx + 0.1 && Math.abs(z - p.z) < sz + 0.1).map(([n]) => n))) bad.push(`${m} on ${p.id} stands in a ${n}`);
      if ([[-sx, -sz], [sx, -sz], [-sx, sz], [sx, sz]].some(([x, z]) => l.roadGap(p.x + x, p.z + z) < 0.1)) bad.push(`${m} on ${p.id} stands on a road`);
      if (!w.isFree(p.x + (cm.DOOR[m] ?? 0), p.z + sz + 0.9, 0.3)) bad.push(`the door of ${m} on ${p.id} is blocked`);
    }
    for (const lane of Object.keys(blocked().out)) if (!before[lane]) bad.push(`a house blocks the lane ${lane}`);
    return { none, bad, plots: Object.keys(built).length };
  }, backwards);
  same(r.none, [], 'plots where nothing fits'); same(r.bad, [], 'in the way'); return `${r.plots} plots`;
};

export default {
  'nothing stands on a lane': async (t) => {
    const p = await visit(t); await inspector(p);
    const { out, points } = await p.evaluate(() => blocked()); same(out, {}, 'on the lanes'); return `${points} points`;
  },
  'one can walk everywhere': async (t) => {
    const p = await visit(t);
    // the farm and the house with all that can be built there, and all the beds
    await p.evaluate(() => { __paws.save.works.done = { coop: 2, hives: 2, orchard: 1, tower: 1, barn: 2, greenhouse: 1, windmill: 1, house: 3 }; __paws.save.upgrades.beds = 7; }); await p.wait(1.5);
    const { bad, cells } = await p.evaluate(async () => {
      const [w, m, y, cm, ct, cy, mod, f, hub, fm] = await Promise.all(['core/world', 'core/map', 'core/yards', 'core/citymap', 'modules/citizens/data', 'core/city', 'core/module', 'modules/finds/data', 'core/hub', 'core/farmland'].map((u) => import(`/src/${u}.ts`)));
      const V = __paws.me.pos.constructor, C = 0.25, X0 = m.BOUNDS.x0, Z0 = m.BOUNDS.z0, W = Math.ceil((m.BOUNDS.x1 - X0) / C), H = Math.ceil((m.BOUNDS.z1 - Z0) / C), q = new V();
      w.moving.clear();
      const free = (i, j) => { const x = X0 + i * C, z = Z0 + j * C; q.set(x, 0, z); w.collide(q, 0.3); return Math.hypot(q.x - x, q.z - z) < 0.06; };
      // fill the town from the place where the game begins
      const seen = new Uint8Array(W * H), at = (x, z) => [Math.round((x - X0) / C), Math.round((z - Z0) / C)], start = at(w.SPAWN.x, w.SPAWN.z), list = [start]; seen[start[1] * W + start[0]] = 1;
      for (const [i, j] of list) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H || seen[v * W + u] || !free(u, v)) continue; seen[v * W + u] = 1; list.push([u, v]); }
      const near = (x, z, r) => { const [i, j] = at(x, z), n = Math.ceil(r / C); for (let a = -n; a <= n; a++) for (let e = -n; e <= n; e++) if (seen[(j + e) * W + i + a]) return true; return false; };
      const bad = [], ask = (what, x, z, r = 0.5) => { if (!near(x, z, r)) bad.push(`${what} at ${x.toFixed(1)}, ${z.toFixed(1)}`); };
      for (const l of m.LOTS) { ask('the gate', l.x, l.front); if (l.back !== undefined) { if (!l.closed) ask('the back gate', l.x, l.back - 1); ask('the front door', l.x, y.houseOf(l).z + m.facing(l) * 2.7, 0.3); } }
      for (let c = 0; c < 8; c++) for (let r = 0; r < 4; r++) { const e = fm.bedAt(c, r); ask('a bed', e.x, e.z, 0.6); }
      for (const [id, s] of Object.entries(fm.SITES)) ask(`the front of the ${id}`, ...s.at, 0.4);
      for (const s of fm.OPEN_GROUND) ask('the open ground', s.x, s.z);
      for (const s of hub.STROLLS) ask('a place to stroll to', ...s);
      for (const s of m.PLACES) ask(s.name, ...s.to);
      for (const s of ct.SPOTS) ask(`the place to ${s.doing}`, ...(s.from ?? [s.x, s.z]), 0.6);
      for (const s of cy.SEATS) ask('a seat', s.x, s.z, 1.2);
      for (const h of cm.HOUSES) ask(`the door of the ${h.m}`, h.x + (cm.DOOR[h.m] ?? 0), h.z + cm.SIZE[h.m][1] + 0.9);
      for (const s of f.SETS.flatMap((s) => s.spots)) { ask('something to find', s[0], s[1], 1); }
      for (const a of mod.modules().flatMap((k) => k.acts?.() ?? [])) ask(a.text, a.at.x, a.at.z, a.r * 0.8);
      return { bad, cells: list.length };
    });
    same(bad, [], 'out of reach'); ensure(cells > 200_000, `only ${cells} cells of the town can be walked`); return `${cells} cells`;
  },
  'things to find can be seen': async (t) => {
    // whoever and whatever moves about hides a thing only for a moment
    const p = await t.open({ level: 3, sources: true, off: ['story', 'guide', 'trade', 'reunion', 'citizens', 'routines', 'traffic', 'train', 'toytrain'], size: [844, 390] }), looks = [];
    for (const [width, height] of [[844, 390], [390, 844]]) { await p.setViewportSize({ width, height }); await p.wait(0.3); looks.push(await p.evaluate(sights)); }
    // hidden more often than seen, or under something that does not even turn see-through for a cat right beside it
    const hidden = (s) => s.beside < 0.2 || s.from.length < s.places / 2, bad = [];
    // right behind the city hall nothing can be seen: when that is not noticed, this check has gone blind
    for (const look of looks) { const s = look.pop(); ensure(hidden(s), `a thing behind the city hall is seen from ${s.from.length} of ${s.places} places`); }
    looks[0].forEach((wide, i) => {
      const both = [wide, looks[1][i]], few = both.find((s) => s.places < 6); ensure(!few, `${wide.at}: only ${few?.places} places to look from`);
      if (wide.road) bad.push(`${wide.at} on a road`);
      if (both.some(hidden)) bad.push(`${wide.at} ${both.find(hidden).by} ${both.map((s) => `${s.from.length}/${s.places}${s.beside < 0.2 ? ' nor beside it' : ''}`).join(', ')}`);
    });
    // the line of a failed check is cut off after 500 letters, so this is kept short
    ensure(!bad.length, `${bad.length} badly placed (behind what, seen from how many places sideways, upright): ${bad.join('; ')}`); return `from ${looks.flat().reduce((n, s) => n + s.places, 0)} places`;
  },
  'things to find lie apart, and in nobody\'s garden': async (t) => {
    const p = await visit(t);
    same(await p.evaluate(async () => {
      const [f, m] = await Promise.all(['modules/finds/data', 'core/map'].map((u) => import(`/src/${u}.ts`))), all = f.SETS.flatMap((s) => s.spots), bad = [];
      all.forEach(([x, z], i) => {
        for (const [a, b] of all.slice(0, i)) if (Math.hypot(a - x, b - z) < 2) bad.push(`${x}, ${z} beside ${a}, ${b}`);
        const l = m.LOTS.find((l) => { const [n, s] = [l.front, l.back ?? l.z].sort((a, b) => a - b); return x > l.x - (l.left ?? l.half) && x < l.x + l.half && z > n && z < s; }); if (l) bad.push(`${x}, ${z} in the garden at ${l.x}, ${l.z}`);
      });
      return bad;
    }), [], 'badly placed');
  },
  'neighbours have room where they work': async (t) => {
    const p = await visit(t, 3);
    same(await p.evaluate(async () => {
      const [w, l, h, { findPath }, { HUB }] = await Promise.all(['core/world', 'core/lines', 'modules/routines/data', 'core/path', 'core/hub'].map((u) => import(`/src/${u}.ts`)));
      const V = __paws.me.pos.constructor, bad = [], own = w.obstacles.get('routines'); w.obstacles.delete('routines');
      for (const [id, list] of Object.entries(h.HABITS)) for (const q of list) if (Array.isArray(q.where)) for (const [x, z] of q.where) {
        const k = new V(x, 0, z); w.collide(k, 0.3); const pushed = Math.hypot(k.x - x, k.z - z), end = findPath(new V(HUB.notice.x, 0, HUB.notice.z + 1.4), x, z, true).at(-1), miss = end ? Math.hypot(end.x - x, end.z - z) : 99;
        // the pavement is narrow in places, but nobody works on the road itself
        if (pushed > 0.15 || l.roadGap(x, z) < 0.05 || l.railGap(x, z) < 0.9 || miss > 0.5) bad.push(`${id} ${q.pose ?? 'rests'} at ${x.toFixed(1)}, ${z.toFixed(1)}: pushed ${pushed.toFixed(2)}, road ${l.roadGap(x, z).toFixed(2)}, rail ${l.railGap(x, z).toFixed(2)}, misses by ${miss.toFixed(2)}`);
      }
      w.obstacles.set('routines', own); return bad;
    }), [], 'badly placed');
  },
  'no way between two places leads through a garden or the farm': async (t) => {
    const p = await visit(t, 3);
    const { ways, through, open } = await p.evaluate(async () => {
      const [{ findPath }, { STROLLS }, { LOTS }, { onFarm }] = await Promise.all(['core/path', 'core/hub', 'core/map', 'core/farmland'].map((u) => import(`/src/${u}.ts`)));
      const V = __paws.me.pos.constructor, inside = (x, z) => onFarm(x, z, -0.3) || LOTS.some((l) => { const [n, s] = [l.front, l.back ?? l.z].sort((a, b) => a - b); return x > l.x - (l.left ?? l.half) + 0.3 && x < l.x + l.half - 0.3 && z > n + 0.3 && z < s - 0.3; }), out = { ways: 0, through: [], open: [] };
      for (const a of STROLLS) for (const e of STROLLS) if (a !== e) {
        let q = new V(a[0], 0, a[1]), hit = false; out.ways++;
        for (const n of findPath(q, e[0], e[1], true)) { const L = q.distanceTo(n); for (let k = 0; k < L; k += 0.25) if (inside(q.x + ((n.x - q.x) * k) / L, q.z + ((n.z - q.z) * k) / L)) hit = true; q = n; }
        if (hit) out.through.push(`${a} to ${e}`); if (Math.hypot(q.x - e[0], q.z - e[1]) > 1) out.open.push(`${a} to ${e}`);
      }
      return out;
    });
    same(through.slice(0, 5), [], `${through.length} ways lead through a garden`); same(open.slice(0, 5), [], `${open.length} ways do not arrive`); return `${ways} ways`;
  },
  'every plot built on, with the widest there is': full(false),
  'every plot built on, in the other order': full(true),
};
