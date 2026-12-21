// "Don't go up there" as the hero lane wrote it (tools/hero/scene-data.ts), played by the game on solid ground.
import { beforeEach, describe, expect, it } from 'vitest';
import { DONT_GO } from '../../tools/hero/scene-data';
import { ground } from '../../tools/hero/stage';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { DONT_GO_SCENE, proofGeo } from '../../src/scene/proof';
import { faults } from '../../src/scene/safe';
import { Score } from '../../src/scene/score';
import { subtitles } from '../../src/scene/subtitles';
import { Rig, TALL, WIDE } from './rig';

const geo = proofGeo();
let phys: Physics;
beforeEach(async () => { phys = await Physics.create(); });
const ground20 = (p: { x: number; z: number }) => 20 + ground(p.x, p.z);

describe("Don't go up there, in the game", () => {
  it('stands on the ground the viewer draws', () => {
    new Place(phys, geo);
    for (let x = -8.9; x < 9; x += 0.37) for (let z = -11; z < 8; z += 0.41) {
      const h = phys.cast(x, 20 + ground(x, z) + 0.12, z, 0, -1, 0, 1);
      // (the stall, the rail and the posts stand on it)
      if (h && h.t > 0) expect(h.t, `${x} ${z}`).toBeLessThan(0.32);
    }
  });

  it.each([WIDE, TALL])('has no fault at %f but in the shots whose lens was put by hand', (aspect) => {
    new Place(phys, geo);
    const score = new Score(DONT_GO_SCENE, { take: () => 1, length: lengthOf, words: wordsOf });
    const by = DONT_GO.shots.filter((s) => s.from).map((s) => `shot "${s.name}"`);
    const all = faults(phys, score, { aspect, base: { x: 0, y: 20, z: 0, yaw: 0 }, hero: { pos: geo.spawn, facing: 0, vel: { x: 0, y: 0, z: 0 } }, floor: ground20 });
    expect(all.filter((f) => !by.some((s) => f.startsWith(s)))).toEqual([]);
  });

  it.each([WIDE, TALL])('plays to its end at %f: every line, every page, up the stairs, and the camera given back without a cut', (aspect) => {
    const r = new Rig(phys, aspect, null, geo), pages: string[] = [], spoke = new Set<string>(), cuts: number[] = [];
    r.hero.facing = 0; r.cam.yaw = Math.PI; r.run(1);
    expect(r.scenes.play(DONT_GO_SCENE)).toBe(null);
    let was = { ...r.lens.eye }, far = 0;
    const look = () => {
      const e = r.lens.eye;
      if (Math.hypot(e.x - was.x, e.y - was.y, e.z - was.z) > 0.35) cuts.push(+r.scenes.time.toFixed(1));
      was = { ...e };
      expect(r.blocked(), `at ${r.scenes.time.toFixed(2)}`).toBe(false);
      for (const s of subtitles(r.scenes.said(), 30)) if (pages.at(-1) !== s.text) pages.push(s.text);
      for (const s of r.scenes.speaking()) spoke.add(s.key);
      const a = r.scenes.main && r.scenes.actors().get('courier');
      if (a && r.scenes.time > 2) far = Math.max(far, Math.hypot(a.pos.x - r.hero.pos.x, a.pos.z - r.hero.pos.z));
    };
    r.finish(look); r.run(1, {}, look);
    expect(spoke.size).toBe(4);
    expect(pages).toEqual(DONT_GO.lines.flatMap((l) => l.subs.map((s) => s[2])));
    // the real controller keeps to the marks, on the stairs too
    expect(far).toBeLessThan(0.5);
    expect(r.hero.pos.y).toBeGreaterThan(22);
    expect(cuts, cuts.join(' ')).toHaveLength(DONT_GO.shots.length - 1);
    expect(r.told).toEqual(['warned of the stairs', 'guide ling']);
  });

  it('skipped at any moment, it leaves the game as if it had been watched', () => {
    const r = new Rig(phys, WIDE, null, geo);
    r.scenes.play(DONT_GO_SCENE); r.finish(); r.run(2);
    const want = r.state;
    for (const t of [0, 4, 9.5, 14, 20, 25]) {
      r.scenes.load(null); r.told.length = 0; r.hero.teleport(geo.spawn, 0); r.run(0.2);
      expect(r.scenes.play(DONT_GO_SCENE)).toBe(null);
      r.run(t);
      for (let i = 0; r.scenes.main && i < 300; i++) { r.scenes.hold(true, M.tick); r.tick(); }
      r.run(2);
      expect(r.state, `at ${t}`).toEqual(want);
    }
  });
});
