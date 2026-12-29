// Walk behind the hoist and wait for the north patrol to turn before
// crossing. The two roof irons and the old chest are the city's own.
export async function shoe({read,send,sleep,face,sample,key,until,frame,reach,use,hold,row,atStep,width,height}){
  let x=width-50,y=height/2;
  const mouse=()=>send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'none'});
  async function pitch(target){
    for(let j=0;j<18;j++){
      const gap=await read('one.game.cam.pitch')-target;
      if(Math.abs(gap)<.052)return;
      y+=Math.max(-154,Math.min(154,Math.round(gap/.0023)));
      await mouse();await sleep(115);
    }
    throw Error('Unable to sight the iron');
  }
  async function grapple(a,b,h){
    for(let i=0;i<2;i++){
      const p=await sample(),up=h-p.y;
      const yaw=Math.atan2(p.x-a,p.z-b);
      // First aim the camera with the controller. The same mouse must
      // carry the vertical adjustment without changing its horizontal aim.
      for(let j=0;j<18;j++){
        const e=(await sample()).yaw-yaw;
        const gap=Math.atan2(Math.sin(e),Math.cos(e));
        if(Math.abs(gap)<.052)break;
        x+=Math.max(-164,Math.min(164,Math.round(gap/.0023)));
        await mouse();await sleep(116);
      }
      await pitch(Math.atan2(up,6));await sleep(590);
      await key('keyDown','Q');await sleep(121);await key('keyUp','Q');
      await sleep(1950);
      const q=await sample();
      if(Math.abs(q.y-h)<.61)return;
      if(i===0)await reach(q.x+.2*(a-q.x),q.z+.2*(b-q.z),.38);
    }
    throw Error('Missed roof '+h);
  }
  await use('Turn the bright binding');await row('Follow the thread');await atStep('lodge');
  await face(-.15);
  for(const [a,b] of [[-221.37,129.74],[-218.79,130.65],[-216.41,123.6],
    [-212.19,118.47],[-209.44,107.82],[-206.15,94.21],[-203.66,83.41]])await reach(a,b,.69);
  await frame('north');
  await until(async()=>read(`(()=>{
    const men=one.game.fight.foes.filter(f=>f.den==='west-market.patrol'&&f.alive);
    return !men.length || men.every(f=>f.pos.z<56.5);
  })()`),56,'No opening past the patrol');
  await reach(-200.219,70.955,.79);await reach(-200.9,64.3);
  await reach(-204.264,63.326,.66);await frame('tea');
  await hold('Feel for the second knot','radio');
  await reach(-200.9,64.3,.56);
  await grapple(-206.86,62.67,259.6);
  await reach(-208.297,62.303,.44);await frame('radio');
  await hold('Look under the last loop','shoe');
  await reach(-206.86,62.67,.45);
  await grapple(-205.28,54.22,266.6);await pitch(-.21);
  await reach(-208.029,54.25,.47);await frame('shoe');
  await use('Pick up a spare shoe');await atStep('rack');
  await reach(-207.123,48.584,.47);await hold('Slip it under','seat');
  await reach(-209.11,49.466,.48);
  await use('Sit with the porter');await sleep(760);
  await frame('seat');await use('Get up');
}
