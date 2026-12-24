// Clover's tea stand: a shift of three cups. Pour to the line, add what was asked for, lid, shake, straw, and slide it over.
// Whoever was served once is a regular: next time they ask for "the usual", and the player remembers it or looks it up.
import * as THREE from 'three';
import { sfx } from '../../core/audio';
import { flow } from '../../core/flow';
import { burst } from '../../core/fx';
import { HUB } from '../../core/hub';
import { openFromHud } from '../../core/hud';
import type { GameModule } from '../../core/module';
import { setObstacles } from '../../core/path';
import { slice, touch } from '../../core/save';
import type { Prop, Touch } from '../../core/stage';
import { el, icon, icons, openPanel, toast } from '../../core/ui';
import { shot, snap } from '../../core/view';
import { put } from '../../core/world';
import { row } from '../../town/cells';
import { befriend } from '../../town/friends';
import { NPCS } from '../../town/people';
import type { NpcId } from '../../town/people';
import { chapter } from '../../town/progress';
import { finishShift, newSums, paid, shifts, skill, tip, wage, worked } from '../../town/shifts';
import type { Shift, Sums } from '../../town/shifts';
import { SPOT, Shop, faceOf, guestOf, need, someGuests } from '../../town/shop';
import type { Guest } from '../../town/shop';
import { menuParts, smallTalk } from '../../town/slots';
import { count, stat } from '../../town/stats';
import { today } from '../../town/today';
import { Tray } from '../../town/tray';
import type { TrayLook } from '../../town/tray';
import { COLOURS, Cup, RIM } from './cup';
import type { Fault } from './cup';
import { CUPS, DRINKS, DRINK_IDS, EXTRAS, HAPPY, NEAR, PLEASED, TASTE, iceSays } from './data';
import type { Order } from './data';

const ID = 'tea';
const OPENS = 1;
interface Job { guest: Guest; order: Order; /** they only say "the usual" */ usual: boolean; /** the book was opened for it */ looked: boolean; tries: number }
interface Regular { guest: Guest; order: Order; cups: number; sticker: boolean }
const tea = slice(ID, () => ({
  shift: null as { jobs: Job[]; at: number; sums: Sums; learned: { img: string; name: string; text: string }[] } | null,
  known: {} as Record<string, Regular>,
  /** what came to the tray later on, and was shown to the player */
  met: [] as Tub[],
}), { keep: true });

// ───────── who comes, and what for ─────────
const level = (): number => skill(ID).level;
const menu = () => DRINK_IDS.filter((d) => DRINKS[d].from <= level());
const anyIce = (): Order['ice'] => ([0, 1, 3] as const)[Math.floor(Math.random() * 3)];
const taste = (g: Guest): Order => TASTE[g.id as NpcId]?.find((o) => DRINKS[o.drink].from <= level()) ?? { drink: menu()[Math.floor(Math.random() * menu().length)], ice: anyIce() };
function jobFor(g: Guest, usual = Math.random() < 0.7): Job {
  const r = tea.known[g.id];
  let order = r?.order ?? taste(g);
  if (r && !usual) { const other = menu().filter((d) => d !== r.order.drink); order = { drink: other[Math.floor(Math.random() * other.length)], ice: anyIce() }; }
  return { guest: g, order, usual: !!r && usual, looked: false, tries: 0 };
}
function newShift(): NonNullable<typeof tea.shift> {
  const first = !Object.keys(tea.known).length;
  let guests: Guest[];
  if (first) guests = (['bear', 'bunny', 'mouse'] as const).map(guestOf);
  else {
    // the florist comes back first; after that, always somebody who has been here before
    const back = worked(ID) === 1 ? 'bunny' : Object.keys(tea.known).sort(() => Math.random() - 0.5)[0];
    guests = [tea.known[back]?.guest ?? guestOf('bunny'), ...someGuests(CUPS - 1, Math.random, ['sheep', back])];
  }
  return { jobs: guests.map((g, i) => jobFor(g, i === 0 || undefined)), at: 0, sums: newSums(ID), learned: [] };
}

