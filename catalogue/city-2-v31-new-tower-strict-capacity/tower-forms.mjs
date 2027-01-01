/** Native far representation of original near-only New Tower structural forms.
 * All vertices lie inside their exact original centered oriented native box.
 * No real lamp is created; the light strip's time-dependent state is unresolved.
 */
export const families={
 '01-blade-rib':'Tall faceted radial casing rib',
 '02-floor-course':'Folded projecting floor rail/cornice',
 '03-capital':'Broad upper crown coping and shoulder',
 '04-foot-ledge':'Lower structural ledge with sloped front',
 '05-light-slit':'Recessed solid architectural light-strip casing (unlit proxy)',
};
const p=(c,k=1)=>({scan:'plain',tint:c.map(v=>Math.min(1,Math.max(.01,v*k))),grime:.38,wet:.08});
/** Convex prism of ordered CCW points (u,v) along axis. Side/cap winding fixed by normals. */
function prism(s,axis,lo,hi,section,colors){
 const xyz=(a,u,v)=>axis==='x'?[a,u,v]:[u,a,-v], q=(a,i)=>xyz(a,...section[i]),n=section.length;
 const center=xyz((lo+hi)/2,section.reduce((n,z)=>n+z[0],0)/section.length,section.reduce((n,z)=>n+z[1],0)/section.length);
 const face=(pts,color)=>{let [a,b,c]=pts,u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),t=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...t),mid=[0,1,2].map(i=>pts.reduce((z,p)=>z+p[i],0)/pts.length);if(t.reduce((z,x,i)=>z+x*(mid[i]-center[i]),0)<0){pts.reverse();t=t.map(x=>-x);}if(pts.length===4)s.quad(...pts,color);else s.tri(...pts.map(z=>s.point(z,t.map(x=>x/l),z[0],z[1],color)));};
 for(let i=0;i<n;i++){const j=(i+1)%n;face([q(lo,j),q(hi,j),q(hi,i),q(lo,i)],colors[i%colors.length]);}
 for(let i=1;i<n-1;i++){face([q(lo,0),q(lo,i+1),q(lo,i)],colors[0]);face([q(hi,0),q(hi,i),q(hi,i+1)],colors[0]);}
}
export function form(s,id,[x,y,z],c,tier='far'){
 const base=p(c),light=p(c,1.18),dark=p(c,.58);
 if(tier==='phone'){
   // Front-facing macro plane plus two side returns/top/bottom. Native full near still unchanged.
   return s.box([-x,-y,-z],[x,y,z],base,{skip:'z'});
 }
 switch(id){
 case '01-blade-rib': // faceted vertical casing, actual near extents, triangular front shoulder
  return prism(s,'y',-y,y,[[-x,-z],[x,-z],[x,z*.54],[x*.62,z],[-x*.62,z],[-x,z*.54]], [dark,base,light,base,light,base]);
 case '02-floor-course': return prism(s,'x',-x,x,[[-y,-z],[-y,z*.54],[-y*.38,z],[y,z],[y,-z]],[dark,dark,light,base,base]);
 case '03-capital': return prism(s,'x',-x,x,[[-y,-z],[-y,z*.31],[-y*.20,z],[y,z],[y,-z]],[dark,dark,light,base,base]);
 case '04-foot-ledge': return prism(s,'x',-x,x,[[-y,-z],[-y,z*.80],[y*.4,z],[y,z*.68],[y,-z]],[dark,dark,base,light,base]);
 case '05-light-slit':
   // Existing solid slit frontage, no luminous state simulated.
   s.box([-x,-y,-z],[x,y,z],dark,{skip:'Zz'});
   return s.quad([-x,-y,z], [x,-y,z],[x,y,z],[-x,y,z],p(c,.82));
 default:throw Error(id);
 }
}
