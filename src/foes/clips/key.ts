import type { BlowKey } from '../../hero/anim/blows';

/** one key of a clip on one line, in the order of BlowKey: hand, blade, roll, trunk, hips, left hand */
export const key = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips'], off: BlowKey['off']): BlowKey => ({ t, hand, blade, roll, trunk, hips, off });
