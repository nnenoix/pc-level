// Вариант A, страница для жюри: водянка с кнопками, кадры на трёх мониторах, три сборки.
(function () {
  const D = window.PCData;
  const S = window.AShared;
  const { el, rub, NB, frameMs } = S;
  const $ = (s) => document.querySelector(s);
  const rows = S.levelBuilds('cs2');
  const first = rows[0];
  const last = rows[rows.length - 1];

  // ---------- вступление ----------

  function renderIntro() {
    $('#title').textContent = `Зачем киберспортсмену ПК за${NB}${rub(last.build.cost)}`;
    $('#lede').textContent = `Новичку хватает сборки за${NB}${rub(first.build.cost)}. `
      + `Видеокарте киберспортсмена нужен блок питания от${NB}${last.build.config.gpu.psu}${NB}Вт, видеокарте новичка от${NB}${first.build.config.gpu.psu}${NB}Вт. `
      + 'Почти всё электричество, которое берёт компьютер, становится теплом, и его надо отводить.';
    $('#cooler-note').textContent = 'В трёх наших сборках стоит обычный башенный кулер. Водянку показываем, потому что на ней лучше всего видно путь тепла.';
  }

  // ---------- водянка ----------

  const PARTS = {
    res: 'Помпа гонит воду по кругу. Резервуар над ней хранит запас воды и собирает пузырьки воздуха. Отсюда вода уходит в видеокарту.',
    gpu: 'Водоблок прижат к графическому чипу. Вода забирает его тепло и выходит теплее, чем вошла.',
    cpu: 'Второй водоблок стоит на процессоре. После него вода самая тёплая за весь круг.',
    rad: 'Вода идёт по тонким каналам между рёбрами, а вентиляторы продувают рёбра воздухом. Тепло уходит из корпуса, и в резервуар вода возвращается холодной.',
  };

  const SEGS = [
    { id: 'a', name: 'Из помпы в видеокарту', game: 'cool' },
    { id: 'b', name: 'Из видеокарты в процессор', game: 'warm' },
    { id: 'c', name: 'Из процессора в радиатор', game: 'hot' },
    { id: 'd', name: 'Из радиатора в резервуар', game: 'cool' },
  ];
  const TEMP = { cool: 'прохладная', warm: 'теплее', hot: 'горячее всего' };

  function renderState(load) {
    $('#state-body').replaceChildren(...SEGS.map((seg) => {
      const t = load === 'game' ? seg.game : 'cool';
      const tr = el('tr');
      const th = el('th', null, seg.name);
      th.scope = 'row';
      const td = el('td', `temp temp-${t}`);
      td.append(el('i'), document.createTextNode(load === 'game' ? TEMP[t] : 'прохладная'));
      tr.append(th, td);
      return tr;
    }));
    for (const seg of SEGS) {
      document.querySelector(`.seg[data-seg="${seg.id}"]`).dataset.t = load === 'game' ? seg.game : 'cool';
    }
  }

  function setupLoop() {
    const loop = $('#loop');
    const load = $('#load');
    const pause = $('#pause');
    const info = $('#part-info');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');

    load.addEventListener('click', () => {
      const on = load.getAttribute('aria-pressed') !== 'true';
      load.setAttribute('aria-pressed', String(on));
      load.textContent = on ? 'Выключить игру' : 'Запустить игру';
      loop.dataset.load = on ? 'game' : 'idle';
      renderState(loop.dataset.load);
    });

    pause.addEventListener('click', () => {
      const stopped = pause.getAttribute('aria-pressed') !== 'true';
      pause.setAttribute('aria-pressed', String(stopped));
      pause.textContent = stopped ? 'Пустить воду' : 'Остановить воду';
      loop.classList.toggle('paused', stopped);
    });
    const syncReduce = () => { pause.hidden = reduce.matches; };
    reduce.addEventListener('change', syncReduce);
    syncReduce();

    const pins = [...document.querySelectorAll('.pin')];
    pins.forEach((pin) => pin.addEventListener('click', () => {
      const id = pin.dataset.part;
      const on = pin.getAttribute('aria-pressed') !== 'true';
      pins.forEach((p) => p.setAttribute('aria-pressed', String(on && p === pin)));
      document.querySelectorAll('.part').forEach((g) => g.classList.toggle('on', on && g.dataset.part === id));
      info.textContent = on ? PARTS[id] : '';
      info.hidden = !on;
    }));
    info.hidden = true;
    renderState('idle');
  }

  // ---------- 60 / 144 / 360 Гц ----------

  const WINDOW_MS = 50;
  const START = 12;
  const END = 92;
  const WALL = 18;
  const HALF = 2.2;
  const xAt = (t) => START + (END - START) * (t / WINDOW_MS);
  const dec = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function figureSvg(cls) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 16 34');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<circle cx="8" cy="5" r="4.5"/><rect x="2" y="11" width="12" height="22" rx="5"/>';
    return svg;
  }

  function setupHz() {
    const hzList = D.levels.map((l) => l.minHz);
    const lanes = $('#lanes');
    const views = hzList.map((hz) => {
      const lane = el('div', 'lane');
      const head = el('div', 'lane-head');
      const name = el('b', null, `${hz}${NB}Гц`);
      const lag = el('span', 'muted');
      head.append(name, lag);
      const strip = el('div', 'strip');
      const ticks = el('div', 'ticks');
      const ghost = figureSvg('who ghost');
      const shown = figureSvg('who shown');
      const wall = el('div', 'wall');
      strip.append(ticks, ghost, shown, wall);
      lane.append(head, strip);
      lanes.append(lane);
      return { hz, lag, ticks, ghost, shown };
    });

    const input = $('#t');
    const out = $('#t-out');
    function draw(t) {
      out.textContent = `${dec.format(t)}${NB}мс`;
      for (const v of views) {
        const ft = 1000 / v.hz;
        const n = Math.floor(t / ft + 1e-9);
        const shownAt = n * ft;
        v.ghost.style.left = `${xAt(t)}%`;
        v.shown.style.left = `${xAt(shownAt)}%`;
        const hidden = xAt(shownAt) - HALF < WALL;
        v.lag.textContent = hidden
          ? 'соперника не видно'
          : `видно, кадр отстал на${NB}${dec.format(t - shownAt)}${NB}мс`;
        const marks = [];
        for (let k = 0; k <= n; k++) {
          const i = el('i');
          i.style.left = `${xAt(k * ft)}%`;
          marks.push(i);
        }
        v.ticks.replaceChildren(...marks);
      }
    }
    input.addEventListener('input', () => draw(Number(input.value)));
    draw(Number(input.value));

    // Повтор: 50 мс растягиваем на 3 секунды, то есть в 60 раз медленнее.
    const play = $('#play');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    play.addEventListener('click', () => {
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(WINDOW_MS, (now - t0) / 60);
        input.value = String(t);
        draw(t);
        if (t < WINDOW_MS) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    input.addEventListener('pointerdown', () => cancelAnimationFrame(raf));
    const syncReduce = () => { play.hidden = reduce.matches; };
    reduce.addEventListener('change', syncReduce);
    syncReduce();

    $('#hz-body').replaceChildren(...D.levels.map((l) => {
      const tr = el('tr');
      const th = el('th', null, `${l.minHz}${NB}Гц`);
      th.scope = 'row';
      th.append(el('span', 'lvl', l.name));
      tr.append(
        th,
        el('td', 'n', `${frameMs(l.minHz)}${NB}мс`),
        el('td', 'n', String(Math.floor(WINDOW_MS / (1000 / l.minHz) + 1e-9))),
      );
      return tr;
    }));
  }

  // ---------- три сборки ----------

  function renderBuilds() {
    const { diff, share } = S.mainShare(rows);
    $('#builds-note').textContent = `Что подбор находит в${NB}типичный бюджет каждого уровня. `
      + `Сборка киберспортсмена дороже сборки новичка на${NB}${rub(diff)}, и${NB}${share}${NB}% разницы уходит на${NB}видеокарту, монитор, процессор с${NB}платой и${NB}память.`;
    $('#builds-legend').replaceChildren(...S.GROUPS.map((g) => {
      const k = el('span', `key key-${g.id}`);
      k.append(el('i'), document.createTextNode(g.name));
      return k;
    }));
    const max = Math.max(...rows.map((r) => r.build.cost));
    $('#builds-list').replaceChildren(...rows.map(({ level, build }) => {
      const item = el('article', 'build');
      const head = el('div', 'build-head');
      head.append(el('h3', null, level.name), el('b', null, rub(build.cost)));
      const stack = el('div', 'stack');
      stack.style.width = `${(build.cost / max) * 100}%`;
      for (const g of S.priceGroups(build)) {
        if (!g.sum) continue;
        const seg = el('i', `seg-${g.id}`);
        seg.style.flexGrow = String(g.sum);
        stack.append(seg);
      }
      const facts = el('dl', 'facts');
      const fact = (k, v) => { facts.append(el('dt', null, k), el('dd', null, v)); };
      fact('FPS в CS2', `≈${NB}${build.fps}`);
      fact('Монитор', `${build.config.hz}${NB}Гц`);
      fact('Видеокарта', build.config.gpu.name);
      fact('Процессор', build.config.cpu.name);
      fact('Память', `${build.config.ramGb}${NB}ГБ`);
      item.append(head, stack, facts);
      return item;
    }));
  }

  renderIntro();
  setupLoop();
  setupHz();
  renderBuilds();
})();
