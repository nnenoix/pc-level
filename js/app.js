(function () {
  const D = window.PCData;
  const E = window.PCEngine;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const { rub, ms } = window.PCUi;
  const levelOf = (id) => D.levels.find((l) => l.id === id);
  const gameOf = (id) => D.games.find((g) => g.id === id);
  const gpuOf = (id) => D.gpus.find((g) => g.id === id);
  const SLOT = { cpu: 'Процессор', board: 'Материнская плата', ram: 'Память', gpu: 'Видеокарта', monitor: 'Монитор', psu: 'Блок питания', ssd: 'Накопитель', case: 'Корпус', cooler: 'Охлаждение' };

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function fillSelect(sel, items, value) {
    sel.replaceChildren(...items.map(([v, t]) => {
      const o = el('option', null, t);
      o.value = v;
      return o;
    }));
    if (value != null) sel.value = value;
  }

  function fillSeg(box, name, items, value) {
    box.replaceChildren(...items.map(([v, t]) => {
      const label = el('label');
      const input = el('input');
      input.type = 'radio';
      input.name = name;
      input.value = v;
      input.checked = v === value;
      label.append(input, el('span', null, t));
      return label;
    }));
  }

  // Справочник в поля формы.
  function setupForms() {
    const cpus = [...D.cpus].sort((a, b) => a.perf - b.perf).map((c) => [c.id, c.name]);
    const gpus = [...D.gpus].sort((a, b) => a.perf - b.perf).map((g) => [g.id, g.name]);
    const games = D.games.map((g) => [g.id, g.name]);
    const levels = D.levels.map((l) => [l.id, l.name]);
    fillSelect($('#u-cpu'), cpus, 'i5-10400f');
    fillSelect($('#u-gpu'), gpus, 'gtx1660s');
    fillSelect($('#u-ram'), [[8, '8 ГБ'], [16, '16 ГБ'], [32, '32 ГБ']], '16');
    fillSelect($('#u-hz'), D.currentHz.map((h) => [h, `${h} Гц`]), '60');
    fillSelect($('#u-game'), games, 'cs2');
    fillSelect($('#b-game'), games, 'cs2');
    fillSeg($('#u-level'), 'u-level', [['hours', 'Посчитай по часам'], ...levels], 'hours');
    fillSeg($('#b-level'), 'b-level', levels, 'amateur');
    $('#u-level').addEventListener('change', () => {
      $('#u-hours-field').hidden = $('input[name=u-level]:checked').value !== 'hours';
    });

    $$('.tabs button').forEach((b) => b.addEventListener('click', () => {
      $$('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; });
    }));

    $('#form-upgrade').addEventListener('submit', (e) => { e.preventDefault(); showUpgrade(readUpgrade()); });
    $('#form-build').addEventListener('submit', (e) => { e.preventDefault(); showBuild(readBuild()); });
  }

  const num = (sel) => Math.max(0, Number($(sel).value) || 0);

  function readUpgrade() {
    const mode = $('input[name=u-level]:checked').value;
    const hours = num('#u-hours');
    return {
      pc: { cpuId: $('#u-cpu').value, gpuId: $('#u-gpu').value, ramGb: Number($('#u-ram').value), hz: Number($('#u-hz').value) },
      req: { levelId: mode === 'hours' ? E.levelFromHours(D, hours) : mode, gameId: $('#u-game').value, budget: num('#u-budget') },
      hours: mode === 'hours' ? hours : null,
    };
  }

  function readBuild() {
    return { levelId: $('input[name=b-level]:checked').value, gameId: $('#b-game').value, budget: num('#b-budget'), needMonitor: $('#b-monitor').checked };
  }

  // Уровни: эталонная сборка считается тем же движком, что и подбор.
  function renderLevels() {
    const box = $('#level-cards');
    D.levels.forEach((l, i) => {
      const ref = E.typicalBuild(D, l.id, 'cs2');
      const card = el('article', 'card level reveal');
      card.style.setProperty('--fill', String((i + 1) / D.levels.length));
      const stats = el('div', 'stats');
      const stat = (big, small) => { const s = el('div', 'stat'); s.append(el('b', null, big), el('small', null, small)); return s; };
      stats.append(
        stat(`${ref.fps}`, 'FPS в CS2'),
        stat(`${l.minHz} Гц`, 'монитор от'),
        stat(`${ms(l.minHz)} мс`, 'длится один кадр'),
        stat(rub(ref.cost), 'сборка с монитором'),
      );
      const parts = el('p', 'muted', `${ref.config.cpu.name}, ${ref.config.gpu.name}, ${ref.config.ramGb} ГБ`);
      card.append(el('h3', null, l.name), el('p', 'who', l.who), stats, parts, el('p', null, l.needs));
      box.append(card);
    });
  }

  function meter(label, value, target, scale, cls) {
    const wrap = el('div');
    const head = el('div', 'meter-label');
    head.append(el('span', null, label), el('b', null, `${value} из ${target} FPS`));
    const bar = el('div', 'meter');
    const fill = el('i', cls);
    const goal = el('div', 'goal');
    goal.style.left = `${(target / scale) * 100}%`;
    goal.title = `Цель уровня: ${target} FPS`;
    bar.append(fill, goal);
    wrap.append(head, bar);
    fill.style.width = `${Math.min(100, (value / scale) * 100)}%`;
    requestAnimationFrame(() => requestAnimationFrame(() => fill.classList.add('shown')));
    return wrap;
  }

  function purchaseTable(purchases, total) {
    const table = el('table', 'buy');
    for (const p of purchases) {
      const tr = el('tr');
      const name = el('td');
      name.append(el('span', 'kind', SLOT[p.slot]), document.createTextNode(p.name));
      tr.append(name, el('td', null, rub(p.price)));
      table.append(tr);
    }
    const tr = el('tr', 'total');
    tr.append(el('td', null, 'Итого'), el('td', null, rub(total)));
    table.append(tr);
    return table;
  }

  function facts(config) {
    const box = el('div', 'facts');
    const add = (t) => box.append(el('span', 'fact', t));
    add(config.cpu.name);
    add(config.gpu.name);
    add(`${config.ramGb} ГБ памяти`);
    if (config.hz) add(`монитор ${config.hz} Гц`);
    return box;
  }

  const LIMIT = { cpu: 'процессор', gpu: 'видеокарту' };

  function whyUpgrade(r, pc, req) {
    const before = E.estimateFps(D, pc, req.gameId);
    const game = gameOf(req.gameId).short;
    const box = el('div', 'why');
    box.append(el('p', null, `Сейчас в ${game} у тебя около ${before.fps} FPS. Процессор может выдать до ${before.cpuFps}, видеокарта до ${before.gpuFps}, поэтому всё упирается в ${LIMIT[before.bottleneck]}.`));
    const slots = r.purchases.map((p) => p.slot);
    if (slots.includes('ram') && pc.ramGb < 16) box.append(el('p', null, '8 ГБ памяти мало для современных игр, отсюда подтормаживания.'));
    if (slots.includes('board')) box.append(el('p', null, 'Новый процессор не встанет в старую плату, поэтому в списке есть материнская плата.'));
    if (slots.includes('monitor')) box.append(el('p', null, `Монитор ${pc.hz} Гц показывает не больше ${pc.hz} FPS, остальные кадры ты просто не видишь. Новый монитор на ${r.config.hz} Гц покажет их.`));
    for (const n of r.notes) box.append(el('p', 'note', n));
    return box;
  }

  function prosBlock(config, gameId) {
    const list = D.pros.filter((p) => p.game === gameId);
    const pros = list.length ? list : D.pros;
    if (!pros.length) return null;
    const box = el('div');
    box.append(el('h3', null, `А на чём играют профи${list.length ? ` в ${gameOf(gameId).short}` : ''}`));
    const grid = el('div', 'pros');
    for (const p of pros) {
      const card = el('div', 'pro');
      card.append(el('b', null, p.name), el('span', 'team', p.team ? ` · ${p.team}` : ''));
      if (p.cpu) card.append(el('div', null, `Процессор: ${p.cpu}`));
      if (p.gpu) card.append(el('div', null, `Видеокарта: ${p.gpu}`));
      if (p.monitor) card.append(el('div', null, `Монитор: ${p.monitor}${p.hz ? `, ${p.hz} Гц` : ''}`));
      const proGpu = p.gpuId && gpuOf(p.gpuId);
      if (proGpu) {
        const k = proGpu.perf / config.gpu.perf;
        card.append(el('div', 'cmp', k > 1.15 ? `Его видеокарта мощнее твоей примерно в ${k.toFixed(1).replace('.', ',')} раза` : 'Видеокарта на его уровне'));
      }
      if (p.hz && config.hz) card.append(el('div', 'cmp', config.hz >= p.hz ? 'Монитор не хуже, чем у него' : `Его монитор быстрее: ${p.hz} Гц против ${config.hz}`));
      if (p.src) {
        const a = el('a', 'source', 'prosettings.net');
        a.href = p.src;
        a.target = '_blank';
        a.rel = 'noopener';
        card.append(a);
      }
      grid.append(card);
    }
    box.append(grid);
    return box;
  }

  function showUpgrade({ pc, req, hours }) {
    const r = E.recommendUpgrade(D, pc, req);
    const level = levelOf(req.levelId);
    const out = $('#result');
    out.replaceChildren();
    const head = el('div', 'verdict');
    if (hours != null) head.append(el('p', 'muted', `${hours} часов в игре: по нашей шкале это уровень «${level.name}».`));
    const badge = el('span', `badge ${r.meets ? 'ok' : 'part'}`, r.meets ? 'Хватает для уровня' : 'Не хватает для уровня');
    const title = {
      stay: 'Ничего покупать не нужно',
      upgrade: r.meets ? 'Что докупить' : `Что можно взять за ${rub(req.budget)}`,
      nothing: 'За эти деньги ничего не улучшить',
    }[r.kind];
    head.append(badge, el('h3', null, title));
    if (r.kind === 'stay') head.append(el('p', null, `Твой ПК уже тянет уровень «${level.name}»: около ${r.fps} FPS при цели ${r.target.fps}. Тратить деньги не нужно.`));
    if (!r.meets && r.minBudget) head.append(el('p', null, `Чтобы полностью закрыть цель уровня, нужно от ${rub(r.minBudget)}.`));
    out.append(head);

    const scale = Math.max(r.fps, r.fpsBefore, r.target.fps) * 1.12;
    const meters = el('div', 'meters');
    meters.append(meter('Сейчас', r.fpsBefore, r.target.fps, scale, 'before'));
    if (r.kind === 'upgrade' && r.fps !== r.fpsBefore) meters.append(meter('После апгрейда', r.fps, r.target.fps, scale));
    out.append(meters, facts(r.config));
    if (r.purchases.length) out.append(purchaseTable(r.purchases, r.cost));
    out.append(whyUpgrade(r, pc, req));
    const pros = prosBlock(r.config, req.gameId);
    if (pros) out.append(pros);
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function showBuild(req) {
    const r = E.recommendBuild(D, req);
    const level = levelOf(req.levelId);
    const out = $('#result');
    out.replaceChildren();
    const head = el('div', 'verdict');
    if (r.kind === 'nothing') {
      head.append(el('span', 'badge part', 'Бюджета не хватает'), el('h3', null, `На ${rub(req.budget)} нормальный ПК не собрать`));
      if (r.minBudget) head.append(el('p', null, `Для уровня «${level.name}» нужно от ${rub(r.minBudget)}.`));
      out.append(head);
      return;
    }
    head.append(el('span', `badge ${r.meets ? 'ok' : 'part'}`, r.meets ? 'Хватает для уровня' : 'Не хватает для уровня'));
    head.append(el('h3', null, `Сборка для уровня «${level.name}»`));
    head.append(el('p', null, r.meets
      ? `Самый дешёвый вариант, который закрывает цель: около ${r.fps} FPS в ${gameOf(req.gameId).short}. Из бюджета остаётся ${rub(req.budget - r.cost)}.`
      : `Лучшее, что влезает в бюджет. Для полной цели нужно от ${rub(r.minBudget)}.`));
    out.append(head);
    const scale = Math.max(r.max.fps, r.target.fps) * 1.12;
    const meters = el('div', 'meters');
    meters.append(meter('Эта сборка', r.fps, r.target.fps, scale));
    out.append(meters, facts(r.config), purchaseTable(r.purchases, r.cost));
    for (const n of r.notes) out.append(el('p', 'note', n));
    if (r.max.fps > r.fps) {
      const alt = el('div', 'alt');
      alt.append(el('h3', null, 'Если потратить весь бюджет'));
      alt.append(el('p', 'muted', `Около ${r.max.fps} FPS за ${rub(r.max.cost)}. Запас на новые игры и на рост уровня.`));
      alt.append(facts(r.max.config));
      alt.append(purchaseTable(r.max.purchases, r.max.cost));
      out.append(alt);
    }
    const pros = prosBlock(r.config, req.gameId);
    if (pros) out.append(pros);
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // QR для жюри ведёт на show.html рядом с этой страницей, с тем же стилем.
  function setupQr() {
    const input = $('#qr-url');
    const warn = $('#qr-warn');
    const tile = $('#qr');
    const defaultUrl = () => {
      const u = new URL('show.html', location.href);
      u.searchParams.set('theme', window.PCTheme.get());
      return u.href;
    };
    function draw() {
      const url = input.value.trim();
      $('#qr-open').href = url;
      tile.replaceChildren();
      if (typeof window.QRCode !== 'function') {
        tile.append(el('p', null, 'Генератор QR не загрузился: нужен интернет.'));
        return;
      }
      new window.QRCode(tile, { text: url, width: 220, height: 220, colorDark: '#000000', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
      const local = /^file:|\/\/(localhost|127\.0\.0\.1)[:/]/.test(url);
      warn.hidden = !local;
      warn.textContent = local ? 'Это адрес на этом компьютере: телефон его не откроет. Выложите сайт в интернет или впишите сюда адрес из сети.' : '';
    }
    input.value = defaultUrl();
    input.addEventListener('change', draw);
    document.addEventListener('themechange', () => { input.value = defaultUrl(); draw(); });
    draw();
  }

  function setupHero() {
    const lanes = D.levels.map((l) => ({ label: `${l.name}: монитор ${l.minHz} Гц`, fps: l.minHz }));
    window.PCLanes.mount($('#hero-lanes'), lanes, { slow: 8 });
  }

  setupForms();
  renderLevels();
  setupHero();
  setupQr();
  window.PCUi.reveal();
  $('#foot-note').textContent = `${D.priceNote}. FPS примерные, для 1080p. Реальные зависят от настроек и карты.`;
})();
