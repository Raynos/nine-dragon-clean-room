// A sheet that is painted on a canvas once, sent to the graphics chip and never painted again: from then on its canvas is a second copy that nobody looks at.
// Round West Market such canvases were 73 MB of a phone's page (24 December 2026).
//
//   const map = paintedOnce(new THREE.CanvasTexture(canvas));
//
// Whoever paints on it again after all sets the canvas's size first, which it has lost, and then `needsUpdate` as ever (signs.ts does, when a letter comes late).
import * as THREE from 'three/webgpu';

const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** how large a painted sheet is on this machine, along an edge: a phone draws the whole picture 585 pixels wide, and a board on it a third of that */
export const SHARE = PHONE ? 0.5 : 1;

/** may it be taken off the chip, though nothing is left to send again? Whoever comes back paints a new one */
export const isOnce = (t: THREE.Texture): boolean => t.userData.once === true;

export function paintedOnce<T extends THREE.CanvasTexture>(t: T): T {
  t.userData.once = true;
  // (three still notes the version down after it has told us)
  t.onUpdate = () => { const { version, image } = t; queueMicrotask(() => { if (t.version === version && t.image === image) (image as HTMLCanvasElement).width = (image as HTMLCanvasElement).height = 0; }); };
  // (taken off the chip and shown once more: there is nothing left to send, and a picture without any size would break off the whole drawing. So it is plain grey, as one that is still loading)
  t.addEventListener('dispose', () => { if ((t.image as HTMLCanvasElement).width) return; const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); if (g) { g.fillStyle = '#777'; g.fillRect(0, 0, 4, 4); } t.image = c as never; t.needsUpdate = true; });
  return t;
}
