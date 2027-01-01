// The first morning: Grandpa's key, a card for each trade, and a go at whichever trade one picks, with borrowed things.
// It begins in front of the house; a farmer then goes over to the farm, everybody else has their place beside the house.
// Nothing can go wrong here: whoever slips tries again, or walks out into the garden.
import * as THREE from 'three';
import type { Actor } from '../../core/actors';
import { cropMat, make, paint, wetMat } from '../../core/assets';
import type { Dye } from '../../core/assets';
import { sfx } from '../../core/audio';
import { burst } from '../../core/fx';
import { HOME_LOT } from '../../core/map';
import type { Frame, Touch } from '../../core/stage';
import { button, el, icon } from '../../core/ui';
import { Cup, RIM, Spouts } from '../../town/cup';
import type { Liquid } from '../../town/cup';
import { grow, lawn, scatter, way } from '../../town/lawn';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { Play } from '../../town/scene';
import type { Role } from '../../town/scene';
import { CARDS, EARLY, FISH, HANDOVER, HELLO, KEY, MISSED, SAYS, TRADES } from './data';
import type { Said, TradeId } from './data';
import './style.css';
import { phrase } from '../../core/words';

/** Where each trade has its place, from left to right. The beds are on the farm, which is a set of its own. */
const TABLE = 2.7, TEA = 5.6, BROOK = 9.2;
const BEDS = [-1.02, 0, 1.02], BED_Z = 0.75;
/** Where one stands to water them, and how far beside its middle the can then hangs. Mochi looks on from the left. */
const BEHIND = -0.16, HAND = 0.3, LOOKS_ON = -1.85;
const GLASS = new THREE.Vector3(TEA, 0.52, 0.98);
const TOP = 0.52, CAKE = new THREE.Vector3(TABLE, TOP, 0.75), ICED = TOP + 0.146 + 0.26, RING = 0.262, DOTS = 14;
const FLOAT = new THREE.Vector3(BROOK - 0.15, 0.02, 1.55);
const TAU = Math.PI * 2;

type Both = { tall: Frame; wide: Frame };
const view = (x: number, y: number, z: number, pitch: number, tall: [number, number], wide: [number, number], low = 0): Both =>
  ({ tall: { look: [x, y, z], pitch, w: tall[0], h: tall[1] }, wide: { look: [x, y - low, z], pitch, w: wide[0], h: wide[1] } });
const MEET = view(0.05, 0.95, 0, 0.18, [1.55, 2.2], [3.7, 1.85], 0.4);
const LOOK: Record<TradeId, Both> = {
  // the beds are low down, and nothing of them behind the words
  farmer: (() => { const { tall, wide } = view(-0.3, 0.8, 0, 0.3, [2.2, 2.1], [4.1, 1.95], -0.2); return { tall, wide: { ...wide, clear: true } }; })(),
  tea: view(TEA, 0.78, 0.4, 0.3, [1.2, 1.7], [2.4, 1.25], 0.3),
  baker: view(TABLE, 0.78, 0.4, 0.34, [1.3, 1.8], [2.6, 1.35], 0.3),
  angler: view(BROOK, 0.6, 0.6, 0.42, [1.72, 2.0], [3.4, 2.0], 0.55),
};
/** The same place while the cards lie over the lower half of the screen. */
const above = ({ tall, wide }: Both): Both => ({
  tall: { ...tall, look: [tall.look[0], tall.look[1] - 0.32, tall.look[2]], w: tall.w * 1.12, h: tall.h * 1.3 },
  wide: { look: [wide.look[0], wide.look[1] - 0.62, wide.look[2]], pitch: wide.pitch, w: wide.w * 1.5, h: wide.h * 1.75 },
});
/** Down on the cake; held flat there is room for the two who look on, too. */
const CLOSE: Both = { tall: view(TABLE, 0.66, 0.68, 0.95, [0.78, 0.9], [1, 1]).tall, wide: { look: [TABLE, 0.7, 0.36], pitch: 0.78, w: 1.1, h: 0.82, clear: true } };
/** Close to the cup, and low enough to see through the glass how high the tea is. */
const POUR: Both = { tall: { look: [TEA, 0.86, 0.7], pitch: 0.24, w: 0.94, h: 0.9, clear: true }, wide: { look: [TEA, 0.9, 0.6], pitch: 0.22, w: 1.1, h: 0.76, clear: true } };
/** From the hats down to the bobber, and nothing of it behind the words: one has to see it dip. */
const WATCH: Both = (() => { const { tall, wide } = view(BROOK, 0.4, 0.6, 0.42, [1.72, 1.4], [2.6, 1.4]); return { tall: { ...tall, clear: true }, wide: { ...wide, clear: true } }; })();

/** Soft light on the brook, painted once and then moved along. */
function ripples(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d')!;
  g.fillStyle = '#86cfe4';
  g.fillRect(0, 0, n, n);
  g.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = (i * 97) % n, y = (i * 61) % n, long = 16 + (i * 23) % 34;
    g.strokeStyle = i % 3 ? '#a9e2f0' : '#d3f3f9';
    g.lineWidth = i % 3 ? 5 : 3;
    // drawn four times over the edges, so that it repeats without a seam
    for (const [ox, oy] of [[0, 0], [-n, 0], [0, -n], [-n, -n]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + long / 2, y + oy - 7, x + ox + long, y + oy); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 8);
  t.anisotropy = 4;
  return t;
}

