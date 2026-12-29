// Start on a public sill. All movement, menus and parries use ordinary keyboard
// or touch input. The live tell clock is sampled to time the button press.
// node tools/v3/sparring.mjs http://localhost:54101/one/ <new output> cotton desktop [reload]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { hands, walking } from './firstwalk-miss.mjs';

const [base,dir,route='cotton',layout='portrait',again] = process.argv.slice(2);
const visits = {
  cotton: { at: [-4.6,250.16,193.5], x: -8.81, name: 'Ah Lun', id: 'tongue-court-cotton' },
  regulator: { at: [62.8,218.50,-132.4925], x: 58.6, name: 'Ah Yu', id: 'winding-rooms-regulator' },
  bamboo: { at: [6.6,250.16,203], x: 10.81, name: 'Kai Po', id: 'tongue-court-bamboo' },
  bell: { at: [-28.92,120.06,89], x: -33.13, name: 'Chor', id: 'lamp-cellars-night-bell' },
};
const visit=visits[route];
const sizes={desktop:[1440,900],portrait:[402,874],landscape:[874,402]};
if (!sizes[layout] || !visit || !dir || !['localhost','127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Give a local game address, fresh output folder, route and layout.');
const [width,height] = sizes[layout], touch = layout!=='desktop';
const url = new URL(base); url.search = '?city=city&mute=1&stories=all&from=m7.lift&stand=' + visit.at.join(',');
const session='nine-dragon-v3-spar';
const busy = async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw new Error('Sparring walk is still in use.');
mkdirSync(dir);
const report = { route, layout, width, height, url:url.href, errors:[], warnings:[], trace:[] };
const nap = ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,secs,reason,pause=60) {
  for(let end=Date.now()+secs*1000;Date.now()<end;) {
    const q=await fn(); if(q) return q;
    await nap(pause);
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
      if(m.params.type==='error'||/sparring|Preparing /i.test(message)) report.errors.push(message);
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
      return {...h.pos, hp:h.vital.hp,dead:h.dead,grounded:h.grounded,yaw:one.game.cam.yaw};
    })()`);
    report.trace.push(p);return p;
  };
  const state=(quick=false)=>read(`(() => {
    const f=one.game.fight, person=one.visit.earner.person;
    const foe=f.foes.filter(q=>q.name===${JSON.stringify(visit.name)});
    const tell=foe[0]?.act?.tell;
    return {word:one.playing?.use?.()?.word, count:one.playing?.count, time:f.time,
      body:${quick?'null':'document.body.innerText'}, foes:foe.length, heard:f.heard, pose:foe[0]?.st, grounded:f.hero.grounded,
      left:tell&&!tell.struck? tell.strikeAt-f.time:null, move:tell?.attack.does,
      coins:person.coins, xp:person.xp, level:person.level, hp:f.fighter.hp,
      scores:one.visit.file.mine.live.get('sparring')?.rooms?.[${JSON.stringify(visit.id)}],
      scene:one.game.scene.children.length};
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
  async function arrive(address) {
    await page.open(address);
    await until(()=>read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
      document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`),90,'No street after loading');
    await nap(1000);
  }
  await arrive(url.href);
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No stick');
  const controls={sample,read,shot,key,finger,press,centre,touch,stick,report,nap,until};
  const { step,pause }=walking(controls,visit.at[1]-1.5), { use,row,face,hint }=hands(controls);
  const word='Spar with '+visit.name;
  await face(visit.x<visit.at[0]?Math.PI/2:-Math.PI/2);
  await nap(800); await shot('arrival');
  const [x,y,z]=visit.at, p=report.arrival.at;
  if(Math.hypot(p.x-x,p.y-y,p.z-z)>1.6 || p.dead) throw new Error('Wrong floor at arrival');
  await step(visit.x,z); await pause();
  await hint(word,8); await shot('inside'); await use(word);
  await until(()=>centre('button.menu-row','Leave'),6,'Spar menu missing');
  await nap(330); await shot('offer'); await row('Leave'); await shot('declined');
  if(report.declined.foes || report.declined.scores) throw new Error('Encounter began before consent');
  await use(word); await row('Start sparring');
  await until(async()=> (await state()).left>.34,10,'Missing opening tell');
  await shot('first');
  if(report.first.foes!==1) throw new Error('Duplicate or absent partner');
  await until(()=>centre('button.menu-row','Spar again'),40,'Missing rematch after losing');
  await nap(330); await shot('lost');
  if(report.lost.scores?.losses!==1 || report.lost.foes) throw new Error('Incorrect loss');
  await row('Spar again');
  const taps={};
  if(touch) for(const act of ['parry','jump','attack','dodge'])
    taps[act]=await until(()=>centre('#touch .button.'+act,''),5,'No '+act+' button');
  const tap=async act=>{
    if(act==='dodge') {
      if(touch) {
        const thumb={x:stick.x+28,y:stick.y-44,id:1};
        await finger('touchStart',stick); await finger('touchMove',thumb);
        await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[thumb,{...taps.dodge,id:2}]});
        await nap(90); await finger('touchEnd');
      } else {
        const shift=type=>send('Input.dispatchKeyEvent',{type,key:'Shift',code:'ShiftLeft',windowsVirtualKeyCode:16});
        await Promise.all([key('keyDown','W'),key('keyDown','D'),shift('keyDown')]);
        await nap(80);
        await Promise.all([shift('keyUp'),key('keyUp','D'),key('keyUp','W')]);
      }
      return;
    }
    if(touch) return press(taps[act]);
    const sendButton=type=>act==='jump'
      ?send('Input.dispatchKeyEvent',{type,key:' ',code:'Space',windowsVirtualKeyCode:32})
      :key(type,act==='parry'?'X':'C');
    await sendButton('keyDown'); await nap(50); await sendButton('keyUp');
  };
  report.replies=[]; report.calls=[];
  let pressed=-1, cut=-1;
  await until(async()=>{
    const t=await state(true);
    if(t.foes===0) return true;
    if(report.calls.at(-1)?.count!==t.count) report.calls.push({time:t.time,count:t.count});
    if(t.left!=null && t.left<(t.move==='jump' ? .33 : .21) && t.time-pressed>.7){
      pressed=t.time;
      report.replies.push({time:t.time,left:t.left,count:t.count,act:t.move});
      await tap(t.move);
    } else if(t.count?.includes('Cut now') && t.grounded && t.time-cut>.42){
      cut=t.time;
      report.replies.push({time:t.time,count:t.count,act:'attack'});
      await tap('attack');
    }
    return false;
  },55,'Rematch timed out',20);
  await nap(330); await shot('win');
  if(report.win.scores?.wins!==1 || report.win.foes) throw new Error('No win');
  await row('Clean round'); await hint('End spar'); await shot('clean');
  await use('End spar');
  await step(visit.x,z); await pause();
  await hint(word,5); await shot('ended');
  if(report.ended.foes || JSON.stringify(report.win.scores)!==JSON.stringify(report.ended.scores))
    throw new Error('Retired round leaked an actor or changed the score');
  if(report.ended.heard!==report.win.heard || report.clean.heard!==report.win.heard+1)
    throw new Error('Unbalanced fight listeners at rematch');
  await use(word); await row('Start sparring'); await hint('End spar');
  await step(x,z); await pause(); await shot('outside');
  if(report.outside.foes || report.outside.word==='End spar' ||
     JSON.stringify(report.outside.scores)!==JSON.stringify(report.ended.scores))
    throw new Error('Walking out should end the bout with no score');
  for(const k of ['coins','xp','level','hp']) if(report.outside[k]!==report.arrival[k])
    throw new Error('Unexpected '+k+' change');
  if(again==='reload') {
    const address=new URL(await read('location.href'));
    if(address.searchParams.has('from') || address.searchParams.has('stand')) throw new Error('Still at the staged address');
    await arrive(address.href);
    await shot('returned');
    if(report.returned.foes || JSON.stringify(report.returned.scores)!==JSON.stringify(report.win.scores))
      throw new Error('Unexpected partner or record after reopening the saved game');
    await step(visit.x,z); await pause(); await use(word);
    await until(()=>centre('button.menu-row','Clean round'),6,'Clean round missing after reload');
    await nap(330); await shot('record'); await row('Leave');
  }
  if(report.errors.length) throw new Error('Reported errors');
  console.log(route,layout,report.win.scores,report.outside.at);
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
