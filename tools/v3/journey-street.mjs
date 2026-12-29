// Walk the city's main quest and use only what its interface offers. The input
// controllers in tests/one take over for a beat and give control back on the street.
import { presses, cornerOf, passed } from '../chain/rounds.mjs';
import { census } from './journey-render.mjs';

function inspect(n) {
  const o = window.one, q = o.visit.quests, id = 'm' + n;
  const pos = a => ({ x: a.x, y: a.y, z: a.z });
  const h = o.game.hero, p = o.playing, f = o.game.fight;
  const beats = o.visit.file.mine.live.get('beat')?.at;
  const main = o.mmo.quests.filter(x => x.kind === 'main');
  const goal = main.find(x => x.at), road = goal && o.mmo.road(goal.at);
  const after = f.foes.filter(x => x.alive && x.awake && !x.yielded && !x.gone &&
    Math.hypot(x.pos.x - h.pos.x, x.pos.z - h.pos.z) < 25 && Math.abs(x.pos.y - h.pos.y) < 4).length;
  return {
    ...pos(h.pos), grounded: h.grounded, st: h.st, beat: beats?.[id], amid: beats?.[id + ' amid'] === 'yes',
    on: !!q.on(id), step: q.step(id)?.id, done: q.done(id), after,
    roams: !!p?.roams, talks: !!o.words?.talking, asks: !!document.querySelector('.asks .talk-reply'),
    black: !!p?.black, veiled: !!o.veiled, down: !!h.dead || !f.fighter.alive || !!f.fighter.down,
    hp: Math.round(100 * f.fighter.hp / f.fighter.maxHp), fights: !!f.fighting,
    use: p?.use?.()?.word, area: o.mmo.area?.name,
    prompt: p?.prompt && { press: p.prompt.press, text: p.prompt.text, hold: p.prompt.hold },
    goal: goal && { id: goal.id, name: goal.name, says: goal.lines?.[0]?.text ?? '', at: pos(goal.at),
      to: pos(road?.at ?? goal.at), by: road?.name, long: road && Math.round(road.long) },
    mains: main.map(x => x.id + ' ' + (x.lines?.[0]?.text ?? '')),
  };
}

// Standing on a bench immediately over the next road point can put its
// horizontal distance inside walk()'s 35 cm stopping radius. Keep walking
// one ordinary pace along that bearing to step off, then read the arrow again.
export function stepOff(s, corner, still) {
  const dx = corner.x - s.x, dz = corner.z - s.z, d = Math.hypot(dx, dz);
  if (!s.grounded || still < 1200 || s.use || s.prompt || !(s.goal?.long > 6) ||
      d < .02 || d > .35 || s.y - corner.y < .65 || s.y - corner.y > 1.55) return null;
  return { x: s.x + dx / d, z: s.z + dz / d };
}

// Hook is offered under the iron. The arrow has already moved past
// the lip of the roof, outside the reach of an ordinary door press.
export function roofCue(s) {
  const q = s.goal?.to;
  if (!q || !s.grounded || !s.roams || s.down || s.black || s.veiled || s.use ||
      s.fights || s.prompt?.press !== 'grapple' || s.prompt.text !== 'Hook' || s.prompt.hold) return null;
  const dx = s.x - q.x, dz = s.z - q.z, rise = q.y - s.y, flat = Math.hypot(dx, dz);
  if (!(rise > 3 && flat < 10)) return null;
  return { yaw: Math.atan2(dx, dz), pitch: Math.min(1.26, Math.atan2(rise, Math.max(1, flat * .5))) };
}

export function matchesRoof(s, ring) {
  if (!roofCue(s) || !ring || ring.take) return false;
  const q = s.goal.to;
  return Math.abs(ring.y - q.y) < 2.5 && Math.hypot(ring.x - q.x, ring.z - q.z) < 5;
}

// The same bounded lens input as tools/zone/by-keys.mjs, in both axes.
async function aim(w, { yaw, pitch }) {
  for (let i = 0; i < 18; i++) {
    const turned = await w.p.evaluate(([y, p]) => {
      const cam = window.one.game.cam, delta = cam.yaw - y;
      const dx = Math.atan2(Math.sin(delta), Math.cos(delta)), dy = cam.pitch - p;
      if (Math.hypot(dx, dy) < .05) return true;
      const scale = .26 / Math.max(.26, Math.hypot(dx, dy));
      cam.turn(dx * scale, dy * scale);
      return false;
    }, [yaw, pitch]);
    if (turned) return true;
    await w.wait(75);
  }
  return false;
}

const far = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
const point = p => p && [p.x, p.y, p.z].map(x => +x.toFixed(1)).join(' ');
const key = async (w, code, hold) => {
  await w.p.keyboard.down(code);
  try { await w.wait(hold); } finally { await w.p.keyboard.up(code); }
};

async function travel(w) {
  await w.key('KeyM');
  await w.wait(500);
  if (!(await w.press('Travel:') || await w.press('By train:'))) {
    const buttons = await w.p.evaluate(() => [...document.querySelectorAll('button')]
      .filter(x => x.getClientRects().length).map(x => x.textContent.trim()).slice(0, 20));
    w.say('No trip offered on the map', JSON.stringify(buttons));
    await w.key('Escape');
    return false;
  }
  await w.wait(6000);
  return true;
}

