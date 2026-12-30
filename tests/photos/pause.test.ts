import { expect, it } from 'vitest';
import { paused, type Does } from '../../pages/one/pause';

it('keeps the roll available in the city and missions, leaves training and its pause alone', () => {
  let opened = 0;
  const base: Does = { shelf:null, here:'', resume() {}, ease:() => 'normal', setEase() {},
    camera: { note:'Look through the lens', open() { opened++; } } };
  for (const here of ['','m3']) {
    const rows = paused({ ...base,here }).rows();
    const item = rows.find(r => 'act' in r && r.act === 'Camera');
    expect(item).toMatchObject({ note:'Look through the lens' });
    if (item && 'act' in item) item.do();
  }
  expect(opened).toBe(2);
  const drill = paused({ ...base, endPractice() {} }).rows();
  expect(drill.find(r => 'act' in r && r.act === 'Camera')).toBeUndefined();
});
