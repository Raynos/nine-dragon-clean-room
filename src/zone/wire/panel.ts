import type { Vec } from '../../core/hook';
import type { Page, Row } from '../../menu/data';
import type { Handle } from '../parts/wire';
import { type Answer, type Line, replies, type Reply } from './line';
import { regulars } from './regulars';
import { districtName, type Duty, greeting, meet, timeLeft } from './shift';
import type { Walker } from './walker';

export interface Desk {
  line: Line;
  hero: Vec;
  yaw: number;
  contacts(): Duty[];
  actor(id: Handle): Walker | undefined;
  keep(): void;
  /** When this is a child of Pause, Back returns to Pause. */
  shut?: () => void;
  shortcut?: string;
}
const finish = (desk: Desk): Row[] => desk.shut ? [{ act: 'Back to the street', do: desk.shut }] : [];
const unpin = (line: Line): Row[] => line.turn ? [{ act: 'Clear the pin', note: line.turn.via, do: () => line.clearTurn() }] : [];
const noLine = (): Page => ({ id:'wire-off', title:'Street Wire', rows: () => [{ text: 'The line is quiet here.' }] });

function reply(desk: Desk, old: Duty, q: Reply | 'solo'): Page {
  const { line, hero, yaw } = desk;
  const d = desk.contacts().find(c => c.id === old.id);
  if (!d || d.key !== old.key) return noLine();
  const answer: Answer = q === 'solo' ? { text:line.solo(d) } : line.answer(d,q,hero,yaw,desk.actor(d.id));
  let said = '';
  return {
    id:'wire-'+q, title:regulars[d.id].name, rows() {
      const rows: Row[] = [{ text:answer.text }];
      if (answer.turn && !said) {
        const point = answer.turn;
        rows.push({ act:'Pin this turn', note:point.via, do() {
          const live = desk.contacts().find(c => c.id === d.id);
          said = line.choose(point,hero,live ?? null) ? 'Pinned on your map. Your tracked job stays selected.' : 'That turn has closed.';
        } });
      }
      if (said) rows.push({ text:said, quiet:true });
      rows.push(...finish(desk), ...unpin(line));
      return rows;
    },
  };
}

export function personPage(desk: Desk, d: Duty, together = false): Page {
  const { id } = d, { line } = desk, who = regulars[id];
  if (together) { meet(line.v,id); desk.keep(); }
  const words = together ? greeting(id,line.file.met[id]) : districtName(d.district)+' · '+(d.event?.name ?? who.shifts[d.side]);
  return {
    id:'wire-'+id, title:who.name, rows() {
      const rows: Row[] = [{ text:words }];
      if (line.caller === id) {
        const next = line.next(d);
        const word = next ? 'Meet at the '+next.name+'.' : line.helping ? 'I have this end.' : 'On my way to '+d.meeting.name+'.';
        rows.push({ text:word, quiet:true });
      }
      for (const [q,text] of replies) rows.push({ go:text, open:() => reply(desk,d,q) });
      if (!d.event) rows.push({ go:'I’ll work alone.', note:who.solo, open:() => reply(desk,d,'solo') });
      const best = line.file.met[id]?.best;
      if (best) rows.push({ text:'Your best time · '+best.toFixed(1)+' s', quiet:true });
      rows.push(...finish(desk));
      return rows;
    },
  };
}

/** Listening, asking for help and placing a pin are three distinct choices. These are local
 *  characters. Neither reading the notice nor opening a conversation transmits anything. */
export function wirePage(desk: Desk, counter?: string): Page {
  const { line, shortcut } = desk, file = line.file;
  return {
    id:'wire', title:'Street Wire', rows() {
      const rows: Row[] = [];
      if (!file.on) {
        rows.push({ text:'These are city characters. Read their notes and ask for a hand, even offline.' });
        if (counter) rows.push({ text:counter+' · Use the dial beside the handset to tune the radio.', quiet:true });
        rows.push({ act:'Join the local line', main:true, do() { line.set(true,false); } });
        rows.push({ text:'Optional. You can still meet everyone in person. No typing or messages to other players.', quiet:true });
      } else {
        const contacts = desk.contacts();
        if (!contacts.length) rows.push({ text:'No one on this stretch yet. Try the radio counter on Hum Street.' });
        for (const d of contacts) {
          const active = d.id === line.caller;
          const place = d.event ? d.event.name+timeLeft(line.v,d.event) : districtName(d.district);
          rows.push({ go:regulars[d.id].name, note: (active ? 'With you · ' : '')+place,
            main:active, open: () => personPage(desk,d) });
        }
        rows.push(...unpin(line));
        rows.push({ act:file.quiet ? 'Show street cues' : 'Keep the line quiet', note:file.quiet ? 'Muted' : 'Mute street notes',
          do:() => line.set(true,!file.quiet) });
        rows.push({ act:'Leave the line', note:'End calls and clear pin', do:() => line.set(false,true) });
      }
      if (line.caller) rows.push({ act:'Release this end', note:regulars[line.caller].name, do:() => line.dismiss() });
      if (shortcut) rows.push({ text:'From the street · '+shortcut+' or Pause → Street Wire', quiet:true });
      rows.push(...finish(desk));
      return rows;
    },
  };
}
