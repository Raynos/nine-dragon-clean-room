import { CALL_LINES, DAY_OFF_LINES, TRIAL_LINES, CROSSINGS, WORK_LINES, PUMP_LINES, FINAL_LINES, ENGINEER_LINES, HEAT_LINES, HAWK_LINES, RESERVE_LINES, ARCHIVE_LINES, CLINIC_LINES, STAIR_LINES, KITE_LINES, RED_POLE_LINES, STATION_LINES, SIGNAL_LINES, PRICE_LINES, SQUARE_LINES, SQUARE_WORK } from './script.ts';
import type { QuestLine } from '../quests/lines.ts';

export const SCRIPT = { ...SQUARE_LINES, ...SQUARE_WORK, ...PRICE_LINES, ...SIGNAL_LINES, ...STATION_LINES, ...RED_POLE_LINES, ...KITE_LINES, ...STAIR_LINES, ...CLINIC_LINES, ...ARCHIVE_LINES, ...RESERVE_LINES, ...HAWK_LINES, ...HEAT_LINES, ...ENGINEER_LINES, ...FINAL_LINES, ...PUMP_LINES, ...WORK_LINES, ...CROSSINGS, ...TRIAL_LINES, ...DAY_OFF_LINES, ...CALL_LINES };
export type ChapterLine = keyof typeof SCRIPT;
export const CHAPTER_LINES = Object.fromEntries(Object.entries(SCRIPT).map(([id, [who, text]]) => {
  const first = 'dead-drop/en_dd.' + id;
  const through = id.startsWith('radio.') || id.includes('.work-') || id.endsWith('.lap-first') || id.startsWith('chow.vent-') || ['guard.reward', 'guard.relay', 'guard.bypass', 'guard.door', 'guard.lift', 'guard.vent',
    'guard.fan', 'guard.right', 'guard.power', 'guard.retry', 'guard.standby', 'pang.board', 'pang.whistle', 'pang.square',
    'ling.psst', 'ling.tied', 'ling.ways', 'ling.pump', 'ling.pump-two', 'ling.spray', 'pole.bell',
    'pang.hear', 'chow.split', 'ma.air', 'ma.order', 'ma.count', 'pang.ma', 'chow.holding', 'pang.last', 'pang.send', 'mei.escape', 'chow.gates', 'seven.bowls',
    'ling.yard', 'ma.calm', 'hawk.signed', 'ling.copy', 'ling.cover', 'ling.interrupt', 'ling.copied', 'ling.again', 'tenant.gate', 'chow.defend',
    'chow.trace', 'chow.tuned', 'chow.cut', 'chow.surge', 'chow.relieved', 'chow.rerouted',
    'ling.works', 'ling.roster', 'ling.move', 'ling.vent', 'ling.captured', 'ling.tape', 'hawk.live', 'fong.battery', 'fong.manual', 'fong.brake', 'fong.restored', 'fong.miss', 'tenant.archive', 'visor.cancel', 'diver.echo', 'diver.pair', 'diver.crank', 'diver.float', 'diver.light', 'diver.list', 'ling.dentist', 'ling.found', 'fei.cover', 'fei.trolley', 'fei.brake', 'fei.loose', 'fei.ring', 'fei.finish', 'fei.repair', 'fei.fire', 'fei.bucket', 'fei.glide', 'fei.safe', 'fei.miss',
    'pang.passenger', 'pang.window', 'pang.scanner', 'pang.relay', 'pang.jam', 'pang.jam-clear', 'pang.jam-miss',
    'pang.station', 'pang.steps', 'pang.rear', 'pang.ahead', 'pang.safe', 'seven.yard', 'seven.bolt', 'seven.track'].includes(id) ? 'speaker' : who === 'visor' || who === 'hawk' ? 'helmet' : undefined;
  return [id, { who, text, lang: 'en', kind: 'story', through, takes: [first + '__t1', first + '__t2'] } satisfies QuestLine];
})) as unknown as Record<ChapterLine, QuestLine>;
