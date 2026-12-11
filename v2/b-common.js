// Общее для b-site и b-show: формат чисел, полосы сборок, полосы «соперник выходит из-за угла».
(function () {
  const D = window.PCData;
  const E = window.PCEngine;
  const NB = ' ';
  const intFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const decFmt = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fix = (s) => s.replace(/ /g, NB);
  const int = (n) => fix(intFmt.format(n));
  const dec = (n) => fix(decFmt.format(n));
  const rub = (n) => `${int(n)}${NB}₽`;
  const frameMs = (hz) => 1000 / hz;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const SVG = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs) {
    const e = document.createElementNS(SVG, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  // Детали сборки в пять групп: видеокарта, монитор, память, процессор, остальное.
  const GROUPS = [
    { id: 'gpu', name: 'Видеокарта', slots: ['gpu'] },
    { id: 'mon', name: 'Монитор', slots: ['monitor'] },
    { id: 'ram', name: 'Память', slots: ['ram'] },
    { id: 'cpu', name: 'Процессор', slots: ['cpu'] },
    { id: 'rest', name: 'Остальное', slots: ['board', 'psu', 'ssd', 'case', 'cooler'] },
  ];
  function groupCost(purchases) {
    return GROUPS.map((g) => ({ ...g, price: purchases.filter((p) => g.slots.includes(p.slot)).reduce((s, p) => s + p.price, 0) }));
  }

  function levelBuilds(gameId) {
    return D.levels.map((l) => ({ level: l, build: E.typicalBuild(D, l.id, gameId) }));
  }

  // Три сборки в одном масштабе: длина полосы равна цене.
  function buildBars(box, gameId, opts = {}) {
    const game = D.games.find((g) => g.id === gameId);
    const rows = levelBuilds(gameId);
    const max = Math.max(...rows.map((r) => r.build.cost));
    box.replaceChildren();
    for (const { level, build } of rows) {
      const row = el('div', 'bb-row');
      const head = el('div', 'bb-head');
      head.append(el('b', null, level.name), el('span', 'num', rub(build.cost)));
      const bar = el('div', 'bb-bar');
      bar.setAttribute('role', 'img');
      const groups = groupCost(build.purchases).filter((g) => g.price > 0);
      bar.setAttribute('aria-label', `${level.name}: ${groups.map((g) => `${g.name.toLowerCase()} ${rub(g.price)}`).join(', ')}`);
      bar.style.width = `${(build.cost / max) * 100}%`;
      for (const g of groups) {
        const seg = el('span', `seg-${g.id}`, int(g.price));
        seg.style.flex = `${g.price} 0 0`;
        seg.title = `${g.name}: ${rub(g.price)}`;
        bar.append(seg);
      }
      const c = build.config;
      const meta = el('p', 'bb-meta', `около ${build.fps}${NB}FPS в${NB}${game.short} · монитор ${c.hz}${NB}Гц · `);
      meta.append(el('span', 'nw', short(c.cpu.name)), ', ', el('span', 'nw', short(c.gpu.name)), `, ${c.ramGb}${NB}ГБ`);
      row.append(head, bar, meta);
      box.append(row);
    }
    fitLabels(box);
    if (!box.dataset.watch) {
      box.dataset.watch = '1';
      new ResizeObserver(() => fitLabels(box)).observe(box);
    }
    return rows;
  }
  // Подпись внутри сегмента прячем, если она не влезает.
  function fitLabels(box) {
    box.querySelectorAll('.bb-bar span').forEach((s) => s.classList.remove('tight'));
    box.querySelectorAll('.bb-bar span').forEach((s) => s.classList.toggle('tight', s.scrollWidth > s.clientWidth + 1));
  }
  const short = (name) => name.replace(/^(Intel|AMD|GeForce|Radeon) /, '');

  // Соперник выходит из-за угла. Монитор показывает его только в моменты обновления.
  const WIDE = { w: 600, h: 64, wall: 120, fig: 24, v: 9, t0: 4 };
  const NARROW = { w: 360, h: 72, wall: 72, fig: 20, v: 5.6, t0: 4 };
  function figure(G, x, cls) {
    const g = sv('g', { class: cls });
    g.append(
      sv('circle', { cx: x + G.fig / 2, cy: G.h * 0.27, r: G.fig * 0.3 }),
      sv('rect', { x, y: G.h * 0.41, width: G.fig, height: G.h * 0.47, rx: G.fig / 4 }),
    );
    return g;
  }

  function hzLanes(box, opts) {
    const hzList = opts.hzList || [60, 144, 360];
    const G = box.clientWidth && box.clientWidth < 520 ? NARROW : WIDE;
    const figX = (t) => G.wall - G.fig + G.v * (t - G.t0);
    const lanes = hzList.map((hz) => {
      const wrap = el('div', 'lane');
      const head = el('div', 'lane-head');
      const read = el('span', 'lane-read');
      head.append(el('b', null, `${hz}${NB}Гц, кадр ${dec(frameMs(hz))}${NB}мс`), read);
      const svg = sv('svg', { viewBox: `0 0 ${G.w} ${G.h}`, class: 'lane-svg', role: 'img' });
      const layer = sv('g', {});
      svg.append(layer);
      wrap.append(head, svg);
      box.append(wrap);
      return { hz, read, svg, layer };
    });

    function draw(t) {
      for (const L of lanes) {
        const fm = frameMs(L.hz);
        const k = Math.floor(t / fm + 1e-9);
        const shownAt = k * fm;
        L.layer.replaceChildren();
        for (let i = 0; i < k; i++) L.layer.append(figure(G, figX(i * fm), 'ghost'));
        L.layer.append(figure(G, figX(shownAt), 'shown'));
        L.layer.append(figure(G, figX(t), 'real'));
        L.layer.append(sv('rect', { x: 0, y: 0, width: G.wall, height: G.h, class: 'wall' }));
        L.layer.append(sv('line', { x1: G.wall, y1: 0, x2: G.wall, y2: G.h, class: 'wall-edge' }));
        const seen = figX(shownAt) + G.fig > G.wall + 2;
        const lag = t - shownAt;
        L.read.textContent = seen ? `показан момент ${dec(shownAt)}${NB}мс, отставание ${dec(lag)}${NB}мс` : 'соперника ещё не видно';
        L.read.classList.toggle('seen', seen);
        L.svg.setAttribute('aria-label', `${L.hz} Гц: ${L.read.textContent}`);
      }
    }
    return { draw, lanes };
  }

  // Ползунок времени и «проиграть в замедлении»: 50 мс игры за 4 секунды.
  function scrubber(lanes, range, output, play) {
    let raf = 0;
    const set = (t) => {
      range.value = String(t);
      output.textContent = `${dec(t)}${NB}мс`;
      lanes.draw(t);
    };
    range.addEventListener('input', () => { stop(); set(Number(range.value)); });
    function stop() {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
      play.textContent = play.dataset.idle;
    }
    play.dataset.idle = play.textContent;
    play.addEventListener('click', () => {
      if (raf) { stop(); return; }
      const max = Number(range.max);
      const from = Number(range.value) >= max ? 0 : Number(range.value);
      const start = performance.now() - (from / max) * 4000;
      play.textContent = 'Пауза';
      const step = (now) => {
        const t = Math.min(max, ((now - start) / 4000) * max);
        set(Math.round(t * 2) / 2);
        if (t < max) raf = requestAnimationFrame(step);
        else { raf = 0; play.textContent = play.dataset.idle; }
      };
      raf = requestAnimationFrame(step);
    });
    if (reduced()) play.hidden = true;
    set(Number(range.value));
    return { set };
  }

  window.BV = { D, E, NB, int, dec, rub, frameMs, reduced, el, sv, GROUPS, groupCost, levelBuilds, buildBars, short, hzLanes, scrubber };
})();