/** Returns what has to be moved along. */
function scenery(s: THREE.Object3D): (dt: number) => void {
  const put = (name: string, x: number, z: number, r = 0, k = 1, dye?: Dye, y = 0, shadow = false): THREE.Group => {
    const o = make(name, paint, shadow, dye);
    o.position.set(x, y, z);
    o.rotation.y = r;
    o.scale.setScalar(k);
    s.add(o);
    return o;
  };
  // the meadow ends at the bank of the brook
  lawn(s, -30, 30, -60, 0.4);
  lawn(s, -30, 7.3, 0.4, 14.4);
  const map = ripples(), brook = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshLambertMaterial({ map }));
  brook.rotation.x = -Math.PI / 2;
  brook.position.set(15.2, -0.1, 7.4);
  brook.receiveShadow = true;
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(16, 0.09), new THREE.MeshLambertMaterial({ color: '#e9fafc', transparent: true, opacity: 0.8 }));
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(15.2, -0.092, 0.56);
  s.add(brook, foam);
  const bank = new THREE.Mesh(new THREE.BoxGeometry(16, 0.16, 0.16), new THREE.MeshLambertMaterial({ color: '#c9a878' }));
  bank.position.set(15.2, -0.1, 0.44);
  bank.receiveShadow = true;
  const side = bank.clone();
  side.scale.x = 0.9;
  side.rotation.y = Math.PI / 2;
  side.position.set(7.3, -0.1, 7.6);
  s.add(bank, side);
  way(s, [[-14, -0.35], [7.2, -0.35]], 1.5);
  way(s, [[0.2, -0.7], [0.2, -3.2], [-0.35, -4.9]], 1.05);
  put('flowerarch', 0.2, -2.15, 0, 0.95, undefined, 0, true);
  put('cottage2', -1.1, -6.4, 0.12, 1, { roof: HOME_LOT.roof, wall: HOME_LOT.wall, bold: true });
  put('mailbox', 1.35, -1.55, -0.2, 1, undefined, 0, true);
  for (let i = -3; i < 9; i++) if (i !== 4) put('picket', -8 + i * 2.05, -2.15, 0, 1, undefined, 0, true);
  for (const [n, x, z, k] of [['tree0', -7, -5.4, 0.8], ['tree1', 4.6, -5.8, 0.85], ['appletree', 8.0, -5.4, 0.85], ['tree0', 13, -6, 0.9], ['appletree', -11, -5, 0.9], ['cypress', 11, -8, 0.9], ['blossom', -5.2, -7.2, 0.9], ['cypress', -9, -7.6, 1], ['cypress', 3.4, -9, 1.1], ['tree1', 6.6, -8.4, 1], ['tree0', -13, -8.5, 1.1]] as const) put(n, x, z, x, k);
  for (const [x, z, k] of [[-2.5, -2.75, 0.75], [3.1, -2.8, 0.7], [6.3, -2.9, 0.8], [-6.6, -2.9, 0.75], [10.6, -2.7, 0.8]] as const) put('flowerbush', x, z, x, k);
  put('hydrangea', -2.4, -1.65, 0.4, 0.75, { roof: '#8fb4f2' });
  put('birdbath', -4.1, -1.5, 0, 0.9, undefined, 0, true);
  put('flowerbush', -5.6, 1.3, 1, 0.8);
  put('beehive', 4.9, -1.5, -0.2, 0.9);
  for (const [x, z, k] of [[10.45, 1.25, 0.95], [8.05, 2.5, 0.9], [10.3, 2.95, 1.1], [11.9, 2.1, 1]] as const) put('lily', x, z, x, k, undefined, -0.09);
  for (const [x, z, k] of [[7.9, 0.72, 0.75], [11.3, 0.62, 0.9], [11.6, 0.8, 0.7], [7.6, 0.85, 0.9], [12.2, 0.7, 1]] as const) put('reed', x, z, x, k);
  // the little table: a board on a stump, with a cloth
  put('stump', TABLE, 0.75, 0.4, 1.02, undefined, 0, true);
  const laid = (x: number, colour: string, r = 0.72): void => {
    const board = new THREE.Mesh(new THREE.CylinderGeometry(r, r - 0.02, 0.05, 40), new THREE.MeshLambertMaterial({ color: '#c98d55' })), cloth = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.08, r - 0.06, 0.012, 40), new THREE.MeshLambertMaterial({ color: colour }));
    board.position.set(x, TOP - 0.035, 0.75);
    cloth.position.set(x, TOP - 0.004, 0.75);
    board.castShadow = board.receiveShadow = cloth.receiveShadow = true;
    s.add(board, cloth);
  };
  laid(TABLE, '#fff4ea');
  put('stump', TEA, 0.75, 1.1, 1.02, undefined, 0, true);
  laid(TEA, '#f58a74', 0.8);
  grow(s, 900, [-15, 16, -6, -1.3], (x, z) => (z < -2.35 || x < 0) && Math.abs(x - 0.1) > 0.85 && !(Math.abs(x + 1.1) < 3 && z < -3.6));
  grow(s, 420, [-12, 7, 1.7, 5], () => true);
  // pebbles along the water
  const pebble = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshLambertMaterial(), 46), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 46; i++) {
    const a = (i * 0.618034) % 1, k = 0.05 + ((i * 0.37) % 1) * 0.07;
    o.position.set(7.5 + a * 8, -0.09, 0.5 + ((i * 0.754878) % 1) * 0.16);
    o.scale.set(k * 1.25, k * 0.8, k);
    o.rotation.y = i;
    o.updateMatrix();
    pebble.setMatrixAt(i, o.matrix);
    pebble.setColorAt(i, c.set(['#d8d2c6', '#bfb9ae', '#e9dfcd', '#cbb79c'][i % 4]));
  }
  pebble.receiveShadow = pebble.castShadow = true;
  pebble.frustumCulled = false;
  s.add(pebble);
  let t = 0;
  return (dt) => { t += dt; map.offset.set(t * 0.012, Math.sin(t * 0.5) * 0.02); foam.position.z = 0.555 + Math.sin(t * 1.3) * 0.015; };
}

