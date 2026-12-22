// Holds the mission files against the script as data, line by line, from both sides. A line that is missing, changed or
// added on one side only is wrong. Nothing here knows the story: read.mjs says what is written, and this says where it is.
//
//   talks   story/talks/<mission>/   steps, replies, the line after a skip
//   lines   story/lines/<mission>    what is said and written outside the box
//   quest   story/quests/<mission>   the goals
//   left    tools/script/left-out.json, by mission: words that stand in "marks" or in Chinese in the telling and are
//           nobody's line, each with why. A row that is not needed any more is wrong too
import { plain } from './read.mjs';

/** what is compared: the marks at the ends do not count, the words and everything between them do */
const bare = (s) => plain(s ?? '').replace(/^["'(]+|[\s"').,:;…!?！？。，、]+$/g, '').toLowerCase();
const han = (s) => (s ?? '').replace(/[^\u3400-\u9fff]/g, '');
const exact = (s) => plain(s ?? '');
/** "Kang, up the well" is Kang, and "the thief" is a thief */
const called = (who) => who.split(',')[0].replace(/^(?:the|a|an) /i, '').trim().toLowerCase();
const isHim = (person, who) => { const name = (person?.name ?? '').toLowerCase().replace(/^the /, ''), w = called(who); return name === w || name.endsWith(` ${w}`); };

/** how much two lines have in common, 0 to 1, by the words they share */
export function alike(a, b) {
  const A = bare(a).split(/\W+/).filter(Boolean), B = bare(b).split(/\W+/).filter(Boolean), rest = [...B];
  const both = A.filter((w) => { const i = rest.indexOf(w); if (i >= 0) rest.splice(i, 1); return i >= 0; }).length;
  return A.length + B.length ? (2 * both) / (A.length + B.length) : 0;
}

/** everything that the data says for one mission, flat. `at` is the name to look for */
export function flat({ talks = [], lines, quest }) {
  const out = [];
  for (const t of talks) {
    const put = (kind, at, x, more) => out.push({ kind, at: `${t.id}.${at}`, scene: t.from, text: x.text, han: x.han, ...more });
    const walk = (steps, hangs) => {
      for (const s of steps) {
        if ('who' in s) put('said', s.id, s, { who: s.who, asked: hangs || !!s.if });
        else if ('press' in s) put('deed', s.press, s);
        else if ('choice' in s) for (const r of s.replies) {
          put(r.deed ? 'deed' : 'said', `${s.choice}.${r.id}`, r, { who: 'tao', asked: true });
          walk(r.then ?? [], true);
        }
      }
    };
    walk(t.steps, false);
    if (t.skip) out.push({ kind: 'skip', at: `${t.id} (after a skip)`, scene: t.from, text: t.skip });
  }
  for (const scene of lines?.scenes ?? []) for (const l of scene.lines) {
    if ('note' in l) continue;
    out.push({ kind: l.sign ? 'sign' : l.how === 'street' ? 'street' : 'said', at: `${lines.quest}/${scene.id}.${l.id}`, scene: scene.from, text: l.text, han: l.han, who: l.who, asked: !!(l.if || l.cue) });
  }
  for (const s of quest?.steps ?? []) {
    if (s.text) out.push({ kind: 'goal', at: `${quest.id}.${s.id}`, text: s.text }); // (a step may show nothing)
    for (const o of s.goal?.options ?? []) out.push({ kind: 'deed', at: `${quest.id}.${s.id}.${o.id}`, text: o.text });
  }
  return out;
}

/**
 * @param mission one of read()
 * @param data    { talks, lines, quest }
 * @param rest    { people, left, names, telling }: left is { words: why }, names is NAMES.md and telling the mission's own text
 * @returns {{ wrong: { row?: number, at?: string, why: string, take?: [string, string] }[], held: number }}
 */
export function compare(mission, data, { people, left = {}, names = '', telling = '' }) {
  const wrong = [], items = flat(data), used = new Set(), needed = new Set(), told = bare(telling), known = han(names);
  const sameWords = (u, d) => exact(u.text) === exact(d.text) && han(u.han) === han(d.han);
  // ("No." is said more than once in a mission: the one in the same scene first)
  const take = (fits, scene) => { const all = items.filter((x) => !used.has(x) && fits(x)), d = all.find((x) => x.scene?.includes(scene)) ?? all[0]; if (d) used.add(d); return d; };
  const open = [];
  let held = 0;

  // the lines of the script: each one once, by the right person
  for (const u of mission.units) {
    if (u.kind !== 'said' && u.kind !== 'reply' && u.kind !== 'street') continue;
    held++;
    const fits = (x) => (u.kind === 'street' ? x.kind === 'street' : x.kind === 'said' && isHim(people[x.who], u.who)) && sameWords(u, x);
    const d = take(fits, u.scene);
    if (!d) {
      // (told in one part of the file and given again under "The talk" is one line, not two)
      if (!mission.units.some((v) => v !== u && v.scene !== u.scene && v.kind === u.kind && called(v.who ?? '') === called(u.who ?? '') && sameWords(u, v)) || !items.some(fits)) open.push(u);
      continue;
    }
    if (u.scene && d.scene && !d.scene.includes(u.scene) && !mission.units.some((v) => v !== u && v.kind === u.kind && sameWords(u, v) && d.scene.includes(v.scene))) wrong.push({ row: u.row, at: d.at, why: `it stands under "${u.scene}", and the data says "${d.scene}"`, moved: { from: d.scene, to: u.scene } });
    // ("if he ..." and "the stair is clear" ask something. "Quietly" and "behind them" only say how)
    const only = [u.cond, (u.who ?? '').split(', ')[1]].find((c) => /^(?:only )?(?:if|the stair is) /.test(c ?? ''));
    if (only && !d.asked) wrong.push({ row: u.row, at: d.at, why: `it is only said (${only}), and the data always says it` });
  }
  // goals, and the line after a skip. One may serve several times
  for (const u of mission.units) {
    if (u.kind !== 'goal' && u.kind !== 'skip') continue;
    held++;
    const fits = items.filter((x) => (x.kind === u.kind) && (u.whole ? bare(u.text) === bare(x.text) : bare(u.text).startsWith(bare(x.text))));
    fits.forEach((d) => used.add(d));
    if (!fits.length) open.push(u);
  }
  // a talk whose mission gives no line for after a skip shows the goal
  for (const d of items) if (d.kind === 'skip' && !used.has(d) && mission.units.some((u) => (u.kind === 'goal' || u.kind === 'skip') && bare(u.text).startsWith(bare(d.text)))) used.add(d);
  // words in marks, and Chinese: a line, a sign, a part of one, or left out with a reason
  for (const u of mission.units) {
    if (u.kind !== 'quoted' && u.kind !== 'han') continue;
    held++;
    const words = u.kind === 'han' ? u.han : u.text;
    const fits = items.filter((x) => (u.kind === 'han' ? han(x.han).includes(han(words)) || (x.han && han(words).includes(han(x.han))) : bare(x.text) === bare(words) || (x.kind !== 'goal' && ` ${bare(x.text)} `.includes(` ${bare(words)} `) && words.split(' ').length > 1)));
    fits.forEach((d) => used.add(d));
    if (fits.length) continue;
    if (words in left) needed.add(words); else open.push(u);
  }
  for (const words of Object.keys(left)) if (!needed.has(words)) wrong.push({ why: `left-out.json leaves out "${words}" for no reason: ${mission.units.some((u) => u.text === words || u.han === words) ? 'the data has it' : 'the mission does not say it any more'}` });

  // (a side story has no goals written down: what the screen says then only has to stand somewhere in its telling)
  const goals = mission.units.some((u) => u.kind === 'goal');
  const spare = [];
  for (const d of items) {
    if (d.han && known && !known.includes(han(d.han))) wrong.push({ at: d.at, why: `NAMES.md does not have the Chinese of "${d.han}"` });
    if (used.has(d)) continue;
    // what he does, and a sign in English, only has to stand somewhere in the telling
    if ((d.kind === 'deed' || d.kind === 'sign' || (d.kind === 'goal' && !goals)) && told.includes(bare(d.text))) continue;
    if (d.kind === 'sign' && d.han && known.includes(han(d.han)) && bare(names).includes(bare(d.text))) continue;
    spare.push(d);
  }
  // a line that was changed is on both lists: name it once
  for (const u of open) {
    const said = u.text || u.han, who = u.who ? `${u.who}: ` : '';
    const best = spare.map((d) => ({ d, n: Math.max(alike(said, d.text), u.han && han(u.han) === han(d.han) ? 0.9 : 0) })).filter((x) => x.d.kind !== 'deed').sort((a, b) => b.n - a.n)[0];
    if (best && best.n >= 0.5) {
      spare.splice(spare.indexOf(best.d), 1);
      const same = exact(u.text) === exact(best.d.text);
      wrong.push({ row: u.row, at: best.d.at, why: same ? `the same words, but "${who}${u.han ?? ''}" there and "${best.d.who ?? best.d.kind}: ${best.d.han ?? ''}" here` : `the mission says "${who}${said}", and the data says "${best.d.text}"`,
        ...(!same && u.text && u.kind !== 'goal' && u.kind !== 'skip' && { take: [best.d.text, exact(u.text)] }) });
    } else wrong.push({ row: u.row, why: `the data does not have this ${u.kind === 'han' ? 'sign or call' : u.kind === 'quoted' ? 'line, or left-out.json a reason for it' : u.kind}: "${who}${said}"${u.han && u.text ? ` (${u.han})` : ''}` });
  }
  for (const d of spare) wrong.push({ at: d.at, why: `the mission does not have this ${d.kind}: "${d.text}"` });
  return { wrong, held };
}
