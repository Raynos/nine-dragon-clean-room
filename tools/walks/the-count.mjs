import { mission } from '../zone/mission-kit.mjs';
// Mission 11, The Count, in the city by real keys: in under the Foundry's gate, out of the tunnel again once and back in; past the queue to the pump pit, lost there once; down the hatch,
// by the flame through the forks, down the shaft from ring to ring, and the iron door. The page is opened again in the shaft.
const HANDS = 'tests/one/m11-keys.ts', GATE = [-70.7, 65, 83.3];
const M = mission({ id: 'm11', hands: HANDS, begins: {
  'in and out': ['hatch', null, GATE], 'dark to pit': ['hatch', 'dark', GATE], 'beaten in the pit': ['pit', 'pit', GATE], 'pit to forks': ['pit', 'pit', GATE],
  'forks to drop': ['ahead', 'forks', GATE], again: ['rings', 'drop', GATE], 'drop to door': ['rings', 'drop', GATE], 'door to end': ['rings', 'door', GATE],
} }), { plays } = M;
const use = async (w, word, secs) => { const v = await w.until((q) => word.test(q.use ?? ''), secs); if (!w.check(`${word.source} is offered`, word.test(v.use ?? ''), w.text(v))) return false; await w.key('KeyE'); return true; };
const far = (v) => Math.hypot(v.x - GATE[0], v.z - GATE[2]);
/** from the rim into the pit, where they are */ const down = (w) => w.e.walk(-57.4, 93.4, 1.5, 10, { flat: true }), [, , lost] = M.beaten('beaten in the pit', 150, down);
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  ['in and out', 150, async (w) => {
    if (!(await use(w, /in under the gate/, 40))) return; let v = await w.until((q) => q.y > 90, 40); if (!w.check('he stands on the black road', v.y > 90, w.text(v))) return;
    await w.wait(2500); await M.along(w, 'he goes back into the tunnel', [[-56, 96, 46.6]]); if (!(await use(w, /Leave for now/, 10))) return; v = await w.until((q) => q.y < 80, 30); w.check('and is before the gate again', far(v) < 4, w.text(v));
    await w.wait(2000); await use(w, /in under the gate|Go on: The Count/, 20); v = await w.until((q) => q.y > 90, 40); w.check('and goes in again', v.y > 90, w.text(v));
  }],
  plays('dark', 'pit', 200),
  // (he stands on the rim, and they wait 3 m below him: he goes down to them, before and after)
  ['beaten in the pit', 150, async (w) => { await down(w); await lost(w); }],
  plays('pit', 'forks', 300),
  plays('forks', 'drop', 200),
  M.again('again', 150),
  plays('drop', 'door', 260),
  plays('door', 'end', 260),
  M.ends(),
]);
