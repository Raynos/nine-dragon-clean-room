import { expect, it } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { Viewpoint } from '../../pages/one/viewpoint';
import { RULES } from '../../src/combat/data';
import { SWORD } from '../../src/hero/jian';
import { M } from '../../src/metrics';
import { HeroBody } from '../../src/yard/bodies';
import { box } from '../bot';
import { ring } from '../combat/ring';

/** Read the actual props after IK, animation blending and inertia. Damage
 * and stamina still use the independent 60 Hz combat clock. */
async function passage(width: number, stride: number, heavy = false, floor: 'wood' | 'metal' = 'metal', yaw = 0) {
  const walls = [-1,1].map(sign => {
    const offset = (width+.1)*sign;
    return { ...box(offset*Math.cos(yaw),52,-offset*Math.sin(yaw),.1,2,6), floor,
      rot:{ x:0, y:Math.sin(yaw/2), z:0, w:Math.cos(yaw/2) } };
  });
  const r = await ring({ level:5, boxes:walls });
  try {
    const b = new HeroBody(r.fight, stride===1 ? 'hero' : 'heroPhone');
    const length = (SWORD.guard+SWORD.blade)*b.body.body.s;
    const point = new Vector3(), palm = new Vector3(), prior = new Vector3();
    const impacts: number[] = [];
    const result = { knuckles:0, left:0, right:0, reach:0, speed:0, after:0, strikes:0, impacts };
    for (let i=-36; i<99; i++) {
      if (i===0 || (!heavy && (i===19 || i===39))) r.hand.tap(heavy ? 'heavy' : 'attack');
      r.tick();
      if ((i+1)%stride) continue;
      b.draw(M.tick*stride,r.hero.pos);
      const grip = b.body.sockets.gripR;
      grip.updateWorldMatrix(true,false);
      palm.setFromMatrixPosition(grip.matrixWorld).sub(b.body.group.position);
      point.set(0,length,0).applyMatrix4(grip.matrixWorld);
      const strikes = r.of('clang'), latest = strikes.at(-1);
      if (latest?.wall && r.fight.time-latest.t < .056) {
        const i = strikes.length-1;
        impacts[i] = Math.min(impacts[i] ?? Infinity, point.distanceTo(latest.wall.at));
      }
      point.sub(b.body.group.position);
      if (i>=0) {
        result.knuckles = Math.max(result.knuckles, Math.abs(palm.x));
        result.left = Math.max(result.left,-point.x);
        result.right = Math.max(result.right,point.x);
        result.reach = Math.max(result.reach,-point.z);
        result.speed = Math.max(result.speed,point.distanceTo(prior)/(M.tick*stride));
        if (i===15) result.after = -point.x;
      }
      prior.copy(point);
    }
    result.strikes = r.of('clang').length;
    return result;
  } finally { r.fight.phys.world.free(); }
}

it.each([1,2,3])('keeps both cuts and the thrust inside a narrow alley at %i ticks per picture', async stride => {
  const width = stride===2 ? M.bodyRadius+M.bodySkin : .85;
  const a = await passage(width,stride);
  expect(a.strikes).toBe(2);
  expect(a.knuckles).toBeLessThan(width-.035);
  expect(a.left).toBeLessThan(width);
  expect(a.right).toBeLessThan(width);
  expect(Math.min(a.left,a.right)).toBeGreaterThan(width-.12);
  expect(a.reach).toBeGreaterThan(1.6);
  expect(a.speed).toBeLessThan(72);
});

