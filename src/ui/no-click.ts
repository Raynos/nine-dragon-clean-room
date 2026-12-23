// After a tap the browser looks once more what lies under the finger, and clicks on that. A box that acts when the finger comes down is often gone by then,
// and the click goes to whatever lay behind it: "Let go" at the radio opened the quest list (23 December 2026). So such a box takes the click with it.
// Not for what listens for a click itself: that would never hear one.

/** `box` must be the innermost thing that may be taken out of the page while the finger is on it: once it is out, nothing round it hears the touch */
export function noClick(box: EventTarget, when: (e: Event) => boolean = () => true): void {
  box.addEventListener('touchstart', (e) => { if (e.cancelable && when(e)) e.preventDefault(); }, { passive: false });
}
