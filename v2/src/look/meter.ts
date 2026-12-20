// Street exposure. Measure reflected light before bloom, tone mapping and
// the HUD. A single neon tube should not close the iris on a whole street.
// All history stays on the GPU, two tiny passes and no CPU readback.
import * as T from 'three/webgpu';
import { exp2, passTexture, texture, uv } from 'three/tsl';
import { Fn, float, log2, luminance, max, mix, smoothstep, uniform, vec2, vec4 } from './tsl';

type N=any;
const W=16,H=12;
const target=(w:number,h:number,name:string)=>{
  const rt=new T.RenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});
  rt.texture.name=name;
  return rt;
};

/** Apply the same time constants to a sustained view at either frame rate.
 * The eye adapts faster into daylight. Ignore the time a tab spent hidden. */
export function response(dt:number,brighter:boolean):number {
  return 1-Math.exp(-Math.min(.1,Math.max(0,dt))*(brighter?8.3:4.6));
}

class StreetMeter extends T.Node {
  static get type(){return 'StreetMeter';}
  private readonly patch=target(W,H,'Street • centre weighted reading');
  private last=target(1,1,'Street • last exposure');
  private next=target(1,1,'Street • adapted exposure');
  private readonly read:N=texture(this.patch.texture);
  private readonly previous:N=texture(this.last.texture);
  private readonly result:N=passTexture(this as N,this.next.texture);
  private readonly rate=uniform(new T.Vector2(1,1));
  private readonly sampleGrid=new T.NodeMaterial();
  private readonly integrate=new T.NodeMaterial();
  private readonly quad=new T.QuadMesh(this.sampleGrid);
  private state:N;
  private first=true;
  constructor(private readonly source:N, private readonly base:N) {
    super('vec4');
    this.updateBeforeType=T.NodeUpdateType.FRAME;
    this.sampleGrid.name='Street • sample light';
    this.integrate.name='Street • adapt eye';
  }
  override setup(builder:N):N {
    // Four staggered taps per patch. Weight the centre of the camera,
    // leaving enough of the edges to keep panning from changing exposure.
    this.sampleGrid.fragmentNode=Fn(()=>{
      const here:N=uv(), intensity=float(0).toVar(), dim=float(0).toVar();
      for(const [x,y] of [[-.35,-.16],[.24,-.31],[-.21,.36],[.31,.18]]) {
        const rgb=this.source.sample(here.add(vec2(x/W,y/H))).rgb;
        const light=luminance(rgb).mul(this.base).clamp(.007,1.45);
        intensity.addAssign(log2(light));
        dim.addAssign(float(1).sub(smoothstep(.018,.075,light)));
      }
      const weight=float(1).sub(here.sub(.5).length().mul(.91));
      return vec4(intensity.mul(weight).mul(.25),dim.mul(weight).mul(.25),weight,1);
    })();
    this.integrate.fragmentNode=Fn(()=>{
      // Each bilinear fetch averages one 2×2 group. The history texture
      // stores a stop correction, never a colour from a previous frame.
      const sum=vec4(0).toVar();
      for(let y=1;y<H;y+=2)for(let x=1;x<W;x+=2)sum.addAssign(this.read.sample(vec2(x/W,y/H)));
      const sample=sum.xy.div(max(.01,sum.z)),key=sample.x;
      const want=float(-3.18).sub(key).mul(.74).clamp(-1.32,1.42);
      const old=this.previous.sample(vec2(.5)).xy;
      const rate=mix(this.rate.x,this.rate.y,smoothstep(-.16,.16,old.x.sub(want)));
      const value=mix(old,vec2(want,sample.y),rate);
      return vec4(value,key,1);
    })();
    builder.getNodeProperties(this).textureNode=this.source;
    return this.result;
  }
  override updateBefore(frame:N):undefined {
    const {renderer}=frame;
    this.state=T.RendererUtils.resetRendererState(renderer,this.state);
    try {
      const dt=frame.deltaTime??1/60;
      this.rate.value.set(this.first?1:response(dt,false),this.first?1:response(dt,true));
      this.previous.value=this.last.texture;
      this.result.value=this.next.texture;
      this.quad.material=this.sampleGrid;
      renderer.setRenderTarget(this.patch);
      this.quad.render(renderer);
      this.quad.material=this.integrate;
      renderer.setRenderTarget(this.next);
      this.quad.render(renderer);
      [this.last,this.next]=[this.next,this.last];
      this.first=false;
    } finally { T.RendererUtils.restoreRendererState(renderer,this.state); }
  }
  override dispose():void {
    this.last.dispose();this.next.dispose();this.patch.dispose();
    this.sampleGrid.dispose();this.integrate.dispose();
    super.dispose();
  }
}

export function measureStreet(scene:N,base:N,amount:N) {
  const node:N=new StreetMeter(scene,base);
  // Limit the reach of the meter in deliberate darkness. The lamp, rather
  // than the meter, should still decide if an unpowered alley can be read.
  const gain=exp2(node.x.mul(amount));
  const shadow=smoothstep(.12,.6,node.y).mul(amount);
  return {gain,shadow};
}
