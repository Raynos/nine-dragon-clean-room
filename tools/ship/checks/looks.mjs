// The two pages the owner reads: project/looks.json (next/looks/) and project/OWNER.md (next/owner/).
const LOOKS = 'project/looks.json', OWNER = 'project/OWNER.md';
// waiting, yes, no: a question for the owner. try: something to play with. shown: neither.
const STATES = ['waiting', 'yes', 'no', 'try', 'shown'];
const ASKS = ['waiting', 'yes', 'no'];
/** A picture is a file in project/looks/, or one of the painted sheets by its whole path. */
const pathOf = (file) => (file?.startsWith('docs/mockups/both-hands/cast/sheets/') ? file : `project/looks/${file}`);
const FILM = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/releases\/download\/films\/[\w-]+\.mp4$/;
const words = (text) => text.replace(/\]\([^)]*\)/g, ']').match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu)?.length ?? 0;

export function faultsInLooks(looks, hasFile) {
  const wrong = [], seen = new Set();
  for (const look of looks) {
    const say = (what) => wrong.push(`${LOOKS}: ${look.id ?? look.title}: ${what}`);
    if (!/^[a-z]+\d+[a-z]?-[a-z0-9-]+$/.test(look.id ?? '') || seen.has(look.id)) say('needs an id of its own, such as p2-sword.');
    seen.add(look.id);
    if (!look.title || !look.row) say('needs a title and a row.');
    if (!STATES.includes(look.state)) say(`its state is one of ${STATES.join(', ')}.`);
    if (ASKS.includes(look.state) && !/\?$/.test(look.question ?? '')) say('needs one question, ending in a question mark.');
    if (ASKS.includes(look.state) && !/^[0-9a-f]{7,40}$/.test(look.commit ?? '')) say('needs the commit it shows.');
    if (['yes', 'no'].includes(look.state) && !(look.answer && look.changes)) say('an answered look says what was answered and what changes, in your own words.');
    if (look.state === 'try' && !look.link) say('something to try needs a link.');
    if (!look.link && !look.film && !look.pictures?.length) say('needs a link, a film or a picture.');
    if (look.link && !/^(?:\.\.?\/|https:\/\/)/.test(look.link)) say('its link starts with ../ or https://.');
    if (look.film && !FILM.test(look.film)) say('its film is an address from tools/film.mjs.');
    if ((look.pictures?.length ?? 0) > 6) say('shows six pictures at most.');
    for (const picture of look.pictures ?? []) if (!hasFile(pathOf(picture.file))) say(`the picture ${pathOf(picture.file)} is missing.`);
  }
  if (looks.filter((look) => look.state === 'waiting').length > 3) wrong.push(`${LOOKS}: at most three looks may wait for the owner at a time.`);
  return wrong;
}

export function faultsInOwnerPage(text, looks = []) {
  const wrong = [], word = text.match(/[A-Za-z]+/)?.[0].toLowerCase();
  if (!['go', 'pause', 'stop'].includes(word)) wrong.push(`${OWNER}: its first word is go, pause or stop.`);
  const shown = (text.split(/^# .*$/m)[1] ?? '').split(/^## Notes from you/m)[0];
  for (const part of ['What works', 'Open this', 'What is next', 'What went wrong']) {
    if (!shown.includes(`\n## ${part}\n`)) wrong.push(`${OWNER}: the part "${part}" is missing.`);
  }
  // The page adds the names of the looks that wait and of the things to try.
  const names = looks.filter(({ state }) => ['waiting', 'try'].includes(state)).map(({ title }) => title).join(' ');
  const count = words(shown) + words(names);
  if (count >= 150) wrong.push(`${OWNER}: ${count} words, the names of ${LOOKS} counted in. Keep it under 150.`);
  const links = shown.split('## Open this')[1]?.split('\n## ')[0].match(/\]\(/g)?.length ?? 0;
  if (links > 1) wrong.push(`${OWNER}: one link to open, not ${links}.`);
  return wrong;
}

export default function owner(changed, { base, tree, git }) {
  const looks = changed.find(({ path }) => path === LOOKS), page = changed.find(({ path }) => path === OWNER), wrong = [];
  const files = new Set(git(['ls-tree', '-r', '--name-only', tree, '--', 'project/', 'docs/mockups/both-hands/cast/sheets/']).split('\n'));
  if (looks?.to) {
    try { wrong.push(...faultsInLooks(JSON.parse(looks.text), (path) => files.has(path))); } catch (error) { wrong.push(`${LOOKS}: ${error.message}`); }
    if (!page && files.has(OWNER)) wrong.push(`${LOOKS}: a look changed, so bring ${OWNER} up to date and ship both together.`);
  }
  // The owner may write what they like. This is for what helpers write.
  if (page?.to && git(['rev-parse', `${base}:${OWNER}`]) !== page.to.sha) wrong.push(...faultsInOwnerPage(page.text, files.has(LOOKS) ? JSON.parse(git(['show', `${tree}:${LOOKS}`])) : []));
  return wrong;
}
