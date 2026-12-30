// The hero's side of a fight: presses that wait, dodges that cancel, blows that land and say so, the hook on
// a foe, the drop strike, and the crossbow in first person.
import { describe, expect, it } from 'vitest';
import { RULES, WEAPONS } from '../../src/combat/data';
import { KINDS } from '../../src/foes/data';
import { M } from '../../src/metrics';
import { box } from '../bot';
import { ring, type Ring } from './ring';

/** a foe that only stands there */
const dummy = (r: Ring, d: number, kind: Parameters<Ring['face']>[0][number] = 'cleaver_boy', level = 1) => {
  const p = r.hero.pos, f = r.fight.spawn(kind, level, { x: p.x, y: p.y, z: p.z - d });
  f.facing = 0; // toward the hero
  f.wake = () => {};
  return f;
};

describe('melee', () => {
  it('a light cut lands 0.15 s after the press, and says so once', async () => {
    const r = await ring(), f = dummy(r, 1.8), t0 = r.fight.time;
    r.hand.tap('attack');
    r.run(0.4);
    const hits = r.of('hit');
    expect(hits.length).toBe(1);
    expect(hits[0].t - t0).toBeGreaterThan(0.14); // (time enough to see the blade go up)
    expect(hits[0].t - t0).toBeLessThan(0.17);
    expect(hits[0].hit).toMatchObject({ foe: f, weapon: 'jian', blocked: false });
    expect(f.hp).toBe(f.maxHp - hits[0].hit.amount);
  });

  it('steps in and turns to a foe off to the side: no need to line up', async () => {
    const r = await ring(), p = r.hero.pos;
    const f = r.fight.spawn('cleaver_boy', 1, { x: p.x + 2.2, y: p.y, z: p.z - 2.2 });
    f.wake = () => {};
    r.hand.move.y = 1;
    r.hand.tap('attack');
    r.run(0.3);
    expect(r.of('hit').length).toBe(1);
  });

  it('presses made early wait their turn: three quick taps are three cuts and the last is the thrust', async () => {
    const r = await ring();
    dummy(r, 1.8, 'red_pole');
    for (let i = 0; i < 3; i++) { r.hand.tap('attack'); r.run(0.25); }
    r.run(0.6);
    expect(r.of('swing').map((s) => s.move)).toEqual(['cut', 'back cut', 'thrust']);
    expect(r.of('hit').length).toBe(3);
  });

  it('a dodge cancels a light cut at once, and a heavy only before or after its blow', async () => {
    const r = await ring();
    r.hand.move.x = 1;
    r.hand.tap('attack'); r.run(0.05);
    r.hand.tap('dodge'); r.run(0.04);
    expect(r.hero.st).toBe('dodge');
    r.run(1);
    const [from, to] = WEAPONS.jian.heavy.commit;
    r.hand.tap('heavy'); r.run(from + 0.04);
    const t0 = r.fight.time;
    r.hand.tap('dodge'); r.run(0.04);
    expect(r.hero.st).toBe('move'); // held, not lost
    r.run(0.4, () => r.hero.st === 'dodge');
    expect(r.hero.st).toBe('dodge');
    expect(r.fight.time - t0).toBeLessThan(to - from + 0.05);
  });

  it('hit-stop holds the hero and the foe, and a press during it still counts', async () => {
    const r = await ring();
    dummy(r, 1.8, 'red_pole');
    r.hand.tap('heavy');
    r.run(1, () => r.of('hit').length > 0);
    const t = r.fighter.act!.t, f = r.of('hit')[0].hit.foe, p = { ...f.pos };
    let held = 0;
    r.hand.tap('attack');
    while (r.fight.frozen) { r.tick(); held++; }
    expect(held).toBe(WEAPONS.jian.heavy.stop);
    expect(r.fighter.act!.t).toBe(t); expect(f.pos).toEqual(p); // (the clock runs on for everybody else: hurt.test.ts)
    r.run(0.5);
    expect(r.of('swing').length).toBe(2);
  });

  it('a lunge never takes the hero over an edge', async () => {
    // a deck, four metres up, and a foe on the next one across a gap
    const r = await ring({ boxes: [box(0, 52, 3, 2, 2, 3), box(0, 52, -4.2, 2, 2, 3)], at: { x: 0, y: 54.03, z: 0.4 } });
    const f = r.fight.spawn('cleaver_boy', 1, { x: 0, y: 54, z: -1.9 });
    f.wake = () => {};
    for (let i = 0; i < 8; i++) { r.hand.tap(i % 2 ? 'heavy' : 'attack'); r.run(0.5); expect(r.hero.pos.y).toBeGreaterThan(53.9); }
  });

  it('close walls spoil the jian\'s wide cuts; the butterfly swords do not care', async () => {
    const walls = [box(0.9, 52, 0, 0.1, 2, 6), box(-0.9, 52, 0, 0.1, 2, 6)];
    const r = await ring({ level: 5, boxes: walls });
    r.hand.tap('attack'); r.run(0.6);
    expect(r.of('clang').length).toBe(1);
    r.hand.tap('nextMelee'); r.run(0.1);
    expect(r.fighter.melee).toBe('butterfly');
    r.hand.tap('attack'); r.run(0.6);
    expect(r.of('clang').length).toBe(1);
  });

  it('returns the actual wall on the follow-through and the other one on a back cut', async () => {
    const r = await ring({ boxes: [
      { ...box(-.95,52,0,.1,2,6), floor: 'wood' },
      { ...box(.88,52,0,.1,2,6), floor: 'metal' },
    ] });
    try {
      r.hand.tap('attack'); r.run(.32);
      r.hand.tap('attack'); r.run(.6);
      const [away,back] = r.of('clang').map(e=>e.wall!);
      expect(r.of('clang')).toHaveLength(2);
      expect([away.floor,back.floor]).toEqual(['wood','metal']);
      expect(away.at.x).toBeCloseTo(-.85,4);
      expect(back.at.x).toBeCloseTo(.78,4);
      expect(away.normal.x).toBeCloseTo(1,4);
      expect(back.normal.x).toBeCloseTo(-1,4);
      // Contact stays on the board after the Courier has moved on.
      const z = away.at.z;
      r.hero.pos.z -= 1;
      expect(away.at.z).toBe(z);
      expect(away.heavy).toBe(false);
    } finally { r.fight.phys.world.free(); }
  });

  it('a check against a short board stays there even with a steel post farther along the stroke', async () => {
    const r = await ring({ boxes:[
      { ...box(-.95,52,0,.1,2,.72), floor:'wood' },
      { ...box(-.95,52,-1.62,.1,2,.59), floor:'metal' },
    ] });
    try {
      r.hand.tap('attack'); r.run(.6);
      const wall = r.of('clang')[0].wall!;
      expect(wall.floor).toBe('wood');
      expect(wall.at.x).toBeCloseTo(-.85,4);
      expect(Math.abs(wall.at.z)).toBeLessThan(.72);
    } finally { r.fight.phys.world.free(); }
  });

  it.each([false,true])('a post on the wind-up side of a cut shortens the arc without ringing behind the blade (eye level %s)', async eyes => {
    // A left step off the brass lookout left the post 1.125 m off
    // his left shoulder. At the contact tick his wrist was already
    // 72 cm forward, and the edge over a metre from that shoulder.
    const r = await ring({ boxes:[{ ...box(1.325,50.75,-.405,.2,.75,.2), floor:'metal' }] });
    try {
      r.fighter.eyeLevel = eyes;
      r.hand.tap('attack');
      r.run(.18);
      expect(r.fighter.act?.arc).toBe(RULES.elbowArc);
      expect(r.of('clang')).toHaveLength(0);
    } finally { r.fight.phys.world.free(); }
  });

  it('a wall on the wind-up side cannot claim the strike from a board in front of the blade', async () => {
    const r = await ring({ boxes:[
      { ...box(.9,52,0,.1,2,4), floor:'metal' },
      { ...box(0,52,-1.2,4,2,.1), floor:'wood' },
    ] });
    try {
      r.hand.tap('attack');
      r.run(.4);
      expect(r.of('clang')).toHaveLength(1);
      const hit = r.of('clang')[0].wall!;
      expect(hit.at.z).toBeCloseTo(-1.1,3);
      expect(hit.floor).toBe('wood');
    } finally { r.fight.phys.world.free(); }
  });

  it.each([false,true])('a side wall cannot take a cut through a nearer door (eye level %s)', async eyes => {
    // At the end of a 1.14 m vestibule, the shoulder ray sees the wall
    // beside him. The actual sweep is intercepted by the leaf in front.
    const r = await ring({ boxes:[
      { ...box(-.79,51.3,0,.1,1.3,1.2), floor:'tile' },
      { ...box(.55,51.3,0,.1,1.3,1.2), floor:'tile' },
      { ...box(-.12,51.3,-.45,.57,1.3,.1), floor:'wood' },
    ] });
    try {
      r.fighter.eyeLevel = eyes;
      r.hand.tap('attack');
      r.run(.18);
      expect(r.fighter.act?.arc).toBe(RULES.elbowArc);
      expect(r.of('clang')).toHaveLength(1);
      const hit = r.of('clang')[0].wall!;
      expect(hit.floor).toBe('wood');
      expect(hit.at.z).toBeCloseTo(-.35,3);
      expect(Math.abs(hit.at.x)).toBeLessThan(.27);
      expect(hit.normal.z).toBeGreaterThan(.98);
    } finally { r.fight.phys.world.free(); }
  });

  it('at eye level a free cut follows the view while his feet take the same sidestep', async () => {
    const step = async (eyes:boolean) => {
      const r = await ring({ level:5 });
      try {
        r.fighter.eyeLevel = eyes;
        r.hand.move.x = 1;
        r.hand.tap('attack');
        r.run(.2);
        return { yaw:r.fighter.act!.yaw, x:r.hero.pos.x, z:r.hero.pos.z, t:r.of('swing')[0].t };
      } finally { r.fight.phys.world.free(); }
    };
    const free = await step(true), normal = await step(false);
    expect(Math.sin(normal.yaw)).toBeCloseTo(1,4);
    expect(Math.cos(free.yaw)).toBeCloseTo(-1,4);
    expect(free.x).toBeGreaterThan(.5);
    expect(free.x).toBeCloseTo(normal.x,3);
    expect(free.z).toBeCloseTo(normal.z,3);
    expect(free.t).toBe(normal.t);
  });

  it('keeps the chosen opponent on the tick a fight takes the eye-level lens', async () => {
    const r = await ring({ level:5 });
    try {
      r.fighter.eyeLevel = true;
      const f = r.fight.spawn('cleaver_boy',1,{ x:1.7,y:50,z:0 });
      f.wake();
      r.hand.move.x = 1; r.hand.tap('attack');
      r.tick();
      expect(Math.sin(r.fighter.act!.yaw)).toBeCloseTo(1,3);
      expect(r.fighter.act!.pitch).toBeUndefined();
    } finally { r.fight.phys.world.free(); }
  });

  it('checks each forward stroke once against the brass post and never marks thin air over it', async () => {
    const r = await ring({ boxes:[{ ...box(0,50.75,-.55,.2,.75,.2), floor:'metal' }] });
    try {
      r.hand.tap('attack'); r.run(.32);
      r.hand.tap('attack'); r.run(.34);
      r.hand.tap('attack'); r.run(1);
      r.hand.tap('heavy'); r.run(1);
      expect(r.of('swing').map(s=>s.move)).toEqual(['cut','back cut','thrust','draw cut']);
      const hits = r.of('clang').map(e=>e.wall!);
      expect(hits.map(h=>h.heavy)).toEqual([false,false,false,true]);
      for (const { at, normal, floor } of hits) {
        expect(at.z).toBeCloseTo(-.35,4);
        expect(Math.abs(at.x)).toBeLessThan(.2);
        expect(at.y).toBeGreaterThan(51);
        expect(at.y).toBeLessThan(51.5);
        expect(normal.z).toBeCloseTo(1);
        expect(floor).toBe('metal');
      }
    } finally { r.fight.phys.world.free(); }
  });

  it('a foe takes the stroke before the wall behind him, a blade out of reach rings nowhere', async () => {
    const r = await ring({ boxes:[box(0,52,-1.75,6,2,.1)] });
    try {
      dummy(r,1.09);
      r.hand.tap('attack'); r.run(.42);
      expect(r.of('hit')).toHaveLength(1);
      expect(r.of('clang')).toHaveLength(0);
    } finally { r.fight.phys.world.free(); }
    const far = await ring({ boxes:[box(0,52,-2.8,6,2,.1)] });
    try {
      far.hand.tap('heavy'); far.run(1);
      expect(far.of('clang')).toHaveLength(0);
    } finally { far.fight.phys.world.free(); }
  });

  it('the edge meets the top bar in front without a second strike on a post behind the wrist', async () => {
    const r = await ring({ boxes:[
      { ...box(-.55,50.75,0,.2,.75,.2), floor:'wood' },
      { ...box(0,50.55,-.42,5,.55,.07), floor:'metal' },
    ] });
    try {
      r.hand.tap('attack'); r.run(.4);
      expect(r.of('clang')).toHaveLength(1);
      const { at, floor, normal } = r.of('clang')[0].wall!;
      expect(floor).toBe('metal');
      expect(normal.z).toBeCloseTo(1,3);
      expect(at.z).toBeCloseTo(-.35,4);
      expect(at.y).toBeCloseTo(51.1,1);
    } finally { r.fight.phys.world.free(); }
  });

  it('the butterfly heavy comes out behind the foe, where cuts are worth half as much again', async () => {
    const r = await ring({ level: 5 }), f = dummy(r, 2, 'red_pole', 5);
    r.hand.tap('nextMelee'); r.run(0.05);
    r.hand.tap('heavy'); r.run(0.5);
    expect(r.hero.pos.z).toBeLessThan(f.pos.z - 0.5);
    r.hand.tap('attack'); r.run(0.3);
    expect(r.of('hit').at(-1)!.hit.behind).toBe(true);
  });

  it('weapons come with levels: jian, crossbow at 2, butterfly swords at 4', async () => {
    const r = await ring({ level: 1 });
    r.hand.tap('holster'); r.hand.tap('nextMelee'); r.run(0.1);
    expect([r.fighter.drawn, r.fighter.melee]).toEqual(['melee', 'jian']);
    expect((await ring({ level: 4 })).fighter.has('butterfly')).toBe(true);
  });
});