// ───────── words ─────────
const asks = ({ guest, order, usual }: Job): string => {
  if (usual) return guest.id === 'bunny' && worked(ID) === 1 ? 'The usual, please! And look, I brought something for you today.' : ['The usual, please!', 'Same as last time!', 'You know what I like.'][guest.name.length % 3];
  if (worked(ID) === 0 && guest.id === 'bear') return 'A plain tea for me. One paw has to stay free for the shopping.';
  if (worked(ID) === 0 && guest.id === 'bunny') return 'Strawberry tea with just one ice cube! I still have bouquets to tie.';
  if (worked(ID) === 0 && guest.id === 'mouse') return 'A milk tea with pearls and lots of ice. And may I borrow your pen?';
  return `${tea.known[guest.id] ? 'Something new today:' : 'Hello! May I have'} ${DRINKS[order.drink].ask} with ${iceSays(order)}${tea.known[guest.id] ? '.' : ', please?'}`;
};
function wrong(f: Fault, o: Order): string {
  switch (f.key) {
    case 'pearls': return f.more ? 'Something is missing at the bottom. Pearls! I would love some pearls.' : 'Pearls? How funny. But I would rather have it without.';
    case 'honey': return f.more ? 'Could it be a little sweeter? There is honey in it, normally.' : 'My whiskers stick together! A little less honey, please.';
    case 'berry': return f.more ? `It needs ${DRINKS[o.drink].berry} strawberries. Fruit first, tea second!` : 'That is more fruit than tea! Fewer strawberries for me.';
    case 'tea': return f.more ? 'A little more tea, please. Right up to the line.' : 'Oops, that is a lot of tea. Pour some of it back?';
    case 'milk': return f.more ? 'More milk, please. I like it cloudy.' : DRINKS[o.drink].milk ? 'It is almost only milk now. A little less?' : 'No milk in mine, please.';
    case 'ice': return o.ice === 0 ? 'Brr! No ice for me, please.' : o.ice === 1 ? 'Just one ice cube, please. I count them.' : 'Is it a warm day or not? Three ice cubes, please!';
    case 'mint': return f.more ? 'And where is the mint? Two leaves on top, please.' : 'A garden on my tea! No mint for me, please.';
    case 'lid': return 'May I have a lid on it? I walk while I sip.';
    case 'shake': return 'It is still in layers. Give it a good shake!';
    case 'straw': return DRINKS[o.drink].straw === 'none' ? 'No straw for me, thank you. I just sip.' : DRINKS[o.drink].straw === 'wide' ? (f.more ? 'How do I get the pearls out? I need a wide straw!' : 'Ha! A pearl is stuck in the straw. Do you have a wider one?') : f.more ? 'A straw, please! My nose is too long for this.' : 'With this straw it is gone in one sip. The thin one, please!';
  }
}
/** The slip: every part of the drink as a picture. */
function slip(o: Order): Node[] {
  const d = DRINKS[o.drink], n = (img: string, k: number | undefined, name: string) => (k ? [need(img, k > 1 || img === 'icecube' ? k : undefined, name)] : []);
  return [need(`cup_${o.drink}`, undefined, d.name), ...n('strawberry', d.berry, 'Strawberries'), ...n('honeypot', d.honey, 'Honey'), ...n('mintleaf', d.mint, 'Mint'), ...n('milkjug', d.milk && 1, 'Milk'), ...n('pearl', d.pearls && 1, 'Pearls'), need('icecube', o.ice, 'Ice')];
}
const sayOrder = (o: Order): string => `${DRINKS[o.drink].name}, ${iceSays(o)}`;

