// The press on the screen: a dark glass disc in a steel rim, that says what to do and shows how far he is. A finger on it
// is the button itself. It draws an Asking (ask.ts) and decides nothing.
import type { Asking, Heard } from './ask';
import './play.css';
import { noClick } from '../ui/no-click';

const R = 46, ROUND = 2 * Math.PI * R;
/** what is told under the disc, when the press is more than one tap */
const TELLS: Record<string, string> = { knock: 'quickly', hold: 'Hold', both: 'Hold both', squeeze: 'in time', wind: 'Hold' };

export interface Fingers { /** the name of a button here: `touch`, on glass */ name(button: string, touch: boolean): string; down(button: string): void; up(button: string): void }
export interface PressPicture { readonly el: HTMLElement; /** once a frame, with what was heard since the last */ draw(a: Asking | null, heard: readonly Heard[], touch: boolean): void }

const disc = (): string => `<button type="button" class="ask-disc"><svg viewBox="0 0 104 104" aria-hidden="true"><circle class="rim" cx="52" cy="52" r="${R}"/><circle class="far" cx="52" cy="52" r="${R}" stroke-dasharray="${ROUND}" stroke-dashoffset="${ROUND}"/><g class="teeth"></g></svg><b></b></button>`;

export function pressPicture(fingers: Fingers): PressPicture {
  const el = document.createElement('div');
  el.className = 'ask-box'; el.hidden = true;
  el.innerHTML = `<div class="ask-discs">${disc()}${disc()}</div><p></p>`;
  const discs = [...el.querySelectorAll<HTMLButtonElement>('.ask-disc')], tell = el.querySelector('p')!, names = ['', ''];
  discs.forEach((d, n) => {
    // (a finger that slides off, or is taken away by the phone, has let go)
    d.addEventListener('pointerdown', (e) => { e.preventDefault(); d.setPointerCapture(e.pointerId); fingers.down(names[n]); }); noClick(d);
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) d.addEventListener(end, () => fingers.up(names[n]));
  });
  let was: Asking | null = null;
  /** plays a short movement again from its start */
  const again = (d: Element, name: string): void => { d.classList.remove(name); void (d as HTMLElement).offsetWidth; d.classList.add(name); };
  return {
    el,
    draw(a, heard, touch) {
      const on = !!a && (a.on || a.done);
      el.hidden = !on;
      if (!on) { was = null; return; }
      const { ask, how } = a;
      if (a !== was) {
        was = a;
        names[0] = ask.button; names[1] = ask.with ?? '';
        discs[1].hidden = !ask.with;
        // (the side that goes down by itself is nobody's to press)
        discs[1].disabled = !!ask.alone;
        discs.forEach((d) => { d.classList.remove('no', 'hit', 'soon'); d.dataset.how = how; });
        const teeth = how === 'wind' || how === 'knock' || how === 'squeeze' ? a.times : 0;
        discs[0].querySelector('.teeth')!.innerHTML = Array.from({ length: teeth }, (_, i) => `<line x1="52" y1="0.5" x2="52" y2="5" transform="rotate(${360 * i / teeth} 52 52)"/>`).join('');
      }
      const said = [ask.say ?? fingers.name(ask.button, touch), ask.with ? fingers.name(ask.with, touch) : ''];
      discs.forEach((d, n) => { const b = d.querySelector('b')!; if (b.textContent !== said[n]) b.textContent = said[n]; d.classList.toggle('done', a.done); });
      discs[0].style.setProperty('--down', String(a.down.first)); discs[1].style.setProperty('--down', String(a.down.second));
      discs[0].style.setProperty('--turn', `${how === 'wind' ? a.share * 1080 : 0}deg`);
      discs[0].style.setProperty('--beat', String(how === 'squeeze' && a.count && !a.done ? a.beat : 0));
      const far = how === 'both' ? [a.share, a.share] : [a.share, 0];
      discs.forEach((d, n) => d.querySelector('.far')!.setAttribute('stroke-dashoffset', String(ROUND * (1 - far[n]))));
      for (const h of heard) if (h === 'refused') again(discs[0], 'no'); else if (h === 'soon') again(discs[0], 'soon'); else if (h === 'count' || h === 'done') again(discs[0], 'hit');
      // (what stands on the button may be a word: then the key it is on stands under it)
      const key = ask.say && !touch ? fingers.name(ask.button, false) : '', tells = ask.say === '' ? '' : ask.alone ? TELLS.hold : ask.refuses ? '' : TELLS[how] ?? '', first = tells.startsWith('Hold');
      const text = (first ? [tells, key] : [key, tells]).filter(Boolean).join(first ? ' ' : ', ');
      if (tell.textContent !== text) tell.textContent = text;
    },
  };
}
