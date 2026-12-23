// His room over the theatre as a free place of the city. What stands on its shelf is put there by src/zone/open/home.ts.
import { OneGame } from '../../pages/one/game';
import type { Screen } from '../../pages/one/stage';
import type { Free, Host } from '../../pages/one/types';
import card from '../../districts/night-market/place.json';
import { dressed } from './dress';
import { GROUND } from './ground';
import { SPOTS } from './spots';

async function open(host: Host): Promise<OneGame> { return OneGame.open('rooms', host.screen as unknown as Screen, await dressed(), host.drift, host.input, host.told, 'in'); }

export const free: Free = { place: 'rooms', mark: SPOTS.in!, open, spot: (name) => SPOTS[name] ?? null, sounds: card.sounds, ground: GROUND, async opens(game) { game.armed = false; } };
