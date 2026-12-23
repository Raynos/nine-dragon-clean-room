// A finger on the sign box presses "use" and holds it until that same finger is lifted, wherever that is and whatever the box shows by then.
// The box's own `pointerup` is not enough: what he opens changes the sign, the word under the finger is taken out of the page, and the lift never
// reaches the box. The press stayed held, and the next tap did nothing (23 December 2026, seen at the radio in Hum Street). The fight's discs do it the same way (src/ui/touch.ts).

/** `box`: what he taps. `page`: where every lift arrives, the window. `touch`: is he playing by finger? `use`: pressed, or let go */
export function byFinger(box: EventTarget, page: EventTarget, touch: () => boolean, use: (on: boolean) => void): void {
  let finger: number | null = null; const LIFTS = ['pointerup', 'pointercancel'] as const, /* (he left the page with the finger down: no lift will come) */ LEFT = ['blur', 'pagehide'] as const;
  const ends = (): void => { if (finger === null) return; finger = null; for (const up of LIFTS) page.removeEventListener(up, lifts, true); for (const gone of LEFT) page.removeEventListener(gone, ends); use(false); };
  /* (only that finger: the thumb on the stick is lifted too) */ const lifts = (e: Event): void => { if ((e as PointerEvent).pointerId === finger) ends(); };
  box.addEventListener('pointerdown', (e) => {
    if (!touch()) return; e.preventDefault(); /* (a new finger counts, whatever became of the last one) */ ends();
    finger = (e as PointerEvent).pointerId; for (const up of LIFTS) page.addEventListener(up, lifts, true); for (const gone of LEFT) page.addEventListener(gone, ends); use(true);
  });
  /* (after a lift the browser looks again what lies there, and clicks on that. By then the sign had moved away: "Let go" at the radio opened the quest list, by the tracker behind it) */
  box.addEventListener('touchend', (e) => { if (touch() && e.cancelable) e.preventDefault(); }, { passive: false });
}
