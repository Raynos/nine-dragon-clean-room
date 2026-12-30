import * as THREE from 'three/webgpu';
import { normalViewGeometry, positionViewDirection } from 'three/tsl';
import { abs, attribute, dot, mix, texture, vec3 } from '../../look/tsl';
import { bumpNormal } from '../../look/surface';
import { Rng } from '../../core/rng';

// A repeating 6 by 8 patch of overlapping vanes, their quill running
// towards the tip. The inner circles vary in rachis, split and brightness.
let cover: Uint8Array | undefined;
function vanes(): Uint8Array {
  if(cover) return cover;
  const n=192, a=new Uint8Array(n*n*4), rng=new Rng(4873);
  for(let j=0;j<8;j++) for(let i=0;i<6;i++) {
    const base=170+rng.range(-14,14);
    const curl=rng.range(-.12,.12);
    const split=rng.range(-.68,.68);
    for(let y=0;y<24;y++) for(let x=0;x<32;x++) {
      const u=x/16-1, d=u-curl*y/24;
      const v=(y+Math.floor(8*u*u))/24;
      const edge=1-v+Math.floor(v), tip=Math.exp(-10*edge);
      const k=((j*24+y)*n+(i*32+x+16*(j%2))%n)*4;
      const shaft=Math.exp(-22*Math.abs(d));
      const open=Math.exp(-38*Math.abs(d-split))*tip;
      const barbs=Math.sin(6.7*(y+Math.abs(d)*7+d*d*3)+rng.range(-.75,.75));
      const dust=rng.range(-14,14);
      a[k]=Math.min(255,base + 31*tip - 45*Number(edge>.95) + 22*shaft - 52*open + barbs*13 + dust);
      a[k+1]=Math.max(0,Math.min(255,98 + 62*tip + shaft*54 - open*82 + barbs*16 + dust));
      a[k+2]=base+dust;
      a[k+3]=255;
    }
  }
  cover=a;
  return a;
}

export function coat(): THREE.MeshStandardNodeMaterial {
  const patch=new THREE.DataTexture(vanes(),192,192);
  patch.wrapS=patch.wrapT=THREE.RepeatWrapping;
  patch.generateMipmaps=true;
  patch.magFilter=THREE.LinearFilter; patch.minFilter=THREE.LinearMipmapLinearFilter;
  patch.needsUpdate=true;
  const m=new THREE.MeshStandardNodeMaterial({vertexColors:true,side:THREE.DoubleSide});
  const surface=attribute('aQuill','vec4'), v=texture(patch,surface.xy);
  const down=surface.z, silk=surface.w, body=mix(1,v.r.mul(1.43),down);
  const d=abs(dot(normalViewGeometry,positionViewDirection));
  const shine=mix(vec3(2.4,.52,1.85),vec3(.38,1.96,1.02),d.mul(d));
  m.colorNode=vec3(body).mul(mix(vec3(1),shine,silk));
  m.normalNode=bumpNormal(v.g.mul(down).mul(.00041));
  m.roughnessNode=mix(.56,v.b.mul(.5).add(.43),down).sub(silk.mul(.30));
  m.addEventListener('dispose',()=>patch.dispose());
  return m;
}
