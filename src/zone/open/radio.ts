// A radio that he tunes by hand: three stations hide on its dial, and the set drifts. No fight, no clock. The first time on each of the city's days
// it is worth something; after that it only plays, and goes on playing for the street. A place has one where it has the spots `radio` (where he stands)
// and `radio-set` (the set's foot, and the way it looks).
import type { Lens, Playing } from '../../../pages/one/types';
import { errand } from '../pay';
import { Heard } from '../radio/heard';
import { RadioSet } from '../radio/set';
import { Tuning } from '../radio/tuning';
import radioPart from '../parts/radio';
import type { Part } from '../open';

/** m: from here on it is built, and heard; s: how long the last station plays on before he lets go of the knob */
const NEAR = 40, HEARD = 13, LISTENS = 3.4, /** s: how long it says how, to one who does nothing; then it says how to leave */ SAYS = 5;

/** Nothing of the stick is there while a deed has a lens and no hands (page.css, .watches). So a finger on the picture is the knob: it turns by how far (px) it has slid from where it came down */
const SLIDES = 80;
export function slide(on: EventTarget | null): { turn(): number; stop(): void } {
  let id = -1, from = 0, x = 0; if (!on) return { turn: () => 0, stop() {} };
  const down = (e: Event): void => { const q = e as PointerEvent; if (q.pointerType !== 'touch' || id >= 0 || (q.target as Element | null)?.closest?.('button, .hint-box')) return; id = q.pointerId; from = x = q.clientX; };
  const move = (e: Event): void => { const q = e as PointerEvent; if (q.pointerId === id) x = q.clientX; }, up = (e: Event): void => { if ((e as PointerEvent).pointerId === id) { id = -1; from = x = 0; } };
  const all = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const; for (const [n, f] of all) on.addEventListener(n, f);
  return { turn: () => Math.max(-1, Math.min(1, (x - from) / SLIDES)), stop() { for (const [n, f] of all) on.removeEventListener(n, f); } };
}

export default {
  id: 'radio',
  begin(o) {
    const { game, visit, haul, clock } = o, spot = (n: string) => o.ground.spots?.[n] ?? game.marks[n], stand = spot('radio'), foot = spot('radio-set'); if (!stand || !foot) return;
    const kept = visit.file.hero.get(radioPart), fresh = (): Tuning => new Tuning(`${o.place}/${clock.day()}`); let set: RadioSet | null = null, heard: Heard | null = null, tuning = fresh(), on = false;
    const { at, facing } = foot, out = { x: Math.sin(facing), z: Math.cos(facing) }, side = { x: Math.cos(facing), z: -Math.sin(facing) };
    const plays = (): Playing => {
      let over = false, last = 0, zoom = 0, moved = false, t = 0; on = true; const finger = slide(typeof window === 'undefined' ? null : window); if (tuning.done) tuning = fresh();
      const eye = (tall: boolean): Lens => { const k = 1 - (1 - Math.min(1, zoom)) ** 3, far = (tall ? 1.02 : .78) + (1 - k) * .5; return { eye: { x: at.x + out.x * far + side.x * .1, y: at.y + .3 + (1 - k) * .2, z: at.z + out.z * far + side.z * .1 }, look: { yaw: Math.atan2(out.x * far + side.x * .1, out.z * far + side.z * .1), pitch: -.12 - (1 - k) * .1 }, fov: tall ? 46 : 38, near: .05, hero: false }; };
      return {
        hands: 'none', get count() { return `Stations ${tuning.found} of 3`; }, get prompt() { return tuning.done ? null : moved || t > SAYS ? { press: 'interact' as const, text: 'Let go' } : { press: 'walk' as const, text: o.input.device === 'touch' ? 'Slide a finger to tune' : 'Turn the knob' }; },
        tick(dt) {
          if (tuning.done) { last += dt; tuning.tick(dt, 0); return over || last > LISTENS ? 'done' : 'on'; } t += dt; const x = o.input.move.x || finger.turn(); if (Math.abs(x) > .2) moved = true; /* (the press that brought him here is not the one that lets go) */ if (game.hand.consume('interact') && t > .4) over = true;
          if (tuning.tick(dt, x)) { game.sound('coin', at); if (tuning.done && kept.paid[o.place] !== clock.day()) { kept.paid[o.place] = clock.day(); const pay = errand('job', haul.level); visit.earner.take(pay); haul.gives(pay, 'Radio'); o.soon(); } }
          return over ? 'done' : 'on';
        },
        lens(dt) { zoom += dt / .7; return eye(game.camera.aspect < 1); }, skip() { over = true; }, stop() { on = false; finger.stop(); },
      };
    };
    o.marks([{ id: 'radio', kind: 'activity', at, name: 'Radio' }]); o.offers([{ id: 'radio', at: stand.at, reach: 0.8, word: 'Tune the radio', press: () => { o.plays(plays()); } }]);
    return {
      draw(dt) {
        const p = game.hero.pos, d = Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z);
        if (d > NEAR + 6) { set?.end(); heard?.end(); set = null; heard = null; return; } if (!set) { if (d > NEAR) return; set = new RadioSet(); set.group.name = 'radio'; set.group.userData.tuning = () => tuning; set.group.position.set(at.x, at.y, at.z); set.group.rotation.y = facing; game.scene.add(set.group); game.light.edge?.on(set.group); }
        set.draw(dt, tuning, on); const loud = on ? 1 : Math.max(0, 1 - d / HEARD) ** 2 * .4; if (loud > 0 && !heard) { const bus = o.audio?.into('sfx'); if (bus) heard = new Heard(bus.ctx, bus.to); } heard?.draw(tuning, loud, on);
      },
      end() { set?.end(); heard?.end(); set = null; heard = null; },
    };
  },
} satisfies Part;
