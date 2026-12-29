// The draw count left on a batch can belong to the sun. Record the ID
// table actually bound to each draw, in order, until the upper landing.
// Called inside the production page only when GALLERY_AUDIT is requested.
export function watchGallery() {
  const { game, screen } = window.one, { renderer } = screen;
  const mesh = game.scene.getObjectByName('Shared • what moves in there')?.children[0];
  if (!mesh || !renderer.backend.isWebGPUBackend) throw Error('Expected the WebGPU gallery');
  const { backend } = renderer, original = backend.draw, own = Object.hasOwn(backend, 'draw');
  const frames = [];
  let current;
  const record = () => { current = undefined; };
  backend.draw = function (item, ...rest) {
    const result = original.call(this, item, ...rest);
    if (item.object === mesh) {
      if (!current) {
        frames.push(current = []);
        queueMicrotask(record);
      }
      const table = mesh._indirectTexture;
      const bound = item.getBindings().some(group =>
        group.bindings.some(b => b.isSampledTexture && b.texture === table));
      const on = window.one.playing?.fight?.house?.apart.on(game.hero.pos)?.id;
      current.push({
        main: item.camera === game.camera, on, table: table.id, bound, bytes: table.image.data.byteLength,
        ids: Array.from(table.image.data.subarray(0, mesh._multiDrawCount)),
      });
    }
    return result;
  };
  window.galleryFrame = () => frames.length;
  window.galleryAudit = () => {
    if (own) backend.draw = original;
    else delete backend.draw;
    delete window.galleryFrame;
    return frames;
  };
}

export function auditGallery(frames) {
  let both = 0, sunLast = 0, shared = 0, unbound = 0;
  const rewritten = [];
  for (const [index, draws] of frames.entries()) {
    const eye = draws.find(d => d.main), sun = draws.find(d => !d.main);
    if (draws.some(d => d.bound === false)) unbound++;
    if (!eye || !sun) continue;
    both++;
    if (draws.indexOf(eye) < draws.indexOf(sun)) sunLast++;
    if (eye.table !== sun.table) continue;
    shared++;
    if (eye.ids.some((v, i) => i < sun.ids.length && v !== sun.ids[i])) rewritten.push(index);
  }
  return { frames: frames.length, both, sunLast, shared, unbound, rewritten };
}
