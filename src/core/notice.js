// A page over the moving street, for whoever cannot play here: on a phone, or where the browser has no 3D graphics.
export function notice(title, html, label, press) {
  const page = document.createElement('main'); page.className = 'desk'; document.body.classList.add('small');
  page.innerHTML = `<h1 class="hi" lang="hi">दिल्ली</h1><h2>${title}</h2>${html}`;
  if (label) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => press(b); page.append(b); }
  const more = document.createElement('a'); more.href = 'https://github.com/raghav4/dilli-open-world#readme'; more.textContent = 'See what the game looks like'; page.append(more);
  document.getElementById('ui').append(page); return page;
}

export const has3d = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

// Chrome, Edge, Brave and the like all call the switch the same. Elsewhere there is no one switch to point to.
export function no3d() {
  const again = performance.getEntriesByType('navigation')[0]?.type === 'reload', steps = /Chrome\//.test(navigator.userAgent);
  notice(again ? '3D graphics are still off' : 'Turn on 3D graphics to play', steps
    ? `<p>${again ? 'The setting only works after the browser has fully restarted.' : 'Your browser is not letting the game use your graphics chip.'}</p><ol><li>Open your browser’s settings and search for “graphics acceleration”.</li><li>Turn on “Use graphics acceleration when available”.</li><li>Press “Relaunch”, or quit the browser and open it again.</li></ol><p>Already on? Update the browser, then restart your computer.</p>`
    : '<p>This browser can’t show 3D graphics. Update it, or open this page in Chrome.</p>', 'Try again', () => location.reload());
}
