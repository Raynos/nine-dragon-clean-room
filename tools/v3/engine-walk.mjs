// B11. Run with node tools/walk.mjs ../v3/engine-walk <built site>.
// Same save, travel stop and key timings as Engine Row. No contracts, healing or fights before the round.
import row from '../walks/engine-row.mjs';
import last from '../walks/engine-row-last.mjs';
import { round } from './engine-round.mjs';
export { save, as } from '../walks/engine-row.mjs';

export const touch = Boolean(process.env.ENGINE_TOUCH);
export const size = process.env.ENGINE_TOUCH === 'portrait' ? { width: 402, height: 874 } : undefined;
const approaches = [
  ['houses', -225, -145, Math.PI / 2],
  ['tea', -225.2, -158, Math.PI / 2],
  ['north', -226.6, -176, Math.PI / 2],
  ['rock', -234.6, -223.4, 1.9],
  ['hut', -232, -215.4, Math.PI / 2],
];
const feet = w => w.p.evaluate(() => {
  const { hero: h, fight } = window.one.game;
  return { ...h.pos, st: h.st, grounded: h.grounded, jumps: h.jumps, alive: fight.fighter.alive };
});

async function forward(w) {
  if (!touch) return w.p.keyboard.down('KeyW');
  const ring = await w.p.evaluate(() => {
    const b = document.querySelector('#touch .ring')?.getBoundingClientRect();
    return b?.width && [b.x + b.width / 2, b.y + b.height / 2];
  });
  if (!ring) throw Error('The movement stick is missing');
  await w.finger.down(1, ...ring);
  await w.finger.move(1, ring[0], ring[1] - 70);
}
const stop = w => touch ? w.finger.up(1) : w.p.keyboard.up('KeyW');

async function twice(w) {
  for (const [name, x, z, yaw] of approaches) {
    await w.put([x, 450.12, z], yaw, 500);
    const was = await feet(w);
    await forward(w);
    await w.wait(140);
    for (let k = 0; k < 2; k++) {
      if (touch) w.check('Jump is visible', await w.thumb('jump', 60));
      else await w.key('Space', 60);
      if (k === 0) await w.wait(350);
    }
    let low = was.y;
    for (let i = 0; i < 16; i++) {
      await w.wait(90);
      low = Math.min(low, (await feet(w)).y);
    }
    await stop(w);
    await w.wait(700);
    const now = await feet(w);
    w.check(`two jumps at the ${name}`, now.alive && now.grounded && now.jumps - was.jumps === 2 && Math.min(low, now.y) > 449.4,
      `${now.jumps - was.jumps} jumps, lowest ${low.toFixed(2)}, at ${now.x.toFixed(2)}, ${now.y.toFixed(2)}, ${now.z.toFixed(2)} ${now.st}`);
  }
}

async function street(w) {
  for (const dir of [1, -1]) {
    await w.put([-185, 400.22, -159 - dir * 1.5], dir === 1 ? w.SOUTH : w.NORTH, 1000);
    const before = await feet(w);
    await forward(w);
    await w.wait(550);
    await stop(w);
    await w.wait(450);
    const q = await feet(w);
    w.check('through the opening on foot', q.grounded && q.jumps === before.jumps && (q.z + 159) * dir > 1 && Math.abs(q.y - 400.1) < .25, w.text(await w.is()));
  }
}

// With the shared ways from the build. Cross twice, starting from the rock only once.
async function corners(w) {
  const shelf = { x: -204, y: 400.1, z: -168 }, rise = { x: -185.4, y: 400.18, z: -121 };
  await w.put(shelf, 1.1, 1500);
  const start = await feet(w);
  for (const end of [rise, shelf]) {
    const path = await w.p.evaluate(to => {
      const { hero, fight } = window.one.game;
      return fight.nav.path(hero.pos, to)?.map(({ x, y, z }) => ({ x, y, z }));
    }, end);
    if (!w.check('the loaded floors have a path', !!path?.length, JSON.stringify(path))) return;
    for (const p of path) {
      await w.e.walk(p.x, p.z, .3, 10, { flat: true });
      const q = await feet(w);
      if (!w.check('on the boards without jumping', q.alive && Math.hypot(q.x - p.x, q.z - p.z) < .65 &&
          Math.abs(q.y - p.y) < .5 && q.jumps === start.jumps, w.text(await w.is()))) return;
    }
    const q = await feet(w);
    w.check(end === rise ? 'at Wheel Makers' : 'back at the Last Stair', Math.hypot(q.x - end.x, q.z - end.z) < 1);
  }
}

async function roof(w) {
  for (const [id, x, y, side] of [['three', -209.5, 431, 1], ['seven', -189.5, 472, -1]]) {
    await w.put([x + 1.15 * side, y + .08, -144.2], side === 1 ? w.WEST : w.EAST, 250);
    const seen = new Set();
    for (let i = 0; i < 24; i++) {
      const got = await w.p.evaluate(([id, x, y, side]) => {
        const { fight: { phys }, rides } = window.one.game;
        const lift = rides.rides.find(r => r.spec.id === 'last-roof ' + id);
        const gate = phys.cast(x + .8 * side, y + .6, -144.2, -side, 0, 0, 1.3);
        const floor = phys.cast(x - side, y + .5, -144.2, 0, -1, 0, 1);
        return { exists: !!lift, at: lift?.at, gate: gate?.t, floor: floor?.t };
      }, [id, x, y, side]);
      const boarded = got.at === 1 && Math.abs(got.floor - .5) < .1;
      const guarded = got.at !== 1 && Math.abs(got.gate - .76) < .12;
      if (!got.exists || !(boarded || guarded)) {
        w.check('a shut gate or the lift board', false, JSON.stringify(got));
        break;
      }
      seen.add(boarded ? 'board' : 'gate');
      if (boarded) break;
      await w.wait(250);
    }
    w.check('the board reaches the upper floor', seen.has('board'), [...seen].join(' then '));
  }
}

export default [
  row[0],
  ['round', 70, round],
  ...(touch ? [] : [row.find(([name]) => name === 'leaps'), last.find(([name]) => name === 'rails')]),
  ['twice', 60, twice],
  ['street', 40, street],
  ...(touch ? [] : [['corners', 90, corners]]),
  ['roof', 60, roof],
];
