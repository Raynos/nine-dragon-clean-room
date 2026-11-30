// Weather and happenings: the drizzle that never quite stops, downpours, the typhoon that takes your
// glide, and the things that strike a street for a while (blackouts, raids, processions, festivals).
import * as THREE from 'three';
import type { Game } from './game';
import type { Enemy } from '../actors/enemy';
import { shared } from '../render/shared';
import { audio } from './audio';
import { PK } from '../fx/fx';
import { LEVELS } from './constants';
import type { HappeningDef } from '../game/types';

type Kind = 'dry' | 'drizzle' | 'downpour' | 'typhoon';
const RAIN: Record<Kind, number> = { dry: 0.06, drizzle: 0.5, downpour: 1, typhoon: 1.35 };

export class Weather {
  kind: Kind = 'drizzle';
  private forced: Kind | null = null;
  private forcedT = 0;
  private timer = 70;
  private rain = 0.5;
  private wet = 0.85;
  private flash = 0;
  private boltT = 6;
  private gust = 0;
  private t = 0;
  wind = new THREE.Vector3();
  /** 0..1 how hard the typhoon is blowing */
  storm = 0;

  constructor(private game: Game) {
    game.weather = this;
  }
  /** hold a kind of weather for a while (happenings, the final fight) */
  force(kind: string, sec = 1.5) {
    this.forced = kind as Kind; this.forcedT = Math.max(this.forcedT, sec);
  }
  calm() {
    this.forced = null; this.forcedT = 0; this.kind = 'drizzle'; this.timer = 120;
  }

  update(dt: number, real: number) {
    const g = this.game, pl = g.player, cam = g.cam.cam.position, lv = g.level;
    this.t += real;
    // ---- what the sky is doing
    if (this.forcedT > 0) { this.forcedT -= real; if (this.forcedT <= 0) this.forced = null; }
    this.timer -= real;
    if (this.timer <= 0) {
      this.timer = 80 + Math.random() * 120;
      const r = Math.random(), high = lv >= 8;
      this.kind = r < 0.16 ? 'dry' : r < (high ? 0.5 : 0.68) ? 'drizzle' : 'downpour';
    }
    const kind = this.forced ?? this.kind;
    // the Sump is under eight streets: what falls there is drip, not rain
    const depth = lv === 1 ? 0.35 : lv === 2 ? 0.6 : 1;
    this.rain += (RAIN[kind] * depth - this.rain) * Math.min(1, real * 0.5);
    this.wet += ((kind === 'dry' ? 0.55 : 1) - this.wet) * Math.min(1, real * 0.05);
    this.storm += ((kind === 'typhoon' ? 1 : 0) - this.storm) * Math.min(1, real * 0.6);

    // ---- wind: gusts that lean on you; in a typhoon, enough to take an umbrella
    this.gust += real * (0.25 + this.storm * 0.4);
    const wa = Math.sin(this.gust * 0.37) * 2.2 + this.gust * 0.11, wk = (0.6 + 0.4 * Math.sin(this.gust * 1.7)) * (this.rain * 1.2 + this.storm * 9);
    this.wind.set(Math.cos(wa) * wk, 0, Math.sin(wa) * wk);
    const open = pl.pos.y > g.levelFloor + 20 || lv >= 8 ? 1 : 0.35;
    pl.wind.set(this.wind.x * 0.28 * this.storm * open, 0, this.wind.z * 0.28 * this.storm * open);
    const blocked = this.storm > 0.4;
    if (blocked && !pl.glideBlocked && pl.st === 'glide') g.hud.toast('颱 · The typhoon takes your umbrella', 0x9ad0e0);
    pl.glideBlocked = blocked;

    // ---- lightning
    this.flash = Math.max(0, this.flash - real * 3.2);
    this.boltT -= real * (kind === 'typhoon' ? 3 : kind === 'downpour' ? 1 : 0.15);
    if (this.boltT <= 0 && lv >= 3) {
      this.boltT = 5 + Math.random() * 9;
      this.flash = 0.7 + Math.random() * 0.5;
      const near = Math.random() < 0.3 + this.storm * 0.4;
      setTimeout(() => g.sfx(near ? 'thunder_near' : 'thunder_far', undefined, near ? 0.8 : 0.6), near ? 180 : 1200);
    }
    const u = shared.uWorldFx.value;
    u.y = this.wet; u.z = Math.min(1, this.rain); u.w = this.flash * (0.35 + 0.65 * Math.random());

    // ---- the rain itself: streaks in a drum around the camera
    const n = this.rain * 1300 * real;
    const fx = g.fx, vx = this.wind.x * 1.6, vz = this.wind.z * 1.6;
    let k = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    const fwd = g.cam.fwd;
    while (k-- > 0) {
      const a = Math.random() * 6.283, r = 1.5 + Math.sqrt(Math.random()) * 17;
      const x = cam.x + fwd.x * 7 + Math.cos(a) * r - vx * 0.25, z = cam.z + fwd.z * 7 + Math.sin(a) * r - vz * 0.25;
      fx.one(PK.Rain, x, cam.y + 5 + Math.random() * 7, z, vx, -24 - Math.random() * 6, vz, 0.55, 0.045, 0.045, 0xc4d8f0, 1.7 + this.storm * 0.6);
    }
    // splashes on the ground near the Courier in heavy rain
    if (this.rain > 0.7 && Math.random() < real * 26 * this.rain) {
      const a = Math.random() * 6.283, r = 1 + Math.random() * 9;
      const x = pl.pos.x + Math.cos(a) * r, z = pl.pos.z + Math.sin(a) * r;
      fx.one(PK.Ring, x, pl.pos.y + 0.06, z, 0, 0, 0, 0.35, 0.05, 0.5, 0xbfd8f0, 0.6);
    }
    audio.loop('rain', Math.min(1, this.rain) * 0.75);
    audio.loop('storm', this.storm * 0.9);
    void dt;
  }
}

