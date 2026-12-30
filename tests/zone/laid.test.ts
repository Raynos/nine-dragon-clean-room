import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Laid, scopeAt } from '../../src/zone/laid';

vi.mock('../../src/look/pictures', async (real) => ({ ...await real<object>(), pictureAt: async () => new (await import('three/webgpu')).Texture() }));

it('the blade finds brass at the lookout, including a post loaded after its floor', async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(`${process.cwd()}${url.split('?')[0]!}`))));
  const phys = await Physics.create();
  const post = { at:{ x:0,y:50,z:0 }, out:.7 };
  try {
    const props = await Laid.of(phys, [], [post], () => false);
    expect(scopeAt(phys, post)).toBeUndefined();
    phys.addStatic([{ x:0,y:49,z:0,hx:4,hy:1,hz:4 }]);
    phys.refreshQueries();
    const s = scopeAt(phys, post)!;
    props!.tick(1);
    phys.refreshQueries();
    expect(props!.triangles).toBeGreaterThan(0);
    const hit = () => phys.cast(s.x, s.y+1.1, s.z+1, 0, 0,-1, 1);
    expect(hit()?.floor).toBe('metal');
    props!.end();
    phys.refreshQueries();
    expect(hit()).toBeNull();
  } finally { phys.world.free(); vi.unstubAllGlobals(); }
});
