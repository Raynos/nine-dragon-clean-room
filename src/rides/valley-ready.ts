// The valley's houses, worked out beforehand by tools/look/bake-valley.mjs (look/towers/shipped.ts).
import type { Packed } from '../look/towers/mesh';
import { opened } from '../look/towers/shipped';
import bin from './valley/towers.bin?url';
import list from './valley/towers.json';

/** `power`: with what stands where only the dead train goes */
export async function ready(power: boolean): Promise<{ awake: Packed[]; asleep: Packed[] }> { const all = await opened(bin, list); return { awake: all.awake, asleep: power ? [...all.asleep, ...all.power] : all.asleep }; }
