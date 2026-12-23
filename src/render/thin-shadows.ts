// A shadow map is a depth picture. Three draws a colour picture beside it, four bytes for each point and 16 MB at 2048, which is only read for coloured
// shadows through glass (`shadowMap.transmitted`). Nobody here has those, so one byte is enough: 12 MB less on the graphics chip for each shadow.
import * as THREE from 'three/webgpu';

interface Made { shadowMap: THREE.RenderTarget; depthTexture: THREE.DepthTexture }
type Makes = (this: unknown, shadow: THREE.LightShadow, builder: { renderer: { shadowMap: { transmitted?: boolean } } }) => Made;
let done = false;
/** for every shadow made from now on */
export function thinShadows(): void {
  if (done) return; done = true;
  const kind = THREE.ShadowNode.prototype as unknown as { setupRenderTarget: Makes }, was = kind.setupRenderTarget;
  kind.setupRenderTarget = function (shadow, builder) { const made = was.call(this, shadow, builder); if (!builder.renderer.shadowMap.transmitted) made.shadowMap.texture.format = THREE.RedFormat; return made; };
}
