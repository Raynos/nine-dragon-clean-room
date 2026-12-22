// The steel counter on the screen: the first line large, the others under it, and a number in pencil while it is not reached.
import type { Counter } from '../zone/counter';
import './play.css';

/** `lines`: the lines it can have, in order, and what is engraved beside each (story data) */
export function countBox(counter: Counter, lines: Readonly<Record<string, string>>): { el: HTMLElement; draw(): void } {
  const el = document.createElement('dl');
  el.className = 'count-box';
  let was = '', clicked = '';
  counter.onClick((line) => { clicked = line; });
  return {
    el,
    draw() {
      const on = Object.keys(lines).filter((l) => counter.of(l) !== null || counter.pencil(l) !== null), now = on.map((l) => `${l}${counter.of(l)}/${counter.pencil(l)}`).join();
      el.hidden = !on.length;
      if (now === was) return;
      was = now;
      el.replaceChildren(...on.flatMap((l, i) => {
        const name = document.createElement('dt'), n = document.createElement('dd'), pencil = counter.pencil(l);
        name.textContent = lines[l]; n.textContent = String(counter.of(l) ?? 0);
        n.className = `${i ? 'small' : ''} ${l === clicked ? 'click' : ''}`.trim();
        if (pencil === null) return [name, n];
        const p = document.createElement('dd');
        p.className = 'pencil'; p.textContent = String(pencil);
        return [name, n, p];
      }));
      clicked = '';
    },
  };
}