// ---------------------------------------------------------------- happenings
interface Live { def: HappeningDef; left: number; mobs: Enemy[]; count: number; of: number; at: THREE.Vector3; mark: { p: THREE.Vector3; label: string; cls: string } | null; fw: number; }

export class Happenings {
  live: Live | null = null;
  private idle = 150;
  private tick = 0;

  constructor(private game: Game) {
    game.startHappening = (id) => this.start(id, true);
    game.onKill.push((e) => this.onKill(e));
  }

  private defOf(id: string) { return this.game.rpg.content.happenings.find((h) => h.id === id); }

  start(id: string, forced = false) {
    const g = this.game, def = this.defOf(id);
    if (!def || this.live?.def.id === id) return;
    if (this.live) this.end(false);
    if (!forced && !def.levels.includes(g.level)) return;
    // forced ones wait for their level
    if (forced && !def.levels.includes(g.level)) { this.pending = id; return; }
    const pl = g.player.pos;
    // somewhere up the street from the Courier
    const a = Math.random() * 6.283, at = new THREE.Vector3(pl.x + Math.cos(a) * 22, pl.y, pl.z + Math.sin(a) * 22);
    at.y = g.groundY(at.x, at.z, pl.y + 3);
    if (Math.abs(at.y - pl.y) > 4) at.copy(pl);
    const live: Live = { def, left: def.durationSec, mobs: [], count: 0, of: def.goal && 'count' in def.goal ? def.goal.count : 0, at, mark: null, fw: 0 };
    for (const s of def.spawn ?? []) {
      const pack = g.enemies.spawnPack(s.typeId, s.count, at.x, at.y, at.z, { radius: 13, place: `happening:${def.id}` });
      for (const e of pack) { e.aggro = def.effect !== 'ghost_procession'; e.leash = 70; }
      live.mobs.push(...pack);
    }
    if (live.mobs.length) { live.mark = { p: at, label: def.name, cls: 'bounty' }; g.world.extraMarks.push(live.mark); }
    this.live = live;
    g.hud.banner(def.zh, def.name, def.desc.split('. ')[0]);
    switch (def.effect) {
      case 'blackout': g.sfx('blackout_down'); break;
      case 'typhoon': g.sfx('thunder_near'); break;
      case 'steam_burst': g.sfx('flame_burst', pl); break;
      default: g.sfx('gong');
    }
    this.html();
  }
  private pending: string | null = null;

  private onKill(e: Enemy) {
    const l = this.live;
    if (!l || !l.def.goal || l.def.goal.type !== 'kill') return;
    const goal = l.def.goal;
    const mine = l.mobs.includes(e) || (goal.typeId ? e.spec.typeId === goal.typeId : goal.archetype ? e.spec.archetype === goal.archetype : false);
    if (!mine) return;
    if ((goal.typeId && e.spec.typeId !== goal.typeId) || (goal.archetype && e.spec.archetype !== goal.archetype)) return;
    l.count++;
    this.html();
    if (l.count >= l.of) this.end(true);
  }

