// The same hands as in by-keys.ts, on glass: each key they would press is a finger at the place of the page where that is done on a phone. A finger lands on whatever lies on top there: what is covered, too small
// to hit or not shown can't be pressed, and it is counted (`missed`). The left thumb pushes the stick, in eight directions as four keys do.
type Sends = (code: string, on: boolean) => void;
/** by key: the thumb's disc (ui/touch.ts) */
const DISC: Readonly<Record<string, string>> = { KeyC: 'attack', KeyV: 'attack', KeyX: 'parry', ShiftLeft: 'dodge', Space: 'jump', KeyQ: 'grapple' };
/** px: how far the thumb pushes, a full run and no sprint */ const PUSH = 54;
export interface Fingers { sends: Sends; /** what he wanted to press and could not, and how often */ missed: Record<string, number> }

export function fingers(): Fingers {
  const missed: Record<string, number> = {}, walks = new Set<string>(), held = new Map<string, { id: number; x: number; y: number; on: Element }>(); let next = 20, base: { x: number; y: number } | null = null;
  const fires = (type: string, f: { id: number; x: number; y: number; on: Element }): void => { f.on.dispatchEvent(new PointerEvent(type, { pointerId: f.id, pointerType: 'touch', isPrimary: false, clientX: f.x, clientY: f.y, bubbles: true, cancelable: true })); };
  const middle = (e: Element | null | undefined): { x: number; y: number } | null => { const c = e?.getBoundingClientRect(); return c && c.width > 0 ? { x: c.x + c.width / 2, y: c.y + c.height / 2 } : null; };
  const lands = (name: string, at: { x: number; y: number } | null): void => { const on = at && document.elementFromPoint(at.x, at.y); if (!at || !on) { missed[name] = (missed[name] ?? 0) + 1; return; } const f = { id: next++, ...at, on }; held.set(name, f); fires('pointerdown', f); };
  const lifts = (name: string): void => { const f = held.get(name); if (!f) return; held.delete(name); fires('pointerup', f); /* (a short touch is a click as well, on what it landed on) */ if (f.on instanceof HTMLElement && f.on.closest('button')) f.on.closest('button')!.click(); };
  const stick = (): void => {
    const x = Number(walks.has('KeyD')) - Number(walks.has('KeyA')), y = Number(walks.has('KeyW')) - Number(walks.has('KeyS')), l = Math.hypot(x, y), f = held.get('stick'); if (!l) { lifts('stick'); base = null; return; }
    if (!f) { base = middle(document.querySelector('#touch .ring')); lands('stick', base); } const g = held.get('stick'); if (g && base) { g.x = base.x + (PUSH * x) / l; g.y = base.y - (PUSH * y) / l; fires('pointermove', g); }
  };
  const box = (): Element | undefined => [...document.querySelectorAll('.hint-box.pressed-here')].find((e) => middle(e));
  return { missed, sends(code, on) {
    if (/^Key[WASD]$/.test(code)) { if (on) walks.add(code); else walks.delete(code); stick(); return; } if (!on) { lifts(code); return; }
    if (code === 'Digit1') { lands(code, middle(document.querySelector('.asks .talk-reply'))); return; }
    // (a talk goes on wherever he touches the picture)
    if (code === 'KeyE') { lands(code, document.querySelector('.talk-words')?.getBoundingClientRect().width ? { x: innerWidth / 2, y: innerHeight * 0.6 } : middle(box())); return; }
    const disc = document.querySelector(`#touch .button.${DISC[code] ?? 'none'}`), at = middle(disc); lands(DISC[code] ?? code, at); held.set(code, held.get(DISC[code] ?? code)!); held.delete(DISC[code] ?? code); if (!held.get(code)) held.delete(code);
  } };
}