// ───────── the shift ─────────
type Thing = 'teapot' | 'milk' | 'thin' | 'wide' | Tub;
type Tub = 'honey' | 'berry' | 'pearls' | 'ice' | 'lids' | 'mint';
/** The tools of the stand. All of them are there from the first cup on, and each has one place where it always is. */
const LOOKS: Record<Thing, { model: string; name: string; r: number; mid: [number, number, number]; size?: number }> = {
  teapot: { model: 'teapot', name: 'Tea', r: 0.24, mid: [0, 0.16, 0] },
  milk: { model: 'milkjug', name: 'Milk', r: 0.19, mid: [0, 0.14, 0] },
  thin: { model: 'thinstraws', name: 'Thin straw', r: 0.17, mid: [0, 0.25, 0] },
  wide: { model: 'widestraws', name: 'Wide straw', r: 0.17, mid: [0, 0.25, 0] },
  honey: { model: 'honeypot', name: 'Honey', r: 0.16, mid: [0, 0.1, 0] },
  berry: { model: 'berrybowl', name: 'Strawberries', r: 0.16, mid: [0, 0.09, 0], size: 0.9 },
  pearls: { model: 'pearlbowl', name: 'Pearls', r: 0.16, mid: [0, 0.08, 0], size: 0.9 },
  ice: { model: 'icebox', name: 'Ice', r: 0.16, mid: [0, 0.1, 0], size: 0.88 },
  lids: { model: 'lidstack', name: 'Lid', r: 0.16, mid: [0, 0.1, 0], size: 0.88 },
  mint: { model: 'mintpot', name: 'Mint', r: 0.16, mid: [0, 0.14, 0] },
};
/** Around the cup: across and towards the player, upright and wide. */
const STAYS: Partial<Record<Thing, { tall: [number, number]; wide: [number, number] }>> = {
  teapot: { tall: [-0.46, 0.08], wide: [-0.47, 0.1] },
  milk: { tall: [0.46, 0.08], wide: [0.46, 0.1] },
  thin: { tall: [-0.57, -0.36], wide: [-0.62, -0.38] },
  wide: { tall: [0.57, -0.36], wide: [0.62, -0.38] },
};
/** On the sliding tray, from left to right: what every cup needs is in the middle, and what comes with a level goes to an end. */
const TRAY: Tub[] = ['honey', 'berry', 'pearls', 'ice', 'lids', 'mint'];
const TRAY_LOOK: TrayLook = { gap: 0.312, z: 0.83, wide: [[-1.45, 0.16], [-1.15, 0.2], [-0.84, 0.18], [0.81, 0.18], [1.12, 0.2], [1.43, 0.16]] };
const THINGS = Object.keys(LOOKS) as Thing[];
const comesAt = (id: Thing): number => EXTRAS[id as keyof typeof EXTRAS] ?? 1;
/** So many shifts everything wears its name. */
const NAMED = 2;
const CUP = { x: 0, z: 0.14 };
const POUR = 0.4;

