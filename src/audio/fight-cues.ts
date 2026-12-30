// What a fight sounds like: combat/events.ts in, engine.play out. Recorded contact and procedural movement. The rule it keeps: every
// telegraph is heard the moment it is shown, from where it will come, and no two at once are heard as one.
import type { BossCue } from '../combat/boss';
import { isRanged } from '../combat/data';
import type { Fight } from '../combat/fight';
import { rebound, struckSurface } from '../combat/impact';
import type { Floor } from '../core/physics';
import type { Strike } from '../foes/data';
import type { PlayOpts, SfxId, Vec3 } from './types';

/** the warning of each way a blow can land */
export const WARNING = { arc: 'tell_arc', ring: 'tell_ring', shot: 'tell_shot', pull: 'tell_pull', leap: 'tell_leap', dash: 'tell_dash', smoke: 'tell_smoke', mark: 'tell_mark', call: 'tell_call' } as const satisfies Record<Strike, SfxId>;
/** and the blow itself */
const BLOW: Record<Strike, SfxId | null> = { arc: 'enemy_swing', ring: 'boss_slam', shot: 'enemy_shot', pull: 'ropedart_swing', leap: 'land_heavy', dash: 'enemy_swing', smoke: 'lantern_pop', mark: null, call: null };
/** two of the same warning are this far apart (s); the engine drops a sound asked for twice within 0.03 s */
const APART = 0.09;
/** how long the music keeps back for the warning of a heavy blow (s): as long as the longest of them sounds */
const LONG = 0.5;

/** Audible signatures follow the ordinary warning, so an unfamiliar variant
 * still carries the warning for the type of attack it is about to make. */
const CALL: Partial<Record<string, readonly [SfxId, number]>> = {
  thread: ['grapple_fire', 1.4], shield_train: ['monorail_chime', 0.74], whistle: ['firework_whistle', 0.8], trolley: ['firework_whistle', 1.18],
  feint: ['jian_swing', 1.45], ripple: ['crossbow_chain', 0.72], shield_line: ['hit_armor', 0.7],
  bell: ['bell', 1.35], fog: ['lantern_pop', 0.75], mirror_step: ['drone_hum', 1.25], scan: ['drone_zap', 0.75],
  vent: ['flame_burst', 0.7], freeze: ['neon_buzz', 0.7], grenade: ['firework_launch', 0.7], scope: ['crossbow_charge', 1.3],
  bouncer_sweep: ['jian_swing', 0.72], mask_feint: ['jian_swing', 1.38], duelist_rise: ['crossbow_charge', 1.45], jiangshi_pulse: ['hop_beat', 0.78],
};

/** what is heard of a boss (combat/boss.ts): his cape, his landing, the glass, the steam */
const BOSS: Record<BossCue, readonly [SfxId, PlayOpts]> = {
  enter: ['umbrella_open', { pitch: 0.6, volume: 1.4 }], land: ['boss_slam', { volume: 1.3 }], cape: ['umbrella_open', { pitch: 0.75, volume: 1.4 }], glass: ['lightning_strike', { pitch: 1.5, volume: 0.9 }],
  hiss: ['tell_smoke', { pitch: 1.3 }], blow: ['flame_burst', { pitch: 0.8, volume: 1.1 }], caught: ['crit', { pitch: 0.7, volume: 1.2 }], thrown: ['wind_rush', { volume: 1.1 }], over: ['gong', { volume: 1.2 }],
};

/** three cuts in a row are not one sound three times: the second a little brighter, the thrust lower and fuller */
const CHAIN: Partial<Record<string, PlayOpts>> = { 'back cut': { pitch: 1.07 }, thrust: { pitch: 0.86, volume: 1.2 } };

const WALL: Record<Floor,SfxId> = {
  stone:'blade_stone', metal:'hit_metal', tile:'pane_tap', wet:'wet-snap', wood:'blade_wood', dirt:'ledge_grip',
};

export interface Speaker { play(id: SfxId, opts?: PlayOpts): void }

/** A check brings the stroke in towards his body. Let the sleeve and
 * the air it moves travel along the near face, with less rush from
 * the shorter sweep. In a recess the return can meet a second jamb. */
function sweep(fight: Fight, out: Speaker, id: SfxId, x: number, y: number, z: number, pitch: number, delay=0, volume=1): void {
  const p = fight.hero.pos, h = p.y+y, length = Math.hypot(x,z), gap = .04;
  const strike = fight.phys.cast(p.x,h,p.z,x/length,0,z/length,length+gap);
  if (strike) {
    const normal = (x*strike.nx + z*strike.nz)*(1-strike.t/length);
    x += (gap-normal)*strike.nx;
    z += (gap-normal)*strike.nz;
    const reach = Math.hypot(x,z);
    if (reach > gap) {
      const next = fight.phys.cast(p.x,h,p.z,x/reach,0,z/reach,reach+gap);
      if (next) {
        const share = Math.max(0,next.t-gap)/reach;
        x *= share; z *= share;
      }
    }
    volume *= .34 + .66*Math.min(1,Math.hypot(x,z)/length);
  }
  out.play(id, { pos:{x:p.x+x,y:h,z:p.z+z}, pitch, delay, volume });
}

