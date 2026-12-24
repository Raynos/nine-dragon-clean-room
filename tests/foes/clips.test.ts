// Every foe's own clip (src/foes/clips) on a real body, a tick at a time, with the hero's own ruler (tests/hero/clip-check.ts):
// what lands is on the man when the fight says so, nothing goes through the floor, a foot that stands stays, no joint jumps.
// And three things a foe's clip has to do that the hero's need not: he is in his wind-up early enough to be read, he holds
// it still, and nobody would take it for the way he stands; then it is his hips that carry the blow, not his arm.
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { BLOWS, type Blow } from '../../src/hero/anim/blows';
import type { BodyParams } from '../../src/hero/params';
import { GANG, type GangRole } from '../../src/hero/gang';
import { M } from '../../src/metrics';
import { clockOf, FOE_BLOWS, FOE_CLIPS, HELD, strideOf, THEIRS } from '../../src/foes/clips';
import { thingOf } from '../../src/foes/clips/things';
import { OWN } from '../../src/foes/kinds';
import { aimOf, jumps, lowest, offMan, Stand, type Frame } from '../hero/clip-check';

Object.assign(BLOWS, FOE_BLOWS);
const RADIUS = 0.4;
/** how long what he holds is, from the fist (m; less than 0: out of the bottom of it); and what lands, where that is not it */
const HELD_LONG: Readonly<Record<string, number>> = { cleaver: 0.42, baton: 0.56, sergeant: 0.94, shield: 0.56, grenade: 0.08, docker: 0.08, runner: 0.08, shek: 0.08, lo: 0.845, yeung: 0.85, tsui: 0.82, mak: 0.32, sung: 0.55, lin: 0.19, sze: 0.2, yiu: 1, fok: 1.12, siu: 0.4, student: 0.8, senior: 0.8, dashsword: 0.8, knives: -0.28, hookman: 0.42, torch: 0.08, dropper: 0.24, slinger: 0.08, tollgun: 0.75, rifle: 0.62, marksman: 0.95, spear: 1.55, yip: 1.55, lampbreaker: 1.35, toll_club: -0.35, rifle_butt: -0.3, spear_shaft: -0.72, yip_shaft: -0.72, 'pui bar': 0.5, 'pui axe': 0.6, 'pui hook': 1.5, 'pui nozzle': 0.28 };
/** 'aim': nothing of his touches the man; it has to point at him */
const LANDS: Readonly<Record<string, 'left' | 'none' | 'aim'>> = { hook_throw: 'none', winch_left: 'none', winch_right: 'none', winch_haul: 'none', winch_irons: 'none', tsui_sham: 'none', mak_poke: 'left', tsui_oak: 'none', tsui_balsa: 'none', toll_shot: 'aim', yiu_brake: 'none', yiu_butt: 'none', yiu_weight: 'none', chow_left: 'left', chow_right: 'none', chow_elbow_l: 'none', chow_elbow_r: 'none', chow_drop: 'none', fok_stave: 'aim', fok_sweep: 'none', fok_glare: 'none', siu_fall: 'none', dropper_drop: 'none', sze_ankles: 'none', sze_head: 'none', sze_knife: 'left', shek_high: 'none', shek_low: 'none', shek_shoulder: 'none', rifle_burst: 'aim', marksman_shot: 'aim', torch_flame: 'aim', pole_lamp: 'none', docker_heave: 'left', shield_shove: 'left', docker_charge: 'none', grenade_lob: 'none', grenade_feet: 'none', runner_whistle: 'none', slinger_bolts: 'none', torch_shove: 'left' };
/** Mrs Yiu goes at one speed, as her lift does: she holds nothing still before it, and her hips are on their way from the first. And Chow is behind a curtain till she comes down, and Siu high up on a post */
const EVEN: ReadonlySet<string> = new Set(['yiu_hook', 'yiu_brake', 'chow_drop', 'siu_fall', 'dropper_drop']);
/** what a man 20 m off is read by; his legs are already stepping in */
const READ = ['hips', 'chest', 'head', 'foreL', 'handL', 'foreR', 'handR'] as const;
const SMALL = GANG.runner[1], BIG = GANG.red_pole[0], STOUT = GANG.cleaver_boy[2];

