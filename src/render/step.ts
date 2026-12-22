// For whoever draws by hand, several pictures within one of the browser's own frames: a film, a strip, a test.
import type { WebGPURenderer } from 'three/webgpu';

/**
 * Call it before each such picture. three.js sends a skeleton's bones once a frame, and counts frames by the browser's:
 * without this the second picture of one has everybody where they were in the first, which is seen at a cut (the test:
 * tools/film/first-frame.mjs). A page that draws once in each of the browser's frames needs nothing.
 * (Not skeleton.update() in the bodies: that loses the last frame's bones, by which movement is blurred and edges are smoothed.)
 */
export function nextPicture(renderer: WebGPURenderer): void {
  const frame = (renderer as unknown as { _nodes?: { nodeFrame?: { update(): void; frameId: number } } })._nodes?.nodeFrame;
  if (!frame) throw new Error('three.js keeps its count of frames somewhere else now: see render/step.ts');
  frame.update();
}
