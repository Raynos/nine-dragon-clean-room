// What the Sunny City is made of, in the order the story opens it. A District is in the game once it is in this list.
import { place as vein } from '../places/dragon-vein/layout';
import { place as square } from '../places/dragon-gate-square/layout';
import { place as eighteenSteps } from '../places/eighteen-steps/layout';
import type { PlaceDef } from '../places/types';
import { place as taipingWard } from '../places/taiping-ward/layout';
import { place as throughTowerStation } from '../places/through-tower-station/layout';
import { place as westMarket } from '../places/west-market/layout';

export const SUNNY: readonly PlaceDef[] = [square, throughTowerStation, westMarket, eighteenSteps, taipingWard, vein];
