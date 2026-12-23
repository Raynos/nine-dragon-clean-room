// Letters just so large that what is said takes two lines and no more: in a fight on an upright phone, where a third would lie on the blow's sign (caption.css).

/** px a caption's box takes from the screen's width: its margins and its padding */
const AROUND = 32 + 36;
/** the smallest letters there are (px), and how far two lines are ever filled, for they break at words */
export const LEAST = 13, FILLED = 1.8;
/** `long`: how long it is with letters one pixel high; `room`: a line's length on the screen (px) */
export const letters = (long: number, room: number, most: number, lines = 2): number => Math.max(LEAST, Math.min(most, Math.floor(((lines > 1 ? lines - 2 + FILLED : 0.98) * room) / Math.max(1e-3, long) * 4) / 4));

let pen: CanvasRenderingContext2D | null = null;
const longOf = (text: string): number => { pen ??= document.createElement('canvas').getContext('2d'); if (!pen) return text.length * 0.5; pen.font = '400 100px system-ui, -apple-system, "Segoe UI", sans-serif'; return pen.measureText(text).width / 100; };
/** Tells the box how large its words may be (`--two`). With Chinese over them they have one line */
export function fits(box: HTMLElement, text: string, han: boolean): void { box.style.setProperty('--two', `${letters(longOf(text), Math.min(640, innerWidth - 32) - (AROUND - 32), box.classList.contains('large') ? 24 : 19, han ? 1 : 2)}px`); }
