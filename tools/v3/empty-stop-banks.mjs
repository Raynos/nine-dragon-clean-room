// Starting address, matching local prop and real clock seed. These are
// staged sight checks with a running clock, kept apart from earned work.
export const sights={
  dial:[[-179.406,250.07,47.125],'spoon dial',-.47,-.52,1992],
  melon:[[94.88,250.17,-182.32],'cooling melon',-1.74,-.45,1861],
  paint:[[-109.014,250.17,-242.121],'shade cuts',-2.32,-.34,2037],
  rolled:[[-109.014,250.17,-242.121],'shade cuts',-2.32,-.34,743],
  turn:[[.18,250.17,-235.23],'turn board',.69,-.21,1440],
  soup:[[-111.566,250.17,-85.277],'last pot',.51,-.18,190],
  cup:[[99.839,250.17,-159.41],'kept place',-1.78,-.28,2010],
  tins:[[-117.76,250.17,-111],'line',1.33,.51,1890],
  empty:[[-117.76,250.17,-111],'line',1.33,.51,744],
};

// Observe the loaded district and matrices already given to the renderer.
// This never calls the motion function or writes the train's state.
export function inspect(name) {
  if(name==='line'){
    const q=window.__city?.dress?.all.get('lunch-line');
    const batch=q?.own?.find(v=>v.pieces?.has?.('mover 0'));
    if (!batch) return;
    const loads=[];
    for (const [id,p] of batch.pieces) {
      if (!id.startsWith('mover ')) continue;
      const m=one.game.camera.matrix.clone();
      p.set.mesh.getMatrixAt(p.instance,m);
      const a=m.elements;
      if(Math.abs(a[12]+119.4)<.01 && p.set.mesh.getVisibleAt(p.instance)) loads.push([a[1],a[12],a[13],a[14]]);
    }
    if(loads.length) return loads;
  }else{
    const g=one.game.scene, item=k=>g.getObjectByName('kitchen/'+k);
    if (!item(name)?.visible) return;
    const q={};
    for(const key of [name,'paint shade','rolled shade','pump drip','handle shadow','ladle 0','spoon 0','spoon 1','spoon 2']){
      const x=item(key);
      if(x?.visible) q[key]=[...x.position.toArray(),x.rotation.y,x.rotation.z,x.scale.z];
    }
    return q;
  }
}

export async function see({route,read,until,view,shot,sample,report,nap}) {
  const [,name,yaw,pitch]=sights[route];
  const state=()=>read('('+inspect+')('+JSON.stringify(name)+')');
  await until(state,8,'No '+name+' on the street');
  await view('near',yaw,pitch);
  report.near=await state();
  if(route==='tins'||route==='empty'){
    const rows=report.line=[];
    await until(async()=>{
      const p=await sample(), loads=await state();
      if(!loads || loads.length!==3) throw Error('Missing groups of tins');
      rows.push({t:p.time,loads,front:p.cars?.[0]});
      if(route==='empty'&&loads.some(q=>Math.abs(q[0])>.00001))throw Error('Tilting after close');
      return p.cars?.length && Math.abs(p.cars[0]+119.4)<60 &&
        (route==='empty'||loads.every(q=>Math.abs(q[0])>.055));
    },30,'No real train by the tins');
    await shot('by');
  }else{
    const key={dial:'handle shadow',paint:'paint shade',rolled:'rolled shade',turn:'spoon 0',soup:'ladle 0',melon:'pump drip',cup:'kept place'}[route];
    report.seen=await until(async()=>{
      const q=await state();
      if(!q?.[key])return;
      if(route==='soup' && Math.abs(q[key][4]+.026)<.045)return;
      return q;
    },13,'No '+key+' at this hour');
    await shot('detail');
  }
  await nap(350);
  await view('other',yaw+.84,pitch-.1);
  report.other=await state();
  if(!report.other)throw Error('Prop retired during turn');
}
