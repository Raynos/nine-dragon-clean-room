// The proof of row T6: every page reached, every kind of row worked and every page left again, by keyboard alone, by
// gamepad alone and by touch alone. It sends what each device sends: key events, a gamepad the browser "has", a finger.
import { settings } from '../../src/ui/settings';
import type { Menu } from '../../src/menu/menu';

interface Bench { now: () => Menu | null; stop: () => void; toTitle: () => void; out: HTMLElement; only: string | null }
interface Device { name: string; to: (row: string) => Promise<void>; press: (hold?: number) => Promise<void>; more: () => Promise<void>; back: () => Promise<void>; pause: () => Promise<void> }
/** (asked afresh, whatever was written there a moment ago) */
const captions = (): string => settings.captions;
const wait = (ms: number): Promise<void> => new Promise((done) => { setTimeout(done, ms); });
/** what the page under test sees next: two frames */
const frame = async (): Promise<void> => { for (let i = 0; i < 2; i++) await new Promise((done) => { requestAnimationFrame(done); }); };

export async function walk(b: Bench): Promise<void> {
  b.out.hidden = false;
  let bad = 0, device = '';
  const say = (text: string): void => { b.out.textContent += `${text}\n`; };
  const check = (what: string, ok: boolean): void => { if (!ok) bad++; say(`${ok ? 'ok  ' : 'BAD '} ${device}: ${what}`); };
  const root = (): HTMLElement => b.now()!.root;
  const rows = (): HTMLElement[] => [...root().querySelectorAll<HTMLElement>('.menu-row:not(:disabled)')];
  const named = (row: string): HTMLElement => { const e = rows().find((x) => (x.getAttribute('aria-label') ?? x.querySelector('span')!.textContent) === row || x.querySelector('span')!.textContent === row); if (!e) throw new Error(`no row "${row}" on ${b.now()?.page.id}`); return e; };

  const led = (name: string, word: (w: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'start', hold?: number) => Promise<void>): Device => ({
    name,
    async to(row) { named(row); for (let i = 0; i < 60 && b.now()!.on !== row; i++) await word('down'); if (b.now()!.on !== row) throw new Error(`could not get to "${row}"`); },
    press: (hold) => word('ok', hold), more: () => word('right'), back: () => word('back'), pause: () => word('start'),
  });
  const KEY = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', ok: 'Enter', back: 'Escape', start: 'Escape' } as const;
  const keys = led('keyboard', async (w, hold = 0) => {
    const send = (type: string): void => { (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(type, { code: KEY[w], bubbles: true, cancelable: true })); };
    send('keydown'); if (hold) await wait(hold); send('keyup'); await frame();
  });
  const BUTTON = { up: 12, down: 13, left: 14, right: 15, ok: 0, back: 1, start: 9 } as const;
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), pad = { buttons, axes: [0, 0, 0, 0], connected: true, id: 'walk', index: 0, mapping: 'standard', timestamp: 0 };
  const padded = led('gamepad', async (w, hold = 0) => { buttons[BUTTON[w]].pressed = true; await frame(); if (hold) await wait(hold); buttons[BUTTON[w]].pressed = false; await frame(); });
  let under: HTMLElement | null = null;
  const tap = async (e: HTMLElement, hold = 0): Promise<void> => {
    e.scrollIntoView({ block: 'nearest' });
    const r = e.getBoundingClientRect(), at = { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 7, isPrimary: true, button: 0 };
    const hit = document.elementFromPoint(at.clientX, at.clientY) as HTMLElement | null;
    if (!hit || !(e === hit || e.contains(hit))) throw new Error(`a finger does not reach "${e.textContent}"`);
    if (r.height < 44) throw new Error(`"${e.textContent}" is only ${r.height.toFixed(0)} px high`);
    hit.dispatchEvent(new PointerEvent('pointerdown', at)); if (hold) await wait(hold); hit.dispatchEvent(new PointerEvent('pointerup', at)); hit.dispatchEvent(new MouseEvent('click', at));
    await frame();
  };
  const touch: Device = {
    name: 'touch',
    async to(row) { under = named(row); },
    press: (hold) => tap(under!, hold),
    async more() {
      const range = under!.querySelector('input');
      if (range) { range.value = String(Number(range.value) + Number(range.step)); range.dispatchEvent(new Event('input', { bubbles: true })); await frame(); return; }
      const all = [...under!.querySelectorAll<HTMLElement>('.menu-picks button')], n = all.findIndex((x) => x.getAttribute('aria-pressed') === 'true');
      await tap(all[Math.min(all.length - 1, n + 1)]);
    },
    back: () => tap(root().querySelector<HTMLElement>('.menu-back') ?? named('Go on')),
    pause: () => tap(document.getElementById('stop')!),
  };

  for (const d of [keys, padded, touch].filter((x) => !b.only || x.name === b.only)) {
    device = d.name;
    navigator.getGamepads = () => (d === padded ? [pad as unknown as Gamepad] : []) as (Gamepad | null)[];
    const at = (id: string): void => check(`${id} is open`, b.now()?.page.id === id);
    const go = async (row: string, id: string): Promise<void> => { await d.to(row); await d.press(); at(id); };
    try {
      b.toTitle(); await frame(); at('title');
      await go('Credits', 'credits');
      check('the voices are credited', root().textContent!.includes('Built with Fish Audio') && root().textContent!.includes('MiniMax-Music3'));
      await d.back(); at('title');
      await go('Saves', 'saves'); await go('Place 1', 'save'); await d.back(); await d.back(); at('title');
      const was = { ...settings };
      settings.music = 0.5; settings.captions = 'on';
      await go('Settings', 'settings');
      await d.to('Music'); await d.more(); check('a slider moves', settings.music === 0.55);
      await d.to('Captions'); await d.more(); check('a choice changes', captions() === 'large');
      await go('Change the keys', 'keys');
      if (d === keys) {
        await d.to('Jump, hold to glide'); await d.press();
        document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG', bubbles: true })); await frame();
        check('a key is changed', settings.keys.jump === 'KeyG');
      }
      await d.back(); at('settings');
      await d.to('Set everything back'); await d.press(200); check('a short press sets nothing back', captions() === 'large');
      await d.press(1200); check('held, everything is set back', captions() === 'on' && settings.keys.jump === 'Space');
      Object.assign(settings, was);
      await d.back(); at('title');
      await d.to('Continue'); await d.press(); check('the game is on', !b.now());
      await d.pause(); at('pause');
      await go('Quests', 'log'); const quest = rows()[0].querySelector('span')!.textContent!; await go(quest, 'quest'); await d.back(); await d.back(); at('pause');
      await go('Gear', 'gear'); await go('Sword', 'slot'); const better = rows()[0], name = better.querySelector('span')!.textContent!;
      await d.to(name); await d.press(); check(`${name} is worn`, root().querySelector('p')!.textContent!.startsWith(name)); await d.back(); await d.back(); at('pause');
      await go('Lessons', 'lessons'); await go('Slide', 'lesson'); await d.back(); await d.back(); at('pause');
      await go('Scenes seen', 'scenes'); check('what has no film says so', rows().length === 1 && root().textContent!.includes('Not filmed yet'));
      for (const way of ['skipped', 'left'] as const) {
        const scene = rows()[0].querySelector('span')!.textContent!; await d.to(scene); await d.press();
        const film = (): { doc: Document; win: Window & typeof globalThis & { film?: { scenes: { main: { t: number } | null; skips: boolean } } } } | null => { const f = document.querySelector<HTMLIFrameElement>('.watch iframe'); return f?.contentDocument && f.contentWindow ? { doc: f.contentDocument, win: f.contentWindow as never } : null; };
        for (let i = 0; i < 300 && !film()?.win.film?.scenes.skips; i++) await wait(200);
        check(`the scene plays, to be ${way}`, !!film()?.win.film?.scenes.main);
        await wait(700);
        if (d !== touch) check('the skip button names what he holds', film()!.doc.querySelector('.skip')!.textContent!.trim() === (d === padded ? 'Hold A to skip' : 'Hold Enter to skip'));
        if (way === 'left') { if (d === touch) await tap(document.querySelector<HTMLElement>('.watch button')!); else await d.back(); }
        else if (d === touch) { const { doc, win } = film()!, e = doc.querySelector('.skip')!; e.dispatchEvent(new win.PointerEvent('pointerdown', { pointerId: 9, bubbles: true, cancelable: true, pointerType: 'touch' })); await wait(2500); win.dispatchEvent(new win.PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch' })); }
        else await d.press(2500);
        for (let i = 0; i < 60 && (document.querySelector('.watch') || b.now()!.asleep); i++) await wait(100);
        check(`${way}, he is back on the same row`, !document.querySelector('.watch') && b.now()!.page.id === 'scenes' && b.now()!.on === scene);
      }
      await d.back(); at('pause');
      await go('Settings', 'settings'); await d.back(); at('pause');
      await d.back(); check('back goes on with the game', !b.now());
      await d.pause(); await d.to('Go on'); await d.press(); check('so does "Go on"', !b.now());
      await d.pause(); await go('Difficulty', 'ease'); await d.to('Fights'); await d.more(); await d.back(); at('pause');
      check('the level is changed in the pause', named('Difficulty').textContent!.includes('Hard'));
      await d.back();
      await d.pause(); await d.to('Save and leave'); await d.press(); at('title');
      await go('Saves', 'saves'); await go('Place 1', 'save'); check('and kept with that hero', root().textContent!.includes('Hard')); await d.back(); at('saves');
      await go('Place 2', 'new'); check('a new one is on Normal', root().querySelector('[aria-pressed=true]')!.textContent === 'Normal'); await d.to('Begin'); await d.press(); check('a new hero begins', !b.now());
      await d.pause(); check('with a level of his own', named('Difficulty').textContent!.includes('Normal')); await d.to('Save and leave'); await d.press(); at('title');
      await go('Saves', 'saves'); await go('Place 2', 'save'); await d.to('Forget this hero'); await d.press(300); check('a short press forgets nobody', !root().textContent!.includes('empty'));
      await d.press(1700); check('held, he is forgotten', root().textContent!.includes('empty')); await d.back(); await d.back(); at('title');
    } catch (error) { check((error as Error).message, false); }
  }
  say(bad ? `${bad} did not work.` : 'All of it works.');
  document.title = bad ? 'BAD' : 'ALL OK';
}
