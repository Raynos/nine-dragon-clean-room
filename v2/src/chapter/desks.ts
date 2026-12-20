import { followWork } from '../game/errands';
import type { AudioEngine } from '../audio/engine';
import { DISTRICTS } from '../ground/atlas';
import { ICONS } from '../ui/icons';
import { addScreen, closeScreen, openScreen, screenOn } from '../ui/screen';
import { settings } from '../ui/settings';
import type { Chapter } from './chapter';
import { postings } from './relay';
import { MHZ } from './receiver';
import './desks.css';
import { teaDesk } from './tea-desk';

const format = (s: number) => Math.floor(s / 60) + 'm ' + (Math.ceil(s) % 60).toString().padStart(2, '0') + 's';
export function openDesk(c: Chapter): void {
  if (screenOn() || c.g.fight.fighting || c.g.framed) return;
  if (c.signals.pending) openScreen('radio');
  else if (c.contracts.board) openScreen('board');
  else if (c.finds.table.pending) openScreen('xiangqi');
}

export function desks(c: Chapter, audio: AudioEngine): void {
  teaDesk(c.finds.table,audio);
  const { signals: air, contracts: jobs } = c;
  let adjust: ((n: number) => void) | undefined;
  function listen(): void {
    if (air.lock()) { audio.play('ui_confirm'); closeScreen(); }
    else audio.play('ui_deny');
  }
  addScreen({
    id: 'radio', name: 'Inspection radio', zh: '收音機', icon: ICONS.log,
    open(body) {
      const set = air.pending;
      if (!set) return;
      body.innerHTML = `<div class="receiver">
        <div class="faceplate"><div class="switch-label"><span>${set.place} ・ FM</span><b lang="zh-Hant">公共廣播</b></div>
        <div class="tuner">
          <div class="wave"><i></i></div>
          <output class="mhz"></output>
          <div class="scale">${[88,92,96,100,104,108].map((n) => `<b>${n}</b>`).join('')}</div>
          <div class="meter" role="meter" aria-label="Signal" aria-valuemin="0" aria-valuemax="5">${'<i></i>'.repeat(5)}</div>
        </div>
        <div class="tuning"><button data-step="-2" aria-label="Down 0.2 MHz">−</button>
          <input type="range" min="880" max="1080" step="2" aria-label="Frequency" value="${air.dial}">
          <button data-step="2" aria-label="Up 0.2 MHz">+</button></div>
        <div class="tuning-note"><span aria-live="polite"></span><button class="record">Record</button></div>
        </div></div>`;
      const dial = body.querySelector<HTMLInputElement>('input')!, bars = body.querySelector<HTMLElement>('.meter')!;
      const record = body.querySelector<HTMLButtonElement>('.record')!;
      function render(sound: boolean): void {
        const n = air.strength, ready = n === 5, label = MHZ(air.dial);
        dial.value = String(air.dial);
        dial.setAttribute('aria-valuetext', label + ' MHz');
        body.querySelector('output')!.textContent = label + ' MHz';
        bars.setAttribute('aria-valuenow', String(n));
        bars.querySelectorAll('i').forEach((el, i) => el.classList.toggle('lit', i < n));
        body.style.setProperty('--reading', ((air.dial - 880) / 2) + '%');
        body.querySelector('.tuning-note span')!.textContent = ready ? '5 / 5   ·   Signal clear' :
          `${n} / 5   ·   Tune ${air.dial < set!.frequency ? 'higher →' : 'lower ←'}`;
        record.disabled = !ready;
        if (sound) audio.play(ready ? 'monorail_chime' : 'ui_tap', { volume: ready ? .4 : .55, pitch: .7 + n * .18, spread: 0 });
      }
      adjust = (n) => { const last = air.dial; air.tune(n); render(last !== air.dial); };
      dial.addEventListener('input', () => adjust?.(dial.valueAsNumber));
      body.querySelectorAll<HTMLElement>('[data-step]').forEach((b) => b.onclick = () => adjust?.(air.dial + Number(b.dataset.step)));
      record.onclick = listen;
      render(false);
      dial.focus({ preventScroll: true });
    },
    press(e) {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        adjust?.(air.dial + (e.code === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 2));
        return true;
      }
      if (e.code === 'Enter' || e.code === settings.keys.interact) { if (!e.repeat) listen(); return true; }
      return false;
    },
    close() { air.pending = null; adjust = undefined; },
  });
  addScreen({
    id: 'board', name: 'Work board', zh: '街坊互助', icon: ICONS.log,
    open(body) {
      const d = jobs.board;
      if (!d) return;
      let confirm = false;
      const bulletins = postings(c.g.log,d);
      const draw = () => {
        const active = jobs.current;
        const pending = active && active.phase === 'return';
        const appointments = jobs.list(d).map((j) => {
          const mine = j.id === active?.contract.id, delay = jobs.cooldown(j.id);
          const label = mine ? 'Taken' : delay ? 'Returns in ' + format(delay) : 'Take job';
          return `<article class="posting${mine ? ' taken' : ''}">
            <div class="switch-label"><span>${j.kind} · ${j.minutes} min</span><b>${j.coins} coins</b></div>
            <h4>${j.title}</h4><p>${j.description}</p><small>${j.route}</small>
            <div class="accept-job"><button data-job="${j.id}" ${delay || active ? 'disabled' : ''}>${label}</button>
              ${delay || active ? '' : `<button data-job="${j.id}" data-act="follow">Take &amp; follow</button>`}</div></article>`;
        }).join('');
        body.innerHTML = `<div class="pinboard"><h3>${DISTRICTS[d].name}</h3>
          ${active ? `<div class="pay"><div><b>${active.contract.title}</b><p>${active.text}</p></div>
            ${pending && active.contract.district === d ? `<button data-act="claim">Collect ${active.contract.coins} coins</button>`
              : confirm ? '<button data-act="abandon">Give up job</button><button data-act="keep">Keep job</button>'
              : `<button data-act="track">${jobs.tracked ? 'Stop following' : 'Follow job'}</button><button data-act="ask">Cancel job</button>`}</div>`
           : '<p class="job-tip">Take one job at a time. Follow it for directions, then return here for payment.</p>'}
          ${bulletins.map((n,i)=>`<aside class="circular"><div><b>${n.title}</b><p>${n.text}</p></div>
            <button data-listen="${i}" aria-label="Listen to ${n.title}">Listen</button></aside>`).join('')}
          <div class="postings">${appointments}</div></div>`;
      };
      draw();
      body.addEventListener('click', (e) => {
        const b = (e.target as Element).closest('button');
        if (!b || b.disabled) return;
        const { act, job } = b.dataset;
        if (b.dataset.listen) {
          const message=bulletins[Number(b.dataset.listen)];
          if (message) { closeScreen(); c.g.recording(message.lines); }
          return;
        }
        if (job && jobs.accept(job)) {
          if (act === 'follow') followWork(c.g,true);
          audio.play('quest_accept');
          closeScreen();
          return;
        }
        if (act === 'track' && followWork(c.g,!jobs.tracked)) { closeScreen(); return; }
        if (act === 'claim' && jobs.claim()) audio.play('cash');
        if (act === 'abandon' && confirm) jobs.abandon();
        confirm = act === 'ask';
        draw();
      });
    },
    close() { jobs.leave(); },
  });
}
