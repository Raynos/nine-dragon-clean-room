// Somebody of level 1 whom an errand leads through the places that keep their high levels, by keys along the arrow: past the Four Towers and over Goodnight Bridge, and up Engine Row from the Hanging
// Village. Nobody there comes for him on the street, and each place says its danger as he arrives. By script are only the quest whose arrow he follows, and where a piece begins (all-districts.mjs).
//   node tools/walk-there.mjs beginner-among-the-strong main
import { goes } from './all-districts.mjs';

export const save = 'square', as = { level: 1, coins: 0 };
const place = (name, x, y, z) => ({ id: name, name, at: { x, y, z }, street: true });
const KITES = place('Kite Roofs', 172.4, 395.1, -163.6), BRIDGE = place('Goodnight Bridge', -45, 337.8, -62), VILLAGE = place('the Hanging Village', -174.9, 333.45, -128), ROW = place('Engine Row', -224.5, 450.1, -144);
/** (in the page) who comes for him, of which gang and where; and what stands over the place he enters, and whether it is red */
const WATCH = () => {
  window.__came = new Map(); window.__told = new Map(); if (window.__watching) return; window.__watching = true;
  const look = () => {
    requestAnimationFrame(look); const g = window.one?.game; if (!g?.hero) return; const p = g.hero.pos;
    for (const f of g.fight.foes) if (f.alive && f.awake && f.level > g.fight.fighter.level + 1 && !window.__came.has(f.den)) window.__came.set(f.den, `${f.den}, level ${f.level}, he at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`);
    for (const e of document.querySelectorAll('strong.above')) { const words = e.parentElement.textContent.trim(); if (words) window.__told.set(e.textContent, words); }
  }; look();
};
const piece = (name, from, to, says) => [name, 600, async (w) => {
  await w.put([from.at.x, from.at.y, from.at.z], 0, 3500); await w.p.evaluate(WATCH); await goes(w, to, { whole: true });
  const { came, told } = await w.p.evaluate(() => ({ came: [...window.__came.values()], told: [...window.__told] })); w.check('none of the strong comes for him (whose level is matched to his may)', !came.length, came.join('; ') || 'nobody'); w.say(`   in red on arrival: ${told.map(([, t]) => t).join(' | ') || 'nothing'}`);
  if (says) w.check(`${says} says its danger as he arrives`, told.some(([n]) => n === says), told.map(([n]) => n).join(', ') || 'nothing');
}];
export default [['the page', 240, async (w) => { if (await w.open()) await w.wait(2500); }], piece('bridge', KITES, BRIDGE, 'Goodnight Bridge'), piece('over', BRIDGE, VILLAGE), piece('row', VILLAGE, ROW, 'Engine Row')];
