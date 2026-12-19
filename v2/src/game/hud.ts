// The game's words on the screen, plain for now: how you are, what you are doing and which way it is, one thing to
// press, what people say. The facts are at the top and the talk over the thumbs. The fight's own signs (numbers,
// arrows, the sights) are combat/hud.ts.
import * as THREE from 'three/webgpu';
import type { Input } from '../core/input';
import { M } from '../metrics';
import { TOP_LEVEL } from './progress';
import { words } from '../quests/words';
import type { Game } from './game';
import type { Hints } from './hints';

const CSS = `
#game { position: fixed; inset: 0; z-index: 4; pointer-events: none; font: 600 16px/1.3 system-ui, sans-serif; color: #f4efe4; overflow: hidden; }
#game button { font: inherit; color: inherit; background: #0b0d10d8; border: 1px solid #f4efe466; border-radius: 8px; pointer-events: auto; touch-action: manipulation; min-height: 46px; padding: 8px 14px; }
#game .top { position: absolute; left: calc(var(--safe-left) + 12px); top: calc(var(--safe-top) + 10px); width: min(290px, 100vw - 90px); text-shadow: 0 1px 2px #000, 0 0 6px #000a; }
#game .you { display: flex; align-items: center; gap: 8px; font-size: 14px; }
#game .hp { width: 120px; height: 10px; background: #0b0d10b8; border: 1px solid #0b0d10; } #game .hp i { display: block; height: 100%; background: #d8452e; } #game .hp.low i { background: #ff7a5c; }
#game .st { width: 120px; height: 4px; margin: 2px 0 0 0; background: #0b0d10b8; } #game .st i { display: block; height: 100%; background: #d9b45a; }
#game .goal { margin-top: 8px; padding: 7px 10px; background: #0b0d10a8; border-left: 4px solid #ffd257; border-radius: 3px; width: fit-content; text-shadow: none; }
#game .goal b { display: block; font-size: 17px; line-height: 1.2; } #game .goal span { font-size: 14px; color: #ffd257; } #game .goal:empty { display: none; }
#game .goal.new { animation: gnew 1.6s; } @keyframes gnew { 0%, 60% { background: #6b5310; } }
#game .menu { position: absolute; right: calc(var(--safe-right) + 10px); top: calc(var(--safe-top) + 10px); width: 46px; height: 46px; padding: 0; font-size: 18px; }
#game .mark { position: absolute; left: 0; top: 0; width: 0; height: 0; }
#game .mark i { position: absolute; left: -11px; top: -11px; width: 22px; height: 22px; box-sizing: border-box; background: #ffd257; border: 3px solid #16191d; transform: rotate(45deg); }
#game .mark.side i { border-radius: 0 50% 50% 50%; transform: rotate(var(--turn)); }
#game .mark span { position: absolute; top: 16px; transform: translateX(-50%); white-space: nowrap; font-size: 14px; padding: 0 5px; background: #0b0d10b8; border-radius: 3px; }
#game .low { position: absolute; left: 14px; right: 14px; bottom: calc(var(--safe-bottom) + 24px); display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.touch #game .low { bottom: calc(var(--safe-bottom) + 292px); }
body.fighting #game .low { bottom: auto; top: calc(var(--safe-top) + 178px); }
#game .low > :empty { display: none; }
#game .coins { font-size: 14px; color: #ffd257; opacity: 0; transition: opacity .4s; } #game .coins.on { opacity: 1; }
#game .sheet .list { display: grid; gap: 8px; } #game .sheet .list button.on { border: 2px solid #ffd257; } #game .sheet .list small { display: block; font-weight: 500; opacity: .75; }
#game .sheet .how { font-weight: 500; } #game .sheet .how i { display: block; height: 6px; margin-top: 6px; background: #f4efe433; } #game .sheet .how i b { display: block; height: 100%; background: #ffd257; }
#game .hint { padding: 9px 14px; background: #ffd257; color: #16191d; border-radius: 8px; max-width: 330px; }
#game .bark { padding: 6px 12px; background: #0b0d10c8; border-radius: 6px; max-width: 400px; font-weight: 500; } #game .bark b, #game .talk b { display: block; font-size: 13px; color: #ffd257; }
#game .press { min-height: 54px; font-size: 18px; background: #f4efe4; color: #16191d; border: 0; box-shadow: 0 0 0 3px #16191d88; position: relative; overflow: hidden; }
#game .press i { position: absolute; left: 0; bottom: 0; height: 6px; background: #d8452e; } #game .press kbd { font: inherit; border: 2px solid #16191d; border-radius: 5px; padding: 0 7px; margin-right: 8px; }
#game .note { position: absolute; left: 50%; top: 27%; transform: translateX(-50%); width: max-content; max-width: 78%; text-align: center; padding: 8px 16px; background: #0b0d10d0; border-radius: 6px; font-size: 18px; } #game .note:empty { display: none; }
#game .talk { position: absolute; left: 12px; right: 12px; bottom: calc(var(--safe-bottom) + 14px); max-width: 560px; margin: auto; display: none; pointer-events: auto; }
#game .talk.on { display: block; }
#game .said { padding: 14px 16px 12px; background: #0b0d10e8; border-radius: 10px; font-size: 20px; font-weight: 500; min-height: 92px; box-sizing: border-box; } #game .said small { display: block; margin-top: 8px; font-size: 13px; opacity: .7; text-align: right; }
#game .picks { display: grid; gap: 8px; margin-top: 8px; } #game .picks button { min-height: 54px; text-align: left; font-size: 18px; } #game .picks button.on { border: 2px solid #ffd257; } #game .picks:empty { display: none; }
#game .sheet { position: absolute; inset: 0; display: none; flex-direction: column; justify-content: center; gap: 10px; box-sizing: border-box; padding: 24px; background: #0b0d10e0; pointer-events: auto; } #game .sheet.on { display: flex; } #game .sheet > * { width: 100%; max-width: 360px; margin: 0 auto; box-sizing: border-box; } #game .sheet button { min-height: 54px; }
#game .test { position: absolute; left: 50%; bottom: calc(var(--safe-bottom) + 2px); transform: translateX(-50%); padding: 1px 8px; background: #7a1fa2; font-size: 12px; } #game .test:empty { display: none; }
body.talking #touch, body.talking #game .low, body.talking #game .mark, body.talking #game .goal { display: none; }
@media (orientation: landscape) {
  .touch #game .low { bottom: calc(var(--safe-bottom) + 12px); left: calc(var(--safe-left) + 190px); right: calc(var(--safe-right) + 206px); }
  body.fighting #game .low { top: calc(var(--safe-top) + 64px); left: 50%; right: calc(var(--safe-right) + 70px); align-items: flex-end; }
  #game .note { top: 20%; max-width: 44%; } #game .said { min-height: 76px; font-size: 18px; } #game .top { width: 270px; }
  #game .talk.two .picks { grid-template-columns: 1fr 1fr; }
}`;

