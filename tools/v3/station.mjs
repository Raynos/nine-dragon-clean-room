// East Cliff. The whole visit is made from the street with real inputs.
// Keep the encounter and all its repeat orders in the same profile.
import { turning } from './repair.mjs';

const family={at:[182.094,250.17,13.488],yaw:-1.49,word:'One ticket, two passengers',act:'Take the two halves',id:'tale/station-road/stub',next:'clock'};
export const station={
  stub:family,'stub-punch':family,
  arrow:{at:[187.8,250.17,11.7],yaw:-1.57,word:'A loose shadow board',act:'Carry the arrow inside',id:'job/station-road/shadow',next:'socket'},
  passenger:{at:[184.72,250.17,21.84],yaw:-.91,word:'Someone off the train',act:'Hold the slip up',id:'job/station-road/slip',next:'match'},
};

export async function travel(route,controls) {
  const {touch,stick,step,pause,hint,use,shot,row,finger,key,until,state,report,nap}=controls;
  const look=turning(controls);
  const check=next=>until(async()=>(await state()).job?.step===next,6,'Missing '+next);
  const go=async(x,z,yaw)=>{
    await step(x,z,p=>Math.hypot(p.x-x,p.z-z)<.243,36000);
    const p=await pause();
    if(p.dead||p.y<249.85||!p.grounded)throw Error('Off the street at '+[x,z]);
    if(yaw!=null)await look(yaw);
  };
  const walk=async route=>{for(const target of route)await go(...target);};
  const record=async(name,wait=520)=>{
    await nap(wait);
    await shot(name);
    report[name].frame=await controls.read(`(() => {
      const {scene,camera,cam}=one.game;
      const kit=['stamp needle','stamp spring','stamp binding','folded timetable','loose arrow',
        'shadow arrow','notice slide','tin compass','waiting hatch','the two halves','manual departures'];
      const at=kit.flatMap(name=>{
        const g=scene.getObjectByName(name);
        if(!g)return [];
        return [{name,shown:g.visible&&!!g.children[0]?.visible,where:g.position.toArray(),
          screen:g.position.clone().project(camera).toArray()}];
      });
      return {at,eye:camera.position.toArray(),turn:camera.quaternion.toArray(),near:camera.near,
        arm:cam.arm,behind:cam.behind,shown:cam.heroShown};
    })()`);
  };
  const dial=async(name,word)=>{
    await hint('Right');
    if(touch){await finger('touchStart',stick);await finger('touchMove',{x:stick.x+57,y:stick.y});}
    else await key('keyDown','D');
    try{await hint(word);}
    finally{if(touch)await finger('touchEnd');else await key('keyUp','D');}
    await shot(name);
    await use(word);
  };
  const hold=async(word,untilDone)=>{
    const where=await hint(word);
    if(touch)await finger('touchStart',where);else await key('keyDown','E');
    try{await until(untilDone,5,'Hold did not finish at '+word);}
    finally{if(touch)await finger('touchEnd');else await key('keyUp','E');}
  };
  let choice;
  if(route==='arrow'){
    await walk([[189.89,12.02],[191.34,12.32,-1.57]]);
    await record('pier');
    await use('Fit the brass arrow');await dial('pin','Fasten');
    await check('back');await record('right');
    await walk([[192.3,12.887],[194.686,12.92],[195.86,11.85],[197.3,11.96]]);
    await hold('Test the stair rail',async()=>(await state()).job?.result);
    choice='fixed';
  }else if(route==='passenger'){
    await record('traveller',820);
    await go(181.65,21.1,-1.03);await record('point');
    await use('Point out the stop');await row('The red poster');
    await check('match');await record('wrong');
    if(report.wrong.coins!==report.arrival.coins)throw Error('Wrong sign paid');
    await use('Point out the stop');await row('The departures board');await check('lead');
    await record('walk',780);await go(182.802,16.909,-1.63);await record('board',1900);
    await hold('Match the stub to the sign',async()=>(await state()).job?.result);
    choice='seats';
  }else{
    await go(177.669,4.459,-1.67);
    await record('clock');await use('The last notice');await row('Who gets the third piece');
    await check('paste');await look(-2.71);
    await go(187.158,24.72,-1.18);await record('tear');
    await use('Match the torn edge');await dial('paper','Press flat');await check('hands');
    // The sergeant walks the cliff side. The ordinary navigation shortcut through
    // the carriageway at (194.3, 50.9) provoked all three guards in portrait.
    await look(2.904);
    await walk([[184.746,35.351,-2.81],[187.805,43.703],[190.566,52.148],[192.492,58.67]]);
    await record('guard');await go(200.5,73.5);await record('coach');
    await go(208.963,92.057,-1.35);await record('talk');
    await use('Read the reply');await row('Two past eight');await check('hands');await record('again');
    await use('Read the reply');await row('Twelve past eight');await check('crossing');
    await look(-3.02);await go(216,152.5);await go(217.5,160);
    await go(216.33,161.91,1.61);await record('tin');
    await hold('Turn the cake tin',async()=>(await state()).job?.step==='tin');
    await walk([[204,161.5],[201.5,160],[190,160.5]]);
    await record('railway');
    await walk([[188.5,162.5],[185,162.5],[185,164],[189,164,.04],[189,143.5],[186.8,143.08,0]]);
    await record('cake');await use('Fit the halves to the lid');await row('Meet halfway on the bridge');
    await check('window');await look(-3);
    await walk([[189.5,144],[189,164],[185,164],[185,162.5],[189,162.5,-1.33],[191.5,160],[203.5,160.5],
      [206,162],[216,161.5],[217.5,157.5,.15],[215,145],[213,137.5],[210,134.5,1.37],[196.32,133.209,.08]]);
    await record('hatch');await use('Six minutes together');await shot('choice');
    choice=route==='stub'?'hatch':'punch';
    await row(choice==='hatch'?'Open the waiting hatch':'Punch a through fare');
  }
  await record('finished',770);
  const {job,coins,hp}=report.finished;
  if(job?.choice!==choice||job.pending||coins<=report.arrival.coins||hp!==report.arrival.hp)throw Error('Choice, payout or safety');
  await record('after',1820);
  if(coins!==report.after.coins||report.after.job.paid.length!==1)throw Error('Wrong receipt');
}
