import type { Scenery } from '../scenery';
import { visitors } from '../residents';
import { school } from './school';
import { ring } from './ring';
import { west } from './west';
import { LOAD, WINDOW } from './orders';
import { point } from './workers';

export function show(street: Scenery): void {
  school(street);
  ring(street);
  west(street);

  const together = (_: number, h: number) => street.life.read(WINDOW)?.choice === 'shared'
    && ((h >= 11 && h < 14) || h >= 17 || h < 1);
  const tea = (_: number, h: number) => street.life.read(WINDOW)?.choice === 'shared'
    && (h >= 7 && h < 21);
  const other = () => street.life.read(WINDOW)?.choice === 'loop';
  visitors(street, 'the-well', [
    { id: 'house-row-mother', voice: 'granny', coat: [.56, .193, .076], pace: 1, arrives: together,
      carrying: { pose: 'bag', hands: ['bag'] },
      path: [
        { at: point(-9.96, 36.04, 211), wait: 4, facing: 2.96, pose: 'hears' },
        { at: point(-7.89, 36.47, 211), wait: 13, facing: .18, pose: 'bowl', hands: ['bowl','sticks'] },
      ] },
    { id: 'house-row-child', child: true, voice: 'bun', coat: [.138, .318, .42], pace: .78, arrives: together,
      path: [
        { at: point(-7.41, 35.48, 211), wait: 11, facing: -.47, pose: 'laughs' },
        { at: point(-6.4, 36.14, 211), wait: 7, facing: .13, pose: 'up' },
      ] },
    { id: 'house-row-grandfather', voice: 'porter', coat: [.262, .235, .082], pace: .75, arrives: tea,
      path: [
        { at: point(-5.28, 36.25, 211), wait: 9, facing: -.14, pose: 'cup' },
        { at: point(-5.61, 35.3, 211), wait: 12, facing: 3.05, pose: 'points' },
      ] },
    { id: 'each-address', voice: 'tiles', coat: [.154, .198, .229], pace: 1.12, arrives: other,
      carrying: { pose: 'bag', hands: ['bag'] },
      path: [
        { at: point(68, 34.73), wait: 7, facing: 4.32, pose: 'tells' },
        { at: point(73, 35.56), wait: 2, facing: 4.38, pose: 'hears' },
        { at: point(78, 35.27), wait: 10, facing: 4.47, pose: 'strap' },
      ] },
    { id: 'long-stair-porter', voice: 'porter', coat: [.183, .392, .181], pace: 1,
      arrives: now => {
        const q = street.life.read(LOAD);
        return !!q && !q.result && (q.step === 'slow' || (q.step === 'second' && q.load === 'square-knot' && now - q.at >= 102));
      },
      carrying: { pose: 'bag', hands: ['bag'] },
      path: [
        { at: point(-67, 34.81), wait: 12, facing: 1.919, pose: 'strap' },
        { at: point(-73, 35.8), wait: 0, facing: 1.89, pose: 'hears' },
        { at: point(-82, 36.03), wait: 0, facing: 1.63, pose: 'hears' },
        { at: point(-90, 34.99), wait: 6, facing: 1.6, pose: 'tells' },
        { at: point(-82, 36.19), wait: 0, facing: 1.63, pose: 'hears' },
        { at: point(-73, 36.01), wait: 0, facing: 1.89, pose: 'hears' },
      ] },
  ]);
}