interface Move { kind: string; id: string; clip: string; wind: number; recover: number; reach: number; lunge: number }
const MOVES: Move[] = Object.entries(FOE_CLIPS).flatMap(([kind, c]) => [...Object.entries(c.blows), ...Object.entries(c.again ?? {})].map(([id, clip]) => {
  const a = (OWN[kind]?.attacks ?? THEIRS[kind])?.find((x) => x.id === id);
  if (!a) throw new Error(`${kind} has no blow called ${id}`);
  return { kind, id, clip, wind: a.wind, recover: a.recover, reach: a.reach, lunge: a.lunge ?? 0 };
}));

/** plays one move from rest, with the step in the fight gives it, and says what is wrong with it; nothing is a pass */
function faults(m: Move, body: GangRole, name = m.clip): string[] {
  const s = new Stand(body.params as Partial<BodyParams>, body.seed, HELD_LONG[`${m.kind} ${m.id}`] ?? HELD_LONG[m.clip] ?? HELD_LONG[m.kind]), scale = s.hero.body.s, end = m.wind + 0.16 + Math.max(0.3, m.recover);
  s.st.stance = FOE_CLIPS[m.kind].rest;
  // his left hand on a shaft: how far the wrist is bent (degrees), and how far the ends of his fingers are from it (m). His shield: how far fingers and knees come through it (m)
  const { hero } = s, bones = hero.bones, at3 = (i: number) => new Vector3().setFromMatrixPosition(bones[i].matrixWorld), id = hero.rig.id;
  const slab = m.kind === 'shield' ? thingOf('shield', hero) : null, through: { u: number; m: number; what: string }[] = [], wrist: { u: number; bent: number; open: number }[] = [];
  const hands = (u: number) => {
    if (slab) {
      slab.follow!(u); hero.group.updateMatrixWorld(true);
      const plate = hero.group.children[hero.group.children.length - 1], back = plate.matrixWorld.clone().invert();
      for (const [what, i, thick] of [['fingers', hero.rig.finger('L', 2, 1), 0.02], ['left knee', id.shinL, 0.06], ['right knee', id.shinR, 0.06]] as const) {
        const p = at3(i).applyMatrix4(back); if (Math.abs(p.x) < 0.28 * scale && Math.abs(p.y) < 0.49 * scale) through.push({ u, m: p.z + thick * scale, what });
      }
    }
    const h = at3(id.handL), hilt = new Vector3().setFromMatrixPosition(hero.sockets.gripR.matrixWorld), dir = new Vector3(0, 1, 0).transformDirection(hero.sockets.gripR.matrixWorld);
    const off = (p: Vector3) => p.sub(hilt).addScaledVector(dir, -p.dot(dir)).length(), tip = at3(hero.rig.finger('L', 2, hero.rig.fullFingers ? 2 : 1));
    wrist.push({ u, bent: at3(hero.rig.finger('L', 2, 0)).sub(h).angleTo(h.clone().sub(at3(id.foreL))) * (180 / Math.PI), open: off(tip) / scale });
  };
  s.rest(1.2);
  const from = s.frames.length - 3, feet = s.hero.anim.feet, down = { L: true, R: true }, seen: { t: number; u: number; f: Frame }[] = [];
  const lifts: string[] = [];
  const watch = () => { for (const sd of ['L', 'R'] as const) { if (down[sd] && !feet[sd].planted) lifts.push(`${sd} ${(seen.at(-1)?.u ?? 0).toFixed(2)}`); down[sd] = feet[sd].planted; } };
  for (let i = 1; i * M.tick < end + 1e-6; i++) {
    const t = i * M.tick, u = clockOf(t, m.wind, m.recover);
    s.st.pos.z = m.lunge * strideOf(m.lunge, m.wind - t, m.wind);
    s.st.clip = { name: name as never, u };
    seen.push({ t, u, f: s.tick() }); hands(u); watch();
  }
  s.st.clip = null;
  for (let i = 0; i < 40; i++) { s.tick(); watch(); }
  const own = s.frames.slice(from), at = (u: number) => seen.find((x) => x.u >= u - 1e-6)!.f, hit = at(1), rest = s.frames[from], out: string[] = [];
  const lands = LANDS[m.clip], gap = RADIUS + m.reach * 0.55;
  if (!lands) {
    const off = offMan(hit, gap), aim = Math.abs(aimOf(hit)), round = Math.max(...seen.filter((x) => x.u > 0.9 && x.u < 2).map((x) => Math.abs(aimOf(x.f))));
    if (off > RADIUS + 0.25) out.push(`the blade is ${off.toFixed(2)} m from the man at the hit`);
    if (aim > 20) out.push(`the point is ${aim.toFixed(0)} degrees off him at the hit`);
    if (round > 135) out.push(`the strike goes round the back, ${round.toFixed(0)} degrees`);
  } else if (lands === 'left') {
    const h = hit.joints.handL, off = Math.hypot(h.x, h.z - gap);
    if (off > RADIUS + 0.25) out.push(`the hand is ${off.toFixed(2)} m from the man at the hit`);
  }
  if (lands === 'aim') {
    const d = hit.tip.clone().sub(hit.hilt), off = Math.max(Math.abs(Math.atan2(d.x, d.z)), Math.abs(Math.atan2(d.y, Math.hypot(d.x, d.z)))) * (180 / Math.PI);
    if (off > 12) out.push(`it points ${off.toFixed(0)} degrees past him at the hit`);
  }
  const both = FOE_BLOWS[name]?.both;
  if (both !== undefined) {
    // (from his wrist to the shaft, wherever along it: a long one slides through his hand)
    // (whoever stands with one hand on it takes hold with the other as he begins)
    const from2 = FOE_BLOWS[FOE_CLIPS[m.kind].rest].both === undefined ? 0.2 : 0, offs = seen.filter((x) => x.u >= from2 && x.u < 3 - from2).map((x) => { const d = x.f.tip.clone().sub(x.f.hilt).multiplyScalar(Math.sign(HELD_LONG[m.clip] ?? 1)).normalize(), to = x.f.joints.handL.clone().sub(x.f.hilt), k = to.dot(d); return { u: x.u, off: to.addScaledVector(d, -(both < 0 ? both * scale : Math.min(both * scale + 0.03, Math.max(0.1, k)))).length() / scale }; }), worst = offs.reduce((p, q) => (q.off > p.off ? q : p));
    if (worst.off > 0.16) out.push(`his left hand comes ${worst.off.toFixed(2)} m off it at ${worst.u.toFixed(2)}`);
  }
  if (both !== undefined) {
    const held = wrist.filter((x) => x.u >= 0.25 && x.u < 2.75), bent = held.reduce((a, b) => (b.bent > a.bent ? b : a)), open = held.reduce((a, b) => (b.open > a.open ? b : a));
    if (bent.bent > 80) out.push(`his left wrist is bent ${bent.bent.toFixed(0)} degrees at ${bent.u.toFixed(2)}`);
    if (open.open > 0.13) out.push(`the fingers of his left hand are ${open.open.toFixed(2)} m off what he holds at ${open.u.toFixed(2)}`);
  }
  const worst = through.reduce((a, b) => (b.m > a.m ? b : a), { u: 0, m: 0, what: '' });
  if (worst.m > 0) out.push(`his ${worst.what} come ${worst.m.toFixed(2)} m through his shield at ${worst.u.toFixed(2)}`);
  const low = lowest(own), sole = Math.min(...own.map((f) => f.sole)), slide = Math.max(...own.map((f) => f.slide));
  if (low < 0) out.push(`what he holds is ${(-low).toFixed(2)} m under the floor`);
  if (sole < -0.02) out.push(`a sole is ${(-sole * 100).toFixed(1)} cm under the floor`);
  if (slide > 0.03) out.push(`a planted foot slides ${(slide * 100).toFixed(1)} cm`);
  if (lifts.length > Math.max(4, (FOE_BLOWS[name] ?? BLOWS[name as never] as Blow).steps.length)) out.push(`his feet leave the floor ${lifts.length} times: ${lifts.join(', ')}`);
  // (weight goes into a blow through the floor: from just before it lands until he steps back, both his feet are on it. A slow step back begun too early left one up for all of that)
  const back = Math.min(2.3, ...((FOE_BLOWS[name] ?? BLOWS[name as never] as Blow).steps.filter((x) => x.from > 1 && name !== 'wrong').map((x) => x.from)));
  const off = seen.filter((v) => v.u > 0.96 && v.u < Math.max(1.5, back)).map((v) => ({ u: v.u, m: Math.max(v.f.up.L, v.f.up.R) / scale })).sort((a, b) => b.m - a.m)[0];
  if (off.m > 0.05) out.push(`a foot is ${off.m.toFixed(2)} m over the floor at ${off.u.toFixed(2)}, in the middle of the blow`);
  for (const j of jumps(own)) out.push(`the ${j.joint} jumps ${j.m.toFixed(2)} m at tick ${j.tick - 2} of ${Math.round(m.wind / M.tick)}`);
  // ---- the warning
  const set = at(0.45), last = at(HELD - 0.01), most = (a: Frame, b: Frame) => Math.max(a.tip.distanceTo(b.tip), ...READ.map((n) => a.joints[n].distanceTo(b.joints[n]))) / scale;
  const unlike = most(set, rest), creep = Math.max(...READ.filter((n) => !(m.kind === 'runner' && n.endsWith('L')) && !(m.kind === 'slinger' && n.endsWith('R'))).map((n) => set.joints[n].distanceTo(last.joints[n]))) / scale;
  // (the marksman is down behind his rifle from the first: what is seen of his shot is the light on you)
  if (unlike < 0.3 && m.kind !== 'marksman') out.push(`his wind-up is ${unlike.toFixed(2)} m from the way he stands: nobody sees it`);
  // (the runner's other arm waves and the slinger's strap goes round: they are meant to)
  if (creep > 0.16 && !EVEN.has(m.clip)) out.push(`he does not hold it: a joint goes ${creep.toFixed(2)} m`);
  if (!lands || lands === 'left') {
    const drive = (new Vector3().copy(hit.joints.hips).z - (EVEN.has(m.clip) ? set : last).joints.hips.z) / scale;
    if (drive < 0.2) out.push(`his hips go ${drive.toFixed(2)} m with the blow: it is all arm`);
  }
  return out;
}