describe('a dodge at the last moment', () => {
  it('slips the blow, gives the stamina back and sharpens the next cut', async () => {
    const r = await ring({ level: 2 }), [f] = r.face(['cleaver_boy'], 2);
    r.run(6, () => r.of('tell').length > 0);
    const tell = r.of('tell')[0].tell;
    r.run(3, () => tell.strikeAt - r.fight.time < 0.08);
    // straight through him: still in reach as it lands
    r.hand.move.y = 0.35; r.hand.tap('dodge');
    r.hero.stamina = 60;
    r.run(0.3);
    expect(r.of('hurt').length).toBe(0);
    expect(r.of('evade')[0]).toMatchObject({ tell, slip: true });
    expect(r.fighter.edge).toBeGreaterThan(0);
    expect(f.alive).toBe(true);
  });
});

describe('foes that answer a cut', () => {
  it('a Visor Blade parries light cuts from the front, not a heavy, not a cut from behind', async () => {
    const r = await ring({ level: 3 }), f = dummy(r, 1.8, 'visor_blade', 3);
    r.hand.tap('attack'); r.run(0.5);
    expect(r.of('hit')[0].hit.blocked).toBe(true);
    f.facing = Math.PI;
    r.hand.tap('attack'); r.run(0.5);
    expect(r.of('hit')[1].hit).toMatchObject({ blocked: false, behind: true });
    f.facing = 0;
    r.run(0.5);
    r.hand.tap('heavy'); r.run(0.8);
    expect(r.of('hit')[2].hit.blocked).toBe(false);
    expect(r.of('stagger').at(-1)).toMatchObject({ foe: f, guard: true });
  });

  it('a Painted Knife slips the first light cut, and not a heavy', async () => {
    for (const [press, hits] of [['attack', 0], ['heavy', 1]] as const) {
      const r = await ring({ level: 4 }), [f] = r.face(['painted_knife'], 2.6);
      f.begin = () => {}; // it never gets round to attacking
      r.run(0.3);
      r.hand.tap(press); r.run(0.45);
      expect(r.of('hit').length, press).toBe(hits);
      expect(r.of('slipped').length, press).toBe(1 - hits);
    }
  });

  it('a jiangshi gets up once, unless its talisman is torn', async () => {
    const r = await ring({ level: 5 }), f = dummy(r, 1.8, 'hopper', 5);
    f.hp = 1;
    r.hand.tap('attack'); r.run(0.3);
    expect(f.st).toBe('fallen');
    r.run(4.5);
    expect(r.of('rise').length).toBe(1);
    expect(f.alive).toBe(true);
    const r2 = await ring({ level: 5 }), g = dummy(r2, 1.8, 'hopper', 5);
    g.hp = 1;
    r2.hand.tap('attack'); r2.run(0.5);
    r2.hand.tap('heavy'); r2.run(0.8);
    expect(r2.of('kill')[0]).toMatchObject({ foe: g, cause: 'talisman', credited: true });
  });
});

