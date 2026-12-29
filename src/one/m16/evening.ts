// The first four beats of Their Windows, over the Kite Roofs to the north end of their ridge: hired blades who don't call out first, a string that nobody sees, Siu, his
// lamps that go out, and the cable (missions/m16-m20.md, M16, steps 1 to 3). Siu's rules: siu.ts; where all of it stands: ridge.ts. In the city's metres.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { POSTS } from '../../districts/kite-roofs/ridge';
import { ridgeLamps } from '../../districts/kite-roofs/ridge-lights';
import { onCable } from '../../districts/steel-door/where';
import { SIU_BODY, siuThings } from '../../foes/bosses/siu-body';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import { CREW } from '../../foes/clips/crew';
import type { HeroState } from '../../hero/state';
import { Moves } from '../../moves/moves';
import { flat, once, shot } from '../m2/talks';
import { FoeBody } from '../../yard/bodies';
import { Standing } from '../standing';
import { across, HOOKS, KEEPS, LAMP, LIFT, LOW, MARKS, middle, onwards, PERCH, SWEPT, WALK } from './ridge';
import { siuIn } from './siu';
import { KiteLine, StringOver } from './strings';
import { ease, talk16, V } from './talk';

/** what he has been taught, and works on Siu */ const KNOWS = ['stop', 'listen', 'slide', 'wrap', 'false-cut', 'break', 'drop'];
/** they come over the edge of each roof as he steps on to it: which, where, and how far east he is by then (x) */
const HIRED = [['dashsword', V(182.4, LOW, -155.4), 177], ['knives', V(181.7, LOW, -153.5), 178], ['spear', V(192.6, LOW, -155.8), 185.4], ['dashsword', V(191.8, LOW, -152.2), 186.4], ['knives', V(200.6, LOW, -157.2), 195.9], ['dashsword', V(197.4, LOW, -156.4), 196.4]] as const;
/** the bulb of the lamp on the first roof, whole; a bullet puts it out */
export const bulb = once((game: Game) => { const it = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 12), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(3.4, 1.9, 0.8) })); it.position.set(LAMP.x + 0.33, LAMP.y + 0.32, LAMP.z); it.visible = false; it.name = 'the lamp that bursts'; game.scene.add(it); return it; });

/** Three roofs, and none of them shouts. A lamp bursts beside his head; and one jumps a gap and lands with his arm cut deep. Then up over the high roof and the footbridge, to the ridge */
export const ridge: Beat = ({ game, fresh, tries }) => {
  if (tries || (fresh && flat(game.hero.pos, MARKS.start!.at) > 5)) game.put('start'); const { fight, hero } = game, level = fight.fighter.level, men: Foe[] = [], came = HIRED.map(() => false), lamp = bulb(game), line = new StringOver(game, SWEPT, 1.5); game.extras.add(line); lamp.visible = true; let shots = 0, over = false;
  return {
    hands: 'all', get to() { return onwards(hero.pos); }, skip() { over = true; },
    tick() {
      const { x, y, z } = hero.pos, up = y > LOW - 0.6; HIRED.forEach(([kind, at, from], i) => { if (!came[i] && up && x > from) { came[i] = true; const f = send(fight, kind, level, { ...at }, { facing: -Math.PI / 2 }); f.wake(); men.push(f); } });
      /* (whoever fell off and climbs back up is not let past: they had given up on him) */ if (up) for (const f of men) if (!f.awake && f.alive && !f.gone && !f.yielded && flat(f.pos, hero.pos) < 8 && Math.abs(f.pos.y - y) < 2) f.wake();
      if (!shots && up && x > 177.4) { shots = 1; lamp.visible = false; game.sound('steel_snap', LAMP); game.sound('lantern_pop', LAMP); game.cam.shake?.(0.25); }
      if (fight.fighter.down || !fight.fighter.alive) return 'lost'; return over || (z < -179.4 && y > WALK - 0.6 && hero.grounded) ? 'done' : 'on';
    }, stop() { for (const f of men) if (!f.gone) fight.remove(f); game.extras.delete(line); line.stop(); lamp.visible = false; },
  } as Playing;
};

