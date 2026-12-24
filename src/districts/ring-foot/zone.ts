// What there is to do in the spiral: copper thieves in the wire store and a gang in the benders' yard, a tailor and a bar, four errands, and what people have hidden.
import type { DenFoe } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { each, workOf, type Ground, type Job } from '../../zone/grounds';
import { card } from './card';
import { people, YARD_GANG } from './people';
import { BAR } from './shaft';
import { DANCE, LOFT, YARD, mark, turnOf } from './where';

const COPPER = 'ring-foot.copper', RAD = Math.PI / 180, by = (id: string) => people.stands.find((p) => p.id === id)!.at, out = (bay: number): number => turnOf(bay) * RAD;
const around = (bay: number, x: number, z: number, wide: number) => { const m = mark(bay, x, z, 0).at; return { m, box: { min: { x: m.x - wide, y: m.y - 1.5, z: m.z - wide }, max: { x: m.x + wide, y: m.y + 2.6, z: m.z + wide } }, roof: { min: { x: m.x - wide - 4, y: m.y - 2.6, z: m.z - wide - 4 }, max: { x: m.x + wide + 4, y: m.y + 2.6, z: m.z + wide + 4 } } }; };
const man = (bay: number) => (id: string, x: number, z: number, turn: number): DenFoe => ({ kind: 'cleaver_boy', own: OWN[id], ...mark(bay, x, z, turn) });
const thief = man(-118), smash = man(YARD), A = around(-118, .2, -1.8, 4.6), B = around(YARD, -.7, 10.8, 5.2), BOSS = { ...OWN.docker!, elite: true, name: 'Glass Fist', hp: OWN.docker!.hp * 2.2, dmg: 1.15 };
export const zone: Ground = {
  id: card.id, name: card.name, levels: [4, 6], spots: card.spots, people, keepers: ['tea', 'tailor'], rares: [], quiet: [card.spots.tea!.at, card.spots.tailor!.at],
  camps: [
    { id: COPPER, name: 'Copper thieves', level: 5, respawn: 75, mark: A.m, roof: A.roof, box: A.box, bands: [[thief('runner', -.9, -1.5, 25), thief('docker', .7, -1.9, 25), thief('cleaver', .3, -3.3, 25)], [thief('docker', -.7, -1.7, 25), thief('runner', .8, -1.4, 25), thief('cleaver', .5, -3.1, 25)]] },
    { id: YARD_GANG, name: 'Glass breakers', level: 6, respawn: 90, mark: B.m, roof: B.roof, box: B.box, bands: [[smash('docker', -2.4, 10.2, 150), smash('cleaver', 2.6, 12, 200), smash('tollgun', -1.4, 13.2, 180), smash('runner', 1.2, 11.6, 170)], [{ ...smash('docker', -1.2, 11.4, 180), own: BOSS }, smash('cleaver', 2.4, 11.4, 200), smash('cleaver', -3.4, 12.6, 160)]] },
  ],
  jobs: each<Job>(card.id, 'contract', {
    [COPPER]: (id) => ({ id, name: 'By the kilo', text: 'Beat the copper thieves in the wire store', of: 3, counts: (f) => f.den === COPPER, at: A.m }),
    [YARD_GANG]: (id) => ({ id, name: 'They only break', text: 'Clear the benders\' yard', of: 4, counts: (f) => f.den === YARD_GANG, at: B.m }),
    'ring-foot.coat': (id) => workOf(id, 'He won\'t dance in that', 'Fetch Ah Sum\'s new jacket from the cutter', { kind: 'bring', take: { at: by('cuts'), word: 'Take the jacket' }, give: { at: by('dares-not'), word: 'Give him his jacket' }, to: 'Bring it down to the dance floor' }),
    'ring-foot.red': (id) => workOf(id, 'Who still has the old red?', 'Find out who still has the old red', { kind: 'find', at: ['haggles', 'listens', 'smokes', 'learns'].map(by), word: 'Ask for the old red', no: 'Not that red. Ask further down.' }),
    'ring-foot.down': (id) => workOf(id, 'Before the song ends', 'Run down the spiral, floor by floor', { kind: 'run', word: 'Start running', secs: 62, through: [mark(-98, -1.5, 2.6, -90).at, mark(LOFT, -4, 11.6, 0).at, mark(-103, -2, 2.8, -90).at, mark(-108, -1.5, 2.6, -90).at, mark(DANCE, -4.8, 13.7, 0).at, mark(-119, -2, 2.8, -90).at, mark(-126, -1.5, 2.6, -90).at] }),
  }),
  finds: { views: [
    { id: 'hollow', name: 'The hollow of the tower', on: card.spots.view!, from: out(LOFT) - .7, to: out(LOFT) + .7, shows: 40, down: .5 }, { id: 'dance', name: 'The dance floor from the bar\'s roof', on: mark(DANCE, 3.8, 8.7, 0, BAR.roof + .05), from: out(DANCE) - .9, to: out(DANCE) + .4, shows: 14, down: .35 },
  ], hidden: [
    { id: 'on-the-bar', look: 'satchel', on: mark(DANCE, 5.6, 7.9, 180, BAR.roof + .05), holds: { pockets: 12 } }, { id: 'behind-the-bolts', look: 'cane-case', on: mark(-103, 1.2, -4.8, 180), holds: { pockets: 8 } }, { id: 'under-the-bench', look: 'kitbag', on: mark(-110, 1.2, -4.4, 180), holds: { pockets: 8 } },
    { id: 'wire-store', look: 'bundle', on: mark(-117, .6, -4.2, 180), holds: { pockets: 9 } }, { id: 'among-the-signs', look: 'keepsake-box', on: mark(YARD, -4.4, 8.2, 90), holds: { pockets: 9 } }, { id: 'lowest-door', look: 'valise', on: mark(-131, 1.4, -4.6, 180), holds: { pockets: 10 } },
  ] },
};
