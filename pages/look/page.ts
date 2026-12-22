// The test ground for the look. All of it is in src/look/stand/open.ts, which says what the address may ask for. ?still hides the words.
import { gorgePeople } from '../../src/crowd/gorge';
import { GORGE_BOXES, HALF } from '../../src/look/stand/gorge';
import { openStand } from '../../src/look/stand/open';
import { SPOTS } from '../../src/look/stand/street';

const ask = new URLSearchParams(location.search), say = document.querySelector<HTMLElement>('#say')!;
if (ask.has('still')) document.body.classList.add('still');
say.innerHTML = [...Object.keys(SPOTS).map((k) => `<a href="?spot=${k}${SPOTS[k].eye[0] > 100 ? '&place=tower' : ''}">${k}</a>`), '<a href="?place=gorge">gorge</a>', '<a href="?place=gorge&screen">screen</a>', '<a href="?place=sunny">sunny</a>'].join('');
openStand(document.querySelector<HTMLCanvasElement>('#gl')!, ask, async (stand) => {
  if (ask.get('place') === 'kit' && ask.get('plan') === 'terrace' && !ask.get('without')?.split(',').includes('people')) { const folk = await (await import('../../src/look/street/folk')).terraceFolk(stand.scene, stand.camera); stand.clear(folk.clear); stand.ticks.push((dt) => folk.draw(dt)); }
  if (ask.get('place') !== 'gorge') return;
  if (ask.has('screen')) await (await import('../../src/screens/on-the-look')).oneOnTheLook(stand);
  if (ask.get('without')?.split(',').includes('people')) return;
  const people = await gorgePeople(stand.scene, stand.camera, { boxes: GORGE_BOXES, half: HALF });
  for (const m of people.clear) stand.clear(m);
  stand.ticks.push((dt, seconds) => people.frame(dt, seconds));
}).catch((e: Error) => { say.textContent = `This page could not start: ${e.message}`; console.error(e); });
