// The existing scatter has a very narrow core and very broad wings.
// Form a hierarchy of low-pass images, then add its bands in the lens
// shader. No scratch pair at each level and no separate composite.
import * as THREE from 'three/webgpu';
import { passTexture } from 'three/tsl';
import { Fn, luminance, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from './tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

// Relative integral of each band, narrow to wide. Sum to the same three
// times the artist's glow setting as the five old Gaussian layers.
export const fractions = [.288, .211, .361, .286, .404, .632, .818] as const;

// A half-resolution texel samples four overlapping squares and the
// square between them. Normalized, symmetric even across a moving wire.
export const gather: readonly (readonly [number,number,number])[] = [
  [-2,-2,1/32], [0,-2,1/16], [2,-2,1/32],
  [-1,-1,1/8], [1,-1,1/8],
  [-2,0,1/16], [0,0,1/8], [2,0,1/16],
  [-1,1,1/8], [1,1,1/8],
  [-2,2,1/32], [0,2,1/16], [2,2,1/32],
];

export class LensGlow extends THREE.Node {
  static get type(): string { return 'LensGlow'; }
  readonly strength: N;
  readonly threshold: N;
  readonly levels = Array.from({ length: fractions.length + 1 }, (_,i) => {
    const r = new THREE.RenderTarget(1,1,{ type:THREE.HalfFloatType,depthBuffer:false });
    r.texture.name = i ? 'Lens • scatter '+i : 'Lens • bright';
    return r;
  });
  private readonly materials = this.levels.map(() => new THREE.NodeMaterial());
  private readonly step = this.levels.map(() => uniform(new THREE.Vector2()));
  private readonly quad = new THREE.QuadMesh(this.materials[0]!);
  private readonly size = new THREE.Vector2();
  private state: N;

  constructor(private readonly source: N, strength: number, threshold: number) {
    super('vec3');
    this.strength = uniform(strength);
    this.threshold = uniform(threshold);
    this.updateBeforeType = THREE.NodeUpdateType.FRAME;
  }

  override setup(builder: N): N {
    builder.getNodeProperties(this).source = this.source;
    this.materials[0]!.fragmentNode = Fn(() => {
      const c = this.source.rgb.toVar();
      return vec4(c.mul(smoothstep(this.threshold,this.threshold.add(.01),luminance(c))),1);
    })();
    let result: N = vec3(0);
    for (let i = 0; i < fractions.length; i++) {
      const from: N = texture(this.levels[i]!.texture);
      this.materials[i+1]!.fragmentNode = Fn(() => {
        const sum = vec3(0).toVar();
        for (const [x,y,w] of gather) sum.addAssign(from.sample(uv().add(vec2(x,y).mul(this.step[i]))).rgb.mul(w));
        return vec4(sum,1);
      })();
      const band: N = passTexture(this as N,this.levels[i+1]!.texture);
      result = result.add(band.rgb.mul(fractions[i]));
    }
    return result.mul(this.strength);
  }

  resize(width: number, height: number): void {
    for (let i = 0; i < this.levels.length; i++) {
      width = Math.max(1,Math.floor(width/2));
      height = Math.max(1,Math.floor(height/2));
      this.levels[i]!.setSize(width,height);
      this.step[i]!.value.set(1/width,1/height);
    }
  }

  override updateBefore(frame: N): undefined {
    const { renderer } = frame;
    renderer.getDrawingBufferSize(this.size);
    this.resize(this.size.x,this.size.y);
    this.state = THREE.RendererUtils.resetRendererState(renderer,this.state);
    try {
      for (let i = 0; i < this.levels.length; i++) {
        this.quad.material = this.materials[i]!;
        renderer.setRenderTarget(this.levels[i]!);
        this.quad.render(renderer);
      }
    } finally { THREE.RendererUtils.restoreRendererState(renderer,this.state); }
  }

  override dispose(): void {
    for (const r of this.levels) r.dispose();
    for (const m of this.materials) m.dispose();
    super.dispose();
  }
}
