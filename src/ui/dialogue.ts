// Conversation panel: bottom-anchored ink box with a name plate and cinnabar seal, typewriter text,
// tappable choice rows (1-9 on desktop). Also plays narrator / quest lines (RpgEvent 'dialogue') from a queue.
import './menus.css';
import type { Game } from '../core/game';
import type { DialogueAction, DialogueNode, NpcDef, QuestDef } from '../game/types';
import { type Menus, uiHold } from './menus';
import { esc, extraQuestOffers, rewardParts, typeStep } from './ui-logic';

type Entry =
  | { kind: 'say'; speaker: string; lines: string[]; resolve: () => void }
  | { kind: 'npc'; npc: string; node?: string };

interface Choice {
  text: string;
  /** tree choice / appended quest offer / offer accept / offer later */
  kind: 'tree' | 'offer' | 'accept' | 'later';
  next?: string;
  action?: DialogueAction;
  quest?: QuestDef;
}

interface Cur {
  speaker: string;
  npc: string | null;
  lines: string[];
  li: number;
  choices: Choice[] | null;
  /** the quest being offered (offer node) */
  quest?: QuestDef;
  resolve?: () => void;
}

const CPS = 60;
const CHEV = '<svg class="dlg-next" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8 L12 16 L19 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18"/></svg>';
const ACTION_SEAL: Partial<Record<DialogueAction['type'], string>> = { accept: '任', shop: '商', upgrade: '鐵', travel: '龍', heal: '藥' };

export class Dialogue {
  private game: Game;
  private menus: Menus;
  private el: HTMLElement;
  private panel: HTMLElement;
  private plate: HTMLElement;
  private qEl: HTMLElement;
  private shownEl: HTMLElement;
  private hiddenEl: HTMLElement;
  private rwEl: HTMLElement;
  private nextEl: HTMLElement;
  private chEl: HTMLElement;
  private queue: Entry[] = [];
  private cur: Cur | null = null;
  private visible = false;
  private collecting = false;
  private full = '';
  private shown = 0;
  private shownInt = -1;
  private blipT = 0;
  private choicesUp = false;

  /** true while the conversation panel is on screen */
  get active(): boolean {
    return this.visible;
  }

