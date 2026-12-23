// The way out of a deed that has the lens and his hands, stick and buttons and all: a button for a finger or the mouse, or the stick or the key drawn back for a moment.
// The page hides what `use()` offers under a lens, and a phone has no stick there: without this, whoever doesn't find the end sits there for good.
import './gets-up.css';
import type { Input } from '../../core/input';

/** s the stick is to be held back: longer than a slip of the thumb */
const BACK = 0.35;
export class GetsUp {
  private readonly button = document.createElement('button'); private gone = false; private back = 0;
  constructor(private readonly input: Pick<Input, 'move'>, word = 'Get up') {
    const { button } = this; button.type = 'button'; button.className = 'gets-up'; button.append(Object.assign(document.createElement('kbd'), { textContent: 'S' }), word); button.setAttribute('aria-label', word); button.onclick = () => { this.gone = true; }; document.body.append(button);
  }
  /** once a tick: he wants out */
  tick(dt: number): boolean { this.back = this.input.move.y < -0.5 ? this.back + dt : 0; return this.gone || this.back > BACK; }
  stop(): void { this.button.remove(); }
}