  private end(won: boolean) {
    const g = this.game, l = this.live;
    if (!l) return;
    this.live = null;
    if (l.mark) { const k = g.world.extraMarks.indexOf(l.mark); if (k >= 0) g.world.extraMarks.splice(k, 1); }
    if (won) {
      g.rpg.dispatch({ type: 'happening_cleared', id: l.def.id });
      g.hud.banner('平', `${l.def.name} is over`, 'The street remembers');
      g.sfx('quest_done');
    } else g.hud.toast(`${l.def.name} passes`, 0xaab4c8);
    if (l.def.effect === 'blackout') g.sfx('blackout_up');
    this.idle = 240 + Math.random() * 240;
    g.world.setExtra('');
  }

  private html() {
    const l = this.live;
    if (!l) return;
    const m = Math.floor(l.left / 60), s = Math.floor(l.left % 60);
    const goal = l.def.goal ? `<div class="to"><u></u><span>${l.def.goal.text}${l.of > 1 ? ` <em>${l.count}/${l.of}</em>` : ''}</span></div>` : '<div class="to"><u></u><span>Enjoy it while it lasts</span></div>';
    this.game.world.setExtra(`<div class="hp"><div class="tq bounty"><i>事</i><b>${l.def.name}</b><s>${m}:${s < 10 ? '0' : ''}${s}</s></div>${goal}</div>`);
  }

  update(dt: number, real: number) {
    const g = this.game, pl = g.player, l = this.live;
    const u = shared.uWorldFx.value;
    // world effects ease in and out
    const fx = l?.def.effect;
    u.x += ((fx === 'blackout' ? 0.04 : 1) - u.x) * Math.min(1, real * (fx === 'blackout' ? 3 : 1.2));
    g.city.fogMul += ((fx === 'steam_burst' ? 2.6 : fx === 'ghost_procession' ? 1.7 : 1) - g.city.fogMul) * Math.min(1, real * 0.8);
    if (fx === 'typhoon') g.weather?.force('typhoon');
    if (this.pending && this.defOf(this.pending)?.levels.includes(g.level) && g.build?.level === g.level) { const id = this.pending; this.pending = null; this.start(id, true); }
    if (l) {
      l.left -= real;
      if (fx === 'steam_burst' && Math.random() < real * 8) { const a = Math.random() * 6.283, r = 3 + Math.random() * 14; g.fx.puff({ x: pl.pos.x + Math.cos(a) * r, y: pl.pos.y + 0.4, z: pl.pos.z + Math.sin(a) * r }, 0xdfe8f0, 3, 2.4); }
      if (fx === 'lantern_festival') { l.fw -= real; if (l.fw <= 0) { l.fw = 1.2 + Math.random() * 2.4; const a = Math.random() * 6.283, r = 20 + Math.random() * 40; g.fx.firework(new THREE.Vector3(pl.pos.x + Math.cos(a) * r, pl.pos.y + 22 + Math.random() * 14, pl.pos.z + Math.sin(a) * r), 1 + Math.random()); g.sfx('firework_burst', undefined, 0.35); } }
      // a happening with nothing to beat pays out for being there
      if (!l.def.goal && l.left < l.def.durationSec - 40) { this.end(true); return; }
      // left the level, or it ran out
      if (l.left <= 0 || !l.def.levels.includes(g.level)) { this.end(false); return; }
      this.tick -= real;
      if (this.tick <= 0) { this.tick = 1; this.html(); }
      return;
    }
    // ---- something may start
    if (g.dungeons.fight || g.dragon.active || pl.dead || g.dialogue.active || !g.build || g.rpg.state.level < 3) return;
    if (g.isCalm(pl.pos.x, pl.pos.z)) return;
    this.idle -= real;
    if (this.idle > 0) return;
    this.idle = 60;
    const opts = g.rpg.content.happenings.filter((h) => h.levels.includes(g.level) && h.id !== 'typhoon');
    if (!opts.length || Math.random() < 0.35) return;
    this.start(opts[Math.floor(Math.random() * opts.length)].id);
    void dt; void LEVELS;
  }
}
