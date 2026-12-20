import { CACHES } from '../chapter/finds';
import { byDiscovery, SLIPS, type Found } from '../chapter/red-tags';
import { cacheModel } from '../cityscape/street-finds';
import { modelPreview } from './model-preview';
import './find-book.css';

export function findPage(found: readonly Found[], index: number) {
  const item = found[index];
  if (!item) return '';
  const slip = SLIPS[item.id];
  const other = CACHES.find(c => c.place === item.place && c.id !== item.id)!;
  const pair = found.findIndex(c => c.id === other.id);
  const no = (n: number) => String(n).padStart(2, '0');
  return `<div class="file-head">
      <span class="issue">Red tags &nbsp; ${found.length} / ${CACHES.length}</span>
      ${found.length>1 ? `<div class="file-turn">
        <button data-page="prev" aria-label="Previous find">‹</button>
        <span>${no(index+1)} &nbsp;/&nbsp; ${no(found.length)}</span>
        <button data-page="next" aria-label="Next find">›</button></div>` : ''}
    </div>
    <div class="find-spread">
      <figure>
        <canvas width="540" height="410" role="img" aria-label="${item.title}"></canvas>
        <figcaption>
          <button data-yaw="1" aria-label="Turn the find left">↶</button>
          <span>Drag to turn</span>
          <button data-yaw="-1" aria-label="Turn the find right">↷</button>
        </figcaption>
      </figure>
      <article>
        <div aria-live="polite" aria-atomic="true">
          <small>${item.place} · ${slip.location}</small>
          <h3>${item.title}</h3>
          <p>${slip.note}</p>
          <div class="claim-paid">${item.coins} coins &nbsp; / &nbsp; ${item.parts} parts</div>
        </div>
        ${pair<0 ? `<button data-page="hint" aria-expanded="false" aria-controls="other-tag">Look for a clue</button>
          <p id="other-tag" hidden>${SLIPS[other.id].hint}</p>`
          : `<button data-page="pair" data-index="${pair}">Other tag &nbsp; › &nbsp; ${other.title}</button>`}
      </article>
    </div>`;
}

function inspect(canvas: HTMLCanvasElement, item: Found) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const frame = ctx.createImageData(canvas.width, canvas.height);
  const project = modelPreview(cacheModel(item.id), canvas.width, canvas.height);
  let yaw = item.id === 'family-ledge' ? -.44 : .43;
  const paint = () => {
    project(frame.data, yaw);
    ctx.putImageData(frame, 0, 0);
  };
  paint();
  const turn = (change: number) => { yaw += change; paint(); };
  for (const button of canvas.parentElement!.querySelectorAll<HTMLButtonElement>('[data-yaw]')) {
    button.onclick = () => turn(Number(button.dataset.yaw) * Math.PI / 6);
  }
  let last = 0;
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    last = e.clientX;
  };
  canvas.onpointermove = e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    turn((last-e.clientX) * 2 * Math.PI / canvas.clientWidth);
    last = e.clientX;
  };
}

// Only this page is redrawn. A change of tag closes the hint and discards the
// previous mesh with its canvas. The save remains the sole discovery record.
export function openFinds(page: HTMLElement, flags: readonly string[]) {
  const found = byDiscovery(flags);
  if (!found.length) return;
  let index = 0;
  const show = () => {
    page.innerHTML = findPage(found, index);
    inspect(page.querySelector('canvas')!, found[index]);
  };
  show();
  page.onclick = e => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-page]');
    const action = button?.dataset.page;
    if (!button || !action) return;
    if (action === 'hint') {
      const clue = page.querySelector<HTMLElement>('#other-tag')!;
      clue.hidden = !clue.hidden;
      button.setAttribute('aria-expanded', String(!clue.hidden));
      button.textContent = clue.hidden ? 'Look for a clue' : 'Fold the clue';
      if (!clue.hidden) clue.scrollIntoView({block:'nearest'});
      return;
    }
    if (action === 'pair') index = Number(button.dataset.index);
    else index = (index + (action === 'next' ? 1 : -1) + found.length) % found.length;
    show();
    page.querySelector<HTMLButtonElement>(`[data-page="${action}"]`)?.focus({preventScroll:true});
    // Keep the new model visible after following a pair from the bottom of a narrow page.
    if (action === 'pair' && e.detail) page.scrollIntoView({block:'start'});
  };
}
