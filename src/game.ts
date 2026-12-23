// Little Paws Town: the loop, the player, and the FalconGame contract at the bottom.
import FalconSDK from '@falcongames/game-client-sdk';
import * as THREE from 'three';
import { Actor } from './actors';
import { cropMat, hasModel, loadAssets, make, model, paint, wetMat, wind } from './assets';
import { holdSound, setSound, sfx, tickMusic, unlock } from './audio';
import { CAREER_FROM, CHAPTERS, CROPS, CROP_IDS, DECOR, ITEMS, ITEM_IDS, NPCS, NPC_IDS } from './data';
import type { CropId, ItemId, NpcId, Place, Recipe } from './data';
import { createFalconEvents, type FalconGame } from './falcon-game';
import { drawShelf, folk, initFolk, resetFolk, stallFront, tickFolk } from './folk';
import { CONFETTI, burst, initFx, tickFx } from './fx';
import { abortMini, miniOpen, pressMini, reelIn, stirPot, tickMini } from './minigames';
import { hooks, openBag, openChapterEnd, openDecor, openKitchen, openMenu, openShop, openStall, openTalk } from './panels';
import { findPath, follow, rebuildPaths } from './path';
import {
  S, bedCount, chapterGoals, count, flush, give, goalDone, goalValue, has, load, pay, restoreSnapshot, snapshot, take, touch,
} from './state';
import { clearTitle, closePanel, coin, el, fly, hudLayer, icon, icons, panelOpen, placeTags, root, tag, title, toast, untag } from './ui';
import type { Tag } from './ui';
import { FARM, FISH_SPOT, SPAWN, STALL, STOVE, bedPos, buildWorld, decorBlocks, floor, isFree, scene, setTime, sun, tickWorld } from './world';

const events = createFalconEvents();
const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.02;
const camera = new THREE.PerspectiveCamera(34, 1, 1, 220);

let ready = false;
let pending: number | null = null;
let loaded = false;
let playing = false;
let paused = false;
let clock = 0;
let day = 0;
let me: Actor;

// ───────────────────────── pictures for the UI ─────────────────────────
function drawIcons(): void {
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight('#ffffff', '#b8a888', 2.1));
  const l = new THREE.DirectionalLight('#fff3d8', 2.6);
  l.position.set(-2, 4, 5);
  s.add(l);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  renderer.setPixelRatio(1);
  renderer.setSize(160, 160, false);
  renderer.setClearColor(0, 0);
  const shot = (id: string, parts: string[], yaw = 0.5, pitch = 0.45): void => {
    const g = new THREE.Group();
    for (const p of parts) { const m = make(p); m.position.copy(model(p).pivot); g.add(m); }
    s.add(g);
    const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3());
    const d = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    cam.position.copy(c).addScaledVector(d, 20);
    cam.lookAt(c);
    cam.updateMatrixWorld();
    // fit the eight corners of the box
    let r = 0;
    for (let i = 0; i < 8; i++) {
      const q = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(cam.matrixWorldInverse);
      r = Math.max(r, Math.abs(q.x), Math.abs(q.y));
    }
    r *= 0.97;
    cam.left = cam.bottom = -r;
    cam.right = cam.top = r;
    cam.updateProjectionMatrix();
    renderer.render(s, cam);
    icons[id] = canvas.toDataURL('image/png');
    s.remove(g);
  };
  for (const i of ITEM_IDS) shot(i, [`item_${i}`], 0.35, 0.5);
  for (const k of Object.keys(DECOR)) shot(k, [k], 0.5, 0.35);
  for (const n of NPC_IDS) shot(`face_${n}`, [`${n}_head`, `${n}_eyes`, `${n}_body`, `${n}_armL`, `${n}_armR`].filter(hasModel), 0.25, 0.08);
  shot('up_beds', ['bed'], 0.5, 0.7);
  shot('up_stall', ['stall'], 0.4, 0.35);
  shot('up_can', ['can'], 1.2, 0.35);
  shot('up_boots', ['cat_legL', 'cat_legR'], 0.7, 0.35);
  shot('rod', ['rod'], 1.3, 0.1);
  // seed packets: the crop printed on paper
  for (const c of CROP_IDS) {
    const img = new Image();
    img.src = icons[c];
    icons[`seed_${c}`] = icons[c];
    void img.decode().then(() => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 160;
      const x = cv.getContext('2d')!;
      x.translate(80, 80); x.rotate(-0.08); x.translate(-80, -80);
      x.fillStyle = '#9a6238'; x.beginPath(); x.roundRect(27, 9, 106, 142, 10); x.fill();
      x.fillStyle = '#fff3d6'; x.beginPath(); x.roundRect(32, 14, 96, 132, 7); x.fill();
      x.fillStyle = '#5c8a3a'; x.fillRect(32, 30, 96, 13); x.fillRect(32, 126, 96, 8);
      x.drawImage(img, 36, 44, 88, 80);
      icons[`seed_${c}`] = cv.toDataURL('image/png');
      hudSig = actSig = '';
    });
  }
}

// ───────────────────────── view ─────────────────────────
let dpr = Math.min(window.devicePixelRatio || 1, 2);
const look = new THREE.Vector3().copy(SPAWN);
let dist = 20;
let intro = 0;
const SUN = new THREE.Vector3(-0.62, 1.05, 0.72).normalize();

function resize(): void {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // keep about the same width of town in view whichever way the screen is held
  camera.fov = w >= h ? 34 : Math.min(50, 34 + (h / w - 1) * 18);
  dist = w >= h ? 17.5 : 19.5;
  camera.updateProjectionMatrix();
}

