import { bakeGround } from './bake';
import { HandCity } from './city';
import { pack } from './flat-nav';
import { SUNNY } from './sunny';

/** (an empty file while the list is empty) */
export const bakeSunny = async (): Promise<ArrayBuffer> => (!SUNNY.length ? new ArrayBuffer(0) : pack(await bakeGround(new HandCity(SUNNY))));
