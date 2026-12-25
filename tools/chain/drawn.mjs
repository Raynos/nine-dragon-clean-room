// Is everything drawn where it stands? A walk draws no picture, but where each thing would be drawn is worked out in it all the same. Since acf8f199 what stands as it stood before is left as it was
// (src/draw/walks.ts): a mistake in that would show a shut door that is open, a raft that stayed behind, somebody carried who hangs in the air, and no mission would be lost by it. So twice a second, right
// after the places were worked out, every thing that is seen is worked out here from nothing, down from the scene, and compared.
// While something is wrong it looks again in every picture, `close` times at most: so one picture and ten seconds can be told apart.
//   compares(scene, says)  in the page; says({ all, moved, again, wrong: [{ who, id, off, by, at }] }): how many were compared, how many of them had moved since the last time, whether this is such a look more, and which are drawn elsewhere (`off`: the most that any number of its matrix is wrong by, `by`: m)
//   spells()  puts the looks together: how long each thing was wrong
export const DRAWN = { /** pictures between two looks */ every: 30, /** m, and for a turn or a size as much of 1: from there on it stands elsewhere */ off: 0.02, /** looks one after the other while something is wrong */ close: 240 };

/** (it goes into the page as text: it uses nothing from out here) */
export function compares(scene, says, S) {
  const works = scene.updateMatrixWorld, was = new WeakMap(); let n = 0, /** looks more that it may still take; it gets them back once all is right */ left = S.close, closer = false;
  const name = (o) => { const l = []; for (let q = o; q && q !== scene && l.length < 5; q = q.parent) l.push(q.name || q.type); return l.join(' < '); };
  const looks = (again) => {
    let all = 0, moved = 0; const wrong = [];
    const walk = (o, over) => {
      const own = o.matrixAutoUpdate ? o.matrix.clone().compose(o.position, o.quaternion, o.scale) : o.matrix, its = o.matrixWorldAutoUpdate === false ? o.matrixWorld : over ? over.clone().multiply(own) : own.clone(), a = its.elements, b = o.matrixWorld.elements; all++;
      let off = 0; for (let i = 0; i < 16; i++) off = Math.max(off, Math.abs(a[i] - b[i])); const p = was.get(o); if (p && Math.hypot(p[0] - a[12], p[1] - a[13], p[2] - a[14]) > S.off) moved++; was.set(o, [a[12], a[13], a[14]]);
      if (!(off <= S.off)) { wrong.push({ who: name(o), id: o.id, off, by: Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]), at: [a[12], a[13], a[14]] }); return; } /* (what hangs on it is wrong with it) */ for (const c of o.children) if (c.visible) walk(c, its);
    };
    walk(scene, null); if (!wrong.length) left = S.close; else if (again) left--; closer = wrong.length > 0 && left > 0; says({ all, moved, again, wrong });
  };
  scene.updateMatrixWorld = function (force) { works.call(this, force); const due = ++n % S.every === 0; if (due || closer) looks(!due); };
}
/** How long was each thing wrong? `sees(wrong, t)` after every look, t in s. `all()`: [{ who, first, last, looks, times, least, most, by }], first and last moment it was seen wrong, in how many looks, how many times it began,
 *  and its longest time: at `least` from the first look that saw it to the last one, at `most` from the last look before that found it right to the first one after. (It goes into the page as text too) */
export function spells() {
  const had = new Map(); let before = 0;
  return {
    sees(wrong, t) {
      const now = new Set(); for (const w of wrong) { now.add(w.id); let k = had.get(w.id); if (!k) had.set(w.id, k = { who: w.who, first: t, last: t, looks: 0, times: 0, least: 0, most: 0, by: 0, on: false, from: 0, right: 0 }); if (!k.on) { k.on = true; k.times++; k.from = t; k.right = before; } k.last = t; k.looks++; k.by = Math.max(k.by, w.by); k.least = Math.max(k.least, t - k.from); k.most = Math.max(k.most, t - k.right); }
      for (const [id, k] of had) if (k.on && !now.has(id)) { k.on = false; k.most = Math.max(k.most, t - k.right); } before = t;
    },
    all: () => [...had.values()].map(({ who, first, last, looks, times, least, most, by }) => ({ who, first, last, looks, times, least, most, by })),
  };
}
/** (in the page) from now on: window.hisDrawn { looks, all, moved, wrong: in words, each thing once, spells(): how long, in s since now }. Again after every load, for the scene is a new one then */
export const watchesDrawn = `(() => { const scene = window.one?.game?.scene; if (!scene || window.hisDrawn?.scene === scene) return; const d = window.hisDrawn = { looks: 0, all: 0, moved: 0, wrong: [] }, had = new Set(), long = (${spells})(), t0 = performance.now(); d.spells = long.all; Object.defineProperty(d, 'scene', { value: scene, enumerable: false });
  (${compares})(scene, ({ all, moved, again, wrong }) => { if (!again) { d.looks++; d.all += all; d.moved += moved; } long.sees(wrong, (performance.now() - t0) / 1000); for (const w of wrong) if (!had.has(w.who) && d.wrong.length < 40) { had.add(w.who); d.wrong.push(w.who + ': ' + w.off.toFixed(2) + ' off (' + w.by.toFixed(2) + ' m), it stands at ' + w.at.map((v) => v.toFixed(1)).join(' ')); } }, ${JSON.stringify(DRAWN)}); })()`;
