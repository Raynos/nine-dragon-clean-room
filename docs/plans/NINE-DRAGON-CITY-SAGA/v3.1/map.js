// All numbers come from the offline survey. A selected map square is a
// research lead. Playing its approaches and checking images comes later.
(() => {
  const $ = id => document.getElementById(id);
  if (!window.cityMap) {
    $('error').textContent = 'Open map.html and map-data.js from the same folder.';
    return;
  }
  const { city, owners, blocks, levels, stops, unused, ways, cards, roads } = window.cityMap;
  const names = owners.map(name => name ? name.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ') : 'Outside the 24');
  names[owners.indexOf('dragon-gate')] = 'Dragon Gate Square';
  const short = n => n.toLocaleString('en-US', { maximumFractionDigits: 3 });
  const fmt = n => String(n).padStart(2, '0');
  const pos = i => [i % 25, Math.floor(i / 625), Math.floor(i / 25) % 25];
  const id = i => pos(i).map((v, k) => 'xyz'[k] + fmt(v)).join('-');
  const clamp = n => Math.max(0, Math.min(24, n));
  const index = (x, y, z) => x + 25 * z + 625 * y;
  const point = r => r.map(n => short(n)).join(', ');
  const mid = m => [m % 500 - 249.5, Math.floor(m / 250000) + .5, Math.floor(m / 500) % 500 - 249.5];
  const mark = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const cells = Array.from({ length: 15625 }, () => ({ parts: [], floors: [] }));
  for (const r of blocks) cells[r[0]].parts.push(r);
  for (const r of levels) cells[r[0]].floors.push(r);
  const gaps = levels.filter(r => r[3]).sort((a, b) => b[3] - a[3]);
  const forOwner = (items, who) => items.filter(r => who === -1 || r[1] === who);
  let at = gaps[0][0], chosen = 0, entry = null, nextIndex = 0;
  const owner = () => Number($('owner').value);
  const lens = () => Number($('lens').value);
  const match = rows => forOwner(rows, owner());
  const selected = () => Array.from(cells[at].parts).filter(r => owner() < 0 || r[1] === owner());
  const ordered = (i, who) => forOwner(cells[i].floors, who).sort((a, b) => b[3] - a[3] || b[2] - a[2]);
  const value = new Float64Array(cells.length);
  const ranked = stops.slice().sort((a, b) => (a[3] === 0) - (b[3] === 0) || b[4] - a[4]);
  const seen = new Map();
  for (const k of [...owners.keys()].sort((a, b) => !a ? -1 : !b ? 1 : names[a].localeCompare(names[b]))) {
    $('owner').add(new Option(names[k], k));
  }
  const list = $('places');
  for (const [name, , c, bank, count] of ranked) {
    const b = mark('button');
    b.append(mark('span', bank ? names[bank] : 'Exterior ' + name.slice(6)), mark('b', short(count * .25) + ' m²'));
    b.onclick = () => {
      $('owner').value = bank;
      $('lens').value = 3;
      $('all').checked = false;
      nextIndex = 0;
      jump(c, null, true);
    };
    list.append(b);
    seen.set(name, b);
  }
  function fill() {
    const v = lens(), bank = owner();
    $('scope').textContent = (bank < 0 ? 'Whole city' : names[bank]) + ' · ' +
      short(match(levels).length) + ' floor sections · ' + short(match(blocks).length) + ' volume slices';
    value.fill(0);
    for (const r of (v < 4 ? levels : blocks)) {
      if (bank >= 0 && r[1] !== bank) continue;
      value[r[0]] += v < 4 ? r[v] * .25 : v === 6 ? r[2] - r[3] : r[v - 1];
    }
  }
  const palette = [[36, 56, 61], [65, 139, 142], [238, 211, 137], [243, 116, 74]];
  function colour(v, max) {
    if (!v || max === 0) return '#16272d';
    const a = Math.sqrt(v / max) * 3, lo = Math.min(2, Math.floor(a));
    return 'rgb(' + palette[lo].map((n, i) => Math.round(n + (a - lo) * (palette[lo + 1][i] - n))).join(',') + ')';
  }
  function chart(canvas, values, col, row, high, side) {
    const g = canvas.getContext('2d'), w = canvas.width / 25, h = canvas.height / 25;
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (let j = 0; j < 25; j++) for (let i = 0; i < 25; i++) {
      g.fillStyle = colour(values[i + j * 25], high);
      g.fillRect(i * w + 1, j * h + 1, w - 2, h - 2);
    }
    g.strokeStyle = 'rgba(255,239,188,.36)';
    g.lineWidth = 1.5;
    for (let k = 5; k < 25; k += 5) {
      g.beginPath();
      g.moveTo(k * w, 0); g.lineTo(k * w, canvas.height);
      g.moveTo(0, k * h); g.lineTo(canvas.width, k * h); g.stroke();
    }
    g.fillStyle = 'rgba(255,238,191,.10)';
    g.fillRect(0, row * h, canvas.width, h);
    g.fillRect(col * w, 0, w, canvas.height);
    for (const [width, shade] of [[side ? 8 : 10, '#08161a'], [side ? 4 : 5, '#ffe698']]) {
      g.lineWidth = width;
      g.strokeStyle = shade;
      g.strokeRect(col * w + 1.5, row * h + 1.5, w - 3, h - 3);
    }
  }
  function paint() {
    const [x, y, z] = pos(at), sum = $('all').checked;
    const top = value.slice(y * 625, (y + 1) * 625), side = new Float64Array(625);
    for (let k = 0; k < 25; k++) {
      if (sum && k !== y) for (let j = 0; j < 625; j++) top[j] += value[k * 625 + j];
      for (let i = 0; i < 25; i++) side[(24 - k) * 25 + i] = value[index(i, k, z)];
    }
    const high = Math.max(...top, ...side);
    chart($('plan'), top, x, z, high, false);
    chart($('side'), side, x, 24 - y, high, true);
    $('max').textContent = short(high) + (lens() < 4 ? ' m²' : ' m³');
    $('range').textContent = sum ? 'All heights' : 'At selected height';
    $('y').textContent = (20 * y) + '–' + (20 * y + 20) + ' m';
    $('height').value = y;
  }
  const totals = (items, k) => items.reduce((acc, r) => acc + r[k], 0);
  function brief() {
    const places = selected(), here = ordered(at, owner());
    const [x, , z] = pos(at);
    $('code').textContent = id(at);
    $('title').textContent = places.length ? places.map(r => names[r[1]]).join(' · ') : 'Outside this selection';
    const bounds = n => (20 * n - 250) + ' to ' + (20 * n - 230);
    $('readout').textContent = 'X ' + bounds(x) + '   /   Z ' + bounds(z) + '   /   Y ' + $('y').textContent;
    const stats = $('stats');
    stats.replaceChildren();
    for (const [value, label] of [[totals(here, 3) / 4, 'm² beyond streets'], [totals(here, 2) / 4, 'm² linked floor'], [totals(places, 3), 'm³ connected']]) {
      const d = mark('div');
      d.append(mark('b', short(value)), label);
      stats.append(d);
    }
    const select = $('floor');
    select.replaceChildren();
    entry = [...here, ...places];
    if (chosen >= entry.length || chosen < 0) chosen = 0;
    $('count').textContent = here.length + (here.length === 1 ? ' floor' : ' floors');
    for (const [i, r] of entry.entries()) {
      const title = r.length === 6 ? 'Volume · ' + names[r[1]] : (i + 1) + ' · ' + short(r[6]) + (r[7] > r[6] ? '–' + short(r[7]) : '') + ' m · ' + short(r[2]/4) + ' m² · ' + names[r[1]];
      select.add(new Option(title, i));
    }
    select.disabled = !entry.length;
    if (entry.length) select.value = chosen;
    const box = $('address'), r = entry[chosen];
    box.replaceChildren();
    if (!r) {
      box.append(mark('p', 'No part of this cell belongs to that area. Change to Whole city to inspect here.'));
    } else if (r.length === 6) {
      box.append(mark('p', short(r[2]) + ' m³ assigned here. Of that, ' + short(r[3]) + ' m³ in connected channels and ' + short(r[4]) + ' m³ in the descent estimate.'));
      if (r[5] >= 0) box.append(mark('span', 'Air centre   ' + point(mid(r[5])), 'coord'));
      else box.append(mark('p', 'No connected centre owned here. Check the skin, apertures and neighbouring cameras.'));
      box.append(mark('p', 'Look up and down through the section. Trace each visible surface to a layer or a flight.'));
    } else {
      box.append(mark('span', (r[3] ? 'Gap   ' : 'Street   ') + point(r.slice(8, 11)), 'coord'));
      if (r.length === 14) box.append(mark('span', 'Street   ' + point(r.slice(11)), 'coord'));
      box.append(mark('p', short(r[3]) + ' of ' + short(r[2]) + ' samples beyond street bounds. From marks on foot ' + short(r[4]) + '. Back to a mark ' + short(r[5]) + '.'));
      box.append(mark('p', r[5] < r[2] ? 'Check the way back first. Try a descent, a line and a missed landing.' : 'Enter from both ends. Turn around under the nearest light. Check the same joint from above and below.'));
    }
    if (r && r.length > 6 && !r[1]) {
      const rank = here.filter(v => !v[1]).indexOf(r);
      const routes = roads[id(at) + '/' + rank];
      box.append(mark('h3', 'Nearest territories by two-way steps'));
      for (const [area, m, via, end] of routes) {
        const entrance = names[owners.indexOf(area)];
        const where = via.map(v => names[owners.indexOf(v)]).join(' / ');
        box.append(mark('p', entrance + ' · ' + m + ' m' + (where ? ' via ' + where : '')), mark('span', point(end), 'coord'));
      }
      if (routes.length < 2) box.append(mark('p', routes.length ? 'One walking connection. Check the far end.' : 'No walking connection. Verify lift, hook, glide, drop or isolation.'));
    }
    if (unused[at]) box.append(mark('small', short(unused[at]) + ' additional floor samples in this cell have no approach in the combined graph. Check them separately.'));
    for (const [name, , c, k] of ranked) seen.get(name).setAttribute('aria-current', String(at === c && (owner() < 0 || k === owner())));
    const p = $('thumb');
    p.replaceChildren();
    const lead = ranked.find(q => q[2] === at && (owner() < 0 || q[3] === owner()));
    if (lead) {
      const [name, , , bank] = lead;
      const img = mark('img'), a = mark('a', 'Read the art brief ↗');
      img.alt = 'Staged comparison in ' + names[bank];
      img.src = 'field/gap-' + name + '-d.jpg';
      a.href = (bank ? 'DISTRICTS' : 'CROSSINGS') + '.md#' + name;
      p.append(img, mark('p', 'Staged camera for this cell. Confirm from the selected level in play.'), a);
    }
    const link = '#' + id(at) + '/' + owner() + '/' + chosen + '/' + lens() + '/' + Number($('all').checked);
    $('permalink').href = link;
    if (location.hash !== link) history.replaceState(null, '', link);
  }
  function jump(i, row, refresh = false) {
    at = i;
    $('error').textContent = '';
    chosen = 0;
    if (refresh) fill();
    if (row) chosen = ordered(i, owner()).indexOf(row);
    paint();
    brief();
  }
  function pickGap(reset = false) {
    const available = match(gaps);
    if (available.length) {
      if (reset) nextIndex = 0;
      else {
        const index = available.indexOf(entry[chosen]);
        nextIndex = (index + 1) % available.length;
      }
      const r = available[nextIndex];
      jump(r[0], r, true);
    } else {
      const row = match(levels).sort((a, b) => b[2] - a[2])[0] ?? match(blocks)[0];
      if (row) jump(row[0], null, true);
      $('error').textContent = 'No mapped floor gaps in this area. Inspect the rest of the visible surfaces.';
    }
  }
  function parse(s) {
    const m = /^x(\d{1,2})-y(\d{1,2})-z(\d{1,2})$/i.exec(s);
    if (m) {
      const p = m.slice(1).map(Number);
      return p.every(v => v < 25) ? index(...p) : -1;
    }
    const a = s.replaceAll('−', '-').split(/[,\s]+/);
    if (a.length !== 3 || a.some(v => !v || !Number.isFinite(Number(v)))) return -1;
    const p = a.map((v, i) => Math.floor((Number(v) + (i === 1 ? 0 : 250)) / 20));
    return p.every(v => v >= 0 && v < 25) ? index(...p) : -1;
  }
  function find() {
    const raw = $('find').value.trim(), i = parse(raw);
    if (i < 0) { $('error').textContent = 'Use a cell ID or X, Y, Z within the city.'; return; }
    if (owner() >= 0 && !match(cells[i].parts).length) $('owner').value = -1;
    const [x,y,z] = raw.replaceAll('−','-').split(/[,\s]+/).map(Number);
    const distance = r => Math.min(...[8,11].filter(k => k < r.length)
      .map(k => Math.hypot(r[k] - x, r[k+1] - y, r[k+2] - z)));
    const nearest = Number.isFinite(z) && cells[i].floors.slice().sort((a,b) => distance(a)-distance(b))[0];
    if (nearest && owner() >= 0 && nearest[1] !== owner()) $('owner').value = -1;
    jump(i, nearest || null, true);
  }
  function worksheet(type) {
    const column = type === 'unlinked', floor = type === 'floors';
    const field = column ? ['unlinked_samples'] : floor
      ? ['samples','beyond_streets','from_marks','to_marks','low_y','high_y','x','y','z','other_x','other_y','other_z']
      : ['assigned_m3','connected_m3','descent_m3','centre_x','centre_y','centre_z'];
    const rows = [['cell','owner','map',...field,'review','reviewer','candidate','evidence','city','ways']];
    const add = (i, bank, part, mode, fields) => {
      const link = 'map.html#' + id(i) + '/' + bank + '/' + part + '/' + mode + '/0';
      rows.push([id(i),bank < 0 ? 'whole-cell' : owners[bank] || 'outside',link,...fields,'Open','','','',city,ways]);
    };
    if (column) {
      unused.forEach((n, i) => { if (n) add(i, -1, 0, 2, [n]); });
    } else for (const r of match(floor ? levels : blocks)) {
      const [i,bank] = r, list = ordered(i, bank);
      if (floor) add(i, bank, list.indexOf(r), 3, Array.from({length:12}, (_, j) => r[j+2] ?? ''));
      else add(i, bank, list.length, 4, [...r.slice(2,5), ...(r[5] < 0 ? ['','',''] : mid(r[5]))]);
    }
    return rows.map(row => row.map(v => '"' + String(v).replaceAll('"','""') + '"').join(',')).join('\r\n');
  }
  for (const type of ['floors','volumes','unlinked']) $(type).onclick = () => {
    const text = worksheet(type);
    const url = URL.createObjectURL(new Blob(['\uFEFF',text], {type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url;
    const name = type === 'unlinked' || owner() < 0 ? 'city' : owners[owner()] || 'outside';
    a.download = 'nine-dragon-' + ways.slice(0,8) + '-' + name + '-' + type + '.csv';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  function change(axis, delta) {
    const p = pos(at);
    p[axis] = clamp(p[axis] + delta);
    if (axis === 1) $('all').checked = false;
    jump(index(...p));
  }
  for (const k of ['side', 'plan']) {
    const side = k === 'side';
    $(k).onclick = e => {
      const rect = $(k).getBoundingClientRect();
      const x = clamp(Math.floor(25 * (e.clientX - rect.left) / rect.width));
      const j = clamp(Math.floor(25 * (e.clientY - rect.top) / rect.height));
      const [, y, z] = pos(at);
      if (side) $('all').checked = false;
      let nextY = side ? 24 - j : y;
      if ($('all').checked) for (let q = 0; q < 25; q++) {
        if (value[index(x, q, j)] > value[index(x, nextY, j)]) nextY = q;
      }
      jump(index(x, nextY, side ? z : j));
    };
    $(k).onkeydown = e => {
      const keys = { ArrowLeft: [0,-1], ArrowRight: [0,1], ArrowDown: side ? [1,-1] : [2,1], ArrowUp: side ? [1,1] : [2,-1], PageUp: [1,1], PageDown: [1,-1] };
      if (keys[e.key]) { e.preventDefault(); change(...keys[e.key]); }
    };
  }
  $('owner').onchange = () => pickGap(true);
  $('lens').onchange = () => { fill(); paint(); brief(); };
  $('height').oninput = () => change(1, Number($('height').value) - pos(at)[1]);
  $('down').onclick = () => change(1, -1);
  $('up').onclick = () => change(1, 1);
  $('floor').onchange = () => { chosen = Number($('floor').value); brief(); };
  $('all').onchange = () => { paint(); brief(); };
  $('go').onclick = find;
  $('find').onkeydown = e => { if (e.key === 'Enter') find(); };
  $('next').onclick = () => pickGap();
  $('source').textContent = city + ' · ' + cards + ' cards · ' + short(cells.length) + ' cells · ' + short(levels.length) + ' floor sections';
  $('hash').textContent = 'Ways ' + ways;
  function restore() {
    const [key, o, f, v, a] = location.hash.slice(1).split('/');
    const where = parse(key);
    if (where >= 0) at = where;
    $('owner').value = Number.isInteger(+o) && +o >= -1 && +o < names.length ? +o : -1;
    $('lens').value = [2,3,4,5,6].includes(+v) ? +v : 3;
    $('all').checked = a === '1';
    chosen = Number.isInteger(+f) ? +f : 0;
    fill(); paint(); brief();
  }
  window.addEventListener('hashchange', restore);
  restore();
})();
