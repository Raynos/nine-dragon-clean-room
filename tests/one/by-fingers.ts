// The same hands as in by-keys.ts, on glass: each key they would press is a finger at the place of the page where that is done on a phone. A finger lands on whatever lies on top there: what is covered, too small
// to hit or not shown can't be pressed, and it is counted (`missed`). The left thumb pushes the stick, in eight directions as four keys do.
type Sends = (code: string, on: boolean) => void;
type Turns = (cam: { yaw: number; pitch: number }, yaw: number, pitch: number) => void;
/** by key: the thumb's disc (ui/touch.ts) */
const DISC: Readonly<Record<string, string>> = { KeyC: 'attack', KeyV: 'attack', KeyX: 'parry', ShiftLeft: 'dodge', Space: 'jump', KeyQ: 'grapple' };
/** px: how far the thumb pushes, a full run and no sprint */ const PUSH = 54;
/** rad a px of his finger turns the lens (ui/thumbs.ts, LOOK), and the most a thumb goes in a sixtieth of a second */ const TURNS = 0.0048, FAST = 30;
export interface Fingers { sends: Sends; /** a finger on that very button of the page, for as long as `on` */ puts(name: string, e: Element | undefined, on: boolean): void; turns: Turns; /** what he wanted to press and could not, and how often */ missed: Record<string, number> }