export async function cross(w, n, module, ends, controller) {
  try {
    return await follow(w, n, module, ends, controller);
  } finally {
    const trace = await w.p.evaluate(() => ({ falls: window.hisFalls, waits: window.hisStands }));
    w.say('Through M' + n, JSON.stringify(trace));
  }
}

async function follow(w, n, module, ends, controller) {
  const state = () => w.p.evaluate(inspect, n);
  let recent, seen = 0, last, moved = Date.now(), changed = moved;
  let corner, prior = '', tried = 0, step = '', trips = 0, hooked = 0;
  while (performance.now() < ends) {
    await w.wait(100);
    const s = await state(), now = Date.now(), g = s.goal;
    if (s.done && !s.amid) return w.check('M' + n + ' done', true, point(s));
    const line = [s.step, s.beat, g?.id, g?.says, g?.by, s.area].join('/');
    if (recent !== line || now - seen > 10000) {
      w.say('M' + n, line, 'at', point(s), 'hp', s.hp, 'next', point(g?.to), g?.long, s.use ?? '');
      await census(w, n, line);
      recent = line; seen = now;
    }
    const here = [s.step, s.beat, g?.id, g?.says].join('/');
    if (here !== step) { step = here; changed = now; trips = 0; }
    if (!last || far(last, s) > 2.5) { last = s; moved = now; }
    if (now - moved > 38000 || now - changed > 360000) {
      return w.check('M' + n + ' street makes progress', false, JSON.stringify(s));
    }
    if (s.down || s.veiled || s.black) { await w.wait(500); continue; }
    // A counter can close a journal entry before the last conversation
    // ends. Stay with the conversation and wait for the room to let go.
    if (s.done && s.amid) {
      if (s.talks && !s.asks) await w.key('KeyE');
      await w.wait(500);
      continue;
    }
    if (!s.roams && (s.beat || s.on)) {
      if (!await controller(w, n, module, ends, q => q.done || (q.roams && !q.black))) return false;
      moved = changed = Date.now(); corner = null; prior = '';
      await w.wait(900);
      continue;
    }
    if (s.asks) { await key(w, 'Digit1', 900); continue; }
    if (s.talks) { await w.key('KeyE'); await w.wait(600); continue; }
    if (!s.roams) { await w.wait(500); continue; }
    if (s.after && s.fights) {
      const fight = await w.e.fight(42);
      w.say('Street fight', JSON.stringify({ won: fight.won, down: fight.down, blows: fight.blows }));
      corner = null;
      continue;
    }
    if (!g) { await w.wait(650); continue; }
    const lens = roofCue(s);
    if (lens && now - hooked > 4000) {
      hooked = now;
      await w.e.free();
      if (await aim(w, lens)) {
        await w.wait(200);
        const ring = await w.p.evaluate(() => {
          const a = window.one.game.hero.hook;
          return a && { x: a.x, y: a.y, z: a.z, take: !!a.take };
        });
        const at = await state();
        if (matchesRoof(at, ring)) {
          w.say('Hook under arrow', point(at), 'marked ring', point(ring));
          await w.key('KeyQ');
          await w.wait(2600);
          const landed = await state();
          w.say('After Hook', point(landed), landed.grounded ? 'grounded' : landed.st);
          if (landed.grounded && landed.roams) await aim(w, { yaw: lens.yaw, pitch: -.12 });
          corner = null;
        } else w.say('No matching hook', point(at), point(ring));
      }
      continue;
    }
    if (g.by === 'a travel stop' && far(s, g.to) < 3 && trips < 2) {
      trips++;
      if (await travel(w)) { corner = null; continue; }
    }
    const word = presses(s);
    if (word && (word !== prior || now - tried > 4000)) {
      w.say('Press', word, 'at', point(s));
      prior = word; tried = now;
      if (s.prompt?.hold) await key(w, 'KeyE', 1000 * s.prompt.hold + 400);
      else await w.key(({ jump: 'Space', grapple: 'KeyQ', attack: 'KeyC' })[s.use ? '' : s.prompt?.press] ?? 'KeyE');
      await w.wait(1500);
      continue;
    }
    corner = cornerOf(corner, s, g.to, g.id, now);
    const off = stepOff(s, corner, now - moved);
    if (off) w.say('Step off above arrow', point(s), 'towards', point(corner));
    const target = off ?? corner;
    await w.e.walk(target.x, target.z, .35, 4, { flat: true, until: async () => {
      const t = await state();
      if (passed(t, corner)) corner.past = true;
      return !t.roams || t.talks || t.down || t.black || t.done || (t.after && t.fights) ||
        !t.goal || far(t.goal.to, g.to) > .6 || !!roofCue(t) || ![null, prior].includes(presses(t, 2.5));
    } });
  }
  return w.check('M' + n + ' within time budget', false, JSON.stringify(await state()));
}
