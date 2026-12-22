// Reads the mission files as a script: every line somebody says, every goal and every sign, with the scene and the row it
// stands on. It changes nothing in them but the wrapping, the stars and the shape of the quotation marks.
//
//   said    a line under > **Name:**          { who, text, han, how, cond }
//   reply   what he may answer, in the same place
//   quoted  words in "marks" in the telling   { text }: a line, or only a word somebody is quoted for
//   han     Chinese in the telling            { han, after }: a sign, or a call in the street
//   street  a line from the street lists      { text, han }
//   goal    the line on the screen            { text, whole }: without `whole`, whatever follows it on the row is there too
//   skip    the line after a skip             { text, whole }

export const plain = (s) => s.replace(/\*+/g, '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
const HAN = /[\u3400-\u9fff]/, HAN_RUN = /[\u3400-\u9fff][\u3400-\u9fff！？。，、：；《》…]*(?:\s[\u3400-\u9fff][\u3400-\u9fff！？。，、：；《》…]*)*/g;
/** words that say how a line reaches him, before the name */
const HOW = { Moving: 'moving', Shout: 'shout', Screen: 'screen', Telephone: 'phone' };

/** "先扣好！ Clip on first!" in its two halves. Chinese on its own has no `text` */
export function halves(raw) {
  const s = plain(raw).replace(/[「」]/g, '');
  if (!/^"?[\u3400-\u9fff]/.test(s)) return { text: s };
  const at = s.search(/[A-Za-z]/), cut = at > 0 && '"\'('.includes(s[at - 1]) ? at - 1 : at;
  return { han: (cut < 0 ? s : s.slice(0, cut)).trim(), text: cut < 0 ? '' : s.slice(cut).trim().replace(/^"(.*)"$/, '$1') };
}

/** the rows of a file as blocks, each on one line: a paragraph, a quoted paragraph, a list item or a row of a table */
function blocks(md) {
  const out = [];
  let now = null, fence = false;
  const shut = () => { if (now) out.push(now); now = null; };
  md.split('\n').forEach((line, i) => {
    const row = i + 1;
    if (line.startsWith('```')) { fence = !fence; shut(); return; }
    if (fence) return;
    const quote = /^>\s?(.*)$/.exec(line), body = quote ? quote[1] : line, head = /^(#+)\s+(.*)$/.exec(line);
    if (head) { shut(); out.push({ kind: 'head', text: plain(head[2]), row }); return; }
    if (!body.trim()) { shut(); return; }
    if (/^\|/.test(body)) {
      shut();
      const cells = body.split('|').slice(1, -1).map((c) => c.trim()), last = out.at(-1);
      if (/^[\s:|-]+$/.test(body)) return;
      // (a row whose first cell is empty is the one above it, wrapped)
      if (last?.kind === 'table' && !cells[0] && last.cells.length === cells.length) last.cells = last.cells.map((c, n) => `${c} ${cells[n]}`.trim());
      else out.push({ kind: 'table', cells, row });
      return;
    }
    const item = !quote && /^\s*(?:[-*]|\d+\.)\s+/.test(body), kind = quote ? 'quote' : 'text';
    if (item || (now && now.kind !== kind && !(now.kind === 'item' && !quote))) shut();
    if (now) now.raw += ` ${body.trim()}`; else now = { kind: item ? 'item' : kind, raw: body.trim(), row };
  });
  shut();
  return out;
}

/** a scene by its name alone: how long a film runs, and in how many shots, changes while it is made */
const sceneOf = (name) => plain(name).replace(/^(?:Step |Cutscene )/, '').replace(/[.,]? (?:(?:one|\d+) (?:shots?|seconds?)\b[^.]*)\.?$/, '').replace(/ \([^)]*\)\.?$/, '').replace(/[\].,:]+$/, '');

const label = (told) => {
  const raw = told.replace(/ \([^)]*\)$/, ''); // "Old Sze (the cord in her hands)"
  const [, first, rest] = /^([A-Z][a-z]+), (.+)$/.exec(raw) ?? [];
  return first in HOW ? { how: HOW[first], who: rest } : { who: raw };
};
/** "*(if he led them off)* You took ...": what is asked first, and then the words. A remark after the words is dropped */
function asked(raw) {
  const m = /^\*?\(([^)]*)\)\*?\s*(.*)$/.exec(raw.trim()), words = m ? m[2] : raw;
  // (after a call that is all Chinese, that is no remark but what it means)
  const last = /^([^A-Za-z]*[\u3400-\u9fff][^A-Za-z]*?)\s*\*\(([^)]*)\)\*\s*$/.exec(words);
  return { ...(m && { cond: plain(m[1]) }), words: last ? `${last[1]} ${last[2]}` : words.replace(/\s*\*\([^)]*\)\*\s*$/, '') };
}

