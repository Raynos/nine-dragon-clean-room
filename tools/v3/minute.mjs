// A fresh character on a public landing, then only player controls.
// node tools/v3/minute.mjs http://localhost:54102/one/ <new output> hatch portrait
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { hands, walking } from './firstwalk-miss.mjs';


const [base,dir,route='hatch',layout='portrait'] = process.argv.slice(2);

const id='tale/four-towers/minute';
const visits = {
  hatch: {at:[142.24,330.05,-139.68], yaw:0, id},
  whisper: {at:[118.71,331.09,-157.64], yaw:Math.PI/2, id:'secret/four-towers/whisper'},
  trolley: {at:[124.47,333.53,-188.77], yaw:-Math.PI/2, id:'job/four-towers/trolley'},
  nod: {at:[159.12,412.03,-110.7], yaw:-1.38, id:'secret/four-towers/nod'},
  reel: {at:[146.9,453.73,-151.84], yaw:Math.PI/2, id:'secret/four-towers/nod'},
  lid: {at:[130.61,330.15,-122], yaw:Math.PI/2, id:'job/four-towers/lids'},
};
visits.rounds=visits.lid;
const visit=visits[route];
const sizes={desktop:[1440,900],portrait:[402,874],landscape:[874,402]};
if (!sizes[layout] || !visit || !dir || !['localhost','127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Give a local game address, fresh output folder, route and layout.');
const [width,height] = sizes[layout], touch = layout!=='desktop';
const url = new URL(base); url.search = '?city=city&mute=1&stories=all&from=m7.lift&stand=' + visit.at.join(',');
const session='nine-dragon-v3-minute';
const busy = async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw new Error('Four Towers walk is still in use.');
mkdirSync(dir);
const report = { route, layout, width, height, url:url.href, errors:[], warnings:[], trace:[] };
const nap = ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,secs,reason) {
  for(let end=Date.now()+secs*1000;Date.now()<end;) {
    const q=await fn(); if(q) return q;
    await nap(60);
  }
  throw new Error(reason);
}
let page;
try {
  page=await connect(await browserUrlAsync(session));
  const {send, eval:read}=page;
  page.on(m=>{
    if(m.method==='Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled' && ['warning','error'].includes(m.params.type)) {
      const message=m.params.args.map(q=>q.value??q.description).join(' ');
      if(m.params.type==='error'||/street-life|Preparing |not painted, the plain boxes stay|goes on without|cannot be dressed/i.test(message)) report.errors.push(message);
      else report.warnings.push(message);
    }
  });
  const centre=(css,text)=>read(`(() => {
    const e=[...document.querySelectorAll(${JSON.stringify(css)})].find(q=>q.getClientRects().length && !q.disabled && q.innerText.includes(${JSON.stringify(text)}));
    if(!e) return null;
    const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
  })()`);
  const sample=async()=>{
    const p=await read(`(() => {
      const h=one.game.hero;
      return {...h.pos, hp:h.vital.hp,dead:h.dead,grounded:h.grounded,yaw:one.game.cam.yaw,hook:h.hook?.id};
    })()`);
    report.trace.push(p);return p;
  };
  const state=()=>read(`(() => {
    const job=one.visit.file.mine.live.get('street-life')?.entries?.[${JSON.stringify(visit.id??'')}];
    const props=one.game.scene.children.flatMap(p=>p.children.filter(q=>q.name.startsWith('Supper / ')&&q.visible));
    let meshes=0, triangles=0;
    for (const group of props) for (const part of group.children) if(part.isMesh&&part.visible) {
      meshes++;
      triangles+=(part.geometry.index?.count??part.geometry.getAttribute('position').count)/3;
    }
    return {word:one.playing?.use?.()?.word, prompt:one.playing?.prompt?.text, hands:one.playing?.hands, fighting:one.game.fight.fighting, body:document.body.innerText, time:one.visit.city.clock.now,
      coins:one.visit.earner.person.coins, hour:one.visit.hour, phone:one.game.told?.phone, gpu:!!one.screen?.renderer?.backend?.isWebGPUBackend,
      job, story:one.visit.file.mine.live.get('street-life')?.entries?.['tale/four-towers/minute'],
      echo:one.visit.file.mine.live.get('street-life')?.entries?.['secret/four-towers/whisper'],
      bag:one.visit.won.finds.includes('four-towers.last-glass'),
      hp:one.game.hero.vital.hp, scene:one.game.scene.children.length,
      here:props.map(q=>q.name.slice(9)),meshes,triangles};
  })()`);
  const shot=async name=>{
    report[name]={...await state(), at:await sample()};
    writeFileSync(join(dir,name+'.jpg'),await page.shot(width,height,1,85));
  };
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  const press=async p=>{
    if(touch) {await finger('touchStart',p);await nap(110);await finger('touchEnd');}
    else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
  };
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.open(url.href);
  await until(()=>read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
    document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`),115,'No street after loading');
  await nap(1000);
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No stick');
  const controls={sample,read,shot,key,finger,press,centre,touch,stick,report,nap,until};
  const { step,pause,steer }=walking(controls,329), { use,row,face:swipe,hint }=hands(controls);
  // Turn with the mouse on desktop as well. In particular, see the table
  // from the return rail instead of looking back down the laundry line.
  let mouse=width-60;
  const face=async yaw=>{
    if(touch) return swipe(yaw);
    if(!await read('!!document.pointerLockElement')){
      mouse=width-60;
      for(const type of ['mouseMoved','mousePressed','mouseReleased'])
        await send('Input.dispatchMouseEvent',{type,x:mouse,y:height*.5,button:type==='mouseMoved'?'none':'left',clickCount:1});
      await until(()=>read('!!document.pointerLockElement'),3,'Mouse look did not start');
    }
    for(let i=0;i<16;i++){
      const dx=(await sample()).yaw-yaw;
      const turn=Math.atan2(Math.sin(dx),Math.cos(dx));
      if(Math.abs(turn)<.075) return;
      mouse+=Math.max(-238,Math.min(238,Math.round(turn/.0023)));
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:mouse,y:height*.5});
      await nap(125);
    }
    throw Error('Could not turn with the mouse');
  };
  const hold=async(word,ms=880)=>{
    const q=await hint(word);
    if(touch) await finger('touchStart',q); else await key('keyDown','E');
    try {await nap(ms);} finally {if(touch)await finger('touchEnd');else await key('keyUp','E');}
    await nap(500);
  };
  if(visit.yaw!=null) await face(visit.yaw);
  await nap(1600); await shot('arrival');
  const [x,y,z]=visit.at, p=report.arrival.at;
  if(Math.hypot(p.x-x,p.y-y,p.z-z)>2.4 || p.dead) throw new Error('Wrong floor at arrival');

  const go=async(x,z)=>{ await step(x,z,undefined,16500); const p=await pause();
    if(p.dead||p.hp<report.arrival.hp) throw new Error('Unsafe arrival at '+x+', '+z);
  };
  async function carry(start,x,z,rest,name,via=[]) {
    await use(start);
    await until(async()=> (await state()).hands==='walk',3,'No carrying turn at '+start);
    if(name==='gate') await shot('full');
    for(const [a,b] of via) await go(a,b);
    await go(x,z);
    await shot(name+'-before');
    await hold(rest,1120);
    await until(async()=> (await state()).hands==='all',3,'Did not set down at '+name);
    await shot(name);
  }
  async function menu(word,choice) {await use(word);await row(choice);}
  async function dial(start,done,reverse=false) {
    await use(start);
    await hint(reverse?'Left to':'Right to',4);
    await steer(reverse?-1:1,0);
    try { await hint(done,5); }
    finally { await steer(0,0); }
    await use(done);
    await until(async()=> (await state()).hands==='all',3,'Dial stayed open at '+start);
  }
  const game=async()=>{const q=await state(); if(q.hp!==report.arrival.hp || q.fighting || q.body.includes('Beaten'))throw new Error('Encounter on meal round'); return q;};
  if(route==='reel') {
    await menu('A sheet in a film reel','Wind in the laundry');await shot('loose');
    if(report.loose.job?.step!=='one'||report.loose.coins!==report.arrival.coins) throw Error('Wrong first clue');
    await face(Math.PI);await go(145,-145.6);
    await hold('Take the hoist to the lane');
    await until(async()=> (await sample()).y<331,10,'Hoist failed to descend');
    await nap(1900);await shot('down');await game();
    await face(-Math.PI/2);await go(142.23,-139.47);await face(0);
  }
  if(route==='hatch'||route==='reel') {
    await menu('Where did the cooks','Take Yau');
    await shot('accepted');
    if(report.accepted.story?.step!=='door'||report.accepted.coins!==report.arrival.coins) throw new Error('Wrong order');
    await face(Math.PI/2);
    await carry('Lift the soup tray',134.2,-138.49,'Rest on the flag','gate',[[138.66,-139.2],[134.96,-139.2]]);
    await face(Math.PI);
    await carry('Take the tray',130.94,-126.06,'Rest on the flag','basin');
    await face(-Math.PI/2);
    await carry('Lift it for',136.31,-123.84,'Set it on the slide','hall');
    await use('Release the empty tray');
    await hold('Hold for',3300);
    await shot('caught');
    if(report.caught.story?.step!=='down') throw new Error('Missed the return');
    await face(Math.PI/2);
    await carry('Carry the empty',134.14,-138.24,'Rest on the flag','back',[[133.29,-124.37]]);
    await face(-Math.PI/2);
    await go(134.78,-139.17);await go(137.84,-139.23);
    await use('Open the service ledger'); await shot('ledger');await row('One minute');
    await go(134.24,-139.19);
    await face(0);
    await go(132.38,-157.13);
    await menu('Ask for a kitchen pass','Clip on');await shot('slip');
    await go(131.35,-161.89);await go(130.62,-163.26);
    await go(130.62,-169.05);await shot('guards');await game();
    await go(130.58,-180.4);await shot('landing');await game();
  }
  if(route==='hatch') {
    await face(Math.PI/2);await go(124.47,-180.4);await go(124.39,-179.3);
    await hold('Lift the soup ticket');await shot('kitchen');
    if((await game()).job?.step!=='kitchen') throw new Error('No soup ticket');
    await face(0);
    await go(124.4,-195.36);await face(Math.PI/2);await go(120.23,-195.36);
    await shot('shutter');
    await dial('Turn the kitchen shutter','Trace the steam');
    await go(115.6,-195.36);await face(0);await go(115.28,-201.47);
    await face(-Math.PI/2);await shot('waiting');
    if(!report.waiting.here.includes('Waiting bowls')) throw Error('No waiting bowls');
    await menu('Count the waiting bowls','Ask for a place');
    await face(0);await go(115.47,-207.6);await face(Math.PI/2);await go(112.42,-207.6);
    await shot('laundry');await hold('Turn the hanging aprons');
    await go(108.91,-207.6);await face(0);await go(108.91,-215.28);await face(-Math.PI/2);
    await use('Catch the laundry peg');await shot('peg');
    await hold('Hold for',3050);
    if((await game()).job?.step!=='press') throw new Error('Missed the peg');
    await face(0);await go(108.91,-221.7);
    await face(Math.PI/2);await go(104.52,-221.7);await shot('striped');
    await go(100.45,-221.7);await face(0);await go(100.45,-226.15);
    await face(-Math.PI/2);await use('Match the two tickets');await shot('decision');
    if(touch) {await row('Pad the wheels');await dial('Bind the trolley wheels','Tie the pad',true);}
    else {await row('Swap the two deliveries');await dial('Move linen ahead','Exchange slots');}
    await shot('receipt');
    const {job}=await game();
    if(job?.choice!==(touch?'pad':'table')||job.result!=='won'||job.paid?.join()!=='first') throw new Error('Missing decision or wage');
    await face(Math.PI);await go(100.45,-221.7);await face(-Math.PI/2);await go(108.91,-221.7);
    await face(Math.PI);await go(108.91,-207.6);await face(-Math.PI/2);await go(115.46,-207.6);
    await face(Math.PI);await go(115.18,-202.95);await face(-2.28);
    await shot('supper');
    if(report.supper.here.includes('Six places')===touch || report.supper.here.includes('Waiting bowls')!==touch)
      throw new Error('Wrong kitchen');
    if(touch) {
      await face(Math.PI);await go(115.28,-195.36);await face(-Math.PI/2);
      await go(124.42,-195.36);await face(Math.PI);await go(124.95,-180.75);
      await face(-Math.PI/2);await shot('lesson');await use('Try Yau');
      await go(130.59,-180.4);await face(Math.PI);
      for(const z of [-178.95,-177.4,-175.84,-174.3,-172.33]) {
        await go(130.59,z);await nap(350);
      }
      await shot('landed');await game();
      if(!report.landed.body.includes('Four rests')) throw Error('Missed a tread');
      if(report.landed.coins!==report.receipt.coins) throw Error('Practice paid');
    }
  }
  if(route==='nod') {
    if(report.arrival.bag||report.arrival.job) throw Error('Already collected the last glass');
    await use('Open');await hint('Look into the pane');
    await shot('bag');
    if(!report.bag.bag || report.bag.coins<=report.arrival.coins) throw Error('Original find did not pay');
    await use('Look into the pane');
    await shot('gesture');
    if(report.gesture.hands!=='none') throw Error('No bow');
    await until(async()=> (await state()).hands==='all',3,'Gesture did not end on its own');
    await shot('free');
    const t=report.free.time-report.bag.time;
    if(t<1.24||t>2.1||report.free.job||report.free.coins!==report.bag.coins) throw Error('Early secret, late exit or extra payment');
    await use('Look into the pane');
    await until(async()=> (await state()).hands==='all',3,'Repeat did not end');
    await go(158.19,-110.72);
    await shot('moved');
    if(report.moved.job||report.moved.coins!==report.bag.coins) throw Error('A gesture paid');
  }
  if(route==='lid'||route==='rounds') {
    await menu('A lid in the net','Make a rubbing');
    await face(0);await go(133.8,-135.57);await face(-Math.PI/2);
    await shot('fish');await dial('Roll the fish lid','Take the rubbing');
    await face(0);await go(133.98,-148.97);await face(-Math.PI/2);
    await hold('Rub the brass ridge');await shot('greens');
    await face(Math.PI);await go(133.91,-139.2);await face(-Math.PI/2);
    await go(145.34,-139.2);await face(0);await shot('tea');
    await dial('Align the tea stain','Copy the last letter',true);
    await face(Math.PI/2);await go(137.12,-139.14);await face(Math.PI);
    await menu('Hang the cook','Pong');await shot('retry');
    if(report.retry.job?.step!=='name'||report.retry.coins!==report.arrival.coins) throw Error('Wrong rubbing was spent');
    await menu('Hang the cook','Ping');await shot('rack');
    const w=(await game()).job;
    if(w?.choice!=='ping'||w.paid?.join()!=='job') throw Error('No cook receipt');
    if(route==='rounds') {
      await face(Math.PI/2);await go(134.17,-139.21);
      await face(0);await go(132.53,-157.24);
      await face(1.7);await go(130.08,-157.18);await go(118.94,-155.92);await go(118.71,-157.64);
      await shot('tube');
    }
  }
  if(route==='reel') {
    // The canopy lies within a rope's length of the paid kitchen stair.
    // Take the actual hook and leap to the landing again after the third clip.
    if(!report.landing.at.hook?.includes('135.1_337.05_-189.68')) { await face(-.47);await nap(450); }
    await shot('hook');
    if(!report.hook.at.hook?.includes('135.1_337.05_-189.68')) throw Error('Wrong hook at the pantry stair');
    if(touch) await press(await until(()=>centre('#touch .grapple',''),3,'No grapple'));
    else {await key('keyDown','Q');await nap(110);await key('keyUp','Q');}
    await until(async()=>{const p=await sample();return p.grounded&&p.y>335;},6,'Hook missed');
    await go(135.25,-189.05);await face(-Math.PI/2);await shot('corner');
    await hold('Catch the first clip');
    await face(Math.PI);await go(134.72,-186.45);await use('Match the second shadow');
    await hold('Hold for',3100);
    await go(134.93,-183.47);await shot('hem');await use('Read the third clip');
    if((await game()).job?.step!=='nod') throw Error('No third clip');
    await go(133.99,-182.35);await face(2.1);await shot('jump');
    // Push forward in the new camera direction for the run-up.
    await steer(0,-1);await nap(90);
    if(touch) {
      const pushed={id:1,x:stick.x,y:stick.y-54}, jump=await centre('#touch .button.jump','');
      if(!jump) throw Error('No jump at the canopy edge');
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pushed,{id:2,...jump}]});
      await nap(120);await steer(0,0);
    } else {
      const leap=type=>send('Input.dispatchKeyEvent',{type,code:'Space',key:' ',windowsVirtualKeyCode:32});
      await leap('keyDown');await nap(130);await leap('keyUp');
    }
    await go(130.26,-180.46);await shot('stairs');
    await face(Math.PI);await go(130.53,-172.14);await go(130.62,-163.26);
    await go(131.35,-161.89);await go(132.38,-157.13);await go(134.24,-139.19);
    await face(-Math.PI/2);await go(138.44,-139.14);
    await go(150.32,-139.18);await go(150.4,-137.88);
    await go(159.44,-137.88);await shot('passed');await go(159.68,-139.15);await go(162.36,-139.15);
    await hold('Take the goods lift up');await until(async()=> (await sample()).y>410,9,'Goods lift failed');
    await nap(1600);await go(153,-127);await face(3.37);await go(156.5,-112);await go(159,-110.5);
    await face(-1.38);await shot('pane');await use('Open');
    await hint('Return the silent nod');await shot('bag');await use('Return the silent nod');
    await shot('nod');await until(async()=> (await state()).job?.choice==='nod',4,'No answer');
    await shot('greeted');await game();
    if(!report.bag.bag||report.greeted.coins!==report.bag.coins) throw Error('Missing or duplicate find');
  }
  if(route==='whisper'||route==='rounds') {
    const purse=(await game()).coins;
    await menu('Whisper into','Keep a bowl');
    await go(118.94,-155.92);await go(90.88,-152.23);await go(90.48,-155.31);
    await shot('wind');await use('Listen beneath');
    await go(90.88,-152.23);await go(37.74,-145.23);await go(37.53,-146.8);await shot('public');
    await menu('Hear the steward','Take the waiting bowl');await shot('shared');
    if((await game()).echo?.choice!=='kept'||report.shared.coins!==purse) throw Error('Wrong bridge response');
  }
  if(route==='trolley') {
    await menu('One trolley left',touch?'Take the public hatch':'Use the watched passage');
    if(touch) {
      await face(Math.PI);await carry('Wheel to the public hatch',124.42,-176.54,'Park the trolley','cover');
      await face(Math.PI/2);await dial('Pull down a cover','Tie off');
      await face(0);await carry('Take the trolley brake',120.19,-195.36,'Park the trolley','under',[[124.4,-195.36]]);
    } else {
      await carry('Take the trolley brake',120.19,-174.75,'Park the trolley','under',[[124.4,-174.75]]);
    }
    const crossing=touch?-207.6:-193.4;
    await face(Math.PI/2);await use('Take the trolley brake');await shot('wheels');
    await go(115.65,touch?-195.36:-174.75);await face(0);
    await go(115.53,crossing);await shot('mirror');
    await until(async()=> (await state()).prompt?.includes('Bridge brake'),9,'Never cleared the mirror');
    await face(Math.PI/2);await go(112.42,crossing);await hold('Park the trolley',1020);await shot('other');
    await carry('Take the trolley brake',104.57,-202.74,'Park the trolley','rolled',[[108.91,crossing],[108.91,-202.74]]);
    await hold('Set the brake');await shot('brake');
    const w=(await game()).job;
    if(w?.choice!=='blue'||w.paid?.join()!=='job') throw Error('No cart receipt');
  }
  if(report.errors.length) throw new Error('Reported errors');
  console.log(route, report.arrival.word, report.accepted?.job?.step, report.trace.at(-1));
} catch(error) {
  report.failure=error.message; process.exitCode=1;
  if(page) {
    report.visible=await page.eval('document.body.innerText').catch(()=>'');
    await page.shot(width,height,1,84).then(data=>writeFileSync(join(dir,'failure.jpg'),data)).catch(()=>{});
  }
  console.log(route,report.failure,report.trace.at(-1),report.errors);
} finally {
  page?.close();await closeSession(session);
  await until(async()=>!(await busy()),6,'Session stayed open');
  writeFileSync(join(dir,'trace.json'),JSON.stringify(report,null,2)+'\n');
}
