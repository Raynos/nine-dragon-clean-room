// Ahead of them all, with the lamp: two forks where the flame says which way, thieves on the pipes, men who put the lamp out; Yun and Fei on a rope; and then the
// shaft, a rope at each of its four rings, and the first twenty-eight who come down. The rules of flame, forks, rings and climbers are the drains' (src/drains).
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import { FloorShade } from '../../crowd/floor-shade';
import { CrowdView } from '../../crowd/view';
import { HER, nightDye, nightRoster } from '../../crowd/wardrobe';
import type { Vec } from '../../core/hook';
import { Air } from '../../drains/air';
import { closedOf } from '../../drains/closed';
import { DrainGame } from '../../drains/game';
import { BOTTOM, RINGS, SHAFT, TOP } from '../../drains/ground';
import { fieldOf, type Lamp as Lit, type Perch } from '../../foes/field';
import type { Foe } from '../../foes/foe';
import { OWN, send } from '../../foes/kinds';
import { emptyHands } from '../../hero/anim/pose';
import { Ears } from '../../kit/ears';
import { EarsView } from '../../kit/ears-view';
import { seat } from '../../kit/people';
import { FEI } from '../fei';
import { flat, once, shot } from '../m2/talks';
import { YUN } from '../m3/yun-look';
import { headed, Standing } from '../standing';
import { type Above, ABOVE, GRATING } from '../../drains/above';
import { front, type Runner } from './crowd';
import { MRS_AU } from './people';
import { IRONS, type Irons, leads, PERCHES, SHELVES } from '../../drains/look';
import { carried } from './flame';
import { among, voice } from './queue';
import { as } from '../../zone/stories/as';
import { RUNGS_THERE } from './rooms';
import { V } from './river';
import { stillMen } from '../../zone/stories/beats';

const EAST = Math.PI / 2, /** s: so long one sees them come down the shaft */ WATCHES = 24;
/** from where the lamp breakers come, and when; and how near he is when a dropper on her pipe or a slinger on his sees him (m) */
export const THIEVES = { dark: [V(28, TOP, 51), V(30, TOP, 50.2), V(31.5, TOP, 51.8)], wakes: 14.6, near: 3.4, sees: 11, slings: 15 } as const;

/** the drains' game in this place, and all that is drawn of it; made as the place opens */
export const drained = once((game: Game) => {
  const place = closedOf(game), { city } = place, /* (the rungs he takes hold of are the city's) */ hero = as(game.hero as unknown as Game, { climbDown: () => { city.hero.climbDown(RUNGS_THERE); } }) as unknown as Game['hero'], rules = new DrainGame(hero, (at, facing) => game.put({ at, facing })), irons = game.scene.getObjectByName(IRONS)!.userData.irons as Irons, c = carried(game); c.rules = false; c.lamp = rules.lamp; place.glows.push(() => irons.glow);
  const hands = { held: (b: string) => game.hand.isHeld(b as never), hit: (b: string, early: number) => game.hand.consume(b as never, early) }; let view: CrowdView | null = null, made = false, clock = 0; const others = new Set<() => Iterable<Parameters<CrowdView['draw']>[3] extends Iterable<infer L> ? L : never>>();
  const edges = document.createElement('div'); edges.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 52%,transparent 18%,rgba(3,4,6,.72) 52%,#020304 82%)'; document.body.append(edges);
  const seen: Extra = {
    tick(dt) { clock += dt; }, draw(dt) {
      irons.draw(rules, dt, game.hero.pos); edges.style.opacity = String(Math.max(rules.breath.dark * 0.9, Math.min(1, rules.faint * 1.6)));
      if (!view) { view = new CrowdView(game.scene, game.camera, { bodies: 12, roster: nightRoster(24).filter((o) => o.key !== HER), most: 40, dye: nightDye, night: true, shade: new FloorShade() }); void view.make().then(() => { made = true; }); }
      if (made) { const all = [...rules.people.shown()]; for (const o of others) all.push(...o()); view.draw(dt, clock, game.camera.position, all, null); }
    }, sleeps(yes) { if (yes) edges.style.opacity = '0'; }, stop() { edges.remove(); view?.stop(); },
  }; game.extras.add(seen);
  return { rules, irons, /** more people to draw */ others, /** everything on the way is tied and done */ past(): void { RINGS.forEach((_, i) => rules.tied.add(i)); },
  /** one step of the rules: what is asked of him, and what he hears. His sword is in his hand only while he needs it: the same hand holds the lamp */ tick(dt: number): void { game.armed = c.busy;
    const p = city.hero.pos; rules.quiet = !game.fight.foes.some((f) => f.alive && !f.yielded && flat(f.pos, p) < 9 && Math.abs(f.pos.y - p.y) < 3); rules.tick(dt, hands);
    for (const cue of rules.cues.splice(0)) game.sound(cue === 'out' ? 'land' : cue === 'lit' ? 'flame_burst' : cue === 'tied' ? 'grapple_hit' : cue === 'cough' || cue === 'fell' ? 'hurt' : cue === 'come' ? 'bell' : 'low_hp_beat', game.hero.pos);
  }, get prompt(): Playing['prompt'] { const a = rules.asking; return a ? { text: a.ask.say ?? '', press: 'interact', ...(a.how === 'hold' ? { hold: a.secs, far: a.share } : {}) } : null; } };
});

