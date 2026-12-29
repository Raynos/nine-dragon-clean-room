// The fitter aligns a traveller with three sample wards. All measurements
// are on the existing .56 m bench. The handle never reaches the shutter.
import { BRASS, DARK, INOX, PAPER, RED_WOOD, WOOD } from '../../look/things/make';
import { STILL, type Hands } from '../../zone/rooms/hands';
import { bath, weighs } from '../../zone/rooms/things-to-do';

const slots = [-.223, -.054, .201];
export const setting: Hands = {
  from: [0, .414, .69], to: [0, .109, 0], fov: 38, half: .37,
  keys: 'Slide under the pale tab and press', glass: 'Slide under the pale tab and tap',
  parts: {
    block(s) {
      s.box([-.335, 0, -.126], [.335, .058, .153], WOOD);
      s.box([-.306, .058, -.103], [.306, .223, -.049], RED_WOOD);
      s.box([-.3, .058, .036], [.3, .076, .057], INOX);
      for (const x of slots) {
        s.box([x - .022, .079, -.05], [x + .022, .207, -.024], DARK);
        s.box([x - .013, .058, .072], [x + .013, .062, .134], BRASS);
      }
    },
    first: pin, second: pin, third: pin,
    tab(s) { s.box([-.025, 0, -.049], [.025, .032, .003], PAPER); },
    runner(s) {
      s.box([-.031, 0, -.046], [.031, .059, .083], BRASS);
      s.box([-.01, .059, -.039], [.01, .088, -.013], INOX);
      s.box([-.009, .059, .026], [.009, .063, .071], DARK);
    },
  },
  begins(r) {
    const first = Math.floor(r() * 3), order = [first, (first + 2) % 3, (first + 1) % 3];
    let x = 0, n = 0;
    const goal = () => slots[order[Math.min(2, n)]!]!;
    return {
      get done() { return n === 3; },
      get count() { return 'Wards ' + n + ' of 3'; },
      word: 'Seat',
      tick(dt, input) {
        if (n === 3) return null;
        x = Math.max(-.267, Math.min(.267, x + input.x * dt * .412));
        if (!input.press) return null;
        if (Math.abs(goal() - x) > .027) return 'rattle';
        x = goal();
        return ++n === 3 ? 'pickup' : 'click';
      },
      wise() {
        const d = goal() - x;
        return Math.abs(d) <= .019 ? { ...STILL, press: true, held: true } : { ...STILL, x: Math.sign(d) };
      },
      shows(part) {
        part('block').position.set(0, 0, 0);
        part('runner').position.set(x, .076, .049);
        part('tab').position.set(goal(), .223, -.049);
        for (const [i, label] of ['first', 'second', 'third'].entries())
          part(label).position.set(slots[i]!, order.indexOf(i) < n ? .117 : .159, -.025);
      },
    };
  },
};
function pin(s: Parameters<Hands['parts'][string]>[0]): void {
  s.box([-.016, 0, 0], [.016, .049, .023], BRASS);
}

// The existing scales and darkroom are unattended. Let the words on
// each inspection sheet describe its outcome in place of a shopkeeper.
function quiet(job: Hands): Hands {
  return { ...job, begins(r) {
    const q = job.begins(r);
    return {
      get done() { return q.done; }, get count() { return q.count; }, get word() { return q.word; },
      tick: (dt, input) => q.tick(dt, input), wise: () => q.wise(), shows: (part, t) => q.shows(part, t),
    };
  } };
}
export const tests = { scales: quiet(weighs), plate: quiet(bath), drawers: setting };
