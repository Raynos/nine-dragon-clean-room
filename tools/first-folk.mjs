// Who stands in the first picture a new player sees? For the look after each publish (.github/workflows/light.yml): on 24 December 2026 Dragon Gate Square stood empty when the
// cover went, and its people came one to three seconds later, for their shader waited behind the washing's. A picture taken a little later shows nothing of it, so they are
// counted in the very moment. tools/draw.mjs puts this into the page (`"first": true` in its wish) and writes the answer beside its pictures, first.json.
//
//   drawn    street people within 40 m of him, before the lens, none of whose parts still waits for its shader
//   there    how many of them stand there at all, drawn or not
//   figures  how many of those are the simple figures of whoever is far off (src/town/figures.ts). In a small window that is nearly everybody: the crowd goes by its height, and the
//            drawing tool's is 58 pixels high until a picture is wanted. The first run counted bodies alone, 3 of them, and called a full square empty
//   waits    shaders that were still on their way then

/** goes into the page before any of its own scripts, as text: it may use nothing from out here */
export function countsFirst() {
  const count = () => {
    const o = window.one, him = o?.game?.him?.group, lens = o?.game?.camera; if (!him || !lens) return null; let scene = him; while (scene.parent) scene = scene.parent; const { gate } = o.screen.shaders; let drawn = 0, there = 0, figures = 0;
    const at = him.position.clone(), p = him.position.clone(); at.setFromMatrixPosition(him.matrixWorld);
    const visible = (g) => { for (let q = g; q; q = q.parent) if (!q.visible) return false; return true; }, inView = () => { if (p.distanceTo(at) > 40) return false; p.y += 0.9; p.project(lens); return p.z <= 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1; };
    scene.traverse((g) => {
      if (g.name === 'figures' && g.geometry?.attributes.iAt) {
        /* (one that is there only to throw a body's shadow is nobody: iHow.z) */ const { iAt, iHow } = g.geometry.attributes; if (!visible(g)) return;
        for (let i = 0; i < g.geometry.instanceCount; i++) { p.set(iAt.getX(i), iAt.getY(i), iAt.getZ(i)); if (iHow.getZ(i) > 0.5 || !inView()) continue; there++; figures++; if (!gate.lacks(g)) drawn++; } return;
      }
      if (!g.children.some((c) => c.name === 'resident') || !visible(g)) return; g.updateWorldMatrix(true, false); p.setFromMatrixPosition(g.matrixWorld); if (!inView()) return; there++; if (!gate.lacks(g)) drawn++;
    });
    return { drawn, there, figures, waits: o.screen.shaders.asked - o.screen.shaders.here };
  };
  new MutationObserver((_, eye) => { if (document.documentElement.dataset.shown !== 'yes') return; eye.disconnect(); try { window.firstFolk = count(); } catch (e) { window.firstFolk = { error: String(e) }; } }).observe(document, { attributes: true, attributeFilter: ['data-shown'], subtree: true });
}
