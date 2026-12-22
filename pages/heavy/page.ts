import '../../src/rides/heavy-page';

// from one room to the next
const NAMES = { gate: 'The gate and the steel', pumps: 'The pumps', iron: 'The iron door', storm: 'The storm doors' };
const now = new URLSearchParams(location.search).get('room') ?? 'gate', nav = document.getElementById('other')!;
for (const [id, name] of Object.entries(NAMES)) { const a = document.createElement('a'); a.href = `?room=${id}`; a.textContent = name; if (id === now) a.setAttribute('aria-current', 'page'); nav.append(a); }
