// Every stop is a normal section and a working bookmark without this script.
const stops = [...document.querySelectorAll('.stop')];
const route = [...document.querySelectorAll('.route li a')];
let current = -1;
let queued = false;
function reading() {
  queued = false;
  let active = 0;
  for (let i = 0; i < stops.length; i++) {
    if (stops[i].getBoundingClientRect().top <= innerHeight * .32) active = i;
  }
  if (current === active) return;
  route[current]?.removeAttribute('aria-current');
  route[active].setAttribute('aria-current', 'location');
  current = active;
}
function queue() {
  if (!queued) { queued = true; requestAnimationFrame(reading); }
}
reading();
window.addEventListener('scroll', queue, { passive: true });
window.addEventListener('resize', queue);

// The studies are deliberately absent from the initial download.
for (const button of document.querySelectorAll('.compare')) {
  const figure = button.closest('figure');
  const img = figure.querySelector('img');
  const original = img.src, description = img.alt;
  const caption = figure.querySelector('figcaption b');
  const label = button.querySelector('span');
  button.addEventListener('click', async () => {
    if (button.getAttribute('aria-busy') === 'true') return;
    const show = !figure.classList.contains('study');
    button.setAttribute('aria-busy', 'true');
    label.textContent = 'Loading…';
    const next = new Image();
    next.src = show ? button.dataset.study : original;
    try {
      await next.decode();
      img.src = next.src;
      img.alt = show ? button.dataset.description : description;
      figure.classList.toggle('study', show);
      button.setAttribute('aria-pressed', String(show));
      label.textContent = show ? 'Back to game view' : 'View concept art';
      caption.textContent = show ? 'Concept' : 'In game';
    } catch {
      label.textContent = 'Retry image';
    } finally {
      button.removeAttribute('aria-busy');
    }
  });
}

// One player for all six neighbourhoods. The next speaker uses the same
// media element so a tap works on browsers that require a user gesture.
const player = new Audio();
player.preload = 'none';
let active = null;
function stop() {
  if (!active) return;
  player.pause();
  player.onended = null;
  player.onerror = null;
  active.button.setAttribute('aria-pressed', 'false');
  active.button.querySelector('span').textContent = 'Listen in';
  active.lines.forEach(row => row.classList.remove('speaking'));
  active = null;
}
function speak(exchange, index) {
  const row = exchange.lines[index];
  if (!row) return stop();
  const fail = () => {
    if (active !== exchange || active.index !== index) return;
    exchange.status.textContent = 'Audio unavailable. You can still read the exchange here.';
    stop();
  };
  exchange.index = index;
  player.src = row.dataset.src;
  exchange.lines.forEach(line => line.classList.toggle('speaking', line === row));
  player.onended = () => { if (active === exchange) speak(exchange, index + 1); };
  player.onerror = fail;
  player.play().catch(fail);
}
for (const button of document.querySelectorAll('.hear')) {
  button.addEventListener('click', () => {
    const playing = active?.button === button;
    stop();
    if (playing) return;
    const block = button.closest('.exchange');
    active = { button, lines:[...block.querySelectorAll('li')], status:block.querySelector('small') };
    active.status.textContent = '';
    button.setAttribute('aria-pressed', 'true');
    button.querySelector('span').textContent = 'Stop';
    speak(active, 0);
  });
}
window.addEventListener('pagehide', stop);
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
