// Art candidate for precisely the five existing Engine Row wind engines.
// The caller supplies the real native Shape / current where / engine / beat
// modules. Only a visual far-tier path: no physics, no own Wheel clock.
export const ASSETS = [
 ['wind-rotor','Ten curved wind vanes, outer and inner hoops, ten spokes','rotating'],
 ['wind-coupling','Metal shaft collar and ochre centre cap','rotating'],
 ['mast-lattice','Tapered horizontal ties and X braces between retained four stock legs','fixed'],
 ['head-tail','Red cap/head, tail vane and black engine numerals, red top beacon','fixed'],
 ['drive-cabinet','Central vertical drive shaft with green base transmission and safety strip','fixed'],
];
export const EXISTING_OWNERS=['2556','2557','2558','2559','2560'];
// nth is diagnostic only: the same packed geometry moved by -8 when unrelated district source changed.
export const HEAD_ROWS=[259611,259620,259629,259638,259647];
const HEAD_CENTRES=[[-234.583,-208.979,28],[-233.661,-198,28],[-234.577,-177.771,28],[-231.226,-113.076,20],[-235.62,-93.686,20]];
// The native far fallback stores the concrete footings and legs as colliders.
// Suppressing only the packed head's VISUAL is enough; leave their bodies,
// the 20 footings and 20 legs untouched. Fail closed if packed rows change.
export function replacesHead(b, cardVisible=false, farVisible=false) {
 const i=EXISTING_OWNERS.indexOf(String(b.of));if(i<0 || cardVisible || !farVisible)return false;
 const [x,z,yaw]=HEAD_CENTRES[i];
 return b.paint?.as===19 && b.paint?.tint===158 &&
  Math.abs(b.x-x)<.005 && Math.abs(b.z-z)<.005 && Math.abs(b.y-475)<.01 &&
  Math.abs(b.hx-1.1)<.01 && Math.abs(b.hy-1)<.01 && Math.abs(b.hz-1.7)<.01 &&
  Math.abs((b.rot?.y??0)-Math.sin(yaw*Math.PI/360))<.0001 && Math.abs((b.rot?.w??0)-Math.cos(yaw*Math.PI/360))<.0001;
}
export function shouldShow({fullDistrictDrawn,farCellDrawn,fromStock,sourceMotionReady}) {
 // This must follow actual visibility commit, rather than a guessed 90/130m
 // threshold. Never draw a second rotor over the full stock native look.
 // If no source Wheel state is available, leave native far stock untouched.
 return !fullDistrictDrawn && farCellDrawn && fromStock && sourceMotionReady;
}
export function buildKit(Shape,where,engine,beat,n='1') {
 const {RADIUS:R,HUB,ROAD,BEFORE}=where,{BLADES,STEP}=beat;
 const {RED,IRON,PALE,OCHRE,BLACK,halfAt,number}=engine, H=HUB-ROAD;
 const rotor=new Shape(), coupling=new Shape(), lattice=new Shape(), head=new Shape(), drive=new Shape();
 const rings=(s,r,thick,paint,z=0)=>{
   const k=36;
   s.tube(Array.from({length:k+1},(_,i)=>[Math.cos(i/k*2*Math.PI)*r,Math.sin(i/k*2*Math.PI)*r,z]),thick,paint,4);
 };
 rings(rotor,R,.2,RED);rings(rotor,R*.55,.1,IRON,.16);
 for(let i=0;i<BLADES;i++){
   const a=i*STEP+Math.PI/2,c=Math.cos(a),d=Math.sin(a);
   const at=(r,w,z)=>[c*r-d*w,d*r+c*w,z];
   rotor.tube([at(.5,0,.1),at(R,0,.06)],.085,IRON,4);
   const edge=(k,e)=>{let r=1.9+(R-2.15)*k,w=.42+.62*k,lean=.62-.3*k;return at(r,e*w*Math.cos(lean),e*w*Math.sin(lean)+.02)};
   // one fewer section than the near model; colour break kept at 80%.
   const stops=[0,.4,.8,1];
   for(let j=0;j<3;j++){
     const u=stops[j],v=stops[j+1],a=edge(u,-1),b=edge(v,-1),c=edge(v,1),d=edge(u,1),p=j===2?RED:PALE;
     rotor.quad(a,b,c,d,p);rotor.quad(d,c,b,a,p);
   }
 }
 coupling.tube([[0,0,-.55],[0,0,.7]],.8,RED,10,true);
 coupling.tube([[0,0,-.85],[0,0,-.5]],.42,OCHRE,8,true);
 // Keep original leg rows as separate stock base assets. Braces follow the
 // measured native near mast taper; thicker than subpixel crossing rods
 // only (0.11m vs 0.075m native near) so the silhouette reads at distance.
 const legs=[[-1,-1],[1,-1],[1,1],[-1,1]],at=(i,y)=>[legs[i%4][0]*halfAt(y),y,legs[i%4][1]*halfAt(y)];
 const rows=[4.6,9.2,13.5,17.4,20.8,23.4];
 for(let i=0;i<rows.length;i++) for(let k=0;k<4;k++){
   const y=rows[i];
   lattice.tube([at(k,y),at(k+1,y)],.13,RED,4);
   if(i){lattice.tube([at(k,rows[i-1]),at(k+1,y)],.11,IRON,4);lattice.tube([at(k+1,rows[i-1]),at(k,y)],.11,IRON,4);}
 }
 head.box([-1.15,H-1.05,BEFORE+.75],[1.15,H+1.05,2.1],RED,{bevel:.05});
 head.box([-.9,H+1.05,-.9],[.9,H+1.35,1.6],IRON);
 head.tube([[0,H,2],[0,H+.1,6]],.2,RED,6);
 head.box([-.09,H-1.7,5.4],[.09,H+2.1,10.2],OCHRE);
 for(const y of [H-1.7,H+2.1])head.tube([[0,y,5.3],[0,y,10.3]],.11,RED,4,true);
 number(head,n,0,7.8,H-.95,.78);
 head.tube([[0,H+1.3,0],[0,H+2.5,0]],.05,IRON,4);
 head.tube([[0,H+2.5,0],[0,H+2.85,0]],.16,{scan:'plain',tint:[1,.1,.05],glow:.9},6,true);
 // No point-light budget added; original nearby lamp remains authoritative.
 const PLATE={scan:'metal-green',tint:[.33,.66,.56],grime:.45,wet:.25};
 drive.tube([[0,.6,0],[0,H-1,0]],.14,IRON,4);
 drive.box([-.7,0,-.6],[.7,1.5,.6],PLATE,{bevel:.025});
 drive.box([-.74,1.44,-.64],[.74,1.52,.64],PLATE);
 for(const x of [-.7,.7])for(const z of [-.6,.6])drive.box([x-.035,0,z-.035],[x+.035,1.45,z+.035],IRON);
 for(let i=0;i<8;i++){
   const u=-.7+.175*i,v=u+.105;
   drive.quad([Math.max(-.7,u-.1),.05,.607],[Math.min(.7,v-.1),.05,.607],[Math.min(.7,v+.1),.30,.607],[Math.max(-.7,u+.1),.30,.607],i%2?BLACK:OCHRE);
   drive.quad([Math.min(.7,v-.1),.05,-.607],[Math.max(-.7,u-.1),.05,-.607],[Math.max(-.7,u+.1),.30,-.607],[Math.min(.7,v+.1),.30,-.607],i%2?BLACK:OCHRE);
 }
 drive.tube([[-.7,1.1,-.3],[-.78,1.1,-.3]],.19,IRON,8,true);
 drive.tube([[-.78,1.1,-.3],[-.785,1.1,-.3]],.16,PALE,8,true);
 return {'wind-rotor':rotor,'wind-coupling':coupling,'mast-lattice':lattice,'head-tail':head,'drive-cabinet':drive};
}
// Re-use real source's at() rather than simulating Wheel state. The integrator
// must supply source mover transforms that remain alive for actual live phase.
// Missing/invalid binding is a hard off, never static spinning independent time.
export function matrixFor(THREE,where,e,role,sourceMover,m) {
 if(role==='rotating'){
  if(typeof sourceMover?.at!=='function')return false;
  sourceMover.at(0,m);
 } else {
  m.compose(new THREE.Vector3(e.x,where.ROAD,e.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),e.turn*Math.PI/180),new THREE.Vector3(1,1,1));
 } 
 return true;
}
