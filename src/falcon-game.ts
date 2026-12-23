// The contract between a Falcon game and the Falcon Game Client SDK.
//
// A game implements `FalconGame` (a handful of functions and three events)
// and hands it to `registerFalconGame`, which boots the SDK's always-on half:
// the shell bridge, the save and level analytics (`log_level`), driven by the
// game's `levelStart` / `win` / `lose` events. Falcon IDE also drives the game
// through it: the Preview's level box, level thumbnails, store screenshots and
// the publish verification all go through `window.__FALCON_PUBLISH__`.
//
// Nothing is attached at publish time: the build runs the game's own code. Any
// UI (coins, popups, shop, ads, lives, boosters) is the game's own, in its own
// style, calling the SDK directly; the falcon-sdk-port skill says how.
//
// This file is owned by Falcon IDE (the "New game" scaffold writes it, the
// publish build reads it). Edit the game, not this file.

import FalconSDK from '@falcongames/game-client-sdk';

/** Bumped when the contract changes shape. The publish build refuses a game whose file is newer than the IDE. */
export const FALCON_GAME_CONTRACT = 1;

/** What a game reports when a level's board is ready to play. */
export interface FalconLevelStart {
  /** 0-based level index, the same numbering `startLevel` takes. */
  index: number;
  /** For analytics; 'normal' when the game has no notion of it. */
  difficulty?: 'easy' | 'normal' | 'hard' | (string & {});
  /** The level's own id when it has one (a file name, a seed). */
  levelId?: string;
}

export interface FalconGameEvents {
  /** The board of level `index` is built and playable. Fire once per (re)start, never at boot only. */
  levelStart: [FalconLevelStart];
  /** The player cleared the level. */
  win: [];
  /** The round is lost. `canRevive` = the game itself can still continue the round (a revive). */
  lose: [{ canRevive: boolean }];
}

export interface FalconBoosterDef {
  /** Stable key, used in analytics and as the shop item id. */
  key: string;
  title: string;
  desc: string;
  /** Coins for `qty` units. */
  price: number;
  qty: number;
  /** First level the booster is available at (1-based, as the player sees it). */
  unlock: number;
}

export interface FalconGame {
  /** How many levels exist. */
  getLevelCount(): number;
  /**
   * Debug surface for the publish verification (IDE pre-check and the server's own run): end
   * the CURRENT level as a win / a loss, exactly as the player would reach it (same code path,
   * same `win`/`lose` event, same score). Never shown to the player. Without it the verifier
   * can only prove `log_level Start`; Pass/Fail stay a static guess and the server treats
   * them as soft checks.
   */
  debug?: { win(): void; lose(): void };
  /**
   * Enter level `index` (0-based) and land STRAIGHT in gameplay: close any
   * menu, splash or popup of your own. Called at boot, on "next level", on
   * retry, and by the IDE to photograph and verify the game.
   */
  startLevel(index: number): void;
  /** Subscribe to the three lifecycle events. Returns the unsubscribe. */
  on<K extends keyof FalconGameEvents>(event: K, fn: (...args: FalconGameEvents[K]) => void): () => void;

  /** Stop time and input (a popup of the game covers it); `resume` undoes it. */
  pause?(): void;
  resume?(): void;
  /** 0–100, how far the current level is, asked when the round is lost. */
  getProgress?(): number;
  /** Continue the lost round after a revive. Return false if it cannot. */
  revive?(): boolean;
  /** @deprecated Falcon IDE does not call it; kept so games written against contract 1 still type-check. */
  setSpeed?(boost: boolean): void;
  /** @deprecated Sound / music / haptic switches Falcon IDE does not call; kept so games written against contract 1 still type-check. */
  audio?: {
    set(key: 'sound' | 'music' | 'haptic', on: boolean): void;
    get(key: 'sound' | 'music' | 'haptic'): boolean;
  };
  /**
   * @deprecated Falcon IDE does not read it; kept so games written against
   * contract 1 still type-check. A game with boosters owns their UI, wallet and
   * counts itself (falcon-sdk-port, rule_BOOSTER.md).
   */
  boosters?: {
    defs: FalconBoosterDef[];
    /** Use one unit of `key` now. Return false when it cannot apply (the player keeps the unit). */
    activate(key: string): boolean;
    /** A booster that stays "armed" waiting for a pick, if the game has such. */
    isArmed?(key: string): boolean;
    cancel?(key: string): void;
  };
}

