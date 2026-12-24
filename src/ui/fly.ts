// Flying, on the screen: which key takes him up and how he steers there. On glass it is the button itself.
import { keyName } from '../core/keys';
import { settings } from './settings';
import './fly.css';

/** ms: whoever is down again so soon had no room over him; and for so long it says so */ const SHORT = 2500, SAYS = 5000; /** ms and m: whoever is no higher than that by then hangs with his head against something */ const BY = 900, HIGH = 1.6;

export class FlySign {
  private readonly el = document.createElement('button'); private is = ''; /** when he went up; and until when it says why he is down again */ private up = 0; private low = 0; private flew = false; private from = 0; private top = 0;
  constructor(press: () => void) { this.el.id = 'fly'; this.el.type = 'button'; this.el.tabIndex = -1; this.el.hidden = true; this.el.addEventListener('click', () => { press(); this.el.blur(); }); document.body.append(this.el); }
  /** `can`: he may go up now; `flies`: he is up; `stands`: his feet are on something; `y`: how high he is (m) */
  shows(can: boolean, flies: boolean, device: 'touch' | 'desktop' | 'gamepad', stands = false, y = 0): void {
    /* (under a roof he was on his feet again in a moment, under an awning he hung with his head against it, and not a word why) */ const t = performance.now(); if (flies && !this.flew) { this.up = t; this.low = 0; this.from = this.top = y; } else if (!flies && this.flew && stands && t - this.up < SHORT) this.low = t + SAYS;
    this.flew = flies; if (flies) this.top = Math.max(this.top, y); const hangs = flies && t - this.up > BY && t - this.up < SAYS && this.top - this.from < HIGH, low = device === 'touch' && (flies ? hangs : t < this.low);
    const { keys } = settings, is = !can ? '' : `${flies} ${low} ${device} ${keys.fly} ${keys.jump} ${keys.dodge}`; if (is === this.is) return; this.is = is; this.el.hidden = !can; if (!can) return;
    this.el.classList.toggle('on', flies); const key = device === 'touch' ? '' : device === 'gamepad' ? 'L3 + LB' : keyName(keys.fly), up = device === 'gamepad' ? 'A' : keyName(keys.jump), fast = device === 'gamepad' ? 'B' : keyName(keys.dodge);
    this.el.replaceChildren(...(key ? [Object.assign(document.createElement('kbd'), { textContent: key })] : []), low ? Object.assign(document.createElement('span'), { innerHTML: `${flies ? 'Come down' : 'Fly'}<small>No room to fly here</small>` }) : !flies ? 'Fly' : device === 'touch' ? /* (nothing on the glass said how he gets higher) */ Object.assign(document.createElement('span'), { innerHTML: 'Come down<small>Hold Jump: up</small>' }) : /* (the three ran into one line: "Come down Space: up Shift: fast") */ Object.assign(document.createElement('span'), { innerHTML: `Come down<small>${up}: up, ${fast}: fast</small>` }));
  }
}