/** the lamp burns in good air and nobody asks him anything: a talk, the door, the stair. `lean`: how hard the shaft blows it back */
export function calm(game: Game, lean = 0.5): void { const c = carried(game); c.rules = true; c.air = new Air({ pockets: [], draught: lean ? [V(60, TOP, 50.5), V(-40, TOP, 50.5)] : [] }); c.lamp.light(); c.lamp.tall = 1; }

/** the first of the queue, wherever they have come to behind him; one crowd for every beat up here */
const behind = once((game: Game) => { let all: Runner[] = []; drained(game).others.add(() => all); return { /** `up`: that is what they look at */ stand(at: Vec, facing: number, n: number, up: Vec | null = null): void { all = front(n, at, facing); for (const p of all) p.look = up; }, gone(): void { all = []; } }; });
const above = (game: Game): Above => game.scene.getObjectByName(ABOVE)!.userData.above as Above;
/** s he looks up through the grating, the first time he stands under it */
const LOOKS = 5;
/** The flame leans away from the tunnel that is shut. Droppers in the long bend; and past the second fork three men who want his lamp out, and then come from behind */
export const forks: Beat = ({ game, fresh, tries }) => {
  let stopped = false;
  const d = drained(game), place = closedOf(game), { door, city } = place, there = (p: Vec): Vec => door.to(p.x, p.y, p.z), { rules } = d, { fight, hero } = game, level = fight.fighter.level, field = fieldOf(fight), nav = place.ways(V(2, TOP - 0.6, 6), V(36, TOP + 2.4, 57)); if (fresh || tries) game.put('start'); carried(game).rules = false; rules.lamp.light(); rules.breath.full();
  const perches: Perch[] = SHELVES.map((p) => ({ at: there(p.at), foot: there(p.foot) })); field.perches.push(...perches); const men: Foe[] = perches.map((p) => send(fight, 'dropper', level, { ...p.at }, { facing: Math.PI + door.out, nav })), dark: Foe[] = [];
  const his: Lit = { at: V(0, -99, 0), r: 5, lit: true }; let ears: Ears | null = null, hears: EarsView | null = null, over = false, still = 0, looks = tries ? 99 : -1; const sky = above(game), queue = behind(game); field.lamps.push(his); const up = (all: Foe[]): number => all.filter((f) => f.alive && !f.gone && !f.yielded).length;
  return {
    get hands() { return looks >= 0 && looks < LOOKS ? 'none' as const : 'all' as const; }, /** four hundred metres, and very small, going up, a lift full of people who wave */ lens: () => { if (looks < 0 || looks >= LOOKS) return null; const e = Math.min(1, looks / LOOKS); return shot(V(GRATING.x + 1.05 - 0.2 * e, TOP + 0.45, GRATING.z + 1.75 - 0.25 * e), V(GRATING.x - 0.45, TOP + 6, GRATING.z - 0.75), game.camera.aspect < 1 ? 70 : 66); },
    get prompt() { return looks >= 0 && looks < LOOKS ? null : d.prompt; }, get count() { return dark.length && up(dark) ? `${up(dark)} left` : null; }, get still() { return stillMen(up(dark), dark.length, 'Beat the men in the dark', 'Beat the last man in the dark'); }, /** at the shaft already, and one of them is still behind him in the dark; or nobody has struck for a while: each waits for the other round a corner */ get to() { const f = hero.pos.x > 33 || still > 6 ? dark.find((m) => m.alive && !m.gone && !m.yielded) : null; return f ? door.from(f.pos) : null; }, skip() { if (looks >= 0 && looks < LOOKS) looks = LOOKS; else over = true; },
    tick(dt) {
      d.tick(dt); const h = hero.pos, c = city.hero.pos; Object.assign(his.at, V(c.x, c.y + 1.2, c.z)); if (over) { game.put('head'); return 'done'; }
      for (const f of men) if (f.open && !f.awake && flat(f.pos, c) < THIEVES.sees) f.wake();
      // (he stands under the grating, and nobody is after him)
      if (looks < 0 && rules.quiet && h.z > 48.6 && Math.abs(h.x - GRATING.x) < 2.6) { looks = 0; sky.looks(); game.put({ at: V(GRATING.x + 0.15, TOP, GRATING.z + 0.75), facing: -2.6 }); queue.stand(V(9.5, TOP, 44.6), 0, 12, V(GRATING.x, TOP + 60, GRATING.z)); } else if (looks >= 0) looks += dt;
      if (!dark.length && h.x > THIEVES.wakes && h.z > 48) { ears = new Ears(fight); hears = new EarsView(ears, city.scene); for (const at of THIEVES.dark) { const f = fight.spawn('cleaver_boy', level, there(at), { own: ears.wants(OWN.lampbreaker), facing: door.out - Math.PI / 2, committed: true, nav }); f.wake(); dark.push(f); } }
      // (his pole reaches the glass, or he only comes near enough: either way it is out)
      if (rules.lamp.lit && his.lit && dark.some((f) => f.alive && flat(f.pos, c) < THIEVES.near)) { his.lit = false; rules.lamp.out(); game.sound('lantern_pop', h); } if (!his.lit && rules.lamp.lit && !up(dark)) his.lit = true; ears?.tick(); still = dark.some((f) => f.act) || fight.fighter.act ? 0 : still + dt;
      if (fight.fighter.down || !fight.fighter.alive) return 'lost'; return h.x > 34.6 && dark.length && !up(dark) ? 'done' : 'on';
    },
    draw(dt) { hears?.draw(dt, city.hero.pos); const h = hero.pos; sky.see(h.y > TOP - 2 && h.x > 1 && h.x < 17 && h.z > 43 && h.z < 57, dt); },
    stop() {
      if (stopped) return; stopped = true;
      for (const f of [...men, ...dark]) if (!f.gone) fight.remove(f);
      for (const p of perches) { const at = field.perches.indexOf(p); if (at >= 0) field.perches.splice(at, 1); }
      const at = field.lamps.indexOf(his); if (at >= 0) field.lamps.splice(at, 1);
      hears?.stop(); ears?.end(); if (!rules.lamp.lit) rules.lamp.light(); sky.stop(); queue.gone();
    },
  } as Playing;
};

