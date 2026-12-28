// Original Nine Dragon skyline kit. metres, Y-up, +Z gallery front; no ground geometry or collision.
export function cliffInfill(lod='mid'){
 if(!['mid','far'].includes(lod)) throw new TypeError('expected mid or far');
 const mid=lod==='mid', B=[];
 const p=(role,x,y,z,w,h,d,color)=>B.push({x,y,z,w,h,d,color,role});
 const cement=['#777665','#686957','#737268','#77766e'],edge='#8e8974',pier='#77776a',void_='#252c2d',rail='#3d4744',copper='#7d5d4a',
       green='#586153',roof='#454744',lamp=['#8a7859','#b19565','#5a736e','#465558'];
 const terrace=(i,x,z,y,w,d,n)=>{
   const floor=3.1,height=n*floor;
   p('retaining-mass',x,y+height/2,z-.35,w,height,d-.7,cement[i]);
   // Outer galleries project from deeply recessed facades. A broad dark belt survives distance.
   for(let f=0; f<n; f++){
     const fy=y+f*floor,front=z+d/2+.6,back=z-d/2;
     p('shadow-gallery',x,fy+1.72,z+d/2-.68,w-.8,2.08,.1,void_);
     p('gallery-deck',x,fy+.20,front-.45,w+.5,.4,2.5,i===1?'#8e9278':edge);
     p('gallery-parapet',x,fy+.75,front+.76,w+.25,.53,.18,i===1?green:rail);
     if(mid){
       for(let j=0;j<Math.floor(w/2.35)-1;j++){
         const cx=x+(j+.85)*2.35-w/2, tz=z+d/2-.60, k=(f*7+j*3+i*5)%19;
         p('glazing',cx,fy+1.88,tz,1.54,1.37,.11,k<5?lamp[k%4]:'#303b3b');
         p('bay-mullion',cx+.83,fy+1.74,tz+.13,.15,2.18,.36,pier);
         if(k%4===0) p('cloth-shade',cx,fy+2.55,tz+.38,1.64,.12,.72,k<10?copper:green);
         if(k%5===1) p('metal-ac',cx+.41,fy+1.01,tz+.25,.46,.41,.36,'#77786d');
       }
       p('rear-floor-break',x,fy+.22,back-.10,w,.27,.32,'#535951');
     }else{
       // Solid architectural grouping, not glowing individual pixels far from camera.
       for(const ss of [-1,1]) p('quiet-window-group',x+ss*w*.23,fy+1.81,z+d/2-.59,w*.29,.81,.1,
           lamp[((Math.floor(f/2)+i+(ss===1?2:0))%5<2?1:3)]);
     }
   }
   const zFront=z+d/2+.70; 
   for(const u of [-.46,-.16,.17,.46]) 
     p('external-pier',x+u*w,y+height*.5,zFront,.51,height,.81,pier);
   // Legible thick vertical service spine with quiet narrow side windows.
   p('service-spine',x+w/2-.1,y+(height+.55)*.5,z+d*.04,1.38,height+.55,d*.77,i===2?copper:green);
   for(let f=0;f<n;f+=2) p('spine-vent',x+w/2+.61,y+f*floor+1.7,z+d*.04,.05,1.19,d*.5,'#303934');
   p('terrace-cap',x,y+height+.08,z,w+.34,.43,d+.8,edge);
   p('back-roof-parapet',x,y+height+.62,z-d/2,w+.30,.69,.27,roof);
   p('front-roof-parapet',x,y+height+.62,z+d/2,w+.3,.69,.27,roof);
   for(const ss of [-1,1]) p('side-roof-parapet',x+ss*w/2,y+height+.62,z,.24,.69,d,roof);
 };
 // Tier footprints step to side AND away from gorge. Feet below gallery are solid retainers.
 terrace(0,-.8,0,0,23,15,4);
 terrace(1,-1.8,-1.0,12.4,20,12.6,4);
 terrace(2,1.2,-2.0,24.8,16,10.6,4);
 terrace(3,3.5,-3.1,37.2,11,8.5,3);
 // Split side tower with a genuine gap at both ends of the lightweight links; longer back leg anchors to rock.
 p('cliff-side-stair',-11.8,13.1,-4.0,3.1,26.2,5.6,'#625d50');
 p('stairhouse-crest',-11.8,26.35,-4.0,3.85,.57,6.1,roof);
 for(let f=0;f<8;f++){
   const y=2+f*3.03;
   p('stairwell-recess',-11.8,y,-1.15,1.52,1.8,.12,void_);
   if(mid) p('stairwell-jamb',-11.65,y,-1.04,.16,1.84,.11,copper);
 }
 p('service-bridge',-10.4,17.4,-1.3,4.1,.39,1.6,roof);
 p('service-bridge-shadow',-10.4,17.95,-.54,4.1,.58,.2,rail);
 // Asymmetric civic silhouette: bright stairhead and heavy twin tanks with raised pipe frame.
 p('stairhead',2.1,48.15,-3.7,4.55,3.2,3.95,'#786d58');
 p('stairhead-lid',2.03,49.88,-3.7,4.95,.54,4.38,'#676e60');
 p('stairhead-monitor',1.2,50.36,-3.7,2.86,.73,3.55,'#4c5851');
 for(const x of [5.35,7.05]){
   p('raised-tank-support',x,47.14,-3.9,1.15,1.1,1.45,roof);
   p('tank',x,48.35,-3.9,1.5,1.9,1.7,'#5c6060');
   p('tank-crown',x,49.43,-3.9,1.37,.29,1.5,'#787e74');
 }
 p('roof-gantry',6.2,50.02,-3.9,3.66,.23,.34,roof);
 p('weather-mast',1.45,52.0,-4.2,.23,3.2,.24,rail);
 p('weather-mast-bit',1.45,53.41,-4.2,1.55,.18,.25,rail);
 return B;
}
