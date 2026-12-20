import type { Chapter } from './chapter';
import { MHZ, RECEIVERS } from './receiver';

const AFTER: Record<string, string> = {
  'dead-drop': 'Qiao’s signature, a boy in a vacant flat, and a shot through the window. Shan put you under the table. Five years’ rent for the arm that carries the case.',
  'price-on-your-arm': 'Seven took a favour in advance. A stranger on the train hid the case under her arm. The Carp took Ling to West Market.',
};

export function retell(c: Chapter, id: string): string {
  if (id === 'under-paint') return c.g.log.flag('broadcast')
    ? 'Mei read the names of the tenants on the radio. A crowd gathered at the board. The back door to the Switch House is open.'
    : 'The chalk fish show the way out without giving names away. The back door to the Switch House is open.';
  return AFTER[id] ?? '';
}

export function streetLog(c: Chapter): string {
  const { signals, contracts, g } = c, job = contracts.current, notes = [];
  if (g.log.flag('switch-seen')) notes.push(g.log.flag('switch-lit')
    ? (g.log.flag('switch-peace') ? 'Switch House · You isolated the rail from the vent. The homes are lit.' : 'Switch House · The line is back on. The test circuit is ready.')
    : 'Switch House · Follow the double flash under the goods yard. Divert the feeder to the lift.');
  if (g.log.flag('thread-seen')) notes.push(g.log.flag('thread-grip') ? 'Red Thread · Braided grip recovered.' : 'Red Thread · Temple roof. Cut the line as it glints.');
  if (g.log.flag('ladder')) notes.push('Pigeon Roofs · Ladder open from the goods yard.');
  if (g.save.laundryBest) notes.push('Temple bell · Best time ' + g.save.laundryBest.toFixed(2) + ' seconds · Laundry ribbon earned.');
  if (g.log.flag('switch-clean')) notes.push('Clean crossing · Breaker stripe earned.');
  if (c.finds.collected) notes.push(`Square caches recovered · ${c.finds.collected}/2`);
  if (g.log.flag('kite-view')) notes.push('Kite Ledge · The lanterns of Covered Road.');
  if (g.log.flag('tea-room')) notes.push('The Second Latch · A quiet pot of tea behind the yard.');
  else if (g.log.flag('green-key')) notes.push('A brass key · Try the second latch behind the goods yard.');
  else if (g.log.flag('tea-hint')) notes.push('Locked storeroom · Look for the green cord at Seven’s tea hatch.');
  const saved = signals.saved;
  const title = `Inspection tapes · ${saved.length}/${RECEIVERS.length}`;
  const tapes = saved.map((r) => `<li><h4>${r.title}</h4><p>${r.clue}</p><small>${r.place} · ${MHZ(r.frequency)} MHz</small><button data-tape="${r.district}">Listen</button></li>`);
  if (g.log.flag('radio-families')) tapes.push('<li><h4>Occupied</h4><p>Six streets speaking through the train aerial.</p><button data-tape="train">Listen</button></li>');
  else if (saved.length === RECEIVERS.length) tapes.push('<li><h4>One last connection</h4><p>Find the aerial by the last seat in carriage three while the train is moving.</p></li>');
  return `${job ? `<section class="now"><h3>Work board</h3><ul><li><h4>${job.contract.title}</h4><p>${job.text}</p><small>${job.contract.coins} coins · ${job.contract.route}</small></li></ul></section>` : ''}
    ${notes.length ? `<section class="been"><h3>Around the Square</h3><ul>${notes.map((n) => '<li><p>' + n + '</p></li>').join('')}</ul></section>` : ''}
    ${tapes.length ? `<section class="been tapes"><h3>${title}</h3><ul>${tapes.join('')}</ul></section>` : ''}`;
}
export function replay(c: Chapter, which: string): void {
  if (which === 'train') c.signals.join();
  else { const r = c.signals.saved.find((r) => r.district === which); if (r) c.signals.hear(r); }
}
