import type { Lens, Playing } from '../../pages/one/types';
import { clamp } from '../core/rng';
import { press } from '../core/sheet';
import type { Contact } from '../hero/state';
import type { Ahead } from '../look/ahead';
import { shot } from '../one/standing';
import { settings } from '../ui/settings';
import type { Zone } from '../zone/open';
import type { Harness } from '../zone/parts/bow';
import type { Counter } from '../zone/shops/stand';
import { Crossbow, FORE, MUZZLE } from './model';
import { along, direction, facing, Plates, raised, yard } from './plates';
import { Dummy } from './yard';

const SHOW = 1.55, FIRE = 2.4, LEND = 3.85;

/** The lesson lends a bow. The 6:10 only takes a paid, fitted one. */
export function practice(o: Zone, c: Counter, h: Harness, back: () => void): void {
  if (h.active !== 'arc' || !h.lesson || !h.owned.includes('arc') || !o.covered || o.game.id !== 'city') {
    lesson(o, c, h, back); return;
  }
  o.menu(shut => {
    const train = (stop: 'king' | 'car') => {
      shut();
      void import('./replay').then(({ replay }) => {
        if (o.near(c.at, c.reach + .5)) replay(o, c, h, stop, back);
      }, () => { o.mmo.note({ type: 'say', text: 'The line is closed. Try again at the counter.' }); back(); });
    };
    return {
      id: 'smith-practice', title: 'Practice with the smith', back() { shut(); back(); },
      rows: () => [
        { act: 'Two wet plates', note: 'Borrow the smith’s bow for a lesson.', do() { shut(); lesson(o, c, h, back); } },
        { act: '6:10 · Car nine', note: 'Fight two thieves inside the moving train. No pay or losses.', do: () => train('car') },
        { act: '6:10 · Rail King', note: 'Fight on the roof. Dodge under the signals. No pay or losses.', do: () => train('king') },
        { act: 'Back to smith', do() { shut(); back(); } },
      ],
    };
  });
}

/** A lesson takes no money, leaves no loose bolts, and never advances a
 * mission. Walking away and being interrupted use the same clean-up. */
