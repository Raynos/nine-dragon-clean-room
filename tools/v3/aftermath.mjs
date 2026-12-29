// A V2 cart outcome at the next address, or its repaired V3 counterpart.
// No edits during play. The entire crossing uses the street, keys and camera.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { turning } from './camera/turn.mjs';
import { walking } from './firstwalk-miss.mjs';

const [address, out, ...flags] = process.argv.slice(2), session = 'nine-dragon-v3-save';
const {hostname,origin,protocol}=new URL(address);
if (protocol!=='http:' || !['localhost','127.0.0.1'].includes(hostname)) throw Error('Local city only');
if (JSON.parse(await ab(session,'session','info','--json')).data?.active) throw Error('Save session busy');
const day=flags.includes('--day'), mended=flags.includes('--repair'), passed=flags.includes('--passed');
const parked=flags.includes('--near'), phone=flags.includes('--phone');
const [width,height]=phone?[393,852]:[1280,720];
const id='on-the-cart', how=passed?'left':'lost';
const word=mended?(passed?'dry blanket':'blue-bound key'):(passed?'birdcage strap':'chalk number');
const source='event/'+id, record='street-record/'+id, receipt='witness/'+id, shape=receipt+'/'+how;
const {kept}=JSON.parse(readFileSync(new URL('../saves/after-mission-6.json',import.meta.url),'utf8'));
const {city}=JSON.parse(readFileSync(new URL('../../pages/city/now.json',import.meta.url),'utf8'));
const mine='test-one.both-hands.mine.1', hero='test-one.both-hands.hero.1', area='porters-row';
const aim={x:-227.133,y:250.015,z:178.688}, dir=-11*Math.PI/16;
const point=(d,theta=dir)=>({x:aim.x+d*Math.sin(theta),y:250.051,z:aim.z+d*Math.cos(theta)});
const at=parked?point(1.39,phone?-.59:dir):point(9),facing=dir+Math.PI;
const readAngle=-Math.PI/2;
kept['test-one.stood']={place:'city',at,facing,name:parked?area:'west-market'};
kept['test-one.both-hands.city.1'].parts.time.t=day?2100:180;
kept[hero].parts.spot={on:'city',at,facing,ride:null,shape:city};
const book=kept[mine].parts;
book.events={been:{[id]:{how:mended?'won':how,at:775,won:0}}};
if(mended) {
  const entry={step:'joined',result:how,occurrence:1,paid:['repair'],at:61,updated:84,repaired:'mend'};
  book['street-life']={v:1,entries:{[source]:entry,[record]:{...entry,paid:[]}}};
} else delete book['street-life'];
mkdirSync(out,{recursive:true});
const log={city,day,mended,how,width,height,frames:[],errors:[]},sleep=ms=>new Promise(done=>setTimeout(done,ms));
async function wait(test,why,ms=7500){
  const end=Date.now()+ms;
  do{if(await test())return;await sleep(160);}while(Date.now()<end);
  throw Error(why);
}
let page;
try {
  page=await connect(await browserUrlAsync(session));
  const {send,eval:read}=page;
  page.on(m=>{
    if (m.method==='Runtime.exceptionThrown') log.errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);
    if (m.method==='Runtime.consoleAPICalled' && m.params.type==='error') log.errors.push(m.params.args.map(a=>a.description??a.value).join(' '));
  });
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:phone});
  if(phone) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    if(window===top && location.origin===${JSON.stringify(origin)} && !sessionStorage.getItem('began')) {
      if(localStorage.getItem('${mine}')!==null)throw Error('Use a clean profile');
      sessionStorage.setItem('began','yes');
      for(const [k,v] of Object.entries(${JSON.stringify(kept)}))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
    }`});
  const state=()=>read(`(()=>{
    const g=window.one?.game, v=window.one?.visit, list=[];
    g?.scene?.traverse(o=>{if(o.name==='${shape}')list.push(o)});
    const item=list.sort((a,b)=>a.position.distanceTo(${JSON.stringify(aim)})-b.position.distanceTo(${JSON.stringify(aim)}))[0];
    const book=JSON.parse(localStorage.getItem('${mine}')??'{}').parts;
    const history=book?.['street-life']?.entries;
    const hand=document.querySelector('.hint-box:not([hidden])');
    const box=hand?.getBoundingClientRect();
    return {
      ready:!!g?.hero&&!one.veiled&&!document.body.classList.contains('loading'),
      ground:window.one?.town?.inner?.id,district:window.one?.mmo?.area?.id,
      frame:item?.uuid, base:item?.position, arm:item?.children[1]?.matrixWorld.elements,
      pos:g?.hero?.pos, yaw:g?.cam?.yaw, played:v?.earner.person.played, story:v?.quests.step('m7')?.id,
      coins:v?.earner.person.coins, hour:v?.hour, result:history?.['${source}'], report:history?.['${record}'],
      receipt:history?.['${receipt}'], prior:book?.events?.been?.['${id}'], hand:hand?.innerText,
      touch:box&&{x:box.x+box.width/2,y:box.y+box.height/2}, words:document.querySelector('.mmo-log .reply')?.innerText
    };
  })()`);
  const frame=async name=>{
    const s=await state();log.frames.push({name,...s});
    console.log(name,s.ground,s.district,s.pos,s.hand,s.words);
    writeFileSync(join(out,name+'.jpg'),await page.shot(width,height,1,91));
    return s;
  };
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const tap=async p=>{await finger('touchStart',p);await sleep(126);await finger('touchEnd');};
  const enter=async()=>{
    let last=0;
    await wait(async()=>{
      if((await state()).ready) return true;
      if(Date.now()-last<2000) return false;
      const button=await read(`[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length&&/Play|Continue/.test(b.innerText)).map(b=>{
        const r=b.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};
      })[0]`);
      if(button){
        last=Date.now();
        if(phone) await tap(button);
        else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...button,button:'left',clickCount:1});
      }
    },'No title return',86000);
    await wait(async()=>!!(await state()).frame,'No cargo on the crossing');
    await sleep(1320);
  };
  const use=async()=>{
    const s=await state();
    if(!s.hand?.includes(word)) throw Error('Wrong hand at the boards');
    if(phone) await tap(s.touch);
    else {await key('keyDown','E');await sleep(175);await key('keyUp','E');}
  };
  await page.open(address);await enter();
  const face=turning(page,width,height,phone);
  await face(dir);
  const first=await frame('approach');
  if(first.receipt||first.story!=='lift') throw Error('Unexpected receipt or objective at entry');
  if(!parked && (first.ground===area || first.hand?.includes(word))) throw Error('The approach already offered the hand');
  const sample=()=>read(`(()=>{
    const {hero,cam,scene}=one.game;
    if(!scene.children.some(g=>g.uuid==='${first.frame}'))throw Error('The work vanished or was rebuilt');
    return {...hero.pos,yaw:cam.yaw,grounded:hero.grounded,dead:hero.dead};
  })()`);
  const stick=phone && await read(`(()=>{const r=document.querySelector('#touch .ring')?.getBoundingClientRect();
    return r?.width ? {x:r.x+r.width/2,y:r.y+r.height/2}:null;})()`);
  if(phone&&!stick) throw Error('No walk stick');
  const {pause,step}=walking({sample,key,finger,touch:phone,stick,nap:sleep},249);
  const to=async (d,angle=dir)=>{
    const {x,z}=point(d,angle);
    await step(x,z,p=>Math.hypot(x-p.x,z-p.z)<.31);
    const p=await pause();
    if(!p.grounded || Math.abs(p.y-250)>.24) throw Error('Lost the approach floor');
  };
  try{
    if(!parked) {
      await to(7);await face(dir+.13);await frame('outside');
      await face(dir);await to(4.2);await frame('threshold');
      await to(1.15);
    }
  } finally {await pause();}
  await wait(async()=>!!(await state()).hand?.includes(word),'No action at the boards',3100);
  await face(readAngle);await sleep(280);
  const near=await frame('near');
  if(near.ground!==area || first.frame!==near.frame)throw Error('Did not reach the same bench');
  await use();await wait(async()=>!!(await state()).words,'No first answer');
  await sleep(280);const answer=await frame('answer');
  if(String(near.arm)===String(answer.arm)) throw Error('The clasp did not move');
  await wait(async()=>!!(await state()).receipt,'No persisted reading',12000);
  const before=await state();
  if(before.result?.result!==how || before.report?.result!==how || before.receipt.result!==how || before.receipt.paid.length ||
    (!mended && before.result.step!=='legacy') || !!before.report.repaired!==mended ||
    before.coins!==first.coins || before.prior.at!==775 || before.prior.won!==0) throw Error('The old result or wage changed');
  await send('Page.reload');await sleep(900);await enter();
  await wait(async()=>!!(await state()).hand?.includes(word),'No new hand after the title');
  await face(readAngle);await sleep(300);
  const back=await frame('back');
  if(back.receipt?.updated!==before.receipt.updated || back.story!=='lift' || back.coins!==first.coins)
    throw Error('Lost the first visit on return');
  await use();
  await wait(async()=>{const s=await state();return s.words && s.words!==answer.words;},'No second answer');
  await sleep(265);const again=await frame('again');
  if(again.coins!==first.coins || JSON.stringify(again.receipt)!==JSON.stringify(before.receipt) || log.errors.length)
    throw Error('Repeated wage, changed memory or page error');
} catch(e) {
  log.failure=e.message;
  log.visible=await page?.eval('document.body.innerText',4000).catch(()=>'');
  const shot=await page?.shot(width,height,1,91).catch(()=>null);
  if(shot)writeFileSync(join(out,'stopped.jpg'),shot);
  console.error(log.failure,log.visible?.slice(-560),log.errors.slice(0,2));process.exitCode=1;
} finally {
  page?.close();await closeSession(session);
  writeFileSync(join(out,'diagnostic.json'),JSON.stringify(log,null,2));
}