function moveCamera(dt: number): void {
  const t = placing ? ghost!.position : me.pos;
  const ahead = fishing ? 2.4 : 0;
  const k = Math.min(1, dt * 4.5);
  look.x += (THREE.MathUtils.clamp(t.x, -17.5, 17.5) - look.x) * k;
  look.z += (THREE.MathUtils.clamp(t.z + ahead, -7.5, 12) - look.z) * k;
  intro = Math.max(0, intro - dt / 1.8);
  const e = intro * intro * (3 - 2 * intro);
  const d = dist * (1 + 0.45 * e), pitch = 0.6 - 0.13 * e;
  camera.position.set(look.x, 0.7 + Math.sin(pitch) * d, look.z + Math.cos(pitch) * d);
  camera.lookAt(look.x, 0.9 + e * 1.5, look.z - 0.6);
  // the shadow map moves in whole texels, so edges do not crawl
  const s = 38 / 2048 * 8;
  sun.target.position.set(Math.round(look.x / s) * s, 0, Math.round((look.z - 3) / s) * s);
  sun.position.copy(sun.target.position).addScaledVector(SUN, 34);
}

// ───────────────────────── garden ─────────────────────────
interface Plot { soil: THREE.Group; crop: THREE.Group | null; sig: string; pop: number }
const plots: Plot[] = [];
const grown = (i: number): number => { const b = S.beds[i]; return b && b.wet ? Math.min(1, b.t / CROPS[b.crop].grow) : 0; };

function tickBeds(dt: number): void {
  const n = bedCount();
  const rate = S.career === 'farmer' ? 1.34 : 1;
  for (let i = 0; i < n; i++) {
    const b = S.beds[i];
    if (b?.wet && b.t < CROPS[b.crop].grow) { b.t += dt * rate; touch(); }
    let p = plots[i];
    if (!p) {
      p = plots[i] = { soil: make('bed'), crop: null, sig: '-', pop: 0 };
      p.soil.position.copy(bedPos(i));
      scene.add(p.soil);
    }
    const g = grown(i);
    const sig = !b ? '' : !b.wet ? 'seed' : g < 0.35 ? 'sprout' : `${b.crop}${g < 1 ? 1 : 2}`;
    if (sig !== p.sig) {
      p.sig = sig;
      if (p.crop) scene.remove(p.crop);
      p.crop = sig ? make(`crop_${sig}`, cropMat) : null;
      if (p.crop) { p.crop.position.copy(p.soil.position); scene.add(p.crop); }
      (p.soil.children[0] as THREE.Mesh).material = b?.wet && g < 1 ? wetMat : paint;
      p.pop = 1;
    }
    if (p.crop) {
      p.pop = Math.max(0, p.pop - dt * 2.6);
      const k = 1 + Math.sin(p.pop * 9) * p.pop * 0.22 + (g >= 1 ? Math.sin(clock * 3 + i) * 0.025 : 0);
      p.crop.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
    }
  }
  for (let i = n; i < plots.length; i++) if (plots[i]) { scene.remove(plots[i].soil); if (plots[i].crop) scene.remove(plots[i].crop!); }
  plots.length = Math.min(plots.length, n);
}

function pickSeed(): CropId | null {
  if (has(`seed_${S.seed}`)) return S.seed;
  const c = CROP_IDS.find((q) => has(`seed_${q}`));
  if (c) S.seed = c;
  return c ?? null;
}

// ───────────────────────── what can be done here ─────────────────────────
interface Act { key: string; at: THREE.Vector3; r: number; img: string; text: string; off?: boolean; run: () => void }
let busy = 0;
let later: (() => void) | null = null;
function work(pose: 'dig' | 'water', tool: string, len: number, f: () => void): void {
  me.strike(pose);
  me.tool(tool);
  busy = len;
  later = f;
}

function bedAct(i: number): Act {
  const b = S.beds[i], at = bedPos(i), key = `bed${i}`;
  const turn = (): void => { if (Math.hypot(at.x - me.pos.x, at.z - me.pos.z) > 0.2) me.face(at.x, at.z); };
  if (!b) {
    const c = pickSeed();
    if (!c) return { key, at, r: 1.05, img: 'seed_carrot', text: 'No seeds left', off: true, run: () => toast('Bruno sells seeds at the store with the red roof') };
    return { key, at, r: 1.05, img: `seed_${c}`, text: 'Plant', run: () => { turn(); work('dig', '', 0.36, () => {
      if (S.beds[i] || !take(`seed_${c}`)) return;
      S.beds[i] = { crop: c, wet: false, t: 0 };
      burst(at, ['#7d5238', '#94693f'], 9);
      sfx('dig');
    }); } };
  }
  if (!b.wet) return { key, at, r: 1.05, img: 'up_can', text: 'Water', run: () => { turn(); work('water', 'can', 0.5, () => {
    for (let k = 0; k < bedCount(); k++) {
      const q = S.beds[k];
      if (!q || q.wet || (k !== i && (!S.up.can || bedPos(k).distanceTo(at) > FARM.pitch * 1.5))) continue;
      q.wet = true;
      burst(bedPos(k), ['#8fd6ef', '#d8f3ff'], 10, { y: 0.9, up: 0.6, out: 0.9, size: 0.045, spread: 0.35 });
    }
    touch();
    sfx('water');
  }); } };
  if (grown(i) < 1) return { key, at, r: 1.05, img: b.crop, text: `Growing, ${Math.ceil((CROPS[b.crop].grow - b.t) / (S.career === 'farmer' ? 1.34 : 1))}s`, off: true, run: () => {} };
  return { key, at, r: 1.05, img: b.crop, text: 'Harvest', run: () => { turn(); work('dig', '', 0.34, () => {
    if (S.beds[i] !== b) return;
    const [lo, hi] = CROPS[b.crop].yield, n = lo + Math.floor(Math.random() * (hi - lo + 1));
    S.beds[i] = null;
    give(b.crop, n);
    count('harvest', n);
    count(`harvest_${b.crop}`, n);
    fly(`+${n}`, at, b.crop);
    burst(at, ['#86b444', '#4f8a35', '#7d5238'], 12);
    sfx('pop');
  }); } };
}

