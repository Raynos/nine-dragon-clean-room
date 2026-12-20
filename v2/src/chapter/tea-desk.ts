import type { AudioEngine } from '../audio/engine';
import { ICONS } from '../ui/icons';
import { addScreen, openScreen } from '../ui/screen';
import { settings } from '../ui/settings';
import type { TeaTable } from './tea-table';
import { seatAtBoard } from './tea-board';
import './tea-desk.css';

export function teaDesk(table: TeaTable, audio: AudioEngine) {
  let press: ReturnType<typeof seatAtBoard> | undefined;
  addScreen({
    id:'xiangqi', name:'Seven’s table', zh:'象棋', icon:ICONS.log,
    open(body) {
      press = seatAtBoard(body, table, {
        sound: cue => audio.play(cue),
        book: () => openScreen('log','book'),
      });
    },
    press: e => press?.(e,settings.keys.interact) ?? false,
    close() { table.leave(); press=undefined; },
  });
}
