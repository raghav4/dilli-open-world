// The first thing the page runs. Phones, tablets and small windows get a page that says to use a computer;
// the game itself (src/main.js, the map and the people) is only downloaded where it can be played.
const wide = matchMedia('(min-width: 900px)'), test = new URLSearchParams(location.search).has('test');
// an iPad calls itself a Mac, but no Mac has a touch screen
const touch = matchMedia('(hover: none) and (pointer: coarse)').matches || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const play = () => import('./main.js');

if (test || (!touch && wide.matches)) play();
else {
  const local = /^(localhost|127\.|\[)/.test(location.hostname), url = local ? 'https://raghav4.github.io/dilli-open-world/' : location.origin + location.pathname, page = document.createElement('main'); page.className = 'desk'; document.body.classList.add('small');
  page.innerHTML = `<h1 class="hi" lang="hi">दिल्ली</h1><h2>Use a desktop to play</h2><p>${touch ? 'This game needs a keyboard, a mouse and a bigger screen. Open it on your computer.' : 'Open this page on a computer, or make this window wider and the game will start.'}</p>`;
  if (touch) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = navigator.share ? 'Send the link' : 'Copy the link'; page.append(b);
    b.onclick = async () => {
      try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } }
      catch (e) { if (e.name !== 'AbortError') b.textContent = 'This browser blocked it'; } // closing the share sheet is not a fault
    };
  } else wide.addEventListener('change', () => { page.remove(); document.body.classList.remove('small'); play(); }, { once: true });
  const more = document.createElement('a'); more.href = 'https://github.com/raghav4/dilli-open-world#readme'; more.textContent = 'See what the game looks like'; page.append(more);
  document.getElementById('ui').append(page);
}
