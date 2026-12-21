// Build the street guide from the actual subtitle and take manifest.
// Run this file separately for quick, local previews while editing the page.
import { cpSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import plan from '../docs/v2/city-plan.json' with { type: 'json' };
import { SLICE } from '../docs/v2/stack-plan.slice.mjs';
import { CREDITS } from '../src/credits.ts';
import { survey } from '../src/ui/volume.mjs';
import { STREET_LINES, STREET_VOICES } from '../src/town/lines.ts';

const root = resolve(import.meta.dirname, '..');
const site = join(root, 'site');
const stamps = JSON.parse(readFileSync(join(root, 'src/audio/voices/stamps.json'), 'utf8'));
const chapters = [
  {
    key: 'square', name: 'Dragon Gate Square', zh: '龍門廣場', levels: '1–2',
    study: 'dragon-gate-square/01-covered-road', place: 'The covered road',
    alt: 'A courier on wet paving, with balconies above a noodle shop and a railway suspended overhead.',
    lead: 'Shan knows a shortcut. Take a detour.',
    story: 'The two of you are due at the noodle house. Turn away from the delivery and follow the laundry lines into the Goods Yard. The rack carries riders as easily as it carries shirts. Look back from the roof and see how many streets cross the one you arrived on.',
    return: 'Mei has been painting over eviction marks. Find her missing notices and decide who gets to hear the names. Come back past the board after you make that call.',
    tip: 'Ride the rack to Pigeon Roofs. Kick the ladder down before you leave.',
  }, {
    key: 'station', name: 'Through-Tower Station', zh: '穿樓站', levels: '1–2',
    study: 'through-tower-station/02-train-arrives', place: 'The tower line',
    alt: 'A red and cream train winds through stacked apartment blocks, seen from a kite above the bend.',
    lead: 'A railway runs through the flats.',
    story: 'Watch for the line of lit windows in the apartment wall. When it starts to move, you’ve found your train. You can board, cross between cars and stay on for the ride. Pang has been watching the same carriage for a different reason.',
    return: 'A passenger went missing in the space between three windows. Look under the seat, then decide how to get past the inspector. On another visit, listen for a stalled door motor. If you miss the rescue, check the next platform.',
    tip: 'At parcel dispatch, match both the symbol and the colour. The loading bays move.',
  }, {
    key: 'market', name: 'West Market', zh: '西市', levels: '2–3',
    study: 'west-market/07-goldfish-steps', place: 'The fish stalls',
    alt: 'Luminous turquoise aquariums face each other across a market aisle under the railway.',
    lead: 'Follow the wind above the scales.',
    story: 'The bubbles in the fish tanks tell you when the pumps are running. Stop for a minute to help the stallholders, or follow the kite line overhead. Ho has a set of scales that can lift an entire canopy.',
    return: 'Balance the pans and find the updraft. Open your umbrella in it to reach a roof high over the city. Up there, a second kite has a view of the railway bend. Set the line and wait for the middle carriage.',
    tip: 'Try the scaffold on the way back. The same roof has a second approach.',
  }, {
    key: 'steps', name: 'Eighteen Steps', zh: '十八梯', levels: '3–4',
    study: 'eighteen-steps/01-head-of-stairs', place: 'The head of the stair',
    alt: 'Lanterns and awnings frame a steep run of shops on both sides of a long staircase.',
    lead: 'The downhill route has a brake.',
    story: 'Stand at the head of the stair and pick a landing. A string of shoes leads through a neighbourhood where the freight trolley can get you down a great deal faster than you can walk.',
    return: 'Look for the delivery rings after the descent. Learn the switches without a clock, then ride the timed course. When a fire breaks out, the bucket line and the route above the flames need different kinds of help.',
    tip: 'Take the practice run first. Watch the branch ahead before you pick a line.',
  }, {
    key: 'ward', name: 'Taiping Ward', zh: '太平坊', levels: '4–5',
    study: 'taiping-ward/02-dentist-row', place: 'Dentist Row',
    alt: 'A narrow street of green and white dental signs leads past open clinics.',
    lead: 'Someone is calling from an empty block.',
    story: 'The lit signs bring you to the clinics. Below them, a maintenance diver is picking up voices from a flooded building. Listen for the room around each voice. The echo and floor number help put the recordings back together.',
    return: 'Divert the water to enter the Flood Archive. When the power goes out in the ward, there is enough for the operating theatre or the lift. Whichever you leave dark will need a pair of hands.',
    tip: 'Look beside the handrails for dry stairs. They still work when the water rises.',
  }, {
    key: 'vein', name: 'Dragon Vein', zh: '龍脈', levels: '5–6',
    study: 'dragon-vein/04-warm-row', place: 'Warm Row',
    alt: 'Warm Row beneath a pair of enormous painted steam pipes, with shops and workers at street level.',
    lead: 'A hot pipe leads home.',
    story: 'Follow the pipes past the shops. A family has tapped a return line to keep their rooms warm. You can shut it off or learn the rhythm of the valves and try to keep everyone supplied. The people in the yard remember.',
    return: 'Watch what the steam does to a strip of cloth. The same jet can lift you to a relief wheel. Try the ascent before the last stretch of the delivery, when you’ll have less time to choose where to land.',
    tip: 'After the finale you can stay in the city. Your unfinished jobs and discoveries are still here.',
  },
];
const number = i => String(i + 1).padStart(2, '0');
const escapeHTML = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const keys = new Set(chapters.map(row => row.key));
if (keys.size !== chapters.length) throw new Error('Repeated district in the public field guide');

function article(out, d, i) {
  const study = join(root, 'docs/mockups/day', d.study + '.jpg');
  const image = 'field/' + d.key + '.webp';
  if (!existsSync(join(out, image))) throw Error('Missing gameplay capture ' + image);
  copyFileSync(study, join(out, 'field', d.key + '-study.jpg'));
  const exchange = [0, 1].map(n => {
    const id = `street-${d.key}-before-${n}`, line = STREET_LINES[id], take = id + '.1';
    const file = take + '.' + stamps[take] + '.m4a';
    if (!line || !stamps[take] || !existsSync(join(root, 'voices', file))) throw Error('Unrecorded voice preview ' + id);
    return `<li data-src="play/voices/${file}"><span>${escapeHTML(STREET_VOICES[line.who].name)}</span> ${escapeHTML(line.sub)}</li>`;
  }).join('');
  return `<article class="stop" id="${d.key}" aria-labelledby="${d.key}-title">
    <header class="loc"><span class="n">${number(i)}</span><h3 id="${d.key}-title">${d.name}</h3><span lang="zh-Hant">${d.zh}</span></header>
    <figure>
      <img src="${image}" alt="${escapeHTML(d.alt)}" width="1280" height="756" loading="lazy" decoding="async">
      <figcaption><span><b>In game</b><span> · ${d.place}</span></span><button type="button" class="compare" aria-pressed="false" data-study="field/${d.key}-study.jpg" data-description="Design study for ${d.name}"><svg aria-hidden="true"><use href="#layers"/></svg><span>View concept art</span></button></figcaption>
    </figure>
    <div class="story">
      <div><h4>${d.lead}</h4><p>${d.story}</p><p>${d.return}</p></div>
      <aside><span class="kicker">Field note &nbsp; / &nbsp; ${number(i)}</span><p>${d.tip}</p></aside>
    </div>
    <div class="exchange">
      <button type="button" class="hear" aria-pressed="false" aria-label="Listen in ${d.name}"><svg aria-hidden="true"><use href="#wave"/></svg><span>Listen in</span></button>
      <ol>${exchange}</ol>
      <small aria-live="polite"></small>
    </div>
  </article>`;
}
export function fieldGuide(out, stamp) {
  mkdirSync(out, { recursive: true });
  cpSync(join(site, 'field'), join(out, 'field'), { recursive: true });
  copyFileSync(join(root, 'src/ui/volume.mjs'), join(out, 'field/volume.js'));
  copyFileSync(join(root, 'src/ui/volume.css'), join(out, 'field/volume.css'));
  writeFileSync(join(out, 'field/volume.json'), JSON.stringify(survey(plan.stack, SLICE)));
  for (const photo of ['dispatch.jpg', 'needle.jpg', 'fei.webp', 'channel.webp']) {
    copyFileSync(join(root, 'docs/v2/astra/photos', photo), join(out, 'field', photo));
  }
  copyFileSync(join(site, 'square.jpg'), join(out, 'square.jpg'));
  const page = readFileSync(join(site, 'index.html'), 'utf8');
  for (const tag of ['%BUILD%', '%STOPS%', '%ROUTE%']) if (!page.includes(tag)) throw Error('Missing ' + tag);
  const route = chapters.map((d, i) => `<li><a href="#${d.key}"><span>${number(i)}</span><b>${d.name}</b><small>${d.levels}</small></a></li>`).join('');
  writeFileSync(join(out, 'index.html'), page.replace('%CREDITS%', CREDITS.map(c => escapeHTML(c.text)).join(' · ') + ' · Additional voices by VoxCPM2')
    .replace('%BUILD%', escapeHTML(stamp)).replace('%ROUTE%', route)
    .replace('%STOPS%', chapters.map((d, i) => article(out, d, i)).join('\n')));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  if (!process.argv[2]) throw Error('Usage: node tools/field-guide.mjs <out dir>');
  fieldGuide(resolve(process.argv[2]), 'Preview build');
}
