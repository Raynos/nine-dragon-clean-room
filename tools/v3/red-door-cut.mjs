// Continue the ordinary old-floors replay (tools/v3/underpass.mjs) after
// flight-3. The aisle has its own frame. Read falling seats, steer with
// keyboard or thumb, then slide. Record the existing film as it runs.
// No quest, save, camera, time or game controller writes.
export async function through({read,send,shot,steer,until,nap,report,centre,touch,thumb}){
  const steel=-28*Math.cos(.21)-4.2;
  const state=()=>read(`(() => {
    const g=one.game,h=g.hero, t=one.playing?.fight?.theatre, c=g.camera;
    const eye=c.position, q=c.quaternion;
    return {now:performance.now(), beat:one.visit.file.mine.live.get('beat')?.at.m6,hands:one.playing?.hands,
      x:h.pos.x-106,z:h.pos.z-52,y:h.pos.y-205, yaw:g.cam.yaw,low:h.low, dead:h.dead,
      prompt:one.playing?.prompt?.text, count:one.playing?.count,
      seats:t?.seats.list.map(s=>[s.lane,s.z]),lanes:t?.seats.slope.lanes,hits:t?.seats.hits,
      lens:[[eye.x,eye.y,eye.z],[q.x,q.y,q.z,q.w],c.fov],
      across:!!g.scene.getObjectByName('the Red Door from the gallery')?.visible && eye.y<0};
  })()`);
  const rows=report.aisle=[];
  const sample=async()=>{const p=await state();rows.push(p);return p;};
  const keep=async id=>{
    const before=await sample();
    await shot(id);
    const after=await sample();
    report.shots[id].between={before,after};
  };
  const dash=async()=>{
    if(touch) {
      const p=await centre('#touch .dodge');
      if(!p||!thumb())throw Error('Slide or thumb missing');
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[thumb(),{id:2,x:p.x,y:p.y}]});
      await nap(64);
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[thumb()]});
    }else{
      const shift=type=>send('Input.dispatchKeyEvent',{type,code:'ShiftLeft',key:'Shift',windowsVirtualKeyCode:16});
      await shift('keyDown');await nap(62);await shift('keyUp');
    }
  };
  await until(async()=>{const p=await sample();return p.beat==='theatre'&&p.seats&&p.hands==='walk';},18,'No aisle after the old floors');
  // The browser once changed over to C8 in a gap between CDP reads.
  // Use an animation callback as well to catch him underneath the bar.
  await read(`(() => {
    const frames=window.redSlide=[], until=performance.now()+37000;
    function observe(now) {
      const h=one.game.hero,beat=one.visit.file.mine.live.get('beat')?.at.m6;
      if(h.pos.z<27.5)frames.push({now,z:h.pos.z-52,low:!!h.low,beat});
      if(beat==='theatre'&&now<until)requestAnimationFrame(observe);
    }
    requestAnimationFrame(observe);
  })()`);
  await keep('aisle');
  let last=0,shown=false;
  try{
    await until(async()=>{
      const p=await sample();
      if(p.dead || p.hits>=3)throw Error('Lost the pair in the aisle');
      if(p.beat!=='theatre')return true;
      if(!p.seats||p.hands!=='walk')return false;
      // The orange lane is the one with most room to the next loose seat.
      const scores=p.lanes.map((x,i)=>Math.min(20,...p.seats.filter(([lane,z])=>lane===i&&z<p.z+.6)
        .map(([,z])=>p.z-z))-1.5*Math.abs(x-p.x));
      const best=scores.indexOf(Math.max(...scores)), dx=p.lanes[best]-p.x, d=Math.abs(dx);
      if(p.z<steel+4.2||d<.32)await steer(0,-1,p.yaw);
      else await steer(Math.sign(dx),scores[best]>6?-1:0,p.yaw);
      if(p.z<steel+2.33&&!p.low&&p.now-last>560){
        last=p.now;await dash();
        const sliding=await sample();
        if(sliding.low&&!report.shots.low)await keep('low');
      }
      if(!shown&&p.z<steel+5&&p.z>steel+3){
        shown=true;await keep('slide');
      }
    }, 37, 'No exit through the shutter');
  }finally{await steer(0,0);}
  report.slideInputs={last,frames:await read('window.redSlide')};
  await until(async()=>{const p=await sample();return p.beat==='c8'&&p.hands==='none';},6,'No C8');
  await nap(650);await keep('under-steel');
  let changed=false;
  await until(async()=>{
    const p=await sample();
    if(p.across)return true;
    if(!changed&&p.lens[2]<39){changed=true;await keep('releasing');}
    if(p.beat!=='c8')throw Error('Film ended before crossing the canyon');
  },19,'The gallery did not come in');
  await keep('cut');
  await nap(1020);await keep('falling');
  await nap(3370);await keep('dust');
  await nap(3230);await keep('still');
  await until(async()=>{const p=await sample();return p.beat==='another-hand'&&p.hands==='walk';},18,'No control after the fall');
  await nap(460);await keep('street');
  const inFrame=rows.filter(p=>p.across);
  if(!inFrame.length||inFrame.some(p=>p.beat!=='c8'))throw Error('Unexpected gallery playback');
  if(!last||!rows.some(p=>p.low)&&!report.slideInputs.frames.some(p=>p.low))throw Error('No slide sample at the bar');
}