function talk(id: NpcId): void {
  const f = folk.find((q) => q.id === id)!;
  me.face(f.a.pos.x, f.a.pos.z);
  f.busy = true;
  if (f.a.pose === 'none') f.a.strike('talk');
  openTalk(id, () => { f.busy = false; if (f.a.pose === 'talk' || f.a.pose === 'cheer') f.a.strike('none'); });
}

const kitchenOpen = (): boolean => S.chapter >= 2;
const pondOpen = (): boolean => S.chapter >= CAREER_FROM;
const HOME = new THREE.Vector3(-16.6, 0, 0.35);

function allActs(): Act[] {
  const out: Act[] = [];
  for (const f of folk) {
    const o = S.orders[f.id];
    const t: Act = { key: `npc_${f.id}`, at: f.a.pos, r: 1.6, img: o && has(o.item) >= o.n ? o.item : `face_${f.id}`, text: o && has(o.item) >= o.n ? 'Deliver' : 'Talk', run: () => talk(f.id) };
    if (f.id === 'bear') out.push({ key: 'shop', at: f.a.pos, r: 2.1, img: 'seed_carrot', text: 'Store', run: () => openShop(S.chapter >= CAREER_FROM && !S.career ? 'trade' : 'goods') });
    out.push(t);
  }
  for (let i = 0; i < bedCount(); i++) out.push(bedAct(i));
  out.push({ key: 'stall', at: new THREE.Vector3(STALL.x, 0, STALL.z), r: 2.15, img: 'up_stall', text: 'Your stall', run: openStall });
  out.push({ key: 'stove', at: STOVE, r: 1.7, img: 'stew', text: kitchenOpen() ? 'Cook' : 'Opens in chapter 3', off: !kitchenOpen(), run: () => { if (kitchenOpen()) openKitchen(); } });
  out.push({ key: 'fish', at: FISH_SPOT, r: 1.25, img: 'rod', text: pondOpen() ? 'Fish' : 'Opens in chapter 4', off: !pondOpen(), run: () => { if (pondOpen()) cast(); } });
  out.push({ key: 'home', at: HOME, r: 1.5, img: 'planter', text: 'Decorate', run: openDecor });
  S.decor.forEach((d, i) => out.push({ key: `decor${i}`, at: new THREE.Vector3(d.x, 0, d.z), r: 0.75 + DECOR[d.k].r, img: d.k, text: 'Pick up', run: () => pickUp(i) }));
  return out;
}

/** The one or two things within reach, nearest first; decorations only when nothing else is. */
function reach(): Act[] {
  if (!playing || busy > 0 || fishing || placing || miniOpen() || panelOpen()) return [];
  const near = allActs().map((a) => ({ a, d: Math.hypot(a.at.x - me.pos.x, a.at.z - me.pos.z) / a.r })).filter((q) => q.d < 1).sort((p, q) => p.d - q.d);
  const real = near.filter((q) => !q.a.key.startsWith('decor'));
  const list = (real.length ? real : near).map((q) => q.a);
  if (!list.length) return [];
  if (list[0].key.startsWith('bed')) {
    // something useful to do beats a bed that is only growing
    return [list.find((a) => a.key.startsWith('bed') && !a.off) ?? list[0]];
  }
  const shop = list.find((a) => a.key === 'shop');
  if (shop) return [shop, ...list.filter((a) => a.key === 'npc_bear')];
  return list.slice(0, 2);
}