// A miss at the kiosk used to send splinters from a metre behind the
// blade on some 30 Hz runs. Stop at the very first picture carrying
// each event, including the unfavourable offsets of the combat clock.
it.each([
  [1,0,1.61,false], [2,1,.35,false], [3,2,.92,false], [3,1,1.35,true],
] as const)('shows the point on the fresh cut at %i ticks, offset %i', async (stride,offset,d,heavy) => {
  const r = await ring({ level:5, boxes:[{ ...box(0,52,-d-.1,6,2,.1), floor:'wood' }] });
  try {
    const b = new HeroBody(r.fight, stride===1 ? 'hero' : 'heroPhone');
    const length = (SWORD.guard+SWORD.blade)*b.body.body.s, grip = b.body.sockets.gripR;
    const tip = new Vector3(), prior = new Vector3();
    let strikes = 0, speed = 0;
    for (let i=-36; i<49; i++) {
      if (i===0 || (!heavy && i===19)) r.hand.tap(heavy ? 'heavy' : 'attack');
      r.tick();
      if ((i+offset)%stride) continue;
      b.draw(M.tick*stride,r.hero.pos);
      grip.updateWorldMatrix(true,false);
      tip.set(0,length,0).applyMatrix4(grip.matrixWorld);
      if (i>=0) speed = Math.max(speed,tip.distanceTo(prior)/(M.tick*stride));
      prior.copy(tip);
      const latest = r.of('clang')[strikes];
      if (!latest) continue;
      expect(latest.wall?.floor).toBe('wood');
      expect(tip.distanceTo(latest.wall!.at)).toBeLessThan(.03);
      strikes++;
    }
    expect(strikes).toBe(heavy ? 1 : 2);
    expect(speed).toBeLessThan(62);
  } finally { r.fight.phys.world.free(); }
});

// Eye-level cuts used to put both splinters above the top of a
// landscape phone. Check the actual first rendered blade and its ray.
it.each([[-.24,false],[.24,false],[-.24,true],[.24,true]] as const)('sets a close free cut under the eye at pitch %d, in a recess %s', async (pitch,recess) => {
  const boxes = [{ ...box(0,52,-.45,6,2,.1), floor:'wood' as const }];
  if (recess) for (const x of [-.79,.55]) boxes.push({ ...box(x,52,0,.1,2,1.2), floor:'wood' });
  const r = await ring({ level:5, boxes });
  try {
    r.fighter.eyeLevel = true; r.look.pitch = pitch;
    const b = new HeroBody(r.fight,'heroPhone');
    const length = (SWORD.guard+SWORD.blade)*b.body.body.s, grip = b.body.sockets.gripR;
    const tip = new Vector3();
    let strikes = 0;
    for (let i=-36; i<49; i++) {
      if (i===0 || i===19) r.hand.tap('attack');
      r.tick();
      if ((i+1)%2) continue;
      b.draw(M.tick*2,r.hero.pos);
      const cut = r.of('clang')[strikes]?.wall;
      if (!cut) continue;
      grip.updateWorldMatrix(true,false);
      tip.set(0,length,0).applyMatrix4(grip.matrixWorld);
      expect(tip.distanceTo(cut.at)).toBeLessThan(.03);
      const p = r.hero.pos;
      expect(Math.atan2(cut.at.y-p.y-RULES.eyeHeight,p.z-cut.at.z)).toBeCloseTo(pitch,2);
      expect(Math.abs(cut.at.x-p.x)).toBeLessThan(.06);
      strikes++;
    }
    expect(strikes).toBe(2);
  } finally { r.fight.phys.world.free(); }
});

