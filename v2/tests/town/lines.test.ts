import { describe, expect, it } from 'vitest';
import { guessLength, line, LINES, spoken, type LineId } from '../../src/audio/voices/lines';
import { PLAN } from '../../src/city/plan';
import { QUEST_LINES } from '../../src/quests/lines';
import { ARRIVING, STATIONS, STREET_LINES, TALK, type StreetLineId } from '../../src/town/lines';

const ids = Object.keys(STREET_LINES) as StreetLineId[];
/** characters that are only written so in Simplified, and that only Cantonese uses */
const SIMPLIFIED = /[们这说让车门东样还听见过来时钱买卖烫层楼双灯笼师总请开关电龙场头问题两边级数]/u;
const CANTONESE = /[唔係嘅啲冇佢咗喺嗰咁噉乜嘢咩嚟嗌瞓攞諗靚嘥噏喎啩㗎]|點解|邊度|今晚黑|收工未/u;

describe('what the street says', () => {
  it('is Mandarin in Traditional characters, translated, short, and not an id of a quest', () => {
    for (const id of ids) {
      const l = STREET_LINES[id], said = spoken(l.text);
      expect(l.text, id).toMatch(/^\[[^\]]+\] /);
      expect(said, id).not.toMatch(SIMPLIFIED);
      expect(said, id).not.toMatch(CANTONESE);
      expect(said, `${id}: half-width marks`).not.toMatch(/[,!?:;a-z]/i);
      expect(l.sub.length, id).toBeLessThanOrEqual(84);
      expect(guessLength(line(id)), id).toBeLessThan(8);
      expect(id in QUEST_LINES, id).toBe(false);
      expect(LINES[id as LineId], id).toBeDefined();
    }
  });
  it('every line is said by somebody somewhere, and no talk has one person answering themselves', () => {
    const used = new Set<string>([ARRIVING, ...Object.values(STATIONS), ...TALK.flatMap((t) => t.say)]);
    expect(ids.filter((i) => !used.has(i))).toEqual([]);
    for (const t of TALK) {
      t.say.slice(1).forEach((id, i) => expect(STREET_LINES[id].who, t.say.join(' ')).not.toBe(STREET_LINES[t.say[i]].who));
      for (const d of t.at ?? []) expect(PLAN.districts.some((k) => k.id === d && k.slice === 1), d).toBe(true);
    }
    for (const s of Object.keys(STATIONS)) expect(PLAN.rides.flatMap((r) => r.stations).some((k) => k.id === s), s).toBe(true);
  });
});
