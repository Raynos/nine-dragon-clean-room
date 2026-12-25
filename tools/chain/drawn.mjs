// Is everything drawn where it stands? A walk draws no picture, but where each thing would be drawn is worked out in it all the same. Since acf8f199 what stands as it stood before is left as it was
// (src/draw/walks.ts): a mistake in that would show a shut door that is open, a raft that stayed behind, somebody carried who hangs in the air, and no mission would be lost by it. So twice a second, right
// after the places were worked out, every thing that is seen is worked out here from nothing, down from the scene, and compared.
//   compares(scene, says)  in the page; says({ all, moved, wrong: [{ who, off, at }] }): how many were compared, how many of them had moved since the last time, and which are drawn elsewhere
export const DRAWN = { /** pictures between two looks */ every: 30, /** m, and for a turn or a size as much of 1: from there on it stands elsewhere */ off: 0.02 };

/** (it goes into the page as text: it uses nothing from out here) */
export function compares(scene, says, S) {
  const works = scene.updateMatrixWorld, was = new WeakMap(); let n = 0;
  const name = (o) => { const l = []; for (let q = o; q && q !== scene && l.length < 5; q = q.parent) l.push(q.name || q.type); return l.join(' < '); };
  const looks = () => {
    let all = 0, moved = 0; const wrong = [];
    const walk = (o, over) => {
      const own = o.matrixAutoUpdate ? o.matrix.clone().compose(o.position, o.quaternion, o.scale) : o.matrix, its = o.matrixWorldAutoUpdate === false ? o.matrixWorld : over ? over.clone().multiply(own) : own.clone(), a = its.elements, b = o.matrixWorld.elements; all++;
      let off = 0; for (let i = 0; i < 16; i++) off = Math.max(off, Math.abs(a[i] - b[i])); const p = was.get(o); if (p && Math.hypot(p[0] - a[12], p[1] - a[13], p[2] - a[14]) > S.off) moved++; was.set(o, [a[12], a[13], a[14]]);
      if (!(off <= S.off)) { wrong.push({ who: name(o), off, at: [a[12], a[13], a[14]] }); return; } /* (what hangs on it is wrong with it) */ for (const c of o.children) if (c.visible) walk(c, its);
    };
    walk(scene, null); says({ all, moved, wrong });
  };
  scene.updateMatrixWorld = function (force) { works.call(this, force); if (++n % S.every === 0) looks(); };
}
/** (in the page) from now on: window.hisDrawn { looks, all, moved, wrong: in words, each thing once }. Again after every load, for the scene is a new one then */
export const watchesDrawn = `(() => { const scene = window.one?.game?.scene; if (!scene || window.hisDrawn?.scene === scene) return; const d = window.hisDrawn = { looks: 0, all: 0, moved: 0, wrong: [] }, had = new Set(); Object.defineProperty(d, 'scene', { value: scene, enumerable: false });
  (${compares})(scene, ({ all, moved, wrong }) => { d.looks++; d.all += all; d.moved += moved; for (const w of wrong) if (!had.has(w.who) && d.wrong.length < 40) { had.add(w.who); d.wrong.push(w.who + ': ' + w.off.toFixed(2) + ' off, it stands at ' + w.at.map((v) => v.toFixed(1)).join(' ')); } }, ${JSON.stringify(DRAWN)}); })()`;
