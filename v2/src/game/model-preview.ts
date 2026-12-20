import type { Geo } from '../look/geo';

// The journal can sit on top of a paused WebGL or WebGPU frame. Draw a small
// orthographic view of the actual street mesh only when the player turns it.
// No new graphics context, material compilation, readback or animation loop.
export function modelPreview(g: Geo, width: number, height: number) {
  const { pos, nor, col, idx } = g;
  const screen = new Float32Array(pos.length), rgb = new Float32Array(pos.length);
  const depth = new Float32Array(width*height);
  const cx = Math.floor(width/2), cy = Math.floor(height/2);
  let top=0, radius=0;
  for (let i=0; i<pos.length; i+=3) {
    top = Math.max(top,pos[i+1]);
    radius = Math.max(radius,Math.hypot(pos[i],pos[i+2]));
  }
  const pitch=.38, cp=Math.cos(pitch), sp=Math.sin(pitch);
  const scale = .91*Math.min(cx/radius, height/(cp*top+2*sp*radius));

  function light(yaw: number) {
    const s=Math.sin(yaw), c=Math.cos(yaw);
    for (let i=0, j=0; i<pos.length; i+=3, j+=4) {
      const y=pos[i+1]-top/2, z=s*pos[i]+c*pos[i+2];
      screen[i]   = cx+scale*(c*pos[i]-s*pos[i+2]);
      screen[i+1] = cy+scale*(sp*z-cp*y);
      screen[i+2] = cp*z+sp*y;

      // Warm overhead window, white highlights, a little blue from the street.
      const nx=c*nor[i]-s*nor[i+2], ny=nor[i+1], nz=s*nor[i]+c*nor[i+2];
      const key=Math.max(0,-.54*nx+.72*ny+.43*nz);
      const fill=Math.max(0,.81*nx+.31*ny-.49*nz);
      const shine=Math.pow(Math.max(0,-.301*nx+.602*ny+.739*nz),32)*.48;
      const ambient=.33+.08*ny+.08*pos[i+1]/top;
      rgb[i]   = 255*Math.sqrt(col[j]   *(ambient+key*1.1+fill*.38)+shine);
      rgb[i+1] = 255*Math.sqrt(col[j+1] *(ambient+key+fill*.66)+shine*.9);
      rgb[i+2] = 255*Math.sqrt(col[j+2] *(ambient+key*.86+fill*.92)+shine*.75);
    }
  }

  // The raised letters, coins and crossing wires overlap even within one face.
  // Use a depth per pixel so turning the page never swaps whole triangles.
  return (out: Uint8ClampedArray, yaw: number) => {
    light(yaw);
    depth.fill(-Infinity);
    out.fill(0);
    for (let t=0; t<idx.length; t+=3) {
      const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;
      const x=screen[a], y=screen[a+1];
      const bx=screen[b]-x, by=screen[b+1]-y, cx=screen[c]-x, cy=screen[c+1]-y;
      const area=by*cx-bx*cy;
      if (area<=.0001) continue;
      const x0=Math.max(0,Math.ceil(x+Math.min(0,bx,cx))), x1=Math.min(width-1,x+Math.max(0,bx,cx));
      const y0=Math.max(0,Math.ceil(y+Math.min(0,by,cy))), y1=Math.min(height-1,y+Math.max(0,by,cy));
      for(let row=y0;row<=y1;row++){
        const dy=row-y;
        for(let col=x0;col<=x1;col++){
          const dx=col-x;
          const v=(dy*cx-dx*cy)/area,w=(dx*by-dy*bx)/area,u=1-v-w;
          if (u<0 || v<0 || w<0) continue;
          const at=row*width+col, z=u*screen[a+2]+v*screen[b+2]+w*screen[c+2];
          if (z<=depth[at]) continue;
          depth[at]=z;
          for(let k=0;k<3;k++)out[at*4+k]=u*rgb[a+k]+v*rgb[b+k]+w*rgb[c+k];
          out[at*4+3]=255;
        }
      }
    }
  };
}
