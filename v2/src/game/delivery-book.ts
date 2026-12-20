// The two torn leaves in the Courier’s book. Every mark comes from a
// saved fact, so a replay or an older street save cannot invent a promise.
import type { Chapter } from '../chapter/chapter';
import { DISTRICTS, floorNear } from '../ground/atlas';
import './delivery-book.css';

const tomorrow = `
  <path d="M58 139l58-5m-29 3-6 41m20-23c-13 2-14 25-2 22 10-2 15-23 3-22m13 19 4-21-2 11q17-24 12 8 18-38 12 0l7-5m11-17c-13 1-15 25-2 22 10-3 12-23 3-22m11 19 3-20-1 11q8-18 14-10m0 17 4-20-1 11q6-18 13-10m11-3c-11 2-14 27-1 22 8-3 11-25 2-22m11-1 3 19 12-18 1 18q7-1 13-23m5 18 1 2"/>
  <path d="M106 207l-4 35m-3-33c25-17 38 2 7 12 28-7 22 23-9 20m42-26c-11 2-15 26-2 22 10-3 11-23 3-22m19-17c-3 25-12 48 3 32m-12-16 18-3m-2 22 9-40-6 31q17-28 13-4 0 17 9 6m23-18c-11 3-14 25-2 22 10-2 12-23 3-22m24-16c-13-7-8 18-16 45m-2-26 20-3m13-4q-9 39 9 3l-1 12q0 8 5 2m16-18q-5-4-12 4c-10 10 26 5 6 16l-9 1m24-5 1 2"/>
`;
const bucket = `
  <path d="M235 337q41-14 111-2-37 17-111 2l12 43q40 11 84-2l15-43m-101 37q47 10 89-3m-96-23q60 10 103-1m-84 6 4 29m14-30 1 31m18-31-1 33m21-33-4 31m18-31-6 27"/>
  <path d="M252 301c-7 15 20 24 22 5 0-13-17-14-22-5m12 17 4 19m-3-11-24-7-10-10m34 17 16-8m13-28c-10 4-14 25 4 24 17-1 11-28-4-24m3 24-3 26m-1-17 22-3 10 6m-34-2-12-6m-37-24 40 1-27-11-13 10m38 28 49 58-7 4-5-13"/>
  <path d="M183 379q10 6 19-2t19-1m-80 18q12 4 23-4t19 2m-56-31q22-30 51-3c-12 16-30 15-51 3l-12 9 1-20 11 11m29-12q-10 11 4 20m7-14 1 1m-12-11q-16-13-18 3m67-58q-6-28-26-15m42 22q6-37 26-20m4 120q29-6 46-2t35-3m11-4q8 3 16-1m-157 22 26-4m59 4q35 3 51-3"/>
`;
const noTwice = `
  <path d="M123 318l2-48 27 46 4-48m21 0c-18 5-18 52 0 47 20-4 21-51 0-47m23 42 1 3m-92 13 104-8"/>
  <path stroke-width="4.7" d="M219 385l6-56 24 52 6-62m24 5c-17 4-28 61-1 54 23-4 23-59 1-54m34 44 1 4m-112 25 128-20m-105 24 78-10"/>
`;
const pencil = `<g transform="translate(31 412) rotate(-66)" stroke="#372b20" stroke-width="1">
  <ellipse cx="62" cy="3" rx="65" ry="10" fill="#281900" opacity=".2" stroke="none"/>
  <path fill="#c18e4b" d="M0 0l21-8h99v16H21Z"/><path fill="#a44529" d="M21-8h99v16H22l4-5-4-5Z"/>
  <path fill="#d26940" stroke="none" d="M25-6h94v4H25Z"/><path fill="#783123" stroke="none" d="M25 4h95v4H22Z"/>
  <path fill="#40352b" d="M0 0l7-3v6Z"/><path fill="#aa9f85" d="M108-8h13V8h-13Z"/>
  <path stroke="#e1b27c" stroke-width="2" d="M89-7l-3 4m8-2 2 3m5-3-3 3M90 6l3-4m6 4 2-3"/>
  <path d="M111-7V8m7-15V8"/></g>`;

