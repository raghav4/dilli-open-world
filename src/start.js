import { notice, has3d, no3d } from './core/notice.js';

// The first thing the page runs. Phones, tablets and small windows get a page that says to use a computer, and browsers without 3D graphics
// one that says how to turn them on; the game itself (src/main.js, the map and the people) is only downloaded where it can be played.
const wide = matchMedia('(min-width: 900px)'), test = new URLSearchParams(location.search).has('test');
// an iPad calls itself a Mac, but no Mac has a touch screen
const touch = matchMedia('(hover: none) and (pointer: coarse)').matches || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const play = () => has3d() ? import('./main.js') : no3d();

if (test || (!touch && wide.matches)) play();
else {
  const local = /^(localhost|127\.|\[)/.test(location.hostname), url = local ? 'https://raghav4.github.io/dilli-open-world/' : location.origin + location.pathname;
  const page = notice('Use a desktop to play', `<p>${touch ? 'This game needs a keyboard, a mouse and a bigger screen. Open it on your computer.' : 'Open this page on a computer, or make this window wider and the game will start.'}</p>`,
    touch && (navigator.share ? 'Send the link' : 'Copy the link'), async b => {
      try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } }
      catch (e) { if (e.name !== 'AbortError') b.textContent = 'This browser blocked it'; } // closing the share sheet is not a fault
    });
  if (!touch) wide.addEventListener('change', () => { page.remove(); document.body.classList.remove('small'); play(); }, { once: true });
}
