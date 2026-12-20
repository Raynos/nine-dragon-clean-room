import * as T from 'three/webgpu';
import { Rng } from '../core/rng';
import { lettering } from './fixtures';

// A removable lacquer top just inside the old wooden lip. Coordinates are
// millimetres from the centre, so the brushwork stays clear of the men.
export function teaLacquer(phone:boolean) {
  const n=phone?560:1024;
  const lacquer=lettering(n,n,ctx=>{
    ctx.translate(n/2,n/2); ctx.scale(n/1192,n/1192);
    const rng=new Rng('two cups');
    const stain=ctx.createRadialGradient(-105,-95,60,0,0,596);
    stain.addColorStop(0,'#9b5332'); stain.addColorStop(.83,'#66291b');
    stain.addColorStop(.95,'#491911'); stain.addColorStop(1,'#2e1711');
    ctx.fillStyle=stain; ctx.fillRect(-596,-596,1192,1192);
    ctx.save(); ctx.rotate(.12);
    for(let i=0;i<1150;i++) {
      const y=rng.range(-640,640);
      ctx.lineWidth=rng.range(.6,4.2);
      ctx.strokeStyle=rng.chance(.5)?'#1f120f13':'#ed9a640b';
      ctx.beginPath(); ctx.moveTo(-642,y);
      ctx.bezierCurveTo(-300,y+13,218,y-27,626,y+8); ctx.stroke();
    }
    ctx.restore();
    function ring(x:number,z:number,r:number,col:string,w:number,end=2*Math.PI) {
      ctx.strokeStyle=col; ctx.lineWidth=w;
      ctx.beginPath(); ctx.arc(x,z,r,0,end); ctx.stroke();
    }
    for(const r of [516,525,568,587]) ring(0,0,r,'#e2a862a1',r===568?5:2);
    for(let i=0;i<24;i++) {
      ctx.save(); ctx.rotate(i*Math.PI/12); ctx.translate(0,-547);
      ctx.fillStyle=i%2?'#e8ab5ba6':'#efc285cc';
      for(const a of [-1,1]) {
        ctx.beginPath(); ctx.moveTo(a*14,0);
        ctx.quadraticCurveTo(a*38,-17,a*63,0);
        ctx.quadraticCurveTo(a*34,-5,a*14,3); ctx.fill();
      }
      ctx.rotate(Math.PI/4);
      ctx.fillRect(-7,-7,14,14); ctx.restore();
    }
    for(const [x,z] of [[-303,-275],[311,144],[354,98],[-415,-140]]) {
      ring(x,z,37,'#401b1475',6,5.32); ring(x,z,35,'#f9ae652c',2,4.23);
    }
    // Knife scores and flecks in the gilt.
    for(let i=0;i<460;i++) {
      ctx.save(); ctx.translate(rng.range(-550,550),rng.range(-550,550));
      ctx.rotate(rng.range(-1,1)); ctx.fillStyle=rng.chance(.5)?'#e9bd8738':'#3b160f7a';
      ctx.fillRect(0,0,rng.range(1,31),rng.range(.34,2.2)); ctx.restore();
    }
    const contact=(x:number,z:number,w:number,h:number,angle=0)=>{
      ctx.save(); ctx.translate(x,z); ctx.rotate(-angle);
      for(let i=0;i<14;i++) {
        const b=i*i*.117;
        ctx.fillStyle='#13090623'; ctx.beginPath();
        if(w===h) ctx.arc(b*.22,b*.37,w/2+b,0,Math.PI*2);
        else ctx.roundRect(-w/2-b*.7,-h/2-b*.55,w+b*2,h+b*2,2+b*.85);
        ctx.fill();
      }
      ctx.restore();
    };
    contact(0,0,460,515); contact(-343,194,151,84,1.22);
    contact(352,228,150,150); contact(-347,-203,150,150);
  });
  const disc=new T.Mesh(new T.CircleGeometry(.596,64),lacquer);
  disc.rotation.x=-Math.PI/2;
  return disc;
}
