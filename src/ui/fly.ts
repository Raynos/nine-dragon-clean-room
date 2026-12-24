// Flying, on the screen: which key takes him up and how he steers there. On glass it is the button itself.
import { keyName } from '../core/keys';
import { settings } from './settings';
import './fly.css';

export class FlySign {
  private readonly el = document.createElement('button'); private is = '';
  constructor(press: () => void) { this.el.id = 'fly'; this.el.type = 'button'; this.el.tabIndex = -1; this.el.hidden = true; this.el.addEventListener('click', () => { press(); this.el.blur(); }); document.body.append(this.el); }
  /** `can`: he may go up now; `flies`: he is up */
  shows(can: boolean, flies: boolean, device: 'touch' | 'desktop' | 'gamepad'): void {
    const { keys } = settings, is = !can ? '' : `${flies} ${device} ${keys.fly} ${keys.jump} ${keys.dodge}`; if (is === this.is) return; this.is = is; this.el.hidden = !can; if (!can) return;
    this.el.classList.toggle('on', flies); const key = device === 'touch' ? '' : device === 'gamepad' ? 'L3 + LB' : keyName(keys.fly), up = device === 'gamepad' ? 'A' : keyName(keys.jump), fast = device === 'gamepad' ? 'B' : keyName(keys.dodge);
    this.el.replaceChildren(...(key ? [Object.assign(document.createElement('kbd'), { textContent: key })] : []), !flies ? 'Fly' : device === 'touch' ? /* (nothing on the glass said how he gets higher) */ Object.assign(document.createElement('span'), { innerHTML: 'Come down<small>Hold Jump: up</small>' }) : /* (the three ran into one line: "Come down Space: up Shift: fast") */ Object.assign(document.createElement('span'), { innerHTML: `Come down<small>${up}: up, ${fast}: fast</small>` }));
  }
}