/** his body, and the two knives in his hands; made as the place opens */
export const boy = once((game: Game) => { const s = new Standing(game.scene, SIU_BODY, { ...KEEPS[0]!, facing: Math.PI }); siuThings(s.body); game.light.edge?.on(s.body.group); s.hide(true); game.extras.add(s); return s; });
/** and his body while he fights: it takes its stances and blows from the rules. Made before the fight, for whoever comes to be Siu */
export const fighter = once((game: Game) => { const b = new FoeBody({ kind: { id: 'siu' }, id: 0, struck: null, hurtAt: -9 } as unknown as Foe, 'npc', SIU_BODY); siuThings(b.body); game.light.edge?.on(b.body.group); return b; });
/** a hired man who shows him how it is done, off the chimney, and misses */
const hired = once((game: Game) => { const s = new Standing(game.scene, CREW[2]!, { ...KEEPS[0]!, facing: 0 }); s.hide(true); game.extras.add(s); return s; });

/** One stage, and it runs. At the last post both his hooks are crossed, and only what comes from above gets through */
export const siu: Beat = ({ game, fresh, tries }) => { ridgeLamps(true);
  const { fight, scene, hero } = game, he = boy(game), other = hired(game); if (fresh || tries || hero.pos.z > -179 || hero.pos.y < WALK - 1) game.put('ridge'); he.hide(true); other.hide(true);
  const was = fight.moves, kite = new KiteLine(); const moves = fight.moves = new Moves(fight, { does: (id) => KNOWS.includes(id) }); scene.add(kite.group); let said = 0, t = 0, over = -1, shows = -1, after = 9, hint = 0; const says: (() => void)[] = [];
  const { foe, siu: him } = siuIn(fight, fight.fighter.level, V(middle(-187.4), WALK, -187.4), 0, { posts: KEEPS, high: PERCH.y - WALK, tops: POSTS.map((p) => V(p.x, p.top, p.z)), across, tries, on(e) {
    if (e.type === 'driven') game.sound('boots', foe.pos); else if (e.type === 'caught') game.sound('duel_touch', foe.pos); else if (e.type === 'bounces') game.sound('hit_metal', foe.chest); else if (e.type === 'fooled') game.sound('clack', foe.chest);
    else if (e.type === 'leans') game.sound('rustle', V(hero.pos.x + 5 * e.side, hero.pos.y + 6, hero.pos.z)); else if (e.type === 'string') { after = 0; game.sound('sleeve_cut', hero.pos); } else if (e.type === 'shows') { shows = 0; hint++; } else if (e.type === 'crossed') game.sound('duel_point', foe.chest); else if (e.type === 'beaten') { over = 0; game.sound('land_heavy', foe.pos); }
  } }); foe.wake(); /* (six hired men are behind him: with what they have left him of his health nobody begins this) */ { const { fighter } = fight; fighter.hp = Math.max(fighter.hp, Math.round(fighter.maxHp * 0.8)); }
  // his finished body on the rules' foe: how he stands comes from what he shows
  const own = fighter(game).takes(foe), frame = new THREE.Group(); own.body.group.scale.setScalar(1); frame.add(own.body.group); const wears = { group: frame, draw(dt: number, eye: Vec) { own.draw(dt, eye, ''); } };
  game.wears(foe, wears);
  const playing: Playing = {
    hands: 'all', duel: true, /** up on a post he is over the picture's edge: the lens goes back, and looks up to him */ get shot() { return him.mood === 'up' ? { boom: 1.9, tilt: 0.17 } : undefined; }, /** at the last one: the board on top of the post */ get to() { return him.last_ && him.mood === 'crossed' ? { ...PERCH } : null; }, skip() { over = 9; },
    use: () => (hint && him.mood === 'crossed' && over < 0 ? { at: { ...PERCH, y: PERCH.y + 0.8 }, word: 'Up the post, and cut on the way down', mute: true as const, press() { /* it only says so */ } } : null),
    draw(dt) {
      after += dt; const k = him.swings, n = across(hero.pos), side = him.side, at = k >= 0 ? side * 7 * (1 - Math.max(0, (k - 0.72) / 0.28)) : after < 0.3 ? -side * 7 * (after / 0.3) : side * 7; kite.draw(dt, V(hero.pos.x + n.x * at, WALK, hero.pos.z + n.z * at), side * (k >= 0 ? Math.min(1, k * 2.2) : after < 0.8 ? 1 - after / 0.8 : 0.15), k > 0.72 || after < 0.3 ? 1 : 0.1);
    },
    tick(dt) {
      t += dt; if (tries && !said && t > 0.6) { said = 2; says.push(game.says('m16/run.again')); } if (said < 2 && !tries && t > 0.6 + said * 2.6) says.push(game.says(`m16/run.${['off', 'not'][said++]}`));
      if (shows >= 0) { const from = V(KEEPS[0]!.x + 1, PERCH.y + 0.4, KEEPS[0]!.z + 1.4); if (shows === 0) { other.hide(false); other.st.armed = true; } shows += dt; const k = Math.min(1, shows / 0.45); Object.assign(other.pos, V(from.x, from.y + (WALK - from.y) * k * k, from.z)); other.st.grounded = k >= 1; if (k >= 1 && shows - dt < 0.45) game.sound('land_heavy', other.pos); if (shows > 0.9) { other.st.mode = 'down'; other.st.down = { t: shows - 0.9 }; } if (shows > 4) { shows = -1; other.st.mode = 'move'; other.st.down = null; other.hide(true); } }
      if (over >= 0) { over += dt; return over > 1.4 ? 'done' : 'on'; } return fight.fighter.down || !fight.fighter.alive ? 'lost' : 'on';
    },
    stop() { for (const s of says) s(); scene.remove(kite.group); moves.end(); fight.moves = was; other.hide(true); other.st.mode = 'move'; other.st.down = null; delete (he as { draw?: unknown }).draw; he.hide(true); if (!foe.gone) fight.remove(foe); },
  } as Playing;
  return Object.defineProperties(playing, { siu: { value: him }, foe: { value: foe }, /* (for whoever plays it in a test) */ fight: { value: { siu: him, foe } } });
};

