// The keys in a menu: up and down go from one thing to the next, round the ends. Tab, Enter and Space do what they do
// on any page, and left and right move a slider.
export function arrows(root: ParentNode, e: KeyboardEvent): void {
  const by = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0;
  if (!by) return;
  e.preventDefault();
  const all = [...root.querySelectorAll<HTMLElement>('button, input')].filter((x) => x.offsetParent && !(x as HTMLButtonElement).disabled), at = all.indexOf(document.activeElement as HTMLElement);
  all[at < 0 ? (by > 0 ? 0 : all.length - 1) : (at + by + all.length) % all.length]?.focus();
}
