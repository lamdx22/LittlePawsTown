// The rod on the dock: cast, wait for the bobber to dip, pull, reel in.
import * as THREE from 'three';
import { make } from '../../core/assets';
import { sfx } from '../../core/audio';
import { bonus } from '../../core/bonus';
import { enterMode, flow, leaveMode } from '../../core/flow';
import { burst } from '../../core/fx';
import type { GameModule } from '../../core/module';
import { celebrate, me } from '../../core/player';
import { el, fly, tag, toast, untag } from '../../core/ui';
import type { Tag } from '../../core/ui';
import { shot } from '../../core/view';
import { FISH_SPOT, scene } from '../../core/world';
import { give } from '../../town/bag';
import { ITEMS } from '../../town/items';
import { chapter } from '../../town/progress';
import { makes } from '../../town/slots';
import { count } from '../../town/stats';
import { BITE, FISH, OPENS } from './data';
import type { Fish } from './data';
import { reelIn } from './reel';
import { phrase } from '../../core/words';
import { vi } from './vi';

const isOpen = (): boolean => chapter() >= OPENS;
function whichFish(): Fish {
  let r = Math.random();
  return FISH.find((f) => (r -= f.chance(chapter())) < 0) ?? FISH[FISH.length - 1];
}
const LINE = 9;

function cast(): void {
  me.pos.set(FISH_SPOT.x, me.pos.y, FISH_SPOT.z);
  me.heading = 0;
  me.strike('fish');
  me.tool('rod');
  sfx('tap');
  const bob = make('bobber');
  const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(LINE * 3), 3)), new THREE.LineBasicMaterial({ color: '#fff7e6' }));
  line.frustumCulled = false;
  scene.add(bob, line);
  const at = new THREE.Vector3(FISH_SPOT.x + (Math.random() - 0.5) * 1.6, -0.16, FISH_SPOT.z + 2.9 + Math.random() * 0.7);
  let t = 0, bite = 0.9 + bonus('biteWait', 1.2 + Math.random() * 3), reeling = false;
  let mark: Tag | null = null;
  const unmark = (): void => { untag(mark); mark = null; };

  const pull = (): void => {
    if (reeling || t < 0.5) return;
    if (t < bite) { leaveMode(); toast('Too early. Wait for the bobber to dip'); return; }
    reeling = true;
    unmark();
    sfx('splash');
    burst(at, ['#d8f3ff', '#8fd6ef'], 16, { up: 3 });
    const fish = whichFish();
    reelIn(fish.id, fish.hard, bonus('reelEase', 1), (ok) => {
      leaveMode();
      if (!ok) { sfx('bad'); toast('It slipped away. There are more'); return; }
      give(fish.id);
      count('caught');
      count(`caught_${fish.id}`);
      celebrate();
      fly(ITEMS[fish.id].name, me.pos, fish.id);
      sfx('good');
    });
  };

  enterMode({
    id: 'fishing',
    still: true,
    press: pull,
    button: () => ({ img: 'rod', text: t > bite ? 'Pull!' : 'Wait…', off: t <= bite }),
    focus: () => new THREE.Vector3(me.pos.x, 0, me.pos.z + 2.4),
    tick(dt) {
      t += dt;
      const k = Math.min(1, Math.max(0, (t - 0.3) / 0.45));
      const tip = new THREE.Vector3(me.pos.x - 0.16, me.pos.y + 1.55, me.pos.z + 1.25);
      bob.position.lerpVectors(tip, at, k);
      bob.position.y += Math.sin(k * Math.PI) * 1.3;
      if (k === 1) {
        const biting = t > bite;
        bob.position.y += Math.sin(flow.now * 2.4) * 0.025 - (biting ? 0.1 + Math.abs(Math.sin(flow.now * 13)) * 0.06 : 0);
        if (reeling) bob.position.x += Math.sin(flow.now * 8) * 0.14;
        if (biting && !mark && !reeling) {
          mark = tag(el('div', { class: 'bubble' }, el('p', {}, '!')), at.clone().setY(0.5));
          sfx('bite');
          burst(at, ['#d8f3ff'], 6, { up: 1.6 });
        }
        if (biting && !reeling && t > bite + BITE) { unmark(); bite = t + 1.5 + Math.random() * 2.5; }
      }
      const p = line.geometry.getAttribute('position') as THREE.BufferAttribute, b = bob.position;
      for (let i = 0; i < LINE; i++) {
        const s = i / (LINE - 1);
        p.setXYZ(i, tip.x + (b.x - tip.x) * s, tip.y + (b.y + 0.1 - tip.y) * s - Math.sin(s * Math.PI) * (reeling ? 0.05 : 0.35), tip.z + (b.z - tip.z) * s);
      }
      p.needsUpdate = true;
    },
    end() {
      scene.remove(bob, line);
      line.geometry.dispose();
      line.material.dispose();
      unmark();
      me.tool('');
      me.strike('none');
    },
  });
}

export const fishingModule: GameModule = {
  id: 'fishing',
  words: { vi },
  places: { pond: { at: () => FISH_SPOT, front: 0 } },
  icons() { shot('rod', ['rod'], 1.3, 0.1); },
  init() { makes.add(FISH.map((f) => f.id)); },
  acts: () => [{ key: 'fish', at: FISH_SPOT, r: 1.25, img: 'rod', text: isOpen() ? 'Fish' : phrase`Opens in chapter ${OPENS + 1}`, off: !isOpen(), run: () => { if (isOpen()) cast(); } }],
};
