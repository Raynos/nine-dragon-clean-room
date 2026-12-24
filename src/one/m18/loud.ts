// Mission 18, floor thirty-one: six hired blades have waited for the hat, and they don't care who hears. For ninety seconds Zhen fights on his side, and every man
// he beats is caught by the collar and let down softly (src/kit/soft.ts). Two at a time are his; a third is hers, and she does not need him.
//
//   the second man opens his mouth to shout, and a hand comes over it from behind
//   she looks at him and shapes the word, without a voice: Under. Then a spear goes over his head, and one that he does not duck finds him
//   three stand by the stairs, and three more round the bend: they have heard nothing, and wait there until he comes
//   the last man's spear goes over the rail. It rings off every landing, all the way down; everybody who still stands freezes and listens
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { HeroState } from '../../hero/state';
import { Soft, SOFT } from '../../kit/soft';
import { M } from '../../metrics';
import type { Todo } from '../../mmo/page';
import { shot } from '../standing';
import { Hers } from './her';
import { along, landing } from './landings';
import { at, degOf, facing, RING, rOf, up as over } from './where';

export const LOUD = {
  all: 6, level: 18, /** where he comes in, and where they stand (degrees) */ he: 221, men: [233, 236, 247, 291, 294, 298] as const, /** so many stand at the first place; when they lie, it is still so long (s), and the others see him from so near (m) */ first: 3, still: 3, sees: 9, /** at most so many at once are his */ his: 2, /** who they are, one after the other: two with cleavers, then the long one, then whoever is quick */ kinds: ['cleaver', 'cleaver', 'spear', 'knives', 'cleaver', 'spear'] as const,
  /** she comes: s after the first two have seen him */ comes: 2.2, /** she holds one of them so long, and then he is down (s); and she rests between two (s) */ hers: 7, rests: 2.5, /** so many are hers */ takes: 2,
  /** the word: every so many s, and it stands so long before the spear comes (s); it takes so much of his health (a share) */ every: 9, word: 1.1, costs: 0.16,
  /** how near the rail a heavy blow booms (m) */ rail: 1.15, /** the spear rings so long (s) */ rings: 4.2, /** two who fall by themselves wake the floor */ falls: 2,
} as const;
/** low enough that a spear goes over him */
const low = (s: { dodging: number }): boolean => s.dodging >= 0;
const hired = (soft: Soft, i: number) => soft.wants(OWN[LOUD.kinds[i]!]!);