function open(): void {
  const shift = (tea.shift ??= newShift());
  touch();
  let cup = new Cup();
  /** the order that is being made; null while somebody comes or goes */
  let job: Job | null = null, served: ((ok: boolean) => void) | null = null;
  let help = false, pouring: 'tea' | 'milk' | null = null, back = false, stirred = 0, shaking = 0, shook = false, lastX = 0, busy = false;
  const shop = new Shop({ cloth: '#f2715c', leave: () => { shop.close(); toast('Your shift waits here. The cups you served are paid'); }, tick });
  const { stage } = shop;
  const tray = new Tray(stage, shop.top, TRAY_LOOK);
  const things = {} as Record<Thing, { o: THREE.Object3D; p: Prop; tilt: number }>;
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.008, 1, 10), new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.9, shininess: 60 }));
  stream.visible = false;
  shop.top.add(stream);
  shop.add('tipjar', 0.3, 0, -0.38);
  const napkin = shop.add('napkin', 0.28, 0.002, -0.2);
  napkin.rotation.y = -0.3;
  napkin.visible = false;

  const drink = () => DRINKS[job!.order.drink];
  const teaching = worked(ID) === 0, named = worked(ID) < NAMED;
  /** A gentle word when something is not possible yet, and where to go first. */
  let nudge: { to: Thing | null; t: number } = { to: null, t: 0 };
  function notYet(id: Thing, text: string, to: Thing | null = null): void {
    sfx('page');
    stage.pop(text, things[id].o.position.clone().add(new THREE.Vector3(0, 0.34, 0)));
    nudge = { to, t: 1.6 };
  }
  const OPEN_FIRST = 'Lid off first';
  let led: Thing | 'cup' | null = null;
  /** Where to pour to now, out of 1. */
  const line = (): number | null => {
    if (!job || cup.lid || (job.usual && !job.looked && !cup.full)) return null;
    const d = drink(), t = cup.amount('tea'), m = cup.amount('milk');
    if (Math.abs(t - d.tea) > NEAR || pouring === 'tea') return m + d.tea;
    return d.milk && (Math.abs(m - d.milk) > NEAR || pouring === 'milk') ? t + d.milk : null;
  };

  // what each thing does
  const pourer = (kind: 'tea' | 'milk'): Partial<Prop> => ({
    down: () => { if (!job || busy) return; if (cup.lid) { notYet(kind === 'tea' ? 'teapot' : 'milk', OPEN_FIRST, 'lids'); return; } pouring = kind; back = cup.amount(kind) > ((kind === 'tea' ? drink().tea : drink().milk) ?? 0) + NEAR; },
    up: () => {
      if (pouring !== kind) return;
      pouring = null;
      const want = kind === 'tea' ? drink().tea : drink().milk ?? 0, off = Math.abs(cup.amount(kind) - want);
      if (off <= NEAR && want) { sfx('good'); stage.pop(off < 0.03 ? 'Right on the line!' : 'Good!', new THREE.Vector3(CUP.x, RIM + 0.12, CUP.z)); }
    },
    until: () => !job || busy || cup.lid || Math.abs(cup.amount(kind) - ((kind === 'tea' ? drink().tea : drink().milk) ?? 0)) < 0.02 || cup.full > 0.95,
  });
  /** Something from the tray goes into the cup. */
  const tub = (id: Tub, go: () => void): Partial<Prop> => tray.thing(() => {
    if (level() < comesAt(id)) { notYet(id, `${LOOKS[id].name}: from level ${comesAt(id)}`); return; }
    if (!job || busy) return;
    if (cup.lid && id !== 'lids') { notYet(id, OPEN_FIRST, 'lids'); return; }
    go();
  });
  const adder = (kind: 'berry' | 'ice' | 'mint' | 'honey', most: number, sound: 'pop' | 'tap' | 'splash'): Partial<Prop> => tub(kind, () => sfx(cup.add(kind, most) ? sound : 'page'));
  const straw = (kind: 'thin' | 'wide'): Partial<Prop> => ({ down: () => { if (!job || busy) return; if (!cup.lid) { notYet(kind, 'Lid first', 'lids'); return; } cup.put(kind); sfx('tap'); } });
  const DOES: Record<Thing, Partial<Prop>> = {
    teapot: pourer('tea'), milk: pourer('milk'),
    berry: adder('berry', 3, 'splash'), ice: adder('ice', 3, 'pop'), honey: adder('honey', 2, 'pop'), mint: adder('mint', 3, 'tap'),
    pearls: tub('pearls', () => { cup.scoop(); sfx('dig'); }),
    lids: tub('lids', () => { if (!cup.lid && cup.empty) { notYet('lids', 'The cup is still empty', 'teapot'); return; } cup.close(!cup.lid); sfx('tap'); }),
    thin: straw('thin'), wide: straw('wide'),
  };
  for (const id of THINGS) {
    const { model, name, r, mid, size } = LOOKS[id], o = shop.add(level() < comesAt(id) ? 'coaster' : model);
    if (size && o.name === model) o.scale.setScalar(size);
    const at = STAYS[id]?.[stage.tall ? 'tall' : 'wide'];
    if (at) o.position.set(at[0], 0, at[1]);
    things[id] = { o, tilt: 0, p: stage.prop(o, { name, r, mid, ...DOES[id] }) };
  }
  const canShake = (): boolean => cup.lid && cup.mixed < 1 && !!cup.full;
  let grip: Prop;
  function takeCup(): void {
    cup = new Cup();
    cup.g.position.set(CUP.x, 0, CUP.z);
    shop.top.add(cup.g);
    stirred = 0;
    if (grip) stage.drop(grip);
    grip = stage.prop(cup.g, {
      name: 'Cup', label: '', r: 0.25, mid: [0, 0.19, 0], shown: false,
      down: () => { shaking = canShake() ? 1 : 0; shook = canShake() && drink().shake === true; lastX = 0; },
      move: ({ dx, dy }: Touch) => {
        if (!job || busy) return;
        const forward = Math.max(0, -dy - 0.03);
        if (canShake() && Math.abs(dx - lastX) > 0.004 && forward < 0.12) { stirred += Math.abs(dx - lastX) * 1.5; lastX = dx; }
        cup.g.position.set(THREE.MathUtils.clamp(dx * 0.9, -0.3, 0.3) * (1 - Math.min(1, forward * 3)), 0, CUP.z - Math.min(0.75, forward * 2.4));
      },
      up: (moved, { dy }) => {
        shaking = 0;
        if (!job || busy) return;
        if (moved ? dy < -0.13 : !shook) void serve();
      },
      until: () => !job || busy || !canShake() || !drink().shake,
    });
  }

  async function serve(): Promise<void> {
    if (!job || busy) return;
    if (cup.empty) { sfx('bad'); return; }
    busy = true;
    help = help && teaching;
    const from = cup.g.position.clone(), to = new THREE.Vector3(0, 0, -0.5), bad = cup.faults(job.order)[0];
    await stage.glide(0.3, (k) => cup.g.position.lerpVectors(from, to, k));
    if (!bad) { served?.(true); return; }
    job.tries++;
    touch();
    sfx('bad');
    shop.say(wrong(bad, job.order));
    await stage.wait(0.7);
    const again = new THREE.Vector3(CUP.x, 0, CUP.z);
    await stage.glide(0.35, (k) => cup.g.position.lerpVectors(to, again, k));
    // what is wrong in the cup can only be put right with the lid off
    if (!['lid', 'straw', 'shake'].includes(bad.key)) cup.close(false);
    help = true;
    busy = false;
  }

  /** What the player should reach for next, and what it says there. */
  function hint(): [Thing | 'cup' | null, string?] {
    if (!job || busy) return [null];
    const f = cup.faults(job.order)[0];
    if (!f) return ['cup', 'Slide it over'];
    if (cup.lid && !['straw', 'shake'].includes(f.key)) return ['lids', 'Take the lid off'];
    switch (f.key) {
      case 'tea': return ['teapot', f.more ? (pouring ? '' : 'Hold to pour') : 'Hold to pour back'];
      case 'milk': return ['milk', f.more ? 'Hold to pour' : 'Hold to pour back'];
      case 'shake': return ['cup', 'Hold and shake'];
      case 'straw': return drink().straw === 'none' ? [cup.straw as Thing, 'Take it out'] : [drink().straw as Thing];
      case 'lid': return ['lids', 'Put a lid on'];
      default: return [f.key, f.more ? undefined : 'Too many: tap to empty'];
    }
  }

  const spot = new THREE.Vector3(), tip3 = new THREE.Vector3();
  function tick(dt: number): void {
    const way = stage.tall ? 'tall' : 'wide', [next, words] = nudge.t > 0 && nudge.to ? [nudge.to] : help ? hint() : [null], on = !!job;
    nudge.t -= dt;
    const place = TRAY.indexOf(next as Tub);
    // it slides there once; whoever pulls it away again has a reason
    if (next !== led) { led = next; if (place >= 0) tray.show(place); }
    tray.tick(dt, place >= 0 ? place : null);
    for (const id of THINGS) {
      const { o, p } = things[id], i = TRAY.indexOf(id as Tub), spare = level() < comesAt(id), many = id === 'ice' || id === 'berry' ? cup.many(id) : 0;
      p.shown = i < 0 || tray.sees(i);
      p.glow = next === id && !pouring;
      p.at = id === 'thin' || id === 'wide' ? 'over' : i < 0 && stage.tall && !p.glow ? 'on' : '';
      p.label = next === id && words !== undefined ? words
        : spare ? `Level ${comesAt(id)}`
          : pouring && (id === 'teapot' || id === 'milk') ? ''
            : id === 'lids' && cup.lid ? 'Lid off'
              : many ? `${LOOKS[id].name}: ${many}`
                : named || p.glow ? undefined : '';
      const k = 1 - Math.exp(-dt * 11), mine = pouring === (id === 'teapot' ? 'tea' : id);
      if (id === 'teapot' || id === 'milk') {
        const s = id === 'teapot' ? 1 : -1, a = s * (back ? 0 : id === 'teapot' ? -0.62 : -0.95), t = things[id];
        t.tilt += ((mine ? a : 0) - t.tilt) * k;
        o.rotation.z = t.tilt;
        if (mine) {
          // the tip of its spout over the cup
          tip3.set(id === 'teapot' ? 0.31 : -0.12, id === 'teapot' ? 0.245 : 0.25, 0).applyAxisAngle(Z, t.tilt);
          spot.set(CUP.x - s * 0.02 - tip3.x, RIM + 0.07 - tip3.y, CUP.z);
          o.position.lerp(spot, k);
          const ready = o.position.distanceTo(spot) < 0.09;
          if (ready) flowOn(dt, id === 'teapot' ? 'tea' : 'milk', o, id);
          continue;
        }
      }
      if (i < 0) o.position.lerp(spot.set(STAYS[id]![way][0], 0, STAYS[id]![way][1]), k); else o.position.set(...tray.at(i));
    }
    if (!pouring) stream.visible = false;
    // shaking: holding is enough, moving is faster
    if (shaking && canShake()) {
      stirred += dt * 0.42;
      if (grip.o.position.z > CUP.z - 0.1) cup.g.rotation.z = Math.sin(flow.now * 26) * 0.13;
      if (Math.floor(flow.now * 7) !== Math.floor((flow.now - dt) * 7)) sfx('dig');
      cup.mixed = Math.min(1, stirred);
      if (cup.mixed >= 1) { shaking = 0; sfx('good'); burst(cup.g.position, ['#fff6d8', '#ffd75c', '#ffb3c7'], 14, { y: 0.4, up: 1.4, out: 0.6, size: 0.018, g: 3 }); }
    } else cup.g.rotation.z *= Math.max(0, 1 - dt * 12);
    if (!stage.open) return;
    if (grip) {
      grip.shown = on && !busy;
      grip.glow = next === 'cup' && !shaking;
      grip.label = next === 'cup' ? words : !busy && job && cup.lid && !canShake() ? 'Slide it over' : '';
      if (!busy && job && !grip.glow && shaking === 0 && !dragging()) cup.g.position.lerp(spot.set(CUP.x, 0, CUP.z), Math.min(1, dt * 9));
    }
    cup.tick(dt, flow.now, line());
  }
  const dragging = (): boolean => stage.view.querySelector('.thing.held') !== null;
  function flowOn(dt: number, kind: 'tea' | 'milk', o: THREE.Object3D, id: Thing): void {
    const want = (kind === 'tea' ? drink().tea : drink().milk) ?? 0, have = cup.amount(kind);
    if (back) {
      if (have > want) cup.sip(kind, Math.min(dt * 0.3, have - want));
      stream.visible = false;
      return;
    }
    // it runs slower close to the line
    cup.pour(kind, dt * POUR * (Math.abs(have - want) < 0.13 ? 0.55 : 1));
    tip3.set(id === 'teapot' ? 0.31 : -0.12, id === 'teapot' ? 0.245 : 0.25, 0);
    o.updateMatrixWorld();
    const p = shop.top.worldToLocal(o.localToWorld(tip3)), low = 0.02 + cup.full * RIM;
    stream.visible = p.y > low + 0.01;
    stream.position.set(p.x + (id === 'teapot' ? 0.012 : -0.012), (p.y + low) / 2, p.z);
    stream.scale.set(1, Math.max(0.01, p.y - low), 1);
    (stream.material as THREE.MeshPhongMaterial).color.set(COLOURS[kind]);
    if (Math.floor(flow.now * 5) !== Math.floor((flow.now - dt) * 5)) sfx('water');
  }

  /** Now and then there is something new on the tray. It is shown once, before the first guest. */
  async function unpack(): Promise<void> {
    for (const id of TRAY) {
      if (comesAt(id) === 1 || level() < comesAt(id) || tea.met.includes(id)) continue;
      tray.show(TRAY.indexOf(id));
      await stage.wait(0.7);
      tea.met.push(id);
      touch();
      sfx('gift');
      const at = things[id].o.position.clone();
      stage.pop(`New: ${LOOKS[id].name.toLowerCase()}!`, at.clone().setY(0.42));
      burst(at, ['#ffd75c', '#ffffff', '#ff9fbd'], 18, { y: 0.15, up: 1.5, out: 0.6, size: 0.02, g: 4 });
      await stage.wait(1.4);
    }
    tray.middle();
  }
  async function run(): Promise<void> {
    takeCup();
    await stage.wait(0.5);
    await unpack();
    while (shift.at < shift.jobs.length) {
      const j = shift.jobs[shift.at];
      await shop.enter(j.guest, shift.at, shift.jobs.length);
      job = j;
      help = teaching;
      busy = false;
      shop.say(asks(j));
      const show = (): void => shop.ticket([icon(faceOf(j.guest)), ...slip(j.order)], () => { help = !help; sfx('tap'); });
      if (j.usual && !j.looked) shop.ticket([icon(faceOf(j.guest)), icon('teabook'), el('small', {}, 'Look it up')], () => { j.looked = true; touch(); sfx('page'); show(); }, 'Look in the book');
      else show();
      await new Promise<boolean>((f) => { served = f; });
      served = null;
      job = null;
      const usual = j.usual && !j.looked && j.tries === 0, r = tea.known[j.guest.id];
      const words = HAPPY[j.guest.id as NpcId], tips = tip(ID, 2 + (j.tries ? 0 : 2) + (cup.exact(j.order) ? 2 : 0) + (usual ? 3 : 0));
      paid(ID, shift.sums, wage(ID, DRINKS[j.order.drink].pay), tips, j.tries ? 1 : 2);
      if (!r) shift.learned.push({ img: faceOf(j.guest), name: `${j.guest.name} is a regular now`, text: sayOrder(j.order) });
      else if (usual && !r.sticker) shift.learned.push({ img: 'teabook', name: 'A sticker for your book', text: `You knew ${j.guest.name}'s usual by heart` });
      tea.known[j.guest.id] = { guest: j.guest, order: r && !j.usual ? r.order : j.order, cups: (r?.cups ?? 0) + 1, sticker: (r?.sticker ?? false) || usual };
      if (j.guest.id in NPCS) befriend(j.guest.id as NpcId, usual ? 2 : 1);
      if (usual) count('remembered');
      const pip = j.guest.id === 'mouse' && !stat('napkin');
      if (pip) { count('napkin'); shift.learned.push({ img: 'napkin', name: 'Pip left a napkin behind', text: 'A clock is drawn on it, and the four is circled' }); }
      shift.at++;
      touch();
      shop.ticket(null);
      shop.pay(wage(ID, DRINKS[j.order.drink].pay), tips);
      shop.say(j.usual ? words?.usual && usual ? words.usual : 'That is my drink! Thank you.' : words?.good ?? PLEASED[j.guest.name.length % PLEASED.length], 'cheer');
      burst(new THREE.Vector3(SPOT.x, 0.5, SPOT.z + 0.3), ['#ff9fbd', '#ffd75c', '#ffffff'], 18, { up: 1.8, out: 0.9, size: 0.03, g: 4 });
      await stage.wait(0.35);
      await shop.take(cup.g, 0.5, 0.4);
      await stage.wait(1.9);
      if (pip) { napkin.visible = true; sfx('page'); shop.say('Oh, is it that late? My clock! I have to run!'); await stage.wait(1.6); }
      if (worked(ID) === 1 && j.guest.id === 'bunny' && j.usual) await seeds(shop);
      takeCup();
      await shop.leave();
    }
    const { sums, learned } = shift;
    tea.shift = null;
    touch();
    shop.close();
    finishShift(ID, sums, learned);
  }
  void run();
}
/** Mochi brings seeds the second time, for somebody who is about to arrive. */
async function seeds(shop: Shop): Promise<void> {
  shop.say('These are for you: seeds of my yellow mums. Somebody in town will need yellow flowers very soon.');
  count('mumseeds');
  await shop.stage.wait(3.4);
}
const Z = new THREE.Vector3(0, 0, 1);

