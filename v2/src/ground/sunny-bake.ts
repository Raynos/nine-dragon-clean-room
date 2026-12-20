import { bakeGround } from './bake';
import { HandCity } from './city';
import { pack } from './flat-nav';
import { packShade, shadeOf } from './shade';
import { SUNNY } from './sunny';
import { StackCity } from './stack';

export const bakeStack = async (): Promise<ArrayBuffer> => pack(await bakeGround(new StackCity()));

/** the files the site's build makes of the hand-built places (tools/ground.ts); empty ones while the list is empty */
export const bakeSunny = async (): Promise<ArrayBuffer> => (!SUNNY.length ? new ArrayBuffer(0) : pack(await bakeGround(new HandCity(SUNNY))));
export const bakeShade = async (): Promise<ArrayBuffer> => (!SUNNY.length ? new ArrayBuffer(0) : packShade(shadeOf(new HandCity(SUNNY))));
