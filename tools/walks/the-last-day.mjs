import { mission } from '../zone/mission-kit.mjs';
// Mission 19, The Last Day, as far as it is built, in the city by real keys: Fei's plan by Kang's door and the gold band, the 6:10 with no power, the gate where air is sold by the hour, the four blades in the Night Market, Mrs Fong at her tea, her best in the valve hall behind it, two at a
// time with steam, water and the dark, the last wheel, and the market's lamps that go out one by one. tests/one/m19-keys.ts plays. It is shut: only this walk and `stories=all` meet it.
const HANDS = 'tests/one/m19-keys.ts', STAIR = [8.2, 226.03, 89], DOOR = [170.1, 192.05, 61.7], M = mission({ id: 'm19', hands: HANDS, begins: {
  'plan to downhill': ['streets', 'plan', DOOR], 'downhill to hour': ['streets', 'downhill', DOOR], 'hour to blades': ['streets', 'hour', DOOR], 'blades to before': ['streets', 'blades', STAIR], 'before to steam': ['streets', 'before', STAIR], 'steam to water': ['valves', 'steam', STAIR], 'beaten in the hall': ['valves', 'steam', STAIR],
  'water to dark': ['valves', 'water', STAIR], 'dark to last-wheel': ['valves', 'dark', STAIR], 'opened again in the hall': ['valves', 'last-wheel', STAIR], 'last-wheel to lights-out': ['valves', 'last-wheel', STAIR], 'lights-out to main': ['studio', 'lights-out', STAIR], 'main to stage': ['studio', 'main', STAIR], 'stage to after-it': ['studio', 'stage', STAIR], 'after-it to three': ['studio', 'after-it', STAIR], 'three to over': ['studio', 'three', STAIR],
} }), { plays, again, beaten, story } = M;
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  M.opens(), plays('plan', 'downhill', 90), plays('downhill', 'hour', 200), plays('hour', 'blades', 90), plays('blades', 'before', 240), plays('before', 'steam', 90), beaten('beaten in the hall'), plays('steam', 'water', 240), plays('water', 'dark', 240), plays('dark', 'last-wheel', 240),
  again('opened again in the hall'), plays('last-wheel', 'lights-out', 150), plays('lights-out', 'main', 120), plays('main', 'stage', 150), plays('stage', 'after-it', 120), plays('after-it', 'three', 60), plays('three', 'over', 150),
  // (from the lift he comes out in Engine Row's last street, where mission 20 begins)
  ['where mission 20 begins', 60, async (w) => { await w.wait(3000); const s = await story(w), v = await w.is(); w.check("he stands in Engine Row's last street, and 19 is done", s.done && Math.hypot(v.x + 186.4, v.z + 170.4) < 3 && Math.abs(v.y - 400.1) < 1.5 && !s.black, `${w.text(v)} ${JSON.stringify(s)}`); }],
]);