function lesson(o: Zone, c: Counter, h: Harness, back: () => void): void {
  const { game: g, fight, input, mmo } = o, { arc } = fight.fighter;
  const say = (text: string) => mmo.note({ type: 'say', text });
  if (!arc || !o.calm || o.haul.harness !== h) { say('Come back when the street is quiet.'); return; }
  const { stand, by } = c, place = stand && yard(fight, by, facing(by, g.hero.pos));
  if (!stand || !place) { say('No clear shot. Try the other side of the counter.'); return; }
  const plates = new Plates(fight, place, h, () => o.soon()), dummy = new Dummy(plates), bow = new Crossbow();
  const aim = plates.rings[0], to = raised(aim, -1.5), yaw = facing(by, aim);
  const was = { yaw: g.cam.yaw, pitch: g.cam.pitch };
  const hand: Contact = { weight: 0 };
  const reach = (y: number): void => {
    const x = Math.sin(yaw), z = Math.cos(yaw);
    hand.right = { ...along(by, yaw, .29, -.055, y), curl: .88, palm: { fingers: [x, 0, z], back: [-z, 0, x] } };
    hand.left = { ...along(by, yaw, .29 + FORE, -.055, y + .015), curl: .74, palm: { fingers: [-z, .1, x], back: [0, -1, 0] } };
  };
  let restore: (() => void) | null = null, waited = 0, t = 0, released = false, lent = false, returns = false;
  bow.group.visible = false;
  // Let the street light settle over both copper plates before we change
  // shoulders. Otherwise the first cold view can show only their pins.
  const view = (g as { view?: Partial<Ahead> }).view;
  let pictures = 0, warmed = !view?.makes;
  // Look across the hands, then down the line of fire. Try the other
  // shoulder or a closer view inside a low stall.
  const frame = (start: boolean): Lens => {
    const at = start ? along(by, yaw, .24, 0, 1.37) : raised(place.at, .98);
    const side = start ? 1.56 : .72, out = start ? 1.17 : -.72;
    for (const scale of [1, .78, .57]) for (const s of [1, -1]) {
      const eye = along(by, yaw, out * scale, side * s * scale, start ? 1.5 : 1.68);
      if (fight.clear(at, eye, -.2) && fight.clear(raised(by, 1.48), eye, -.2)) return { ...shot(eye, at, (start ? 39 : 35) / scale, g.camera.aspect), hero: false, near: .055 };
    }
    return { ...shot(fight.fighter.eye, at, 52, g.camera.aspect), hero: false, near: .055 };
  };
  const lesson: Playing = {
    get hands() { return lent ? 'all' as const : 'none' as const; },
    get prompt() {
      return { press: 'interact' as const, text: plates.joined ? 'Back to smith' : 'Leave practice' };
    },
    get count() {
      if (plates.joined) return 'Both plates struck';
      if (!arc.drawn) return input.device === 'touch' ? 'Tap Bow to draw' : press('holster', input.device, settings.keys).caps.join('+') + ' to draw';
      if (arc.tension === 1) return 'Release on a plate';
      return input.device === 'touch' ? 'Hold Fire on a plate' : 'Hold ' + press('fire', input.device, settings.keys).caps.join('+') + ' on a plate';
    },
    tick(dt) {
      if (input.consume('interact')) { returns = true; return 'done'; }
      if (!fight.fighter.alive || fight.fighting || !o.near(c.at, c.reach + 2.6)) return 'done';
      if (lent) return 'on';
      if (!restore) {
        reach(1.05);
        restore = stand.holds(yaw, to, hand, (left, right) => {
          const d = direction(right, left);
          bow.group.position.copy(right);
          bow.group.rotation.set(Math.asin(d.y), Math.atan2(-d.x, -d.z), 0, 'YXZ');
          bow.group.visible = hand.weight > .2;
        });
        if (!restore && (waited += dt) > 5) { say('The smith is busy. Return in a moment.'); return 'done'; }
        return 'on';
      }
      // The demonstration begins only once the keeper and both grips have
      // actually been drawn, even on a cold visit.
      if (!bow.group.visible && t > .45) {
        if ((waited += dt) < 5) return 'on';
        say('The smith is busy. Return in a moment.'); return 'done';
      }
      if (!warmed && t >= SHOW - .15) {
        if ((waited += dt) < 5) return 'on';
        say('The smith is busy. Return in a moment.'); return 'done';
      }
      t += dt;
      const lift = clamp((t - .2) / .85, 0, 1), kick = clamp(1 - (t - FIRE) * 4, 0, 1);
      hand.weight = clamp(t * 4, 0, 1);
      reach(1.04 + .21 * lift + (released ? kick * .035 : 0));
      if (!released && t >= FIRE) {
        const muzzle = along(bow.group.position, yaw, MUZZLE, 0, .101);
        plates.demonstrate(muzzle);
        released = true;
      }
      if (t < LEND) return 'on';
      if (!plates.shown) { say('The bolt missed. Try the other side of the counter.'); return 'done'; }
      restore(); restore = null; bow.group.visible = false;
      plates.lend(); lent = true;
      // Pass the view back looking at the *stand*. Either shoulder still
      // needs an aimed shot. Never turn the bolt toward a ring.
      const lens = shot(fight.fighter.eye, raised(place.at, 1.34), 60);
      g.cam.yaw = lens.look.yaw; g.cam.pitch = lens.look.pitch; g.cam.cut();
      return 'on';
    },
    draw(dt) {
      dummy.draw(dt);
      if (++pictures === 3 && view?.makes) void view.makes(dummy.group)
        .catch((e: unknown) => console.warn('The smith’s plates need a first picture:', e))
        .then(() => { warmed = true; });
      const load = clamp((t - .56) / (SHOW - .56), 0, 1);
      bow.draw(released ? 0 : load, released ? clamp(1 - (t - FIRE) * 5, 0, 1) : 0, 'arc', !released);
    },
    lens() { return lent ? null : frame(t < SHOW); },
    stop() {
      restore?.(); plates.close(); input.rangedMode = g.cam.aims = false;
      dummy.stop(); bow.stop();
      if (!fight.fighting) { g.cam.yaw = was.yaw; g.cam.pitch = was.pitch; g.cam.cut(); }
    },
  };
  if (!o.plays(lesson, () => { if (returns && o.near(c.at, c.reach) && !fight.fighting) back(); })) {
    dummy.stop(); bow.stop(); say('Finish this exchange first.'); return;
  }
  g.scene.add(dummy.group, bow.group);
}
