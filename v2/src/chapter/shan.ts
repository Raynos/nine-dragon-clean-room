import type { Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import type { Game } from '../game/game';
import { M } from '../metrics';
import type { PersonId } from '../quests/people';
import type { ChapterLine } from './dialogue';

const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const hidden = { x: -1000, y: -5000, z: -1000 };
/** Shan can lag behind, take a parallel stair or catch up off camera. Never
 * teleport in front of the player, into a conversation or onto their landing. */
export class Partner {
  private path: Vec[] = [];
  private next = 0;
  private last = 0;
  private gone = false;
  private walking = false;
  private away = 0;
  constructor(private readonly g: Game) {
    if (g.log.flag('shot')) this.remove();
    else {
      const p = g.at('dragon-gate-square:spawn');
      g.folk.put('shan', { x: p.x + 2.2, y: p.y, z: p.z + 1.25 }, Math.PI / 2);
      const at = g.at('dragon-gate-square:qiao');
      g.folk.put('qiao', { x: at.x, y: at.y, z: at.z - 1.5 }, 0);
    }
  }
  remove(): void {
    if (this.gone) return;
    this.gone = true;
    for (const id of ['shan', 'qiao'] as PersonId[]) this.g.folk.put(id, hidden, 0);
    this.g.hushPartner();
    this.path = [];
  }
  tick(look: Look): void {
    const g = this.g;
    if (this.gone) return;
    if (g.log.flag('shot')) return this.remove();
    const h = g.hero.pos, actor = g.folk.of('shan'), p = actor.pos, d = dist(p, h), v = g.hero.vel;
    if (g.box || g.framed || g.shop || g.fight.fighter.down) return;
    const { time, nav } = g;
    const active = Math.hypot(v.x, v.z) > .65;
    const dir = active ? Math.atan2(v.x, v.z) : look.yaw + Math.PI;
    const say = (flag: string, ...lines: ChapterLine[]) => {
      if (g.log.flag(flag) || g.fight.fighting || time - this.last < 5 || d > 9 || g.saying) return;
      g.log.raise(flag);
      for (const line of lines) g.bark(line);
      this.last = time;
    };
    const near = (which: string, n: number) => dist(h, g.at('dragon-gate-square:' + which)) < n;
    if (near('radio', 5)) say('shan-fm', 'shan.radio');
    else if (near('ladder', 10)) say('shan-roof', 'shan.up', 'you.bend', 'shan.brakes');
    else if (h.y > 253 && h.x < -60) say('shan-climb', 'shan.long');
    else if (near('seven', 6)) say('shan-seven', 'shan.seven', 'seven.before');
    else if (near('mei', 6) && !g.log.flag('mei-safe')) say('shan-wrist', 'shan.mei');
    if (time >= this.next && g.hero.grounded) {
      this.next = time + (d > 15 ? .65 : .26);
      const forward = g.fight.fighting ? -5 : active ? .8 : .35;
      let to: Vec | null = null;
      for (const side of [1.45, -1.45, 1.9, -1.9]) {
        const candidate = nav.nearest({ x: h.x + Math.sin(dir) * forward - side * Math.cos(dir),
          y: h.y, z: h.z + Math.cos(dir) * forward + side * Math.sin(dir) }, .85);
        if (candidate && dist(candidate, h) > 1 && nav.lineClear(h, candidate)) { to = candidate; break; }
      }
      this.path = to && d < 35 ? nav.lineClear(p, to) ? [to] : nav.path(p, to, 5200) ?? [] : [];
    }
    this.away = d > 15 || d > 5 && !this.path.length ? this.away + M.tick : 0;
    if (this.away > 1.15 && g.hero.grounded && !g.fight.fighting) {
      const dx = Math.sin(look.yaw), dz = Math.cos(look.yaw);
      const unseen = (v: Vec) => (v.x - h.x) * dx + (v.z - h.z) * dz > 1.8 || !!g.fight.phys.cast(h.x, h.y + 1.6, h.z,
        (v.x - h.x) / d, (v.y - h.y) / d, (v.z - h.z) / d, d - 1);
      if (unseen(p)) for (const back of [10, 7, 5]) {
        const q = nav.nearest({ x: h.x + back * dx, y: h.y, z: h.z + back * dz }, 1.8);
        if (q && nav.path(q, h, 2000)) {
          Object.assign(p, q); this.path = []; this.next = 0; this.away = 0; break;
        }
      }
    }
    const q = this.path[0];
    if (!q) { this.walking = false; return; }
    const dx = q.x - p.x, dz = q.z - p.z, length = Math.hypot(dx, dz);
    if (length < (this.path.length > 1 ? .22 : active || this.walking ? .34 : 1)) {
      this.path.shift(); this.walking = false;
      return;
    }
    const by = Math.min(length, M.tick * Math.min(10.5, 2.4 + d * .7 + (active ? Math.hypot(v.x, v.z) * .45 : 0)));
    const x = p.x + dx / length * by, z = p.z + dz / length * by;
    const floor = nav.nearest({ x, y: p.y + (q.y - p.y) * by / length, z }, .85);
    if (!floor || Math.hypot(x - h.x, z - h.z) < .8 || Math.abs(floor.y - p.y) > .56) {
      this.path = []; return;
    }
    Object.assign(p, { x, z, y: floor.y });
    actor.facing += angDiff(actor.facing, Math.atan2(dx, dz)) * .31;
    actor.walking = this.walking = true;
  }
}