/** A small typed emitter a game can build its events on. */
export function createFalconEvents(): {
  on: FalconGame['on'];
  emit<K extends keyof FalconGameEvents>(event: K, ...args: FalconGameEvents[K]): void;
} {
  const listeners = new Map<string, Set<(...args: never[]) => void>>();
  return {
    on(event, fn) {
      let set = listeners.get(event);
      if (!set) listeners.set(event, (set = new Set()));
      set.add(fn as (...args: never[]) => void);
      return () => set!.delete(fn as (...args: never[]) => void);
    },
    emit(event, ...args) {
      for (const fn of [...(listeners.get(event) ?? [])]) (fn as (...a: unknown[]) => void)(...args);
    },
  };
}

declare global {
  interface Window {
    /** The registered game. */
    __FALCON_GAME__?: FalconGame;
    /** How Falcon IDE drives the game from outside (preview Level box, thumbnails, verification). */
    __FALCON_PUBLISH__?: { getLevelCount(): number; startLevel(index: number): void; win?(): void; lose?(): void };
    /** Build facts for the SDK 2.0 analytics; the IDE's publish build pins them into the HTML. */
    __FALCON_BUILD__?: { buildId?: string; environment?: 'production' | 'staging' | 'preview' | 'canary'; gameVersion?: string; gatewayUrl?: string };
  }
}

const gameId = (): string => import.meta.env.VITE_FALCON_GAME_ID ?? 'dev';

// SDK 2.0 analytics: the IDE's publish build pins build id / environment into the HTML itself. A build made
// elsewhere with the same VITE_* variables hands them over here; `npm run dev` has none, and the SDK treats
// a page served from localhost as `preview`.
const buildEnv = import.meta.env as Record<string, string | undefined>;
if (typeof window !== 'undefined' && !window.__FALCON_BUILD__ && (buildEnv.VITE_FALCON_BUILD_ID || buildEnv.VITE_FALCON_ENV)) {
  window.__FALCON_BUILD__ = {
    buildId: buildEnv.VITE_FALCON_BUILD_ID,
    environment: buildEnv.VITE_FALCON_ENV as NonNullable<Window['__FALCON_BUILD__']>['environment'],
    gameVersion: buildEnv.VITE_FALCON_GAME_VERSION,
  };
}

/**
 * Boot the game on the Falcon SDK. Call once, after the game object exists.
 *
 * What this wires is the ALWAYS-ON half of the SDK: the shell bridge, the save
 * (userData) and level analytics (`log_level` Start/Pass/Fail, which the
 * dashboard and the IDE's publish verification read). The optional modules
 * (ads, lives, remove-ads, shop) are OFF by default (SDK 1.3); pass their
 * configs through `options` when the game uses them, and build their UI in the
 * game's own style. At publish time the CMS switches have the final word: a
 * module the server turns off is off in the shipped build, whatever is here.
 *
 * Returns the SDK instance; `import FalconSDK from '@falcongames/game-client-sdk'`
 * anywhere in the game reaches the same instance after this ran.
 */
export function registerFalconGame(game: FalconGame, options?: Omit<FalconSDK.Options, 'gameId'>): FalconSDK.SDK {
  window.__FALCON_GAME__ = game;
  window.__FALCON_PUBLISH__ = {
    getLevelCount: () => game.getLevelCount(),
    startLevel: (index) => game.startLevel(index),
    ...(game.debug ? { win: () => game.debug!.win(), lose: () => game.debug!.lose() } : {}),
  };
  const SDK = FalconSDK.init({ ...options, gameId: gameId() });
  const levelKey = `${gameId()}_level`;
  void SDK.userData.load().then(() => {
    const fromQuery = Number(new URLSearchParams(location.search).get('level'));
    const saved = Number(localStorage.getItem(levelKey));
    const first = Number.isFinite(fromQuery) && fromQuery > 0 ? fromQuery - 1 : Number.isFinite(saved) ? saved : 0;
    game.startLevel(Math.max(0, Math.min(game.getLevelCount() - 1, first)));
    SDK.bridge.gameReady();
  });
  // The log_level skeleton: every level start opens a turn, win/lose closes it.
  game.on('levelStart', ({ index }) => {
    localStorage.setItem(levelKey, String(index));
    SDK.analytics.turn.begin({ level: index + 1 });
  });
  game.on('win', () => { if (SDK.analytics.turn.isActive()) SDK.analytics.turn.end('Pass'); });
  game.on('lose', () => { if (SDK.analytics.turn.isActive()) SDK.analytics.turn.end('Fail'); });
  return SDK;
}
