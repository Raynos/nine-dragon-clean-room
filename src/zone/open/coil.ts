// An incense coil that he lights and hangs up: it burns for an hour of real time, wherever he is meanwhile, and grows shorter as it does. No fight, no clock.
// The first on each of the city's days is worth something. A place has one where it has the spots `coil` (where he stands) and `coil-hook` (the flame's
// foot under the hook, and the way out from it).
import * as THREE from 'three/webgpu';
import type { Lens, Playing } from '../../../pages/one/types';
import { Ember, RED, left } from '../coil/ember';
import type { Part } from '../open';
import coilPart from '../parts/coil';
import { errand } from '../pay';

/** m: from here on it is built; the coil's rim, its height, how high the flame and the hook are; s that it takes to hang it up, and to look at it */
const NEAR = 40, RIM = 0.27, HIGH = 0.42, FLAME = 1.36, HOOK = 3.75, LIFTS = 1.5, LOOKS = 2.2;
/** the thread, from the hook's end (0) to the rim (1) */
class Thread extends THREE.Curve<THREE.Vector3> { constructor() { super(); } override getPoint(t: number, to = new THREE.Vector3()): THREE.Vector3 { const u = Math.sqrt(t), a = u * 9 * Math.PI * 2; return to.set(Math.cos(a) * RIM * u, HIGH * (1 - u ** 1.15), Math.sin(a) * RIM * u); } }
const PARTS = 260, ROUND = 5;
class Coil {
  readonly group = new THREE.Group(); private readonly thread = new Thread(); private readonly line: THREE.Mesh; private readonly tip: THREE.Mesh; private readonly glow = new THREE.MeshBasicNodeMaterial(); private readonly end = new THREE.Vector3();
  constructor() {
    this.thread.arcLengthDivisions = 600; const wood = new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(0.36, 0.2, 0.075), roughness: 0.95 });
    this.line = new THREE.Mesh(new THREE.TubeGeometry(this.thread, PARTS, 0.0055, ROUND), wood); this.tip = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), this.glow); this.group.add(this.line, this.tip); this.group.name = 'coil';
  }
  /** `much` of it is there, its end so hot (0 to 1) */
  shows(much: number, heat: number): void {
    const n = Math.max(1, Math.round(PARTS * much)); this.line.geometry.setDrawRange(0, n * ROUND * 6); this.thread.getPointAt(n / PARTS, this.end); this.tip.position.copy(this.end); this.glow.color.setRGB(0.12 + 3.4 * heat, 0.05 + 0.95 * heat ** 2, 0.03 + 0.2 * heat ** 3);
  }
  /** where its end hangs, from its foot */ get at(): THREE.Vector3 { return this.end; }
  drop(): void { this.group.removeFromParent(); this.line.geometry.dispose(); (this.line.material as THREE.Material).dispose(); this.tip.geometry.dispose(); this.glow.dispose(); }
}

export default {
  id: 'coil',
  begin(o) {
    const { game, visit, haul, clock } = o, spot = (n: string) => o.ground.spots?.[n] ?? game.marks[n], stand = spot('coil'), foot = spot('coil-hook'); if (!stand || !foot) return;
    const kept = visit.file.hero.get(coilPart), { at, facing } = foot, out = { x: Math.sin(facing), z: Math.cos(facing) }; let coil: Coil | null = null, ember: Ember | null = null, up = 1;
    const burns = (): number => left(kept.lit[o.place], Date.now()), name = 'Incense coil';
    const plays = (): Playing => {
      let over = false, last = 0, zoom = 0; const mine = new Ember(); ember = mine; up = 0;
      const lens = (): Lens => {
        const k = 1 - (1 - Math.min(1, zoom)) ** 3, lift = up * up * (3 - 2 * up), far = 0.95 + (1 - k) * 0.6 + lift * 0.9, y = FLAME + HIGH * 0.55 + (HOOK - HIGH - FLAME) * lift, eye = { x: at.x + out.x * far, y: at.y + y + 0.12 - lift * 0.75, z: at.z + out.z * far };
        return { eye, look: { yaw: Math.atan2(out.x, out.z), pitch: Math.atan2(at.y + y - eye.y, far) }, fov: game.camera.aspect < 1 ? 70 : 46, near: 0.05, hero: false };
      };
      return {
        hands: 'none',
        get prompt() { return mine.done ? null : { press: 'interact' as const, text: mine.heat > RED[1] ? 'Too hot: let go' : mine.soon ? 'Hold it there, or wait to leave' : mine.heat < RED[0] ? 'Hold it to the flame' : `Keep it red: breath ${mine.breaths + 1} of 3`, hold: 1, far: Math.min(1, mine.heat) }; },
        tick(dt) {
          if (mine.done) { up = Math.min(1, up + dt / LIFTS); last += dt; return over || last > LIFTS + LOOKS ? 'done' : 'on'; } if (o.input.move.y < -0.5 || mine.leaves) over = true;
          if (mine.tick(dt, o.input.isHeld('interact'))) {
            game.sound('coin', at); if (mine.done) { kept.lit[o.place] = Date.now(); if (kept.paid[o.place] !== clock.day()) { kept.paid[o.place] = clock.day(); const pay = errand('job', haul.level); visit.earner.take(pay); haul.gives(pay, name); } o.soon(); }
          }
          return over ? 'done' : 'on';
        },
        lens(dt) { zoom += dt / 0.7; return lens(); }, skip() { over = true; }, stop() { ember = null; up = 1; },
      };
    };
    o.marks([{ id: 'coil', kind: 'activity', at, name, over: null }]); o.offers([{ id: 'coil', at: stand.at, reach: 1.2, get word() { return burns() > 0 ? 'Yours still burns. Light a new one' : 'Light a coil and hang it up'; }, press: () => { o.plays(plays()); } }]);
    return {
      draw() {
        const p = game.hero.pos, d = Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z), much = burns(); if (d > NEAR + 6 || (!ember && much <= 0)) { coil?.drop(); coil = null; return; }
        if (!coil) { if (d > NEAR && !ember) return; coil = new Coil(); game.scene.add(coil.group); game.light.edge?.on(coil.group); }
        coil.shows(ember && !ember.done ? 1 : much, ember && !ember.done ? ember.heat : 0.75 + 0.1 * Math.sin(performance.now() / 700)); const lift = up * up * (3 - 2 * up), e = coil.at;
        // held, its end is in the flame; hung, its top is on the hook
        coil.group.position.set(at.x - e.x * (1 - lift), at.y + (FLAME - e.y) * (1 - lift) + (HOOK - HIGH) * lift, at.z - e.z * (1 - lift));
      },
      end() { coil?.drop(); coil = null; },
    };
  },
} satisfies Part;
