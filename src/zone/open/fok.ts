// Fok on his round (story-v2/bosses-and-zone.md; his rules: src/foes/bosses/fok.ts). A place without his mark has no Fok. What burns is the district's: his
// own lamp and the windows go by its names (Looks.shows), and Fok's light is told as any walker's (people.ts, LampsHeld).
import * as THREE from 'three/webgpu';
import crews from '../../../story/crews.json';
import { FOK, fokIn, type Pane } from '../../foes/bosses/fok';
import { FOK_HEAD_BODY, fokThings } from '../../foes/bosses/fok-body';
import type { Windows } from '../../life/windows';
import { headed } from '../../one/standing';
import { FoeBody } from '../../yard/bodies';
import savePart from '../parts/windows';
import { LampsHeld } from '../people';
import { throwsUntil } from '../thrown';
import { worldBoss } from '../world-boss';

const ID = 'fok', LEVELS = [12, 14] as const, WORDS = { down: 'Put the lamp down', window: 'Light the lamp' } as const, /** s; m from one window of his to the next */ HOLD = 0.6, /** with a lamp standing filled in it */ FILLED = 0.15, /** s he bends already when his own lantern stands on the ground */ SETS = 0.3, /** s that a window glimmers, and s that it doesn't */ GLIMMER = 0.7, APART = 1.8, /** and rather on the side he looks to: from there one comes */ AHEAD = 3;
const files = import.meta.glob<Windows>('../../districts/*/windows.ts', { import: 'windows' }) as Readonly<Record<string, (() => Promise<Windows>) | undefined>>;
/** those of the street that are his, by the place: the nearest to there, not two beside each other */
export function five(all: Windows['all'], at: { x: number; z: number }): Windows['all'] {
  const off = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), out: Windows['all'][number][] = [];
  for (const w of [...all].sort((a, b) => off(a.at, at) - off(b.at, at))) if (out.length < FOK.windows && out.every((q) => off(q.at, w.at) > APART)) out.push(w); return out;
}
/** white, then nothing, then the street again: over the picture and under the signs */
class Veil {
  private readonly el = typeof document === 'undefined' ? null : document.createElement('div');
  constructor() { if (!this.el) return; this.el.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0'; document.body.append(this.el); }
  /** `left` of its time (s) */
  draw(left: number): void { if (!this.el) return; const t = FOK.blind - left, k = left <= 0 ? 0 : Math.min(1, left / 0.45); this.el.style.opacity = `${(k * 0.94).toFixed(3)}`; const w = Math.round(255 * Math.max(0, 1 - t / 0.4)); this.el.style.background = `rgb(${w},${Math.round(w * 0.95)},${Math.round(w * 0.84)})`; }
  end(): void { this.el?.remove(); }
}
let street: Windows['all'] = [];
export default worldBoss({
  id: ID, name: 'Fok', body: FOK_HEAD_BODY, reach: 3, greets: true, floor: [11, 1], left: { m: 24, s: 4 }, level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  rule: 'In the dark you hardly touch him. Put your lamp down and walk away: he comes to it.',
  learns: { stave: 'Parry his stave. Put the lamp down and walk away from it: he comes to it, and there he can be cut.', sweep: 'Jump over the low stave, and be somewhere else than your light.', glare: 'When the shutter squeaks, hold the parry before your eyes or look away.' },
  load: async (o) => { street = (await files[`../../districts/${o.place}/windows.ts`]?.())?.all ?? []; },
  stands({ o, mark, tries, level, parts, nav, beaten, presses }) {
    const has = (camp: string): boolean => o.visit.won.camps.includes(camp), hold = has(crews.fok.filled) ? FILLED : HOLD, { game, fight } = o, windows = five(street, { x: mark.at.x + Math.sin(mark.facing) * AHEAD, z: mark.at.z + Math.cos(mark.facing) * AHEAD }), show = new Map(windows.map((w) => [w.id, w.show])), panes = windows.map((w): Pane => ({ id: w.id, at: w.at })), lamp = new LampsHeld(game.scene), veil = new Veil(), look = new THREE.Vector3();
    const lit = o.visit.file.mine.get(savePart).lit[o.place] ?? [], asSaved = (): void => { for (const w of windows) game.show(w.show, lit.includes(w.id) ? 'burning' : 'dark'); }; let fought = false; /** the window that glimmers for him who strikes in vain */ let hush: (() => void) | null = null, calls: Pane | null = null, calling = false, t = 0;
    const nearest = (): Pane | null => { const h = fight.hero.pos, d = (w: Pane): number => Math.hypot(w.at.x - h.x, w.at.z - h.z); return fok.panes.reduce<Pane | null>((a, b) => (a && d(a) <= d(b) ? a : b), null); };
    const glimmers = (dt: number): void => {
      const was = calls; t += dt; calls = calling ? nearest() : null; if (was && was !== calls && fok.burning !== was && !fok.kept.includes(was)) game.show(show.get(was.id)!, 'dark');
      if (calls && (calls !== was || t > GLIMMER)) { t = 0; on = calls === was && !on; game.show(show.get(calls.id)!, on ? 'glimmers' : 'dark'); }
    }; let on = false;
    const turned = (): boolean => { game.camera.getWorldDirection(look); return look.x * (foe.pos.x - fight.hero.pos.x) + look.z * (foe.pos.z - fight.hero.pos.z) < 0; };
    /** what he can do now, with the button that does it */
    const can = (): void => {
      if (fok.round < 3) { presses(fok.lamp ? [] : [{ id: 'lamp', at: fight.hero.pos, reach: 99, word: WORDS.down, press: () => { fok.puts(); } }]); return; }
      presses(fok.panes.map((w) => ({ id: `fok-${w.id}`, at: w.at, reach: 1.5, hold, word: WORDS.window, goal: 'Window', press: () => { fok.lights(w); } })));
    };
    const { foe, fok } = fokIn(fight, level, { ...mark.at }, mark.facing, { windows: panes, tries, turned, dry: has(crews.fok.dry), on: (e) => {
      if (e.type === 'lamp') { game.show('his lamp', e.how === 'up' ? 'hand' : e.how); game.sound(e.how === 'out' ? 'lantern_pop' : 'table_tap', fok.lamp?.at ?? fight.hero.pos); can(); }
      else if (e.type === 'held') { calling = true; hush?.(); hush = game.says('fok/held.windows'); }
      else if (e.type === 'window') { calling = false; game.show(show.get(e.id)!, e.how === 'out' ? 'dark' : 'lit'); game.sound(e.how === 'lit' ? 'seal_relight' : e.how === 'out' ? 'lantern_pop' : 'quest_step', foe.pos); can(); }
      else if (e.type === 'squeak') game.sound('squeal', foe.pos); else if (e.type === 'blind') game.sound('lantern_pop', foe.pos); else if (e.type === 'tick') game.sound('pane_tap', e.at);
      else if (e.type === 'round') { if (e.round === 3) game.show('his lamp', 'out'); o.mmo.note({ type: 'say', text: e.round === 3 ? 'No lamp now. Light the five windows: each one he has to go and see.' : 'He has a lamp of his own. When the shutter squeaks, hold the parry before your eyes.' }); can(); } else if (e.type === 'beaten') { presses([]); game.show('his lamp', 'hand'); game.show('bay lamp', 'lit'); beaten(); }
    } }, { nav });
    // (those who break lamps, up on the roofs: they throw at the one he carries)
    const roofs = throwsUntil(o, foe, crews.fok.stones, { from: (h) => ({ x: h.x - 3, y: h.y + 7, z: h.z + 2 }) });
    const body = new FoeBody(foe, 'npc', { ...FOK_HEAD_BODY, holds: true }, parts), things = fokThings(body.body); void headed(body.body, ID); let open = 0, bends = 0;
    return {
      foe,
      wears: { group: body.body.group, draw: (dt, him) => { body.draw(dt, him, ''); bends = fok.state === 'bends' ? bends + dt : 0; things.hangs(bends > SETS); open += ((fok.state === 'glares' ? 1 : 0) - open) * Math.min(1, dt * 14); things.opens(open); } },
      begins() { fought = true; game.show('bay lamp', 'dark'); for (const w of windows) game.show(w.show, 'dark'); can(); },
      tick(dt) { roofs.tick(dt); if (fok.state === 'glares') lamp.holds(`${o.place}/${ID}`, foe.pos, foe.facing); lamp.told(); },
      draw(dt) { if (fok.round === 3 && !fok.f.yielded) glimmers(dt); veil.draw(fok.blind); roofs.draw(dt); },
      count: () => (fok.round === 3 ? `${fok.kept.length} of ${FOK.windows} windows` : null),
      todo() { if (fok.f.yielded) return null; if (fok.lit) return { text: 'Strike him now' }; if (fok.lamp?.burns || fok.burning) return { text: 'Walk away from the light' }; const w = nearest(); return w ? { text: 'Light a window', at: w.at } : null; },
      // (those that he left burning burn on until somebody comes back to him)
      end() { hush?.(); roofs.end(); lamp.told(); veil.end(); if (fought) { game.show('his lamp', 'hand'); game.show('bay lamp', 'lit'); asSaved(); } },
    };
  },
});
