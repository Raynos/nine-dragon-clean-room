// node tools/look/street-probes.mjs <local game URL> <basisu> <new .ktx2>
// The game URL is the page that opens Dragon Gate with ?city=city.
// Requires WebGPU in agent-browser, ImageMagick and Basis Universal.
// Review the sheet before replacing src/look/painted/probes.ktx2.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'vite';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [page, encoder, out] = process.argv.slice(2);
if (!out || existsSync(out)) throw Error('Give the page, encoder and a new output path');
const url = new URL(page);
if (!['127.0.0.1','localhost','[::1]'].includes(url.hostname)) throw Error('Use the local game');
url.search = '?city=city&clock=18.5&mute=1&new=1&time=1';

const site = await createServer({ configFile: false, logLevel:'error', appType:'custom',
  server:{middlewareMode:true,hmr:false,ws:false,watch:null}, optimizeDeps:{noDiscovery:true} });
let fronts;
try { ({fronts} = await site.ssrLoadModule('/src/districts/dragon-gate/glass.ts')); }
finally { await site.close(); }
if (fronts.length !== 20) throw Error('Check the order of the twenty windows in street-probes.test.ts');

// Runs in the site's page. Keep the static street and its existing lights.
// A procession, passer-by or moving lift would be frozen into every frame.
function prepare() {
  const { game, screen } = window.one, r = screen.renderer, b = r.backend;
  const air = window.__city.dress.air, plain = air.light.plain;
  const cam = game.cam, update = cam.update.bind(cam);
  if (!b.device?.queue) throw Error('A WebGPU browser is needed to bake the probes');
  const sheet = document.createElement('style');
  sheet.textContent = 'body > *:not(canvas) *,body > *:not(canvas){visibility:hidden!important} body>canvas{visibility:visible!important}';
  document.head.append(sheet);
  r.setAnimationLoop(null);
  const draw = b.draw;
  b.draw = function(item,...args) {
    if (/^(head|body|crowd,|cloth|what moves|cars of the lifts|Steam|Dragon Gate, (paper carp|wishes)|Galvanized pail)/.test(item.material?.name ?? '')) return;
    const {object} = item;
    // WallTiles has an outside list, the moving batch doesn't.
    if (object?.isBatchedMesh && !Array.isArray(object.outside) && object.name.startsWith('Shared • Scanned surfaces')) return;
    return draw.call(this,item,...args);
  };
  window.probe = async ({x,z,u,v},day) => {
    const {storm} = air;
    storm.interval = 99999;
    storm.gathering = 0;
    storm.turn({rain:day ? .12 : .05,wind:0,from:.6},true);
    plain.set(day ? 'noon' : 'evening');
    air.hours.set(day ? 12.5 : 19.22,storm.now);
    plain.horizon.drift.value.set(0,0);
    plain.horizon.sky.clock = NaN;
    plain.horizon.follow(air.hours,storm,0,0);
    cam.update = (...args) => {
      update(...args);
      cam.eye.x = x-v*1.86;
      cam.eye.y = 256.04;
      cam.eye.z = z+u*1.86;
      cam.look.yaw = Math.atan2(v,-u);
      cam.look.pitch = cam.roll = 0;
      cam.fov = 104;
      cam.near = .1;
    };
    cam.cut();
    for (let i=0; i<28; i++) {
      r._animation.nodes.nodeFrame.update();
      window.one.frame(0);
      if (i%5===4) await new Promise(done => setTimeout(done,1));
    }
    await b.device.queue.onSubmittedWorkDone();
    const at = game.camera.position;
    return Math.hypot(at.x-x+v*1.86,at.y-256.04,at.z-z-u*1.86) < .001 && Math.abs(game.camera.fov-104)<.001;
  };
}

const temp = mkdtempSync(join(tmpdir(),'glass-'));
const session = 'nine-dragon-probes-'+process.pid, files = [], errors = [];
let browser;
try {
  browser = await connect(await browserUrlAsync(session));
  browser.on(event => {
    if (event.method === 'Runtime.exceptionThrown') errors.push(event.params.exceptionDetails.text);
    if (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error') errors.push(event.params.args[0]?.value);
  });
  await browser.send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await browser.initScript('let gameSeed=15741;Math.random=()=>((gameSeed=Math.imul(gameSeed,1664525)+1013904223>>>0)/4294967296);');
  await browser.open(url.href);
  const end = Date.now()+120000;
  while (!await browser.eval('!!window.one?.game && !!window.__city && !one.veiled && !document.body.classList.contains("loading")')) {
    if (Date.now() > end) throw Error('The city did not start');
    await delay(80);
  }
  await delay(760);
  await browser.eval('('+prepare.toString()+')()');
  for (const day of [false,true]) for (const f of fronts) {
    const ok = await browser.eval('probe('+JSON.stringify(f)+','+day+')');
    if (!ok || errors.length) throw Error('Capture failed at '+f.id+' '+errors.join(', '));
    const file = join(temp,files.length+'.jpg');
    writeFileSync(file,await browser.shot(1440,900,1,98));
    files.push(file);
  }
} finally { browser?.close(); await closeSession(session); }

const sheet = join(temp,'sheet.png');
execFileSync('magick',['montage',...files,'-tile','5x8','-geometry','384x240+0+0','-depth','8',sheet]);
console.log('Review',sheet);
execFileSync(encoder,['-ktx2','-mipmap','-srgb','-etc1s','-quality','202','-effort','4',
  '-max_threads','3',sheet,'-output_file',out],{stdio:'inherit'});