/** Yun comes down a rope with Fei. Up is no good: ten minutes each. A burning rag falls, slows, and comes back up past his face */
export const rope: Beat = ({ game, fresh }) => {
  drained(game); if (fresh) game.put('head'); calm(game); const yun = new Standing(game.scene, YUN, { x: 38.7, y: TOP, z: 49.7, facing: -Math.PI / 2 }), fei = new Standing(game.scene, FEI, { x: 38.4, y: TOP, z: 51.5, facing: -Math.PI / 2 }), au = new Standing(game.scene, MRS_AU, { x: 34.1, y: TOP, z: 49.6, facing: Math.PI / 2 }), both = [yun, fei, au]; for (const s of both) { game.extras.add(s); game.light.edge?.on(s.body.group); }
  // (Fei is on Yun's back, and has had her eyes shut since the top)
  yun.st.load = { how: 'back', heavy: 0.45, tired: 0.7 }; emptyHands(fei.body); { const { body } = fei, own = body.update.bind(body); body.update = (dt, st) => own(dt, { ...st, face: { shut: 1 }, speak: fei.speaks?.() ? 1 : 0 } as typeof st); fei.tick = () => { const s = Math.sin(yun.facing), c = Math.cos(yun.facing); Object.assign(fei.pos, V(yun.pos.x - s * 0.26, TOP + 0.3, yun.pos.z - c * 0.26)); }; fei.draw = (dt) => seat(body, yun.body, 'onBack', yun.facing, dt); }
  if (typeof document !== 'undefined') { void headed(yun.body, 'yun'); void headed(fei.body, 'fei'); } behind(game).stand(V(33.2, TOP, 51), EAST, 12);
  const rag = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color().setRGB(5, 2, 0.4) })); rag.visible = false; game.scene.add(rag); let t = -1;
  const talk = among(game, 'rope', { yun: voice(yun, 1.5), fei: voice(fei, 1.45), 'mrs-au': voice(au, 1.42) }, { first: 'yun', line(l) { if (l === 'then') t = Math.max(t, 0); }, lens: (l) => (l === 'then' && t < 2.6 ? /* (the two a third in, the rag and the way out right of them; upright nearly all is theirs) */ game.camera.aspect < 1 ? shot(V(37.4, TOP + 2.1, 52.6), V(40.1, TOP, 48.6), 66) : shot(V(37.4, TOP + 2.1, 52.6), V(40.6, TOP, 49), 56) : /* (as near to him as ever, his own arm with the lamp filled half the picture) */ l === 'head' || l === 'down' || l === 'up' ? shot(V(37.75, TOP + 1.68, 51.15), V(38.62, TOP + 1.42, 49.78), game.camera.aspect < 1 ? 54 : 44) : null), /* his lamp, held up to them; and while the rag falls they are the two in the picture, not he */ light: (l) => (l === 'then' ? { much: 0.35, up: 0.05, on: 'yun' } : l === 'two-hundred' ? { much: 0.1, up: 0.05 } : { much: 0.36, up: 0.05 }) });
  return Object.assign(Object.create(null, Object.getOwnPropertyDescriptors(talk)) as Playing, {
    draw(dt: number, k: number) { talk.draw?.(dt, k); if (t < 0) return; t += dt; rag.visible = t < 3.4; const fall = t < 1.4 ? -4.5 * Math.sin((t / 1.4) * (Math.PI / 2)) : -4.5 + 9 * ((t - 1.4) / 2) ** 2; rag.position.set(41.3 + 0.1 * Math.sin(t * 9), TOP + 1.2 + fall, 50.2); },
    stop() { talk.stop(); behind(game).gone(); game.scene.remove(rag); for (const s of both) { game.extras.delete(s); s.stop(); } },
  });
};