export class GameHud {
  private readonly root = document.createElement('div');
  private readonly el: Record<'hp' | 'hpFill' | 'st' | 'stFill' | 'lv' | 'goal' | 'mark' | 'markText' | 'hint' | 'bark' | 'press' | 'note' | 'talk' | 'said' | 'picks' | 'sheet' | 'test', HTMLElement>;
  private readonly coins: HTMLElement;
  private last: Record<string, string> = {};
  private readonly v = new THREE.Vector3();
  paused = false;
  /** throws the kept game away and begins again; none in a test */
  again: (() => void) | null = null;

  constructor(private readonly g: Game, private readonly hints: Hints, private readonly camera: THREE.PerspectiveCamera, private readonly input: Input, test = '') {
    document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
    this.root.id = 'game';
    this.root.innerHTML = `<div class="mark"><i></i><span></span></div>
      <div class="top"><div class="you"><span class="lv"></span><div><div class="hp"><i></i></div><div class="st"><i></i></div></div><span class="coins"></span></div><div class="goal"></div></div>
      <div class="test"></div><div class="note"></div>
      <div class="low"><div class="hint"></div><div class="bark"></div><button class="press"></button></div>
      <div class="talk"><div class="said"></div><div class="picks"></div></div>
      <button class="menu" aria-label="Pause">II</button>
      <div class="sheet"><div style="font-size:22px">Paused</div><div class="how"></div><div class="list"></div><button data-do="back">Go on</button><button data-do="out">Get me out of here</button><button data-do="again"></button><div class="why" style="font-weight:500"></div></div>`;
    document.body.append(this.root);
    const $ = (s: string): HTMLElement => this.root.querySelector<HTMLElement>(s)!;
    this.el = { hp: $('.hp'), hpFill: $('.hp i'), st: $('.st'), stFill: $('.st i'), lv: $('.lv'), goal: $('.goal'), mark: $('.mark'), markText: $('.mark span'), hint: $('.hint'), bark: $('.bark'), press: $('.press'), note: $('.note'), talk: $('.talk'), said: $('.said'), picks: $('.picks'), sheet: $('.sheet'), test: $('.test') };
    this.coins = $('.coins');
    this.el.test.textContent = test;
    // the one thing to press: held down as long as the finger is on it
    const press = (down: boolean) => (e: Event) => { e.preventDefault(); this.input.set('interact', down); };
    this.el.press.addEventListener('pointerdown', press(true));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) this.el.press.addEventListener(ev, press(false));
    this.el.said.addEventListener('click', () => g.press());
    $('.menu').addEventListener('click', (e) => { (e.currentTarget as HTMLElement).blur(); this.pause(!this.paused); });
    this.el.sheet.addEventListener('click', (e) => {
      const what = (e.target as HTMLElement).dataset.do, follow = (e.target as HTMLElement).closest<HTMLElement>('[data-quest]')?.dataset.quest;
      if (follow) { g.log.track(follow); this.pause(false); return; }
      if (what === 'back') this.pause(false);
      // (asked twice: it cannot be taken back)
      if (what === 'again') { if (this.sure) this.again?.(); else this.ask(true); } else this.ask(false);
      if (what === 'out') { if (g.getOut()) this.pause(false); else $('.why').textContent = 'Not in the middle of a fight. Wait a few seconds.'; }
    });
    addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.repeat) this.pause(!this.paused); });
  }
  private sure = false;
  private ask(sure: boolean): void {
    const b = this.root.querySelector<HTMLElement>('[data-do=again]')!;
    this.sure = sure;
    b.textContent = sure ? 'Yes, forget this game' : 'Start again from the beginning';
    b.style.display = this.again ? '' : 'none';
    this.root.querySelector('.why')!.textContent = sure ? 'This forgets your level, coins and quests.' : '';
  }
  /** won: seen for a moment beside the health */
  coin(): void { this.coinsTill = this.g.time + 3; }
  private coinsTill = 0;
  /** what the pause shows: how far they are, and every quest that is on, to follow one */
  private facts(): void {
    const { log, progress } = this.g, p = progress.save, first = log.tracked()?.quest.id, on = log.live().filter((l) => l.begun);
    this.root.querySelector('.how')!.innerHTML = `Level ${p.level}, ${p.coins} coin${p.coins === 1 ? '' : 's'}${p.level < TOP_LEVEL ? `<i><b style="width:${Math.round(100 * progress.share)}%"></b></i>` : ''}`;
    this.root.querySelector('.list')!.innerHTML = on.length > 1 ? on.map((l) => `<button data-quest="${l.quest.id}" class="${l.quest.id === first ? 'on' : ''}">${l.quest.name}<small>${l.step.text}</small></button>`).join('') : '';
  }
  pause(on: boolean): void {
    this.ask(false);
    if (on) this.facts();
    this.paused = on; this.input.blocked = on;
    this.el.sheet.classList.toggle('on', on);
    this.root.querySelector('.why')!.textContent = '';
    if (on) document.exitPointerLock?.();
  }
  /** only when it changed */
  private set(k: keyof GameHud['el'], html: string): boolean {
    if (this.last[k] === html) return false;
    this.last[k] = html; this.el[k].innerHTML = html;
    return true;
  }

  draw(): void {
    const { g, el } = this, f = g.fight.fighter, touch = document.body.classList.contains('touch'), box = g.box;
    this.set('lv', `Level ${f.level}`);
    el.hpFill.style.width = `${(100 * f.hp) / f.maxHp}%`;
    el.hp.classList.toggle('low', f.hp < f.maxHp * 0.3);
    const breath = g.fight.hero.stamina / M.staminaMax;
    el.stFill.style.width = `${100 * breath}%`; el.st.style.opacity = breath < 0.99 ? '1' : '0';

    this.coins.classList.toggle('on', g.time < this.coinsTill);
    const coins = `${g.progress.save.coins} coins`;
    if (this.coins.textContent !== coins) this.coins.textContent = coins;

    const t = g.log.tracked(), to = g.target(), way = to && to.left > 4 ? `${Math.round(to.left)} m${Math.abs(to.up) > 3 ? `, ${Math.abs(Math.round(to.up))} m ${to.up > 0 ? 'up' : 'down'}` : ''}` : '';
    if (t && this.last.step !== t.step.text) { this.last.step = t.step.text; el.goal.classList.remove('new'); void el.goal.offsetWidth; el.goal.classList.add('new'); }
    const train = g.trainIn === null ? '' : g.trainIn > 1 ? `Train in ${Math.ceil(g.trainIn)} s` : 'The train is in';
    const goal = t?.step.goal, foes = goal?.do === 'fight' && g.fight.fighting ? g.fight.dens.of(goal.den).filter((x) => x.alive).length : 0;
    const under = foes ? `${foes} left` : g.stopName ? `${g.atStop ? 'This is' : 'Next stop:'} ${g.stopName}` : train || way || t?.quest.name;
    this.set('goal', t ? `<b>${t.step.text}</b><span>${under}</span>` : '');
    this.mark(to);

    document.body.classList.toggle('talking', !!box);
    document.body.classList.toggle('fighting', g.fight.fighting && !box);
    el.talk.classList.toggle('on', !!box);
    if (box) {
      const go = touch ? 'tap' : 'E or Space';
      if (box.now && !box.choices) this.set('said', `<b>${box.now.name}</b>${box.now.text}<small>${go}</small>`);
      const list = box.choices ?? [];
      el.talk.classList.toggle('two', list.length === 2);
      if (this.set('picks', list.map((c, i) => `<button data-i="${i}">${words(c.say).text}</button>`).join(''))) {
        el.picks.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => g.choose(i)));
      }
      el.picks.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === box.pick && !touch));
    } else this.set('picks', '');
    const say = g.saying, hint = this.paused ? null : this.hints.now;
    this.set('bark', say ? `<b>${say.name}</b>${say.text}` : '');
    this.set('hint', hint ? (touch ? hint.touch : hint.keys) : '');
    const p = g.prompt;
    this.set('press', p ? `${touch ? '' : '<kbd>E</kbd>'}${p.hold ? 'Hold: ' : ''}${p.text}<i></i>` : '');
    const held = el.press.querySelector('i');
    if (held) held.style.width = `${100 * (p?.held ?? 0)}%`;
    this.set('note', f.down ? 'Down. You will get up again' : g.note ?? '');
  }

  /** on the thing, or on the edge of the screen it is past; clear of the facts and of the thumbs */
  private mark(to: ReturnType<Game['target']>): void {
    const m = this.el.mark, w = innerWidth, h = innerHeight, tall = w < h;
    if (!to || this.paused || this.g.riding || to.dist < 2.5 || (this.g.fight.fighting && to.dist < 25)) { m.style.display = 'none'; return; }
    const lift = this.g.log.tracked()?.step.goal.do === 'hook' ? 0 : to.go === to.at ? 2.4 : 1.4, v = this.v.set(to.go.x, to.go.y + lift, to.go.z).applyMatrix4(this.camera.matrixWorldInverse), back = v.z > -0.1;
    v.applyMatrix4(this.camera.projectionMatrix);
    let x = back ? (v.x > 0 ? -2 : 2) : v.x, y = back ? 0 : v.y;
    const top = tall ? 0.56 : 0.44, foot = tall ? -0.16 : -0.5, side = 0.86, off = back || Math.abs(x) > side || y > top || y < foot;
    const aim = Math.atan2(-(y - (top + foot) / 2) * h, x * w);
    x = Math.max(-side, Math.min(side, x)); y = Math.max(foot, Math.min(top, y));
    m.style.display = '';
    m.style.transform = `translate(${(((x + 1) / 2) * w).toFixed(1)}px, ${(((1 - y) / 2) * h).toFixed(1)}px)`;
    m.classList.toggle('side', off);
    m.style.setProperty('--turn', `${(aim + (3 * Math.PI) / 4).toFixed(2)}rad`);
    this.set('markText', off ? '' : `${Math.round(Math.max(to.left, 1))} m`);
  }
}