describe('the foes\' own clips', () => {
  for (const m of MOVES) it.each([['a stout man', STOUT], ['a small one', SMALL], ['a very big one', BIG]] as const)(`${m.kind}, ${m.id}${m.clip === FOE_CLIPS[m.kind].blows[m.id] ? '' : ' again'}: %s`, (_, who) => {
    expect(faults(m, who)).toEqual([]);
  });
});

describe('what this has to catch', () => {
  const chop = MOVES.find((m) => m.clip === 'cleaver_chop')!, good: Blow = FOE_BLOWS.cleaver_chop;
  const wrong = (b: Blow): string => { (BLOWS as Record<string, Blow>).wrong = b; return faults(chop, STOUT, 'wrong').join('; '); };
  it('a chop with the arm alone', () => { expect(wrong({ ...good, keys: good.keys.map((k) => ({ ...k, hips: good.keys[0].hips })) })).toMatch(/all arm/); });
  it('a back foot on its slow way home in the middle of the blow (as 14 of these were)', () => {
    const steps: Blow['steps'] = [{ foot: 'L', from: 0.03, to: 0.4, at: [0.18, -0.26, 0.45], lift: 0.05, near: 0.24 }, { foot: 'R', from: 0.62, to: 0.94, at: [-0.15, 0.56, -0.05], lift: 0.1 }, { foot: 'L', from: 0.82, to: 2.2, at: 'home', lift: 0.05 }, { foot: 'R', from: 2.42, to: 2.85, at: 'home', lift: 0.07 }];
    expect(wrong({ ...good, steps })).toMatch(/over the floor/);
  });
  it('a wind-up nobody can see', () => { expect(wrong({ ...good, keys: good.keys.map((k) => (k.t > 0 && k.t < 0.9 ? { ...good.keys[0], t: k.t } : k)) })).toMatch(/nobody sees it/); });
  it('an arm that is still going back when it should be waiting', () => { expect(wrong({ ...good, keys: good.keys.filter((k) => k.t !== 0.45 && k.t !== 0.2) })).toMatch(/does not hold it/); });
  it('the hero\'s own cut, played at a foe\'s pace: his wind-up is not a warning', () => { expect(wrong(BLOWS.cut)).toMatch(/does not hold it/); });
});
