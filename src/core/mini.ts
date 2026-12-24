// The place for small games of the hand (stirring, reeling in): it covers the screen, gets the presses and the time.
// The games themselves live in their modules. One that needs a scene of its own is a `Stage` (stage.ts).
import type * as THREE from 'three';
import { clearTitle, hudLayer } from './ui';

export interface Mini {
  press(down: boolean): void;
  tick(dt: number): void;
  /** drawn instead of the town */
  set?: { scene: THREE.Scene; camera: THREE.PerspectiveCamera };
  /** however it ends */
  end?(): void;
}
let open: { game: Mini; close: () => void } | null = null;
export const miniOpen = (): boolean => !!open;
export const miniSet = (): Mini['set'] => open?.game.set;
/** Called by the game loop, so a small game stops when the game is paused. */
export const tickMini = (dt: number): void => open?.game.tick(dt);
/** False when there is no small game to take the press. */
export function pressMini(down: boolean): boolean {
  if (!open) return false;
  open.game.press(down);
  return true;
}
export function abortMini(): void { open?.close(); }

/** Shows `view` and plays `game` until the returned function is called. It returns false when the game was ended by something else before. */
export function playMini(view: HTMLElement, game: Mini): () => boolean {
  abortMini();
  clearTitle();
  const up = (): void => { pressMini(false); };
  view.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; e.preventDefault(); pressMini(true); });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  hudLayer.append(view);
  const me = {
    game,
    close: (): void => {
      view.remove();
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (open === me) open = null;
      game.end?.();
    },
  };
  open = me;
  return () => { if (open !== me) return false; me.close(); return true; };
}