it.each([false,true])('lets only the free steel clear a measured rim (post beside rail %s)', async post => {
  // Same heights and gap as the brass lookout and the west well rail.
  // A square cut here used to turn the tip down for one frame, missing
  // the chips and then snapping back over the bar at 94 m/s.
  const boxes = post ? [box(-.1,50.75,-.546,.2,.75,.2),box(.435,50.54,0,.085,.54,6)]
    : [{ ...box(0,50.55,-.43,6,.55,.08),rot:{ x:0, y:Math.sin(.022),z:0,w:Math.cos(.022) } }];
  const top = post ? 51.5 : 51.1;
  const r = await ring({ level:5, boxes });
  try {
    const b = new HeroBody(r.fight,post ? 'hero' : 'heroPhone');
    const grip = b.body.sockets.gripR, length = (SWORD.guard+SWORD.blade)*b.body.body.s;
    const hand = new Vector3(), tip = new Vector3(), axis = new Vector3(), prior = new Vector3();
    let strikes = 0, speed = 0;
    for (let i=-36;i<117;i++) {
      if (i===0 || i===19) r.hand.tap('attack');
      if (i===71) r.hand.tap('heavy');
      r.tick();
      b.draw(M.tick,r.hero.pos);
      grip.updateWorldMatrix(true,false);
      tip.set(0,length,0).applyMatrix4(grip.matrixWorld);
      if (i>=0) speed = Math.max(speed,tip.distanceTo(prior)/M.tick);
      prior.copy(tip);
      const hit = r.of('clang')[strikes]?.wall;
      if (!hit) continue;
      hand.setFromMatrixPosition(grip.matrixWorld);
      axis.subVectors(tip,hand).normalize();
      expect(hit.at.y).toBeCloseTo(top,1);
      expect(tip.y).toBeGreaterThan(top+.05);
      expect(r.fight.phys.cast(hand.x,hand.y,hand.z,axis.x,axis.y,axis.z,length)).toBeNull();
      const d = axis.dot(tip.copy(hit.at).sub(hand));
      expect(d).toBeGreaterThan(.12);
      expect(d).toBeLessThan(length-.05);
      expect(hand.addScaledVector(axis,d).distanceTo(hit.at)).toBeLessThan(.032);
      strikes++;
    }
    expect(strikes).toBe(3);
    expect(speed).toBeLessThan(68);
  } finally { r.fight.phys.world.free(); }
});

// Recreate the three contacts still visible around the well after the
// primary cut. A stall behind him, the edge of a guardrail on recovery,
// and his palm starting a turn inside the box of the brass telescope.
it.each([
  ['stall',1,0], ['rail',2,0], ['post',1,68], ['post',1,71],
] as const)('clears the %s through the whole return at %i ticks, turn %i', async (kind,stride,turn) => {
  const rail = box(.435,50.54,0,.085,.54,6);
  const boxes = turn ? [box(-.1,50.75,-.546,.2,.75,.2),rail]
    : kind==='stall' ? [box(-1.64,50.52,1.33,1,.52,1.5)] : [rail];
  const r = await ring({ level:5, boxes });
  try {
    const b = new HeroBody(r.fight,stride===1 ? 'hero' : 'heroPhone');
    const grip = b.body.sockets.gripR, length = (SWORD.guard+SWORD.blade)*b.body.body.s;
    const p = new Vector3(), tip = new Vector3(), axis = new Vector3(), prior = new Vector3();
    const bearing = turn ? undefined : Math.PI+(kind==='stall' ? .047 : -.024);
    let fastest = 0;
    for (let i=-36;i<92;i++) {
      if (turn && i===turn) r.hand.move.x = -1;
      if (i===0 || (!turn && i===19)) r.hand.tap(turn ? 'heavy' : 'attack');
      r.tick();
      if ((i+1)%stride) continue;
      b.draw(M.tick*stride,r.hero.pos,null,1,bearing);
      grip.updateWorldMatrix(true,false);
      p.setFromMatrixPosition(grip.matrixWorld);
      tip.set(0,length,0).applyMatrix4(grip.matrixWorld);
      axis.subVectors(tip,p).normalize();
      expect(r.fight.phys.cast(p.x,p.y,p.z,axis.x,axis.y,axis.z,length),`tick ${i}`).toBeNull();
      if (i>=0) fastest = Math.max(fastest,tip.distanceTo(prior)/(M.tick*stride));
      prior.copy(tip);
    }
    expect(fastest).toBeLessThan(turn ? 55 : 72);
    expect(r.of('swing').map(e=>e.move)).toEqual(turn ? ['draw cut'] : ['cut','back cut']);
    if (turn) expect(r.hero.pos.x).toBeLessThan(-.45);
  } finally { r.fight.phys.world.free(); }
});

