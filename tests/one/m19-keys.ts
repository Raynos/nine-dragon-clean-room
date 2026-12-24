// Mission 19 in the running city, by real key events: for the walk tools/walks/the-last-day.mjs, which brings this module into the page. He fights whoever is near him, and
// when nobody is he goes where he is led: to Mrs Fong's table, and from wheel to wheel with his hands on each. No test is in here.
import { byKeys, type Now, type Plays, type Where } from './by-keys';
import { type Climbs, MAIN_AT } from '../../src/one/m19/main19';
import { fights, plain } from './m12-hands';
import { climbs19 } from './m19-main-hands';

const bots = new WeakMap<Now, () => void>(), held = new WeakMap<Now, string>();
interface City { visit: { quests: { done(id: string): boolean; on(id: string): unknown }; file: { mine: { live: Map<string, { at: Record<string, string> }> } } } }
/** (it is not whole yet: after its last beat the save says `over`, and the quest is still on) */
const where: Where = () => { const { visit } = (window as unknown as { one: City }).one, id = visit.file.mine.live.get('beat')?.at.m19 ?? '', over = visit.quests.done('m19') || id === 'over'; return { id, on: !!id && !over, over }; };
/** m: nearer than this somebody of hers is answered first, and a wheel can wait. In water he has to come this near himself */
const NEAR = 5.5, SEEKS: readonly string[] = ['blades'];

/** his way up the water main: m19-main-hands.ts */ const ups = new WeakMap<Now, ReturnType<typeof climbs19>>();
export const hands19: Plays = {
  begins() { /* (a hand of his own for every beat: byKeys) */ },
  acts(n) {
    const { g, p } = n, h = g.hero.pos; if (p.hands === 'none') return; if (n.id === 'main' && (p as Partial<Climbs>).leg !== undefined) { let up = ups.get(n); if (!up) ups.set(n, (up = climbs19({ hero: n.g.hero, hand: n.hand, look: n.look }, MAIN_AT))); n.hand.now += 1 / 60; up(p as unknown as Climbs, n.t); return; }
    const men = g.fight.foes.filter((f) => f.alive && f.awake && !f.yielded && Math.abs(f.pos.y - h.y) < 3), near = men.some((f) => Math.hypot(f.pos.x - h.x, f.pos.z - h.z) < NEAR);
    // (another thing to hold wants his hand off the last one first: her hand, and then the wheel under it)
    const thing = p.prompt?.hold ? p.prompt.text : ''; if (thing !== (held.get(n) ?? '')) { held.set(n, thing); if (n.hand.isHeld('interact')) { n.hand.release('interact'); return; } }
    // (while his hands are on a wheel nobody pulls them off it but a hit)
    if (p.prompt?.hold && !men.some((f) => Math.hypot(f.pos.x - h.x, f.pos.z - h.z) < 2.6)) { plain(n); return; }
    if (men.length && (near || SEEKS.includes(n.id) || !(p as { to?: unknown }).to)) { let b = bots.get(n); if (!b) bots.set(n, (b = fights(n, 'm19'))); if (n.hand.isHeld('interact')) n.hand.release('interact'); b(); return; }
    if (n.id === 'three') onward(n); else plain(n, true);
  },
};
/** the oldest cards are looked at once, and then he goes to the lift */ const saw = new WeakMap<Now, { t: number; n: Now }>();
function onward(n: Now): void {
  const u = n.p.use?.(), k = saw.get(n); if (!u || !/cards/.test(u.word)) { plain(k && !u ? k.n : n, true); return; }
  if (!k) { const blind = Object.create(n, { p: { get: () => Object.create(n.p, { use: { value: () => null } }) as Now['p'] } }) as Now; saw.set(n, { t: n.t, n: blind }); } if (!k || n.t - k.t < 1) plain(n, true); else plain(k.n, true);
}
/** in the page */
export const plays = () => byKeys(hands19, where);
