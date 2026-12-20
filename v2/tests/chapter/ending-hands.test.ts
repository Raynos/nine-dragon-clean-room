import { SkinnedMesh, Vector3 } from 'three/webgpu';
import { beforeAll, expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { endingHands } from '../../src/chapter/ending-hands';
import { BROADCASTS, THE_WHEEL } from '../../src/chapter/ending-scenes';
import { drawn, type Rides } from '../../src/core/rides';
import { HALF, STRAPS, WALL } from '../../src/course/car-plan';
import { create } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';
import { Score } from '../../src/scene/score';
import type { SceneData } from '../../src/scene/data';
import { walk } from './walk';

let rides: Rides;
beforeAll(async () => { rides = (await walk('last train')).rides; });

function stage(data: SceneData, take: number) {
  const score = new Score(data, { take: () => take, length: lengthOf, words: wordsOf });
  const base = data.aboard ? drawn(rides.get('monorail').cars[2], 1) : { ...data.origin!, yaw: 0 };
  const live = { base, aspect: 16 / 9, hero: { pos: base, facing: 0, vel: { x: 0, y: 0, z: 0 } } };
  const at = (t: number) => {
    const cast = new Map(Object.keys(data.cast).map(who => [who, { ...score.actor(who, t, live), talk: 0 }]));
    endingHands(t, score, cast, null, rides, 1);
    return (who: string) => cast.get(who)!;
  };
  return { at, base, live, score, line: (key: string) => score.lines.find(l => l.id === key)! };
}

it.each([1,2])('grips the stolen copy and passes the microphone on both routes (take %s)', take => {
  const wheel = stage(THE_WHEEL,take);
  const paper = wheel.at(wheel.line('ling.no-seal').t)('ling').contact!;
  expect(paper.right!.pinch && paper.left!.pinch).toBe(true);
  expect(paper.left!.x - paper.right!.x).toBeCloseTo(.386,1);
  for (const film of BROADCASTS) {
    const { score, line, at } = stage(film,take);
    const gates = !!film.cast.tenant;
    if (gates) {
      const hands = at(line('tenant.hands').t);
      const child = hands('boy').contact!.right!, woman = hands('tenant').contact!.left!;
      expect(Math.hypot(child.x - woman.x, child.y - woman.y, child.z - woman.z)).toBeLessThan(.06);
    }
    expect(at(line(gates ? 'tenant.order' : 'ma.order').t)('ling').contact!.right).toBeDefined();
    const taps = score.sounds.filter(s => s.sound === 'pane_tap');
    expect(taps).toHaveLength(2);
    expect(taps[1].t - taps[0].t).toBeCloseTo(.3);
    expect(taps[1].t).toBeCloseTo(line('you.two-taps').t - 1.36);
    for (const tap of taps) expect(score.shots[score.shotAt(tap.t)].name).toBe('Two taps');
    expect(at(line('ling.tomorrow').t)('courier').contact).toBeUndefined();
  }
});

it.each([1,2])('steps back inside the overhead grips and keeps the narrow two-shot clear (take %i)', take => {
  for (const film of BROADCASTS) {
    const { at, base, live, score, line } = stage(film, take);
    const side = (p: {x:number; z:number}) => (p.x-base.x) * Math.cos(base.yaw) - (p.z-base.z) * Math.sin(base.yaw);
    expect(side(at(line('you.two-taps').t-1.66)('courier').pos)).toBeGreaterThan(STRAPS.x);
    for (const shot of score.shots.filter(s => s.name === 'The whole day' || s.name === 'Still warm')) {
      for (const t of [shot.t+.02, shot.end-.02]) {
        expect(side(at(t)('courier').pos)).toBeLessThan(STRAPS.x-.08);
        const lens = score.lens(t, { ...live, aspect: 402/874 });
        expect(Math.abs(side(lens.eye))).toBeLessThan(STRAPS.x-.08);
      }
    }
  }
});

it.each(['hero','heroPhone'] as const)('the animated knuckles meet the window twice on %s', tier => {
  const { base, score, at } = stage(BROADCASTS[0],1);
  const h = create(COURIER,1,tier);
  const mesh = h.group.getObjectByName('skin') as SkinnedMesh;
  const joints = mesh.geometry.getAttribute('skinIndex');
  const hand = new Set([h.rig.id.handR]);
  for (let f=0; f<5; f++) for (let k=0; k<3; k++) hand.add(h.rig.finger('R',f,k));
  const points = Array.from({length:joints.count},(_,i)=>i).filter(i=>hand.has(joints.getX(i)));
  expect(points.length).toBeGreaterThan(0);
  const [first] = score.sounds.filter(s=>s.sound==='pane_tap');
  const v = new Vector3();
  function knuckles(frame:number) {
    const a=at(first.t + frame / 60)('courier');
    h.update(1/60, { pos:a.pos, vel:a.vel, facing:a.facing, grounded:true, mode:'move', armed:false,
      hookTarget:a.pos, contact:a.contact, lookAt:a.lookAt, gaze:a.gaze });
    if (frame!==0 && frame!==9 && frame!==18) return;
    h.group.updateMatrixWorld(true);
    let max=-Infinity;
    for (const i of points) {
      mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
      max=Math.max(max,(v.x - base.x)*Math.cos(base.yaw) - (v.z - base.z)*Math.sin(base.yaw));
    }
    return max;
  }
  const glass=HALF.x - WALL / 2;
  const contact: number[] = [];
  for (let i=-25; i<=18; i++) {
    const x=knuckles(i);
    if(x!==undefined)contact.push(x);
  }
  expect(Math.abs(contact[0]-glass)).toBeLessThan(.012);
  expect(Math.abs(contact[2]-glass)).toBeLessThan(.012);
  expect(contact[1]).toBeLessThan(glass-.045);
});
