// What a fight sounds like: combat/events.ts in, engine.play out. Placeholder sounds, synthesised. The rule it keeps: every
// telegraph is heard the moment it is shown, from where it will come, and no two at once are heard as one.
import type { BossCue } from '../combat/boss';
import { isRanged } from '../combat/data';
import type { Fight } from '../combat/fight';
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

export interface Speaker { play(id: SfxId, opts?: PlayOpts): void }

/** Call once for a fight. All sounds come from its events, so a bot's fight and a replay sound the same. */
export function fightCues(fight: Fight, out: Speaker): void {
  const next = new Map<SfxId, number>();
  const warn = (id: SfxId, pos: Vec3, heavy = false) => {
    const t = Math.max(fight.time, next.get(id) ?? 0);
    next.set(id, t + APART);
    out.play(id, { pos: { ...pos }, delay: t - fight.time, ...(heavy ? { pitch: 0.8, volume: 1.3, hush: LONG } : {}) });
  };
  const at = (id: SfxId, pos?: Vec3, o: PlayOpts = {}) => out.play(id, pos ? { ...o, pos: { ...pos } } : o);

  fight.on((e) => {
    switch (e.type) {
      // ---- the foes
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
      case 'kill': at('enemy_die', e.foe.pos); break;
      case 'stagger': at('hit_armor', e.foe.chest); break;
      case 'thrown': at('hit_armor', e.foe.chest, { pitch: 0.75 }); break;
      case 'broken': at('crit', e.foe.chest, { pitch: 0.6, volume: 1.2 }); break;
      case 'guard': at('jian_swing', undefined, { pitch: 1.6, volume: 0.5 }); break;
      case 'parry': at('parry', e.at, { volume: e.near ? 1.3 : 0.8, pitch: e.near ? 1 : 1.3 }); break;
      case 'finish': at('boss_slam', e.foe.chest, { pitch: 1.25 }); break;
      case 'hurt': at('hurt'); break;
      case 'boss': { const [id, o] = BOSS[e.what]; at(id, e.at, o); break; }
      case 'hero_down': at('death'); break;
      case 'evade': if (e.slip) at('wind_rush', undefined, { volume: 0.5 }); break;
      // ---- the hero
      case 'swing': at('jian_swing', undefined, { pitch: e.weapon === 'butterfly' ? 1.35 : e.weapon === 'guandao' ? (e.heavy ? .63 : .83) : e.heavy ? .8 : 1 }); break;
      case 'hit': {
        const h = e.hit;
        if (h.weapon === 'firework' && !h.blocked) break;
        at(h.blocked ? 'block' : h.crit ? 'crit' : h.weapon === 'rail-rifle' ? 'thunder_crack' : h.heavy ? 'jian_heavy' : 'jian_hit', h.at, CHAIN[h.move] ?? {});
        // (the one that ends a man has weight under it)
        if (h.killed && !h.blocked && !h.heavy && !isRanged(h.weapon)) at('jian_heavy', h.at, { pitch: 1.12, volume: 0.7 });
        break;
      }
      case 'clang': at('hit_metal'); break;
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
