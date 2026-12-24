// Where the reunion happens: the platform with the rails behind it, and, further along, the square under the clock tower.
import * as THREE from 'three';
import { make, paint, paintOf } from '../../core/assets';
import type { Dye } from '../../core/assets';
import { ride } from '../../core/rides';

/** The square is this far along; everybody stands there as they would on the platform. */
export const SQUARE = { x: 78.4, z: 0.55 };
export const RAILS = -2.05;
const PLATFORM = 0.16;
const onPlatform = (x: number, z: number): boolean => x > -8.3 && x < 7.9 && z > -1.1 && z < 1.06;
export const ground = (x: number, z: number): number => (onPlatform(x, z) ? PLATFORM : 0);

/** The middle of the tower's clock, of the bell on the square, and of the station clock. */
export const DIAL = new THREE.Vector3(SQUARE.x + 1.4, 4.85, -2.16);
export const BELL = new THREE.Vector3(SQUARE.x + 5.1, 2.1, -0.35);
const CLOCK = new THREE.Vector3(0.02, 0, -0.5);

export interface Hands { hour: THREE.Object3D; minute: THREE.Object3D }
/** Hands on a wall: twelve is up. `time`: minutes past noon. */
export function hands(size = 1): Hands & { g: THREE.Group } {
  const g = new THREE.Group(), hour = make('clockhour'), minute = make('clockminute');
  minute.position.z = 0.02;
  g.add(hour, minute);
  g.scale.setScalar(size);
  return { g, hour, minute };
}
export function show(h: Hands, time: number): void {
  h.hour.rotation.z = -(time / 720) * Math.PI * 2;
  h.minute.rotation.z = -((time % 60) / 60) * Math.PI * 2;
}

