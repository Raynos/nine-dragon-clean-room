// Original City 2 scenic study, meters, Y-up; +Z is primary public face.
export function stairSlab(lod = 'mid') {
  if (lod !== 'mid' && lod !== 'far') throw new RangeError('Unknown LOD');
  const far = lod === 'far', items = [];
  const put = (x, y, z, w, h, d, color, role, yaw = 0) =>
    items.push({ x, y, z, w, h, d, color, role, yaw });
  const wall = ['#7f665a','#9a7c68','#806c61','#9c8272'];
  const edge = '#ad8e76', concrete = '#625c59', teal = '#527575', dark = '#293944';
  const gallery = '#414a4b', warm = '#e2ae65', metal = '#39454a';
  put(0,1.5,0,25.6,3,14.6,concrete,'pedestal');
  // Four volumes stack on common bearing planes, each shifts rightward and rearward.
  const tiers = [
    {min:-12,max:11.8,base:3,floors:4,z:0,d:12.6},
    {min:-11,max:10.6,base:15.4,floors:4,z:-.4,d:12.2},
    {min:-7.3,max:10.1,base:27.8,floors:4,z:-1,d:11},
    {min:-5.2,max:8.7,base:40.2,floors:3,z:-1.5,d:9.8}
  ];
  for (let i = 0; i < tiers.length; i++) {
    const {min,max,base,floors,z,d} = tiers[i];
    const x=(max+min)/2,w=max-min,h=floors*3.1,head=base+h,f=z+d/2,k=z-d/2;
    put(x,base+h/2,z,w,h,d,wall[i],'body');
    put(x,head-.23,z,w+.8,.48,d+1.15,edge,'eave');
    // Street and rear each get stacked multi-storey patches, not identical pixels.
    for (const dir of [1,-1]) {
      const face = dir===1?f:k;
      const railDepth = dir===1?1.35:.58;
      const dirty = dir===1?teal:'#5d6e71';
      const wingX = x+w*.295;
      put(wingX,base+h/2,face+dir*.065,w*.37,h-.68,.13,dirty,'tile field');
      put(x-w*.365,base+h/2,face+dir*.10,.65,h-.6,.18,'#514f48','drain spine');
      for(let j=0;j<floors;j++){
        const y=base+j*3.1, yy=y+1.61;
        const galX=x-w*.075, galW=w*.69;
        // Back of each recess is set behind the frame and projecting slab.
        put(galX,yy,face+dir*.17,galW,1.65,.24,gallery,'gallery recess');
        put(galX,y+.64,face+dir*(.30+railDepth/2),galW+.55,.28,railDepth+.46,edge,'gallery floor');
        put(galX,y+1.02,face+dir*(.47+railDepth),galW+.45,far?.39:.52,.16,'#796457','gallery parapet');
        const n=far?3:Math.max(4,Math.round(galW/2.2)), sx=galW/n;
        for(let q=0;q<n;q++){
          const u=galX+(q-(n-1)/2)*sx;
          const occupied=(q+i*2+j*3+(dir===-1?2:0))%7<2;
          put(u,yy+.15,face+dir*.303,sx*(far?.62:.68),far?.72:1.19,.04,occupied?warm:dark,'window group');
          if(!far){
            put(u-sx*.46,yy+.08,face+dir*.48,.11,1.52,.46,concrete,'gallery mullion');
            if((q+j+i)%3===1)
              put(u,y+1.13,face+dir*(.45+railDepth),sx*.66,.89,.09,q%2===1?'#826151':'#5b8583','gallery screen');
          }
        }
        if(!far && (j+i)%2===1){
          put(wingX+w*.095,yy-.22,face+dir*.36,.88,.5,.55,'#aaa494','air unit');
          put(wingX+w*.095,yy-.22,face+dir*.657,.56,.28,.055,metal,'air intake');
        }
      }
    }
    for (const dir of [1,-1]) {
      const sx=dir>0?max:min;
      put(sx+dir*.125,base+h*.54,z+d*.24,.25,h-.5,1.08,'#a28264','end pier');
      for(let j=0;j<floors;j++){
        const y=base+j*3.1+1.62;
        put(sx+dir*.055,y,z-d*.13,.15,1.15,d*.51,dir>0?dark:gallery,'end recess');
        if(!far) for (const a of [-.29,-.11,.08]) {
          put(sx+dir*.145,y,z+a*d,.055,1.35,.14,edge,'end mullion');
        }
      }
    }
  }
  // Fire core projects beyond the lower wall, with negative space between switchback flights.
  const cx=-9.45,cz=6.58;
  put(cx,16.5,cz-.19,2.8,29.2,.55,'#4a5154','stair backing');
  for (const x of [cx-1.42,cx+1.42])
    for (const z of [cz-.38,cz+1.89])
      put(x,16.5,z,.29,29.2,.28,metal,'stair upright');
  for(let j=0;j<9;j++){
    const y=3+j*3.1;
    const dir=j%2===0?1:-1, angle=dir*Math.atan2(2.63,2.62);
    put(cx,y+.23,cz+.77,3.05,.32,2.58,concrete,'stair landing');
    put(cx,y+1.63,cz+.76,3.72,.15,1.35,'#93684a','stair flight',angle);
    put(cx,y+2.09,cz+1.48,3.60,.10,.12,metal,'flight rail',angle);
    if(!far) {
      for (let q=0;q<7;q++)
        put(cx+(q-3)*.34,y+1.62+(q-3)*dir*.34,cz+.76,.32,.13,1.31,'#a28b70','tread');
      put(cx,y+.79,cz+1.92,3,.66,.095,'#536267','landing fence');
    }
  }
  put(cx,30.92,cz+.8,3.64,.45,3.1,'#b1825e','stair canopy');
  // Roof above the last terraces: lift head, vent canopy, water store and rail.
  put(3.7,50.73,-1.95,5.6,2.76,5.5,'#a88a75','lift head');
  put(3.7,52.15,-1.95,6.25,.36,6.1,edge,'lift cornice');
  put(-2.8,50.46,.3,3.58,1.93,3.28,'#5b706e','water store');
  put(-2.8,51.55,.3,3.9,.25,3.57,'#89958c','water cap');
  put(7.49,53.1,-2.65,.13,2.05,.14,metal,'mast');
  put(7.49,53.76,-2.65,2.18,.12,.13,metal,'crossbar');
  put(1.7,49.8,3.34,13.4,.46,.25,concrete,'roof parapet');
  return items;
}
