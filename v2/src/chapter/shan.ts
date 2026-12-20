import type { Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import type { Game } from '../game/game';
import { M } from '../metrics';
import { BLUE_WINDOW, NOODLE_PENCIL, SHOE_REST } from '../places/stack/shan';
import type { SceneLens } from '../scene/player';
import { aim } from '../scene/shot';
import type { PersonId } from '../quests/people';
import type { Beat } from '../quests/types';
import type { Live } from '../town/crowd';
import type { Offer } from './chapter';
import type { ChapterLine } from './dialogue';

export const PROMISE_FLAGS = ['day-fishing','day-no','day-off','day-reminder','day-shoe','day-towel','day-pencil'];
const replies = {
  choose: [
    { say:'you.fishing', flag:'day-fishing', then:['shan.pier','you.bucket','shan.bucket'] },
    { say:'you.nothing', flag:'day-no', then:['shan.again','you.again','shan.good'] },
  ],
} satisfies Beat;
const promise: Beat[] = [
  'shan.book','you.ear','shan.other-ear','you.book','shan.line','you.jobs','shan.blank',
  'shan.deal','you.off','shan.sleep','you.sunrise','shan.door',replies,
  'you.knocking','shan.knock','you.beside','shan.beside',
];
const shoe: ChapterLine[] = ['shan.breather','you.shoe','shan.seam','you.tooth','shan.fare','you.home','shan.blue'];

const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const hidden = { x: -1000, y: -5000, z: -1000 };
type Walker = Pick<Live, 'pos' | 'vel' | 'doing'>;
/** Shan can lag behind, take a parallel stair or catch up off camera. Never
 * teleport in front of the player, into a conversation or onto their landing. */
export class Partner {
  traffic?: Iterable<Walker>;
  private crossing: Walker | null = null;
  private yieldUntil = 0;
  private checkTrafficAt = 0;
  private glance: { item:'window'|'pencil'; from:Vec; waiting:boolean } | null=null;
  private path: Vec[] = [];
  private next = 0;
  private last = 0;
  private gone = false;
  private walking = false;
  private away = 0;
  constructor(private readonly g: Game) {
    if (g.log.flag('shot')) this.remove();
    else {
      const entry = g.at('dragon-gate-square:spawn'), h = g.hero.pos;
      const at = g.at('dragon-gate-square:qiao');
      const table = { x: at.x, y: at.y, z: at.z - 1.5 };
      // Restore the companion before the resumed street is shown, on the player's side of any wall or drop.
      const beside = dist(entry, h) > 5 ? this.resumeBeside(table) : null;
      const p = beside ?? { x: entry.x + 2.2, y: entry.y, z: entry.z + 1.25 };
      g.folk.put('shan', p, beside ? Math.atan2(h.x - p.x, h.z - p.z) : Math.PI / 2);
      g.folk.put('qiao', table, 0);
    }
  }
  private resumeBeside(table: Vec): Vec | null {
    const { hero, nav } = this.g, h = nav.nearest(hero.pos, .8);
    if (!h) return null;
    for (const side of [Math.PI / 2, -Math.PI / 2, Math.PI, 3 * Math.PI / 4, -3 * Math.PI / 4, 0]) {
      const yaw = hero.facing + side;
      const p = nav.nearest({ x: h.x + 1.8 * Math.sin(yaw), y: h.y, z: h.z + 1.8 * Math.cos(yaw) }, .55);
      if (p && Math.abs(p.y - h.y) < .45 && dist(p, h) > 1.2 && dist(p, table) > 1 && nav.lineClear(h, p)) return p;
    }
    return null;
  }
  /** Talk on the walk or when they choose to take the table. The delivery
   * remains untouched if they talk on the street. A saved answer can be
   * replayed after an interruption without asking the question again. */
  conversation(table: boolean): { lines: Beat[]; flag: string } | null {
    const {log,hero}=this.g;
    if (this.gone || log.flag('shot')) return null;
    if (!log.flag('day-off')) {
      const answered=log.flag('day-fishing') || log.flag('day-no');
      return {lines: answered ? promise.slice(promise.indexOf(replies)) : promise, flag:'day-off'};
    }
    if (table) return null;
    if (!log.flag('day-shoe') && this.onRoof(hero.pos)) return {lines:shoe,flag:'day-shoe'};
    if (!log.flag('day-reminder')) return {lines:[log.flag('day-fishing')?'shan.remind-boat':'shan.remind-no'],flag:'day-reminder'};
    return null;
  }
  private onRoof(p:Vec) {
    return p.y>263.5 && p.y<268.4 && p.x>=-90.3 && p.x<=-71.7 && p.z>=-38.3 && p.z<=-21.7;
  }
  canAnswerRadio(): boolean {
    const g = this.g, h = g.hero.pos, p = g.folk.of('shan').pos;
    return !this.gone && !g.log.flag('shot') && !g.fight.fighting && Math.abs(h.y - p.y) < 1.5
      && dist(h, p) < 5 && dist(h, g.at('dragon-gate-square:radio')) < 4.5;
  }
  get yielding(): boolean { return !!this.crossing && this.g.time < this.yieldUntil; }

  private yieldToTraffic(p: Vec, vx: number, vz: number): boolean {
    const g = this.g, t = g.time;
    if (!this.traffic || !g.hero.grounded || g.fight.fighting || dist(p, g.hero.pos) > 6) {
      this.crossing = null;
      return false;
    }
    if (this.yielding && this.crossing?.doing === 'walk') {
      const q = this.crossing.pos, actor = g.folk.of('shan');
      actor.facing += angDiff(actor.facing, Math.atan2(q.x - p.x, q.z - p.z)) * .23;
      return true;
    }
    this.crossing = null;
    if (t < this.checkTrafficAt) return false;
    this.checkTrafficAt = t + .12;
    for (const walker of this.traffic) {
      if (walker.doing !== 'walk' || Math.abs(walker.pos.y - p.y) > .85) continue;
      const x = walker.pos.x - p.x, z = walker.pos.z - p.z, range = x * x + z * z;
      if (range < .9 ** 2 || range > 4 ** 2) continue;
      // Predict when their walking paths come closest over the next few steps.
      const dx = walker.vel.x - vx, dz = walker.vel.z - vz;
      const meet = -(x * dx + z * dz) / (dx * dx + dz * dz);
      if (!(meet > .08 && meet < .65) || Math.hypot(x + dx * meet, z + dz * meet) > .72) continue;
      if (!g.nav.lineClear(p, walker.pos)) continue;
      this.crossing = walker;
      this.yieldUntil = t + .62;
      this.checkTrafficAt = t + 2.5;
      return true;
    }
    return false;
  }
  private remember(item:'window'|'pencil') {
    this.glance={item,from:{...this.g.hero.pos},waiting:true};
  }
  get pencilVisible():boolean {
    const l=this.g.log;
    return l.flag('shot') && l.flag('day-off') && (!l.flag('day-pencil') || this.glance?.item==='pencil');
  }
  // A held look, never a lock. Walking away cuts back to the player.
  detail(aspect:number):SceneLens|null {
    const g=this.g, glance=this.glance, h=g.hero.pos;
    if (glance && (dist(h,glance.from)>.28 || g.box || g.fight.fighting
        || g.framed || g.fight.fighter.down || g.riding || g.shop)) this.glance=null;
    if (this.glance) {
      // Finish the previous speaker before cutting to the thing they see.
      if(g.saying?.id===(this.glance.item==='window'?'you.empty':'you.pencil')) this.glance.waiting=false;
      else if (this.glance.waiting && g.saying) return null;
      else this.glance=null;
    }
    const show=g.box?.now?.id==='shan.blue' && this.onRoof(h) ? 'window' : this.glance?.item;
    if (!show) return null;
    if (show==='window') {
      const eye={x:-78.9,y:268.83,z:-33.48}, p=BLUE_WINDOW;
      // The cloth hangs just past the sill. Leave the lower hem above the
      // dialogue frame even on a wide phone.
      return {eye,look:aim(eye,{x:p.x-.51,y:p.y+1.13,z:p.z}),fov:aspect<.8?48:33,roll:0,heroShown:false};
    }
    const eye={x:-26.27,y:250.32,z:-57.31}, p=NOODLE_PENCIL;
    return {eye,look:aim(eye,{x:p.x,y:p.y-.035,z:p.z+.052}),fov:aspect<.8?43:24,roll:0,heroShown:false};
  }
  /** Only the Courier speaks on a return visit. The two details stay
   * discoverable after the ending, whether the player tracked a side job or not. */
  offer(add:Offer):void {
    const g=this.g, {log}=g;
    if (!log.flag('shot') || !log.flag('day-off') || !log.flag('bounty')) return;
    if (!log.flag('day-pencil')) add(NOODLE_PENCIL,2.65,'Pick up Shan’s pencil',()=>{
      this.remember('pencil');
      log.raise('day-pencil');
      g.recording(['you.pencil',log.flag('day-fishing')?'you.page-boat':'you.page-no']);
      g.say('Shan’s pencil · Delivery book',2.5);
    },{hold:.42});
    if (log.flag('day-shoe') && !log.flag('day-towel') && this.onRoof(g.hero.pos)) {
      add(SHOE_REST,3.4,'Look for the blue towel',()=>{
        this.remember('window');
        log.raise('day-towel'); g.recording(['you.empty']);
      },{hold:.34});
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
    const speed = Math.min(10.5, 2.4 + d * .7 + (active ? Math.hypot(v.x, v.z) * .45 : 0));
    if (this.yieldToTraffic(p, dx * speed / length, dz * speed / length)) {
      actor.walking = this.walking = false;
      return;
    }
    const by = Math.min(length, M.tick * speed);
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
