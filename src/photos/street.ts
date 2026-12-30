import type { PerspectiveCamera } from 'three/webgpu';
import type { Fight } from '../combat/fight';
import type { Input } from '../core/input';
import { keyName, type Keys } from '../core/keys';
import { press, type Device } from '../core/sheet';
import { EXPOSURES } from './album';
import { subjectOf, type Subject } from './subject';
import { CameraBack, type Print } from './expose';
import { Finder } from './finder';
import { notice } from './notice';
import './street.css';

export function cameraKeys(device: Device, keys: Keys) {
  const touch = device === 'touch', pad = device === 'gamepad';
  const snap = press('photo',device,keys).caps.join(' + ');
  const hints = pad ? 'RT Shutter     LT Zoom     RS View     ↓ Lower     Menu Film' :
    [keyName(keys.photo) + ' Shutter',keyName(keys.aim) + ' Zoom',keyName(keys.view) + ' View',
      keyName(keys.interact) + ' Lower',keyName(keys.pause) + ' Film'].join('     ');
  const help = touch ? 'Raise the camera, then tap the red shutter. Double tap the street to switch views.' :
    'Press ' + snap + ' during play, even on a ride. Or raise the camera to look through three lenses.';
  return { hints,help,note: touch ? 'Take a picture or see your film' : 'Film roll  ·  ' + snap + ' for a quick shot' };
}

function counter(count: number): string { return String(count).padStart(2,'0') + ' / ' + EXPOSURES; }
export function receipt(status: Print['status'], count: number, subject?: Subject): string {
  if (status === 'full') return 'Roll full  ·  Open Camera to free a frame';
  if (status === 'failed') return 'Photograph failed  ·  Try again';
  if (status === 'session') return 'This tab only  ·  Download before leaving';
  if (subject === 'swallows') return 'Two swallows  ·  West Market darkroom';
  return 'On film  ·  ' + counter(count);
}

function button(label: string, cls: string, fn: () => void) {
  const b = document.createElement('button');
  b.className = cls;
  b.type = 'button';
  b.textContent = label;
  b.onclick = () => { fn(); b.blur(); };
  return b;
}

interface Panel { (close: (then?: () => void) => void): () => void }

export class StreetCamera {
  private readonly back = new CameraBack();
  private finder?: HTMLElement;
  private zoom?: HTMLButtonElement;
  private frames?: HTMLButtonElement;
  private dismiss?: () => void;
  private last = 0;
  private at = -Infinity;
  private count = 0;

  constructor(private readonly input: Input, private readonly canvas: HTMLCanvasElement,
    private readonly keys: () => Keys, private readonly openMenu: () => void,
    private readonly click: () => void, private readonly wind: () => void) {}

  get note(): string { return cameraKeys(this.input.device,this.keys()).note; }

  async load(mayRaise: boolean): Promise<Panel> {
    this.wind();
    const { gallery } = await import('./gallery');
    return close => gallery(this.back,raise => close(raise ? () => this.lift() : undefined),
      cameraKeys(this.input.device,this.keys()).help,mayRaise);
  }

  private lift(): void {
    this.lower();
    const input = this.input, lens = input.finder = new Finder();
    const finder = this.finder = document.createElement('div');
    finder.className = 'street-camera';
    const hints = document.createElement('div');
    hints.textContent = cameraKeys(input.device,this.keys()).hints;
    hints.className = 'controls';
    const fire = button('','shutter',() => input.tap('photo'));
    fire.setAttribute('aria-label','Take photograph');
    this.zoom = button('1×','lens',() => lens.next());
    this.zoom.setAttribute('aria-label','Switch zoom');
    this.frames = button('Film','film',this.openMenu);
    finder.append(button('Lower','down',() => this.lower()),this.frames,hints,this.zoom,fire);
    document.body.append(finder);
    document.body.classList.add('composing');
    void this.back.roll().then(data => { if (this.finder === finder) this.setCount(data.length); });
    this.sync();
  }

  lower(): void {
    if (!this.finder) return;
    this.input.finder = null;
    this.finder.remove();
    this.finder = this.zoom = this.frames = undefined;
    document.body.classList.remove('composing');
  }

  private setCount(n: number): void {
    this.count = n;
    if (this.frames) this.frames.textContent = 'Film   ' + counter(n);
  }

  private sync(): void {
    if (!this.input.finder || !this.zoom) return;
    const text = this.input.finder.power + '×';
    if (this.zoom.textContent !== text) this.zoom.textContent = text;
  }

  tick(busy: boolean): void {
    const input = this.input, lens = input.finder;
    if (!lens) return;
    if (busy || input.blocked) { this.lower(); return; }
    if (input.consume('interact')) {
      input.spends('interact');
      this.lower();
      return;
    }
    lens.read(input);
    this.sync();
  }

  // Call in the render callback, before WebGPU presents this texture.
  draw(fight: Fight, view: PerspectiveCamera, snap: boolean, place: string): void {
    let clicked = false;
    if (snap && performance.now() - this.at >= 340) {
      const job = this.back.expose(this.canvas,place,subjectOf(fight,view));
      if (job) {
        clicked = true;
        this.at = performance.now();
        const seq = ++this.last;
        this.click();
        void job.then(async print => {
          const roll = await this.back.roll();
          this.setCount(roll.length);
          if (seq === this.last) this.show(print);
        });
      }
    }
    notice(fight,view,!!this.input.finder,clicked);
  }

  private show(print: Print): void {
    this.dismiss?.();
    const preview = document.createElement('div');
    preview.className = 'on-film';
    preview.setAttribute('role','status');
    const src = print.photo && URL.createObjectURL(print.photo.blob);
    if (src) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      preview.append(img);
    }
    preview.append(receipt(print.status,this.count,print.photo?.subject));
    document.body.append(preview);
    const brief = print.status === 'kept' && !print.photo?.subject;
    const timer = setTimeout(() => this.dismiss?.(), brief ? 1550 : 3200);
    this.dismiss = () => {
      clearTimeout(timer);
      if (src) URL.revokeObjectURL(src);
      preview.remove();
      this.dismiss = undefined;
    };
  }

  leave(): void {
    this.last++;
    this.dismiss?.();
    this.lower();
  }
}
