// How much room there is above 60 pictures a second on the deep street, and what each part of it takes (rows L1, L6).
//
//   node tools/bench/quiet.mjs --only look        runs this on built pages (add --window for a quiet Mac)
//
// It needs no clock on the graphics chip. The street is drawn with more and more pixels, with the usual limit of 60, until it
// no longer comes out at 60 with no gap over 17 ms. Then the same without one part: how many more pixels fit is what that part
// takes. Pictures shown can't lie, but this can't tell the chip from the processor by itself: more pixels only cost the chip.
//
// That each picture is drawn at its size is read from the chip's own orders: every pass says how big the picture is that it
// draws into.
import { wait, withPage } from './chrome.mjs';

/** times the pixels of 1920 x 1200. It begins at 1, and goes down when that does not hold */
export const STEPS = [.25, .4, .55, .7, .85, 1, 1.2, 1.4, 1.6, 2, 2.5, 3, 4];
export const LIMIT = 17;

/** In the page: notes how big every pass is, and whether a picture was drawn since the last look. */
function watch() {
  const W = window.__room = { passes: new Map(), drew: false }, sizes = new WeakMap();
  const view = GPUTexture.prototype.createView, pass = GPUCommandEncoder.prototype.beginRenderPass, canvas = GPUCanvasContext.prototype.getCurrentTexture;
  GPUTexture.prototype.createView = function (...a) { const v = view.apply(this, a), m = a[0]?.baseMipLevel ?? 0; sizes.set(v, `${this.width >> m}x${this.height >> m}`); return v; };
  GPUCommandEncoder.prototype.beginRenderPass = function (d) { const first = [...d.colorAttachments].find(Boolean); if (first) { const s = sizes.get(first.view) ?? 'unknown'; W.passes.set(s, (W.passes.get(s) ?? 0) + 1); } return pass.call(this, d); };
  GPUCanvasContext.prototype.getCurrentTexture = function () { W.drew = true; return canvas.call(this); };
  /** `times` the pixels for `secs` seconds */
  W.step = async (times, secs) => {
    const w = 2 * Math.round(960 * Math.sqrt(times)), h = 2 * Math.round(600 * Math.sqrt(times)), { renderer, camera } = window.__stand;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    await new Promise((r) => setTimeout(r, 700));
    return new Promise((done) => {
      const gaps = []; let last = 0, pictures = 0; W.passes.clear(); W.drew = false;
      const next = (now) => {
        if (last) { gaps.push(now - last); if (W.drew) pictures++; } W.drew = false; last = now;
        if (gaps.reduce((a, b) => a + b, 0) < secs * 1000) { requestAnimationFrame(next); return; }
        const time = gaps.reduce((a, b) => a + b, 0), c = renderer.domElement;
        done({ times, size: `${w}x${h}`, canvas: `${c.width}x${c.height}`, rate: 1000 * pictures / time, worst: Math.max(...gaps), late: gaps.filter((g) => g > 17).length, pictures, full: (W.passes.get(`${w}x${h}`) ?? 0) / pictures, unknown: W.passes.get('unknown') ?? 0 });
      };
      requestAnimationFrame(next);
    });
  };
}
/** did it come out at 60, with no gap over the limit? */
export const holds = (r) => r.rate >= 59.5 && r.worst <= LIMIT;

/** Goes up from step `from`. Gives the last step that held (0: not even the first) and every reading. */
export async function climb(at, without, say, { from = STEPS.indexOf(1), secs = 3, place = 'gorge' } = {}) {
  const name = without ? `without ${without}` : place === 'gorge' ? 'whole street' : `the ${place} one`, readings = []; let best = null;
  await withPage(`${at}/look/?still&ratio=1&size=1920x1200&place=${place}${without ? `&without=${without}` : ''}`, "document.body.dataset.ready === 'yes'", async ({ ask }) => {
    await ask(`(${watch})()`);
    // (first another size, so that every picture drawn into is made anew and seen)
    await ask('window.__room.step(.8, .5)'); await wait(300);
    const step = async (k) => {
      for (let again = 0; ; again++) {
        const r = await ask(`window.__room.step(${STEPS[k]}, ${secs})`); readings.push(r);
        const wrong = r.canvas !== r.size ? `the canvas is ${r.canvas}` : r.full < 1 ? 'no pass has this size' : '';
        say(`${name.padEnd(17)} ${r.times.toFixed(2)} times, ${r.size.padEnd(9)}: ${r.rate.toFixed(1)} a second, worst gap ${r.worst.toFixed(1)} ms, ${r.late} late. ${wrong ? `NOT DRAWN AT THAT SIZE: ${wrong}` : `${r.full.toFixed(0)} passes at that size`}${holds(r) ? '' : '  -- does not hold'}`);
        if (wrong) throw new Error(`${name}: ${wrong}`);
        // (one or two late pictures may be another program's doing: once more)
        if (holds(r) || again || r.late > 2) return holds(r);
      }
    };
    let k = from; const first = await step(k);
    if (first) { best = STEPS[k]; while (++k < STEPS.length && await step(k)) best = STEPS[k]; }
    else while (--k >= 0) if (await step(k)) { best = STEPS[k]; break; }
  });
  return { name, best: best ?? 0, readings };
}
