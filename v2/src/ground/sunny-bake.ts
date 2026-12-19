import { bakeGround } from './bake';
import { HandCity } from './city';
import { pack } from './flat-nav';
import { SUNNY } from './sunny';

export const bakeSunny = async (): Promise<ArrayBuffer> => pack(await bakeGround(new HandCity(SUNNY)));
