// The warnings on the floor, in the shapes and inks the fight already has (combat/warning.ts): for the test ground, where
// the old view of the fight cannot go, since it brings the old city with it.
import * as THREE from 'three/webgpu';
import type { Tell } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import { advancingRing, dashField, extent, fillRing, onSpot, outlineOf, sector, warningInk } from '../../combat/warning';
import type { Vec } from '../../core/hook';
import { fieldOf } from '../field';
import { tellProgress } from '../foe';

interface Mark { base: THREE.Mesh; fill: THREE.Mesh; edges: THREE.Mesh[] }
export class Marks {
  readonly group = new THREE.Group();
  private readonly live = new Map<Tell, Mark>();
  private readonly spare = new Map<string, Mark[]>();
  private readonly ink = warningInk();
  private readonly strip = dashField();
  constructor(private readonly fight: Fight) { fight.on((e) => { if (e.type === 'tell' && this.drawn(e.tell)) this.live.set(e.tell, this.take(e.tell)); }); }
  /** a gun's line and a call for help are not on the floor */
  private drawn(t: Tell): boolean { return !['shot', 'pull', 'mark', 'call'].includes(t.attack.strike); }
  private key(t: Tell): string { return `${t.foe.kind.id}/${t.attack.id}`; }
  private take(t: Tell): Mark {
    const was = this.spare.get(this.key(t))?.pop();
    if (was) return was;
    const a = t.attack, dash = a.strike === 'dash', spot = onSpot(a), ring = !dash && !spot && !!a.inside;
    const g = dash ? this.strip : sector(spot ? 0 : (a.inside ?? 0) / extent(a), 1, spot ? 360 : a.arc ?? 360);
    const mark = { base: new THREE.Mesh(g, this.ink.hatched), fill: new THREE.Mesh(ring ? advancingRing(g) : g, this.ink.fill), edges: [false, true].map((l) => new THREE.Mesh(outlineOf(a, l), l ? this.ink.fixed : this.ink.edge)) };
    [mark.base, mark.fill, ...mark.edges].forEach((o, i) => { o.renderOrder = 2 + Math.min(i, 2); o.frustumCulled = false; this.group.add(o); });
    return mark;
  }
  private span(o: THREE.Object3D, from: Vec, to: Vec, wide: number, y: number): void {
    o.position.set((from.x + to.x) / 2, (from.y + to.y) / 2 + y, (from.z + to.z) / 2);
    o.lookAt(to.x, to.y + y, to.z);
    o.scale.set(wide, 1, Math.max(0.01, Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)));
  }
  /** three draws for each blow that is on its way: at most two or three at once (foes/director.ts) */
  draw(): void {
    for (const [t, m] of this.live) {
      const a = t.attack, dash = a.strike === 'dash', c = onSpot(a) ? t.spot : t.at, on = !t.cancelled && (dash ? !!t.to && !t.done : !t.struck && !!c) && t.foe.alive && (t.struck || t.strikeAt - this.fight.time < fieldOf(this.fight).seenFor(this.fight.heroGround));
      m.base.visible = m.fill.visible = on;
      m.edges.forEach((e, i) => { e.visible = on && i === Number(t.locked); });
      if (!on) { if (t.cancelled || t.struck || t.done || !t.foe.alive) { this.live.delete(t); const k = this.key(t); this.spare.set(k, [...(this.spare.get(k) ?? []), m]); } continue; }
      const p = tellProgress(t, this.fight.time);
      if (dash) {
        const to = t.to!, half = { x: t.at.x + (to.x - t.at.x) * p, y: t.at.y + (to.y - t.at.y) * p, z: t.at.z + (to.z - t.at.z) * p };
        this.span(m.base, t.at, to, a.reach * 2, 0.045); this.span(m.fill, t.at, half, a.reach * 2, 0.057);
        for (const e of m.edges) this.span(e, t.at, to, 1, 0.07);
        continue;
      }
      const r = extent(a);
      m.base.position.set(c!.x, c!.y + 0.05, c!.z); m.base.scale.set(r, 1, r);
      m.fill.position.set(c!.x, c!.y + 0.07, c!.z); m.fill.scale.set(r * p, 1, r * p);
      if (m.fill.geometry !== m.base.geometry) { fillRing(m.base.geometry, m.fill.geometry, p); m.fill.scale.set(r, 1, r); }
      for (const e of m.edges) e.position.set(c!.x, c!.y + 0.09, c!.z);
      for (const o of [m.base, m.fill, ...m.edges]) o.rotation.y = t.yaw;
    }
  }
}
