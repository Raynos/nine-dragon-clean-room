import { answered, calls, exchange, lead, REPLIES, unread } from '../chapter/calls';
import { DISTRICTS, type District } from '../ground/atlas';
import { words } from '../quests/words';
import type { Game } from './game';
import './call-sheet.css';

export const aerial = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
  <path d="M7 3a7 7 0 0 0 0 10m2.6-7.4a3.4 3.4 0 0 0 0 4.8M17 3a7 7 0 0 1 0 10m-2.6-7.4a3.4 3.4 0 0 1 0 4.8M12 8l-4 13m4-13 4 13M10 16h4"/>
  <circle cx="12" cy="8" r="1" fill="currentColor"/>
</svg>`;

export function callSheet(g: Game, district: District) {
  const list = calls(g).map(d => {
    const name = words(exchange(d)[0]).name;
    return `<button data-caller="${d}" aria-pressed="${d === district}">
      ${unread(g,d) ? '<i aria-label="Unread"></i>' : ''}<b>${name}</b><small>${DISTRICTS[d].name}</small></button>`;
  }).join('');
  const incoming = words(exchange(district)[0]);
  const replies = REPLIES.map(r => {
    const [, prompt, response] = exchange(district,r);
    const {path, reason} = lead(g,district,r);
    const route = path ? 'Pin ' + path.site.name + ' · ' + Math.ceil(path.target.left) + ' m' : reason;
    const heard = answered(g,district,r);
    return `<button data-answer="${r}">
      <span>${heard ? 'Replay' : 'Reply'} · ${r === 'radio' ? 'Signal' : 'Work'}</span>
      <b>${words(prompt).text}</b>
      ${heard ? `<q>${words(response).text}</q>` : ''}
      <small>${path ? '↗ ' : ''}${route}</small>
    </button>`;
  }).join('');
  return `<div class="calls"><div class="callers" role="group" aria-label="Neighbourhood calls">${list}</div>
    <article>
      <div class="frequency">${aerial} Local band <span>${DISTRICTS[district].name}</span></div>
      <div class="on-air"><h3>${incoming.name}</h3>
        <button data-answer="listen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7Z"/></svg>Listen</button>
      </div>
      <p>${incoming.text}</p>
      <div class="replies">${replies}</div>
      <div class="dial-note">Replies play on the street. A new pin replaces your walk. Your tracked quest stays the same.</div>
    </article></div>`;
}
