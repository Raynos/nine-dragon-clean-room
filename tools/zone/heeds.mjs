// Somebody who does what the page asks for in words: for the hand of by-keys.mjs, `eyes(p, say, { ...HANDS.fair, heeds: heeds() })`. Some of the main quest's fights are won by their own rule and by no
// other (Kang's step, Wu's yellow line, Shek's pipe and strap, Lo's bright iron, Sze's rope, the general's first cut), and the page says it: at the button, or as the goal with an arrow. A hand that only cuts and
// answers signs struck Shek's pipe for seven minutes. He reads as slowly as he knows a sign, and half a second more; what he was told once he goes on doing. One for each fight: it remembers.
const KEYS = { attack: 'KeyC', heavy: 'KeyC', parry: 'KeyX', jump: 'Space', grapple: 'KeyQ', dodge: 'ShiftLeft', interact: 'KeyE' };
/** s of reading on top of his delay; after a blow he has stopped he cuts for so long (ms); a heavy one is held so long (ms) */ const READS = 500, OPEN = 1200, HEAVY = 650;
/** `say`: tells each thing the page asks for as it changes, and whom he has before him */
export function heeds(say = () => {}) {
  let word = '', since = 0, last = 0; const told = { waits: false, line: false }; let stopped = -9999, heard = '', lines = 0;
  const asks = (p) => p.evaluate(() => { const one = window.one, w = one.playing, q = w?.prompt ?? w?.offer ?? null, g = one.mmo?.goal, box = [...document.querySelectorAll('.hint-box')].some((e) => !e.hidden && e.getClientRects().length > 0);
    return { text: q?.text ?? '', press: q?.press ?? null, hold: !!q?.hold, box, does: w?.count ?? '', at: g?.at ? [g.at.x, g.at.z] : null }; }).catch(() => null);
  const does = async ({ s, now, p, hold, tap, turn, to, free, REACT }) => {
    const a = await asks(p); if (!a) return false; if (a.text !== word) { word = a.text; since = now; }
    { const n = `${a.text}|${a.does}|${s.men.map((m) => m.n).join()}`; if (n !== heard && lines < 60) { heard = n; lines++; say(`      asked: "${a.text}" ${a.press ?? ''}, to do: "${a.does}"${a.at ? ` ${Math.hypot(a.at[0] - s.x, a.at[1] - s.z).toFixed(1)} m off` : ''}; before him ${s.men.map((m) => `${m.n} ${m.d.toFixed(1)} m`).join(', ') || 'nobody'}; health ${s.hp}`); } } const known = !!word && now - since > REACT + READS, stop = async () => { for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) await hold(k, false); };
    if (known && /^Stand still\. Block|^Let him cut first/.test(word)) told.waits = true; if (known && /Stand still, and strike/.test(word)) told.line = true;
    // (a place to go to, and something to do there: the pipe, the sword that lies there, the yellow line before the handle)
    const line = told.line && /^Up to/.test(word), errand = /^(Cut|Fetch)/.test(a.does ?? '') || line; if (errand && a.at) { const d = Math.hypot(a.at[0] - s.x, a.at[1] - s.z), b = to(s, ...a.at), near = line ? 0.35 : /^Cut/.test(a.does) ? 1.5 : 0.4; if (d > near) { await turn(b); await hold('KeyW', Math.abs(b) < 1); return true; } await stop(); if (now - last > 480) { last = now; await tap('KeyC', 50); } return true; }
    // (she stands behind the live row: he keeps off it, and strikes when she leans out)
    if (told.line) { const f = [...s.men].sort((x, y) => x.d - y.d)[0]; if (f && !s.signs.length) { const b = to(s, f.x, f.z); if (Math.abs(b) > 0.3) await turn(b); await hold('KeyS', f.d < 2.4); await hold('KeyW', f.d > 4.25); if (f.d <= 4.25) { if ((/Stand still/.test(word) || f.d < 3.4) && now - last > 420) { await stop(); last = now; await tap('KeyC', 50); } } return true; } if (f) await stop(); return false; }
    if (!known || !a.press || a.press === 'walk' || /^Let him|^Stand still\. Block|^Let go\. Block|^Keep holding/.test(word)) return false;
    if (a.press === 'grapple') { await free(); await hold('KeyQ', true); for (let i = 0; i < 90; i++) { await p.waitForTimeout(100); const q = await asks(p); if (!q || q.press !== 'grapple') break; } await hold('KeyQ', false); return true; }
    if (now - last < 700) return false; last = now; await stop(); if (a.press === 'heavy') { await hold('KeyC', true); await p.waitForTimeout(HEAVY); await hold('KeyC', false); } else await tap(KEYS[a.press] ?? 'KeyC', 60); return true;
  };
  /** a blow is turned aside, or held off with the blade up until its sign is gone */
  does.stands = async ({ p, hold, see, is, word: sign }) => { const long = is === 'hold' || told.waits || /^Keep holding/.test(word); for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) await hold(k, false); /* (he stops a blow only with his feet still) */ await hold('KeyX', true); if (!long) await p.waitForTimeout(80); else for (let i = 0, gone = 0; i < 40 && gone < (/^Keep/.test(word) ? 12 : 3); i++) { await p.waitForTimeout(40); const s = await see(); gone = s?.signs.some((x) => x.word === sign) ? 0 : gone + 1; } await hold('KeyX', false); stopped = Date.now(); };
  does.cuts = (now) => !told.waits || now - stopped < OPEN; return does;
}
