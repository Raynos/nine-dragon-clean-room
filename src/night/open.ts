// The night market as a free place of the city: the hall of mission 1 (src/look/market) after its people have put it right again, and the same
// hero, fight and save as in the missions. The grille before the stair stays down, as Mrs Fong had it let down.
import type * as THREE from 'three/webgpu';
import { OneGame } from '../../pages/one/game';
import type { Screen } from '../../pages/one/stage';
import type { Free, Host, PlaceParts } from '../../pages/one/types';
import card from '../../districts/night-market/place.json';
import type { Finds } from '../zone/finds';
import { dressed } from './dress';
import { people } from './people';
import { SPOTS } from './spots';

async function open(host: Host): Promise<OneGame> {
  const m = await dressed(), parts: PlaceParts = { ...m, marks: { ...m.marks, ...SPOTS }, draw: (dt, _between, game) => m.draw(dt, game.light as { lit?: number }), states: { show(name, how) { if (name === 'grille') m.grille(how === 'down'); else m.states.show(name, how); } } };
  const game = await OneGame.open('market', host.screen as unknown as Screen, parts, host.drift, host.input, host.told, 'in');
  // (cut to the lens piece by piece, the wet floor's mirror and the picture leave out different ones, and the grille was then drawn where a stall belongs, in the middle of the hall)
  game.scene.traverse((o) => { if ((o as THREE.BatchedMesh).isBatchedMesh) (o as THREE.BatchedMesh).perObjectFrustumCulled = false; }); return game;
}

/** where each lies is a spot of that name (spots.ts) */
const FINDS: Finds = {
  views: [{ id: 'rail', name: 'The gorge', from: Math.PI + 0.75, to: Math.PI - 0.6, shows: 30, down: 0.1 }],
  hidden: [
    { id: 'wreck', look: 'bundle', paint: 'red', holds: { pockets: 2 } }, { id: 'ice', look: 'sack', holds: { pockets: 2 } }, { id: 'lane', look: 'valise', paint: 'green', holds: { pockets: 3 } },
    { id: 'shops', look: 'parcels', holds: { pockets: 2 } }, { id: 'passage', look: 'chest', paint: 'red', holds: { pockets: 4 } },
  ],
};
export const free: Free = {
  place: 'market', mark: SPOTS.in, open, spot: (name) => SPOTS[name] ?? null,
  sounds: card.sounds,
  // (its own gangs are for levels 19 and 20 and come later: until then nobody fights here)
  ground: { id: 'night-market', name: 'Night Market', levels: [1, 3], camps: [], jobs: [], rares: [], spots: SPOTS, ways: card.ways, finds: FINDS },
  async opens(game) { game.armed = false; game.extras.add(await people(game)); },
};
