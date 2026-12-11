// Вариант C, страница жюри: четыре вопроса, ответы считаются тем же движком, что и на сайте.
(function () {
  const D = window.PCData;
  const E = window.PCEngine;
  const A = window.CAnswers;
  const $ = (s, r = document) => r.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GAME = 'cs2';

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function svgNode(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
    if (parent) parent.append(n);
    return n;
  }
  const ratio = (x) => { const r = Math.round(x * 10) / 10; return Number.isInteger(r) ? String(r) : A.dec1(r); };

  function say(box, title, lines) {
    box.replaceChildren(el('b', 'yes', A.typo(title)), ...lines.filter(Boolean).map((t) => el('p', null, A.typo(t))));
  }

  function barRow(label, value, k, cls) {
    const track = el('div', 'track');
    const fill = el('i', `fill ${cls || ''}`.trim());
    fill.style.setProperty('--k', Math.min(1, k).toFixed(4));
    track.append(fill);
    track.setAttribute('aria-hidden', 'true');
    return [el('span', 'lbl', label), track, el('span', 'val', value)];
  }

  const cmp = A.levelsCompare(D, E, GAME);
  const [novice, , pro] = cmp.builds;
  const gpuOf = (name) => D.gpus.find((g) => g.name === name);
  const cpuOf = (name) => D.cpus.find((c) => c.name === name);

  // 1. Зачем киберспортсмену дорогой компьютер?
  function why() {
    const kFps = pro.targetFps / novice.targetFps;
    const kGpu = gpuOf(pro.gpu).perf / gpuOf(novice.gpu).perf;
    const kCpu = cpuOf(pro.cpu).perf / cpuOf(novice.cpu).perf;
    say($('#a-why'), `Ему нужно в ${ratio(kFps)} раз больше кадров, чем новичку.`, [
      `Новичку хватает ${novice.targetFps} FPS и монитора на ${novice.minHz} Гц. Киберспортсмену нужно от ${pro.targetFps} FPS и монитор от ${pro.minHz} Гц: тогда соперника видно раньше.`,
      `Поэтому в его сборке видеокарта мощнее в ${ratio(kGpu)} раза, а процессор в ${ratio(kCpu)} раза.`,
    ]);
    const max = pro.targetFps * 1.1;
    const bars = el('div', 'bars');
    for (const b of cmp.builds) bars.append(...barRow(b.name, String(b.targetFps), b.targetFps / max, b.id === 'pro' ? 'is-cool' : ''));
    $('#fig-why').replaceChildren(bars);
    $('#cap-why').textContent = A.typo('Сколько кадров в секунду нужно игроку каждого уровня.');
  }

  // 2. Как работает водяное охлаждение?
  function cooling() {
    const gp = gpuOf(pro.gpu);
    const gn = gpuOf(novice.gpu);
    say($('#a-cool'), 'Жидкость забирает тепло у видеокарты и процессора и уносит его в радиатор.', [
      `Почти вся энергия, которую берёт железо, становится теплом. Видеокарте из сборки киберспортсмена нужен блок питания от ${gp.psu} Вт, видеокарте новичка хватает ${gn.psu} Вт.`,
    ]);
    $('#note-cool').textContent = A.typo(`Сборки на сайте посчитаны с башенным воздушным кулером за ${A.rub(D.parts.cooler)}, водянки в них нет.`);
    const loop = window.CLoop.mount($('#fig-cool'), { titleId: 'loop-title', still: reduced });
    const btn = $('#stop-cool');
    if (reduced) { btn.hidden = true; return; }
    btn.addEventListener('click', () => {
      const on = btn.dataset.on !== '1';
      btn.dataset.on = on ? '1' : '0';
      btn.textContent = on ? 'Остановить воду' : 'Запустить воду';
      loop.setRunning(on);
    });
  }

  // 3. Что даёт монитор на 360 Гц? Соперник пробегает за 0,1 с, показано в 30 раз медленнее.
  const WINDOW_MS = 100;
  const SLOW = 30;
  const X0 = 14;
  const X1 = 306;
  const frameTimes = (hz) => {
    const f = 1000 / hz;
    const out = [];
    for (let k = 0; (k + 0.5) * f < WINDOW_MS; k++) out.push((k + 0.5) * f);
    return out;
  };
  const xAt = (t) => X0 + ((X1 - X0) * t) / WINDOW_MS;

  function figure(g, x, cls) {
    const f = svgNode('g', { class: cls, transform: `translate(${x.toFixed(1)} 0)` }, g);
    svgNode('circle', { cx: 0, cy: 12, r: 4.5 }, f);
    svgNode('rect', { x: -4.5, y: 18, width: 9, height: 18, rx: 3 }, f);
    return f;
  }

  function lanes() {
    const hzs = D.levels.map((l) => l.minHz);
    const [lo, , hi] = hzs;
    say($('#a-hz'), `Новый кадр приходит в ${ratio(hi / lo)} раз чаще, чем на ${lo} Гц.`, [
      `Монитор на ${lo} Гц обновляет картинку раз в ${A.frameMs(lo)} мс, ${hzs.slice(1).map((h) => `на ${h} Гц раз в ${A.frameMs(h)} мс`).join(', ')}. Если соперник выглянул из-за угла, на экране он появится самое позднее через это время.`,
      `Но только если компьютер выдаёт столько кадров. Сборка киберспортсмена даёт около ${pro.fps} FPS в CS2, сборка новичка около ${novice.fps}.`,
    ]);
    const box = $('#fig-hz');
    const runs = hzs.map((hz) => {
      const times = frameTimes(hz);
      const lane = el('div', 'lane');
      const head = el('div', 'lane-head');
      head.append(el('b', null, A.typo(`${hz} Гц`)), el('span', null, A.typo(`кадр раз в ${A.frameMs(hz)} мс, за 0,1 с ${times.length} ${A.plural(times.length, 'кадр', 'кадра', 'кадров')}`)));
      const svg = svgNode('svg', { viewBox: '0 0 320 44', 'aria-hidden': 'true', focusable: 'false' });
      svgNode('line', { x1: 4, y1: 39.5, x2: 316, y2: 39.5, class: 'floor' }, svg);
      const ghosts = times.map((t) => figure(svg, xAt(t), 'ghost'));
      const runner = figure(svg, xAt(times[0]), 'runner');
      lane.append(head, svg);
      box.append(lane);
      return { times, ghosts, runner };
    });

    const show = (t) => {
      for (const r of runs) {
        let i = -1;
        while (i + 1 < r.times.length && r.times[i + 1] <= t) i++;
        r.ghosts.forEach((g, k) => g.classList.toggle('on', k <= i));
        r.runner.style.opacity = i < 0 ? '0' : '';
        if (i >= 0) r.runner.setAttribute('transform', `translate(${xAt(r.times[i]).toFixed(1)} 0)`);
      }
    };
    show(WINDOW_MS);
    const btn = $('#stop-hz');
    if (reduced) { btn.hidden = true; return; }

    const HOLD = 700;
    const period = WINDOW_MS * SLOW + HOLD;
    let t0 = null;
    let raf = 0;
    let userOn = true;
    let visible = true;
    const tick = (now) => {
      if (t0 == null) t0 = now;
      const tGame = Math.min(WINDOW_MS, ((now - t0) % period) / SLOW);
      show(tGame);
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const run = userOn && visible;
      if (run && !raf) { t0 = null; raf = requestAnimationFrame(tick); }
      if (!run && raf) { cancelAnimationFrame(raf); raf = 0; show(WINDOW_MS); }
    };
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; sync(); }).observe(box);
    btn.addEventListener('click', () => {
      userOn = btn.dataset.on !== '1';
      btn.dataset.on = userOn ? '1' : '0';
      btn.textContent = userOn ? 'Остановить' : 'Запустить';
      sync();
    });
  }

  // 4. Чем сборки отличаются по деньгам?
  function money() {
    say($('#a-money'), `Разница ${cmp.total}, и ${cmp.share}% её уходит на видеокарту, монитор, память и процессор.`, [
      `Сборка новичка стоит ${novice.cost}, сборка киберспортсмена ${pro.cost}. Корпус, накопитель и кулер у них одинаковые.`,
    ]);
    const maxCost = Math.max(...cmp.builds.map((b) => b.costRaw));
    $('#fig-builds').replaceChildren(...cmp.builds.map((b) => {
      const li = el('li', 'build');
      const head = el('div', 'build-head');
      head.append(el('b', null, b.name), el('span', 'cost', b.cost));
      const track = el('div', 'track');
      const fill = el('i', `fill ${b.id === 'pro' ? 'is-cool' : ''}`.trim());
      fill.style.setProperty('--k', (b.costRaw / maxCost).toFixed(4));
      track.append(fill);
      track.setAttribute('aria-hidden', 'true');
      const spec = el('p', 'spec', A.typo(`Около ${b.fps} FPS в CS2, монитор ${b.hz} Гц. ${b.gpu}, ${b.cpu}, ${b.ram} ГБ памяти.`));
      li.append(head, track, spec);
      return li;
    }));
    const bars = el('div', 'bars money');
    const top = Math.max(...cmp.parts.map((p) => p.diff));
    for (const p of cmp.parts) bars.append(...barRow(p.name, p.price, p.diff / top, p.slot === 'rest' ? '' : 'is-cool'));
    $('#fig-diff').replaceChildren(bars);
    $('#h-diff').textContent = A.typo(`Куда уходят ${cmp.total} разницы`);
  }

  why();
  cooling();
  lanes();
  money();
  $('#foot-src').textContent = A.typo(`${D.priceNote}. FPS в CS2 примерные, для 1080p. Сборки: лучшее, что даёт типичный бюджет уровня, вместе с монитором.`);
})();