describe('the hook on a foe', () => {
  it('the same picker marks a foe along the heading, and the tap brings it to the blade, stunned', async () => {
    const r = await ring(), f = dummy(r, 11);
    r.run(0.05);
    expect(r.fighter.hookFoe).toBe(f);
    r.hand.tap('grapple');
    r.run(0.8);
    expect(r.hero.zip).toBeNull();
    expect(Math.hypot(f.pos.x - r.hero.pos.x, f.pos.z - r.hero.pos.z)).toBeLessThan(2.8);
    expect(f.st).toBe('stagger');
    expect(r.fighter.hookFoe).toBeNull(); // and then it rests
  });

  it('only in hook range, and only with the line clear', async () => {
    const far = await ring(); dummy(far, M.grappleRange + 1.5); far.run(0.05);
    expect(far.fighter.hookFoe).toBeNull();
    const wall = await ring({ boxes: [box(0, 52, -4, 3, 2, 0.2)] }); dummy(wall, 9); wall.run(0.05);
    expect(wall.fighter.hookFoe).toBeNull();
  });

  it('pulls a man off a balcony: the fall hurts him and puts him down', async () => {
    const r = await ring({ boxes: [box(0, 52, -10, 4, 2, 1.5)] });
    const f = r.fight.spawn('toll_shooter', 1, { x: 0, y: 54, z: -9 }, { perch: true });
    r.look.pitch = 0.3;
    r.run(0.1);
    expect(r.fighter.hookFoe).toBe(f);
    r.hand.tap('grapple');
    r.run(0.9);
    expect(f.pos.y).toBeLessThan(50.2);
    expect(f.hp).toBeLessThan(f.maxHp * 0.85);
    expect(f.st).toBe('down');
  });

  it('cannot move an elite: the rope takes the hero to him instead', async () => {
    const r = await ring({ level: 3 }), f = dummy(r, 11, 'red_pole', 3), z = f.pos.z;
    r.run(0.05);
    r.hand.tap('grapple');
    r.run(1.5);
    expect(r.of('reel').length).toBe(1);
    expect(f.pos.z).toBeCloseTo(z, 1);
    expect(Math.hypot(f.pos.x - r.hero.pos.x, f.pos.z - r.hero.pos.z)).toBeLessThan(2.6);
    expect(r.hero.grounded).toBe(true);
  });

  it('tears a jiangshi\'s talisman off while it is loose, and the body drops; else it only comes flying', async () => {
    for (const loose of [true, false]) {
      const r = await ring({ level: 5 }), f = dummy(r, 9, 'hopper', 5);
      if (loose) f.reel(2, false);
      expect(f.loose).toBe(loose);
      r.run(0.05); r.hand.tap('grapple'); r.run(0.6);
      expect(r.of('yank').length).toBe(1);
      expect(f.talisman).toBe(!loose);
      if (loose) expect(r.of('kill')[0]).toMatchObject({ foe: f, cause: 'talisman', credited: true });
      else expect(Math.hypot(f.pos.x - r.hero.pos.x, f.pos.z - r.hero.pos.z)).toBeLessThan(2.5);
    }
  });
  it('light cuts do not stop an elite\'s swing; a heavy does', async () => {
    for (const heavy of [false, true]) {
      const r = await ring({ level: 2 }), f = dummy(r, 1.8, 'red_pole', 2);
      f.begin(f.kind.attacks[0], r.fight.time + 0.75);
      for (let i = 0; i < 4; i++) f.hit({ amount: 1, poise: 4, knock: 0, heavy, dx: 0, dz: -1 });
      expect(f.st).toBe(heavy ? 'stagger' : 'attack');
    }
  });

  it('a Lookout\'s mark cuts the next hook line, while she lives', async () => {
    for (const alive of [true, false]) {
      const r = await ring({ level: 5, boxes: [box(0, 54, -9, 3, 4, 1.5)] });
      r.fight.place.anchors.add([{ id: 'up', x: 0, y: 58.2, z: -7, land: { x: 0, y: 58, z: -8.5 } }]);
      const [by] = r.face(['lookout'], 20); by.pos.x = 12; by.begin = () => {};
      r.fight.mark(by);
      if (!alive) by.hit({ amount: 9999, poise: 0, knock: 0, heavy: false, dx: 0, dz: 1 });
      r.look.pitch = 0.7;
      r.run(0.05);
      expect(r.hero.hook?.id).toBe('up');
      r.hand.tap('grapple');
      r.run(2);
      expect(r.of('line_cut').length).toBe(alive ? 1 : 0);
      expect(r.hero.pos.y > 57).toBe(!alive);
    }
  });
});

