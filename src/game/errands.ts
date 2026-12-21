// A map pin, a followed job and the highlighted quest have separate lifetimes.
// All three remain visible. Clearing a temporary walk reveals the next target.
import type { ContractTarget } from '../chapter/contracts';
import { DISTRICTS } from '../ground/atlas';
import type { Quest } from '../quests/types';
import type { Game } from './game';
import { wages } from './story';

export function earnings(g: Game, q: Quest) {
  const w = wages(q);
  const paid = g.log.save.paidXp?.[q.id];
  // Old saves have no historical catch-up amount. Show the guaranteed
  // minimum there. Never recalculate a past award using today's XP.
  const amount = paid === undefined ? w.xp : w.xp - q.xp + paid;
  const extra = g.chapter && q.main && paid === undefined ? '+' : '';
  return `<small>${amount}${extra} XP, ${w.coins} coin${w.coins === 1 ? '' : 's'}</small>`;
}

export function leftOnJob(g: Game, job: ContractTarget) {
  const c = job.contract;
  if (job.phase === 'return' || c.kind !== 'clear') return '';
  const live = g.fight.dens.of(c.den).filter(f => f.alive).length;
  return live ? live + ' left' : '';
}

export function onTheWay(g: Game) {
  const walk = g.directions.active;
  if (!walk) return '';
  const name = g.directions.work?.contract.title ?? g.log.tracked()?.quest.name;
  return `<div class="journal-walk"><div><span class="issue">Pinned walk · ${Math.ceil(walk.target.left)} m</span>
    <strong>${walk.site.name}</strong>${name ? `<small>Then resume ${name}</small>` : ''}</div>
    <button data-work="clear">Clear pin</button></div>`;
}

export function jobEntry(g: Game) {
  const jobs = g.chapter?.contracts, job = jobs?.current;
  if (!job || !jobs) return '';
  const selected = !!g.directions.work, deferred = jobs.tracked && !selected;
  const c = job.contract, area = DISTRICTS[c.district].name;
  const count = leftOnJob(g,job);
  const button = jobs.tracked
    ? '<button data-work="stop">Stop following</button>'
    : '<button data-work="follow">Follow job</button>';
  const detail = job.phase !== 'return' && job.text !== c.title ? job.text + '. ' : '';
  const route = job.phase === 'return' ? 'Collect payment at the ' + area + ' board.' : c.route;
  const reason = selected && !g.directions.active && g.directions.workReason;
  return `<li class="contract${selected ? ' on' : ''}">
    <span class="issue">${selected ? 'Following · ' : deferred ? 'After the last train · ' : ''}Work board · ${area}</span>
    <h4>${c.title}</h4>
    <p>${detail}${route}</p>
    <small>${c.coins} coins${count ? ' · ' + count : ''}${reason ? ' · ' + reason : ''}</small>
    ${button}</li>`;
}

// Explicit journal choices replace a temporary walk. A completed or
// abandoned job no longer has a selection to toggle.
export function followWork(g: Game, on: boolean) {
  const jobs = g.chapter?.contracts;
  if (!jobs || !jobs.track(on)) return false;
  if (on) g.directions.follow(null);
  return true;
}
