import { BRASS } from '../../look/things/make';
import { HIGH, LOW, STAIR } from './site';
import { FLAME, Frame, IRON, JADE, PLANK, SHEET, WOOD } from './kit';

/** A person under the middle of the truss has 0.5 m overhead. Stay alongside, all the way. */
export function gangway(f: Frame): void {
  const { s } = f, { near, far, x, count, run } = STAIR;
  const rise = (HIGH - LOW) / count, step = run / count, land = x + run, end = 91.5;
  f.block([69.3, HIGH - .26, 3.26], [x, HIGH, far], IRON, true, true, PLANK);
  f.rail([69.34, HIGH, 3.27], [69.34, HIGH, far]);
  f.rail([69.34, HIGH, far], [x, HIGH, far]);
  f.block([land, LOW - .24, near], [end, LOW, far], IRON, true, true, PLANK);
  f.rail([land, LOW, near], [end, LOW, near]);
  f.rail([land, LOW, far], [end, LOW, far]);
  f.rail([end, LOW, near], [end, LOW, far], FLAME);
  for (let i = 0; i < count; i++) {
    const y = HIGH - rise * (i + 1), a = x + step * i, b = x + step * (i + 1);
    f.block([a, y - rise - .038, near], [b, y, far], SHEET, true, false, i % 6 === 0 ? WOOD : PLANK);
    s.box([b - .048, y + .002, near + .065], [b, y + .012, far - .065], i % 4 === 0 ? BRASS : IRON);
    for (const z of [near, far]) {
      f.body([(a + b) / 2, y + .55, z], [step, 1.1, .1]);
      if (i % 3 === 0) s.box([a - .04, y - .11, z - .04], [a + .04, y + 1.22, z + .04], JADE);
    }
  }
  for (const z of [near, far]) {
    s.tube([[x, HIGH - .14, z], [land, LOW - .14, z]], .102, IRON, 6, true);
    for (const h of [.15, .53, 1.08]) s.tube([[x, HIGH + h, z], [land, LOW + h, z]], h > 1 ? .055 : .031, h > 1 ? WOOD : JADE, 7, true);
  }
  // Hangers bolt to the truss's steel straps, every second one a diagonal brace.
  for (const a of [69.7, 71.8, 74.4, 77.5, 80.4, 82.6, 85.4, 88.4, 91.2]) {
    const y = Math.max(LOW, Math.min(HIGH, HIGH - (a - x) * rise / step));
    s.box([a - .095, y - .34, 2.95], [a + .095, y - .22, far + .12], IRON);
    s.box([a - .105, Math.min(y - .36, 208), 3.27], [a + .105, HIGH, 3.36], JADE);
    if (y >= 207.1) s.tube([[a, y - .31, far], [a, 206.66, 3.29]], .072, IRON, 6, true);
    else {
      s.tube([[a, y - .31, far + .09], [a, HIGH - .15, far + .09], [a, HIGH - .15, 3.29]], .072, IRON, 6, true);
      s.tube([[a, HIGH - .17, far], [a, HIGH - 1.24, 3.29]], .055, JADE, 6, true);
    }
    s.box([a - .17, y - .45, far - .05], [a + .17, y - .14, far + .08], FLAME);
    s.tube([[a, y - .3, far + .06], [a, y - .3, far + .12]], .043, BRASS, 6, true);
  }
}
