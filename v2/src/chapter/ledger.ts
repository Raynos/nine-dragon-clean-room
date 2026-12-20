import type { Chapter } from './chapter';
import { MHZ, RECEIVERS } from './receiver';

const AFTER: Record<string, string> = {
  'the-engineer': 'The pier opens under a passing train. Ma signed the order to drop one ring and save the other eight. The first charge fired early. Ling copied the order under fire.',
  'dead-drop': 'Qiao’s signature, a boy in a vacant flat, and a shot through the window. Shan put you under the table. Five years’ rent for the arm that carries the case.',
  'eighteen-down': 'The Visors ordered everyone out. Nine hundred on the first door, six hundred on the next. A bowl of soup still warm.',
  'the-surgeon': 'Fong saved the hand. The carbon sheet in the lining gave the numbers a unit and the homes a deadline. Ling recognised her own address.',
  'last-passenger': 'Mrs Lam got past the inspector with a bag full of receipts. Her key opens the maintenance footbridge over Tower Yard.',
  'above-the-scales': 'A silk line, a passing train and a bird’s-eye view of home. Ho will lend you his camera again.',
  'price-on-your-arm': 'Seven took a favour in advance. A stranger on the train hid the case under her arm. The Carp took Ling to West Market.',
};

export function retell(c: Chapter, id: string): string {
  if (id === 'forty-thousand') return c.g.log.flag('open-gates') ?
    'The gate opened. The last car was full of people Ma had marked for demolition. Mrs Lam read the order and every radio carried it home.' :
    'I took the seal. Ma had to read her own order over the air. The city heard. Chow was still trying to get the gates open.';
  if (id === 'borrowed-heat') return c.g.log.flag('heat-balanced') ?
    'The family painted their own settings on the dials. Heat on both loops. One more pair of hands for Chow in Gauge Yard.' :
    'We closed the branch. The nursery got its heat back. Chow took his heater upstairs after his shift.';
  if (id === 'hawk') return c.g.log.flag('hawk-spared') ?
    'It was my blue coat he was looking for. Shan moved the stool. Hawk will name Chief Engineer Ma in front of the whole yard.' :
    'It was my blue coat he was looking for. Shan moved the stool. The line went quiet. Ling kept a recording of Hawk naming Ma.';
  if (id === 'voices-below') return c.g.log.flag('archive-ward') ?
    'Wai put the sisters back on the register. Two beds in the ward tonight.' :
    'We put a page of the register in every family’s hands. No names on file.';
  if (id === 'empty-shoes') return c.g.log.flag('claim-cart') ?
    'We reclaimed the lanterns in front of the neighbours. The cart still bears the family name. Fei fixed the return brake.' :
    'Yee carried a lifetime of tools in his pockets. His family slipped through Fei’s workshop. The trolley goes uphill again.';
  if (id === 'red-pole') {
    const way = c.g.log.flag('market-quiet') ? 'With both cameras blinded we slipped past the Carp.' : 'The Carp tried to hold the food deck.';
    const debt = c.g.log.flag('han-spared') ? 'Han promised to open the west gate if I knock twice.' : 'Ling stayed to watch Han die.';
    return way + ' ' + debt + ' A stamp on the glass leads to Doctor Fong.';
  }
  if (id === 'under-paint') return c.g.log.flag('broadcast')
    ? 'Mei read the names of the tenants on the radio. A crowd gathered at the board. The back door to the Switch House is open.'
    : 'The chalk fish show the way out without giving names away. The back door to the Switch House is open.';
  return AFTER[id] ?? '';
}

