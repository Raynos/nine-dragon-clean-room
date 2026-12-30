import { expect, it } from 'vitest';
import { contactSize, nextFrame, type FrameBox } from '../../src/photos/contact';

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

const tall = { width:603,height:1311 }, wide = { width:1440,height:900 };

it('fills a phone contact sheet with two rows of full-length portrait photographs', () => {
  const s = contactSize(352,610,[tall,tall,tall,tall]);
  expect(s.rows).toBe(2);
  expect(s.height).toBeGreaterThan(253);
  expect(s.widths[0]).toBeGreaterThanOrEqual(s.height*tall.width/tall.height);
  expect(s.total).toBeLessThanOrEqual(610);
});

it('keeps the full roll in frame across two orientations, with a readable minimum and vertical scrolling on short screens', () => {
  for (const roll of [Array(12).fill(wide),Array(12).fill(tall),[wide,tall,tall,wide,wide,tall]]) {
    for (const [w,h] of [[1114,626],[352,610],[770,215],[180,150]]) {
      const s = contactSize(w,h,roll);
      expect(s.widths).toHaveLength(roll.length);
      expect(s.widths.every(x=>x>=86 && x<=w)).toBe(true);
      expect(s.height).toBeGreaterThanOrEqual(98);
      const floor = roll.every(p=>p.height>p.width*1.4) ? 182 : 98;
      expect(s.total<=h || s.height===floor).toBe(true);
      if (w===1114) expect(s.total).toBeLessThanOrEqual(h);
    }
  }
});

it('uses the free height for one print, preserves frame order in a mixed row, and grows after rotation', () => {
  expect(contactSize(354,610,[tall]).height).toBeGreaterThan(560);
  expect(contactSize(354,610,Array(12).fill(tall)).height).toBeGreaterThanOrEqual(174);
  const wideSheet = contactSize(824,504,[wide,tall,wide]);
  expect(wideSheet.rows).toBe(1);
  expect(wideSheet.widths[0]).toBe(wideSheet.widths[2]);
  expect(wideSheet.widths[0]).toBeGreaterThan(wideSheet.widths[1]);
  expect(wideSheet.height).toBeGreaterThan(contactSize(354,512,[wide,tall,wide]).height);
});