// ───────── the book ─────────
function openBook(): void {
  openPanel('My regulars', (b) => {
    const all = Object.values(tea.known).sort((x, y) => y.cups - x.cups);
    b.append(el('div', { class: 'list' }, ...all.map((r) => row(faceOf(r.guest), r.guest.name, sayOrder(r.order), r.sticker && el('i', { class: 'star', role: 'img', 'aria-label': 'Known by heart' }), icon(`cup_${r.order.drink}`)))));
    if (all.length < 4) b.append(el('p', { class: 'aside-note' }, 'Whoever you serve at the tea stand gets a line in here.'));
  }, { img: 'teabook', tone: 'var(--red)', sub: 'Know a usual by heart, and you earn a star and more hearts' });
}

const STAND = new THREE.Vector3(HUB.teastand.x, 0, HUB.teastand.z);
export const teaShift: Shift = {
  id: ID, name: 'Serve tea', host: 'sheep', img: 'cup_berry', from: OPENS,
  titles: ['Apprentice', 'Tea maker', 'Tea expert', 'Tea master'],
  unlocks: DRINK_IDS.filter((d) => DRINKS[d].from > 1).map((d) => ({ level: DRINKS[d].from, text: `${DRINKS[d].name} is on the menu`, img: `cup_${d}` })),
  news() {
    if (tea.shift?.at) return 'Your shift is waiting for you';
    if (worked(ID) === 1) return 'Mochi has something for you';
    return worked(ID) ? 'Regulars and new faces' : 'Clover needs two more paws';
  },
  waiting: () => !!tea.shift?.at || worked(ID) === 1,
  faces: () => (tea.shift ? tea.shift.jobs.slice(tea.shift.at).map((j) => faceOf(j.guest)) : worked(ID) === 0 ? ['face_bear', 'face_bunny', 'face_mouse'] : worked(ID) === 1 ? ['face_bunny'] : []),
  start: open,
};

