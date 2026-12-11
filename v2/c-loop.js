// Вариант C, страница жюри: контур водяного охлаждения в виде настенной сборки.
// Жёсткие трубки с изгибами под 90°, фитинги, резервуар с насосом, водоблоки, радиатор с тремя вентиляторами.
(function () {
  const NS = 'http://www.w3.org/2000/svg';

  // Участки контура по ходу жидкости. Невидимые участки идут внутри деталей.
  const LOOP = [
    { temp: 'cool', show: true, pts: [[52, 334], [100, 334]] },
    { temp: 'cool', show: false, pts: [[100, 334], [306, 334]] },
    { temp: 'warm', show: true, pts: [[306, 334], [322, 334], [322, 166], [248, 166], [248, 184]] },
    { temp: 'warm', show: false, pts: [[248, 184], [248, 214], [216, 214], [216, 184]] },
    { temp: 'hot', show: true, pts: [[216, 184], [216, 140], [308, 140], [308, 114]] },
    { temp: 'hot', show: false, pts: [[308, 114], [308, 68], [32, 68], [32, 114]] },
    { temp: 'cool', show: true, pts: [[32, 114], [32, 144]] },
    { temp: 'cool', show: false, pts: [[32, 144], [32, 334], [52, 334]] },
  ];

  function node(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
    if (parent) parent.append(n);
    return n;
  }

  // Путь с закруглёнными углами: так выглядит гнутая жёсткая трубка.
  function bentPath(pts, r) {
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1];
      const [x, y] = pts[i];
      const [nx, ny] = pts[i + 1];
      const a = Math.min(r, Math.hypot(x - px, y - py) / 2);
      const b = Math.min(r, Math.hypot(nx - x, ny - y) / 2);
      const ax = x - Math.sign(x - px) * a;
      const ay = y - Math.sign(y - py) * a;
      const bx = x + Math.sign(nx - x) * b;
      const by = y + Math.sign(ny - y) * b;
      d += ` L${ax} ${ay} Q${x} ${y} ${bx} ${by}`;
    }
    const last = pts[pts.length - 1];
    return `${d} L${last[0]} ${last[1]}`;
  }

  function fitting(g, [x, y], [dx, dy]) {
    const along = dx !== 0;
    node('rect', along
      ? { x: x - (dx > 0 ? 0 : 8), y: y - 7.5, width: 8, height: 15, rx: 1.5, class: 'metal' }
      : { x: x - 7.5, y: y - (dy > 0 ? 0 : 8), width: 15, height: 8, rx: 1.5, class: 'metal' }, g);
  }

  function fan(g, cx, cy) {
    node('rect', { x: cx - 40, y: cy - 40, width: 80, height: 80, rx: 5, class: 'fan-frame' }, g);
    node('circle', { cx, cy, r: 36, class: 'fan-ring' }, g);
    const blades = node('g', { class: 'blades' }, g);
    const inner = node('g', { transform: `translate(${cx} ${cy})` }, blades);
    for (let k = 0; k < 7; k++) {
      node('path', { d: 'M0 -10 C9 -13 17 -22 13 -34 C5 -29 -2 -21 -4 -10 Z', transform: `rotate(${(k * 360) / 7})`, class: 'blade' }, inner);
    }
    node('circle', { cx, cy, r: 10, class: 'hub' }, g);
  }

  function badge(g, n, x, y) {
    node('circle', { cx: x, cy: y, r: 10.5, class: 'badge' }, g);
    const t = node('text', { x, y: y + 4.5, 'text-anchor': 'middle', class: 'badge-n' }, g);
    t.textContent = String(n);
  }

  function draw(svg) {
    const parts = node('g', { class: 'parts' }, svg);
    node('rect', { x: 4, y: 4, width: 332, height: 392, rx: 6, class: 'panel' }, parts);
    // Материнская плата, память, процессорный блок.
    node('rect', { x: 150, y: 152, width: 162, height: 140, rx: 3, class: 'board' }, parts);
    for (const x of [280, 290]) node('rect', { x, y: 180, width: 6, height: 76, rx: 1, class: 'part-line' }, parts);
    node('rect', { x: 202, y: 184, width: 60, height: 60, rx: 4, class: 'block' }, parts);
    node('rect', { x: 212, y: 196, width: 40, height: 36, rx: 2, class: 'window warm' }, parts);
    // Видеокарта с водоблоком.
    node('rect', { x: 84, y: 304, width: 240, height: 60, rx: 3, class: 'card' }, parts);
    node('rect', { x: 100, y: 312, width: 206, height: 44, rx: 3, class: 'block' }, parts);
    node('rect', { x: 118, y: 326, width: 170, height: 16, rx: 2, class: 'window warm' }, parts);
    // Резервуар над помпой.
    node('rect', { x: 16, y: 150, width: 32, height: 142, rx: 5, class: 'res' }, parts);
    node('rect', { x: 19, y: 170, width: 26, height: 119, rx: 3, class: 'window cool' }, parts);
    node('rect', { x: 13, y: 144, width: 38, height: 8, rx: 2, class: 'metal' }, parts);
    node('rect', { x: 12, y: 292, width: 40, height: 52, rx: 3, class: 'pump' }, parts);
    node('circle', { cx: 32, cy: 318, r: 11, class: 'part-line' }, parts);
    // Радиатор с тремя вентиляторами.
    node('rect', { x: 24, y: 22, width: 292, height: 92, rx: 3, class: 'rad' }, parts);
    node('rect', { x: 24, y: 22, width: 16, height: 92, rx: 2, class: 'tank' }, parts);
    node('rect', { x: 300, y: 22, width: 16, height: 92, rx: 2, class: 'tank' }, parts);
    const fans = node('g', { class: 'fans' }, svg);
    for (const cx of [83.3, 170, 256.7]) fan(fans, cx, 68);

    const tubes = node('g', { class: 'tubes' }, svg);
    for (const seg of LOOP.filter((s) => s.show)) {
      const d = bentPath(seg.pts, 9);
      node('path', { d, class: 'tube-edge' }, tubes);
      node('path', { d, class: `tube ${seg.temp}` }, tubes);
      const [a, b] = seg.pts;
      const [y1, z1] = seg.pts[seg.pts.length - 2];
      const [y2, z2] = seg.pts[seg.pts.length - 1];
      fitting(tubes, a, [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]);
      fitting(tubes, [y2, z2], [Math.sign(y1 - y2), Math.sign(z1 - z2)]);
    }
    const flow = node('g', { class: 'flow' }, svg);
    const labels = node('g', { class: 'labels' }, svg);
    badge(labels, 1, 32, 364);
    badge(labels, 2, 200, 380);
    badge(labels, 3, 232, 266);
    badge(labels, 4, 120, 128);
    badge(labels, 5, 66, 220);
    return flow;
  }

  // Длины участков, чтобы точку можно было найти по пройденному пути.
  function measure() {
    const pieces = [];
    let total = 0;
    LOOP.forEach((seg, si) => {
      for (let i = 1; i < seg.pts.length; i++) {
        const [x1, y1] = seg.pts[i - 1];
        const [x2, y2] = seg.pts[i];
        const len = Math.hypot(x2 - x1, y2 - y1);
        pieces.push({ si, x1, y1, x2, y2, from: total, len });
        total += len;
      }
    });
    return { pieces, total };
  }

  function pointAt(m, s) {
    const d = ((s % m.total) + m.total) % m.total;
    const p = m.pieces.find((q) => d >= q.from && d < q.from + q.len) || m.pieces[m.pieces.length - 1];
    const k = (d - p.from) / p.len;
    return { x: p.x1 + (p.x2 - p.x1) * k, y: p.y1 + (p.y2 - p.y1) * k, show: LOOP[p.si].show };
  }

  function mount(box, opts) {
    const svg = node('svg', { viewBox: '0 0 340 400', role: 'img', 'aria-labelledby': opts.titleId }, null);
    const flow = draw(svg);
    box.append(svg);
    const m = measure();
    const GAP = 17;
    const dots = [];
    for (let s = 0; s < m.total; s += GAP) dots.push({ s, el: node('circle', { r: 2.3, class: 'dot' }, flow) });
    const place = (shift) => {
      for (const d of dots) {
        const p = pointAt(m, d.s + shift);
        d.el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
        d.el.style.opacity = p.show ? '' : '0';
      }
    };
    place(0);
    if (opts.still) { svg.classList.add('still'); return { svg, setRunning() {} }; }

    const SPEED = 38;
    let shift = 0;
    let last = null;
    let userOn = true;
    let visible = true;
    let raf = 0;
    const tick = (now) => {
      if (last != null) shift += ((now - last) / 1000) * SPEED;
      last = now;
      place(shift);
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const run = userOn && visible;
      svg.classList.toggle('paused', !run);
      if (run && !raf) { last = null; raf = requestAnimationFrame(tick); }
      if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; sync(); }).observe(svg);
    sync();
    return { svg, setRunning(on) { userOn = on; sync(); } };
  }

  window.CLoop = { mount, LOOP };
})();
