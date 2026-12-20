// Three small things: the puzzle, Mochi's outfits, and the path that lights up while you scroll. Nothing is sent anywhere.
const $ = (s, from = document) => from.querySelector(s), $$ = (s, from = document) => [...from.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- level 1 of Mint Meadow
const game = $('.game');
if (game) {
  const { givens, solution, pics } = game.dataset, say = JSON.parse(game.dataset.say), cells = $$('.cell', game), keys = $('.keys', game), line = $('.say', game), mochi = $('.mochi', game);
  let entries, on;
  const start = () => { entries = [...givens].map(c => c === '.' ? '' : c); on = entries.indexOf(''); keys.hidden = false; $('.again', game).hidden = true; mochi.src = `${pics}mochi-plain.png`; tell(say.hint, say.rule); draw(); };
  const tell = (title, text = '') => { line.innerHTML = '<b></b><span></span>'; line.firstChild.textContent = title; line.lastChild.textContent = text; };
  const draw = () => cells.forEach((cell, i) => {
    const value = entries[i], r = i >> 2, c = i % 4, near = r === on >> 2 || c === on % 4 || ((r >> 1 === on >> 3) && (c >> 1 === (on % 4) >> 1));
    cell.firstChild.textContent = value;
    cell.className = 'cell' + (givens[i] === '.' ? ' yours' : '') + (value && value !== solution[i] ? ' no' : i === on ? ' on' : value && value === entries[on] ? ' same' : near && on >= 0 ? ' near' : '');
    cell.tabIndex = i === Math.max(on, 0) ? 0 : -1;
    cell.setAttribute('aria-label', `${say.cell.replace('{r}', r + 1).replace('{c}', c + 1)}: ${value || say.empty}`);
  });
  const enter = digit => {
    if (on < 0 || givens[on] !== '.' || entries[on] === solution[on]) return;
    entries[on] = digit;
    if (digit && digit !== solution[on]) { tell(say.wrong, say.rule); return draw(); }
    if (entries.join('') === solution) {
      on = -1; keys.hidden = true; $('.again', game).hidden = false; mochi.src = `${pics}mochi-party.png`; tell(say.solved); document.dispatchEvent(new Event('solved'));
    } else if (digit) {
      tell(say.hint, say.rule);
      const wrong = entries.findIndex((v, i) => v && v !== solution[i]); on = wrong >= 0 ? wrong : entries.indexOf('');
    }
    draw();
  };
  cells.forEach((cell, i) => cell.addEventListener('click', () => { if (keys.hidden) return; on = i; draw(); }));
  $$('button', keys).forEach(key => key.addEventListener('click', () => enter(key.textContent)));
  $('.board', game).addEventListener('keydown', event => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[event.key], at = cells.indexOf(document.activeElement);
    if (step && at + step >= 0 && at + step < 16 && !(Math.abs(step) === 1 && at >> 2 !== (at + step) >> 2)) { event.preventDefault(); if (!keys.hidden) on = at + step; draw(); cells[at + step].focus(); }
    if (/^[1-4]$/.test(event.key)) enter(event.key);
    if (event.key === 'Backspace' && entries[on] !== solution[on]) enter('');
  });
  $('.again', game).addEventListener('click', () => { start(); cells[on].focus({ preventScroll: true }); });
  start();
}

// ---------- wardrobe
$$('.looks button').forEach(button => button.addEventListener('click', () => {
  $$('.looks button').forEach(other => other.setAttribute('aria-pressed', other === button));
  const dress = button.closest('.dress');
  $(':scope > img', dress).src = $('img', button).src; $('p', dress).textContent = button.title;
  $$('.rider img').forEach(img => { img.src = $('img', button).src; });
}));

// ---------- the path
const map = $('main.map');
if (map) {
  const svg = $('.path', map), rider = $('.rider', map), dots = $$('.route', svg), lit = $('mask path', svg);
  let samples = [], spots = [], total = 0, solved = false, shown = -1;
  const layout = () => {
    const box = map.getBoundingClientRect(), wide = matchMedia('(min-width: 60rem)').matches;
    const at = (el, edge) => { const r = el.getBoundingClientRect(); return [r.left - box.left + r.width / 2, (edge ? r.bottom - 14 : r.top + r.height / 2) - box.top]; };
    const nodes = $$('.node', map), curve = ([x1, y1], [x2, y2], bend) => { const d = (y2 - y1) / 2.4; return `C${x1 + bend} ${y1 + d} ${x2 + bend} ${y2 - d} ${x2} ${y2}`; };
    let d = '';
    spots = nodes.map(node => at(node));
    nodes.forEach((node, i) => {
      if (!i) return;
      // Narrow screens have no room beside the words: the path only fills the way from a picture to the next level.
      const from = wide || i === 1 ? at(nodes[i - 1]) : at($('.pic', nodes[i - 1].closest('.stop')), true), to = at(node);
      d += `M${from}${curve(from, to, (i % 2 ? 1 : -1) * (wide ? 95 : 34))}`;
    });
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    [...dots, lit].forEach(path => path.setAttribute('d', d));
    total = lit.getTotalLength();
    samples = Array.from({ length: 401 }, (_, i) => { const p = lit.getPointAtLength(total * i / 400); return [p.x, p.y, total * i / 400]; });
    lit.style.strokeDasharray = `${total} ${total}`;
    rider.classList.remove('ready'); shown = -1; move(); rider.getBoundingClientRect(); rider.classList.add('ready');
  };
  const move = () => {
    const eye = innerHeight * .62 - map.getBoundingClientRect().top, bottom = scrollY + innerHeight > document.documentElement.scrollHeight - 4;
    let reached = samples[0];
    for (const s of samples) if (s[1] <= eye || bottom) reached = s;
    if (reached === samples[0] && solved) reached = samples[14];
    if (reached[2] === shown) return;
    shown = reached[2];
    lit.style.strokeDashoffset = total - shown;
    // Close to a level Mochi hops on top of it, so the number stays readable.
    const spot = spots.find(s => Math.hypot(s[0] - reached[0], s[1] - reached[1]) < 85);
    rider.style.transform = spot ? `translate(${spot[0]}px, ${spot[1] - 28}px)` : `translate(${reached[0]}px, ${reached[1] + 4}px)`;
  };
  let waiting = false;
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; move(); }); } }, { passive: true });
  document.addEventListener('solved', () => { solved = true; move(); });
  new ResizeObserver(layout).observe(map);
  document.fonts?.ready.then(layout);
  if (calm.matches) lit.style.transition = 'none';
}
