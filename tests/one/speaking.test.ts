import { Group, Scene } from 'three/webgpu';
import { expect, it } from 'vitest';
import { HO } from '../../src/foes/clips/crew';
import { FEELS } from '../../src/faces/feel';
import { Standing } from '../../src/one/standing';
import { speaksHere, Speaking } from '../../src/one/speaking';
import type { Said } from '../../src/talk/talk';

const evening: Said = { talk: 'm1/bucket', who: 'ho', voice: 'm1/bucket.evening', text: 'Evening. Knives, scissors, anything sharp. In the bucket, please.' };
const reply: Said = { talk: 'm1/bucket', who: 'tao', voice: 'm1/bucket.fit', text: "It won't fit. Tell Zhen I'll be on the roof." };

it('moves the finished jaw under his expression on a silent machine, then rests while the caption remains', () => {
  const root = new Scene(), car = new Group(); root.add(car);
  const ho = new Standing(car, HO, { x: 0, z: 0, facing: 0 }, { bucket: true });
  let line: Said = evening;
  speaksHere(root, () => line, null);
  ho.speaks = () => line.who === 'ho';
  ho.feels = () => FEELS.worried; ho.bears = 'bucket';
  const poses: number[] = [];
  try {
    for (let i = 0; i < 30 * 7; i++) {
      ho.draw(1 / 30);
      poses.push(ho.body.anim.face.jaw);
    }
    expect(Math.max(...poses.slice(0, 60))).toBeGreaterThan(.045);
    expect(Math.max(...poses.slice(60, 120))).toBeGreaterThan(.05);
    expect(poses.filter((x, i) => i && x > .04 && poses[i - 1] <= .04).length).toBeGreaterThan(5);
    expect(Math.max(...poses.slice(-15))).toBeLessThan(.002);
    expect(ho.body.anim.face.cur.browSad).toBeGreaterThan(.7);
    expect(ho.body.anim.S.shuts.L).toBe(true);
    line = reply;
    for (let i = 0; i < 20; i++) ho.draw(1 / 30);
    expect(ho.body.anim.face.jaw).toBeLessThan(.002);
    expect(FEELS.worried).not.toHaveProperty('jaw');
  } finally { ho.stop(); }
});

it('lets the supplied take drive the right actor, stops at a skip and never addresses another stage', () => {
  const root = new Scene(), tao = new Speaking(), ho = new Speaking();
  let line: Said | null = evening, at = .63;
  speaksHere(root, () => line, { mouth(id, out) {
    expect(id).toBe(line?.voice);
    out.jaw = .54; out.round = .23; out.press = out.wide = out.fv = 0;
    return at;
  } });
  expect(tao.face(root, 1 / 30, null, true)).toBeNull();
  expect(ho.face(root, 1 / 30, FEELS.worried)?.jaw).toBeGreaterThan(.35);
  expect(ho.progress).toBeCloseTo(.63);
  expect(ho.face(new Scene(), 1 / 30, null)).toBeNull();
  line = reply; at = .02;
  expect(tao.face(root, 1 / 30, null, true)?.jaw).toBeGreaterThan(.35);
  expect(tao.progress).toBeCloseTo(.02);
  expect(ho.face(root, 1 / 30, null)).toBeNull();
  line = null;
  expect(tao.face(root, 1 / 30, null, true)).toBeNull();
});

it('keeps conversational vowels short of a fully open shout without flattening quieter syllables', () => {
  const root = new Scene(), actor = new Speaking();
  let intensity = 0;
  speaksHere(root, () => evening, { mouth(_id, out) {
    out.jaw = intensity;
    return .43;
  } });
  const at = (level: number) => { intensity = level; return actor.face(root, 1 / 30, null)?.jaw ?? 0; };
  expect(at(.21)).toBeGreaterThan(.16);
  expect(at(.75)).toBeGreaterThan(at(.53));
  expect(at(1)).toBeGreaterThan(at(.75));
  expect(at(1)).toBeLessThan(.61);
});