  constructor(game: Game, menus: Menus) {
    this.game = game;
    this.menus = menus;
    menus.dialogue = this;
    menus.onClose.push(() => this.pump());

    const el = document.createElement('div');
    el.className = 'dlg';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="dlg-panel">
        <div class="dlg-plate"></div>
        <div class="dlg-box">
          <button class="dlg-x" aria-label="Leave conversation">${X}</button>
          <div class="dlg-q"></div>
          <div class="dlg-text"><span></span><span class="h"></span></div>
          <div class="dlg-rw"></div>
          ${CHEV}
        </div>
        <div class="dlg-ch scroll"></div>
      </div>`;
    game.hud.layer.appendChild(el);
    this.el = el;
    const q = (s: string) => el.querySelector(s) as HTMLElement;
    this.panel = q('.dlg-panel'); this.plate = q('.dlg-plate'); this.qEl = q('.dlg-q');
    this.shownEl = q('.dlg-text span'); this.hiddenEl = q('.dlg-text .h');
    this.rwEl = q('.dlg-rw'); this.nextEl = q('.dlg-next'); this.chEl = q('.dlg-ch');

    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      if (!this.cur) return;
      const t = e.target as HTMLElement;
      const c = t.closest('.dlg-c') as HTMLElement | null;
      if (c) { this.choose(Number(c.dataset.i)); return; }
      if (t.closest('.dlg-x')) { this.leave(); return; }
      this.advance();
    });
    window.addEventListener('keydown', (e) => this.key(e));
    game.rpg.on((e) => { if (e.type === 'dialogue') void this.say(e.speaker, e.lines); });
  }

  // ---------------------------------------------------------------- API

  /** Talk to an NPC: dispatches npc_talked first (quests may advance and change the root), then shows the root. */
  talk(npcId: string): void {
    if (this.cur || this.visible) return;
    this.collecting = true;
    try {
      this.game.rpg.dispatch({ type: 'npc_talked', npc: npcId });
    } finally {
      this.collecting = false;
    }
    // lines the dispatch produced (a step completing) were queued above and play first
    this.queue.push({ kind: 'npc', npc: npcId });
    this.pump();
  }

  /** Narrator / quest lines; queued behind whatever is showing. Resolves when dismissed. */
  say(speaker: string, lines: string[]): Promise<void> {
    return new Promise((resolve) => {
      if (!lines.length) { resolve(); return; }
      this.queue.push({ kind: 'say', speaker, lines, resolve });
      if (!this.collecting) this.pump();
    });
  }

  update(dt: number): void {
    if (!this.visible) {
      if (!this.cur && this.queue.length && !this.menus.isOpen && this.game.ready) this.pump();
      return;
    }
    if (this.menus.isOpen || !this.cur) return;
    const inp = this.game.input;
    if (inp.consumeUi('menu')) { this.leave(); return; }
    const adv = inp.consumeUi('interact');
    const adv2 = inp.consumeUi('attack');
    const adv3 = inp.consumeUi('jump');
    if (adv || adv2 || adv3) this.advance();
    if (!this.cur) return;
    // typewriter
    if (this.shown < this.full.length) {
      this.shown = typeStep(this.shown, this.full.length, dt, CPS);
      this.paintText();
      this.blipT -= dt;
      if (this.blipT <= 0) { this.blipT = 0.075; this.game.sfx('dialogue_blip', undefined, 0.35); }
      if (this.shown >= this.full.length) this.lineDone();
    }
  }

  // ---------------------------------------------------------------- flow

  /** start the next queued entry, or close when nothing is left */
  private pump(): void {
    if (this.cur || this.menus.isOpen) return;
    while (this.queue.length) {
      const e = this.queue.shift()!;
      if (e.kind === 'say') { this.begin({ speaker: e.speaker, npc: null, lines: e.lines, li: 0, choices: null, resolve: e.resolve }); return; }
      const rpg = this.game.rpg;
      const node = e.node ? rpg.dialogueNode(e.npc, e.node) : rpg.dialogueRoot(e.npc);
      if (node && this.showNode(e.npc, node, !e.node)) return;
    }
    this.hide();
  }

  /** returns false when the node has nothing to show */
  private showNode(npc: string, node: DialogueNode, root: boolean): boolean {
    const rpg = this.game.rpg;
    let choices: Choice[] | null = node.choices?.length ? node.choices.map((c) => ({ text: c.text, kind: 'tree' as const, next: c.next, action: c.action })) : null;
    if (root) {
      const def = this.npcDef(npc);
      const offers = extraQuestOffers(def, rpg.questsFromNpc(npc).available, (c) => rpg.check(c));
      if (offers.length) {
        const extra = offers.map((q): Choice => ({ text: `Quest: ${q.name}`, kind: 'offer', quest: q }));
        // offers go above the tree's own goodbye
        if (choices) {
          const bye = choices.findIndex((c) => !c.next && !c.action);
          if (bye >= 0) choices.splice(bye, 0, ...extra);
          else choices.push(...extra);
        } else choices = [...extra, { text: 'Goodbye.', kind: 'tree' }];
      }
    }
    if (!node.lines.length && !choices) return false;
    this.begin({ speaker: npc, npc, lines: node.lines, li: 0, choices });
    return true;
  }

  private begin(c: Cur): void {
    this.cur = c;
    this.choicesUp = false;
    this.chEl.innerHTML = '';
    this.paintPlate(c);
    this.panel.classList.toggle('ch', !!c.choices);
    this.el.classList.toggle('narr', c.speaker === 'narrator');
    this.el.querySelector('.dlg-x')!.setAttribute('aria-label', c.npc ? 'Leave conversation' : 'Skip');
    if (c.quest) {
      this.qEl.style.display = '';
      this.qEl.innerHTML = `<span class="seal sm">任</span><b>${esc(c.quest.name)}</b>${c.quest.zh ? `<span class="zh">${esc(c.quest.zh)}</span>` : ''}<span class="chip">Lv ${c.quest.level}</span>`;
      const rw = rewardParts(c.quest.reward, (id) => this.game.rpg.content.items.find((i) => i.id === id)?.name ?? id, this.game.rpg.content.weapons);
      this.rwEl.innerHTML = rw.length ? `Reward <b>${esc(rw.join(' · '))}</b>` : '';
    } else {
      this.qEl.style.display = 'none';
      this.rwEl.innerHTML = '';
    }
    this.rwEl.classList.remove('on');
    if (!this.visible) this.show();
    if (c.lines.length) this.setLine(c.lines[0]);
    else { this.setLine(''); this.lineDone(); }
  }

  private setLine(text: string): void {
    this.full = text;
    this.shown = 0;
    this.shownInt = -1;
    this.blipT = 0;
    this.nextEl.classList.remove('on');
    this.paintText();
  }

  private paintText(): void {
    const n = Math.floor(this.shown);
    if (n === this.shownInt) return;
    this.shownInt = n;
    this.shownEl.textContent = this.full.slice(0, n);
    this.hiddenEl.textContent = this.full.slice(n);
  }

  /** the current line is fully typed */
  private lineDone(): void {
    const c = this.cur;
    if (!c) return;
    const last = c.li >= c.lines.length - 1;
    if (last && c.choices) {
      if (!this.choicesUp) this.paintChoices(c.choices);
      this.rwEl.classList.add('on');
    } else this.nextEl.classList.add('on');
  }

  private advance(): void {
    const c = this.cur;
    if (!c) return;
    if (this.shown < this.full.length) {
      this.shown = this.full.length;
      this.paintText();
      this.lineDone();
      return;
    }
    if (c.li < c.lines.length - 1) {
      c.li++;
      this.game.sfx('ui_tap', undefined, 0.5);
      this.setLine(c.lines[c.li]);
      return;
    }
    if (c.choices) return;
    this.finish();
  }

  /** current entry is over: resolve it and move on */
  private finish(): void {
    const c = this.cur;
    this.cur = null;
    c?.resolve?.();
    this.pump();
  }

  private choose(i: number): void {
    const c = this.cur;
    if (!c || !c.choices || !this.choicesUp) return;
    const ch = c.choices[i];
    if (!ch) return;
    const g = this.game, rpg = g.rpg, npc = c.npc ?? '';
    g.sfx('ui_confirm');
    switch (ch.kind) {
      case 'offer': {
        const q = ch.quest!;
        this.begin({ speaker: npc, npc, lines: [q.summary], li: 0, choices: [{ text: 'Accept the job.', kind: 'accept', quest: q }, { text: 'Not now.', kind: 'later' }], quest: q });
        return;
      }
      case 'accept':
        if (rpg.acceptQuest(ch.quest!.id)) { g.sfx('quest_accept'); g.hud.toast(`接 · ${ch.quest!.name}`, 0xd6ae5c); }
        else g.sfx('ui_deny');
        this.finish();
        return;
      case 'later': {
        const root = rpg.dialogueRoot(npc);
        if (!root || !this.showNode(npc, root, true)) this.finish();
        return;
      }
    }
    // a choice from the npc's own tree
    let opened = false;
    if (ch.action) {
      const a = ch.action;
      rpg.doDialogueAction(npc, a);
      if (a.type === 'accept') { g.sfx('quest_accept'); const q = rpg.content.quests.find((x) => x.id === a.quest); if (q) g.hud.toast(`接 · ${q.name}`, 0xd6ae5c); }
      else if (a.type === 'heal') g.sfx('heal');
      else if (a.type === 'shop') { this.menus.open('shop', a.shop); opened = true; }
      else if (a.type === 'upgrade') { this.menus.open('smith'); opened = true; }
      else if (a.type === 'travel') { this.menus.open('travel'); opened = true; }
    }
    if (opened) {
      // the menu now owns the block; pick the conversation up again when it closes
      this.cur = null;
      if (ch.next) this.queue.unshift({ kind: 'npc', npc, node: ch.next });
      this.hide();
      return;
    }
    if (ch.next) {
      const node = rpg.dialogueNode(npc, ch.next);
      if (node && this.showNode(npc, node, false)) return;
    }
    this.finish();
  }

  /** Esc / the close button: drop the conversation and anything queued behind it */
  private leave(): void {
    const c = this.cur;
    this.cur = null;
    c?.resolve?.();
    for (const e of this.queue) if (e.kind === 'say') e.resolve();
    this.queue = [];
    this.game.sfx('ui_close');
    this.hide();
  }

  private show(): void {
    this.visible = true;
    uiHold(this.game, 'dialogue', true);
    this.el.classList.add('on');
  }

  private hide(): void {
    if (!this.visible) return;
    this.visible = false;
    this.el.classList.remove('on');
    uiHold(this.game, 'dialogue', false);
  }

  // ---------------------------------------------------------------- painting

  private npcDef(id: string): NpcDef | undefined {
    return this.game.rpg.content.npcs.find((n) => n.id === id);
  }

  private paintPlate(c: Cur): void {
    if (c.speaker === 'narrator') { this.plate.innerHTML = ''; return; }
    const npc = this.npcDef(c.speaker);
    const name = npc?.name ?? c.speaker;
    const zh = npc?.zh ?? '';
    const seal = (zh || name).charAt(0).toUpperCase();
    this.plate.innerHTML = `<span class="seal">${esc(seal)}</span><div class="dlg-who"><div class="t"><b>${esc(name)}</b>${zh ? `<span class="zh">${esc(zh)}</span>` : ''}</div>${npc?.title ? `<small>${esc(npc.title)}</small>` : ''}</div>`;
  }

  private paintChoices(list: Choice[]): void {
    this.choicesUp = true;
    this.chEl.innerHTML = list.map((ch, i) => {
      const seal = ch.kind === 'offer' || ch.kind === 'accept' ? '任' : ch.action ? ACTION_SEAL[ch.action.type] : undefined;
      const bye = (ch.kind === 'tree' && !ch.next && !ch.action) || ch.kind === 'later';
      const cls = `dlg-c${bye ? ' bye' : ''}${ch.kind === 'offer' || ch.kind === 'accept' || ch.action?.type === 'accept' ? ' acc' : ''}`;
      return `<button class="${cls}" data-i="${i}" style="--i:${i}"><span class="k">${i < 9 ? i + 1 : ''}</span><span>${esc(ch.text)}</span>${seal ? `<span class="seal sm">${seal}</span>` : ''}</button>`;
    }).join('');
    if (this.game.input.device !== 'touch') (this.chEl.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
  }

  private key(e: KeyboardEvent): void {
    if (!this.visible || this.menus.isOpen || !this.cur) return;
    const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (m && this.choicesUp) { e.preventDefault(); this.choose(Number(m[1]) - 1); return; }
    if ((e.code === 'ArrowDown' || e.code === 'ArrowUp') && this.choicesUp) {
      e.preventDefault();
      const list = [...this.chEl.querySelectorAll<HTMLElement>('.dlg-c')];
      const i = list.indexOf(document.activeElement as HTMLElement);
      const n = i < 0 ? 0 : (i + (e.code === 'ArrowDown' ? 1 : list.length - 1)) % list.length;
      list[n]?.focus();
      return;
    }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      // a focused choice clicks itself; otherwise Enter advances
      if ((document.activeElement as HTMLElement | null)?.classList.contains('dlg-c')) return;
      e.preventDefault();
      this.advance();
    }
  }
}
