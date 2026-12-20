// What a fight sounds like: combat/events.ts in, engine.play out. Placeholder sounds, synthesised. The rule it keeps: every
// telegraph is heard the moment it is shown, from where it will come, and no two at once are heard as one.
import type { BossCue } from '../combat/boss';
import type { Fight } from '../combat/fight';
import type { Strike } from '../foes/data';
import type { PlayOpts, SfxId, Vec3 } from './types';

/** the warning of each way a blow can land */
export const WARNING = { arc: 'tell_arc', ring: 'tell_ring', shot: 'tell_shot', pull: 'tell_pull', leap: 'tell_leap', dash: 'tell_dash', smoke: 'tell_smoke', mark: 'tell_mark', call: 'tell_call' } as const satisfies Record<Strike, SfxId>;
/** and the blow itself */
const BLOW: Record<Strike, SfxId | null> = { arc: 'enemy_swing', ring: 'boss_slam', shot: 'enemy_shot', pull: 'ropedart_swing', leap: 'land_heavy', dash: 'enemy_swing', smoke: 'lantern_pop', mark: null, call: null };
/** two of the same warning are this far apart (s); the engine drops a sound asked for twice within 0.03 s */
const APART = 0.09;

/** what is heard of a boss (combat/boss.ts): his cape, his landing, the glass, the steam */
const BOSS: Record<BossCue, readonly [SfxId, PlayOpts]> = {
  enter: ['umbrella_open', { pitch: 0.6, volume: 1.4 }], land: ['boss_slam', { volume: 1.3 }], cape: ['umbrella_open', { pitch: 0.75, volume: 1.4 }], glass: ['lightning_strike', { pitch: 1.5, volume: 0.9 }],
  hiss: ['tell_smoke', { pitch: 1.3 }], blow: ['flame_burst', { pitch: 0.8, volume: 1.1 }], caught: ['crit', { pitch: 0.7, volume: 1.2 }], thrown: ['wind_rush', { volume: 1.1 }], over: ['gong', { volume: 1.2 }],
};

export interface Speaker { play(id: SfxId, opts?: PlayOpts): void }

/** Call once for a fight. All sounds come from its events, so a bot's fight and a replay sound the same. */
export function fightCues(fight: Fight, out: Speaker): void {
  const next = new Map<SfxId, number>();
  const warn = (id: SfxId, pos: Vec3, heavy = false) => {
    const t = Math.max(fight.time, next.get(id) ?? 0);
    next.set(id, t + APART);
    out.play(id, { pos: { ...pos }, delay: t - fight.time, ...(heavy ? { pitch: 0.8, volume: 1.3 } : {}) });
  };
  const at = (id: SfxId, pos?: Vec3, o: PlayOpts = {}) => out.play(id, pos ? { ...o, pos: { ...pos } } : o);

  fight.on((e) => {
    switch (e.type) {
      // ---- the foes
      case 'tell': warn(WARNING[e.tell.attack.strike], e.tell.foe.chest, e.tell.attack.heavy); break;
      case 'strike': { const id = BLOW[e.tell.attack.strike]; if (id) at(id, e.tell.foe.chest, e.tell.attack.heavy ? { pitch: 0.8 } : {}); break; }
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
      case 'swing': at('jian_swing', undefined, { pitch: e.weapon === 'butterfly' ? 1.35 : e.heavy ? 0.8 : 1 }); break;
      case 'hit': at(e.hit.blocked ? 'block' : e.hit.crit ? 'crit' : e.hit.heavy ? 'jian_heavy' : 'jian_hit', e.hit.at); break;
      case 'clang': at('hit_metal'); break;
      case 'draw': at('weapon_swap'); break;
      case 'fire': at('crossbow_shot', undefined, e.charged ? { pitch: 0.75, volume: 1.3 } : {}); break;
      case 'charged': at('crossbow_charge'); break;
      case 'reload': at('crossbow_reload', undefined, { pitch: e.done ? 1.2 : 1 }); break;
      case 'arc': at('crossbow_chain', e.to); break;
      case 'yank': at('grapple_hit', e.foe.chest); break;
      case 'drop_strike': at('land_heavy', e.at, { volume: 1.3 }); break;
    }
  });
}
