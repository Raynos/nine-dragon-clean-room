// Who stands in the first picture a new player sees? For the look after each publish (.github/workflows/light.yml): on 24 December 2026 Dragon Gate Square stood empty when the
// cover went, and its people came one to three seconds later, for their shader waited behind the washing's. A picture taken a little later shows nothing of it, so they are
// counted in the very moment. tools/draw.mjs puts this into the page (`"first": true` in its wish) and writes the answer beside its pictures, first.json.
//
//   drawn    street people within 40 m of him, before the lens, none of whose parts still waits for its shader
//   there    how many of them stand there at all, drawn or not

/** goes into the page before any of its own scripts, as text: it may use nothing from out here */
export function countsFirst() {
  const count = () => {
    const o = window.one, him = o?.game?.him?.group, lens = o?.game?.camera; if (!him || !lens) return null; let scene = him; while (scene.parent) scene = scene.parent; const { gate } = o.screen.shaders; let drawn = 0, there = 0;
    const at = him.position.clone(), p = him.position.clone(); at.setFromMatrixPosition(him.matrixWorld);
    scene.traverse((g) => {
      if (!g.children.some((c) => c.name === 'resident')) return; g.updateWorldMatrix(true, false); p.setFromMatrixPosition(g.matrixWorld); let seen = g.visible; for (let q = g.parent; q; q = q.parent) seen &&= q.visible; if (!seen || p.distanceTo(at) > 40) return;
      p.y += 0.9; p.project(lens); if (p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return; there++; if (!gate.lacks(g)) drawn++;
    });
    return { drawn, there };
  };
  new MutationObserver((_, eye) => { if (document.documentElement.dataset.shown !== 'yes') return; eye.disconnect(); try { window.firstFolk = count(); } catch (e) { window.firstFolk = { error: String(e) }; } }).observe(document, { attributes: true, attributeFilter: ['data-shown'], subtree: true });
}