export function streetLog(c: Chapter): string {
  const { signals, contracts, g } = c, job = contracts.current, notes = [];
  if (g.log.flag('day-off')) {
    const fishing = g.log.flag('day-fishing');
    notes.push('Delivery book · Tomorrow’s page is crossed out in Shan’s hand. ' +
      (fishing ? 'In the margin, two stick figures in Seven’s pickle bucket.' : 'At the bottom, in block letters, the word NO. Twice.'));
    if (g.log.flag('day-pencil')) notes.push('Shan’s pencil · A short stub behind the spine of the book. Teeth marks in the paint.');
    if (g.log.flag('day-towel')) notes.push('Pigeon Roofs · A blue towel still hangs in his sister’s window.');
  }
  if (g.log.flag('switch-seen')) notes.push(g.log.flag('switch-lit')
    ? (g.log.flag('switch-peace') ? 'Switch House · You isolated the rail from the vent. The homes are lit.' : 'Switch House · The line is back on. The test circuit is ready.')
    : 'Switch House · Follow the double flash under the goods yard. Divert the feeder to the lift.');
  if (g.log.flag('archive-files-returned')) notes.push('Flood Archive · Door open to the pipe lift. Lower the water again at the listening desk.');
  if (g.log.flag('archive-echo')) notes.push('Recovered call · A Visor ordered the lifts stopped before declaring the building empty.');
  if (g.log.flag('fish-valves')) notes.push('Goldfish Steps · Read the pressure gauge before turning the two valves. Prime last.');
  if (g.log.flag('fish-crew')) notes.push('Goldfish Steps · You held off the Carp while Ho got the bubbles going again.');
  if (g.log.flag('heat-crawlway')) notes.push('Return line · Both grilles behind the gauges are open.');
  if (g.log.flag('surge-saved')) notes.push('Gauge Yard · The workers held the valves while you took the steam up to the relief wheel.');
  if (g.log.flag('surge-rerouted')) notes.push('Gauge Yard · The next leak will come through a different set of pipes.');
  if (g.log.flag('battery-lift')) notes.push('Noodle Court · The lift ran on battery power. You cranked the theatre lights by hand.');
  if (g.log.flag('battery-theatre')) notes.push('Noodle Court · Theatre lights restored. You released the evacuation lift by hand.');
  if (g.log.flag('trolley-breach')) notes.push('Eighteen Steps · The freight trolley went straight through the shields.');
  if (g.log.flag('steps-fire-bucket')) notes.push('Long Landing · You stood in the bucket line and saved the stairs.');
  if (g.log.flag('steps-fire-glide')) notes.push('Bridge House · You glided in and got the tenant out.');
  if (g.log.flag('thread-seen')) notes.push(g.log.flag('thread-grip') ? 'Red Thread · Braided grip recovered.' : 'Red Thread · Follow the sightings. Cut the line as it glints.');
  if (g.log.flag('ladder')) notes.push('Pigeon Roofs · Ladder open from the goods yard.');
  if (g.log.flag('switch-clean')) notes.push('Clean crossing · Breaker stripe earned.');
  notes.push(...c.finds.survey,...c.finds.visits.souvenirs);
  if (g.log.flag('tea-room')) notes.push('The Second Latch · A quiet pot of tea behind the yard.');
  else if (g.log.flag('green-key')) notes.push('A brass key · Try the second latch behind the goods yard.');
  else if (g.log.flag('tea-hint')) notes.push('Locked storeroom · Look for the green cord at Seven’s tea hatch.');
  const sightings = c.hunts.reports.map(r => '<li><h4>' + r.name + '</h4><p>' + r.counter + '</p><small>' +
    r.sightings.join(' · ') + (r.rewarded ? ' · Reward claimed' : '') + '</small></li>');
  if (g.log.flag('station-footbridge')) notes.push('Tower Yard · The service bridge beside the platform is open.');
  if (g.save.station?.dispatchBest && !c.challenges.best('station')) notes.push('Parcel dispatch · ' + g.save.station.dispatchBest + '/3 crates loaded on your best run.');
  if (g.log.flag('kite-spool')) notes.push('Goldfish Landing · Ho’s silk is on your hook.');
  const print = c.kite.print;
  const saved = signals.saved;
  const records = c.challenges.records.map((r) => `<li><h4>${r.name}</h4><p>${r.best.toFixed(2)} seconds · ${r.reward.name} earned</p></li>`);
  const title = `Inspection tapes · ${saved.length}/${RECEIVERS.length}`;
  const tapes = saved.map((r) => `<li><h4>${r.title}</h4><p>${r.clue}</p><small>${r.place} · ${MHZ(r.frequency)} MHz</small><button data-tape="${r.district}">Listen</button></li>`);
  if (g.log.flag('radio-families')) tapes.push('<li><h4>Occupied</h4><p>Six streets speaking through the train aerial.</p><button data-tape="train">Listen</button></li>');
  else if (saved.length === RECEIVERS.length) tapes.push('<li><h4>One last connection</h4><p>Find the aerial by the last seat in carriage three while the train is moving.</p></li>');
  return `${job ? `<section class="now"><h3>Work board</h3><ul><li><h4>${job.contract.title}</h4><p>${job.text}</p><small>${job.contract.coins} coins · ${job.contract.route}</small></li></ul></section>` : ''}
    ${print ? `<section class="train-print"><h3>Siu’s Roof · Exposure ${g.save.kite?.photos}</h3><a href="${print}" download="nine-dragon-train.jpg"><img alt="Your photograph of the monorail" src="${print}"><span>Save photograph ↓</span></a></section>` : ''}
    ${sightings.length ? `<section class="been"><h3>Rare sightings</h3><ul>${sightings.join('')}</ul></section>` : ''}
    ${notes.length ? `<section class="been"><h3>Around the city</h3><ul>${notes.map((n) => '<li><p>' + n + '</p></li>').join('')}</ul></section>` : ''}
    ${records.length ? `<section class="been"><h3>Personal bests</h3><ul>${records.join('')}</ul></section>` : ''}
    ${tapes.length ? `<section class="been tapes"><h3>${title}</h3><ul>${tapes.join('')}</ul></section>` : ''}`;
}
export function replay(c: Chapter, which: string): void {
  if (which === 'train') c.signals.join();
  else { const r = c.signals.saved.find((r) => r.district === which); if (r) c.signals.hear(r); }
}