/** The farm as it is on the first day: behind Daisy Green, with a well, a shed, and a gate that leads to the houses. */
function farmland(s: THREE.Object3D): void {
  const put = (name: string, x: number, z: number, r = 0, k = 1, dye?: Dye, shadow = true): void => {
    const o = make(name, paint, shadow, dye);
    o.position.set(x, 0, z);
    o.rotation.y = r;
    o.scale.setScalar(k);
    s.add(o);
  };
  const GATE = 2.6, BACK = -4.3;
  lawn(s, -40, 40, -60, 14);
  way(s, [[-14, -0.42], [14, -0.42]], 1.35);
  way(s, [[GATE, -0.9], [GATE, -8]], 1.3);
  put('farmgate', GATE, BACK);
  for (let i = 1; i < 9; i++) for (const q of [-1, 1]) put('picket', GATE + q * (0.35 + i * 2.05), BACK);
  // along the fence, and what stands about on the farm
  for (const [x, c] of [[-0.4, '#ffd24f'], [-2.6, '#ff9a6e'], [-6.9, '#b79bf0'], [5.4, '#ff8fb0'], [9.4, '#ffd24f']] as const) put('border', x, BACK + 0.55, 0, 0.95, { roof: c });
  put('well', -4.5, -2.5, 0.2, 0.95);
  put('toolshed', 5.9, -2.2, -0.12, 0.95);
  put('barrel', 4.55, -1.75, 0, 0.75);
  put('scarecrow', 4.15, -3.05, -0.2, 0.85);
  put('haystack', -7.6, -1.9, 0.3, 0.9);
  put('haybale', -6.2, 1.5, 0.5, 0.7);
  put('sunflowers', 7.9, -2.6, 0, 0.95);
  put('sunflowers', -9.4, -2.9, 0, 0.95);
  put('crate2', 4.6, 0.95, 0.3, 0.8);
  put('hydrangea', 5.9, 1.3, 0.4, 0.75, { roof: '#8fb4f2' });
  // the green and the houses on the other side of it
  for (const [n, x, z, k, c] of [['citytree', -1.6, -7.4, 0.95, '#a9d95a'], ['blossom', -5.8, -7, 0.95, '#ffb3cc'], ['citytree', 7.2, -7.2, 1, '#8ccb52'], ['blossom', 11.4, -7.8, 1, '#ffb3cc'], ['poplar', -9.8, -8, 1, '#a9d95a'], ['poplar', 0.4, -10.4, 1, '#8ccb52'], ['citytree', -13, -7.6, 1, '#a9d95a'], ['poplar', 14.6, -9, 1, '#a9d95a']] as const) put(n, x, z, x, k, { roof: c }, false);
  for (const [n, x, roof] of [['cottage', -11.6, '#e98a4b'], ['cottage2', -4.6, '#6f9fd0'], ['cottage', 3.6, '#7fb768'], ['cottage2', 11.2, '#d9705c']] as const) put(n, x, -16.5, 0, 1, { roof, wall: '#fff3de' }, false);
  const room = (x: number, z: number): boolean => Math.abs(z + 0.42) > 0.85 && Math.abs(x - GATE) > 0.85 && !(Math.abs(x) < 1.75 && z > 0 && z < 1.8);
  grow(s, 1000, [-15, 15, BACK + 0.3, 5], room);
  grow(s, 380, [-15, 15, -9.5, BACK - 0.3], (x) => Math.abs(x - GATE) > 0.85);
  scatter(s, 'straw', [[-6.6, -1.2, 0, 1], [-7.9, -0.9, 1, 1], [-5.6, 1.9, 2, 0.8], [5.1, 1.2, 1, 0.7]]);
}

