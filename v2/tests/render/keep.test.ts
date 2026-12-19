import { describe, expect, it } from 'vitest';
// @ts-expect-error three.js ships no types for its insides
import Pipelines from 'three/src/renderers/common/Pipelines.js';
// @ts-expect-error the same
import NodeManager from 'three/src/renderers/common/nodes/NodeManager.js';
import { keepShaders } from '../../src/render/keep';

describe('shaders are kept once built', () => {
  it('three.js still frees them through the parts keepShaders holds', () => {
    expect(typeof Pipelines.prototype._releasePipeline).toBe('function');
    expect(typeof Pipelines.prototype._releaseProgram).toBe('function');
    expect(String(Pipelines.prototype.delete)).toContain('_releasePipeline');
    expect(String(NodeManager)).toContain('this.nodeBuilderCache = new Map()');
    expect(String(NodeManager.prototype.delete)).toContain('nodeBuilderCache.delete');
  });

  it('a shader nobody uses any more stays', () => {
    const caches = new Map([['a', 1]]), texts = new Map([['b', 2]]);
    const r = { _pipelines: { _releasePipeline: () => caches.delete('a'), _releaseProgram: () => caches.clear() }, _nodes: { nodeBuilderCache: texts } };
    keepShaders(r as never);
    r._pipelines._releasePipeline();
    r._pipelines._releaseProgram();
    r._nodes.nodeBuilderCache.delete('b');
    expect([caches.size, texts.size]).toEqual([1, 1]);
  });
});
