// What the tool that looks for black people counts (tools/look/folk.mjs), on two pictures drawn by hand.
import { expect, it } from 'vitest';

interface Seen { dots: number; bright: number; black: number; round: number }
const { isHole, seenOf } = (await import('../../tools/look/folk.mjs' as string)) as { isHole(s: Seen): boolean; seenOf(w: number, h: number, plain: Uint8ClampedArray, flaring: Uint8ClampedArray): Seen };

const W = 80, H = 80, BODY = [25, 55] as const;
/** a square body of one grey before a wall of another; flaring, it is pink */
const drawn = (body: number, wall: number, flares = false): Uint8ClampedArray => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const him = x >= BODY[0] && x < BODY[1] && y >= BODY[0] && y < BODY[1]; d.set(him && flares ? [220, 20, 220, 255] : [him ? body : wall, him ? body : wall, him ? body : wall, 255], (y * W + x) * 4); } return d; };
const seen = (body: number, wall: number): Seen => seenOf(W, H, drawn(body, wall), drawn(body, wall, true));

it('finds him, how bright he is and what is round him', () => { const s = seen(60, 100); expect(s.dots).toBe(28 * 28); expect(s.bright).toBeCloseTo(60, 0); expect(s.round).toBeCloseTo(100, 0); expect(s.black).toBe(0); expect(isHole(s)).toBe(false); });
it('calls him a hole if he is black before a wall that is not', () => { expect(isHole(seen(5, 100))).toBe(true); expect(isHole(seen(28, 61)), 'the stair of 25 December').toBe(true); expect(isHole(seen(44, 61)), 'the same, mended').toBe(false); expect(isHole(seen(5, 6)), 'all is dark there').toBe(false); });
it('says nothing about a picture he is not in', () => { const same = drawn(5, 100); expect(isHole(seenOf(W, H, same, same))).toBe(false); });