/** Plays the morning. `start`: what it is going to be; null lets the player choose from `cards`. `chosen` when a trade was tried out to the end, with what goes into the basket; `left` when the player went out before. */
export function firstMorning(start: TradeId | null, cards: TradeId[], on: { chosen(id: TradeId, kept: boolean): void; left(): void }): void {
  let over = false;
  const always = new Map<string, (dt: number) => void>();
  const play = new Play({ frame: MEET, haze: [16, 52], leave: () => leave(), tick: (dt) => { for (const f of [...always.values()]) f(dt); } });
  const { stage } = play, s = stage.scene;
  const leave = (): void => { if (over) return; over = true; stage.close(); on.left(); };
  stage.shade(0, 0.2, 4.5);
  // two places, and only one of them is ever there
  const yard = new THREE.Group(), farm = new THREE.Group();
  s.add(yard, farm);
  always.set('brook', scenery(yard));
  farmland(farm);
  farm.visible = false;

  const who: Partial<Record<NpcId, Actor>> = {};
  const cat = play.player(-0.55, 0.35, 1.02, 0.9);
  const come = (v: NpcId, x: number, z: number, heading = 0): Actor => (who[v] ??= play.actor(v, x, z, NPCS[v].size ?? 1, 0, heading));
  const voice = (v: NpcId): Role => ({ face: `face_${v}`, name: NPCS[v].name, a: who[v] });
  const told = async (lines: Said[]): Promise<void> => { for (const [v, text] of lines) await play.say(voice(v), text); };
  const add = (name: string, x: number, y: number, z: number, k = 1, dye?: Dye, on: THREE.Object3D = s): THREE.Group => { const o = make(name, paint, true, dye); o.position.set(x, y, z); o.scale.setScalar(k); on.add(o); return o; };
  const fly = async (o: THREE.Object3D, to: THREE.Vector3, long = 0.45, high = 0.3): Promise<void> => {
    const from = o.position.clone();
    await stage.glide(long, (k) => { o.position.lerpVectors(from, to, k); o.position.y += Math.sin(k * Math.PI) * high; });
  };
  /** A click that no finger made: things then go about it by themselves. */
  const byItself = (t: Touch): boolean => t.px === 0 && t.py === 0;
  const home = (): HTMLElement => button(start === 'farmer' ? 'To the farm' : 'To the garden', leave, 'plain');

  // ───────── the places ─────────
  const beds = BEDS.map((x) => {
    const soil = add('bed', x, 0, BED_Z, 0.64, undefined, farm), seeds = make('crop_seed', cropMat), sprouts = make('crop_sprout', cropMat);
    sprouts.visible = false;
    soil.add(seeds, sprouts);
    return { x, soil, seeds, sprouts, wet: 0 };
  });
  const stand = add('cakestand', CAKE.x, CAKE.y, CAKE.z), cake = add('roundcake', CAKE.x, CAKE.y + 0.146, CAKE.z, 1, { wall: '#fff3da', roof: '#ffffff' });
  const bag = add('pipingbag', TABLE + 0.5, TOP + 0.05, 0.98, 0.8), basket = add('marketbasket', TABLE - 0.98, 0, 1.1, 1.15);
  bag.rotation.z = -1.35;
  const berry = new THREE.Group(), fruit = make('item_strawberry');
  fruit.scale.setScalar(0.32);
  fruit.position.y = 0.022;
  berry.add(fruit);
  berry.position.set(TABLE - 0.46, TOP + 0.01, 0.95);
  s.add(berry);
  const pot = add('teapot', TEA - 0.5, TOP, 0.74), jug = add('milkjug', TEA + 0.5, TOP, 0.82), cup = new Cup();
  cup.g.position.copy(GLASS);
  s.add(cup.g);
  const net = add('landingnet', BROOK + 1.15, 0.12, 1.75, 0.9), bob = add('bobber', FLOAT.x, FLOAT.y, FLOAT.z, 0.9);
  bob.visible = net.visible = false;

  // ───────── a farmer ─────────
  /** Mochi hands over her can. Then a finger on a bed is where one goes, and as long as it stays there, water runs. */
  async function farmer(): Promise<boolean> {
    const mochi = who.bunny!, first = BEDS[0] + HAND, grip = new THREE.Object3D(), spout = new THREE.Vector3();
    let to = first, pouring = false, alone = false, drops = 0, sound = 0, left = beds.length;
    play.tip(voice('bunny'), SAYS.farmer.how);
    await play.go(cat, [[first, BEHIND]], 3.4);
    cat.heading = -0.9;
    const can = add('can', 0, 0, 0, 1.12);
    can.position.copy(mochi.toolPoint(0, 0, 0)!);
    mochi.tool('');
    play.hold(mochi, 'none');
    play.hold(cat, 'carry');
    sfx('pop');
    await fly(can, cat.g.localToWorld(new THREE.Vector3(-0.3, 0.52, 0.3)), 0.4, 0.25);
    can.removeFromParent();
    cat.tool('can');
    s.add(grip);
    await new Promise<void>((done) => {
      const reach = (x: number): number => Math.min(BEDS[2] + 0.3, Math.max(BEDS[0] - 0.3, x)) + HAND;
      const press = (t: Touch): void => { pouring = true; alone = byItself(t); }, stop = (): void => { pouring = alone = false; };
      const things = [
        stage.prop(grip, { name: 'Watering can', r: 0.36, mid: [0, 0, 0], glow: true, down: press, move: (t) => { to = reach(stage.level(t, 0.5).x); }, up: stop, until: () => !left }),
        ...beds.map((b, i) => stage.prop(b.soil, {
          name: phrase`Bed ${i + 1}`, label: '', r: 0.62, mid: [0, 0.2, 0],
          down: (t) => { press(t); alone = false; to = reach(b.x); }, move: (t) => { to = reach(stage.level(t, 0.2).x); }, up: stop, until: () => b.wet >= 1,
        })),
      ];
      always.set('can', (dt) => {
        if (alone) { const next = beds.find((b) => b.wet < 1); if (next) to = reach(next.x); }
        play.drift(cat, to, BEHIND);
        // a bed that has had enough is no longer something to press, once the finger is off it
        if (!pouring) beds.forEach((b, i) => { if (b.wet >= 1) stage.drop(things[i + 1]); });
        // it is tipped when it has come to where it is wanted
        const there = Math.abs(cat.pos.x - to) < 0.45;
        cat.pour += ((pouring && there ? 1 : 0) - cat.pour) * (1 - Math.exp(-dt * 11));
        grip.position.copy(cat.toolPoint(0, -0.16, 0.05)!);
        if (cat.pour < 0.6) return;
        spout.copy(cat.toolPoint(0, -0.05, 0.5)!);
        if ((drops -= dt) <= 0) { drops = 0.03; burst(spout, ['#bfe9ff', '#8fd6ef', '#ffffff'], 3, { up: 0.1, out: 0.26, size: 0.034, life: 0.42, g: 8, y: 0, spread: 0.07 }); }
        if ((sound -= dt) <= 0) { sound = 0.36; sfx('water'); }
        for (const b of beds) {
          if (b.wet >= 1 || Math.abs(spout.x - b.x) > 0.5) continue;
          b.wet += dt / 1.1;
          if (b.wet > 0.45) (b.soil.children[0] as THREE.Mesh).material = wetMat;
          if (b.wet < 1) continue;
          left--;
          sfx('pop');
          b.sprouts.visible = true;
          void stage.glide(0.6, (k) => { b.sprouts.scale.set(1, 0.05 + 0.95 * k + Math.sin(k * Math.PI) * 0.35, 1); b.seeds.scale.setScalar(Math.max(0.01, 1 - k)); });
          stage.pop(['Three!', 'Two!', 'One!'][left] ?? '', new THREE.Vector3(b.x, 0, BED_Z + 0.6));
          if (left) continue;
          stop();
          for (const p of things) stage.drop(p);
          void stage.wait(0.7).then(done);
        }
      });
    });
    always.delete('can');
    cat.pour = 0;
    play.quiet();
    play.hold(cat, 'carry');
    cat.strike('cheer');
    mochi.strike('cheer');
    sfx('good');
    // and somebody has been painting
    void play.go(cat, [[0.55, BEHIND]], 2).then(() => { cat.heading = -0.6; });
    await stage.wait(0.8);
    const sign = add('gardensign', LOOKS_ON + 0.1, 0.35, 0.1, 0.95);
    await fly(sign, new THREE.Vector3(LOOKS_ON + 0.92, 0, -0.1), 0.45, 0.5);
    sfx('hammer');
    burst(sign.position, ['#a5cf68', '#8f6243', '#ffffff'], 10, { y: 0.1, up: 1.6, size: 0.03 });
    await told(SAYS.farmer.done);
    // both paws free, for what comes next
    play.hold(cat, 'none');
    cat.tool('');
    const down = add('can', 0, 0, 0, 1.12, undefined, farm);
    down.position.set(cat.pos.x - 0.72, 0, -0.4);
    down.rotation.y = -0.7;
    // its origin is up at the handle
    down.position.y = -new THREE.Box3().setFromObject(down).min.y;
    sfx('tap');
    return true;
  }

  // ───────── a tea maker ─────────
  async function tea(): Promise<boolean> {
    const clover = come('sheep', TEA + 2, -0.5, -1.3), spouts = new Spouts(s);
    void play.go(clover, [[TEA + 0.74, -0.15]], 2.4).then(() => { clover.heading = -0.35; });
    void play.go(cat, [[TEA - 0.58, -0.15]], 2.4).then(() => { cat.heading = 0.3; });
    await stage.wait(0.7);
    stage.frame = POUR;
    let line: number | null = null, t = 0;
    always.set('cup', (dt) => cup.tick(dt, t += dt, line));
    /** Hold a pot over the cup until it is as full as that; whoever lets go may go on later. */
    const fill = async (kind: Liquid, o: THREE.Group, name: string, full: number): Promise<void> => {
      const at = o.position.clone(), back = (dt: number): void => { spouts.lean(kind, o, GLASS, dt, false); o.position.lerp(at, 1 - Math.exp(-dt * 11)); };
      line = full;
      await new Promise<void>((done) => {
        let held = false, sound = 0;
        const p = stage.prop(o, { name, r: 0.28, mid: [0, 0.16, 0], glow: true, down: () => { held = true; }, up: () => { held = false; }, until: () => cup.full >= full - 0.001 });
        always.set(kind, (dt) => {
          const left = full - cup.full;
          if (!held) { spouts.stop(); back(dt); return; }
          if (!spouts.lean(kind, o, GLASS, dt, true)) return;
          // it runs slower close to the line
          cup.pour(kind, Math.min(left, dt * (left < 0.13 ? 0.2 : 0.36)));
          spouts.run(kind, o, cup);
          if ((sound -= dt) <= 0) { sound = 0.2; sfx('water'); }
          if (cup.full < full - 0.001) return;
          stage.drop(p);
          done();
        });
      });
      spouts.stop();
      always.set(kind, back);
      line = null;
      sfx('good');
      stage.pop('Right on the line!', GLASS.clone().setY(TOP + RIM + 0.14));
    };
    play.tip(voice('sheep'), SAYS.tea.how);
    await fill('tea', pot, 'Tea', 0.5);
    play.tip(voice('sheep'), SAYS.tea.again);
    await fill('milk', jug, 'Milk', 0.8);
    await stage.wait(0.5);
    play.tip(voice('sheep'), SAYS.tea.last!);
    await new Promise<void>((done) => {
      const p = stage.prop(cup.g, {
        name: 'Cup', r: 0.25, mid: [0, 0.2, 0], glow: true,
        move: ({ dy }) => { cup.g.position.z = GLASS.z - Math.min(0.5, Math.max(0, -dy)); },
        up: (moved, { dy }) => { if (moved && dy > -0.1) { cup.g.position.copy(GLASS); return; } stage.drop(p); done(); },
      });
    });
    play.quiet();
    stage.frame = LOOK.tea;
    await fly(cup.g, clover.g.localToWorld(new THREE.Vector3(0, 0.5, 0.42)), 0.5, 0.25);
    clover.g.attach(cup.g);
    clover.strike('cheer');
    sfx('good');
    burst(clover.pos.clone().setY(0.9), ['#ff9fbd', '#ffd75c', '#ffffff'], 18, { y: 0.2, up: 1.6, out: 0.8, size: 0.03, g: 4 });
    await stage.wait(0.9);
    await told(SAYS.tea.done);
    return true;
  }

  // ───────── a baker ─────────
  async function baker(): Promise<boolean> {
    const truffle = come('pig', TABLE + 1.9, -0.5, -1.3);
    void play.go(truffle, [[TABLE + 0.72, -0.2]], 2.4).then(() => { truffle.heading = -0.35; });
    void play.go(cat, [[TABLE - 0.5, -0.15]], 2.4).then(() => { cat.heading = 0.3; });
    await stage.wait(0.7);
    stage.frame = CLOSE;
    play.tip(voice('pig'), SAYS.baker.how);
    const guide = new THREE.Group(), pink = new THREE.MeshBasicMaterial({ color: '#ff8fb4' });
    for (let i = 0; i < DOTS; i++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.018, 14), pink); d.rotation.x = -Math.PI / 2; d.position.set(Math.sin((i / DOTS) * TAU) * RING, 0, Math.cos((i / DOTS) * TAU) * RING); guide.add(d); }
    guide.position.set(CAKE.x, ICED + 0.004, CAKE.z);
    s.add(guide);
    const cream: (THREE.Group | null)[] = Array.from({ length: DOTS }, () => null), tip = new THREE.Vector3(CAKE.x + 0.4, ICED + 0.12, CAKE.z + 0.2), dots = new THREE.Group();
    dots.position.set(CAKE.x, ICED, CAKE.z);
    s.add(dots);
    let pressing = false, alone = false, at = 0.9, left = DOTS;
    await new Promise<void>((done) => {
      const p = stage.prop(bag, {
        name: 'Cream', r: 0.24, mid: [0, 0.25, 0], glow: true,
        down: (t) => { pressing = true; alone = byItself(t); },
        move: (t) => {
          // near the ring the bag runs along it: a paw is not a pair of compasses
          const q = stage.level(t, ICED).sub(CAKE).setY(0), r = q.length();
          if (Math.abs(r - RING) < 0.17 && r > 0.02) q.multiplyScalar(RING / r);
          tip.set(CAKE.x + q.x, ICED + 0.055, CAKE.z + q.z);
        },
        up: () => { pressing = alone = false; tip.y = ICED + 0.12; },
        until: () => !left,
      });
      always.set('bag', (dt) => {
        if (alone) { at += dt * 2.3; tip.set(CAKE.x + Math.sin(at) * RING, ICED + 0.055, CAKE.z + Math.cos(at) * RING); }
        bag.position.lerp(tip, 1 - Math.exp(-dt * 16));
        bag.rotation.z += (-0.32 - bag.rotation.z) * (1 - Math.exp(-dt * 9));
        const squeeze = pressing ? 1 + Math.sin(performance.now() / 70) * 0.03 : 1;
        bag.scale.set(0.8 * squeeze, 0.8, 0.8 * squeeze);
        if (!pressing) return;
        const x = bag.position.x - CAKE.x, z = bag.position.z - CAKE.z;
        if (Math.abs(Math.hypot(x, z) - RING) > 0.05) return;
        const a = (Math.atan2(x, z) + TAU) % TAU, i = Math.round((a / TAU) * DOTS) % DOTS;
        if (cream[i]) return;
        const d = cream[i] = make('dollop');
        d.position.set(Math.sin((i / DOTS) * TAU) * RING, 0, Math.cos((i / DOTS) * TAU) * RING);
        d.rotation.y = i;
        dots.add(d);
        guide.children[i].visible = false;
        void stage.glide(0.22, (k) => d.scale.setScalar(0.3 + 0.95 * k));
        sfx('tap');
        if (--left) return;
        pressing = false;
        stage.drop(p);
        done();
      });
    });
    sfx('good');
    always.delete('bag');
    void fly(bag, new THREE.Vector3(TABLE + 0.44, TOP + 0.06, 1.1), 0.4);
    play.tip(voice('pig'), SAYS.baker.again);
    const top = new THREE.Vector3(CAKE.x, ICED + 0.004, CAKE.z);
    await new Promise<void>((done) => {
      const from = berry.position.clone(), hold = new THREE.Vector3();
      const p = stage.prop(berry, {
        name: 'Strawberry', r: 0.12, mid: [0, 0.07, 0], glow: true,
        down: (t) => hold.copy(berry.position).sub(stage.level(t, ICED)),
        move: (t) => berry.position.copy(stage.level(t, ICED)).add(hold).setY(ICED + 0.05),
        up: (moved) => {
          if (moved && Math.hypot(berry.position.x - top.x, berry.position.z - top.z) > 0.2) { void fly(berry, from, 0.3, 0.05); return; }
          stage.drop(p);
          void fly(berry, top, moved ? 0.15 : 0.45, moved ? 0.02 : 0.25).then(done);
        },
      });
    });
    sfx('pop');
    burst(top, ['#ffd0dc', '#ffffff', '#ffd75c'], 12, { y: 0.1, up: 1.2, out: 0.6, size: 0.02, g: 3 });
    await stage.wait(0.5);
    // one cake, two halves
    play.quiet();
    stage.frame = LOOK.baker;
    truffle.strike('cheer');
    await stage.wait(0.45);
    sfx('dig');
    const halves = [0, Math.PI].map((r) => { const h = new THREE.Group(), half = make('halfcake'); half.rotation.y = r; h.add(half); h.position.copy(cake.position); s.add(h); return h; });
    cake.visible = false;
    for (const d of [...dots.children]) halves[d.position.z < 0 ? 0 : 1].attach(d);
    halves[0].attach(berry);
    await stage.glide(0.45, (k) => { halves[0].position.z = CAKE.z - 0.03 * k; halves[1].position.z = CAKE.z + 0.2 * k; halves[1].position.y = cake.position.y + 0.1 * k; });
    await stage.wait(0.35);
    halves[1].rotation.y = 0;
    const inside = basket.position.clone().add(new THREE.Vector3(0, 0.2, 0.02));
    void stage.glide(0.6, (k) => halves[1].scale.setScalar(1 - 0.32 * k));
    await fly(halves[1], inside, 0.6, 0.35);
    sfx('pop');
    stand.visible = true;
    await told(SAYS.baker.done);
    return true;
  }

  // ───────── an angler ─────────
  async function angler(): Promise<boolean> {
    const biscuit = come('dog', BROOK + 1.9, -0.6, -1.2);
    void play.go(biscuit, [[BROOK + 0.95, -0.15]], 2.4).then(() => { biscuit.heading = -0.2; });
    await play.go(cat, [[BROOK - 0.35, 0.12]], 3.2);
    cat.heading = 0;
    cat.tool('rod');
    cat.strike('fish');
    sfx('tap');
    const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 3), 3)), new THREE.LineBasicMaterial({ color: '#fff7e6' }));
    line.frustumCulled = false;
    s.add(line);
    const end = new THREE.Vector3(), p0 = new THREE.Vector3();
    let out = 0;
    bob.visible = true;
    always.set('line', (dt) => {
      if (cat.pose !== 'fish') { cat.strike('fish'); cat.t = 1; }
      out = Math.min(1, out + dt / 0.6);
      const tip = cat.toolPoint(0.02, 1.38, 0.98);
      if (!tip) return;
      if (out < 1) { bob.position.lerpVectors(tip, FLOAT, out); bob.position.y += Math.sin(out * Math.PI) * 0.4; }
      end.copy(bob.position).setY(bob.position.y + 0.1);
      const a = line.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < 9; i++) { p0.lerpVectors(tip, end, i / 8); a.setXYZ(i, p0.x, p0.y - Math.sin((i / 8) * Math.PI) * 0.16, p0.z); }
      a.needsUpdate = true;
    });
    const rings = (at: THREE.Vector3, n = 1): void => burst(at, ['#ffffff', '#d8f3ff'], 5 * n, { up: 0.6, out: 0.7, size: 0.022, life: 0.4, y: 0.02, g: 5 });

    // ── wait for it ──
    stage.frame = WATCH;
    await new Promise<void>((done) => {
      let t = 0, bite = 2 + Math.random() * 1.6, nibble = 1.1, missed = 0, over2 = false;
      const say = (text: string): void => play.tip(voice('dog'), text, button('Pull!', pull, 'main'), missed > 1 && home());
      const again = (text: string): void => { missed++; t = 0; bite = 2 + Math.random() * 1.8; nibble = 0.8 + Math.random(); p.glow = false; say(text); };
      const p = stage.prop(bob, { name: 'Bobber', label: '', r: 0.42, down: () => pull() });
      function pull(): void {
        if (over2 || out < 1) return;
        if (t < bite) { sfx('bad'); again(EARLY); return; }
        over2 = true;
        stage.drop(p);
        always.delete('bite');
        done();
      }
      say(SAYS.angler.how);
      always.set('bite', (dt) => {
        if (out < 1) return;
        t += dt;
        const on2 = t >= bite, small = Math.abs(t - nibble) < 0.14;
        if (small && t - dt < nibble - 0.14 + dt) { sfx('voice'); rings(FLOAT); }
        if (on2 && t - dt < bite) { sfx('bite'); rings(FLOAT, 2); p.glow = true; }
        bob.position.set(FLOAT.x, FLOAT.y + Math.sin(t * 2.6) * 0.014 - (on2 ? 0.13 + Math.sin(t * 21) * 0.02 : small ? 0.05 : 0), FLOAT.z);
        if (t > bite + 2.1) again(MISSED);
      });
    });

    // ── and then the net ──
    sfx('splash');
    const fish = new THREE.Group(), body = make('item_trout');
    body.position.y = -0.18;
    fish.add(body);
    fish.scale.setScalar(0.72);
    fish.position.copy(FLOAT);
    s.add(fish);
    bob.visible = false;
    net.visible = true;
    play.tip(voice('dog'), SAYS.angler.again);
    await new Promise<void>((done) => {
      let t = 0, splash = 0, alone = false, held = false;
      const want = net.position.clone();
      const p = stage.prop(net, {
        name: 'Net', r: 0.36, mid: [0, 0, 0], glow: true,
        down: (q) => { held = true; alone = byItself(q); },
        move: (q) => { want.copy(stage.level(q, 0.05)); want.x = Math.min(BROOK + 1.4, Math.max(BROOK - 1.5, want.x)); want.z = Math.min(2.7, Math.max(0.8, want.z)); },
        up: () => { held = alone = false; },
        until: () => !stage.scene.children.includes(line),
      });
      always.set('net', (dt) => {
        t += dt;
        fish.position.set(FLOAT.x + Math.sin(t * 1.5) * 0.5, 0.02 + Math.abs(Math.sin(t * 5.4)) * 0.1, FLOAT.z + Math.cos(t * 1.1) * 0.22);
        fish.rotation.y = Math.cos(t * 1.5) > 0 ? 0.3 : Math.PI - 0.3;
        fish.rotation.z = Math.sin(t * 11) * 0.3;
        bob.position.copy(fish.position);
        if ((splash -= dt) <= 0) { splash = 0.24; rings(fish.position, 2); if (Math.random() < 0.3) sfx('splash'); }
        if (alone) want.copy(fish.position).setY(0.05);
        net.position.lerp(want, 1 - Math.exp(-dt * (alone ? 5 : 14)));
        if (!held || Math.hypot(net.position.x - fish.position.x, net.position.z - fish.position.z) > 0.26) return;
        always.delete('net');
        stage.drop(p);
        s.remove(line);
        done();
      });
    });
    always.delete('line');
    line.geometry.dispose();
    cat.tool('');
    play.quiet();
    stage.frame = LOOK.angler;
    sfx('splash');
    // up it goes, and so does half of the brook
    const lift = net.position.clone();
    void stage.glide(0.5, (k) => { net.position.lerpVectors(lift, new THREE.Vector3(BROOK + 0.28, 0.75, 0.75), k); });
    always.set('caught', () => { fish.position.copy(net.position).y += 0.02 + Math.abs(Math.sin(performance.now() / 130)) * 0.05; fish.rotation.z = Math.sin(performance.now() / 60) * 0.25; });
    await stage.wait(0.45);
    const hat = cat.pos.clone().setY(1.35);
    burst(hat, ['#d8f3ff', '#8fd6ef', '#ffffff'], 40, { up: 2.4, out: 1.3, size: 0.04, life: 0.9, y: 0 });
    let drip = 0, wet = 6;
    always.set('hat', (dt) => { if ((wet -= dt) < 0) { always.delete('hat'); return; } if ((drip -= dt) <= 0) { drip = 0.16; burst(hat, ['#bfe9ff', '#8fd6ef'], 1, { up: 0.1, out: 0.25, size: 0.026, life: 0.7, y: -0.15, g: 6, spread: 0.24 }); } });
    cat.strike('cheer');
    sfx('good');
    await stage.wait(0.5);
    const [[, ask]] = SAYS.angler.done;
    const free = await play.ask(voice('dog'), ask, [{ text: 'Keep it', more: 'For your stall', img: 'trout' }, { text: 'Let it go', more: 'It has somewhere to be', img: 'lily' }]);
    always.delete('caught');
    net.visible = false;
    if (free) {
      await fly(fish, new THREE.Vector3(BROOK + 0.5, -0.1, 2.1), 0.6, 0.7);
      fish.visible = false;
      rings(new THREE.Vector3(BROOK + 0.5, 0, 2.1), 4);
      sfx('splash');
      come('frog', BROOK - 1.25, 0.05, 0.7).strike('cheer');
    } else {
      await fly(fish, cat.g.localToWorld(new THREE.Vector3(0.3, 0.5, 0.3)), 0.4);
      sfx('pop');
      fish.visible = false;
    }
    await told([FISH[free]]);
    if (free) {
      play.quiet();
      const at = new THREE.Vector3(BROOK - 1.05, 0, 1.75);
      await play.hop(who.frog!, at.x, at.z, 0.6, 0.6);
      play.send(who.frog!);
      rings(at, 6);
      sfx('splash');
      await stage.wait(0.4);
    }
    return !free;
  }
  const attempt: Record<TradeId, () => Promise<boolean>> = { farmer, tea, baker, angler };
  const SPOT: Record<TradeId, [number, number, number]> = { farmer: [1.5, BEHIND, -0.5], tea: [TEA - 0.58, -0.15, 0.3], baker: [TABLE - 0.5, -0.15, 0.3], angler: [BROOK - 0.35, -0.1, 0.1] };

  void (async () => {
    /** In front of the house, or over at the farm, where Mochi is waiting. */
    const change = (id: TradeId): void => {
      const over = id === 'farmer';
      if (farm.visible === over) return;
      farm.visible = over;
      yard.visible = jasper.g.visible = key.visible = !over;
      for (const o of [stand, cake, bag, basket, berry, pot, jug, cup.g]) o.visible = !over;
      cat.pos.x = over ? 3.4 : 0.6;
      cat.pos.z = over ? BEHIND : -0.15;
      const mochi = come('bunny', LOOKS_ON, -0.3, 0.45);
      mochi.g.visible = over;
      mochi.tool(over ? 'can' : '');
      play.hold(mochi, over ? 'carry' : 'none');
      stage.cut();
    };
    const jasper = come('raccoon', 3.1, 0.45, -1.57);
    await play.go(jasper, [[0.62, 0.4]], 2.4);
    jasper.heading = -0.9;
    await told([HELLO[0]]);
    const letter = add('letter', 0.36, 0.55, 0.75, 0.9);
    letter.rotation.y = 0.3;
    sfx('page');
    await told([HELLO[1]]);
    // the seal breaks: a key, and perhaps some cards
    const key = add('stallkey', 0.05, 0.6, 0.95, 1.5);
    letter.visible = false;
    sfx('gift');
    burst(letter.position, ['#fff6e2', '#ffd75c', '#ff9fbd'], 22, { y: 0.3, up: 2.2, size: 0.04 });
    let spin = 0;
    always.set('key', (dt) => { spin += dt; key.position.y = 1.62 + Math.sin(spin * 2.4) * 0.04; key.rotation.y = Math.sin(spin * 1.4) * 0.6; });
    cat.strike('cheer');
    await stage.wait(1.0);

    const id = start ?? await new Promise<TradeId>((start) => {
      let pick: TradeId = 'farmer', seen = false;
      const draw = (): void => {
        play.tip(voice('raccoon'), CARDS, el('div', { class: 'answers trades' }, ...cards.map((k) => el('button', { class: k === pick ? 'answer on' : 'answer', 'aria-pressed': `${k === pick}`, onclick: () => { sfx('tap'); pick = k; seen = true; visit(); draw(); } }, icon(TRADES[k].icon), el('span', {}, el('b', {}, TRADES[k].name), el('small', {}, TRADES[k].job))))),
          button(phrase`Start as ${pick === 'angler' ? 'an' : 'a'} ${TRADES[pick].name.toLowerCase()}`, () => { if (!seen) visit(); start(pick); }, 'main'));
      };
      /** A look at where it happens: the cat runs ahead. */
      const visit = (): void => {
        const [x, z, r] = SPOT[pick];
        stage.frame = above(LOOK[pick]);
        change(pick);
        stage.shade(x + 0.5, 0.3, 4);
        void play.go(cat, [[x, z]], 5).then(() => { cat.heading = r; });
      };
      stage.frame = above(MEET);
      draw();
    });
    if (start) {
      await told([['raccoon', HANDOVER[start]]]);
      play.quiet();
    }
    const [x0, z0, r0] = SPOT[id], settle = (): void => { change(id); always.delete('key'); key.visible = false; stage.frame = LOOK[id]; stage.shade(id === 'farmer' ? 0 : x0 + 0.5, id === 'farmer' ? -0.6 : 0.3, id === 'farmer' ? 5.2 : 4); };
    if (id === 'farmer' && !farm.visible) await play.turn(settle); else settle();
    if (start) void play.go(cat, [[x0, z0]], id === 'farmer' ? 3.4 : 5).then(() => { cat.heading = r0; });
    play.quiet();
    await stage.wait(0.5);
    const kept = await attempt[id]();

    // the key, at last
    const [x, z] = [cat.pos.x, cat.pos.z];
    jasper.g.visible = true;
    // on the side where nobody stands
    const side = id === 'farmer' ? 1 : -1, { tall, wide } = LOOK[id], far = (f: Frame): Frame => ({ ...f, look: [x + side * 0.3, f.look[1] + 0.05, f.look[2]], w: Math.max(f.w, 1.72), h: Math.max(f.h, f === wide ? 1.55 : 2) });
    stage.frame = { tall: far(tall), wide: far(wide) };
    jasper.pos.set(x + side * 2.9, 0, z + 0.1);
    await play.go(jasper, [[x + side * 1.12, z + 0.1]], 2.6);
    jasper.heading = -0.8 * side;
    cat.heading = 0.6 * side;
    key.position.set(jasper.pos.x - side * 0.35, 0.7, z + 0.6);
    key.rotation.y = 0;
    key.visible = true;
    await fly(key, new THREE.Vector3(x + side * 0.42, 0.62, z + 0.5), 0.5, 0.35);
    sfx('gift');
    burst(key.position, ['#ffe89a', '#ffd34d', '#ffffff'], 18, { y: 0.1, up: 1.8, size: 0.03, g: 4 });
    cat.strike('cheer');
    await told(KEY);
    if (over) return;
    over = true;
    stage.close();
    on.chosen(id, kept);
  })();
}
