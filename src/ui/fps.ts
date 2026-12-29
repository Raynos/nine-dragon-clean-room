// Pictures a second, on the screen while he plays: over the last second, how long one takes, and the longest of the last ten seconds.
// On and off in the settings, or with F3. It counts the pictures that were really shown, by the browser's own clock.
import { FrameStats } from '../render/frames';
import { change, onSettings, settings } from './settings';
import './fps.css';

/** what is written, and how good that is */
export function fpsLine(r: { now: number; worst: number } | null): { text: string; rest: string; is: 'good' | 'fair' | 'slow' } | null {
  if (!r) return null; const n = Math.round(r.now);
  return { text: `${n} FPS`, rest: `  ${(1000 / r.now).toFixed(1)} ms  longest ${Math.round(r.worst)} ms`, is: n >= 55 ? 'good' : n >= 30 ? 'fair' : 'slow' };
}

export class Fps {
  private readonly stats = new FrameStats(60); private readonly el = document.createElement('p'); private readonly n = document.createElement('b'); private readonly rest = document.createElement('span'); private next = 0;
  constructor() {
    this.el.id = 'fps'; this.el.hidden = true; this.el.setAttribute('aria-hidden', 'true'); this.el.append(this.n, this.rest); document.body.append(this.el);
    onSettings((s) => { if (!s.fps) { this.el.hidden = true; this.stats.reset(); this.next = 0; } });
    addEventListener('keydown', (e) => { if (e.code !== 'F3' || e.repeat) return; e.preventDefault(); change({ fps: !settings.fps }); });
    document.addEventListener('visibilitychange', () => this.stats.reset());
  }
  /** once for every picture; `on`: he sees the city move. A pause or a loading place is no slow picture */
  shown(at: number, on: boolean): void {
    if (!settings.fps) return;
    if (!on) { this.stats.reset(); this.el.hidden = true; return; }
    this.stats.add(at); if (at < this.next) return; this.next = at + 500;
    const line = fpsLine(this.stats.read()); this.el.hidden = !line; if (!line) return;
    this.n.textContent = line.text; this.rest.textContent = line.rest; this.el.dataset.is = line.is;
  }
}
