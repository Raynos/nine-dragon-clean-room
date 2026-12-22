console.log('the game');
if (import.meta.env.VITE_BLAST === '1') void import('./weapon').then((m) => m.arm());