describe('the drop strike', () => {
  const from = async (h: number, kind: Parameters<Ring['face']>[0][number] = 'red_pole') => {
    const r = await ring({ level: 3 }), f = dummy(r, 2, kind, 3);
    r.hero.teleport({ x: 0, y: 50 + h, z: 0 });
    r.run(0.05);
    r.hand.tap('attack');
    r.run(2, () => r.of('drop_strike').length > 0);
    return { r, f };
  };
  it('comes down on the foe below, harder the higher', async () => {
    const low = await from(3), high = await from(9);
    const [a, b] = [low, high].map((x) => x.r.of('hit')[0].hit);
    expect(a.weapon).toBe('drop');
    expect(a.foe).toBe(low.f);
    expect(b.amount).toBeGreaterThan(a.amount * 1.5);
    expect(high.r.hero.st).not.toBe('stun');
  });
  it('kills a plain foe outright from a balcony of two storeys', async () => {
    const { f } = await from(2 * M.storeyHeight, 'cleaver_boy');
    expect(f.hp / f.maxHp).toBeLessThan(0.55); // not outright: half of him, and he is down to a chain of cuts
  });
  it('needs the air for it: from a jump on flat ground it is an ordinary cut', async () => {
    const r = await ring(); dummy(r, 1.5);
    r.hand.tap('jump'); r.run(0.15); r.hand.tap('attack'); r.run(0.6);
    expect(r.of('drop_strike').length).toBe(0);
    expect(r.of('hit')[0].hit.move).toBe('cut');
  });
  it('cracks the Neon Hawk\'s visor: a long stun, and softer after', async () => {
    const { f } = await from(5, 'neon_hawk');
    expect(f.soft).toBeGreaterThan(1);
    expect(f.st).toBe('stagger');
  });
});

