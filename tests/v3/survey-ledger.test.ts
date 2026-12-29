import { afterEach, describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
// @ts-expect-error Offline tools use plain JavaScript.
import { independent, digest, status, reference } from '../../tools/survey/v3/ledger.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { inspect } from '../../tools/survey/pass.mjs';
// @ts-expect-error Offline tools use plain JavaScript.
import { signature } from '../../tools/survey/v3/views.mjs';

const folders: string[] = [];
const scratch = () => {
  const folder = mkdtempSync(join(tmpdir(), 'survey-ledger-'));
  folders.push(folder);
  return folder;
};
afterEach(() => { for (const f of folders.splice(0)) rmSync(f, { recursive: true, force: true }); });
const json = (p: string, data: unknown) => writeFileSync(p, JSON.stringify(data));

describe('legacy picture checks', () => {
  it('preserves the old mark, glass exception, picture, builder, reviewer and rejection reason', () => {
    const dir = scratch(), picture = join(dir, 'test.png'), file = join(dir, 'seen.json');
    writeFileSync(picture, 'a legacy picture');
    json(join(dir, 'cubes.json'), { cubes: [{ id: 'cell', mark: 'first' }] });
    json(join(dir, 'totals.json'), { marks: { 'room-behind': 'glass' } });
    const options = ['--by', 'Other', '--built', 'maker, second', '--picture', picture];
    inspect([dir, 'cell,room-behind', ...options]);
    inspect([dir, 'cell', ...options, '--no', 'A floating rail']);
    expect(JSON.parse(readFileSync(file, 'utf8'))).toMatchObject([
      { id: 'cell', by: 'other', built: ['maker', 'second'], mark: 'first', passed: true, picture },
      { id: 'room-behind', mark: 'glass', passed: true },
      { id: 'cell', passed: false, why: 'A floating rail' },
    ]);
    expect(() => inspect([dir, 'wrong', ...options])).toThrow(/No such/);
    expect(() => inspect([dir, 'cell', ...options, '--no', ' '])).toThrow();
    expect(() => inspect([dir, 'cell', ...options, '--by', 'maker'])).toThrow();
  });
  it('rejects a builder with a different case, Unicode spelling or extra spaces', () => {
    expect(() => independent('ＭＡＫＥＲ  A', ['other', 'Maker A'])).toThrow(/built/);
    expect(() => independent('maker, other', ['maker'])).toThrow();
    expect(() => independent('other', [])).toThrow();
  });
});

function sample(dir: string, tower = 'one') {
  const inputs = { tree: tower }, stamp = signature(inputs);
  json(join(dir, 'build.json'), { stable: true, start: { commit: 'game', ...inputs, signature: stamp } });
  const film = join(dir, 'move.mp4'), picture = join(dir, 'view.png');
  writeFileSync(picture, Buffer.from('89504e470d0a1a0a0000000000000000', 'hex'));
  writeFileSync(film, Buffer.from('000000206674797069736f6d00000200', 'hex'));
  const jobs = [1, 2].map((i) => ({ id: 'cell/' + i, cell: 'cell', name: 'view ' + i,
    devices: ['desktop'], variants: ['rain'], eye: [0, 1, 0], sight: { visited: [0] }, dependency: signature(['cell', i, tower]) }));
  const views = join(dir, 'views.jsonl');
  writeFileSync(views, jobs.map((q) => JSON.stringify(q)).join('\n') + '\n');
  json(join(dir, 'cameras.json'), [{ id: 'cell', offset: 0, bytes: readFileSync(views).length, jobs: 2, hash: digest(views) }]);
  json(join(dir, 'bins.json'), [{ id: 'cell', hash: 'volume' }]);
  const data = { game: stamp, revision: 'game', views: { movement: ['turn', 'slow in'], sequenceCount: 2 },
    scene: { failures: [], dropped: [] }, metres: { classified: 8, unclassified: [], width: 2, side: 2 },
    hashes: { cameras: digest(join(dir, 'cameras.json')), bins: digest(join(dir, 'bins.json')) } };
  json(join(dir, 'audit.json'), { ...data, dependency: signature(data) });
  const args = ['--by', 'viewer', '--built', 'maker', '--picture', picture, '--device', 'desktop', '--weather', 'downpour',
    '--hour', '18.5', '--phase', 'before', '--build', 'game', '--condition', 'rain', '--purpose', 'Door remains visible'];
  return { film, picture, args, pass: [...args, '--film', film, '--why', 'The open hinge clears the lens'] };
}

describe('per-camera V3 observations', () => {
  it('never turns a single good camera into a whole-cell pass, and reopens affected views on failure', () => {
    const dir = scratch(), { args, pass } = sample(dir);
    expect(() => inspect([dir, 'cell/1', ...args, '--why', 'test'])).toThrow(/film/);
    expect(() => inspect([dir, 'cell/1', ...args, '--film', args[5]])).toThrow(/reason/);
    expect(() => inspect([dir, 'cell/1', ...pass.map((s) => s === 'desktop' ? 'touch' : s)])).toThrow(/device/);
    expect(() => inspect([dir, 'cell/1', ...pass.map((s) => s === 'game' ? 'old' : s)])).toThrow(/commit/);
    inspect([dir, 'cell/1', ...pass]);
    expect(status(reference(dir))).toMatchObject({ credited: 1, outstanding: 1 });
    expect(() => inspect([dir, 'cell/2', ...pass])).toThrow(/another inspection/);
    inspect([dir, 'cell/2', ...args, '--no', 'The awning cuts through the wall']);
    expect(status(reference(dir))).toMatchObject({ credited: 0, outstanding: 2, failed: [{ id: 'cell/2' }], reopened: [{ id: 'cell/1' }] });
  });
  it('invalidates a changed tower, changed film, tampered camera list and missing picture', () => {
    const dir = scratch(), changed = scratch(), { pass, film, picture } = sample(dir);
    sample(changed, 'rebuilt');
    inspect([dir, 'cell/1', ...pass]);
    expect(status(reference(changed), dir)).toMatchObject({ credited: 0, stale: [{ id: 'cell/1' }] });
    const orig = readFileSync(film);
    writeFileSync(film, Buffer.concat([orig, Buffer.from([2])]));
    expect(status(reference(dir))).toMatchObject({ credited: 0, stale: [{ reason: 'changed film' }] });
    writeFileSync(film, orig);
    rmSync(picture);
    expect(status(reference(dir)).credited).toBe(0);
    json(join(dir, 'cameras.json'), []);
    expect(() => reference(dir)).toThrow(/Changed survey/);
  });
});