/** Flat on his back. He whistles, and all along the ridge the lamps go out, and stay out */
export const lamps: Beat = ({ game }) => {
  ridgeLamps(true);
  const he = boy(game), at = KEEPS[0]!; game.put({ at: V(at.x + 1, at.y + 0.05, at.z - 0.3), facing: -Math.PI / 2 }); he.hide(false); Object.assign(he.pos, at); he.put(at.x, at.z, 0); he.st.mode = 'down'; he.st.down = { t: 5 } as never; let out = -1;
  const p = talk16(game, 'siu', he, 'siu', { eyes: 0.35, line(now) { if (now === 'hers' && out < 0) dark(); }, lens: (l) => (l === 'hers' || (out >= 0 && out < 2.4) ? shot(V(at.x + 1.2, at.y + 1.7, at.z - 3.4), V(180.6, WALK + 0.6, -192), 50) : l === 'off' ? null : (game.camera.aspect < 1 ? shot(V(at.x + 1.15, at.y + 1.35, at.z - 1.9), V(at.x, at.y + 0.02, at.z - 1.3), 50) : shot(V(at.x + 0.95, at.y + 0.95, at.z - 1.75), V(at.x, at.y + 0.16, at.z - 0.95), 44))) });
  const dark = (): void => { out = 0; game.sound('clapping', he.pos); ridgeLamps(false); };
  return { ...p, tick(dt) { if (out >= 0) out += dt; const r = p.tick(dt); if (r === 'done' && out < 0) dark(); return r; }, stop() { p.stop(); } };
};

