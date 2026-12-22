// The shops of the open zone: who stands behind which counter, and the window he opens. A keeper is where the place has a mark of his name
// (game.marks['smith']); a place without that mark has no such shop. What a shop sells and pays is in shops/, the window is the screen's (mmo/state.ts).
import type { Shop } from '../../mmo/state';
import type { GangRole } from '../../hero/gang';
import type { Outfit, RGB } from '../../hero/garments';
import { headed, Standing } from '../../one/standing';
import { partsOf } from '../../yard/parts';
import type { Part, Zone } from '../open';
import { smith, type Trader } from '../shops/smith';

interface Keeper { /** the mark he stands on, and the shop */ id: string; name: string; /** the button */ word: string; /** a finished head (src/faces/heads) */ head: string; role: GangRole; /** how near one has to come, over the counter (m) */ reach: number; opens(who: { id: string; name: string }, t: Trader): Shop }
const HAIR: RGB = [0.014, 0.012, 0.012], HIDE: RGB = [0.1, 0.05, 0.028], SOOT: RGB = [0.05, 0.052, 0.058];
const plain = (coat: RGB, more: Partial<Outfit>): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem: 0.72, flare: 0.08, sleeve: 0.9, sash: null, belt: HIDE }, trousers: [0.04, 0.045, 0.06], boots: { col: [0.04, 0.03, 0.025], top: 1.2, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short' }, held: null, ...more });
const KEEPERS: readonly Keeper[] = [
  { id: 'smith', name: 'Smith', word: 'Trade', head: 'porter', reach: 2.9, role: { seed: 1311, params: { height: 1.8, build: 0.55, muscle: 0.9, sex: 0, age: 41, skin: 0.5 }, outfit: plain([0.16, 0.17, 0.19], { apron: { col: HIDE, edge: SOOT }, wraps: HIDE }) }, opens: (who, t) => smith({ ...who, word: 'Buys, sells and improves gear' }, t) },
];
/** made when he comes so near, and not drawn when he is further than this (m) */
const NEAR = 34, GONE = 42;

/** one keeper: his body comes when somebody can see him, and goes when nobody can */
class Stand {
  private body: Standing | null = null; private asked = false; private over = false;
  constructor(private readonly o: Zone, private readonly k: Keeper, readonly mark: { at: { x: number; y: number; z: number }; facing: number }) {}
  private async comes(): Promise<void> {
    const { o, k, mark: { at, facing } } = this, parts = await partsOf(k.role, 'npc', true); if (this.over) return;
    const s = new Standing(o.game.scene, k.role, { ...at, facing }, { parts }), lit = (): void => o.game.light.edge?.on(s.body.group); s.looks = () => (o.near(at, 6) ? o.game.hero.pos : null); this.body = s; lit(); await headed(s.body, k.head); if (!this.over) lit();
  }
  tick(dt: number): void { if (!this.asked && this.o.near(this.mark.at, NEAR)) { this.asked = true; void this.comes().catch((e: unknown) => { console.warn(`the ${this.k.id} does not come:`, e); }); } this.body?.tick(dt); }
  draw(dt: number): void { const { body } = this; if (!body) return; const is = this.o.near(this.mark.at, GONE); body.body.group.visible = is; if (is) body.draw(dt); }
  end(): void { this.over = true; this.body?.stop(); }
}

export default {
  id: 'shops',
  begin(o) {
    const { visit, haul, mmo, game } = o, here = KEEPERS.flatMap((k) => { const m = game.marks[k.id]; return m ? [{ k, s: new Stand(o, k, m) }] : []; }); if (!here.length) return;
    o.marks(here.map(({ k, s }) => ({ id: k.id, kind: 'shop', at: s.mark.at, name: k.name })));
    o.offers(here.map(({ k, s }) => ({ id: k.id, at: s.mark.at, reach: k.reach, word: k.word, press: () => { mmo.shop = k.opens({ id: k.id, name: k.name }, { visit, haul, mmo, soon: () => o.soon() }); } })));
    return { tick(dt) { for (const { s } of here) s.tick(dt); }, draw(dt) { for (const { s } of here) s.draw(dt); }, end() { for (const { s } of here) s.end(); } };
  },
} satisfies Part;
