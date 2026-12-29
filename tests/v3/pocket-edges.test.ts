import { afterEach, expect, test, vi } from 'vitest';
import { edge, edgesOf } from '../../src/zone/city/edges';
import { FILES } from '../../src/zone/city/edges-files';

afterEach(() => {
  vi.doUnmock('../../src/zone/city/edges-files');
  vi.restoreAllMocks();
});

test('the city opens every published railing even if a later module request would fail', async () => {
  const [city] = Object.keys(FILES)[0]!.split('/').slice(2);
  const rows = Object.entries(FILES).filter(([path]) => path.startsWith('./edges/' + city + '/')).flatMap(([, list]) => list);
  const failed = vi.fn(() => { throw new Error('connection interrupted'); });
  vi.doMock('../../src/zone/city/edges-files', failed);
  const actual = await edgesOf(city!, FILES);
  expect(failed).not.toHaveBeenCalled();
  expect(rows.length).toBeGreaterThan(0);
  expect(actual).toEqual(rows.map(edge));
});

test('only a genuinely unpublished city gives the missing bake warning', async () => {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  expect(await edgesOf('missing', FILES)).toEqual([]);
  expect(warned).toHaveBeenCalledWith(expect.stringContaining('no edges over the railings of the city missing'));
  vi.doMock('../../src/zone/city/edges-files', () => { throw new Error('connection interrupted'); });
  await expect(edgesOf('missing')).rejects.toThrow();
  expect(warned).toHaveBeenCalledTimes(1);
});
