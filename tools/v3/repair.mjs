// Only ordinary game input after a staged street arrival. A wrong answer at
// the rack and going back for Wai are both part of the visit.
const crossing = { at:[74.2,215.05,-144.66],yaw:Math.PI,word:'One more across',act:'Walk the white prints',id:'job/hum-street/dead-side',next:'walk' };
export const repairs = {
  blades: {at:[74.74,215.05,-153.92],yaw:Math.PI/2,word:'A crate of bent fans',act:'Take the paper gauge',id:'job/hum-street/shadow',next:'rack'},
  winch: crossing, cord: crossing,
};

export function turning({sample,read,touch,until,nap,send,width,height,face}){
  let x=width-60;
  return async yaw=>{
    if(touch) return face(yaw);
    if(!await read('!!document.pointerLockElement')){
      x=width-60;
      for(const type of ['mouseMoved','mousePressed','mouseReleased']){
        await send('Input.dispatchMouseEvent',{type,x,y:height*.5,button:type==='mouseMoved'?'none':'left',clickCount:1});
      }
      await until(()=>read('!!document.pointerLockElement'),4,'Missing mouse look');
    }
    for(let i=0;i<16;i++){
      const a=(await sample()).yaw-yaw,delta=Math.atan2(Math.sin(a),Math.cos(a));
      if(Math.abs(delta)<.065) return;
      x+=Math.max(-238,Math.min(238,Math.round(delta/.0023)));
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y:height*.5});
      await nap(150);
    }
  };
}

export async function repair(route,controls){
  const {key,finger,stick,touch,until,nap,shot,report,use,row,hint,step,pause,state}=controls;
  const look=turning(controls);
  const check=target=>until(async()=>(await state()).job?.step===target,7,'Missing '+target);
  const go=async(x,z)=>{await step(x,z);await pause();};
  const right=async word=>{
    await hint('Right');
    if(touch){await finger('touchStart',stick);await finger('touchMove',{x:stick.x+57,y:stick.y});}
    else await key('keyDown','D');
    try{await hint(word);}
    finally{if(touch)await finger('touchEnd');else await key('keyUp','D');}
    await shot('set');await use(word);
  };
  const record=async name=>{await nap(530);await shot(name);};
  let choice;
  if(route==='blades'){
    await go(73.66,-152.78);await look(Math.PI/2);await record('shadow');
    await use('Feel the three stops');await shot('paper');await row('Mark one ring');
    await check('rack');await record('mistake');
    await use('Feel the three stops');await row('Mark two rings');await check('true');
    await use('True the blade');await right('Crimp');choice='pair';
  }else{
    // A hand on the outside has to return. Nobody follows the player
    // onto the bright line or gets paid just for taking the order.
    await go(73.18,-143.92);await look(.05);await record('wait');
    if(report.wait.job.progress)throw new Error('Customer crossed ahead');
    await go(74.34,-143.25);await look(Math.PI);
    for(const [i,z] of [-141.93,-140.76,-139.53,-138.33,-137.17,-136.27].entries()){
      await go(74.35,z);
      await nap(680);
      if(i===2)await shot('walk');
    }
    await go(74.08,-136.18);await check('rope');await look(Math.PI/2);await record('clear');
    await use('The load frame is clear');
    if(route==='cord'){
      await row('Slack the net');await check('lower');await use('Ease out the cord');
      const p=await hint('Hold for');
      if(touch)await finger('touchStart',p);else await key('keyDown','E');
      try{await until(async()=>(await state()).job?.result,8,'Missed the white whipping');}
      finally{if(touch)await finger('touchEnd');else await key('keyUp','E');}
      choice='slack';
    }else{
      await row('Pin the winch');await check('lock');await use('Set the pin');
      await right('Pin ·');choice='pinned';
    }
  }
  await record('finished');
  const {job,coins,hp}=report.finished;
  if(job?.choice!==choice || job.pending || coins<=report.arrival.coins || hp<report.arrival.hp)
    throw new Error('Missing receipt, early loss or late payment');
  await nap(1970);await shot('after');
  if(coins!==report.after.coins || report.after.job.paid.length!==1) throw new Error('Paid twice');
}
