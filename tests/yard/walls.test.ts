import { Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { BodySounds } from '../../src/audio/body-sounds';
import { Fight } from '../../src/combat/fight';
import { panelStop } from '../../src/districts/dragon-gate/eaves';
import { GridNav } from '../../src/foes/nav';
import { SWORD } from '../../src/hero/jian';
import { M } from '../../src/metrics';
import { findLip } from '../../src/move/feel-walls';
import { HeroBody } from '../../src/yard/bodies';
import { box, floor, Hands, yard } from '../move/hands';

// The main game draws the player's fighting body even outside combat.
// Exercise that path with a real controller and his sword drawn.
async function course(height: number, x: number, z: number, support: 'wall' | 'eave' | 'half' | 'slope' = 'wall') {
  const front = [box(0, height / 2, -8, 15, height / 2, 4)];
  if (support === 'slope') {
    front[0] = panelStop({ at: [0, height + .21, -4.6], yaw: 0, wide: 3, run: 1.2, drop: .42, depth: .09, floor: 'wood' });
  } else if (support !== 'wall') {
    front[0] = box(0, height / 2, -8.55, 15, height / 2, 4);
    front.push(box(0, height - .065, -4.32, 15, .065, .32));
    if (support === 'half') front.push(box(-.25, height / 2, -4.3, .25, height / 2, .3));
  }
  const place = await yard([floor(0), ...front]);
  const h = new Hands(place, { x, y: .03, z }), { hero } = h;
  const nav = new GridNav(place.phys, { min: { x: -12, y: -1, z: -10 }, max: { x: 12, y: 7, z: 6 } });
  const drawn = new HeroBody(new Fight({ place, hero, nav, level: 1, seed: 'on foot' }), 'npcPhone');
  const draw = (ticks = 1) => {
    drawn.st.armed = true;
    drawn.draw(M.tick * ticks, hero.pos);
    drawn.body.group.updateMatrixWorld(true);
  };
  draw();
  return { h, hero, drawn, tick(ticks = 1) { for (let i = 0; i < ticks; i++) h.tick(); draw(ticks); } };
}

it.each([1,2,3])('keeps the drawn jian this side of a wall through the stop and both turns (%i ticks)', async ticks => {
  for (const side of [-1,1]) {
    const { h, hero, drawn, tick } = await course(2.4,0,0);
    try {
      const grip = drawn.body.sockets.gripR, s = drawn.body.body.s;
      const point = new Vector3(), hand = new Vector3();
      let tip = Infinity, palm = Infinity;
      const go = (x: number, z: number, frames: number) => {
        h.stick(x,z);
        for (let i=0;i<frames;i+=ticks) {
          tick(ticks);
          point.set(0,(SWORD.blade+SWORD.guard)*s,0).applyMatrix4(grip.matrixWorld);
          hand.setFromMatrixPosition(grip.matrixWorld);
          tip = Math.min(tip,point.z);
          palm = Math.min(palm,hand.z);
        }
      };
      go(0,0,42);
      expect(point.y).toBeLessThan(hand.y);
      go(0,-1,82); go(0,0,36);
      // The player can still get their whole body up to the wall.
      // The fingers and the point used to pass through while turning.
      expect(hero.pos.z).toBeLessThan(-3.6);
      expect(point.y).toBeGreaterThan(hand.y+.48);
      go(side,0,60);
      expect(tip).toBeGreaterThan(-3.99);
      expect(palm).toBeGreaterThan(-3.99);
      go(0,1,65);
      expect(point.y).toBeLessThan(hand.y);
    } finally { h.place.phys.world.free(); }
  }
});

it.each([1,2,3])('turns his blade cleanly around a post between the shoulder probes (%i ticks)', async ticks => {
  // Shoulder range misses the near corner when turning out from behind
  // the brass scope. The hand AND tip can both be clear with the edge
  // through the post. Follow the entire blade as he steps off.
  const place = await yard([floor(0),box(0,.75,-.55,.2,.75,.2)]);
  try {
    const h = new Hands(place, { x:.15, y:.03, z:.1 }), { hero } = h;
    const nav = new GridNav(place.phys, { min:{ x:-12, y:-1, z:-10 }, max:{ x:12, y:7, z:6 } });
    const drawn = new HeroBody(new Fight({ place, hero, nav, level:1, seed:'at the scope' }), 'heroPhone');
    const palm = new Vector3(), axis = new Vector3();
    for (let i=-73;i<32;i+=ticks) {
      h.stick(i>0 ? -1 : 0,i<=-42 ? -1 : 0);
      for (let j=0;j<ticks;j++) h.tick();
      drawn.st.armed = true;
      drawn.draw(ticks*M.tick,hero.pos);
      const g = drawn.body.sockets.gripR;
      g.updateWorldMatrix(true,false);
      palm.setFromMatrixPosition(g.matrixWorld);
      axis.set(0,(SWORD.blade+SWORD.guard)*drawn.body.body.s,0).applyMatrix4(g.matrixWorld).sub(palm);
      const length = axis.length(); axis.normalize();
      const hit = place.phys.cast(palm.x,palm.y,palm.z,axis.x,axis.y,axis.z,length);
      expect(hit?.t,`tick ${i}`).toBeUndefined();
    }
    expect(hero.pos.x).toBeLessThan(-1.5);
  } finally { place.phys.world.free(); }
});

it.each([1,2,3])('holds his boots against a blocked rail until the first unblocked step (%i ticks)', async ticks => {
  const { h, hero, drawn, tick } = await course(1.05,0,-2);
  try {
    let calls = 0;
    const sound = new BodySounds(hero, { play() {}, loop() {} });
    const advance = () => {
      tick(ticks);
      sound.update(ticks*M.tick, drawn.body.anim.feet, () => ++calls);
    };
    h.stick(0,-1);
    for (let i=0; i<90; i+=ticks) advance();
    const z = hero.pos.z;
    calls = 0;
    for (let i=0; i<120; i+=ticks) advance();
    expect(hero.pos.z).toBeCloseTo(z,3);
    // The controller retains some speed so that a glance can turn into
    // a slide. It entered this case at 0.52 m/s for over two seconds.
    expect(Math.abs(hero.vel.z)).toBeGreaterThan(.4);
    expect(calls).toBe(0);
    expect(drawn.st.vel.z).toBe(0);
    h.stick(1,0);
    advance();
    expect(drawn.st.vel.x).toBeGreaterThan(.4);
    for (let i=0; i<45; i+=ticks) advance();
    expect(calls).toBeGreaterThan(0);
  } finally { h.place.phys.world.free(); }
});

it.each(['wall', 'eave', 'half'] as const)('hangs from the actual support beneath a %s, one boot at a time', async support => {
  const { h, hero, drawn, tick } = await course(3, 0, -3.6, support);
  try {
    const lip = findLip(h.place.phys, { x: 0, y: 1, z: -3.6 }, 0, -1, 1, 2.2, .55)!;
    hero.reviveOn(lip, 100);
    const b = drawn.body;
    const toe = (side: 'L' | 'R') => b.bones[b.rig.id[`toe${side}`]].matrixWorld.elements;
    const depth = (side: 'L' | 'R') => toe(side)[14] - lip.z;
    const swing: number[] = [];
    for (let i = 0; i < 100; i++) {
      tick();
      if (i < 16) continue;
      swing.push(depth('R'));
      for (const grip of [b.sockets.gripL, b.sockets.gripR]) {
        const [, y, z] = grip.matrixWorld.elements.slice(12);
        expect(Math.hypot(z - lip.z, y - lip.y)).toBeLessThan(.072);
      }
    }
    expect(hero.st).toBe('hang');
    for (const side of ['L', 'R'] as const) {
      const free = support === 'eave' || support === 'half' && side === 'R';
      if (free) expect(depth(side)).toBeGreaterThan(.12);
      else expect(depth(side)).toBeGreaterThan(0);
      if (!free) expect(depth(side)).toBeLessThan(.05);
    }
    if (support === 'eave') {
      const range = (a: number[]) => Math.max(...a) - Math.min(...a);
      expect(range(swing.slice(0, 30))).toBeGreaterThan(.09);
      expect(range(swing.slice(-20))).toBeLessThan(.045);
      expect(b.bones[b.rig.id.hips].matrixWorld.elements[14] - lip.z).toBeLessThan(.25);
    }
  } finally { h.place.phys.world.free(); }
});

it('passes the real ledge and progress through the pull-up, freeing both hands and then recovering the blade', async () => {
  const { h, hero, drawn, tick } = await course(3, 0, -3.6);
  const lip = findLip(h.place.phys, { x: 0, y: 1, z: -3.6 }, 0, -1, 1, 2.2, .55)!;
  expect(lip.stand).toBeTruthy();
  hero.reviveOn(lip, 100);
  for (let i = 0; i < 30; i++) tick();
  expect(hero.st).toBe('hang');
  expect(drawn.st.lip).toMatchObject({ x: lip.x, y: lip.y, z: lip.z, over: 0 });
  expect(drawn.body.anim.swordInHand).toBe(false);
  for (const grip of [drawn.body.sockets.gripL, drawn.body.sockets.gripR]) {
    const [, y, z] = grip.matrixWorld.elements.slice(12);
    expect(Math.hypot(z - lip.z, y - lip.y)).toBeLessThan(.072);
  }
  h.stick(0, -1);
  let seen = 0;
  for (let i = 0; i < 90; i++) {
    tick();
    if (hero.st !== 'mantle') continue;
    expect(drawn.st.lip?.over).toBeCloseTo(hero.over);
    expect(drawn.body.anim.swordInHand).toBe(false);
    seen++;
  }
  expect(seen).toBeGreaterThan(12);
  expect(drawn.st.lip).toBeNull();
  expect(drawn.body.anim.swordInHand).toBe(true);
});

it.each([1, 2])('loads the grips and keeps purchase until a boot takes over at %i ticks per frame', async ticks => {
  const { h, hero, drawn, tick } = await course(3, 0, -3.6);
  try {
    const lip = findLip(h.place.phys, { x: 0, y: 1, z: -3.6 }, 0, -1, 1, 2.2, .55)!;
    hero.reviveOn(lip, 100);
    for (let j = 0; j < 46; j += ticks) tick(ticks);
    const b = drawn.body, grip = b.sockets.gripR, hips = b.bones[b.rig.id.hips];
    const ft = (side: 'L' | 'R') => b.bones[b.rig.id[`toe${side}`]].matrixWorld.elements;
    let peak = 0, first = 0, unsupported = 0, samples = 0, previous = hips.matrixWorld.elements[13];
    let support = 0, topDepth = Infinity, brace = 0;
    const footAt = ft('L')[13];
    h.stick(0, -1);
    for (let j = 0; j < 52; j += ticks) {
      tick(ticks);
      if (hero.st !== 'mantle') continue;
      const [, y, z] = grip.matrixWorld.elements.slice(12);
      const top = hips.matrixWorld.elements[13], speed = (top - previous) / (M.tick * ticks);
      previous = top;
      const L = ft('L'), R = ft('R');
      const hold = Math.hypot(y - lip.y, z - lip.z);
      const plant = [L, R].some(a => Math.abs(a[13] - lip.y - .04) < .075 && a[14] < lip.z - .04);
      if (hero.over < .2 && Math.abs(L[13] - footAt) < .018 && L[14] < lip.z + .065) brace += ticks;
      if (R[14] < lip.z - .08) {
        topDepth = Math.min(topDepth, R[13] - lip.y);
        if (R[13] < lip.y + .08) support += ticks;
      }
      if (!plant && hold > .11) unsupported += ticks;
      if (hero.over < .11) first = Math.max(first, speed);
      peak = Math.max(peak, speed);
      samples += ticks;
    }
    const detail = JSON.stringify({ peak, first, unsupported, samples, support, topDepth, brace });
    expect(samples, detail).toBeGreaterThan(18);
    expect(first, detail).toBeLessThan(4.5);
    expect(peak, detail).toBeLessThan(8.5);
    expect(unsupported, detail).toBeLessThan(2);
    expect(brace, detail).toBeGreaterThanOrEqual(4);
    expect(support, detail).toBeGreaterThanOrEqual(9);
    expect(topDepth, detail).toBeGreaterThan(.035);
  } finally { h.place.phys.world.free(); }
});

it.each([1, 2])('loads a short running mount before the lead boot takes over at %i ticks per frame', async ticks => {
  const { h, hero, drawn, tick } = await course(2.48, 0, 0, 'slope');
  try {
    h.stick(0, -1);
    for (let j = 0; j < 60 && hero.pos.z > -2.78; j++) tick();
    h.pad.press('jump');
    for (let j = 0; j < 7; j++) tick();
    h.pad.release('jump');
    const b = drawn.body, hips = b.bones[b.rig.id.hips];
    const toe = b.bones[b.rig.id.toeR];
    let last = hips.matrixWorld.elements[13], peak = 0, loads = 0, miss = 0, boot = 0;
    let start = 0, elapsed = 0;
    for (let j = 0; j < 48; j += ticks) {
      tick(ticks);
      const top = hips.matrixWorld.elements[13], speed = (top - last) / (ticks * M.tick);
      last = top;
      if (hero.st !== 'mantle') continue;
      const lip = hero.lip!, k = hero.over;
      if (!elapsed) start = lip.y - hero.pos.y;
      const grip = Math.min(...[b.sockets.gripL, b.sockets.gripR].map(g => {
        const e = g.matrixWorld.elements;
        return Math.hypot(e[13] - lip.y, e[14] - lip.z);
      }));
      const [, y, z] = toe.matrixWorld.elements.slice(12), height = y - (2.48 + (-4 - z) * .35);
      const planted = z < -4.06 && height > .02 && height < .11;
      if (planted) boot += ticks;
      if (grip < .106) loads += ticks;
      else if (!planted && k >= .12 && k <= .82) miss += ticks;
      peak = Math.max(peak, speed);
      elapsed += ticks;
    }
    const info = JSON.stringify({ start, elapsed, peak, loads, miss, boot });
    expect(start, info).toBeLessThan(1.26);
    expect(start, info).toBeGreaterThan(.88);
    expect(elapsed, info).toBeLessThanOrEqual(24);
    expect(peak, info).toBeLessThan(7);
    expect(loads, info).toBeGreaterThanOrEqual(6);
    expect(boot, info).toBeGreaterThanOrEqual(5);
    expect(miss, info).toBeLessThanOrEqual(2);
  } finally { h.place.phys.world.free(); }
});

it.each([1, 2])('plants on the actual inclined surface beyond the grip at %i ticks per frame', async ticks => {
  const { h, hero, drawn, tick } = await course(3, 0, -3.6, 'slope');
  try {
    const lip = findLip(h.place.phys, { x: 0, y: 1, z: -3.6 }, 0, -1, 1, 2.2, .55)!;
    hero.reviveOn(lip, 100);
    for (let j = 0; j < 46; j += ticks) tick(ticks);
    const b = drawn.body, toe = b.bones[b.rig.id.toeR], gaps = [];
    h.stick(0, -1);
    for (let j = 0; j < 52; j += ticks) {
      tick(ticks);
      const [, y, z] = toe.matrixWorld.elements.slice(12);
      if (hero.st !== 'mantle' || z > -4.09) continue;
      // The panel rises by .42 in 1.2 m. Measure after solving the bones.
      gaps.push(y - (3 + (-4 - z) * .35));
    }
    const info = JSON.stringify(gaps.map(g => Math.round(1000 * g)));
    expect(Math.min(...gaps), info).toBeGreaterThan(.03);
    expect(gaps.filter(g => g < .084).length * ticks, info).toBeGreaterThanOrEqual(8);
  } finally { h.place.phys.world.free(); }
});

it.each([-1, 1])('locks each palm to a patch of the ledge as he traverses in direction %i', async side => {
  const { h, hero, drawn, tick } = await course(3, 0, -3.6);
  try {
    const lip = findLip(h.place.phys, { x: 0, y: 1, z: -3.6 }, 0, -1, 1, 2.2, .55)!;
    hero.reviveOn(lip, 100);
    for (let i = 0; i < 30; i++) tick();
    const { gripL, gripR } = drawn.body.sockets;
    const read = (grip: typeof gripL) => grip.matrixWorld.elements.slice(12);
    const hands = [gripL, gripR].map(grip => ({ grip, prev: read(grip)[0]!, locked: 0, best: 0 }));
    h.stick(side, 0);
    for (let i = 0; i < 82; i++) {
      tick();
      for (const a of hands) {
        const [x, y, z] = read(a.grip);
        a.locked = Math.abs(x - a.prev) < .005 && Math.hypot(y - lip.y, z - lip.z) < .06 ? a.locked + 1 : 0;
        a.best = Math.max(a.best, a.locked);
        a.prev = x;
      }
    }
    expect(side * hero.pos.x).toBeGreaterThan(1.8);
    for (const a of hands) expect(a.best).toBeGreaterThan(9);
    h.stick(0, 0);
    for (let i = 0; i < 30; i++) tick();
    for (const a of hands) {
      const [x, y, z] = read(a.grip);
      expect(Math.abs(x - hero.pos.x)).toBeCloseTo(.23, 1);
      expect(Math.hypot(y - lip.y, z - lip.z)).toBeLessThan(.05);
    }
  } finally { h.place.phys.world.free(); }
});

it.each([-1, 1])('runs along a wall with the correct shoulder toward it (%i)', async side => {
  const { h, hero, drawn, tick } = await course(15, -8 * side, -3.4);
  h.stick(side, -.4); h.pad.press('sprint');
  for (let i = 0; i < 60; i++) tick();
  h.pad.press('jump');
  let seen = 0;
  for (let i = 0; i < 55; i++) {
    tick();
    if (hero.st !== 'wallrun') continue;
    // Along +x the north wall is on his left, along -x it is on his right.
    expect(drawn.st.wall).toMatchObject({ side, up: false });
    expect(drawn.body.anim.swordInHand).toBe(false);
    seen++;
  }
  expect(seen).toBeGreaterThan(25);
});

it.each([-1, 1])('springing off the wall keeps the chosen direction, side %i', async side => {
  const { h, hero, tick } = await course(15, -8 * side, -3.4);
  try {
    h.stick(side, -.4); h.pad.press('sprint'); h.run(1);
    h.pad.press('jump');
    expect(h.run(.8, () => hero.st === 'wallrun')).toBe(true);
    h.pad.release('jump'); h.run(.2);
    expect(hero.wall?.side).toBe(side);
    h.pad.press('jump');
    tick();
    expect(hero.st).toBe('move');
    expect(h.saw('leap')).toBe(true);
    expect(side * hero.vel.x).toBeGreaterThan(5);
    expect(hero.vel.z).toBeGreaterThan(2);
    expect(hero.vel.y).toBeGreaterThan(3);
  } finally { h.place.phys.world.free(); }
});

it('uses both sides to run straight up a wall', async () => {
  const { h, hero, drawn, tick } = await course(10, 0, 2);
  h.stick(0, -1);
  for (let i = 0; i < 75 && hero.pos.z > -1.5; i++) tick();
  h.pad.press('jump');
  let seen = 0;
  for (let i = 0; i < 40; i++) {
    tick();
    if (hero.st !== 'wallrun') continue;
    expect(drawn.st.wall).toMatchObject({ side: 0, up: true });
    expect(drawn.body.anim.swordInHand).toBe(false);
    seen++;
  }
  expect(seen).toBeGreaterThan(12);
});

it.each([[0, 1], [0, 2], [-1, 1], [1, 1], [-1, 2], [1, 2]])('plants both boots on wall %i even when drawing every %i ticks', async (side, ticks) => {
  const { h, hero, drawn, tick } = await course(15, -8 * side, side ? -3.4 : 2);
  try {
    if (side) {
      h.stick(side, -.4); h.pad.press('sprint');
      for (let i = 0; i < 60; i += ticks) tick(ticks);
    } else {
      h.stick(0, -1);
      for (let i = 0; i < 75 && hero.pos.z > -1.5; i += ticks) tick(ticks);
    }
    h.pad.press('jump');
    const { body } = drawn;
    const boots = (['toeL', 'toeR'] as const).map(id => ({
      bone: body.bones[body.rig.id[id]], last: [0, 0, 0], still: 0, best: 0, gap: Infinity, lands: Infinity,
    }));
    let seen = 0;
    for (let i = 0; i < 80; i += ticks) {
      tick(ticks);
      if (hero.st !== 'wallrun') continue;
      seen += ticks;
      for (const a of boots) {
        const [x, y, z] = a.bone.matrixWorld.elements.slice(12);
        const d = Math.hypot(x - a.last[0]!, y - a.last[1]!, z - a.last[2]!);
        a.last = [x, y, z];
        if (z + 4 < .085) a.lands = Math.min(a.lands, seen);
        if (seen < 8) continue; // blending in from the jump
        // The ball joint lies inside the boot. There is about 6 cm of
        // leather and sole between this joint and the contact patch.
        a.gap = Math.min(a.gap, z + 4);
        a.still = z + 4 < .095 && d < .018 * ticks ? a.still + ticks : 0;
        a.best = Math.max(a.best, a.still);
      }
    }
    const got = JSON.stringify(boots.map(b => [b.best, b.gap, b.lands]));
    // The boot beside the wall must take weight before he has gone a
    // metre along it. A short run often ends before the other foot lands.
    const first = side ? boots[side > 0 ? 0 : 1].lands : Math.min(boots[0].lands, boots[1].lands);
    expect(first, got).toBeLessThanOrEqual(7);
    for (const a of boots) {
      expect(a.best, got).toBeGreaterThanOrEqual(4);
      expect(a.gap, got).toBeGreaterThan(.025);
    }
  } finally { h.place.phys.world.free(); }
});