export const loud: Beat = ({ game }) => {
  game.put({ at: along(LOUD.he), facing: facing(LOUD.he, 'on') }); game.light.reset(); landing(game); const { fight, hero } = game, soft = new Soft(fight, hero, null), men: Foe[] = []; let t = 0, sent = 0, gone = false, ring = -1, freed = 0;
  const her = new Hers(game, along(262), facing(262, 'back')); her.pos.y = over(-60); let hers: { foe: Foe; t: number } | null = null, took = 0, rest: number = LOUD.comes, word = -1, next: number = LOUD.every, spear: { t: number; from: Vec; to: Vec } | null = null, wokeAt = 0, quiet = 0; const waiting: Foe[] = [];
  const sends = (waits = false): Foe => { const deg = LOUD.men[sent]!, f = fight.spawn('cleaver_boy', LOUD.level, along(deg, RING.rail + 0.9 + (sent % 2) * 0.8), { facing: facing(deg, 'back'), committed: true, own: hired(soft, sent), ...(game.ways ? { nav: game.ways } : {}) }); if (waits) waiting.push(f); else f.wake(); sent++; men.push(f); return f; };
  const boom = (): void => { soft.booms++; soft.listen = SOFT.listens; game.sound('boss_slam', at(degOf(hero.pos), RING.rail, 1)); for (const f of fight.foes) if (f.open && f.alive && !soft.sway.has(f)) f.reel(SOFT.listens, false); };
  fight.on((e) => { if (gone || e.type !== 'swing' || !e.heavy || soft.listen > 0 || rOf(hero.pos) - RING.rail > LOUD.rail) return; boom(); });
  soft.onEvent((e) => { if (e.type === 'falls') { game.sound('land_heavy', e.foe.pos); wokeAt = t; } else if (e.type === 'caught') game.sound('rustle', e.foe.pos); });
  const shaft = spearThing(); shaft.visible = false; game.scene.add(shaft); sends(); sends();
  const up = (): Foe[] => men.filter((f) => f.alive && f.open), his = (): Foe[] => up().filter((f) => f !== hers?.foe && !soft.sway.has(f) && !waiting.includes(f)), down = (): number => soft.laid + soft.falls + freed;
  const playing: Playing & { readonly todo: Todo | null; readonly to: Vec | null; soft: Soft; readonly word: boolean; readonly spear: boolean } = {
    get to() { return waiting.length ? along(LOUD.men[LOUD.first]!) : null; }, soft, get word() { return word >= 0; }, get spear() { return !!spear; }, get hands() { return ring >= 0 ? 'none' as const : 'all' as const; }, get prompt() { return ring < 0 ? soft.offer : null; }, get count() { return `Let down ${down()} of ${LOUD.all}`; },
    // (she shapes it, and no voice goes with it: the word stands there as it did in the falling block)
    get todo() { return word >= 0 ? { text: 'Under' } : null; }, skip() { ring = 99; },
    lens(): Lens | null { if (ring < 0) return null; const d = degOf(hero.pos), from = at(d + 6, 17.5, 1.9 + ring * 0.1), k = clamp(ring / LOUD.rings, 0, 1); return shot(from, at(d + 1, RING.mid, 1.2 - 0.3 * k), 44, game.camera.aspect); },
    body(): HeroState | null { const c = soft.collar; if (!c) return null; const p = hero.pos; return { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: hero.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true, action: null, clip: null, blow: null, contact: { weight: 1, left: { ...c, curl: 1 }, lean: 0.55 * clamp(soft.held!.t / SOFT.lets, 0, 1) } }; },
    draw() { if (spear) { const k = clamp(spear.t / 0.32, 0, 1); shaft.visible = true; shaft.position.set(spear.from.x + (spear.to.x - spear.from.x) * k, over(1.45), spear.from.z + (spear.to.z - spear.from.z) * k); shaft.rotation.set(0, Math.atan2(spear.to.x - spear.from.x, spear.to.z - spear.from.z), 0); } else if (ring >= 0) { const q = at(degOf(hero.pos) + 4, RING.rail - 0.5 - ring * 0.8, 1.2 + ring * 0.6 - ring * ring * 9); shaft.visible = q.y > over(-45); shaft.position.set(q.x, q.y, q.z); shaft.rotation.set(ring * 5, facing(degOf(hero.pos), 'well'), 0); } else shaft.visible = false; },
    tick(dt) {
      t += dt; if (fight.fighter.down || !fight.fighter.alive) return 'lost'; if (ring >= 0) { const was = ring; ring += dt; for (const n of [0.7, 1.15, 1.7, 2.4, 3.3]) if (was < n && ring >= n) game.sound('hit_metal', at(degOf(hero.pos), 14, -8 * n)); return ring > LOUD.rings ? 'done' : 'on'; }
      soft.tick(game.hand); if (soft.falls > LOUD.falls && t - wokeAt > 1) return 'lost';
      // ---- hers: she comes from behind them, and takes the one who was about to shout
      if (hers) { hers.t += dt; const { foe } = hers, a = foe.facing; if (foe.alive && !foe.gone) { foe.hold(0.3); her.looks = () => foe.pos; if (hers.t < 0.8) { her.put({ x: foe.pos.x - Math.sin(a) * 0.55, y: over(), z: foe.pos.z - Math.cos(a) * 0.55 }, a); her.hand = { at: { x: foe.pos.x + Math.sin(a) * 0.1, y: over(1.55), z: foe.pos.z + Math.cos(a) * 0.1 }, side: 'right' }; } else { her.hand = null; if (Math.floor(hers.t / 1.7) !== Math.floor((hers.t - dt) / 1.7)) { her.does(took % 2 ? 'zhen back' : 'zhen across', 1); game.sound('jian_hit', foe.pos); } } } if (hers.t > (took === 1 ? 2.4 : LOUD.hers) || !foe.alive) { if (foe.alive) { foe.yieldFight(); foe.finishYield(); freed++; game.sound('rustle', foe.pos); } hers = null; rest = LOUD.rests; her.hand = null; } }
      else if ((rest -= dt) <= 0 && took < (sent > LOUD.first ? LOUD.takes : 1) && his().length > 1) { const him = hero.pos, f = his().sort((a, b) => Math.hypot(b.pos.x - him.x, b.pos.z - him.z) - Math.hypot(a.pos.x - him.x, a.pos.z - him.z))[0]!; took++; hers = { foe: f, t: 0 }; her.pos.y = over(); her.put(f.pos, f.facing); game.sound('evade' as never, f.pos); }
      else if (!hers && her.pos.y > over(-1)) { const d = clamp(degOf(hero.pos) + 9, RING.from + 4, RING.to - 4); if (!her.walking && Math.abs(degOf(her.pos) - d) > 5) her.goes([along(d, RING.wall - 0.6)], facing(d, 'back'), 2.4); her.looks = () => hero.pos; }
      // ---- the word, and the spear that it was about
      if (spear) { spear.t += dt; if (spear.t > 0.2 && spear.t - dt <= 0.2 && !low(hero) && !soft.held) { const { fighter } = fight; fighter.hp = Math.max(1, fighter.hp - fighter.maxHp * LOUD.costs); game.sound('hurt', hero.pos); game.cam.shake(0.3); } if (spear.t > 0.5) spear = null; }
      else if (word >= 0) { word += dt; if (word > LOUD.word) { word = -1; const h = hero.pos, d = degOf(h); spear = { t: 0, from: along(clamp(d + 14, 0, RING.to - 1)), to: along(Math.max(d - 14, RING.from + 1)) }; game.sound('guandao_swing', h); } }
      else if (her.pos.y > over(-1) && !soft.held && soft.listen <= 0 && up().length > 0 && (next -= dt) <= 0) { next = LOUD.every; word = 0; }
      // ---- three here; then nothing moves for a while; then the three round the bend, who see him when he is near
      if (sent < LOUD.first) { if (his().length < LOUD.his) sends(); } else if (sent === LOUD.first) { if (!up().length && !soft.sway.size && !soft.held && (quiet += dt) > LOUD.still) { sends(true); sends(true); } } else if (waiting.length) { if (waiting.some((f) => !f.alive || Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) < LOUD.sees)) { for (const f of waiting.splice(0)) f.wake(); rest = LOUD.comes; } } else if (sent < LOUD.all && his().length < LOUD.his) sends();
      if (sent === LOUD.all && !up().length && !soft.sway.size && !soft.held) { ring = 0; spear = null; word = -1; if (her.pos.y < over(-1)) her.put(along(degOf(hero.pos) + 7), facing(degOf(hero.pos), 'back')); game.sound('hit_metal', at(degOf(hero.pos) + 4, RING.rail, 1)); } return 'on';
    },
    stop() { gone = true; hero.rooted = false; her.stop(); for (const f of men) if (!f.gone && f.alive) fight.remove(f); shaft.removeFromParent(); },
  };
  return playing;
};
function spearThing(): THREE.Group { const g = new THREE.Group(), wood = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 2.1, 8).rotateX(Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x5a3a22, roughness: 0.6 })), tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.26, 6).rotateX(Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0xa9adb0, roughness: 0.3, metalness: 0.9 })); tip.position.z = 1.17; g.add(wood, tip); g.name = 'the spear'; return g; }