/** Forty metres, four rings, slingers on the pipes across from him; the fourth rope holds, they look at the water and leave, and the first of the queue come down */
export const drop: Beat = ({ game, fresh, tries }) => {
  const d = drained(game), place = closedOf(game), { door, city } = place, there = (p: Vec): Vec => door.to(p.x, p.y, p.z), { rules } = d, { fight, hero } = game, field = fieldOf(fight), nav = place.ways(V(SHAFT.x0 - 3, BOTTOM - 0.6, SHAFT.z0), V(SHAFT.x1 + 9, TOP + 2.4, SHAFT.z1)); if (fresh || tries) game.put('head'); carried(game).rules = false; rules.lamp.light(); rules.breath.full(); if (fresh) rules.tied.clear();
  const perches = PERCHES.map((p) => ({ at: there(p.at), foot: there(p.foot) })); field.perches.push(...perches); const men = [0, 2, 4].map((i) => send(fight, 'slinger', fight.fighter.level, { ...perches[i].at }, { facing: door.out - Math.PI / 2, nav })); let t = 0, over = false, away = false;
  /* (the lens goes down the shaft beside whoever goes first, with the whole string over them) */ let eye = TOP; const beside = () => { const y = leads(rules.people)?.y ?? TOP; eye += (y - eye) * 0.04; return shot(V(47.4, eye + 0.4, 47.2), V(SHAFT.x0 + 0.6, eye + 2.9, 50.6), 58); };
  const leaves = (): void => { if (away) return; away = true; for (const f of men) if (!f.gone) fight.remove(f); };
  /* (its rules, for whoever plays it in a test) */ return Object.defineProperty({
    hands: 'all', get prompt() { return d.prompt; }, get count() { return rules.people.running ? null : `${rules.tied.size} of ${RINGS.length}`; }, get to() { const r = RINGS[rules.next]; return r ? r.stand : null; }, skip() { over = true; for (let i = 0; i < RINGS.length; i++) rules.tied.add(i); },
    lens: () => (rules.people.running && t > 0.8 && hero.pos.y < BOTTOM + 14 ? beside() : null),
    tick(dt) { d.tick(dt); d.irons.water = rules.tied.size >= 2 ? 0.06 : 0; if (over) { leaves(); return 'done'; } for (const f of men) if (f.open && !f.awake && hero.pos.x > SHAFT.x0 && Math.abs(f.pos.y - city.hero.pos.y) < THIEVES.slings) f.wake(); if (rules.people.running) { leaves(); t += dt; } if (fight.fighter.down || !fight.fighter.alive) return 'lost'; /* (half a minute of it is enough: the rest come while he holds the door) */ return t > WATCHES ? 'done' : 'on'; },
    stop() { leaves(); for (const p of perches) field.perches.splice(field.perches.indexOf(p), 1); },
  } as Playing, 'fight', { value: rules });
};
