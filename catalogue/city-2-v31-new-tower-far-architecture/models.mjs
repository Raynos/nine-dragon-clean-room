/** Five ring-specific solid architecture modules; no new apertures or lights. 
 * Unit local coordinates in metres. Origin at exact lower left mount, +Z outward. */
export const families={
 '01-folded-seam':{title:'Folded ceramic blade at vertical segment edges',depth:.19},
 '02-belt-course':{title:'Two-plane stepped cast belt course',depth:.20},
 '03-rain-baffle':{title:'Angled enamel rain baffle above an existing opening',depth:.19},
 '04-blind-wall-boss':{title:'Solid embossed diamond wall cassette, no opening',depth:.16},
 '05-plinth-colonnade':{title:'Basalt sill relief with sculpted recessed pilaster rhythm',depth:.15},
};
const C={cream:{scan:'plain',tint:[.58,.53,.42],grime:.30},shadow:{scan:'plain',tint:[.085,.10,.095],grime:.40},copper:{scan:'plain',tint:[.30,.16,.08],wet:.25,metal:.35},green:{scan:'plain',tint:[.15,.27,.24],wet:.25},slate:{scan:'plain',tint:[.22,.24,.23],grime:.48},warm:{scan:'plain',tint:[.45,.35,.23],grime:.40}};
const b=(s,p,l,m)=>s.box(l,m,p,{skip:'z'});
function blade(s,w,h,d,detail){
 // Closed, folded two-plane blade, front +Z. Original wall forms the back.
 s.quad([0,0,.008],[w*.50,0,d],[w*.50,h,d],[0,h,.008],C.shadow);
 s.quad([w*.50,0,d],[w,0,.008],[w,h,.008],[w*.50,h,d],C.cream);
 s.tri(s.point([0,0,.008],[0,-1,0],0,0,C.shadow),s.point([w,0,.008],[0,-1,0],w,0,C.shadow),s.point([w*.5,0,d],[0,-1,0],w*.5,d,C.shadow));
 s.tri(s.point([0,h,.008],[0,1,0],0,0,C.cream),s.point([w*.5,h,d],[0,1,0],w*.5,d,C.cream),s.point([w,h,.008],[0,1,0],w,0,C.cream));
 if(detail)b(s,C.copper,[w*.47,.04,d-.007],[w*.53,h-.04,d+.002]);
}
function belt(s,w,h,d,detail){
 // Continuous folded top to cast overhang; independent of window divisions.
 s.quad([0,0,.008],[w,0,.008],[w,h*.30,d],[0,h*.30,d],C.shadow);
 s.quad([0,h*.30,d],[w,h*.30,d],[w,h*.74,d],[0,h*.74,d],C.cream);
 s.quad([0,h*.74,d],[w,h*.74,d],[w,h,.008],[0,h,.008],C.warm);
 if(detail)b(s,C.copper,[w*.025,h*.34,d+.001],[w*.975,h*.41,d+.008]);
}
function canopy(s,w,h,d,detail){
 // Single outward/upward metal fold; no brackets intruding into window.
 s.quad([0,0,d],[w,0,d],[w,h,.007],[0,h,.007],C.green);
 s.quad([w,0,d],[0,0,d],[0,h*.12,d-.011],[w,h*.12,d-.011],C.shadow);
 if(detail)for(const x of [.10,.88])b(s,C.copper,[w*x,.02,d*.55],[w*x+w*.016,h*.66,d*.72]);
}
function boss(s,w,h,d,detail){
 // Closed cast field; diamond is convex solid, not false glass.
 const P=[[0,0,.012],[w,0,.012],[w,h,.012],[0,h,.012]],
 Q=[[w*.5,h*.12,d*.75],[w*.89,h*.5,d*.75],[w*.5,h*.88,d*.75],[w*.11,h*.5,d*.75]];
 b(s,C.slate,[0,0,.001],[w,h,.012]);
 const t=(a,b,c,p)=>{const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);s.tri(...[a,b,c].map(q=>s.point(q,n.map(v=>v/l),q[0],q[1],p)));};
 for(let k=0;k<4;k++){const i=(k+1)%4;t(P[k],P[i],Q[k],C.shadow);t(P[i],Q[i],Q[k],C.warm);}
 for(let k=0;k<4;k++)t(Q[k],Q[(k+1)%4],[w*.5,h*.5,d],k<2?C.cream:C.green);
 if(detail)b(s,C.copper,[w*.47,h*.43,d-.003],[w*.53,h*.57,d+.006]);
}
function plinth(s,w,h,d,detail){
 // On the existing blind sill; broad plaster fascia, dark basalt band and trapezoid-shaped rhythm.
 b(s,C.shadow,[0,0,.003],[w,h*.25,d*.80]);
 b(s,C.slate,[0,h*.25,.003],[w,h*.78,d*.23]);
 b(s,C.cream,[0,h*.78,.003],[w,h,d*.87]);
 for(let j=0;j<3;j++){const x=w*(.10+j*.30),z=x+w*.10;const lo=h*.26,hi=h*.77;
   s.quad([x,lo,d*.23],[z,lo,d*.23],[z-w*.02,hi,d],[x+w*.02,hi,d],C.warm);
   if(detail)b(s,C.copper,[x,lo+.02,d*.90],[z,lo+h*.035,d]);
 }
}
export function model(s,id,w,h,detail=false){const d=families[id].depth;switch(id){case '01-folded-seam':return blade(s,w,h,d,detail);case '02-belt-course':return belt(s,w,h,d,detail);case '03-rain-baffle':return canopy(s,w,h,d,detail);case '04-blind-wall-boss':return boss(s,w,h,d,detail);case '05-plinth-colonnade':return plinth(s,w,h,d,detail);default:throw Error(id)}}