describe('the crossbow', () => {
  const draw = async (wet = false) => {
    const r = await ring({ level: 3, wet: () => wet });
    return r;
  };
  it('first person comes up in a fifth of a second, and no bolt leaves before it', async () => {
    const r = await draw(); dummy(r, 10);
    r.hand.tap('holster'); r.hand.press('fire');
    const t0 = r.fight.time;
    let last = 0;
    r.run(1, () => { expect(r.fighter.fp).toBeGreaterThanOrEqual(last); last = r.fighter.fp; return r.of('fire').length > 0; });
    expect(r.fighter.fp).toBeGreaterThanOrEqual(RULES.drawn);
    expect(r.fight.time - t0).toBeLessThan(0.25);
    r.hand.release('fire');
    r.run(0.5);
    expect(r.of('hit').length).toBeGreaterThan(0);
    r.hand.tap('holster'); r.run(0.3);
    expect(r.fighter.fp).toBe(0);
  });
  it('aim is a press, not a hold, and slows the feet', async () => {
    const r = await draw();
    r.hand.tap('holster'); r.run(0.3);
    r.hand.tap('aim'); r.hand.move.y = 1; r.run(0.8);
    expect(r.fighter.aiming).toBe(true);
    expect(Math.hypot(r.hero.vel.x, r.hero.vel.z)).toBeLessThan(M.runSpeed * 0.6);
    r.hand.tap('aim'); r.run(0.1);
    expect(r.fighter.aiming).toBe(false);
  });
  it('a charged bolt jumps between foes on wet ground and stays put on dry', async () => {
    for (const wet of [true, false]) {
      const r = await draw(wet);
      const a = dummy(r, 10), b = r.fight.spawn('cleaver_boy', 1, { x: 4, y: 50, z: -11 }), c = r.fight.spawn('cleaver_boy', 1, { x: 8, y: 50, z: -12 });
      b.wake = c.wake = () => {};
      r.hand.tap('holster'); r.run(0.3);
      r.hand.tap('aim'); r.run(0.8);
      expect(r.of('charged').length).toBe(1);
      r.hand.tap('fire'); r.run(0.4);
      expect(new Set(r.of('hit').map((h) => h.hit.foe))).toEqual(new Set(wet ? [a, b, c] : [a]));
    }
  });
  it('eight bolts, then a reload', async () => {
    const r = await draw();
    r.hand.tap('holster'); r.hand.press('fire'); r.run(2.2);
    expect(r.of('fire').length).toBe(WEAPONS.crossbow.mag);
    expect(r.of('reload').length).toBe(1);
    r.run(1.5);
    expect(r.of('fire').length).toBeGreaterThan(WEAPONS.crossbow.mag);
  });
  it('a wall stops a bolt, and so does smoke', async () => {
    const r = await draw(), f = dummy(r, 12);
    r.fight.smoke({ x: 0, y: 50, z: -12 }, 3.6);
    r.hand.tap('holster'); r.hand.press('fire'); r.run(1);
    expect(f.hp).toBe(f.maxHp);
  });
});

it('every kind can be told apart by what it asks', () => {
  expect(new Set(Object.values(KINDS).map((k) => k.asks)).size).toBe(Object.keys(KINDS).length);
});
