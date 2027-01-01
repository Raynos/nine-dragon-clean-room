/**
 * Native housing relief trial, separate from the glass/behind/rail machinery.
 * Coordinates in m, in the Front's own frame. Keep openings and native
 * props immutable. Five genuinely different designs, not recolours.
 */
export type Vec3 = [number,number,number];
export type Rect={lo:Vec3,hi:Vec3,colour:Vec3,mat:string};
type Hole={x:number,y:number,wide:number,high:number};
type Bay={x:number,y:number,wide:number,high:number,seed:number,col:number,row:number,walk?:boolean,hole?:Hole,dice?:{house:number},fill:{is:string,kind?:string,rail?:string},hung:readonly {is:string,x:number,y:number,wide:number,high:number,out:number}[]};
type Front={id:string,wide:number,high:number,street:boolean,reach:number,free:number,before?:number,rock?:unknown,bays?:readonly Bay[]};
export const TARGET='-162.60 215.15 10.60';
export const designs={
 '01-wide-overhang':'Projecting precast rain cap over a wide window',
 '02-wide-spandrel':'Recessed-panel/apron under wide sill',
 '03-barred-jamb':'Pair of fluted reinforced jambs beside caged window',
 '04-shutter-crown':'Decorative stepped crown above open shutters',
 '05-balcony-fascia':'Balcony fascia and slim existing rail crown',
 '06-parapet-panel':'Recessed enamel parapet panel on existing solid rail',
} as const;
export type Design=keyof typeof designs;
export type Fit={design:Design|null,status:'fit'|'blocked'|'excluded',reason:string,boxes:Rect[],coarse:Rect[]};
const c={dark:[.092,.105,.103],cast:[.29,.265,.205],warm:[.47,.408,.315],jade:[.105,.225,.195],pale:[.56,.53,.43],bronze:[.25,.148,.093],stone:[.34,.342,.29]} satisfies Record<string,Vec3>;
const EPS=.002;
const overlap=(p:Rect,q:Rect)=>p.lo.every((x,i)=> x<q.hi[i]-EPS&&p.hi[i]>q.lo[i]+EPS);
function rect(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,colour:Vec3,mat='cast concrete'):Rect {
 return {lo:[x0,y0,z0],hi:[x1,y1,z1],colour,mat};
}
function fail(design:Design|null,reason:string,status:Fit['status']='blocked'):Fit{return {design,status,reason,boxes:[],coarse:[]}}
const hungBounds=(b:Bay)=>b.hung.map(h=>rect(b.x+b.wide/2+h.x-h.wide/2-.035,b.y+h.y-.035,0,b.x+b.wide/2+h.x+h.wide/2+.035,b.y+h.y+h.high+.035,h.out+.035,c.dark,h.is));
export function designOf(b:Bay):Design|null{
 if(b.fill.is==='balcony' && b.fill.rail==='bars')return '05-balcony-fascia';
 if(b.fill.is==='balcony' && b.fill.rail==='wall')return '06-parapet-panel';
 if(b.fill.is!=='window')return null;
 if(b.fill.kind==='barred')return '03-barred-jamb';
 if(b.fill.kind==='shutters')return '04-shutter-crown';
 if(b.fill.kind==='wide')return (Math.floor((b.dice?.house??.3)*17)%2===0)?'01-wide-overhang':'02-wide-spandrel';
 return null;
}
export function fitBay(f:Front,b:Bay):Fit {
 const design=designOf(b), h=b.hole;
 if(!design||!h||b.walk||f.before||f.rock)return fail(design,'not a plain, elevated residential bay','excluded');
 if(b.wide<1.6||b.high<1.1)return fail(design,'truncated/narrow bay');
 const l=b.x+h.x,r=l+h.wide,low=b.y+h.y,top=low+h.high,bl=b.x,br=bl+b.wide,bb=b.y,bt=bb+b.high;
 let boxes:Rect[]=[], coarse:Rect[]=[];
 const add=(a:Rect,far=true)=>{boxes.push(a);if(far)coarse.push(a)};
 switch(design){
 case '01-wide-overhang':{
   const x=Math.max(bl+.08,l-.16),z=Math.min(br-.08,r+.16),y=top+.09,ht=Math.min(.24,bt-y-.06);
   if(ht<.12)return fail(design,'no clear lintel band');
   add(rect(x,y,.005,z,y+ht,.22,c.dark,'cast rain lip'));
   add(rect(x+.028,y+ht*.37,.218,z-.028,y+ht-.018,.27,c.pale,'limestone drip edge'));
   break;
 }
 case '02-wide-spandrel':{
   const x=Math.max(bl+.09,l-.07),z=Math.min(br-.09,r+.07),y=bb+.10,ht=low-.18-y;
   if(ht<.32)return fail(design,'no apron below existing sill');
   add(rect(x,y,.006,z,y+ht,.065,c.dark,'recess backing'));
   add(rect(x+.07,y+.06,.068,z-.07,y+ht-.055,.093,c.jade,'enamel spandrel'));
   add(rect(x+.075,y+.065,.096,z-.075,y+.155,.145,c.stone,'apron drip edge'));
   for(let i=1;i<3;i++){const v=x+(z-x)*i/3;add(rect(v-.014,y+.165,.096,v+.014,y+ht-.075,.13,c.dark,'tile joint'),false);}
   break;
 }
 case '03-barred-jamb':{
   const lo=low+.03,hi=top-.025,ws=Math.min(l-bl,r>br?0:br-r)-.20;
   if(ws<.11||hi-lo<.4)return fail(design,'insufficient cage clearance');
   const w=Math.min(.25,ws);
   for(const [x,z] of [[l-.145-w,l-.145],[r+.145,r+.145+w]]){
    add(rect(x,lo,.005,z,hi,.12,c.stone,'stone jamb'));
    add(rect(x+w*.29,lo+.08,.122,z-w*.29,hi-.08,.21,c.dark,'inset fluting'));
    add(rect(x,lo,.122,z,lo+.075,.19,c.pale,'jamb foot'),false);
    add(rect(x,hi-.075,.122,z,hi,.19,c.pale,'jamb head'),false);
   }
   break;
 }
 case '04-shutter-crown':{
   const x=Math.max(bl+.07,l-.27),z=Math.min(br-.07,r+.27),y=top+.065,ht=Math.min(.27,bt-y-.055);
   if(ht<.14)return fail(design,'no band above shutter leaves');
   add(rect(x,y,.005,z,y+ht,.115,c.bronze,'crown backing'));
   add(rect(x+.055,y+.055,.118,z-.055,y+ht-.015,.22,c.warm,'stepped architrave'));
   add(rect(x+.12,y+ht*.55,.223,z-.12,y+ht-.025,.26,c.pale,'crown coping'),false);
   break;
 }
 case '05-balcony-fascia':{
   const mid=(l+r)/2,x=Math.max(bl+b.wide*.06,mid-b.wide*.44)+.025,z=Math.min(br-b.wide*.06,mid+b.wide*.44)-.025,y=Math.max(bb+.006,low-.145),t=low-.055;
   const rail=low+1;
   if(f.reach<.99||rail+.025>bt-.01)return fail(design,'balcony rail crosses bay or reach');
   // Fit only inside the stock rail cap and the visible slab's own front face;
   // slab might extend into prior bay, so never cover what is below this bay.
   if(t-y>.045)add(rect(x,y,.951,z,t,.966,c.cast,'slab edge flashing'));
   add(rect(x,rail-.017,.961,z,rail+.023,.985,c.jade,'existing rail crown cladding'));
   add(rect(x+.02,rail+.009,.986,z-.02,rail+.021,.993,c.pale,'crown wear strip'),false);
   break;
 }
 case '06-parapet-panel':{
   // Intersection of actual near (hole-centred) and distant (bay-centred)
   // solid balcony widths. No pot/coping, rail cap or glass interference.
   const mid=(l+r)/2,x=Math.max(bl+b.wide*.06,mid-b.wide*.44)+.09,z=Math.min(br-b.wide*.06,mid+b.wide*.44)-.09,
          y=low+.06,t=low+.87;
   if(f.reach<.99||t>bt-.01||z-x<.60)return fail(design,'solid parapet has no common panel footprint');
   add(rect(x,y,.951,z,t,.966,c.dark,'parapet backing'));
   add(rect(x+.065,y+.08,.967,z-.065,t-.07,.986,c.jade,'glazed parapet face'));
   add(rect(x+.065,y+.08,.987,z-.065,y+.19,.994,c.stone,'bottom glazed course'));
   for(let i=1;i<=2;i++){const v=x+(z-x)*i/3;add(rect(v-.012,y+.20,.987,v+.012,t-.075,.995,c.dark,'vertical joint'),false);}
   break;
 }
 }
 // No overshoot, aperture cover or intersection with any native hung object.
 // The native sill, shutter leaves and slab are excluded from design-specific coordinates.
 const forbidden=rect(l,low,-.35,r,top,.45,c.dark,'actual opening');
 for(const box of boxes){
  if(box.lo.some((v,i)=>!Number.isFinite(v)||box.hi[i]-v<=EPS))return fail(design,'degenerate part');
  if(box.lo[0]<bl+.001||box.hi[0]>br-.001||box.lo[1]<bb+.001||box.hi[1]>bt-.001||box.lo[2]<.001||box.hi[2]>f.reach)return fail(design,'bay/reach bounds');
  if(overlap(box,forbidden))return fail(design,'native aperture keepout');
  const hit=(f.bays??[b]).filter(q=>q.x+q.wide+.5>=box.lo[0]&&q.x-.5<=box.hi[0]&&q.y+q.high+.5>=box.lo[1]&&q.y-.5<=box.hi[1]).flatMap(hungBounds).find(it=>overlap(box,it));if(hit)return fail(design,'native hanging keepout: '+hit.mat);
 }
 const nearBoxes=design==='05-balcony-fascia'?boxes.map(q=>q.mat==='existing rail crown cladding'||q.mat==='crown wear strip'?{...q,lo:[q.lo[0],q.lo[1]+.02,q.lo[2]-.045],hi:[q.hi[0],q.hi[1]+.02,q.hi[2]-.045]} as Rect:q):boxes;
 if(nearBoxes.some(box=>box.lo[0]<bl+.001||box.hi[0]>br-.001||box.lo[1]<bb+.001||box.hi[1]>bt-.001||box.hi[2]>f.reach||(f.bays??[b]).filter(q=>q.x+q.wide+.5>=box.lo[0]&&q.x-.5<=box.hi[0]&&q.y+q.high+.5>=box.lo[1]&&q.y-.5<=box.hi[1]).flatMap(hungBounds).some(it=>overlap(box,it))))return fail(design,'near stock mounting keepout');
 return {design,status:'fit',reason:'aperture and native mounts unchanged',boxes:nearBoxes,coarse};
}
