import '../../src/rides/page';

// the other ride of the two
const other = document.querySelector<HTMLAnchorElement>('#other')!;
if (new URLSearchParams(location.search).get('ride') === 'down') { other.href = '?'; other.textContent = 'The ride over the valley'; }
