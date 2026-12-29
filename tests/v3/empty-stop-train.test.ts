import { Matrix4, type InstancedMesh } from 'three/webgpu';
import { afterEach, expect, it } from 'vitest';
import { line, TRACK } from '../../src/rides/city-train';
import { HANDS, trainAt } from '../../src/districts/kitchen-line/empty-stop-rail';
import { Passing } from '../../src/districts/kitchen-line/train';
import { load } from '../../src/districts/kitchen-line/look';
import { meals } from '../../src/zone/neighbourhood/kitchen-line/jobs';
import type { Game } from '../../pages/one/types';

afterEach(() => { line.out = line.wanted = line.taken = false; });
const pane = (mesh: InstancedMesh, i: number) => {
  const m = new Matrix4();
  mesh.getMatrixAt(i, m);
  return m.elements;
};

for (const m of meals) it('opens the two panes over the bridge courier for ' + m.name, () => {
  const train = new Passing(), rail = train.rail;
  const [body, glass, service] = train.group.children as InstancedMesh[];
  try {
    for (const direction of [1, -1]) {
      train.put(0);
      if (direction === -1) train.step(60);
      expect(rail.signal('call', m.window)).toBe(true);
      let frames = 0, last: number | undefined;
      for (let i = 0; i < 3200; i++) {
        train.step(1 / 60);
        if (body!.count && train.group.visible) {
          const x = pane(body!, 0)[12];
          if (last !== undefined) {
            const speed = (x - last) * direction * 60;
            if (speed < -.001 || speed > 17.004) throw Error('Unexpected motion ' + speed);
          }
          last = x;
        }
        if (glass!.count + Number(service!.visible) !== body!.count) throw Error('Missing or doubled coach');
        if (service!.visible && rail.signal('open')) {
          if (!frames) {
            for (const i of [m.window, m.window + 12]) {
              const v = pane(service!, i);
              expect(v[12]).toBeCloseTo(HANDS, 4);
              expect(v[5]).toBeCloseTo(.001, 4);
              expect(v[13]).toBeCloseTo(281.50, 4);
              expect(Math.abs(v[14] - TRACK.z)).toBeCloseTo(1.64, 4);
              expect(pane(service!, i + 1)[5]).toBe(1);
            }
          }
          frames++;
        }
        if (rail.signal('missed')) break;
      }
      expect(frames).toBeGreaterThanOrEqual(899);
      expect(service!.visible).toBe(false);
      expect(body!.count).toBe(glass!.count);
    }
  } finally { train.end(); }
});

for (const state of ['wanted','taken','out'] as const) for (const rest of [true, false]) {
  it('yields to ' + state + (rest ? ' at the hatch' : ' while approaching') + ' and forgets the old call', () => {
    const train = new Passing(), rail = train.rail;
    try {
      rail.signal('call');
      train.step(rest ? 8 : 2);
      expect(train.group.visible).toBe(true);
      expect(rail.signal('open')).toBe(rest);
      line[state] = true;
      train.step(.016);
      train.comes();
      expect(train.group.visible).toBe(false);
      expect(rail.signal('call')).toBe(false);
      line[state] = false;
      train.step(1);
      expect(train.group.visible).toBe(false);
      expect(rail.signal('missed')).toBe(false);
      train.step(8);
      expect(rail.signal('open')).toBe(false);
      expect(rail.signal('call')).toBe(true);
    } finally { train.end(); }
  });
}

it('one visit cannot cut the next visit’s order line when a picture retires late', async () => {
  const a = await load({ phone: true }), b = await load({ phone: false });
  const hero = {}, game = { hero } as Game;
  const prev = await a.begin!(game), first = trainAt(hero)!;
  try {
    first.signal('call');
    first.step(8);
    const next = await b.begin!(game), second = trainAt(hero)!;
    expect(second).not.toBe(first);
    expect(second.signal('open')).toBe(false);
    prev.stop();
    expect(first.signal('open')).toBe(false);
    expect(trainAt(hero)).toBe(second);
    next.stop();
    expect(trainAt(hero)).toBeUndefined();
  } finally { prev.stop(); a.end?.(); b.end?.(); }
});