it('slides a free guard past the brass sight at his elbow without sparking on it', async () => {
  const r = await ring({ level:5, boxes:[
    { ...box(.55,50.75,-.195,.2,.75,.2), floor:'metal' },
    { ...box(1.13,50.54,0,.08,.54,8), floor:'metal' },
  ] });
  try {
    const b = new HeroBody(r.fight,'heroPhone'), { body } = b;
    const len = (SWORD.guard+SWORD.blade)*body.body.s;
    const grip = new Vector3(), tip = new Vector3(), axis = new Vector3();
    const view = new Viewpoint();
    view.toggle();
    r.fighter.eyeLevel = view.begin('move',true,false);
    view.lens(null,{ eye:r.hero.pos, look:r.look, yaw:0, pitch:-.1, roll:0, fov:66, near:.1,
      heroShown:true, shakes:1 },r.hero.pos,M.tick,true,1.6);
    r.hand.move.x = 1;
    for (let i=-36; i<174; i++) {
      if (i===0 || i===19) r.hand.tap('attack');
      if (i===79) r.hand.tap('heavy');
      r.tick();
      b.draw(M.tick,r.hero.pos,null,1,view.bearing(r.hero.facing,r.fighter.act));
      const socket = body.sockets.gripR;
      socket.updateWorldMatrix(true,false);
      grip.setFromMatrixPosition(socket.matrixWorld);
      tip.set(0,len,0).applyMatrix4(socket.matrixWorld);
      axis.subVectors(tip,grip).normalize();
      expect(r.fight.phys.cast(grip.x,grip.y,grip.z,axis.x,axis.y,axis.z,len),`tick ${i}`).toBeNull();
    }
    expect(r.of('swing').map(e=>e.move)).toEqual(['cut','back cut','draw cut']);
    expect(r.of('clang')).toHaveLength(0);
  } finally { r.fight.phys.world.free(); }
});

it('lifts the point on the draw and holds it clear until the return to guard', async () => {
  const a = await passage(.47,3,true);
  expect(a.strikes).toBe(1);
  expect(a.knuckles).toBeLessThan(.43);
  expect(a.left).toBeLessThan(.47);
  expect(a.right).toBeLessThan(.47);
  expect(a.reach).toBeGreaterThan(1.72);
});

it('the same cut springs farther off sheet steel than off a wooden board', async () => {
  const steel = await passage(.85,1), plank = await passage(.85,1,false,'wood');
  expect(steel.left).toBeCloseTo(plank.left,3);
  expect(steel.after).toBeLessThan(plank.after-.07);
});

it('each mark on a long wall lands within a hand of the actual swept point', async () => {
  const { impacts } = await passage(.85,1);
  impacts.push(...(await passage(.85,1,true)).impacts);
  expect(impacts).toHaveLength(3);
  expect(Math.max(...impacts), impacts.join(' ')).toBeLessThan(.135);
});

it.each([-.075,.075])('keeps marks at the blade when he enters the alley at %d rad', async angle => {
  // Four degrees off square at the market stall sent the splinters
  // back to his hip, almost a metre from any part of the live blade.
  const { impacts } = await passage(.54,2,false,'wood',angle);
  expect(impacts).toHaveLength(2);
  expect(Math.max(...impacts),impacts.join(' ')).toBeLessThan(.24);
});