/** One of them is still conscious. Then she is gone, up the stairs, without a sound */
export const loudTalk: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put({ at: along(241), facing: facing(241, 'on') }); game.light.reset(); const { hero } = game, d = clamp(degOf(hero.pos), RING.from + 6, RING.to - 14), her = new Hers(game, along(d + 5.5, RING.wall - 0.8), facing(d, 'back')), foe = game.fight.spawn('cleaver_boy', LOUD.level, along(d + 3.6, RING.rail + 0.75), { facing: facing(d + 3.6, 'doors') }); foe.yieldFight(); foe.hold(99);
  hero.teleport(along(d), facing(d, 'on')); let talk: Playing | null = game.talk('loud-men'), t = 0, out = 0; const who = (): 'zhen' | 'man' | null => (game.line === null ? null : /never|pays|dont/.test(game.line) ? 'zhen' : 'man'); her.looks = () => (game.line === 'dont' ? hero.pos : foe.pos); her.speaks = () => who() === 'zhen';
  return {
    duel: true, hands: 'none', skip() { if (talk) talk.skip?.(); else out = 9; },
    lens(dt): Lens { const at_ = who() === 'man' ? foe.pos : her.pos, own = talk?.lens?.(dt); if (own) return own; const e = who() === 'man' ? at(d + 1.5, RING.wall - 0.5, 1.5) : at(d + 0.8, RING.rail + 0.35, 1.55); return shot(out ? at(d - 3, RING.mid + 0.2, 1.75) : e, { x: at_.x, y: over(out ? 1.4 : who() === 'man' ? 0.95 : 1.5), z: at_.z }, out ? 46 : 34, game.camera.aspect); },
    draw(dt, b) { talk?.draw?.(dt, b); },
    tick(dt) { t += dt; if (talk) { if (talk.tick(dt) === 'done') { talk.stop(); talk = null; her.looks = null; her.goes([along(d + 14, RING.mid), along(d + 32, RING.mid)], facing(d + 32, 'on'), 3.4); } return 'on'; } return (out += dt) > 2.8 ? 'done' : 'on'; },
    stop() { talk?.stop(); her.stop(); if (!foe.gone) game.fight.remove(foe); },
  };
};