/** @returns {{ id: string, name: string, units: object[] }[]} one for each mission of the file */
export function read(md) {
  const missions = [];
  let m = null, scene = '', street = false, off = false;
  const add = (kind, row, more) => m.units.push({ kind, row, scene, ...more });

  /** marks and Chinese in the telling */
  const loose = (raw, row) => {
    const s = plain(raw).replace(/[「」]/g, '');
    for (const q of s.matchAll(/"([^"]+)"/g)) if (!HAN.test(q[1])) add('quoted', row, { text: q[1].trim() });
    // (a call told in slanted letters, with no marks round it: somebody says that too)
    for (const q of raw.replace(/["“][^"”]*["”]/g, '').matchAll(/(?<!\*)\*([A-Z][^*]{12,}[!?])\*(?!\*)/g)) if (!HAN.test(q[1])) add('quoted', row, { text: plain(q[1]) });
    for (const h of s.matchAll(HAN_RUN)) add('han', row, { han: h[0].trim().replace(/[，、：]$/, ''), after: s.slice(h.index + h[0].length).trim().slice(0, 60) });
  };
  const table = (b) => {
    const [step, time, goal] = b.cells;
    if (/^(?:\d+\. |C\d+$)/.test(step) && /^\d+:\d\d$/.test(time) && goal) { if (goal !== '(none)') add('goal', b.row, { text: plain(goal), whole: true }); return; }
    for (const c of b.cells) loose(c, b.row);
  };
  const quoted = (b) => {
    // two halves on one row: > **"Ren Tao."** / **Kang:** So it is.
    const pair = /^(?:\*\*"(.+?)"\*\*|\*(\(.+?\))\*) \/ \*\*(.+?):\*\*\s*(.*)$/.exec(b.raw);
    if (pair) { add('reply', b.row, { who: 'Tao', text: plain(pair[1] ?? pair[2]) }); add('said', b.row, { who: pair[3], text: plain(pair[4]) }); return; }
    // (> *Work boots.* **Kiu:** ... is heard before she speaks, and > **Choi,** *whispering:* ... says how)
    const [, before, line] = /^(\*[^*]+\*) (\*\*.*)$/.exec(b.raw) ?? [], said = /^\*\*([^*]+?):\*\*\s*(.*)$/.exec((line ?? b.raw).replace(/^\*\*([^*]+),\*\* \*([^*]+):\*/, '**$1:**'));
    if (!said) { loose(b.raw, b.row); return; }
    if (before) loose(before, b.row);
    const { cond, words } = asked(said[2]);
    add('said', b.row, { ...label(said[1]), ...halves(words), ...(cond && { cond }) });
  };
  const inStreet = (b) => {
    const all = b.raw.replace(/^(?:[-*]|\d+\.)\s+/, ''), side = /^\*(?:Before|After)[^*]*:\* (.*)$/.exec(all);
    // (a side story has its street on three rows: *After, up:* "..." / 「...」 *(...)*)
    for (const one of side ? side[1].split(' / ') : [all]) voice(plain(one).replace(/[「」]/g, ''), b);
  };
  const voice = (raw, b) => {
    const two = halves(raw);
    if (two.han) add('street', b.row, { han: two.han, text: two.text.replace(/^\((.*)\)$/, '$1').replace(/ \([A-Z][^)]*\)$/, '') });
    else if (!raw.includes('"')) add('street', b.row, { text: raw });
    // (more than one voice on a row, or one for each way it may have gone)
    else for (const [, text] of raw.matchAll(/"([^"]*)"/g)) add('street', b.row, { text });
  };
  const telling = (b) => {
    let raw = b.raw;
    const marks = /After a skip and Goal:\*{1,2}|\*After a skip:\*|After a skip:\*{1,2}|Skip line:\*|\*If skipped:\*|\*{1,2}Goal:\*{1,2}|\bGoal:\*/g;
    for (const x of [...raw.matchAll(marks)]) {
      const rest = raw.slice(x.index + x[0].length).trim(), marked = /^"([^"]*)"|^\*([^*]+)\*/.exec(rest), whole = !!marked;
      const text = plain(marked ? marked[1] ?? marked[2] : rest);
      if (/skip/i.test(x[0])) add('skip', b.row, { text, whole });
      if (/Goal/.test(x[0])) add('goal', b.row, { text, whole });
      if (marked?.[1]) raw = raw.replace(marked[0], ' '.repeat(marked[0].length));
    }
    loose(raw, b.row);
  };

  for (const b of blocks(md)) {
    if (b.kind === 'head') {
      // a mission, or one of the side stories that are written in full: "The one that hurts: Let Him Sleep"
      const main = /^M(\d+)\. (.*)$/.exec(b.text), side = /^The (?:one\b[^:]*|\w+ one): (.*)$/.exec(b.text);
      if (main || side) { m = { id: main ? `m${main[1]}` : side[1].toLowerCase().replace(/'/g, '').replace(/\W+/g, '-'), name: main ? main[2] : side[1], row: b.row, units: [] }; missions.push(m); off = false; }
      else if (/^(?:For the editor|Read back|The fifteen thrown away)$/.test(b.text)) off = true;
      scene = sceneOf(b.text.replace(/^\d+\. /, ''));
      street = /^(?:In the street|The street|What the street says)$/.test(scene);
      continue;
    }
    if (!m || off) continue;
    if (b.kind === 'table') { table(b); continue; }
    if (b.kind === 'quote') { quoted(b); continue; }
    if (street && b.kind === 'item') { inStreet(b); continue; }
    const held = /^- \*\*\[Held\]\*\* "(.*)"$/.exec(b.raw);
    if (held) { add('reply', b.row, { who: 'Tao', text: held[1] }); continue; }
    // a scene is numbered (1., 6.1., Step 3., C8., A.), or has a short name of its own that ends in a point or a colon
    const named = b.kind === 'text' && !street && /^\*{2}(?:\[)?((?:Step )?(?:\d+(?:\.\d+)?|[A-H]|C\d+)[.,][^*]*|If [^*]*[.:]|(?:[\w',-]+ ?){1,5}[.:])\*\*/.exec(b.raw);
    if (named && !/^(?:What changes|For sharp eyes)\b/.test(named[1])) scene = sceneOf(named[1]);
    telling(b);
  }
  return missions;
}
