// b-show: водянка, герцы, три сборки. Цены и FPS считает движок.
(function () {
  const { D, E, rub, int, sv, buildBars, groupCost, hzLanes, scrubber, reduced } = window.BV;
  const $ = (s, r = document) => r.querySelector(s);
  const bind = (key, text) => document.querySelectorAll(`[data-v="${key}"]`).forEach((n) => { n.textContent = text; });

  // Три сборки и доля четырёх деталей в разнице.
  const rows = buildBars($('#builds'), 'cs2');
  const a = rows[0].build, b = rows[rows.length - 1].build;
  bind('nov-cost', rub(a.cost));
  bind('pro-cost', rub(b.cost));
  bind('cooler', rub(D.parts.cooler));
  const ga = groupCost(a.purchases), gb = groupCost(b.purchases);
  const four = gb.reduce((s, g, i) => s + (g.id === 'rest' ? 0 : g.price - ga[i].price), 0);
  bind('share', String(Math.round((four / (b.cost - a.cost)) * 100)));

  // Герцы.
  const lanes = hzLanes($('#lanes'), { hzList: [60, 144, 360] });
  scrubber(lanes, $('#t'), $('#t-out'), $('#t-play'));

  // Водянка: рёбра радиатора, вентиляторы, трубки.
  const fins = $('#fins');
  for (let x = 44; x < 274; x += 5) fins.append(sv('line', { x1: x, y1: 54, x2: x, y2: 120 }));
  const fans = $('#fans');
  for (const cx of [79, 158, 237]) {
    const g = sv('g', { transform: `translate(${cx} 87)` });
    g.append(sv('circle', { r: 30, class: 'fan-ring' }));
    const blades = sv('g', { class: 'fan-blades' });
    for (let i = 0; i < 5; i++) {
      blades.append(sv('path', { d: 'M0 -6 C9 -10 17 -18 20 -24 C12 -24 4 -18 -2 -8 Z', transform: `rotate(${i * 72})` }));
    }
    g.append(blades, sv('circle', { r: 6, class: 'fan-hub' }));
    fans.append(g);
  }

  const TUBES = [
    { t: 'cold', p: [[294, 380], [260, 380], [260, 344]] },
    { t: 'warm', p: [[260, 284], [260, 252], [150, 252], [150, 228]] },
    { t: 'hot', p: [[150, 172], [150, 140], [32, 140], [32, 122]] },
    { t: 'cold', p: [[284, 122], [284, 132], [316, 132], [316, 152]] },
  ];
  // Жёсткая трубка: прямые участки и изгибы радиусом 8.
  function bentPath(pts, r = 8) {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1);
      const k1 = Math.min(r, l1 / 2) / l1, k2 = Math.min(r, l2 / 2) / l2;
      d += ` L${x1 - (x1 - x0) * k1} ${y1 - (y1 - y0) * k1} Q${x1} ${y1} ${x1 + (x2 - x1) * k2} ${y1 + (y2 - y1) * k2}`;
    }
    const last = pts[pts.length - 1];
    return `${d} L${last[0]} ${last[1]}`;
  }
  function fitting(p, q) {
    const dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1]);
    const cx = p[0] + dx * 3, cy = p[1] + dy * 3;
    const w = dx ? 6 : 14, h = dx ? 14 : 6;
    return sv('rect', { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 1.5, class: 'fit' });
  }
  const tubes = $('#tubes');
  for (const tb of TUBES) {
    const d = bentPath(tb.p);
    tubes.append(sv('path', { d, class: `tube ${tb.t}` }), sv('path', { d, class: 'flow' }));
    const n = tb.p.length;
    tubes.append(fitting(tb.p[0], tb.p[1]), fitting(tb.p[n - 1], tb.p[n - 2]));
  }

  // Путь капли по всему кругу; шаги списка меняются на границах участков.
  const ROUTE = [
    [294, 380], [260, 380], [260, 344],
    [260, 284], [260, 252], [150, 252], [150, 228],
    [150, 200], [150, 172], [150, 140], [32, 140], [32, 122],
    [32, 87], [284, 87], [284, 122],
    [284, 132], [316, 132], [316, 152], [316, 380], [294, 380],
  ];
  const STEP_AT = [0, 2, 6, 11, 14];
  const cum = [0];
  for (let i = 1; i < ROUTE.length; i++) cum.push(cum[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]));
  const total = cum[cum.length - 1];
  const SPEED = 130;
  const drop = $('#drop');
  const steps = Array.from(document.querySelectorAll('#steps li'));
  const fig = $('#loop');
  const btn = $('#loop-btn');
  btn.removeAttribute('aria-pressed');

  function place(dist) {
    let i = 1;
    while (i < cum.length - 1 && cum[i] < dist) i++;
    const k = (dist - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    const [x0, y0] = ROUTE[i - 1], [x1, y1] = ROUTE[i];
    drop.setAttribute('cx', String(x0 + (x1 - x0) * k));
    drop.setAttribute('cy', String(y0 + (y1 - y0) * k));
    let s = 0;
    for (let j = 0; j < STEP_AT.length; j++) if (i - 1 >= STEP_AT[j]) s = j;
    steps.forEach((li, j) => (j === s ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')));
  }

  let raf = 0, dist = 0, last = 0, running = false, userPaused = false;
  function tick(now) {
    dist = (dist + ((now - last) / 1000) * SPEED) % total;
    last = now;
    place(dist);
    raf = requestAnimationFrame(tick);
  }
  function start() {
    if (running || userPaused || reduced()) return;
    running = true;
    fig.classList.add('flowing');
    fig.classList.remove('paused');
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    fig.classList.add('paused');
  }
  btn.addEventListener('click', () => {
    userPaused = !userPaused;
    btn.textContent = userPaused ? 'Запустить поток' : 'Остановить поток';
    if (userPaused) stop(); else start();
  });
  if (reduced()) {
    drop.style.display = 'none';
  } else {
    place(0);
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop())), { threshold: 0.2 }).observe(fig);
  }
})();