// The long thrust used to put even the shoulder and planted boot through
// the kiosk, despite the physics correctly stopping his body a step short.
it.each([
  [1,.35,.35,false], [2,.95,Infinity,true], [3,1.5,.85,false],
] as const)('steps into a dead end without putting either arm, boot or the blade through it (%i ticks)', async (stride,distance,width,heavy) => {
  const walls = [box(0,52,-distance-.1,5,2,.1)];
  if (Number.isFinite(width)) for (const s of [-1,1]) walls.push(box(s*(width+.1),52,0,.1,2,6));
  const r = await ring({ level:5, boxes:walls });
  try {
    const b = new HeroBody(r.fight, stride===1 ? 'hero' : 'heroPhone');
    const { body } = b, length = (SWORD.guard+SWORD.blade)*body.body.s;
    const v = new Vector3(), prior = new Vector3(), seen = new Set<string>();
    let point=Infinity, flesh=Infinity, side=Infinity, fastest=0;
    for (let i=-36; i<99; i++) {
      if (i===0 || (!heavy && (i===19 || i===39))) r.hand.tap(heavy ? 'heavy' : 'attack');
      r.tick();
      if ((i+1)%stride) continue;
      b.draw(M.tick*stride,r.hero.pos);
      body.group.updateMatrixWorld(true);
      if (r.fighter.act) seen.add(r.fighter.act.move.id);
      const grip = body.sockets.gripR.matrixWorld;
      v.set(0,length,0).applyMatrix4(grip);
      if (i>=0) {
        point = Math.min(point,distance+v.z,width-Math.abs(v.x));
        fastest = Math.max(fastest,v.distanceTo(prior)/(M.tick*stride));
      }
      prior.copy(v);
      if (i<0) continue;
      for (const name of ['head','armL','armR','foreL','foreR','handL','handR','footL','footR'] as const) {
        v.setFromMatrixPosition(body.bones[body.rig.id[name]].matrixWorld);
        flesh = Math.min(flesh,distance+v.z);
        side = Math.min(side,width-Math.abs(v.x));
      }
      v.setFromMatrixPosition(grip);
      flesh = Math.min(flesh,distance+v.z);
      side = Math.min(side,width-Math.abs(v.x));
    }
    expect([...seen]).toEqual(heavy ? ['draw cut'] : ['cut','back cut','thrust']);
    expect(point).toBeGreaterThan(0);
    expect(point).toBeLessThan(.05);
    expect(Math.min(flesh,side)).toBeGreaterThan(.03);
    expect(fastest).toBeLessThan(72);
  } finally { r.fight.phys.world.free(); }
});

it.each([0,-.73,1.38])('lets a high draw pass over a rail and checks the falling edge against it at %d rad', async angle => {
  const x = Math.sin(angle), z = Math.cos(angle), d = angle===1.38 ? .59 : .35;
  const rail = { ...box(-x*(d+.07),50.55,-z*(d+.07),6,.55,.07),
    rot:{ x:0, y:Math.sin(angle/2), z:0, w:Math.cos(angle/2) }, floor:'metal' as const };
  const r = await ring({ level:5, boxes:[rail] });
  try {
    const b = new HeroBody(r.fight, 'heroPhone');
    const palm = new Vector3(), point = new Vector3(), axis = new Vector3();
    let past = 0;
    const stride = angle ? 2 : 1;
    for (let i=-36;i<120;i++) {
      if (i===0) r.hand.tap('heavy');
      r.tick();
      if ((i+1)%stride) continue;
      b.draw(M.tick*stride,r.hero.pos);
      if (i<0) continue;
      const grip = b.body.sockets.gripR;
      grip.updateWorldMatrix(true,false);
      palm.setFromMatrixPosition(grip.matrixWorld);
      point.set(0,(SWORD.guard+SWORD.blade)*b.body.body.s,0).applyMatrix4(grip.matrixWorld);
      axis.subVectors(point,palm);
      const length = axis.length(); axis.normalize();
      const through = r.fight.phys.cast(palm.x,palm.y,palm.z,axis.x,axis.y,axis.z,length);
      expect(through?.t,`tick ${i}`).toBeUndefined();
      if (point.y>51.3) past = Math.max(past,-point.x*x-point.z*z-d);
    }
    if (!angle) expect(past).toBeGreaterThan(.4);
  } finally { r.fight.phys.world.free(); }
});
