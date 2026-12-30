import { expect, it } from 'vitest';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import { cityPicture, seeThrough } from '../../src/look/transparent';

it('only asks the picture for this city to leave its normal and motion untouched', () => {
  const a = {}, b = {}, told: string[] = [];
  const paper = new MeshBasicNodeMaterial(), ash = new MeshBasicNodeMaterial();
  paper.name = 'paper';
  ash.name = 'ash';
  seeThrough(a, paper);
  cityPicture(a, { clear(m) { told.push(m.name); } });
  cityPicture(b, { clear() { told.push('elsewhere'); } });
  seeThrough(a, paper, ash);
  expect(told).toEqual(['paper', 'ash']);
  paper.dispose();
  ash.dispose();
});