/** what runs on the cable: two wheels in a cheek of iron, a strap, and a bar for two hands. Its middle is the cable's */
function trolley(): THREE.Group {
  const g = new THREE.Group(), iron = new THREE.MeshStandardNodeMaterial({ color: 0x6b6257, roughness: 0.5, metalness: 0.7 }), rust = new THREE.MeshStandardNodeMaterial({ color: 0xa8481c, roughness: 0.8 }), add = (o: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number): void => { const q = new THREE.Mesh(o, m); q.position.set(x, y, z); q.castShadow = true; g.add(q); };
  for (const z of [-0.24, 0.24]) { add(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 18).rotateZ(Math.PI / 2), iron, 0, 0.3, z); add(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 18).rotateZ(Math.PI / 2), rust, 0.1, 0.3, z); add(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 18).rotateZ(Math.PI / 2), rust, -0.1, 0.3, z); }
  for (const x of [-0.26, 0.26]) { add(new THREE.BoxGeometry(0.03, 0.5, 0.62), rust, x, 0.12, 0); add(new THREE.BoxGeometry(0.025, 0.4, 0.05), iron, x, -0.3, 0); } add(new THREE.BoxGeometry(0.56, 0.04, 0.12), iron, 0, 0.37, 0); add(new THREE.CylinderGeometry(0.024, 0.024, 0.74, 10).rotateZ(Math.PI / 2), iron, 0, -0.48, 0); g.name = 'the wheel on the cable'; return g;
}
/** s that the ride takes, how far under the line he hangs (m), and how much of the cable he has behind him when he lets go: the ledge is right under his feet then */ export const RIDE = { secs: 30, hangs: 2.5, ends: 0.976 } as const;
/** so far along the cable he is after so many seconds */
export const ridden = (secs: number): number => { const k = Math.min(1, Math.max(0, secs / RIDE.secs)); return 0.004 + (RIDE.ends - 0.004) * Math.min(1, k * k * (1.6 - 0.6 * k)); };
/** he has seen that the lift hangs there empty, for the tracker's words */
export const SEEN = { empty: false };
/** The lift is there and empty, its wire drawn in, and they are coming up the tiles behind him. One cable leaves here, and stops at one bare cliff */
export const cable: Beat = ({ game, fresh }) => {
  if (fresh) game.put('end'); const { fight, hero } = game, he = boy(game), men: Foe[] = []; he.hide(false); Object.assign(he.pos, KEEPS[0]!); he.put(KEEPS[0]!.x, KEEPS[0]!.z, 0); he.st.mode = 'down'; he.st.down = { t: 5 } as never; ridgeLamps(false); let seen = false, on = -1, sent = 0; const runs = trolley(); game.scene.add(runs); SEEN.empty = false;
  const at = (k: number): Vec => onCable(Math.min(1, Math.max(0, k))), far = (): number => ridden(on), /* (at the mast the boards are right under him) */ under = (k: number): number => RIDE.hangs - 0.5 * Math.max(0, 1 - k / 0.02), was = game.aboard;
  return {
    get hands() { return on < 0 ? 'all' as const : 'none' as const; }, get to() { return on >= 0 ? null : seen ? HOOKS : V(LIFT.x, LIFT.y, LIFT.z + 1.7); }, skip() { on = RIDE.secs; },
    use: () => (on < 0 && seen && flat(hero.pos, HOOKS) < 1.7 && Math.abs(hero.pos.y - HOOKS.y) < 1 ? { at: V(HOOKS.x, HOOKS.y + 2.1, HOOKS.z), word: 'Hook on', press() { on = 0; /* (what moves him now is the cable, and no edge of a district holds him) */ game.aboard = () => true; game.sound('grapple_zip', hero.pos); for (const f of men) if (!f.gone) fight.remove(f); men.length = 0; } } : null),
    tick(dt) {
      if (on >= 0) { if ((on += dt) % 4 < dt) game.sound('grapple_zip', hero.pos); const k = far(), p = at(k); hero.carry(V(p.x, p.y - under(k), p.z), 0); return on >= RIDE.secs ? 'done' : 'on'; }
      if (!seen && flat(hero.pos, LIFT) < 2.9 && Math.abs(hero.pos.y - LIFT.y) < 1.5) { seen = SEEN.empty = true; game.sound('rattle', LIFT); }
      if (seen && sent < 3) { const z = -190 + sent * 2.6; const f = send(fight, (['dashsword', 'spear', 'knives'] as const)[sent]!, fight.fighter.level, V(middle(z), WALK, z), { facing: Math.PI }); f.wake(); men.push(f); sent++; }
      return fight.fighter.down || !fight.fighter.alive ? 'lost' : 'on';
    },
    body(): HeroState | null { if (on < 0) return null; const k = far(), p = at(k), q = at(k + 0.01), n = Math.sin(on * 1.7) * 0.12; return { pos: V(p.x, p.y - under(k), p.z + n), facing: Math.atan2(q.x - p.x, q.z - p.z), vel: V((q.x - p.x) * 3, (q.y - p.y) * 3, 0), grounded: false, mode: 'zip', hookTarget: V(p.x, p.y + 6, p.z + n), armed: false } as HeroState; },
    draw() { const k = far(), p = at(k), q = at(k + 0.01); runs.position.set(p.x, p.y, p.z); runs.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); },
    lens() { if (on < 0) return null; const k = far(), p = at(k), e = ease((on - 1) / 5), /* (never right behind the cable, and on a narrow picture he stays in it) */ side = game.camera.aspect < 1 ? 1.5 + 0.3 * Math.sin(on * 0.16) : 2.6 + 1.5 * Math.sin(on * 0.16); return shot(V(p.x + 5.6 - e, p.y + 0.6 + e * 0.9, p.z - side), V(p.x - 7, p.y - 4.4, p.z + 0.8), game.camera.aspect < 1 ? 70 : 62); },
    stop() { game.aboard = was; SEEN.empty = false; game.scene.remove(runs); for (const f of men) if (!f.gone) fight.remove(f); },
  } as Playing;
};
