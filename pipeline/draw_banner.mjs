// Draws docs/banner.svg, the moving picture at the top of the README, from the same street as the loading screen:
// it reads the layers in index.html and the drawings in public/title and packs them into one file with no outside parts.
// Run after pipeline/draw_title.mjs: node pipeline/draw_banner.mjs
import fs from 'node:fs';
const html = fs.readFileSync('index.html', 'utf8'), a = html.indexOf('<div id="scene"'), src = html.slice(a, html.indexOf('<!--/scene-->'));
const TOP = 170, W = 2400, H = 1010, f = v => +(+v).toFixed(2);

// the scene as a tree
const root = { kids: [] }, stack = [root];
for (const [t, close, tag, attrs] of src.matchAll(/<(\/?)(\w+)([^>]*)>/g)) {
  if (close) { stack.pop(); continue; }
  const at = n => attrs.match(new RegExp(n + '="([^"]*)"'))?.[1] || '', st = {}; for (const d of at('style').split(';')) { const i = d.indexOf(':'); if (i > 0) st[d.slice(0, i)] = d.slice(i + 1).replace(/calc\(var\(--u\)\*(-?[\d.]+)\)/, '$1'); }
  const n = { c: at('class').split(' ').filter(Boolean), src: at('src'), st, kids: [] }; stack.at(-1).kids.push(n); if (tag !== 'img') stack.push(n);
}

