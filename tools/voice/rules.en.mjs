// A guess at how an English word sounds, for words lexicon.en.txt does not have: spelling rules, longest first.
// Right for most plain words; wrong now and then in a vowel, which a mouth mostly forgives. No stress.
const V = 'aeiouy';
/** [letters, what must come before, what must come after, sounds]; ^ is the word's edge */
const R = [
  ['tion', /./, /^s?$/, 'SH AX N'], ['ssion', /./, /^s?$/, 'SH AX N'], ['sion', /[aeiou]$/, /^s?$/, 'ZH AX N'], ['sion', /./, /^s?$/, 'SH AX N'],
  ['ture', /./, /^s?$/, 'CH ER'], ['cious', /./, /^$/, 'SH AX S'], ['tious', /./, /^$/, 'SH AX S'], ['ous', /./, /^$/, 'AX S'], ['ight', /.*/, /.*/, 'AY T'],
  ['ought', /.*/, /.*/, 'AO T'], ['aught', /.*/, /.*/, 'AO T'], ['augh', /.*/, /.*/, 'AE F'], ['ough', /^(thr)$/, /.*/, 'UW'], ['ough', /^(r|t|en)$/, /.*/, 'AH F'], ['ough', /.*/, /.*/, 'OW'],
  ['eigh', /.*/, /.*/, 'EY'], ['igh', /.*/, /.*/, 'AY'], ['able', /./, /^$/, 'AX B AX L'], ['less', /./, /^$/, 'L AX S'], ['ness', /./, /^$/, 'N AX S'], ['ment', /./, /^s?$/, 'M AX N T'], ['ful', /./, /^$/, 'F AX L'],
  ['tch', /.*/, /.*/, 'CH'], ['dge', /.*/, /.*/, 'JH'], ['sch', /.*/, /.*/, 'S K'], ['ing', /[a-z]*[aeiouy][a-z]*$/, /^s?$/, 'IH NG'], ['ph', /.*/, /.*/, 'F'], ['ch', /.*/, /.*/, 'CH'], ['sh', /.*/, /.*/, 'SH'], ['th', /[aeiou]$/, /^(e|er|ing)/, 'DH'], ['th', /.*/, /.*/, 'TH'],
  ['wh', /.*/, /.*/, 'W'], ['wr', /^$/, /.*/, 'R'], ['kn', /^$/, /.*/, 'N'], ['gn', /^$/, /.*/, 'N'], ['gh', /^$/, /.*/, 'G'], ['gh', /.*/, /.*/, ''], ['ck', /.*/, /.*/, 'K'], ['qu', /.*/, /.*/, 'K W'], ['ng', /.*/, /^(s?|ed|ers?)$/, 'NG'], ['ng', /.*/, /^[lru]/, 'NG G'], ['nk', /.*/, /.*/, 'NG K'], ['mb', /.*/, /^(s|ed|ing)?$/, 'M'],
  ['eer', /.*/, /.*/, 'IH R'], ['ear', /.*/, /^[nlt]/, 'ER'], ['ear', /.*/, /.*/, 'IH R'], ['air', /.*/, /.*/, 'EH R'], ['are', /.*/, /^[sd]?$/, 'EH R'], ['oar', /.*/, /.*/, 'AO R'], ['oor', /.*/, /.*/, 'AO R'], ['our', /.*/, /.*/, 'AO R'], ['ore', /.*/, /^[sd]?$/, 'AO R'], ['ire', /.*/, /^[sd]?$/, 'AY ER'], ['ure', /.*/, /^[sd]?$/, 'Y UH R'],
  ['war', /.*/, /.*/, 'W AO R'], ['wor', /.*/, /.*/, 'W ER'], ['ar', /.*/, /^(?![aeiouyr])/, 'AA R'], ['or', /..$/, /^s?$/, 'ER'], ['or', /.*/, /^(?![aeiouy])/, 'AO R'], ['er', /.*/, /^(?![aeiouy])/, 'ER'], ['ir', /.*/, /^(?![aeiouyr])/, 'ER'], ['ur', /.*/, /^(?![aeiouyr])/, 'ER'],
  ['eau', /.*/, /.*/, 'OW'], ['ee', /.*/, /.*/, 'IY'], ['ea', /.*/, /^(d|th|lth|vy|ther)$/, 'EH'], ['ea', /.*/, /.*/, 'IY'], ['ie', /.*/, /^(f|ve|ld|ce)/, 'IY'], ['ie', /^.$/, /^[sd]?$/, 'AY'], ['ie', /.*/, /^[sd]?$/, 'IY'], ['ei', /.*/, /.*/, 'IY'], ['ey', /.*/, /^s?$/, 'IY'], ['ey', /.*/, /.*/, 'EY'], ['eu', /.*/, /.*/, 'Y UW'], ['ew', /[rljch]$/, /.*/, 'UW'], ['ew', /.*/, /.*/, 'Y UW'],
  ['ai', /.*/, /.*/, 'EY'], ['ay', /.*/, /.*/, 'EY'], ['au', /.*/, /.*/, 'AO'], ['aw', /.*/, /.*/, 'AO'], ['all', /.*/, /.*/, 'AO L'], ['alk', /.*/, /.*/, 'AO K'], ['oa', /.*/, /.*/, 'OW'], ['oe', /.*/, /^s?$/, 'OW'], ['ook', /.*/, /.*/, 'UH K'], ['ood', /(g|st|w|h)$/, /.*/, 'UH D'], ['oo', /.*/, /.*/, 'UW'], ['oi', /.*/, /.*/, 'OY'], ['oy', /.*/, /.*/, 'OY'], ['ould', /.*/, /.*/, 'UH D'], ['ound', /.*/, /.*/, 'AW N D'], ['ou', /.*/, /.*/, 'AW'], ['ow', /.*/, /^(n|er|d|l|s)$/, 'AW'], ['ow', /.*/, /.*/, 'OW'], ['old', /.*/, /.*/, 'OW L D'], ['ost', /(m|h|p|gh)$/, /^$/, 'OW S T'], ['ind', /.*/, /^$/, 'AY N D'], ['ild', /.*/, /^$/, 'AY L D'], ['ui', /.*/, /.*/, 'UW'], ['ue', /.*/, /^s?$/, 'UW'],
  ['le', /[bcdfgkpstz]$/, /^s?$/, 'AX L'], ['les', /[bcdfgkptz]$/, /^$/, 'AX L Z'], ['ed', /[td]$/, /^$/, 'AX D'], ['ed', /[pkfxs]$|sh$|ch$/, /^$/, 'T'], ['ed', /[aeiouy].*$/, /^$/, 'D'], ['es', /([sxz]|sh|ch|[cg])$/, /^$/, 'AX Z'], ['es', /[aeiouy].*[a-z]$/, /^$/, 'Z'], ['e', /[aeiouy].*$/, /^$/, ''], ['ely', /.*/, /^$/, 'L IY'],
  ['bb', /.*/, /.*/, 'B'], ['cc', /.*/, /^[eiy]/, 'K S'], ['cc', /.*/, /.*/, 'K'], ['dd', /.*/, /.*/, 'D'], ['ff', /.*/, /.*/, 'F'], ['gg', /.*/, /.*/, 'G'], ['ll', /.*/, /.*/, 'L'], ['mm', /.*/, /.*/, 'M'], ['nn', /.*/, /.*/, 'N'], ['pp', /.*/, /.*/, 'P'], ['rr', /.*/, /.*/, 'R'], ['ss', /.*/, /.*/, 'S'], ['tt', /.*/, /.*/, 'T'], ['zz', /.*/, /.*/, 'Z'],
  ['b', /.*/, /.*/, 'B'], ['c', /.*/, /^[eiy]/, 'S'], ['c', /.*/, /.*/, 'K'], ['d', /.*/, /.*/, 'D'], ['f', /.*/, /.*/, 'F'], ['g', /.*/, /^[eiy](?!t|v|r)/, 'JH'], ['g', /.*/, /.*/, 'G'], ['h', /.*/, /.*/, 'HH'], ['j', /.*/, /.*/, 'JH'], ['k', /.*/, /.*/, 'K'], ['l', /.*/, /.*/, 'L'], ['m', /.*/, /.*/, 'M'], ['n', /.*/, /.*/, 'N'], ['p', /.*/, /.*/, 'P'], ['r', /.*/, /.*/, 'R'],
  ['s', /[pktf]e$/, /^$/, 'S'], ['s', /[aeiouybdglmnrvw]$/, /^$/, 'Z'], ['s', /[aeiou]$/, /^(e|ing|y)/, 'Z'], ['s', /.*/, /.*/, 'S'], ['t', /.*/, /.*/, 'T'], ['v', /.*/, /.*/, 'V'], ['w', /.*/, /.*/, 'W'], ['x', /.*/, /.*/, 'K S'], ['z', /.*/, /.*/, 'Z'],
  ['y', /^$/, /.*/, 'Y'], ['y', /^[^aeiouy]+$/, /^$/, 'AY'], ['y', /.*/, /^$/, 'IY'], ['y', /.*/, /.*/, 'IH'],
];
// a vowel followed by one consonant and a last e (or ing, ed, es, er) says its name
const LONG = { a: 'EY', e: 'IY', i: 'AY', o: 'OW', u: 'UW' }, SHORT = { a: 'AE', e: 'EH', i: 'IH', o: 'AA', u: 'AH' };

export function guess(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  const out = [];
  for (let i = 0; i < w.length;) {
    const before = w.slice(0, i), rule = R.find(([l, b, a]) => w.startsWith(l, i) && b.test(before) && a.test(w.slice(i + l.length)));
    if (rule) { if (rule[3]) out.push(...rule[3].split(' ')); i += rule[0].length; continue; }
    const c = w[i], rest = w.slice(i + 1);
    if (!V.includes(c)) { i++; continue; }
    const long = /^[bcdfgjklmnprstvz](e|es|ed|er|ers|ing)$/.test(rest) || (rest === '' && 'eiou'.includes(c)) || /^[aeiou]/.test(rest);
    // far from the start and not marked long, a vowel goes weak
    const weak = !long && i > 2 && /[aeiouy]/.test(before) && /^[a-z]{1,2}$/.test(rest);
    out.push(weak ? 'AX' : long ? LONG[c] : c === 'a' && rest === '' ? 'AX' : SHORT[c]);
    i++;
  }
  return out;
}