// ───────────────────────── fishing ─────────────────────────
let fishing: { t: number; bite: number; at: THREE.Vector3; bob: THREE.Group; line: THREE.Line; mark: Tag | null; reeling: boolean } | null = null;
function cast(): void {
  me.pos.set(FISH_SPOT.x, me.pos.y, FISH_SPOT.z);
  me.heading = 0;
  me.strike('fish');
  me.tool('rod');
  const bob = make('bobber');
  const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 3), 3)), new THREE.LineBasicMaterial({ color: '#fff7e6' }));
  line.frustumCulled = false;
  scene.add(bob, line);
  const ease = S.career === 'angler' ? 0.6 : 1;
  fishing = { t: 0, bite: 0.9 + (1.2 + Math.random() * 3) * ease, at: new THREE.Vector3(FISH_SPOT.x + (Math.random() - 0.5) * 1.6, -0.16, FISH_SPOT.z + 2.9 + Math.random() * 0.7), bob, line, mark: null, reeling: false };
  sfx('tap');
}
function endCast(): void {
  if (!fishing) return;
  scene.remove(fishing.bob, fishing.line);
  fishing.line.geometry.dispose();
  untag(fishing.mark);
  fishing = null;
  me.tool('');
  me.strike('none');
}
const BITE = 1.35;
function pull(): void {
  const f = fishing;
  if (!f || f.reeling || f.t < 0.5) return;
  if (f.t < f.bite) { endCast(); toast('Too early. Wait for the bobber to dip'); return; }
  f.reeling = true;
  untag(f.mark);
  f.mark = null;
  const r = Math.random(), koi = S.chapter >= 5 ? 0.14 : 0.05;
  const fish: ItemId = r < koi ? 'koi' : r < 0.45 ? 'trout' : 'minnow';
  sfx('splash');
  burst(f.at, ['#d8f3ff', '#8fd6ef'], 16, { up: 3 });
  reelIn(fish, S.career === 'angler' ? 1.25 : 1, (ok) => {
    endCast();
    if (!ok) { sfx('bad'); toast('It slipped away. There are more'); return; }
    give(fish);
    count('caught');
    count(`caught_${fish}`);
    me.strike('cheer');
    busy = 0.9;
    fly(ITEMS[fish].name, me.pos, fish);
    sfx('good');
  });
}
function tickFishing(dt: number): void {
  const f = fishing;
  if (!f) return;
  f.t += dt;
  const k = Math.min(1, Math.max(0, (f.t - 0.3) / 0.45));
  const tip = new THREE.Vector3(me.pos.x - 0.16, me.pos.y + 1.55, me.pos.z + 1.25);
  f.bob.position.lerpVectors(tip, f.at, k);
  f.bob.position.y += Math.sin(k * Math.PI) * 1.3;
  if (k === 1) {
    const biting = f.t > f.bite;
    f.bob.position.y += Math.sin(clock * 2.4) * 0.025 - (biting ? 0.1 + Math.abs(Math.sin(clock * 13)) * 0.06 : 0);
    if (f.reeling) f.bob.position.x += Math.sin(clock * 8) * 0.14;
    if (biting && !f.mark && !f.reeling) {
      f.mark = tag(el('div', { class: 'bubble' }, el('p', {}, '!')), f.at.clone().setY(0.5));
      sfx('bite');
      burst(f.at, ['#d8f3ff'], 6, { up: 1.6 });
    }
    if (biting && !f.reeling && f.t > f.bite + BITE) {
      untag(f.mark);
      f.mark = null;
      f.bite = f.t + 1.5 + Math.random() * 2.5;
    }
  }
  const p = f.line.geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    p.setXYZ(i, tip.x + (f.bob.position.x - tip.x) * t, tip.y + (f.bob.position.y + 0.1 - tip.y) * t - Math.sin(t * Math.PI) * (f.reeling ? 0.05 : 0.35), tip.z + (f.bob.position.z - tip.z) * t);
  }
  p.needsUpdate = true;
}

// ───────────────────────── cooking ─────────────────────────
hooks.cook = (r: Recipe): void => {
  for (const [i, n] of Object.entries(r.need)) take(i, n);
  me.face(STOVE.x, STOVE.z - 0.9);
  me.strike('stir');
  stirPot(ITEMS[r.out].name, r.out, (q) => {
    const n = q + (S.career === 'baker' ? 1 : 0);
    give(r.out, n);
    count('cooked', n);
    count(`cooked_${r.out}`, n);
    me.strike('cheer');
    busy = 0.9;
    fly(`+${n}`, me.pos, r.out);
    burst(STOVE, ['#fff6ea', '#f0b83e'], 14, { y: 1.2 });
    sfx('good');
  });
};

// ───────────────────────── decorations ─────────────────────────
let placing: { k: string; r: number; ok: boolean } | null = null;
let ghost: THREE.Group | null = null;
const okMat = new THREE.MeshLambertMaterial({ color: '#b8f08a', transparent: true, opacity: 0.75 });
const noMat = new THREE.MeshLambertMaterial({ color: '#ff8a7a', transparent: true, opacity: 0.65 });
const decorMeshes: THREE.Group[] = [];

function drawDecor(): void {
  for (const m of decorMeshes) scene.remove(m);
  decorMeshes.length = decorBlocks.length = 0;
  for (const d of S.decor) {
    const m = make(d.k);
    m.position.set(d.x, 0, d.z);
    m.rotation.y = d.r;
    scene.add(m);
    decorMeshes.push(m);
    if (d.k === 'fence') for (const s of [-0.75, 0, 0.75]) decorBlocks.push({ x: d.x + Math.cos(d.r) * s, z: d.z - Math.sin(d.r) * s, r: 0.2 });
    else decorBlocks.push({ x: d.x, z: d.z, r: DECOR[d.k].r * 0.8 });
  }
  rebuildPaths();
}
function pickUp(i: number): void {
  const [d] = S.decor.splice(i, 1);
  S.coins += DECOR[d.k].price;
  count('placed', -1);
  drawDecor();
  sfx('pop');
  fly(`+${DECOR[d.k].price}`, me.pos, coin());
}
hooks.decorate = (k: string): void => {
  stopPlacing();
  placing = { k, r: 0, ok: false };
  ghost = make(k, okMat, false);
  scene.add(ghost);
  toast('Walk to choose the spot');
};
function stopPlacing(): void {
  if (ghost) scene.remove(ghost);
  ghost = null;
  placing = null;
}
function tickGhost(): void {
  if (!placing || !ghost) return;
  const d = 1.1 + DECOR[placing.k].r;
  const x = Math.round((me.pos.x + Math.sin(me.heading) * d) * 2) / 2, z = Math.round((me.pos.z + Math.cos(me.heading) * d) * 2) / 2;
  const { r } = DECOR[placing.k];
  placing.ok = isFree(x, z, r) && !S.decor.some((q) => Math.hypot(q.x - x, q.z - z) < (q.k === 'fence' && placing!.k === 'fence' ? 0.9 : (DECOR[q.k].r + r) * 0.85));
  ghost.position.set(x, 0.02, z);
  ghost.rotation.y = placing.r;
  ghost.traverse((o) => { if (o instanceof THREE.Mesh) o.material = placing!.ok ? okMat : noMat; });
}
function setDown(): void {
  if (!placing || !ghost) return;
  if (!placing.ok) { sfx('bad'); toast('Something is in the way there'); return; }
  const { k, r } = placing;
  if (!pay(DECOR[k].price)) { stopPlacing(); return; }
  S.decor.push({ k, x: ghost.position.x, z: ghost.position.z, r });
  count('placed');
  burst(ghost.position, ['#e9dcc0', '#cdb98f'], 12, { out: 1.8, up: 1.2 });
  sfx('dig');
  drawDecor();
  if (S.coins < DECOR[k].price) stopPlacing();
}