// each drawing once, as a symbol
const used = new Map(); const symbol = path => { const id = path.split('/').pop().replace('.svg', ''); if (!used.has(id)) { const s = fs.readFileSync('public' + path, 'utf8'), vb = s.match(/viewBox="([^"]*)"/)[1]; used.set(id, `<symbol id="${id}" viewBox="${vb}" preserveAspectRatio="none">${s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>')).replace(/id="(\w+)"/g, `id="${id}-$1"`).replace(/url\(#(\w+)\)/g, `url(#${id}-$1)`)}</symbol>`); } return id; };
const len = (v, full) => v === undefined ? 0 : v.endsWith('%') ? parseFloat(v) / 100 * full : parseFloat(v);
const time = n => ['animation-duration', 'animation-delay'].filter(k => n.st[k]).map(k => `${k}:${n.st[k]}`).join(';');
const g = (x, y, body) => x || y ? `<g transform="translate(${f(x)} ${f(y)})">${body}</g>` : body;

function draw(n, pw, ph) {
  const has = c => n.c.includes(c), x = len(n.st.left, pw), y = len(n.st.top, ph), kids = (w, h) => n.kids.map(k => draw(k, w, h)).join('');
  let w = n.st.width ? len(n.st.width, pw) : pw, h = n.st.height ? len(n.st.height, ph) : n.src && n.st.width ? w : ph;
  if (has('sun')) return '<g class="sun"><circle cx="1330" cy="560" r="620" fill="url(#sun)"/></g>';
  if (has('smog')) return '<ellipse class="smog" cx="1100" cy="920" rx="1500" ry="190" fill="url(#smog)"/>';
  if (has('steam')) return g(x + w / 2, y + h / 2, `<circle class="steam" r="${f(w / 2)}" fill="#fff4e4" style="${time(n)}"/>`);
  if (has('pan')) return `<g class="pan ${n.c[1]}">${kids(W, 1350)}</g>`;
  if (has('film')) { const s = `<svg width="${f(w)}" height="${f(h)}" overflow="hidden">${kids(w, h)}</svg>`; return g(x, y, has('mirror') ? `<g transform="translate(${f(w)} 0) scale(-1 1)">${s}</g>` : s); }
  if (has('ride')) { // where it would be at the start, for readers that do not play animations
    const k = -parseFloat(n.st['animation-delay']) / parseFloat(n.st['animation-duration']), px = has('east') ? -900 + 3460 * k : 2560 - 3460 * k; return g(0, y, `<g class="ride ${has('east') ? 'east' : 'west'}" transform="translate(${f(px)} 0)" style="${time(n)}">${kids(w, h)}</g>`); }
  if (n.src) {
    const u = `<use href="#${symbol(n.src)}" width="${f(w)}" height="${f(h)}"`, film = n.st.animation?.match(/film ([\d.]+s) steps\((\d+)\)/);
    if (film) return `${u} class="roll" style="--f:${f(-w)}px;animation-duration:${film[1]};animation-timing-function:steps(${film[2]})"/>`;
    const c = n.c.join(' '), o = has('kite') ? `${f(w * 0.05)}px ${f(h * 0.976)}px` : `${f(w / 2)}px ${f(h / 2)}px`, s = [c && !has('metro') && !has('bob') && !has('lamp') ? 'transform-origin:' + o : '', has('bob') ? `--b:${f(h * 0.009)}px` : '', time(n)].filter(Boolean).join(';');
    return g(x, y, `${u}${c ? ` class="${c}"` : ''}${s ? ` style="${s}"` : ''}/>`);
  }
  if (has('flock')) return g(x, y, `<g class="${n.c.join(' ')}" transform="translate(900 0)">${kids(w, h)}</g>`);
  return kids(W, 1350);
}
const body = root.kids[0].kids.filter(k => !k.c.includes('shade')).map(k => draw(k, W, 1350)).join('\n');

const css = `.pan{animation:pan 34s ease-in-out infinite alternate}.p1{--p:18px}.p2{--p:30px}.p3{--p:52px}@keyframes pan{from{transform:translateX(var(--p))}to{transform:translateX(calc(var(--p)*-1))}}
.sun{animation:sink 60s ease-out both}@keyframes sink{from{transform:translateY(-70px)}to{transform:translateY(90px)}}.roll{animation:roll 1s steps(10) infinite}@keyframes roll{to{transform:translateX(var(--f))}}
.east{animation:east linear infinite}.west{animation:west linear infinite}@keyframes east{from{transform:translateX(-900px)}to{transform:translateX(2560px)}}@keyframes west{from{transform:translateX(2560px)}to{transform:translateX(-900px)}}
.bob{animation:bob .23s ease-in-out infinite alternate}@keyframes bob{to{transform:translateY(var(--b))}}.spin{animation:spin linear infinite}.back{animation-direction:reverse}@keyframes spin{to{transform:rotate(1turn)}}
.metro{animation:metro 19s linear -7s infinite}@keyframes metro{from{transform:translateX(-1500px)}to{transform:translateX(3200px)}}.kite{animation:kite 5.5s ease-in-out infinite alternate}@keyframes kite{0%{transform:rotate(-3.4deg)}45%{transform:rotate(1.6deg)}100%{transform:rotate(4.2deg)}}
.flock{animation:flock 46s linear -20s infinite}.two{animation-duration:62s;animation-delay:-41s}@keyframes flock{from{transform:translate(-400px,170px)}50%{transform:translate(1100px,100px)}to{transform:translate(2600px,10px)}}.flap{animation:flap ease-in-out infinite alternate}@keyframes flap{from{transform:scaleY(1.15)}to{transform:scaleY(-.35)}}
.lamp{animation:lamp 7s linear infinite}@keyframes lamp{0%,61%,64%,70%,100%{opacity:.75}62.5%,66%{opacity:.25}}.steam{opacity:0;animation:steam 2.7s ease-out infinite}@keyframes steam{0%{transform:scale(.35);opacity:0}25%{opacity:.6}100%{transform:translate(16px,-74px) scale(2);opacity:0}}
.smog{animation:smog 30s ease-in-out infinite alternate}@keyframes smog{to{transform:translateX(380px)}}@media (prefers-reduced-motion:reduce){*{animation-play-state:paused!important}}`;
const stops = l => l.map(([o, c, p = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${p}"/>`).join('');
const out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${TOP} ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Dilli: evening traffic in front of Connaught Place, India Gate and the old city">
<style>${css}</style>
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#2c3f5c'], [0.28, '#6d6680'], [0.5, '#c98a78'], [0.68, '#f0b079'], [0.8, '#f7cf9a']])}</linearGradient>
<radialGradient id="sun">${stops([[0, '#fff3d2'], [0.204, '#fff3d2'], [0.21, '#fff0c8', 0.85], [0.48, '#ffd792', 0.5], [1, '#ffb870', 0]])}</radialGradient><radialGradient id="smog">${stops([[0, '#ffd6aa', 0.26], [1, '#ffd6aa', 0]])}</radialGradient>
<linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">${stops([[0, '#15131a', 0.92], [0.28, '#15131a', 0.66], [0.56, '#15131a', 0]])}</linearGradient>
@@</defs>
<rect y="0" width="${W}" height="1350" fill="url(#sky)"/>
${body}
<rect y="${TOP}" width="${W}" height="${H}" fill="url(#shade)"/>
<!-- the words stay in the sky, clear of the flag -->
<text x="104" y="430" font-family="'Shree Devanagari 714','Kohinoor Devanagari','ITF Devanagari','Noto Sans Devanagari','Nirmala UI',Mangal,sans-serif" font-weight="700" font-size="250" fill="#ffc53d">दिल्ली</text>
<g font-family="'Avenir Next Condensed','Avenir Next','Segoe UI','Helvetica Neue',Arial,sans-serif" fill="#f3ecdc"><text x="116" y="560" font-size="70" font-weight="700">An open world in New Delhi</text></g>
</svg>
`.replace('@@', [...used.values()].join('\n'));
fs.writeFileSync('docs/banner.svg', out); console.log('docs/banner.svg', (out.length / 1024).toFixed(0) + ' KB,', used.size, 'drawings');
