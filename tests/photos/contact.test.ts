import { expect, it } from 'vitest';
import { nextFrame, type FrameBox } from '../../src/photos/contact';

it('follows the visible film grid when the roll turns from landscape to portrait', () => {
  const frame = (x:number,y:number): FrameBox => ({ x:x*130, y:y*88, width:112, height:70 });
  const header = { x:183,y:-80,width:156,height:52 };
  const layout = (cols:number) => [header,...Array.from({ length:8 },(_,i) => frame(i%cols,Math.floor(i/cols)))];
  expect(nextFrame(layout(4),2,'down')).toBe(6);
  expect(nextFrame(layout(3),2,'down')).toBe(5);
  expect(nextFrame(layout(3),6,'down')).toBe(8);
  expect(nextFrame(layout(4),6,'left')).toBe(5);
  expect(nextFrame(layout(4),1,'up')).toBe(0);
  expect(nextFrame(layout(4),1,'left')).toBe(1);
  expect(nextFrame(layout(4),8,'down')).toBe(8);
});