export function fingers(): Fingers {
  /* (one for the page: a mission's walk begins its hands anew for each beat) */ const missed = ((globalThis as { missedByFinger?: Record<string, number> }).missedByFinger ??= {}), walks = new Set<string>(), held = new Map<string, { id: number; x: number; y: number; on: Element }>(); let next = 20, base: { x: number; y: number } | null = null;
  const fires = (type: string, f: { id: number; x: number; y: number; on: Element }): void => { f.on.dispatchEvent(new PointerEvent(type, { pointerId: f.id, pointerType: 'touch', isPrimary: false, clientX: f.x, clientY: f.y, bubbles: true, cancelable: true })); };
  const middle = (e: Element | null | undefined): { x: number; y: number } | null => { const c = e?.getBoundingClientRect(); return c && c.width > 0 ? { x: c.x + c.width / 2, y: c.y + c.height / 2 } : null; };
  const lands = (name: string, at: { x: number; y: number } | null): void => { const on = at && document.elementFromPoint(at.x, at.y); if (!at || !on) { missed[name] = (missed[name] ?? 0) + 1; /* (and where it was: a number alone tells nobody which button is missing) */ const o = (window as unknown as { one?: { visit?: { file: { mine: { live: Map<string, { at: unknown }> } } }; words?: { talking: boolean } } }).one; ((globalThis as { missedAt?: string[] }).missedAt ??= []).push(`${name} ${JSON.stringify(o?.visit?.file.mine.live.get('beat')?.at ?? '')}${o?.words?.talking ? ' in a talk' : ''} [${document.body.className}]`); return; } const f = { id: next++, ...at, on }; /* (the browser knows no such finger, and refuses a button that wants to keep it) */ for (let e: Element | null = on; e; e = e.parentElement) e.setPointerCapture = () => undefined; held.set(name, f); fires('pointerdown', f); };
  const lifts = (name: string): void => { const f = held.get(name); if (!f) return; held.delete(name); fires('pointerup', f); /* (a short touch is a click as well, on what it landed on) */ if (f.on instanceof HTMLElement && f.on.closest('button')) f.on.closest('button')!.click(); };
  const stick = (): void => {
    const x = Number(walks.has('KeyD')) - Number(walks.has('KeyA')), y = Number(walks.has('KeyW')) - Number(walks.has('KeyS')), l = Math.hypot(x, y), f = held.get('stick'); if (!l) { lifts('stick'); base = null; return; }
    if (!f) { base = middle(document.querySelector('#touch .ring')); lands('stick', base); } const g = held.get('stick'); if (g && base) { g.x = base.x + (PUSH * x) / l; g.y = base.y - (PUSH * y) / l; fires('pointermove', g); }
  };
  /** the free picture on the right, above the discs: at its rim the finger is lifted and put down again, as a thumb is */ const room = (): { l: number; r: number; t: number; b: number } => ({ l: innerWidth * 0.52, r: innerWidth - 8, t: innerHeight * 0.3, b: innerHeight * 0.68 });
  /** The game lets go of a finger when a scene takes his hands, and wants it lifted first: whoever pushes and sees the stick rest puts his thumb down again, after a third of a second */ let dead = 0, idle = 0, line: string | null = null;
  const again = (): void => { const f = held.get('stick'), c = f && middle(document.querySelector('#touch .ring:not(.far)')), k = f && middle(document.querySelector('#touch .knob')); dead = c && k && Math.hypot(c.x - k.x, c.y - k.y) < 6 ? dead + 1 : 0; if (dead > 20) { dead = 0; lifts('stick'); base = null; stick(); }
    /* (the same with a finger on "Hold": if the line under it does not grow, he presses once more) */ const b = held.has('KeyE') ? box() as HTMLElement | undefined : undefined, far = b?.textContent?.startsWith('Hold') ? b.style.getPropertyValue('--far') : null; idle = far !== null && far === line ? idle + 1 : 0; line = far; if (idle > 40) { idle = 0; lifts('KeyE'); lands('KeyE', middle(b)); } };
  /** On glass the heavy blow is the sword's button held (RULES.holdHeavy): a tap for it was a light cut, and he fought Brother Shek for forty minutes. Ticks that thumb still stays down, and whether he would lift it by now */ const HEAVY = 17; let stays = 0, longer = 0, late = false;
  /** s that the game itself counts for it: the pictures come faster than sixty a second, and a thumb that counted them let go after 0.14 s, too early for the Wrap */ const LONG = 0.27, down = (): number => { const g = (window as unknown as { one?: { game?: { input?: { heldFor(a: string): number } } } }).one?.game; return g?.input?.heldFor('attack') ?? LONG; };
  const turns: Turns = (_cam, yaw, pitch) => {
    again(); if (stays > 0 && --stays === 0 && down() < LONG && ++longer < 40) stays = 1; if (stays === 0 && late) { late = false; lifts('KeyV'); }
    const go = (rad: number): number => Math.max(-FAST, Math.min(FAST, -rad / TURNS)), x = go(yaw), y = go(pitch), z = room(); let f = held.get('look'); if (Math.abs(x) + Math.abs(y) < 0.4) return;
    if (f && (f.x + x < z.l || f.x + x > z.r || f.y + y < z.t || f.y + y > z.b)) { lifts('look'); f = undefined; }
    if (!f) { lands('look', { x: x < 0 ? z.r - 4 : x > 0 ? z.l + 4 : (z.l + z.r) / 2, y: y < 0 ? z.b - 4 : z.t + 4 }); return; } f.x += x; f.y += y; fires('pointermove', f);
  };
  const box = (): Element | undefined => [...document.querySelectorAll('.hint-box.pressed-here')].find((e) => middle(e));
  return { missed, turns, puts(name, e, on) { if (on === held.has(name)) return; if (on) lands(name, middle(e)); else lifts(name); }, sends(code, on) {
    if (/^Key[WASD]$/.test(code)) { if (on) walks.add(code); else walks.delete(code); stick(); return; }
    if (code === 'KeyV') { if (!on && stays > 0) { late = true; return; } lifts('KeyC'); lifts('KeyV'); stays = on ? HEAVY : 0; longer = 0; late = false; } /* (it is one button: as long as the thumb is on it for the heavy blow, there is no light one) */ else if (code === 'KeyC' && on && held.has('KeyV')) return;
    if (!on) { lifts(code); return; }
    if (code === 'Digit1') { lands(code, middle(document.querySelector('.asks .talk-reply'))); return; }
    // (a talk goes on wherever he touches the picture)
    if (code === 'KeyE') { lands(code, document.querySelector('.talk-words')?.getBoundingClientRect().width ? { x: innerWidth / 2, y: innerHeight * 0.6 } : middle(box())); return; }
    const disc = document.querySelector(`#touch .button.${DISC[code] ?? 'none'}`), /* (where he only watches the discs are out of reach: then the box is all there is to press) */ bare = document.body.classList.contains('watches'), at = middle(bare ? box() : disc); if (bare && !at) return; lands(DISC[code] ?? code, at); held.set(code, held.get(DISC[code] ?? code)!); held.delete(DISC[code] ?? code); if (!held.get(code)) held.delete(code);
  } };
}