/** Call once for a fight. All sounds come from its events, so a bot's fight and a replay sound the same. */
export function fightCues(fight: Fight, out: Speaker): void {
  const next = new Map<SfxId, number>();
  let nextBoot = 0;
  const warn = (id: SfxId, pos: Vec3, heavy = false) => {
    const t = Math.max(fight.time, next.get(id) ?? 0);
    next.set(id, t + APART);
    out.play(id, { pos: { ...pos }, delay: t - fight.time, ...(heavy ? { pitch: 0.8, volume: 1.3, hush: LONG } : {}) });
  };
  const at = (id: SfxId, pos?: Vec3, o: PlayOpts = {}) => out.play(id, pos ? { ...o, pos: { ...pos } } : o);

  fight.on((e) => {
    switch (e.type) {
      // ---- the foes
      case 'rail_hit': {
        if (e.caught) break; // The line already has its own snap at the belt.
        const k = Math.min(1, e.speed / 8);
        at(e.chain ? 'rail_chain' : 'rail_pipe', e.at, { pitch: 1.17 - .27 * k, volume: (.29 + .88 * k) * (e.foe ? .74 : 1) });
        break;
      }
      case 'deck_step': {
        // Coincident treads are one sound. Never queue a late footstep
        // behind a warning or the impact of a blade.
        if (fight.time < nextBoot) break;
        nextBoot = fight.time + .072;
        const pace = Math.min(1, e.speed / 5);
        const pitch = .82 + (e.foe.id % 5) * .034 + (e.side === 'L' ? .03 : -.03);
        const volume = (.17 + .35 * pace) * (e.foe.waits ? .62 : 1);
        at('step_metal', e.at, { pitch, volume, spread: .64 });
        if (e.wet > 0) at('step_wet', e.at, { pitch, volume: volume * e.wet * .73, delay: .014 });
        break;
      }
      case 'deck_impact': {
        const force = Math.min(1, e.speed / 21);
        at('deck_strike', e.at, { volume: .21 + .94 * force, pitch: 1.17 - .25 * force });
        if (e.wet > 0) at('step_wet', e.at, { volume: e.wet * (.54 + 1.14 * force), pitch: .96 - .12 * force });
        break;
      }
      case 'mask_step':
        at('step_stone', e.at, { volume: 2.1, pitch: .73 + e.lane * .11 });
        at('step_metal', e.at, { volume: .9, pitch: 1.63 });
        break;
      case 'mask_crack':
        at('hit_armor', e.at, { volume: .71, pitch: 1.6 });
        at('hit_metal', e.at, { volume: 1.1, pitch: 1.46 });
        break;
      case 'tell': {
        const { attack, foe } = e.tell;
        warn(WARNING[attack.strike], foe.chest, attack.heavy);
        const cue = CALL[attack.id];
        if (cue) at(cue[0], foe.chest, { pitch: cue[1], volume: 0.9 });
        break;
      }
      // (a light is no blow, and has a warning all the same)
      case 'lit': warn(WARNING.mark, e.foe.chest); break;
      case 'strike': {
        const { attack, foe, spot } = e.tell;
        const id = attack.phantom ? 'cart' : attack.id === 'ripple' ? 'crossbow_chain' : attack.ground ? 'flame_burst' : BLOW[attack.strike];
        if (id) at(id, spot ?? foe.chest, attack.heavy ? { pitch: 0.8 } : {});
        break;
      }
      case 'sever': at(e.foe.variant === 'blue_rupture' ? 'lever' : 'thunder_crack', e.at, { volume: 0.8 }); break;
      case 'spar': at('hit_armor', e.at, { volume: 0.7, pitch: 1.15 }); break;
      case 'beat': {
        // once for all of them, from the nearest: it is one beat
        const h = fight.hero.pos, far = (p: Vec3) => Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z);
        const near = fight.foes.filter((f) => f.kind.hops && f.awake && f.alive).sort((a, b) => far(a.pos) - far(b.pos))[0];
        if (near) at('hop_beat', near.pos);
        break;
      }
      case 'wake': { const f = fight.foes.find((x) => x.den === e.den && x.awake); at('enemy_alert', f?.chest); break; }
      case 'rise': at('jiangshi_groan', e.foe.pos); break;
      case 'kill': {
        if (e.cause === 'lost' || e.cause === 'gave_up') break;
        const surface = struckSurface(e.foe);
        if (surface === 'machine') at('enemy_die', e.foe.pos);
        else at('body_fall', e.foe.pos, { pitch: surface === 'plate' ? .84 : 1, volume: surface === 'plate' ? 1 : .81 });
        break;
      }
      case 'stagger': {
        // The contact is heard on the hit. The buckling suit follows it.
        const family: string = e.foe.kind.family;
        if (family !== 'machine') at('coat', e.foe.chest, { delay: .04, volume: .45, pitch: .82 });
        break;
      }
      case 'thrown': at('hit_armor', e.foe.chest, { pitch: 0.75 }); break;
      case 'broken': at('crit', e.foe.chest, { pitch: 0.6, volume: 1.2 }); break;
      case 'guard': at('jian_swing', undefined, { pitch: 1.6, volume: 0.5 }); break;
      case 'parry':
        at('parry', e.at, { volume: e.near ? 1.3 : .8, pitch: e.near ? 1 : 1.3 });
        at('blade_clash', e.at, { pitch: e.near ? .91 : .74, volume: e.near ? 1.25 : .83 });
        break;
      case 'finish': at('boss_slam', e.foe.chest, { pitch: 1.25 }); break;
      case 'hurt': at('hurt'); break;
      case 'boss': { const [id, o] = BOSS[e.what]; at(id, e.at, o); break; }
      case 'hero_down': at('death'); break;
      case 'evade': if (e.slip) at('wind_rush', undefined, { volume: 0.5 }); break;
      // ---- the hero
      case 'swing': {
        const { facing } = fight.hero, act = fight.fighter.act;
        const yaw = act?.yaw ?? facing, x = Math.sin(yaw), z = Math.cos(yaw);
        const back = e.move === 'back cut' || e.move.startsWith('left');
        const side = (back ? -1 : 1) * (e.move.includes('thrust') ? .16 : .56);
        const long = e.weapon === 'guandao';
        const pitch = e.weapon === 'butterfly' ? 1.21 : e.heavy ? .84 : back ? 1.06 : 1;
        const wind = act ? act.move.wind - act.t : .15;
        // First the sleeve at the shoulder, then the tip over the other
        // side just before contact. A thrust stays close to the centreline.
        sweep(fight,out,long?'guandao_swing':'jian_swing',-z*side,1.21,x*side,pitch);
        const ahead = long ? 1.5 : 1;
        sweep(fight,out,'blade_air',z*side+x*ahead,1.22,z*ahead-x*side,
          long ? .77 : pitch, Math.max(0,Math.min(.29,wind-.065)), long || e.heavy ? .9 : .66);
        break;
      }
      case 'hit': {
        const h = e.hit;
        if (h.weapon === 'firework' && !h.blocked) break;
        const surface = struckSurface(h.foe), steel = surface === 'machine', armor = surface === 'plate';
        const blade = !isRanged(h.weapon) && h.weapon !== 'hook' && h.weapon !== 'drop';
        const main = h.blocked ? 'block' : h.crit ? 'crit' : h.weapon === 'rail-rifle' ? 'thunder_crack' :
          !blade ? 'jian_hit' : steel ? 'hit_metal' : h.weapon === 'guandao' ? 'guandao_hit' :
          h.heavy ? 'jian_heavy' : armor ? 'hit_armor' : 'jian_hit';
        at(main, h.at, CHAIN[h.move] ?? {});
        if (blade) {
          if (steel || h.blocked) at('blade_clash', h.at, { pitch: h.blocked ? .64 : .8, volume: h.heavy ? .9 : .56 });
          else at('blade_cut', h.at, { pitch: h.heavy ? .76 : armor ? .88 : 1, volume: h.heavy || h.killed ? 1.03 : armor ? .57 : .85 });
        }
        if (h.killed && !h.blocked && !h.heavy && !isRanged(h.weapon)) at('jian_heavy', h.at, { pitch: 1.12, volume: .7 });
        break;
      }
      case 'clang': {
        if (!e.wall) { at('hit_metal'); break; }
        const { at:point, floor, heavy, fixture } = e.wall;
        const k = rebound[floor], load = heavy ? 1 : .77;
        // Strike harder and the mounting still rings at its own pitch.
        // A check near the hand damps more of the blade's separate ring.
        const sound = fixture==='rail' ? 'blade_rail' : fixture==='post' ? 'blade_post' : WALL[floor];
        at(sound,point,{ pitch:fixture ? 1 : heavy ? .84 : 1.04, volume:load });
        const ring = load*(.07+.59*k)*(fixture==='rail' ? .69 : 1);
        at('blade_clash',point,{ pitch:heavy ? .79 : .98, volume:ring, delay:.008 });
        break;
      }
      case 'draw': at('weapon_swap'); break;
      case 'fire': at(e.weapon === 'firework' ? 'firework_launch' : e.weapon === 'rail-rifle' ? 'thunder_shot' : 'crossbow_shot', undefined, e.charged ? { pitch: .75, volume: 1.3 } : {}); break;
      case 'blast': at('firework_burst', e.at, e.charged ? { pitch: .82, volume: 1.2 } : {}); break;
      case 'charged': at('crossbow_charge', undefined, { pitch: e.weapon === 'rail-rifle' ? .76 : e.weapon === 'firework' ? 1.25 : 1 }); break;
      case 'reload': at('crossbow_reload', undefined, { pitch: (e.done ? 1.2 : 1) * (e.weapon === 'rail-rifle' ? .73 : e.weapon === 'firework' ? 1.28 : 1) }); break;
      case 'arc': at('crossbow_chain', e.to); break;
      case 'yank': at('grapple_hit', e.foe.chest); break;
      case 'drop_strike': at('land_heavy', e.at, { volume: 1.3 }); break;
    }
  });
}