/** Many of one thing, drawn at once: x, z, turn, size. */
function many(on: THREE.Object3D, name: string, list: [number, number, number, number][], dye?: Dye): void {
  const geo = paintOf(name, dye);
  if (!geo || !list.length) return;
  const m = new THREE.InstancedMesh(geo, paint, list.length), o = new THREE.Object3D();
  list.forEach(([x, z, r, s], i) => { o.position.set(x, 0, z); o.rotation.y = r; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.receiveShadow = true;
  m.frustumCulled = false;
  on.add(m);
}
const flat = (w: number, d: number, color: string, x: number, y: number, z: number): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  return m;
};

export function build(s: THREE.Scene): { station: Hands; tower: Hands; bell: THREE.Group; camera: THREE.Group } {
  const put = (name: string, x: number, z: number, r = 0, k = 1, dye?: Dye, y = 0, mat: THREE.Material = paint, shadow = false): THREE.Group => {
    const o = make(name, mat, shadow, dye);
    o.position.set(x, y, z);
    o.rotation.y = r;
    o.scale.setScalar(k);
    s.add(o);
    return o;
  };
  s.add(flat(260, 160, '#a5cf68', 40, -0.02, -30));

  // ───────── the station ─────────
  s.add(flat(34, 3, '#efe2c4', 3, 0, 2.5), flat(110, 2.5, '#d9cbb0', -4, -0.005, RAILS));
  const sleepers: [number, number, number, number][] = [];
  for (let x = -50; x < 40; x += 0.78) sleepers.push([x, RAILS, Math.PI / 2, 1]);
  many(s, 'sleeper', sleepers);
  const steel = new THREE.MeshLambertMaterial({ color: '#a29cae' });
  for (const o of [-0.56, 0.56]) { const r = new THREE.Mesh(new THREE.BoxGeometry(92, 0.13, 0.09), steel); r.position.set(-4, 0.095, RAILS + o); r.receiveShadow = true; s.add(r); }
  // the platform goes on where the roof ends
  const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.485, 0.12, 2.1), new THREE.MeshLambertMaterial(), 18), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 18; i++) {
    o.position.set(-0.86 + i * 0.5, 0.1, -0.02);
    o.updateMatrix();
    planks.setMatrixAt(i, o.matrix);
    planks.setColorAt(i, c.set('#e6cba0').multiplyScalar(0.95 + ((i * 7) % 5) * 0.022));
  }
  planks.receiveShadow = true;
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.18, 0.14), new THREE.MeshLambertMaterial({ color: '#fff6e6' })), under = new THREE.Mesh(new THREE.BoxGeometry(9.02, 0.08, 2.1), new THREE.MeshLambertMaterial({ color: '#a8866a' }));
  kerb.position.set(3.4, 0.09, -1.06);
  under.position.set(3.4, 0.04, -0.01);
  s.add(planks, kerb, under);
  put('station', -4.65, 0, Math.PI, 1, { roof: '#e2604c' }, 0, paint, true);
  const big = put('bigclock', CLOCK.x, CLOCK.z, 0, 1, undefined, PLATFORM, paint, true), station = hands();
  station.g.position.set(0, 2.3, 0.165);
  big.add(station.g);
  put('bench', 3.05, -0.42, 0, 1, undefined, PLATFORM, paint, true);
  put('flowertub', 4.25, -0.5, 0, 1.5, { wall: '#4f9fb5' }, PLATFORM, paint, true);
  put('streetlamp', 5.4, -0.6, 0, 1, undefined, PLATFORM, paint, true);
  put('signpost', 6.6, 2.2, -0.2);
  for (const [x, z, k] of [[-7.6, 1.75, 0.8], [-6.1, 1.7, 0.7], [-2.2, 1.6, 0.62], [8.6, 0.2, 0.9], [9.9, -0.3, 1]] as const) put('flowerbush', x, z, x, k);
  // the valley behind the rails
  for (const [m, x, z, r, k, roof] of [['cottage', -7.5, -11, 0.2, 0.9, '#6aa862'], ['cottage2', 1.8, -12.5, -0.1, 0.9, '#5a9fd0'], ['cottage', 10.5, -11.5, -0.3, 0.9, '#e0664a'], ['cottage2', -19, -13, 0.3, 0.9, '#e8a942']] as const) put(m, x, z, r, k, { roof, wall: '#fff4dc' }, 0);
  put('windmill_body', 6.2, -20, 0, 1.3);
  const sails = put('windmill_blades', 6.2, -17.7, 0, 1.3, undefined, 5.8);
  sails.rotation.z = 0.5;
  for (const [x, z, k] of [[-12.5, -8, 0.9], [-3.2, -8.6, 0.85], [5.6, -8.2, 0.8], [14.5, -7.6, 1], [-16, -6.4, 0.9], [19, -9, 1.1], [-24, -8, 1.1], [24, -7, 1]] as const) put(x % 1 ? 'tree0' : 'tree1', x, z, x, k * 0.8);
  for (const [x, z] of [[-9.8, -6], [-0.6, -6.6], [8.3, -6.2], [17, -5.6]] as const) put('blossom', x, z, x, 0.7);
  for (const [x, z] of [[3.6, -7], [12, -6.4], [-5.9, -6.8]] as const) put('haybale', x, z, x, 0.8);
  for (let i = 0; i < 9; i++) put('fence', -16 + i * 4 - 0.6, -4.3, 0, 1);

  // ───────── the square under the tower ─────────
  const Q = SQUARE.x + 1.6;
  s.add(flat(40, 4.6, '#efe2c4', Q - 7, 0, 1.7), flat(13, 6, '#f3e8cf', Q, 0.004, 0.6));
  put('hall', Q, -4.7, 0, 1, undefined, 0, paint, true);
  const tower = hands(1.14);
  tower.g.position.copy(DIAL);
  s.add(tower.g);
  put('bellframe', BELL.x, BELL.z, -0.12, 1, undefined, 0, paint, true);
  const bell = put('towerbell', BELL.x, BELL.z, -0.12, 0.92, undefined, BELL.y, paint, true);
  for (const [m, x, z, r, k, roof] of [['florist', -9.2, -5.2, 0.12, 0.85, '#d8718f'], ['bookshop', 9.6, -5.4, -0.15, 0.85, '#5a9fd0'], ['cottage', -17.4, -5.6, 0.1, 0.9, '#6aa862'], ['cottage2', -25, -5.8, 0, 0.9, '#e0664a'], ['bakery', 17.5, -6, -0.1, 0.85, '#e8a942']] as const) put(m, Q + x, z, r, k, { roof, wall: '#fff4dc' }, 0, paint, true);
  for (const [x, z, k] of [[-4.9, -4.4, 0.7], [5.2, -5.6, 0.75], [-13.3, -5.6, 0.8], [13.6, -5.8, 0.8], [-21.2, -6, 0.8], [-3.5, -11, 1.1], [4.4, -11.5, 1.1], [-29, -6, 0.9]] as const) put(k > 0.72 ? 'tree1' : 'tree0', Q + x, z, x, k);
  for (const [x, z, k] of [[-2.9, -1.1, 0.8], [2.5, -1.25, 0.7], [-6.4, -1.8, 0.8], [6.7, -2, 0.8], [-12, -1.9, 0.8], [-15.2, -2, 0.7], [-19.4, -2, 0.8]] as const) put('flowerbush', Q + x, z, x, k);
  for (const x of [-4.4, -10.8, -17.2, 7.4]) put('streetlamp', Q + x, -1.15, 0, 1, undefined, 0, paint, true);

  // grass and flowers wherever nobody walks
  const tufts: [number, number, number, number][] = [], petals: [number, number, number, number][][] = [[], [], [], [], [], []];
  for (let i = 0; i < 760; i++) {
    const a = (i * 0.618034) % 1, b = (i * 0.754878) % 1, x = -26 + a * 134, z = -3.5 - b * 5.5;
    if (Math.abs(x - Q) < 6.4 && z > -7.4) continue;
    if (i % 3) tufts.push([x, z, i, 1.1 + a]); else petals[i % 6].push([x, z, i, 0.75]);
  }
  // and on this side of the way
  for (let i = 0; i < 420; i++) {
    const x = -16 + ((i * 0.618034) % 1) * 112, z = 4.3 + ((i * 0.754878) % 1) * 2;
    if (i % 4) tufts.push([x, z, i, 0.9 + (i % 5) * 0.1]); else petals[(i / 4) % 6].push([x, z, i, 0.7]);
  }
  many(s, 'grass', tufts);
  petals.forEach((l, i) => many(s, `flower${i}`, l));

  const camera = put('photocamera', 0, 0, Math.PI, 1, undefined, 0, paint, true);
  camera.visible = false;
  return { station, tower, bell, camera };
}

/** The train, as it stands: the engine first, and the coach she sits in behind it. It moves towards +x. */
export const COACH = 3.12;
export function train(s: THREE.Scene): { at(x: number, metres: number): void; coach: THREE.Group; chimney(): THREE.Vector3 } {
  const cars = ([['loco', 0, '#e2604c', '#fff0d0'], ['coach', COACH, '#4f9fb5', '#ffe2a8'], ['flowerwagon', 5.8, '#e2604c', '#ffd0d8'], ['coach', 8.48, '#e8a942', '#d2ecd2']] as const).map(([name, back, roof, wall]) => {
    const r = ride(name, { roof, wall });
    r.g.position.set(-60, 0.16, RAILS);
    r.g.rotation.y = Math.PI / 2;
    s.add(r.g);
    return { r, back };
  });
  return {
    at(x, metres) { for (const c of cars) { c.r.g.position.x = x - c.back; c.r.roll(metres); c.r.g.updateMatrixWorld(); } },
    coach: cars[1].r.g,
    chimney: () => cars[0].r.g.localToWorld(new THREE.Vector3(0, 2.15, 1.0)),
  };
}
