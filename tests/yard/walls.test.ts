import { expect, it } from 'vitest';
import { Fight } from '../../src/combat/fight';
import { GridNav } from '../../src/foes/nav';
import { M } from '../../src/metrics';
import { findLip } from '../../src/move/feel-walls';
import { HeroBody } from '../../src/yard/bodies';
import { box, floor, Hands, yard } from '../move/hands';

// The main game draws the player's fighting body even outside combat.
// Exercise that path with a real controller and his sword drawn.
async function course(height: number, x: number, z: number) {
  const place = await yard([floor(0), box(0, height / 2, -8, 15, height / 2, 4)]);
  const h = new Hands(place, { x, y: .03, z }), { hero } = h;
  const nav = new GridNav(place.phys, { min: { x: -12, y: -1, z: -10 }, max: { x: 12, y: 7, z: 6 } });
  const drawn = new HeroBody(new Fight({ place, hero, nav, level: 1, seed: 'on foot' }), 'npcPhone');
  const draw = () => {
    drawn.st.armed = true;
    drawn.draw(M.tick, hero.pos);
    drawn.body.group.updateMatrixWorld(true);
  };
  draw();
  return { h, hero, drawn, tick() { h.tick(); draw(); } };
}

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

it.each([-1, 1])('runs along a wall with the correct shoulder toward it (%i)', async side => {
  const { h, hero, drawn, tick } = await course(15, -8 * side, -3.4);
  h.stick(side, -.4); h.pad.press('sprint');
  for (let i = 0; i < 60; i++) tick();
  h.pad.press('jump');
  let seen = 0;
  for (let i = 0; i < 55; i++) {
    tick();
    if (hero.st !== 'wallrun') continue;
    expect(drawn.st.wall).toMatchObject({ side: hero.wall!.side, up: false });
    expect(drawn.body.anim.swordInHand).toBe(false);
    seen++;
  }
  expect(seen).toBeGreaterThan(25);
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