// ───────────────────────── input ─────────────────────────
const keys = new Set<string>();
let stick: { id: number; x: number; y: number; dx: number; dy: number; t: number; e: HTMLElement | null } | null = null;
let path: THREE.Vector3[] = [];
let onArrive: string | null = null;
let holding = false;
let stuck = 0;

canvas.addEventListener('pointerdown', (e) => {
  unlock();
  if (!playing || paused || stick) return;
  if (fishing) { pull(); return; }
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: performance.now(), e: null };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!stick || e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.x, dy = e.clientY - stick.y;
  const l = Math.hypot(dx, dy);
  if (!stick.e && l > 12) {
    path = [];
    onArrive = null;
    stick.e = el('div', { class: 'stick', style: `left:${stick.x}px;top:${stick.y}px` }, el('b'));
    hudLayer.prepend(stick.e);
  }
  if (!stick.e) return;
  const m = 46;
  if (l > m) { dx *= m / l; dy *= m / l; }
  stick.dx = dx / m;
  stick.dy = dy / m;
  (stick.e.firstChild as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)`;
});
const ray = new THREE.Raycaster();
const hit = new THREE.Vector3();
const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25);
function lift(e: PointerEvent): void {
  if (!stick || e.pointerId !== stick.id) return;
  const tapped = !stick.e && e.type === 'pointerup' && performance.now() - stick.t < 450;
  stick.e?.remove();
  stick = null;
  if (!tapped || !playing || paused) return;
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera);
  if (!ray.ray.intersectPlane(flat, hit)) return;
  goTo(hit.x, hit.z, ray.ray);
}
/** How tall and how wide a thing is to a finger: people and stalls are tapped on their body, not on the ground they stand on. */
const body = (key: string): [number, number] => (key.startsWith('npc') || key === 'shop' ? [1.5, 0.62] : key === 'stall' ? [2.2, 1.2] : key === 'stove' ? [1.5, 0.75] : [0.3, 1.15]);
const foot = new THREE.Vector3();
const top = new THREE.Vector3();
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);

/** Walk to a tapped spot; when it is something to use, use it on arrival. */
function goTo(x: number, z: number, from?: THREE.Ray): void {
  if (placing) { path = findPath(me.pos, x, z); return; }
  const target = allActs().filter((a) => !a.key.startsWith('decor')).map((a) => {
    const bed = a.key.startsWith('bed'), [h, w] = body(a.key);
    const d = Math.hypot(a.at.x - x, a.at.z - z) / (bed ? 0.82 : 1.15);
    if (bed || !from) return { a, d };
    // an earlier share of the reach, so a neighbour standing on a bed wins over the bed
    return { a, d: Math.min(d, (Math.sqrt(from.distanceSqToSegment(foot.copy(a.at), top.copy(a.at).setY(a.at.y + h))) / w) * 0.6) };
  }).filter((q) => q.d < 1).sort((p, q) => p.d - q.d)[0]?.a;
  onArrive = target?.key ?? null;
  if (target && Math.hypot(target.at.x - me.pos.x, target.at.z - me.pos.z) < target.r * 0.85) { path = []; arrive(); return; }
  if (target?.key.startsWith('bed')) z = target.at.z + 0.72;
  path = findPath(me.pos, target && !target.key.startsWith('bed') ? target.at.x : x, target?.key.startsWith('bed') ? z : target ? target.at.z + 0.95 : z);
}
/** The neighbour the player is walking up to, who waits for them. */
const awaited = (): NpcId | null => (onArrive?.startsWith('npc_') ? (onArrive.slice(4) as NpcId) : null);
function arrive(): void {
  const k = onArrive;
  onArrive = null;
  if (!k) return;
  const a = allActs().find((q) => q.key === k);
  if (a && Math.hypot(a.at.x - me.pos.x, a.at.z - me.pos.z) < a.r) a.run();
}

window.addEventListener('keydown', (e) => {
  if (e.repeat && e.code !== 'Space') return;
  unlock();
  if (e.code === 'Escape') { if (miniOpen()) return; if (placing) stopPlacing(); else if (playing) closePanel(); return; }
  keys.add(e.code);
  if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
    if (e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    if (e.repeat || paused) return;
    if (pressMini(true)) return;
    if (!playing || panelOpen()) return;
    holding = true;
    primary();
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') { holding = false; pressMini(false); }
});
window.addEventListener('blur', () => { keys.clear(); holding = false; });
window.addEventListener('pointerup', () => { holding = false; });

function primary(): void {
  if (fishing) { pull(); return; }
  if (placing) { setDown(); return; }
  reach()[0]?.run();
}

function movePlayer(dt: number): void {
  me.speed = 0;
  if (!playing || panelOpen() || miniOpen() || fishing) { path = []; me.update(dt, clock); return; }
  if (busy > 0) {
    busy -= dt;
    if (later && busy < 0.16) { const f = later; later = null; f(); }
    if (busy <= 0) {
      me.strike('none');
      me.tool('');
      // keep working while the button is held
      if (holding) { const a = reach()[0]; if (a?.key.startsWith('bed') && !a.off) a.run(); }
    }
    me.update(dt, clock);
    return;
  }
  let dx = 0, dz = 0;
  if (stick?.e) { dx = stick.dx; dz = stick.dy; if (Math.hypot(dx, dz) < 0.18) dx = dz = 0; }
  if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) dz -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) dz += 1;
  const top = 3.9 * (1 + 0.15 * S.up.boots);
  let speed = top * Math.min(1, Math.max(0.45, Math.hypot(dx, dz)));
  if (dx || dz) { path = []; onArrive = null; }
  else if (path.length) {
    const d = follow(path, me.pos);
    if (d) { [dx, dz] = d; speed = top; } else arrive();
  }
  if (dx || dz) {
    const x = me.pos.x, z = me.pos.z;
    me.move(dx, dz, speed, dt);
    stuck = path.length && Math.hypot(me.pos.x - x, me.pos.z - z) < speed * dt * 0.25 ? stuck + dt : 0;
    if (stuck > 0.5) { path = []; stuck = 0; arrive(); }
    if (me.pose !== 'none') me.strike('none');
  }
  // walking along the beds with the button held works them one after the other
  if (holding && busy <= 0 && !panelOpen()) { const a = reach()[0]; if (a?.key.startsWith('bed') && !a.off) a.run(); }
  me.update(dt, clock);
}

// ───────────────────────── HUD ─────────────────────────
const svg = (d: string): HTMLElement => { const s = el('span'); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; return s.firstChild as HTMLElement; };
const purse = el('div', { class: 'purse' });
const goalsBox = el('button', { class: 'goals', 'aria-label': 'Go to the next goal' });
const actBox = el('div', { class: 'act' });
const tools = el('div', { class: 'tools' },
  el('button', { class: 'tool', 'aria-label': 'Basket', onclick: () => ui(openBag) }, svg('M7 9l3.2-5.6a1 1 0 011.7 1L9.300 9h5.400l-2.600-4.600a1 1 0 011.700-1L17 9h4a1 1 0 011 1.200l-1.900 8.600A2.500 2.500 0 0117.700 21H6.300a2.500 2.500 0 01-2.400-2.200L2 10.200A1 1 0 013 9zm1 3v5h1.800v-5zm3.100 0v5h1.800v-5zm3.100 0v5H16v-5z')),
  el('button', { class: 'tool', 'aria-label': 'Decorate', onclick: () => ui(openDecor) }, svg('M12 2a3.200 3.200 0 013.100 2.500A3.200 3.200 0 0117.500 10 3.200 3.200 0 0113 13.600V15h6l-1.500 6.100a1.200 1.200 0 01-1.200.9H7.700a1.200 1.200 0 01-1.200-.9L5 15h6v-1.400A3.200 3.200 0 016.500 10a3.200 3.200 0 012.400-5.500A3.200 3.200 0 0112 2zm0 5.200a1.900 1.900 0 100 3.800 1.900 1.900 0 000-3.800z')),
  el('button', { class: 'tool', 'aria-label': 'Menu', onclick: () => ui(openMenu) }, svg('M4 5.500h16a1.400 1.400 0 010 2.800H4a1.400 1.400 0 010-2.800zm0 5.100h16a1.400 1.400 0 010 2.800H4a1.400 1.400 0 010-2.800zm0 5.100h16a1.400 1.400 0 010 2.800H4a1.400 1.400 0 010-2.800z')));
hudLayer.append(el('div', { class: 'hud' }, purse, goalsBox), tools, actBox);
document.body.append(root);

function ui(f: () => void): void {
  unlock();
  if (!playing || paused || miniOpen()) return;
  if (fishing) endCast();
  stopPlacing();
  sfx('tap');
  f();
}

function placeOf(p: Place): THREE.Vector3 {
  switch (p) {
    case 'farm': return new THREE.Vector3(FARM.x - 0.8, 0, FARM.z);
    case 'stall': return stallFront;
    case 'shop': return folk.find((f) => f.id === 'bear')!.a.pos;
    case 'kitchen': return STOVE;
    case 'pond': return FISH_SPOT;
    case 'home': return HOME;
    case 'town': return (folk.find((f) => { const o = S.orders[f.id]; return o && has(o.item) >= o.n; }) ?? folk.find((f) => S.orders[f.id]) ?? folk[2]).a.pos;
  }
}
/** Where the next goal is waiting: goods first when the goal is to sell and there is nothing on the stall. */
function lead(): { i: number; at: THREE.Vector3 } | null {
  const g = chapterGoals();
  const i = g.findIndex((q) => !goalDone(q));
  return i < 0 ? null : { i, at: placeOf(g[i].at) };
}
goalsBox.addEventListener('click', () => {
  unlock();
  const l = lead();
  if (!l || !playing || paused || panelOpen() || miniOpen() || fishing) return;
  const g = chapterGoals()[l.i];
  path = findPath(me.pos, l.at.x, l.at.z + (g.at === 'farm' || g.at === 'pond' || g.at === 'home' ? 0 : g.at === 'stall' ? 0.1 : 1));
  onArrive = null;
});

let hudSig = '';
let actSig = '';
function drawHud(): void {
  const goals = chapterGoals();
  const l = lead();
  const sig = `${S.coins}|${S.chapter}|${goals.map(goalValue).join()}|${l?.i}`;
  if (sig !== hudSig) {
    hudSig = sig;
    purse.replaceChildren(coin(), `${S.coins}`);
    goalsBox.replaceChildren(el('h2', {}, `${S.chapter + 1}. ${CHAPTERS[Math.max(0, S.chapter)].title}`), ...goals.map((g, i) => {
      const done = goalDone(g), v = Math.min(goalValue(g), g.n);
      return el('div', { class: `goal${done ? ' done' : ''}${l?.i === i ? ' lead' : ''}` }, el('span', {}, g.text), el('b', {}, done ? '✓' : `${v}/${g.n}`), el('i', { style: `--p:${done ? 1 : v / g.n}` }));
    }));
  }
  // the action corner
  const hidden = !playing || panelOpen() || miniOpen();
  const acts = hidden ? [] : reach();
  const atBeds = acts[0]?.key.startsWith('bed') && !S.beds[Number(acts[0].key.slice(3))];
  const seeds = atBeds ? CROP_IDS.filter((c) => has(`seed_${c}`)) : [];
  const mode = hidden ? 'x' : placing ? `p${placing.k}${placing.ok}` : fishing ? `f${fishing.t > fishing.bite}` : busy > 0 ? actSig : acts.map((a) => a.key + a.text + a.img).join() + seeds.map((c) => c + has(`seed_${c}`)).join() + (seeds.length ? S.seed : '');
  if (mode === actSig) return;
  actSig = mode;
  actBox.replaceChildren();
  const small = (cls: string, run: () => void, name: string, ...kids: (Node | string)[]): HTMLElement =>
    el('button', { class: cls, 'aria-label': name, onpointerdown: (e: Event) => { e.preventDefault(); unlock(); if (!paused) run(); }, onclick: (e: MouseEvent) => { if (e.detail === 0 && !paused) run(); } }, ...kids);
  const go = (img: string, text: string, run: () => void, off = false): HTMLElement =>
    el('button', { class: `go${off ? ' off' : ''}`, onpointerdown: (e: Event) => { e.preventDefault(); unlock(); if (paused) return; holding = true; run(); }, onclick: (e: MouseEvent) => { if (e.detail === 0 && !paused) run(); } }, el('span', { class: 'ic' }, icon(img)), text);
  if (hidden) return;
  if (placing) {
    const { k, ok } = placing;
    actBox.append(el('div', { class: 'row' }, small('btn plain', stopPlacing, 'Done', 'Done'), small('btn plain', () => { if (placing) placing.r = (placing.r + Math.PI / 4) % (Math.PI * 2); sfx('tap'); }, 'Turn', 'Turn')), go(k, `Place, ${DECOR[k].price}`, setDown, !ok));
  } else if (fishing) actBox.append(go('rod', fishing.t > fishing.bite ? 'Pull!' : 'Wait…', pull, fishing.t <= fishing.bite));
  else {
    if (seeds.length > 1) actBox.append(el('div', { class: 'row seeds' }, ...seeds.map((c) => small(`seed${c === S.seed ? ' sel' : ''}`, () => { S.seed = c; touch(); sfx('tap'); }, `${ITEMS[c].name} seeds`, icon(`seed_${c}`), el('span', { class: 'n' }, `${has(`seed_${c}`)}`)))));
    if (acts[1]) actBox.append(small('btn plain', () => acts[1].run(), acts[1].text, acts[1].text));
    if (acts[0]) actBox.append(go(acts[0].img, acts[0].text, primary, acts[0].off));
  }
}

// a bobbing arrow over the place of the next goal, and a ring under what the button will touch
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 4), new THREE.MeshLambertMaterial({ color: '#f0b83e', emissive: '#8a4b10' }));
arrow.rotation.x = Math.PI;
const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.62, 36), new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.85, depthWrite: false }));
ring.rotation.x = -Math.PI / 2;
function drawMarks(): void {
  const l = playing ? lead() : null;
  const far = l && Math.hypot(l.at.x - me.pos.x, l.at.z - me.pos.z) > 2.6;
  arrow.visible = !!far && !placing;
  if (l) { arrow.position.set(l.at.x, (chapterGoals()[l.i].at === 'stall' ? 3.1 : 2.75) + Math.sin(clock * 4) * 0.14, l.at.z); arrow.rotation.y = clock * 1.6; }
  const a = reach()[0];
  ring.visible = !!a && !a.off;
  if (a) {
    const s = a.key.startsWith('bed') ? 1.45 : 1;
    ring.position.set(a.at.x, a.key.startsWith('bed') ? 0.2 : floor(a.at.x, a.at.z) + 0.04, a.at.z);
    ring.scale.setScalar(s + Math.sin(clock * 5) * 0.04);
  }
}

// ───────────────────────── chapters ─────────────────────────
let endT = 0;
let goalT = 0;
let prize = 0;

function complete(): void {
  if (!playing) return;
  playing = false;
  prize = CHAPTERS[S.chapter].coins;
  S.coins += prize;
  S.stats.done = S.chapter + 1;
  touch();
  if (fishing) endCast();
  abortMini();
  closePanel();
  stopPlacing();
  path = [];
  busy = 0;
  later = null;
  me.tool('');
  me.strike('cheer');
  sfx('win');
  burst(me.pos, CONFETTI, 90, { y: 1.6, up: 6, out: 3.2, size: 0.1, life: 2.2, g: 7, flat: true });
  flush();
  events.emit('win');
  endT = 1.5;
}

/** Starting a chapter over is this game's only way to lose one: there is no failing otherwise. */
function startOver(): void {
  if (!playing) return;
  playing = false;
  events.emit('lose', { canRevive: false });
  restoreSnapshot();
  startLevel(S.chapter);
}
hooks.restart = startOver;
hooks.next = () => startLevel(Math.min(CHAPTERS.length - 1, S.chapter + 1));
hooks.sound = setSound;
hooks.cheer = (id) => folk.find((f) => f.id === id)?.a.strike('cheer');

function startLevel(index: number): void {
  index = Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(index) || 0));
  if (!ready) { pending = index; return; }
  if (!loaded) {
    loaded = true;
    load();
    // what was watered kept growing while the player was away
    const away = S.seen ? Math.max(0, (Date.now() - S.seen) / 1000) : 0;
    for (const b of S.beds) if (b?.wet) b.t += away;
    // left on the "chapter complete" page: go on with the next one, unless a level was asked for
    if (S.stats.done === index + 1 && S.chapter === index && index < CHAPTERS.length - 1 && !new URLSearchParams(location.search).has('level')) index++;
  }
  endT = 0;
  if (fishing) endCast();
  abortMini();
  closePanel();
  stopPlacing();
  clearTitle();
  if (S.chapter !== index || S.stats.done === index + 1) {
    S.chapter = index;
    S.stats.done = 0;
    S.base = { ...S.stats };
    if (!S.gifts.includes(index)) {
      S.gifts.push(index);
      for (const [k, n] of Object.entries(CHAPTERS[index].gift ?? {})) give(k, n);
    }
    touch();
    snapshot();
  }
  setSound(S.sound);
  resetFolk();
  drawShelf();
  drawDecor();
  path = [];
  onArrive = later = null;
  busy = 0;
  holding = false;
  me.tool('');
  me.strike('none');
  if (!me.speed && clock < 1) { me.pos.copy(SPAWN); me.heading = me.g.rotation.y = 0.5; look.copy(SPAWN); intro = 1; }
  playing = true;
  paused = false;
  holdSound(false);
  tickBeds(0);
  title(`Chapter ${index + 1}`, CHAPTERS[index].title, CHAPTERS[index].intro);
  events.emit('levelStart', { index, difficulty: 'normal' });
}

// ───────────────────────── loop ─────────────────────────
let last = 0;
let saveT = 0;
let slow = 0;
let frames = 0;
let shade = false;
function frame(ms: number): void {
  requestAnimationFrame(frame);
  const raw = Math.max(0, (ms - last) / 1000);
  const dt = Math.min(0.05, raw);
  last = ms;
  if (paused) return;
  clock += dt;
  wind.value = clock;
  if (loaded) {
    day += dt;
    if (playing) FalconSDK.analytics.turn.tick(dt);
    setTime(day);
    tickBeds(dt);
    movePlayer(dt);
    tickFolk(dt, clock, me.pos, awaited(), me.speed === 0);
    tickFishing(dt);
    tickMini(dt);
    tickGhost();
    drawHud();
    drawMarks();
    tickMusic();
    goalT -= dt;
    if (playing && goalT <= 0) { goalT = 0.25; if (!miniOpen() && !panelOpen() && busy <= 0 && chapterGoals().every(goalDone)) complete(); }
    if (endT > 0 && (endT -= dt) <= 0) openChapterEnd(prize);
    saveT -= dt;
    if (saveT <= 0) { saveT = 2; flush(); }
  } else me.update(dt, clock);
  tickWorld(dt, clock);
  tickFx(dt);
  moveCamera(dt);
  placeTags(camera, dt);
  // shadows are redrawn every other frame: nobody sees it, and it halves their cost
  if ((shade = !shade)) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  // a phone that cannot keep up gets fewer pixels
  if (raw < 0.25 && ++frames > 40) {
    slow += raw > 0.027 ? 1 : -0.6;
    slow = Math.max(0, slow);
    if (slow > 45 && dpr > 0.9) { dpr = Math.max(0.9, dpr * 0.82); slow = 0; frames = 0; resize(); }
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { holdSound(true); if (loaded) flush(); } else if (!paused) holdSound(false); });
window.addEventListener('pagehide', () => { if (loaded) flush(); });
window.addEventListener('resize', resize);

void loadAssets().then(() => {
  drawIcons();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  buildWorld();
  initFx();
  initFolk();
  scene.add(arrow, ring);
  rebuildPaths();
  me = new Actor('cat', SPAWN.x, SPAWN.z, 1.02);
  setTime(0);
  resize();
  ready = true;
  last = performance.now();
  if (pending !== null) startLevel(pending);
  requestAnimationFrame(frame);
});

/** What the SDK and Falcon IDE drive. See falcon-game.ts for every member. */
export const game: FalconGame = {
  getLevelCount: () => CHAPTERS.length,
  startLevel,
  on: events.on,
  debug: { win: complete, lose: startOver },
  pause: () => { paused = true; holding = false; keys.clear(); holdSound(true); },
  resume: () => { paused = false; last = performance.now(); holdSound(false); },
  getProgress: () => { const g = chapterGoals(); return Math.round((100 * g.reduce((s, q) => s + Math.min(1, goalValue(q) / q.n), 0)) / g.length); },
};

if (import.meta.env.DEV || new URLSearchParams(location.search).has('mock')) {
  // for automated play tests
  Object.assign(window, { __paws: { get S() { return S; }, get me() { return me; }, folk, goTo, primary, reach, info: () => renderer.info.render, setDay: (d: number) => { day = d; }, NPCS,
    screen: (id: NpcId, h: number) => { const q = folk.find((f) => f.id === id)!.a.pos.clone().setY(h).project(camera); return [((q.x + 1) / 2) * innerWidth, ((1 - q.y) / 2) * innerHeight]; } } });
}
