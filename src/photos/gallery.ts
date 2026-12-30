import { EXPOSURES, type Photograph } from './album';
import { filename, inscription, type CameraBack } from './expose';
import { contactKeys, contactSize } from './contact';
import './film.css';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function button(label: string, fn: () => void, cls = ''): HTMLButtonElement {
  const b = el('button',cls,label);
  b.type = 'button';
  b.onclick = fn;
  return b;
}

const number = (i: number) => String(i).padStart(2,'0');

export function gallery(camera: CameraBack, done: (raise: boolean) => void, lesson: string, mayRaise: boolean): () => void {
  const root = el('div','city-roll');
  root.setAttribute('role','dialog');
  root.setAttribute('aria-modal','true');
  root.setAttribute('aria-label','Camera and film roll');
  const table = el('div','negative');
  const header = el('header'), name = el('h1'), title = el('div','studio');
  const chop = el('span','seal','九\n龍');
  chop.lang = 'zh-Hant';
  title.append(chop,name);
  const count = el('span','remaining');
  const close = button('Back',back);
  header.append(title,count,close);
  const body = el('div','proofs'), footer = el('footer'), news = el('p','legend');
  news.setAttribute('role','status');
  table.append(header,body,footer);
  root.append(table);
  document.body.append(root);
  const urls = new Map<string,string>();
  let roll: readonly Photograph[] = [];
  let index = -1, asking = false, busy = false;
  const url = (p: Photograph) => {
    const at = urls.get(p.id) ?? URL.createObjectURL(p.blob);
    urls.set(p.id,at);
    return at;
  };
  const print = (p: Photograph) => {
    const img = el('img');
    img.alt = p.subject === 'swallows' ? 'Two swallows above ' + p.place : p.place;
    img.src = url(p);
    img.draggable = false;
    return img;
  };
  const temporary = (p: Photograph) => camera.store.temporary(p.id);

  function back() {
    if (busy) return;
    if (asking) { view(index); return; }
    if (index >= 0) sheet(index);
    else done(false);
  }

  function arrange() {
    const strip = body.querySelector<HTMLElement>('.strip');
    if (!strip) return;
    const style = getComputedStyle(body);
    const w = body.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const h = body.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const size = contactSize(w,h,roll);
    strip.style.gap = size.gap + 'px';
    strip.style.setProperty('--height',size.height + 'px');
    size.widths.forEach((width,i) => {
      (strip.children[i] as HTMLElement).style.width = width + 'px';
    });
  }
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(arrange);
  resize?.observe(body);

  function sheet(focus = -1) {
    if (!root.isConnected) return;
    index = -1;
    name.textContent = 'Camera';
    count.textContent = number(roll.length) + ' / ' + EXPOSURES;
    root.classList.remove('reading');
    body.replaceChildren();
    const full = roll.length >= EXPOSURES;
    const lift = button('Raise camera',() => done(true),'lift');
    lift.disabled = full || !mayRaise;
    const strip = el('div','strip');
    strip.setAttribute('aria-label','Film roll');
    if (!roll.length) {
      const insert = el('div','unexposed');
      const glass = el('div','aperture');
      glass.setAttribute('aria-hidden','true');
      const caption = el('div');
      caption.append(el('h2','','A fresh roll'),el('p','',lesson));
      insert.append(glass,caption);
      body.append(insert);
    } else {
      roll.forEach((p,i) => {
        const cell = button('',() => view(i),'print');
        const moment = new Date(p.taken);
        const time = number(moment.getHours()) + ':' + number(moment.getMinutes());
        cell.title = p.place + ' · ' + time;
        cell.append(print(p),el('span','sequence',number(roll.length - i)),el('span','place',p.subject === 'swallows' ? 'Two swallows' : p.place),el('time','time',time));
        if (temporary(p)) cell.append(el('em','','This tab'));
        strip.append(cell);
      });
      body.append(strip);
    }
    news.textContent = roll.some(temporary) ? 'Some pictures are only in this tab. Download them before leaving.' :
      full ? 'Roll full. Open a photograph to download it or free a frame.' :
      !mayRaise ? 'You can raise the camera again after the fight.' :
      roll.length ? 'Saved in this browser. Look for your prints in the West Market darkroom.' :
      'Twelve exposures, saved in this browser. Download your favourites to keep them.';
    footer.replaceChildren(news,lift);
    arrange();
    const selected = strip.children[focus] as HTMLElement | undefined;
    (selected ?? (lift.disabled ? strip.querySelector('button') ?? close : lift)).focus();
    if (selected) selected.scrollIntoView({ block:'nearest' });
    else body.scrollTop = 0;
  }

  async function discard(p: Photograph) {
    if (busy) return;
    busy = true;
    try {
      await camera.store.remove(p.id);
      const at = urls.get(p.id);
      if (at) URL.revokeObjectURL(at);
      urls.delete(p.id);
      roll = await camera.roll();
      asking = false;
      sheet(Math.min(index,roll.length - 1));
    } catch {
      view(index);
      news.textContent = 'Could not remove this photograph. The picture is still here.';
    } finally { busy = false; }
  }

  function view(i: number) {
    if (!root.isConnected || !roll.length) return;
    asking = false;
    index = (roll.length + i) % roll.length;
    const p = roll[index]!;
    root.classList.add('reading');
    name.textContent = p.place;
    count.textContent = number(roll.length - index) + ' / ' + number(roll.length);
    const image = print(p);
    const before = button('‹',() => view(index - 1),'prev');
    const after = button('›',() => view(index + 1),'next');
    before.setAttribute('aria-label','Newer photograph');
    after.setAttribute('aria-label','Older photograph');
    body.replaceChildren(image);
    if (roll.length > 1) body.append(before,after);
    const drop = button('Remove', () => {
      asking = true;
      before.disabled = after.disabled = true;
      const cancel = button('Cancel',back);
      const remove = button('Remove photo',() => void discard(p),'remove');
      news.textContent = p.paper?.given ? 'Remove this photograph from your roll and the kite stall?' :
        'Permanently remove this photograph from the roll?';
      footer.replaceChildren(news,cancel,remove);
      cancel.focus();
    });
    const save = el('a','lift','Download');
    save.href = url(p);
    save.download = filename(p);
    const when = new Date(p.taken).toLocaleDateString(undefined,{ month:'short', day:'numeric', year:'numeric' });
    const details = inscription(p) || p.width + ' × ' + p.height;
    news.textContent = (temporary(p) ? 'This tab only' : when) + '   ·   ' + details;
    footer.replaceChildren(news,drop,save);
    (roll.length > 1 ? after : save).focus({ preventScroll:true });
  }

  const release = contactKeys(root,back,by => {
    if (index < 0 || asking || roll.length < 2 || !body.contains(document.activeElement)) return false;
    view(index + by);
    (body.querySelector(by > 0 ? '.next' : '.prev') as HTMLButtonElement).focus();
    return true;
  });
  close.focus();
  name.textContent = 'Camera';
  body.append(el('p','legend','Reading the roll…'));
  void camera.roll().then(pictures => { roll = pictures; sheet(); });
  return () => {
    release();
    resize?.disconnect();
    root.remove();
    for (const address of urls.values()) URL.revokeObjectURL(address);
    urls.clear();
  };
}
