// Is he a black shape anywhere? He is stood in many places over the whole city, and what he looks like there is counted in the picture itself.
//
//   node tools/look/folk.mjs <address of /one/>              one floor in every cube of 40 m that has one, seen from behind and from before
//     --most 120      so many places, evenly spread over all heights     --file out.json   every place with its numbers
//     --places 1,2,3;4,5,6      these instead (the city's metres)
//
// He is drawn twice: as he is, and with every mesh of his body flaring (`userData.lit`, as a blow does it). What differs is him. Of those dots it says how bright they are (0 to 255), how many
// are as good as black, and how bright it is round him. BLACK below is the fault (`isHole`). It ends with 1 if there is one.
import { writeFileSync } from 'node:fs';
import { withPage } from '../bench/chrome.mjs';

/** two pictures of him (rgba, 0 to 255), as he is and flaring: what he looks like. Runs in the page as well, so it reaches for nothing outside itself */
export function seenOf(w, h, plain, flaring) {
  const DARK = 12, him = new Uint8Array(w * h), bright = new Float32Array(w * h), pink = (d, o) => (d[o] + d[o + 2]) / 2 - d[o + 1];
  for (let i = 0; i < w * h; i++) { const o = i * 4; bright[i] = plain[o] * .2126 + plain[o + 1] * .7152 + plain[o + 2] * .0722; him[i] = pink(flaring, o) - pink(plain, o) > 45 ? 1 : 0; }
  // (what glows beside him in the second picture is no part of him: one dot in. Round him: from 3 to 8 dots off)
  const own = [], round = []; for (let y = 9; y < h - 9; y++) for (let x = 9; x < w - 9; x++) {
    const i = y * w + x, near = (d) => him[i + d] || him[i - d] || him[i + d * w] || him[i - d * w];
    if (him[i]) { if (him[i - 1] && him[i + 1] && him[i - w] && him[i + w]) own.push(bright[i]); } else if (near(8) && !near(3)) round.push(bright[i]);
  }
  const middle = (v) => (v.length ? v.sort((a, b) => a - b)[Math.floor(v.length / 2)] : -1);
  return { dots: own.length, bright: +middle(own).toFixed(1), black: +(own.filter((v) => v < DARK).length / Math.max(1, own.length)).toFixed(2), round: +middle(round).toFixed(1) };
}
/** he is dark, and less than half as bright as what is round him: a hole in the picture. (On the stair where it was seen first, 25 December 2026, he had 28 and 22 before 61 and 64; mended, 44 and 42.) Where all is dark round him nobody looks */
export const isHole = (s) => s.dots > 200 && s.round > 24 && s.bright < 32 && s.bright < s.round * .5;

const IN_PAGE = `${seenOf}
window.__folk = {
  floors(step) { const { ways, nav } = __city.ground, by = new Map(); for (const id of ways.ids) { const t = ways.tile(id); if (!t) continue; const one = new nav.constructor(); one.put(id, t); const first = one.code(id, 0);
    for (let n = 0; n < t.cm.length; n += 5) { const p = one.point(first + n), k = [p.x, p.y, p.z].map((v) => Math.floor(v / step)).join(); (by.get(k) ?? by.set(k, []).get(k)).push(p); } }
    return [...by.values()].filter((l) => l.length > 20).map((l) => { const p = l[Math.floor(l.length / 2)]; return [p.x, p.y, p.z].map((v) => +v.toFixed(2)); }); },
  async frames(n) { for (let i = 0; i < n; i++) { one.frame(1 / 60); if (i % 8 === 7) await new Promise((r) => setTimeout(r)); } },
  picture() { const c = document.getElementById('gl'), k = this.pad ??= Object.assign(document.createElement('canvas'), { width: 720, height: Math.round(720 * c.height / c.width) }), x = k.getContext('2d', { willReadFrequently: true }); one.frame(1 / 120); x.drawImage(c, 0, 0, k.width, k.height); return x.getImageData(0, 0, k.width, k.height); },
  /* (a picture is only there to be read once the page has had its turn) */ async settles() { for (let i = 0; i < 4; i++) { one.frame(1 / 120); await new Promise((r) => setTimeout(r, 25)); } },
  async look() { await this.settles(); const plain = this.picture(), all = [], C = __city.dress.air.light.sky.value; one.game.him.group.traverse((o) => { if (o.isMesh) all.push([o, o.userData.lit]); }); const hot = C.clone().setRGB(2.4, 0, 2.4); for (const [o] of all) o.userData.lit = hot; await this.settles(); const flaring = this.picture(); for (const [o, was] of all) o.userData.lit = was; one.frame(1 / 120); return seenOf(plain.width, plain.height, plain.data, flaring.data); },
  async stand([x, y, z]) { const { ground, dress } = __city, at = { x, y: y + .05, z }, g = one.game; await ground.round(at); await dress.round(at); g.put({ at, facing: 0 }); for (let i = 0; i < 60 && !(dress.air.light.still && i > 20); i++) { one.frame(1 / 60); await new Promise((r) => setTimeout(r, 15)); }
    const behind = await this.look(); g.cam.yaw += Math.PI; await this.frames(40); const before = await this.look(), p = g.hero.pos; return { at: [p.x, p.y, p.z].map((v) => +v.toFixed(1)), behind, before }; },
};1`;

if (process.argv[1] === import.meta.filename) {
  const [address, ...more] = process.argv.slice(2), told = (k, or) => { const i = more.indexOf(`--${k}`); return i < 0 ? or : more[i + 1]; };
  if (!address) { console.error('say the address of /one/'); process.exit(2); }
  const url = new URL(address); for (const [k, v] of [['city', 'city'], ['mute', '1'], ['still', '1'], ['new', '1'], ['ratio', '1']]) url.searchParams.set(k, v);
  const all = await withPage(url.href, `(()=>{const o=window.one;if(!o?.game)return false;if(o.veiled||o.run?.phase==='opens'){o.frame(1/60);return false}return !!window.__city})()`, async ({ ask }) => {
    await ask(IN_PAGE); const given = told('places'), floors = given ? given.split(';').map((p) => p.split(',').map(Number)) : (await ask('__folk.floors(40)')).sort((a, b) => a[1] - b[1]), most = Number(told('most', 120)), each = Math.max(1, floors.length / most), out = [];
    for (let i = 0; i < floors.length; i += each) { const p = floors[Math.floor(i)]; try { out.push(await ask(`__folk.stand(${JSON.stringify(p)})`)); } catch (e) { out.push({ at: p, wrong: String(e.message).slice(0, 120) }); } }
    return out;
  }, { lets: true });
  const seen = all.flatMap((q) => (q.wrong ? [] : [['behind', q.behind], ['before', q.before]].map(([from, s]) => ({ at: q.at, from, ...s })))), clear = seen.filter((s) => s.dots > 200), holes = clear.filter(isHole);
  if (told('file')) writeFileSync(told('file'), JSON.stringify(all));
  const by = (q) => clear.map((s) => s.bright).sort((a, b) => a - b)[Math.floor((clear.length - 1) * q)];
  console.log(`${all.length} places, ${clear.length} of ${seen.length} views with him in them, ${all.filter((q) => q.wrong).length} places that went wrong. His brightness: least ${by(0)}, a tenth under ${by(.1)}, middle ${by(.5)}. BLACK in ${holes.length}.`);
  for (const s of holes) console.log(`  black ${s.at.join(', ')} from ${s.from}: ${s.bright}, round him ${s.round}`);
  process.exitCode = holes.length || !clear.length ? 1 : 0;
}
