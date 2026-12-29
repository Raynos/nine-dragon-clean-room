// Stage only a story start and a public street in a fresh local profile. After
// arrival every walk, press and turn is an ordinary input. Keep the game clock live.
// node tools/v3/breath.mjs http://127.0.0.1:54103/one/ <new output> front portrait
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { turning } from './camera/turn.mjs';
import { hands, walking } from './firstwalk-miss.mjs';

const [base,dir,route='front',layout='portrait'] = process.argv.slice(2);
const tea = { at: [-225.74,450.06,-124.45], yaw: Math.PI/2, id: 'tale/engine-row/gaps' };
const visits = {
  edge: tea, pair: tea,
  links: { at: [-226.62,450.06,-150.06], yaw: Math.PI/2, id: 'job/engine-row/links' },
  tray: { at: [-225.26,450.06,-136.51], yaw: -Math.PI/2, id: 'job/engine-row/tray' },
  mirrors: { at: [-193.2,400.18,-122], yaw: .46, id: 'secret/engine-row/spoke' },
  vent: { at: [-209.94,490.12,-126.6], yaw: Math.PI, id: 'job/engine/pressure' },
  front: { at: [-225.74,450.06,-124.2], yaw: Math.PI/2 },
};
const visit=visits[route];
const sizes={desktop:[1440,900],portrait:[402,874],landscape:[874,402]};
if (!sizes[layout] || !visit || !dir || !['localhost','127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Give a local game address, fresh output folder, route and layout.');
const [width,height] = sizes[layout], touch = layout!=='desktop';
const url = new URL(base); url.search = '?city=city&mute=1&stories=all&from=m7.lift&stand=' + visit.at.join(',');
const session='nine-dragon-v3-breath';
const busy = async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw new Error('Street walk is still in use.');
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
      if(m.params.type==='error'||/street-life|Preparing |goes on without|cannot be dressed/i.test(message)) report.errors.push(message);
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
      return {...h.pos, hp:h.vital.hp,dead:h.dead,grounded:h.grounded,yaw:one.game.cam.yaw,pitch:one.game.cam.pitch};
    })()`);
    report.trace.push(p);return p;
  };
  const state=()=>read(`(() => {
    const job=one.visit.file.mine.live.get('street-life')?.entries?.[${JSON.stringify(visit.id??'')}];
    return {word:one.playing?.use?.()?.word??one.playing?.prompt?.text, body:document.body.innerText,
      time:one.visit.city.clock.now, hour:one.visit.hour, gust:one.game.hero.catches.belts.find(b=>b.id==='gust')?.speed,
      coins:one.visit.earner.person.coins, job, hp:one.game.hero.vital.hp, scene:one.game.scene.children.length};
  })()`);
  const shot=async name=>{
    report[name]={...await state(), at:await sample()};
    report[name].paint=await read(`(() => {
      const scene=one.game.scene, r=one.screen.renderer;
      const set=scene.getObjectByName('covered shift meal')?.parent;
      let visible=0, triangles=0;
      set?.traverseVisible(g=>{
        if (!g.isMesh) return;
        visible++;
        triangles+=(g.geometry.index?.count??g.geometry.attributes.position.count)/3;
      });
      return {phone:one.game.told?.phone, gpu:!!r.backend?.isWebGPUBackend, active:!!set, visible, triangles,
        calls:r.info?.render?.drawCalls, frameTriangles:r.info?.render?.triangles};
    })()`);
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
    document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`),150,'No street after loading');
  await nap(1000);
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No stick');
  const controls={sample,read,shot,key,finger,press,centre,touch,stick,report,nap,until};
  const { step,pause }=walking(controls,390), { use,row,face:swipe,hint }=hands(controls);
  let pointerX = width - 50;
  const face = touch ? swipe : turning({ eval:read, send(method,event) {
    if (method==='Input.dispatchMouseEvent') pointerX=event.x;
    return send(method,event);
  } },width,height,false);
  const hold=async(word,ms=880)=>{
    const q=await hint(word);
    await down(q); await nap(ms); await lift();
    await nap(500);
  };
  const down = q => touch ? finger('touchStart', q) : key('keyDown', 'E');
  const lift = () => touch ? finger('touchEnd') : key('keyUp', 'E');
  const walk = async (x,z,yaw) => {
    await step(x,z,undefined,14500); const p=await pause();
    if (p.dead || !p.grounded || p.hp < report.arrival.hp) throw Error('Unsafe approach at '+x+', '+z);
    if (yaw!=null) await face(yaw);
  };
  const phase = async (name) => {
    await until(async()=> (await state()).job?.step === name, 4, 'Missing step '+name);
    await shot(name);
  };
  const work = async (word, next) => {
    await use(word); await nap(280);
    const q=await hint('Hold to');
    await shot('hands-'+next);
    await down(q);
    try { await until(async()=> {
      const {job,word}=await state();
      if(next==='weave' && !report.measuring && word?.includes('measuring')) await shot('measuring');
      return next==='done'?job?.result==='won':job?.step===next;
    },11,'Work did not advance to '+next); } finally { await lift(); }
    await nap(450); await shot(next);
  };
  const dial = async (word, direction, latch) => {
    await use(word); await hint(direction);
    const dir=direction==='Right'?1:-1;
    const letter=dir===1?'D':'A';
    if (touch) {
      await finger('touchStart',stick);
      await finger('touchMove',{x:stick.x+dir*60,y:stick.y});
    } else await key('keyDown',letter);
    try { await hint(latch); }
    finally { if(touch) await finger('touchEnd'); else await key('keyUp',letter); }
    await shot('dial'); await use(latch); await nap(450);
  };
  const choose = async text => {
    const p=await until(()=>centre('button.menu-row',text),5,'Missing choice '+text);
    const mouse=type=>send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
    if(touch) await finger('touchStart',p); else await mouse('mousePressed');
    await nap(950);
    if(touch) await finger('touchEnd'); else await mouse('mouseReleased');
    await nap(700);
  };
  if(visit.yaw!=null) await face(visit.yaw);
  await nap(1600); await shot('arrival');
  const [x,y,z]=visit.at, p=report.arrival.at;
  if(Math.hypot(p.x-x,p.y-y,p.z-z)>2.4 || p.dead) throw new Error('Wrong floor at arrival');
  if(route==='front') {
    const stops = [
      [-225.1,-122,1.4,'stove'],[-225.4,-117.9,1.8,'yard'],[-230,-118.3,.28,'rack'],
      [-232.5,-118.5,0,'gear'],[-225,-118,.1,'road'],[-225.25,-130,1.75,'fruit'],
      [-225.65,-137,1,'cakes'],[-225.8,-145,1.45,'rope'],[-225.85,-158,2,'north'],
    ];
    for(const [x,z,yaw,n] of stops) {
      await walk(x,z,yaw);await nap(380);await shot(n);
    }
  }
  if(report.arrival.job) throw Error('Not a fresh arrival');
  if (route==='edge' || route==='pair') {
    await use('One cup runs over');
    await shot('offer'); await row('Leave it for now');
    if((await state()).job) throw Error('Declining started the tale');
    await use('One cup runs over'); await row('Take a stick of chalk'); await phase('chalk');
    await hold('Chalk the waterline',1100); await phase('first');
    await walk(-224.68,-122.44,-1.58);
    if (touch) {
      await use('Catch the first shadow'); await hint('Hold to'); await nap(350);
      await shot('leaving');
      await finger('touchStart',stick);
      await finger('touchMove',{x:stick.x,y:stick.y+66});
      await nap(250); await finger('touchEnd');
      await hint('Catch the first shadow');
      await shot('unlocked');
      if(report.unlocked.job.step!=='first') throw Error('Backing out advanced the sight');
    }
    await work('Catch the first shadow','second');
    await walk(-224.72,-117.87,-1.58); await work('Catch the second shadow','third');
    await walk(-224.72,-113.14,-1.58); await work('Time the still blade','weave');
    await walk(-224.92,-119.44); await walk(-227.41,-119.47); await walk(-231.12,-119.24,.17);
    await shot('samples'); await use('Match the sailcloth'); await row('Trim a finger');
    if ((await state()).job.step!=='weave') throw Error('A wrong sample advanced');
    await use('Match the sailcloth'); await row('Open the tight weave');
    await phase('method'); await use('Choose a way'); await shot('methods');
    await row(route==='edge'?'Turn in the gaps':'Ask Oi to dog');
    await walk(-232.58,-119.23,.02); await shot('gear');
    if (route==='edge') await work('Work the tension screw','fit');
    else {
      await hold('Seat the service pin',1300);await phase('set');
      await dial('Turn the screw','Right','Seat the screw');await phase('fit');
    }
    await walk(-230.85,-119.39,.12);
    await use('Fit the new sail'); await shot('choice');
    if ((await state()).coins!==report.arrival.coins) throw Error('Paid before fit');
    await choose(route==='edge'?'Leave a loose edge':'Balance a pair');
    await shot('done');
    await walk(-227.5,-119.45); await walk(-225.71,-119.64);
    if(route==='pair') {
      await walk(-225.47,-117.84,-1.54);
      // Tip the phone view up from the samples to the overhead line.
      if(touch) for(let i=0;i<4;i++) {
        const dy=Math.max(-65,Math.min(65,106*((await sample()).pitch-.23)));
        if(Math.abs(dy)<6) break;
        const x=width*.56,y=height*.46;
        await finger('touchStart',{x,y});
        await finger('touchMove',{x,y:y+dy});
        await finger('touchEnd'); await nap(220);
      }
      await until(async()=> {
        const z=await read("one.game.scene.getObjectByName('delivery kite')?.position.z");
        return z!==undefined && Math.abs(z+117.84)<.63;
      },17,'No kite on the delivery line');
    } else await walk(-225.42,-125.17,1.6);
    await shot('after');
  }
  if (route==='links') {
    await use('A keeper'); await row('Take the cord'); await phase('test');
    await walk(-225.36,-148); await walk(-224.48,-143.13,-1.6); await shot('cord');
    await use('Compare the polished'); await row('The last pair'); await phase('test');
    await use('Compare the polished'); await row('The middle pair'); await phase('draw');
    await dial('Draw in the long loop','Left','Catch the ring');
    await walk(-225.5,-141); await walk(-225.5,-134.42); await walk(-224.39,-132.46,-1.53);
    await hold('Send a tug',1150); await shot('done');
    await walk(-225.54,-121.68); await walk(-224.62,-109.14,Math.PI);
    await walk(-226.78,-109.14);
    await shot('before-gust');
    report.crossing=await read(`[-228.6,-227.7,-226.8,-225.9,-225.47,-224.8].map(x=>({
      x, ahead:[.16,.44,.9,1.56].map(y=>one.game.fight.phys.cast(x,450.05+y,-108,0,0,1,7)?.t)
    }))`);
    await walk(-226.84,-94.81);
    await walk(-228.14,-93.47,-2.26);
    await hint('Keeper Fung');
    const signal=async(name,from,to)=>{
      await until(async()=>{
        const {time,job}=await state(), phase=(time-job.updated)%8;
        return phase>from && phase<to;
      },11,'Missed '+name);
      await shot(name);
    };
    await signal('keeper',2.56,3.7);
    await signal('reply',4.37,5.04);
  }
  if (route==='tray') {
    await use('A meal for the next shift'); await row('Carry the hot rice'); await phase('carry');
    await walk(-225.17,-129.65); await walk(-224.66,-127.49,-1.63);
    await shot('shelf');
    await hold(report.shelf.job.progress>=2?'Settle the loose lid':'Rest the tray',1000); await phase('rest-drum');
    await walk(-225.63,-124.56); await walk(-224.74,-127.43,-1.73);
    await hold('Lift the covered tray',1000);
    await until(async()=> (await state()).job?.step==='carry',4,'Did not reclaim the tray');
    await shot('reclaimed');
    await walk(-225.64,-120.04); await walk(-227.31,-119.51,1.05);
    if((await state()).job.progress>=2) {
      await hold('Settle the loose lid',1000); await phase('rest-five');
      await hold('Lift the covered tray',1000);
    }
    await use('Pass in the rice'); await row('Hand over the rice');
    await hint('Hold to'); await nap(750); await shot('serving');
    await down(await hint('Hold to'));
    try { await until(async()=>!!(await state()).job?.result,8,'Did not pass in the meal'); } finally { await lift(); }
    await nap(600); await shot('done');
  }
  if (route==='mirrors') {
    const reflector = async name => {
      const mirror = 'Tam reflector ' + name;
      await until(()=>read(`!!one.game.scene.getObjectByName(${JSON.stringify(mirror)})?.visible`),6,'Missing '+mirror);
    };
    await use('Sight through Tam'); await row('Take the sight'); await phase('turn');
    await dial('Raise the mirror spoke','Right','Mark the spoke'); await phase('climb');
    await walk(-191,-122); await walk(-186.14,-127.53); await walk(-186.4,-129.35,1.53);
    await reflector('rise'); await shot('foot');
    const levels = [411,419,431,440,453,461.5,472,480,490];
    for (let i=0; i<levels.length; i++) {
      const west=i%2===0;
      const z=west?-129.45:-126.82;
      // Walk inside the two western tanks at 431 and 472 m, and past
      // the blue pipe on the fourth landing. The reverse walk takes
      // the same line in tests/v3/breath-walk.test.ts.
      if (i) await walk(west?-185.24:-212.59,z);
      await walk(west?-212.59:-185.24,z);
      const p=await sample();
      if (Math.abs(p.y-levels[i])>.38) throw Error('Missed stair landing '+(i+1));
      if(i===2) { await reflector('outside'); await shot('third-flight'); await hold('Read the third reflector',850); await phase('high'); }
      if(i===5) { await reflector('high'); await face(-1.51); await shot('sixth-flight'); await hold('Line up the fork',850); await phase('top'); }
    }
    await walk(-212.8,-126.76); await walk(-209.94,-126.6,Math.PI);
    await reflector('top'); await shot('ninth-flight');
    await use('Frame all five'); await row('Rub the glass clear'); await shot('done');
    await walk(-203.79,-126.2,-1.48); await shot('watch');
    await walk(-198.85,-127.24); await walk(-196.48,-127.32); await walk(-195.1,-128.86,.2);
    await hint('Read the stoker'); await shot('handoff');
    const other=await read("one.visit.file.mine.live.get('street-life')?.entries");
    if(other?.['secret/engine/clasp']||other?.['job/engine/pressure']) throw Error('Changed the stoker’s order');
  }
  if (route==='vent') {
    // The existing stoker owns the key, shutters, pressure, payment and clasp.
    // Repeat independently of the mirror walk, even without Tam's receipt.
    const dials = () => read(`['one','ten','three','five','six'].map(id=>{
      const g=one.game.scene.getObjectByName('Tam wheel '+id);
      return g?.visible?g.rotation.z:null;
    })`);
    await walk(-203.79,-126.2,-1.48);
    await walk(-199.32,-127.54,-.79); await shot('rear');
    await walk(-198.85,-127.24); await walk(-196.48,-127.32); await walk(-195.1,-128.86,.2);
    await use('Read the stoker'); await row('Take the key'); await phase('vent');
    await walk(-196.61,-129.04,Math.PI/2); await hint('Turn the guarded vent');
    // Closing the stoker's menu can leave the lens on the whistle and
    // the pressure tabs. Keep that view, then look up at the top rail.
    await shot('pressure');
    let y=height/2;
    for(let i=0;i<7;i++) {
      const delta=(await sample()).pitch-.15;
      if(Math.abs(delta)<.035) break;
      if(touch) {
        const p={x:width*.55,y:height*.47};
        await finger('touchStart',p);
        await finger('touchMove',{x:p.x,y:p.y+Math.max(-65,Math.min(65,106*delta))});
        await finger('touchEnd');
      } else {
        y+=Math.max(-175,Math.min(175,Math.round(delta/.0023)));
        await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:pointerX,y,button:'none'});
      }
      await nap(190);
    }
    await nap(390);
    await shot('before'); report.closed=await dials();
    const whistle = async age => {
      await until(async()=>{
        const { time,job }=await state();
        return job?.step==='stamp' && time-job.updated>=age;
      },8,'No whistle at '+age);
    };
    await hold('Turn the guarded vent',970); await whistle(.8); await phase('stamp');
    report.opened=await dials();
    if(report.closed.some(v=>v===null)||report.closed.every(v=>v===0)||report.opened.some(v=>v!==0))
      throw Error('The five wheels did not line up');
    await whistle(4.2); await shot('after'); report.release=await dials();
    if(report.release.some(v=>v===null)||report.release.every(v=>v===0)) throw Error('The wheel strip stayed aligned');
    const book=await read("one.visit.file.mine.live.get('street-life')?.entries");
    if(report.after.job?.step!=='stamp'||report.after.coins!==report.arrival.coins||
        book?.['secret/engine/clasp']||book?.['secret/engine-row/spoke']) throw Error('Changed a roof receipt');
  } else if (visit.id) {
    const {job,coins}=report.done;
    const choice={edge:'edge',pair:'pair',links:'joined',tray:'five',mirrors:'reflected'}[route];
    if(job?.result!=='won'||job?.choice!==choice||job?.pending) throw Error('Wrong receipt');
    const wage=route==='mirrors'?'':visit===tea?'first':'job';
    if (job.paid.join()!==wage || (wage?coins<=report.arrival.coins:coins!==report.arrival.coins))
      throw Error('Wrong award on completion');
    if ((await state()).coins!==coins) throw Error('Unexpected second award');
  }
  const samples=Object.values(report).map(frame=>frame?.paint).filter(p=>p?.active);
  report.observed={
    hp:Math.min(...report.trace.map(p=>p.hp)),
    low:Math.min(...report.trace.map(p=>p.y)), high:Math.max(...report.trace.map(p=>p.y)),
    maxVisibleProps:Math.max(0,...samples.map(p=>p.visible)), maxVisibleTriangles:Math.max(0,...samples.map(p=>p.triangles)),
    gpu:report.arrival.paint.gpu, phone:report.arrival.paint.phone,
  };
  if (report.observed.hp<report.arrival.hp || report.trace.some(p=>p.dead)) throw Error('Health lost en route');
  if (!samples.length) throw Error('No Engine Row props observed');
  if(report.errors.length) throw new Error('Reported errors');
  console.log(route, report.arrival.word, report.done?.job, report.observed, report.trace.at(-1));
} catch(error) {
  report.failure=error.message; process.exitCode=1;
  if(page) {
    report.visible=await page.eval('document.body.innerText').catch(()=>'');
    if (visit.id) report.failedAt=await page.eval(`one?.visit?.file.mine.live.get('street-life')?.entries?.[${JSON.stringify(visit.id)}]`).catch(()=>undefined);
    await page.shot(width,height,1,84).then(data=>writeFileSync(join(dir,'failure.jpg'),data)).catch(()=>{});
  }
  console.log(route,report.failure,report.trace.at(-1),report.errors);
} finally {
  page?.close();await closeSession(session);
  await until(async()=>!(await busy()),6,'Session stayed open');
  writeFileSync(join(dir,'trace.json'),JSON.stringify(report,null,2)+'\n');
}