function drawBook(): void {
  const c = document.createElement('canvas');
  c.width = c.height = 200;
  const x = c.getContext('2d')!;
  const box = (l: number, t: number, w: number, h: number, r: number, col: string): void => { x.fillStyle = col; x.beginPath(); x.roundRect(l, t, w, h, r); x.fill(); };
  x.translate(100, 100); x.rotate(-0.1); x.translate(-100, -100);
  box(38, 26, 126, 150, 14, '#b8433a'); box(46, 32, 116, 136, 8, '#fff6e4'); box(34, 22, 122, 148, 14, '#e4604f'); box(34, 22, 24, 148, 10, '#c64c40');
  x.fillStyle = '#fff3dc';
  x.beginPath(); x.ellipse(107, 108, 25, 20, 0, 0, 7); x.fill();
  for (const [a, b] of [[-29, -24], [-10, -40], [12, -40], [30, -24]]) { x.beginPath(); x.ellipse(107 + a, 106 + b, 9.5, 12, a / 90, 0, 7); x.fill(); }
  icons.teabook = c.toDataURL('image/png');
}

export const teaModule: GameModule = {
  id: ID,
  places: { teastand: { at: () => STAND, front: 1.15, arrow: 3.4 } },
  icons() {
    drawBook();
    for (const d of DRINK_IDS) {
      const c = new Cup(), q = DRINKS[d];
      if (q.pearls) c.scoop();
      for (let i = 0; i < (q.berry ?? 0); i++) c.add('berry', 9);
      c.pour('tea', q.tea);
      if (q.milk) c.pour('milk', q.milk);
      for (let i = 0; i < (q.mint ?? 0); i++) c.add('mint', 9);
      if (q.honey) c.add('honey', 9);
      c.mixed = q.shake ? (q.milk ? 0.45 : 0.8) : 0;
      c.close(true);
      if (q.straw !== 'none') c.put(q.straw);
      for (let i = 0; i < 160; i++) c.tick(0.03, 0);
      snap(`cup_${d}`, c.g, 0.35, 0.18);
    }
    shot('milkjug', ['milkjug'], 0.3, 0.3);
    shot('honeypot', ['honeypot'], 0.3, 0.3);
    shot('mintleaf', ['mintpot'], 0.3, 0.3);
    shot('napkin', ['napkin'], 0.2, 1.2);
    const ice = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#c9efff' })), pearls = new THREE.Group();
    snap('icecube', ice, 0.6, 0.5);
    for (const [px, py] of [[-0.55, 0], [0.55, 0], [0, 0.95]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 14), new THREE.MeshPhongMaterial({ color: '#4a2620', shininess: 90 })); m.position.set(px, py, 0); pearls.add(m); }
    snap('pearl', pearls, 0, 0);
  },
  init() {
    put('teastand', STAND.x, STAND.z, HUB.teastand.r);
    setObstacles('teastand', [-0.85, 0, 0.85].map((s) => ({ x: STAND.x + s, z: STAND.z, r: 0.5 })));
    shifts.add(teaShift, 1);
    menuParts.add(() => ({ pages: Object.keys(tea.known).length ? [{ img: 'teabook', name: 'My regulars', open: openBook }] : [] }), 5);
    smallTalk.add((id) => { const r = tea.known[id]; return r && (today.day + id.length) % 3 === 0 ? `I still think about that ${DRINKS[r.order.drink].name.toLowerCase()}. Are you at the tea stand today?` : null; });
  },
  acts: () => [{ key: 'teastand', at: STAND, r: 1.9, img: 'cup_berry', text: chapter() >= OPENS ? 'Serve tea' : 'Opens in chapter 2', off: chapter() < OPENS, body: [2.6, 1.1], run: () => { if (chapter() >= OPENS) openFromHud(open); } }],
};
