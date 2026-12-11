(function () {
  const video = document.getElementById('video');
  // Черновик для выбора вида: ?still=rtx-a показывает кадр-вариант вместо ролика.
  const still = new URLSearchParams(location.search).get('still') || '';
  // Старые варианты A/B/C: кадр 960x1200 обрезан, подписи у края детали, чтобы не закрывать её.
  const CROP_TAGS = [
    ['Радиатор', 0.50, 0.185],
    ['Процессор', 0.635, 0.305],
    ['Видеокарта', 0.60, 0.668],
    ['Резервуар', 0.2, 0.505],
    ['Насос', 0.31, 0.662],
  ];
  // Целый кадр 4:5. Точки деталей из рендера: [радиатор, CPU, GPU, резервуар, помпа]; ролик снят камерой R2.
  const ANCHORS = {
    'rtx2-r1': [[0.601, 0.155], [0.646, 0.442], [0.606, 0.632], [0.114, 0.490], [0.098, 0.724]],
    'rtx2-r2': [[0.556, 0.208], [0.716, 0.462], [0.669, 0.645], [0.185, 0.523], [0.134, 0.716]],
    'rtx2-r3': [[0.368, 0.050], [0.778, 0.400], [0.613, 0.671], [0.268, 0.461], [0.278, 0.619]],
  };
  ANCHORS.loop = ANCHORS['rtx2-r2'];
  // Подпись CPU над блоком, GPU под ним, чтобы не закрывать детали; у края кадра подпись сдвигается внутрь.
  const SHIFT = [[0, 0.03], [0, -0.07], [0, 0.12], [0, 0], [0, 0.04]];
  const NAMES = ['Радиатор', 'Процессор', 'Видеокарта', 'Резервуар', 'Насос'];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const STILL_TAGS = Object.fromEntries(Object.entries(ANCHORS).map(([k, pts]) => [k, pts.map(([x, y], i) => [
    NAMES[i], clamp(x + SHIFT[i][0], 0.14, 0.86), clamp(y + SHIFT[i][1], 0.05, 0.95)])]));
  let TAGS = STILL_TAGS.loop;
  if (/^rtx-[abc]$|^rtx2-r[123]$/.test(still)) {
    video.removeAttribute('src');
    video.removeAttribute('autoplay');
    video.poster = `media/variants/${still}.jpg`;
    if (still.startsWith('rtx2')) {
      TAGS = STILL_TAGS[still];
    } else {
      document.getElementById('stage').classList.remove('full');
      TAGS = CROP_TAGS;
    }
  }
  const btn = document.getElementById('pause');
  if (still) btn.hidden = true;

  function sync() { btn.textContent = video.paused ? 'Пустить воду' : 'Пауза'; }
  btn.addEventListener('click', () => { if (video.paused) video.play(); else video.pause(); });
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.removeAttribute('autoplay');
    video.pause();
  }
  sync();

  document.getElementById('tags').innerHTML = TAGS
    .map(([text, x, y]) => `<span class="tag" style="left:${x * 100}%;top:${y * 100}%">${text}</span>`)
    .join('');

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const num = (n) => n.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
  const rub = (n) => `${n.toLocaleString('ru-RU')} ₽`;

  // Соперник пересекает полосу за 0,25 с игрового времени; показываем в 25 раз медленнее.
  const SLOW = 25;
  const PASS = 0.25;
  const HOLD = 0.08;
  const HZ = [60, 144, 360];
  const lanesEl = document.getElementById('lanes');
  lanesEl.innerHTML = HZ.map((hz) => `<div class="lane"><p><b>${hz}&nbsp;Гц</b><span>новый кадр раз в ${num(1000 / hz)}&nbsp;мс</span></p><canvas aria-hidden="true"></canvas></div>`).join('');
  const canvases = [...lanesEl.querySelectorAll('canvas')];
  const hzBtn = document.getElementById('hz-pause');

  // Цвета полос берутся из CSS, чтобы холст менялся вместе со стилем страницы.
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(name).trim();
  // Белая капсула: что показывает монитор (последний кадр). Синий контур: где соперник на самом деле.
  function drawLane(cv, hz, t) {
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = color('--lane-bg');
    ctx.fillRect(0, 0, w, h);
    const wall = 44;
    const ow = 12;
    const oh = h - 18;
    const x0 = wall - ow;
    const x1 = w - ow - 10;
    const xAt = (gt) => x0 + (x1 - x0) * Math.min(1, gt / PASS);
    // Safari до 16 не знает roundRect: без него скрипт падал и сборки не рисовались.
    const capsule = (x) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, 9, ow, oh, 5); else ctx.rect(x, 9, ow, oh); };
    capsule(xAt(Math.floor(t * hz) / hz));
    ctx.fillStyle = color('--lane-shown');
    ctx.fill();
    capsule(xAt(t));
    ctx.strokeStyle = color('--lane-real');
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = color('--lane-wall');
    ctx.fillRect(0, 0, wall, h);
    ctx.fillStyle = color('--lane-edge');
    ctx.fillRect(wall - 2, 0, 2, h);
  }

  let start = performance.now();
  let pausedAt = null;
  function frame(now) {
    const gt = (((now - start) / 1000) / SLOW) % (PASS + HOLD);
    canvases.forEach((cv, i) => drawLane(cv, HZ[i], gt));
    if (pausedAt === null) requestAnimationFrame(frame);
  }
  if (reduce) {
    hzBtn.hidden = true;
    // Один момент, за миг до нового кадра на 60 Гц: видно, насколько каждый монитор отстаёт.
    const still = () => canvases.forEach((cv, i) => drawLane(cv, HZ[i], 0.0999));
    still();
    addEventListener('resize', still);
  } else {
    requestAnimationFrame(frame);
    hzBtn.addEventListener('click', () => {
      if (pausedAt === null) { pausedAt = performance.now(); hzBtn.textContent = 'Продолжить'; }
      else { start += performance.now() - pausedAt; pausedAt = null; hzBtn.textContent = 'Пауза'; requestAnimationFrame(frame); }
    });
  }

  const D = window.PCData;
  const E = window.PCEngine;
  const C = window.PCCatalog;
  document.getElementById('price-date').textContent = D.priceDate;
  document.getElementById('cooler-price').textContent = rub(D.parts.cooler);
  const builds = D.levels.map((l) => ({ l, b: E.typicalBuild(D, l.id, 'cs2') }));
  const part = (b, slot) => b.purchases.find((p) => p.slot === slot);
  document.getElementById('builds').innerHTML = builds.map(({ l, b }) => {
    const gpu = part(b, 'gpu');
    const c = C.find(gpu.name);
    const img = c ? `<img src="${c.img}" alt="" width="72" height="72" loading="lazy">` : '';
    return `<div class="build">${img}<div class="b-t"><b>${l.name}</b><span>${gpu.name}, ${part(b, 'cpu').name}</span><span>около ${num(b.fps)} FPS в CS2, монитор ${b.config.hz}&nbsp;Гц</span></div><p class="b-p">${rub(b.cost)}</p></div>`;
  }).join('');

  const lo = builds[0].b;
  const hi = builds[builds.length - 1].b;
  const sumOf = (b, slots) => b.purchases.filter((p) => slots.includes(p.slot)).reduce((s, p) => s + p.price, 0);
  const GROUPS = [['Видеокарта', ['gpu']], ['Монитор', ['monitor']], ['Память', ['ram']], ['Процессор и плата', ['cpu', 'board']], ['Остальное', ['psu', 'ssd', 'case', 'cooler']]];
  const total = hi.cost - lo.cost;
  const parts = GROUPS.map(([name, slots]) => ({ name, v: sumOf(hi, slots) - sumOf(lo, slots) }));
  const max = Math.max(...parts.map((p) => p.v));
  document.getElementById('diff-h').textContent = `Куда уходят ${rub(total)} разницы между новичком и киберспортсменом`;
  document.getElementById('diff').innerHTML = parts.map((p) => `<div class="d-row"><span class="d-n">${p.name}</span><span class="d-bar"><i style="width:${Math.max(0, p.v) / max * 100}%"></i></span><span class="d-v">${rub(p.v)}</span></div>`).join('');
})();