function tomorrowPage(c: Chapter): string {
  const { log } = c.g, fishing = log.flag('day-fishing'), found = log.flag('day-pencil');
  const alt = 'Shan crossed out tomorrow’s deliveries. “Tomorrow. Both of us.” ' +
    (fishing ? 'He drew the two of you fishing from Seven’s pickle bucket.' : 'Underneath, he wrote NO twice.') +
    (found ? ' His red pencil is tucked in the spine.' : '');
  return `<svg viewBox="0 0 392 482" class="carbon" role="img" aria-label="${alt}">
    <g fill="currentColor" stroke="none">
      <text x="57" y="39" font-size="21" class="han">九龍速遞</text>
      <text x="57" y="59" font-size="10" letter-spacing="2.2">NINE DRAGON COURIERS</text>
      <text x="350" y="48" text-anchor="end" font-size="16" fill="#a34836">№ 04318</text>
      <text x="60" y="94" font-size="11" letter-spacing="2">TIME</text>
      <text x="133" y="94" font-size="11" letter-spacing="2">DELIVER TO</text>
      <text x="305" y="94" font-size="11" letter-spacing="2">FEE</text>
      <text x="203" y="457" text-anchor="middle" font-size="10" letter-spacing="3">留底    /    COURIER’S COPY</text>
    </g>
    <path d="M47 72H353V429H47ZM47 105H353M111 73V429M291 73V429" stroke-width="1.5"/>
    <path d="${Array.from({length:8},(_,i)=>'M47 '+(141+i*36)+'H353').join('')}" opacity=".56" stroke-width=".9"/>
    <g stroke="#4f5146" stroke-width="2.5" opacity=".76">
      <path d="M59 420C148 333 268 221 344 108M343 115Q292 170 268 199M342 417Q208 290 54 110M341 414Q234 309 149 225" stroke-width="1.75"/>
    </g>
    <g stroke="#263941" stroke-width="2.8" transform="rotate(-3 192 231)">${tomorrow}${fishing ? bucket : noTwice}</g>
    ${found ? pencil : ''}
  </svg>`;
}

// If the player has not had the conversation, show today's docket and
// let them see the customer and address without spoiling the handoff.
function todayPage(c: Chapter): string {
  const delivered = c.g.log.flag('shot');
  return `<div class="docket">
    <div><b lang="zh-Hant">九龍速遞</b><span>№ 04317</span></div>
    <div>NINE DRAGON COURIERS</div>
    <dl><dt>Parcel</dt><dd>1 sealed case</dd><dt>Consignee</dt><dd>Qiao</dd>
    <dt>Destination</dt><dd>Noodle house<br>Dragon Gate Square</dd>
    <dt>Carried by</dt><dd>Shan &amp; the Courier</dd></dl>
    <div class="chop">${delivered ? '已簽 · SIGNED' : '急件 · BY HAND'}</div>
  </div>`;
}

export function leaf(c: Chapter): string {
  const seal = c.finds.table.stamped
    ? '<span class="horse-chop" role="img" aria-label="Seven’s red horse seal" title="Seven’s red horse seal"><b lang="zh-Hant">馬</b></span>' : '';
  return `<div class="book-leaf">${c.g.log.flag('day-off') ? tomorrowPage(c) : todayPage(c)}${seal}</div>`;
}

export function bookSheet(c: Chapter): string {
  const { log } = c.g, promised = log.flag('day-off'), fishing = log.flag('day-fishing');
  const memory = promised
    ? `<blockquote>“${fishing ? 'Sorry, Seven. We’ve gone fishing.' : 'No.'}”</blockquote>
       <p>${fishing ? 'We were going to borrow her pickle bucket. She needed it back by lunch.' : 'I said it twice. The second time was easier.'}</p>
       <p>I asked what if it was him knocking.</p>
       <blockquote>“You know my knock.”</blockquote>`
    : '<p>We only need a signature. Qiao has a table by the window.</p>';
  const stub = log.flag('day-pencil') ? `<p>Found his pencil under the table. Teeth marks in the paint.</p>
    <blockquote>“${fishing ? 'We’d have sunk straight to the bottom.' : 'No. Not tomorrow.'}”</blockquote>` : '';
  const towel = log.flag('day-towel') ? '<p>His sister’s light is on. The towel is still there.</p>' : '';
  return `<div class="opened-book">${leaf(c)}
      <article><div class="issue">${promised ? '04318' : '04317'} &nbsp; / &nbsp; Dragon Gate Square</div>
      <h3>${promised ? 'Tomorrow' : 'By hand'}</h3>${memory}${stub}${towel}</article></div>`;
}

export function masthead(c: Chapter): string {
  const g=c.g, street=floorNear(g.hero.pos), level=g.progress.save.level;
  const place=street ? DISTRICTS[street.district] : null;
  return `<div class="ledger-mast"><b lang="zh-Hant">${place?.zh ?? '九龍城'}</b><div>
    <div class="issue">Nine Dragon Couriers &nbsp; / &nbsp; Level ${level}</div>
    <h3>${place?.name ?? 'Nine Dragon City'}</h3></div></div>`;
}
