// Starts the game and runs its loop. It knows modules only by the shape in module.ts.
import FalconSDK from '@falcongames/game-client-sdk';
import { Vector3 } from 'three';
import { loadAssets, wind } from './assets';
import { holdSound, tickMusic } from './audio';
import { buildCity } from './city';
import { clock, runClock } from './clock';
import { currentMode, flow, leaveMode } from './flow';
import { initFx, tickFx } from './fx';
import { drawActs, drawRing, initHud } from './hud';
import { releaseKeys } from './input';
import { dark } from './lamplight';
import { abortMini, miniSet, tickMini } from './mini';
import { HOME_LOT } from './map';
import { initModules, install, modules, safely } from './module';
import type { GameModule } from './module';
import { rebuildPaths } from './path';
import { createPlayer, me, stopPlayer, tickPlayer } from './player';
import { flush, loadSave } from './save';
import { hush, stripHeight, tickTalk } from './talk';
import { clearTitle, closePanel, placeTags } from './ui';
import { vi } from './vi';
import { initSparks, tickSparks } from './sparks';
import { camera, flyIn, keepClear, moveCamera, render, renderSet, renderer, resize, useShadows } from './view';
import { settle, teach } from './words';
import { SPAWN, buildWorld, setTime, tickWorld } from './world';

let ready = false;
let loaded = false;
let waiting: (() => void) | null = null;
let last = 0;
let saveT = 0;

type Older = Parameters<typeof loadSave>[0];
let olderSaves: Older;
/** Runs `f` once the town stands and the save is read; only the last one asked for before that. */
export function whenReady(f: () => void): void {
  if (!ready) { waiting = f; return; }
  if (!loaded) {
    loaded = true;
    const away = loadSave(olderSaves);
    settle();
    for (const m of modules()) safely(m, 'away', () => m.away?.(away));
  }
  f();
}

/** Drop whatever is going on: a panel, a small game, a line in the water, the way to somewhere. */
export function stopEverything(): void {
  leaveMode();
  abortMini();
  closePanel();
  clearTitle();
  hush();
  stopPlayer();
}
/** Everything draws itself from the save again, and play begins. */
export function beginPlay(): void {
  for (const m of modules()) safely(m, 'reset', () => m.reset?.());
  if (flow.now < 1) { me.pos.copy(SPAWN); me.heading = me.g.rotation.y = 0.5; flyIn(3.6, new Vector3(HOME_LOT.x, 0, HOME_LOT.front + 7.7)); }
  flow.playing = true;
  flow.paused = false;
  holdSound(false);
}

export function pause(): void { flow.paused = true; releaseKeys(); holdSound(true); }
export function resume(): void { flow.paused = false; last = performance.now(); holdSound(false); }

function frame(ms: number): void {
  requestAnimationFrame(frame);
  const raw = Math.max(0, (ms - last) / 1000), dt = Math.min(0.05, raw);
  last = ms;
  if (flow.paused) return;
  flow.now += dt;
  wind.value = flow.now;
  if (loaded) {
    runClock(dt);
    if (flow.playing) FalconSDK.analytics.turn.tick(dt);
    setTime(clock.h);
    tickPlayer(dt);
    for (const m of modules()) safely(m, 'tick', () => m.tick?.(dt));
    const mode = currentMode();
    if (mode?.tick && !safely(mode, 'tick', () => { mode.tick!(dt); return true; })) leaveMode();
    tickMini(dt);
    tickTalk(dt);
    drawActs();
    drawRing();
    tickMusic(dark.value);
    if ((saveT -= dt) <= 0) { saveT = 2; flush(); }
  } else me.update(dt, flow.now);
  tickFx(dt);
  tickSparks(dt, renderer.domElement.height);
  const set = miniSet();
  if (set) { renderSet(set.scene, set.camera); return; }
  tickWorld(dt, flow.now);
  keepClear(stripHeight);
  moveCamera(dt, currentMode()?.focus?.() ?? me.pos, currentMode()?.zoom);
  placeTags(camera, dt);
  render(raw);
}

export async function boot(list: GameModule[], opts: { off?: string[]; olderSaves?: Older } = {}): Promise<void> {
  olderSaves = opts.olderSaves;
  teach({ vi });
  install(list, opts.off);
  await loadAssets();
  buildWorld(buildCity);
  initFx();
  initSparks();
  initHud();
  initModules();
  useShadows();
  rebuildPaths();
  createPlayer();
  setTime(clock.h);
  resize();
  ready = true;
  last = performance.now();
  if (waiting) whenReady(waiting);
  requestAnimationFrame(frame);
  const splash = document.getElementById('splash');
  splash?.classList.add('away');
  setTimeout(() => splash?.remove(), 500);
}

document.addEventListener('visibilitychange', () => { if (document.hidden) { holdSound(true); if (loaded) flush(); } else if (!flow.paused) holdSound(false); });
window.addEventListener('pagehide', () => { if (loaded) flush(); });
window.addEventListener('resize', resize);
