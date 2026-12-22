import '../../src/rides/six-page';

// from one ride to the next
const NAMES = { cloud: 'The stage', lift: 'The glass lift', sledge: 'The sledge', wheel: 'The water wheel', cable: 'The cable', weight: 'The counterweight' };
const now = new URLSearchParams(location.search).get('ride') ?? 'cloud', nav = document.getElementById('other')!;
for (const [id, name] of Object.entries(NAMES)) { const a = document.createElement('a'); a.href = `?ride=${id}`; a.textContent = name; if (id === now) a.setAttribute('aria-current', 'page'); nav.append(a); }
