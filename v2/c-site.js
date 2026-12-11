// Вариант C, сайт: форма «твой компьютер» и ответы на шесть вопросов, всё пересчитывается при каждом изменении.
(function () {
  const D = window.PCData;
  const E = window.PCEngine;
  const A = window.CAnswers;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const byId = (list, id) => list.find((x) => x.id === id);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function fillSelect(sel, items) {
    sel.replaceChildren(...items.map(([v, t]) => {
      const o = el('option', null, t);
      o.value = String(v);
      return o;
    }));
  }

  const DEFAULTS = { game: 'cs2', cpu: 'i5-10400f', gpu: 'gtx1660s', ram: '16', hz: '60', lvl: 'hours', hours: '800', mhz: '240', budget: '50000', blvl: 'amateur', bbudget: '180000', bmon: '1' };

  // Параметры адреса проверяются здесь, дальше код им доверяет.
  function readUrl() {
    const q = new URLSearchParams(location.search);
    const pick = (key, ok) => (q.has(key) && ok(q.get(key)) ? q.get(key) : DEFAULTS[key]);
    const isNum = (v) => /^\d{1,7}$/.test(v);
    const inList = (list) => (v) => list.some((x) => String(x) === v);
    return {
      game: pick('game', inList(D.games.map((g) => g.id))),
      cpu: pick('cpu', inList(D.cpus.map((c) => c.id))),
      gpu: pick('gpu', inList(D.gpus.map((g) => g.id))),
      ram: pick('ram', inList([8, 16, 32])),
      hz: pick('hz', inList(D.currentHz)),
      lvl: pick('lvl', inList(['hours', ...D.levels.map((l) => l.id)])),
      hours: pick('hours', isNum),
      mhz: pick('mhz', inList(D.monitors.map((m) => m.hz))),
      budget: pick('budget', isNum),
      blvl: pick('blvl', inList(D.levels.map((l) => l.id))),
      bbudget: pick('bbudget', isNum),
      bmon: pick('bmon', inList(['0', '1'])),
    };
  }

  function setupForm(init) {
    fillSelect($('#game'), D.games.map((g) => [g.id, g.short]));
    fillSelect($('#cpu'), [...D.cpus].sort((a, b) => a.perf - b.perf).map((c) => [c.id, c.name]));
    fillSelect($('#gpu'), [...D.gpus].sort((a, b) => a.perf - b.perf).map((g) => [g.id, g.name]));
    fillSelect($('#ram'), [8, 16, 32].map((n) => [n, `${n} ГБ`]));
    fillSelect($('#hz'), D.currentHz.map((h) => [h, `${h} Гц`]));
    fillSelect($('#lvl'), [['hours', 'Посчитать по часам'], ...D.levels.map((l) => [l.id, l.name])]);
    fillSelect($('#mhz'), D.monitors.map((m) => [m.hz, String(m.hz)]));
    const seg = $('#blvl');
    seg.replaceChildren(...D.levels.map((l) => {
      const label = el('label');
      const input = el('input');
      input.type = 'radio';
      input.name = 'blvl';
      input.value = l.id;
      label.append(input, el('span', null, l.name));
      return label;
    }));
    for (const id of ['game', 'cpu', 'gpu', 'ram', 'hz', 'lvl', 'hours', 'mhz', 'bbudget']) $(`#${id}`).value = init[id];
    $('#budget').value = A.num(Number(init.budget));
    $('#budget').addEventListener('change', () => { $('#budget').value = A.num(int($('#budget').value)); fitInline(); });
    $(`#blvl input[value="${init.blvl}"]`).checked = true;
    $('#bmon').checked = init.bmon === '1';

    const bounds = D.levels.filter((l) => Number.isFinite(l.maxHours));
    const last = D.levels[D.levels.length - 1];
    $('#hours-hint').textContent = A.typo(`${bounds.map((l, i) => `${i ? 'до' : 'До'} ${A.num(l.maxHours)} ч: ${l.name.toLowerCase()}`).join(', ')}, дальше ${last.name.toLowerCase()}.`);

    document.addEventListener('input', update);
    document.addEventListener('change', update);
    $('#blvl').addEventListener('change', () => {
      $('#bbudget').value = byId(D.levels, $('input[name=blvl]:checked').value).budget;
      update();
    });
    $$('form').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));
  }

  const int = (v) => Math.min(9999999, Math.max(0, Math.floor(Number(String(v).replace(/\D/g, '')) || 0)));

  function readState() {
    return {
      game: $('#game').value,
      pc: { cpuId: $('#cpu').value, gpuId: $('#gpu').value, ramGb: Number($('#ram').value), hz: Number($('#hz').value) },
      lvl: $('#lvl').value,
      hours: int($('#hours').value),
      mhz: Number($('#mhz').value),
      budget: int($('#budget').value),
      blvl: $('input[name=blvl]:checked').value,
      bbudget: int($('#bbudget').value),
      bmon: $('#bmon').checked,
    };
  }

  function writeUrl(s) {
    const q = new URLSearchParams({
      game: s.game, cpu: s.pc.cpuId, gpu: s.pc.gpuId, ram: s.pc.ramGb, hz: s.pc.hz, lvl: s.lvl, hours: s.hours,
      mhz: s.mhz, budget: s.budget, blvl: s.blvl, bbudget: s.bbudget, bmon: s.bmon ? 1 : 0,
    });
    history.replaceState(null, '', `${location.pathname}?${q}`);
  }

  function say(box, a, extra = []) {
    const lines = [a.line, ...extra].filter(Boolean);
    box.replaceChildren(el('b', 'yes', a.title), ...lines.map((t) => el('p', null, t)));
  }

  function barRow(label, value, k, cls, goalAt) {
    const track = el('div', 'track');
    const fill = el('i', `fill ${cls || ''}`.trim());
    fill.style.setProperty('--k', Math.min(1, Math.max(0, k)).toFixed(4));
    track.append(fill);
    if (goalAt != null) {
      track.classList.add('has-goal');
      const g = el('i', 'goal');
      g.style.setProperty('--at', `${(Math.min(1, goalAt) * 100).toFixed(2)}%`);
      track.append(g);
    }
    track.setAttribute('aria-hidden', 'true');
    return [el('span', 'lbl', label), track, el('span', 'val', String(value))];
  }

  function renderEnough(a, s) {
    const box = $('#a-enough');
    const table = el('table', 'checks');
    const head = el('thead');
    const hr = el('tr');
    ['', 'У тебя', 'Нужно', ''].forEach((t) => { const th = el('th', null, t); th.scope = 'col'; hr.append(th); });
    head.append(hr);
    const body = el('tbody');
    for (const c of a.checks) {
      const tr = el('tr');
      const th = el('th', null, c.label);
      th.scope = 'row';
      tr.append(th, el('td', null, A.typo(c.have)), el('td', null, A.typo(c.need)), el('td', c.ok ? 'st-ok' : 'st-no', c.ok ? 'хватает' : 'мало'));
      body.append(tr);
    }
    table.append(head, body);
    const note = s.lvl === 'hours'
      ? `${A.num(s.hours)} ${A.plural(s.hours, 'час', 'часа', 'часов')} в игре: уровень «${a.level.name}». FPS примерные, для 1080p.`
      : `Уровень «${a.level.name}». FPS примерные, для 1080p.`;
    const next = el('a', 'v-next', a.ok ? 'Что ещё можно улучшить' : 'Что докупить');
    next.href = '#q-buy';
    box.replaceChildren(el('p', 'v-title', a.title), table, el('p', 'v-line', a.line), el('p', 'v-note', A.typo(note)), next);
  }

  function renderLimit(a, gameId) {
    say($('#a-limit'), a, [a.also]);
    const box = $('#fig-limit');
    box.replaceChildren(...a.rows.map((r) => {
      const g = el('div', 'game');
      const h = el('h3', null, r.short);
      if (r.id === gameId) h.append(el('small', null, 'твоя игра'));
      const bars = el('div', 'bars');
      bars.append(
        ...barRow('Процессор', r.cpuFps, r.cpuFps / a.max, r.bottleneck === 'cpu' ? 'is-warm' : ''),
        ...barRow('Видеокарта', r.gpuFps, r.gpuFps / a.max, r.bottleneck === 'gpu' ? 'is-warm' : ''),
      );
      g.append(h, bars);
      return g;
    }));
  }

  function renderMonitor(a) {
    say($('#a-monitor'), a);
    $('#fig-monitor').replaceChildren(...a.rows.map((r) => {
      const wrap = el('div', 'strip');
      const head = el('div', 'strip-head');
      head.append(el('b', null, A.typo(r.label)), el('span', null, A.typo(`видно ${r.seen} ${A.plural(r.seen, 'кадр', 'кадра', 'кадров')} в секунду`)));
      const slots = el('div', 'slots');
      slots.setAttribute('role', 'img');
      const fresh = r.slots.filter(Boolean).length;
      slots.setAttribute('aria-label', `${r.slots.length} обновлений экрана, из них новых кадров ${fresh}`);
      slots.append(...r.slots.map((f) => el('i', f ? null : 'rep')));
      wrap.append(head, slots);
      return wrap;
    }));
    $('#a-monitor-price').textContent = a.price;
  }

  function partsTable(rows, total) {
    const t = el('table', 'parts');
    const body = el('tbody');
    for (const p of rows) {
      const tr = el('tr');
      const th = el('th', null, p.slot);
      th.scope = 'row';
      tr.append(th, el('td', null, p.name), el('td', 'price', p.price));
      body.append(tr);
    }
    const tr = el('tr', 'total');
    const th = el('th', null, 'Итого');
    th.scope = 'row';
    tr.append(th, el('td'), el('td', 'price', total));
    body.append(tr);
    t.append(body);
    return t;
  }

  function renderBuy(a, gameShort) {
    say($('#a-buy'), a);
    const left = el('div');
    if (a.purchases.length) left.append(el('h3', null, 'Что положить в корзину'), partsTable(a.purchases, a.total));
    else left.append(el('p', 'empty', a.kind === 'stay' ? 'Корзина пустая.' : 'В этот бюджет не влезает ни одна полезная деталь.'));
    const right = el('div');
    const scale = Math.max(a.fpsBefore, a.fpsAfter, a.targetFps) * 1.1;
    const bars = el('div', 'bars');
    bars.append(...barRow('Сейчас', a.fpsBefore, a.fpsBefore / scale, '', a.targetFps / scale));
    if (a.kind === 'upgrade' && a.fpsAfter !== a.fpsBefore) bars.append(...barRow('После', a.fpsAfter, a.fpsAfter / scale, 'is-cool', a.targetFps / scale));
    right.append(el('h3', null, A.typo(`FPS в ${gameShort}`)), bars, el('p', 'goal-note', A.typo(`Белая черта: цель уровня, ${a.targetFps} FPS. Оценка для 1080p.`)));
    $('#fig-buy').replaceChildren(left, right);
    $('#a-buy-why').replaceChildren(...a.why.map((t) => el('li', null, t)));
  }

  function renderBuild(a) {
    say($('#a-build'), a);
    const out = $('#fig-build');
    if (a.kind === 'nothing') { out.replaceChildren(); return; }
    const left = el('div');
    left.append(el('h3', null, 'Детали'), partsTable(a.parts, a.total));
    const right = el('div', 'build-alt');
    if (a.alt) {
      right.append(el('h3', null, a.alt.line));
      const t = el('table', 'alt-table');
      const head = el('thead');
      const hr = el('tr');
      ['', 'Эта сборка', 'На весь бюджет'].forEach((x) => { const th = el('th', null, x); th.scope = 'col'; hr.append(th); });
      head.append(hr);
      const body = el('tbody');
      for (const c of a.alt.changed) {
        const tr = el('tr');
        const th = el('th', null, c.slot);
        th.scope = 'row';
        tr.append(th, el('td', null, c.from), el('td', null, c.to));
        body.append(tr);
      }
      t.append(head, body);
      right.append(t);
    }
    out.replaceChildren(left, right);
  }

  function renderPros(a) {
    say($('#a-pros'), a);
    const list = el('ul');
    const head = el('li', 'pro head');
    head.setAttribute('aria-hidden', 'true');
    ['Игрок', 'Процессор', 'Видеокарта', 'Монитор'].forEach((t) => head.append(el('span', null, t)));
    list.append(head);
    for (const p of a.rows) {
      const li = el('li', 'pro');
      const who = el('div', 'who');
      const link = el('a', null, p.name);
      link.href = p.src;
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('translate', 'no');
      who.append(link, el('span', 'team', a.forGame ? p.team : `${p.team}, ${p.game}`));
      const cell = (label, ...nodes) => { const d = el('div', 'row-line'); d.append(el('span', 'dt', `${label}: `), ...nodes); return d; };
      li.append(
        who,
        cell('Процессор', document.createTextNode(p.cpu)),
        cell('Видеокарта', document.createTextNode(p.gpu), el('span', 'cmp', p.cmp)),
        cell('Монитор', el('span', 'hz', A.typo(`${p.hz} Гц`)), el('span', 'mon-name', p.monitor)),
      );
      list.append(li);
    }
    $('#fig-pros').replaceChildren(list);
  }

  // Ширина поля в заголовке по выбранному тексту, чтобы вопрос читался одной фразой.
  const measure = document.createElement('canvas').getContext('2d');
  function fitInline() {
    for (const sel of $$('select.inline')) {
      const cs = getComputedStyle(sel);
      measure.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const w = measure.measureText(sel.options[sel.selectedIndex].text).width;
      sel.style.width = `${Math.ceil(w + parseFloat(cs.fontSize) * 1.05)}px`;
    }
    const b = $('#budget');
    const cs = getComputedStyle(b);
    measure.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    b.style.width = `${Math.ceil(measure.measureText(b.value || '0').width + 4)}px`;
  }

  function update() {
    const s = readState();
    const game = byId(D.games, s.game);
    const levelId = A.levelFor(D, E, s.lvl, s.hours);
    $('#hours-row').hidden = s.lvl !== 'hours';

    const enough = A.enough(D, E, s.pc, levelId, s.game);
    const limit = A.limit(D, E, s.pc, s.game);
    const monitor = A.monitor(D, E, s.pc, s.game, s.mhz);
    const buy = A.upgrade(D, E, s.pc, levelId, s.game, s.budget);
    const build = A.build(D, E, s.blvl, s.game, s.bbudget, s.bmon);
    const pros = A.pros(D, s.game, s.pc.gpuId);

    renderEnough(enough, s);
    renderLimit(limit, s.game);
    renderMonitor(monitor);
    renderBuy(buy, game.short);
    renderBuild(build);
    renderPros(pros);

    const shorts = { enough: enough.short, limit: limit.short, monitor: monitor.short, buy: buy.short, build: build.short, pros: pros.short };
    for (const [k, v] of Object.entries(shorts)) $(`[data-short="${k}"]`).textContent = v;
    $$('[data-echo="game"]').forEach((n) => { n.textContent = game.short; });
    $$('[data-echo="mhz"]').forEach((n) => { n.textContent = String(s.mhz); });
    $$('[data-echo="budget"]').forEach((n) => { n.textContent = A.num(s.budget); });
    fitInline();
    writeUrl(s);
  }

  // Подсветка текущего вопроса в списке слева.
  function setupSpy() {
    const links = new Map($$('.index a').map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a, id) => { if (id === e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      }
    }, { rootMargin: '-35% 0px -60% 0px' });
    $$('.q').forEach((q) => io.observe(q));
  }

  setupForm(readUrl());
  update();
  setupSpy();
  $('#foot-src').textContent = A.typo(`${D.priceNote}. FPS примерные, для 1080p: Dota 2 по замерам Notebookcheck, остальные игры по оценке. Железо профи: prosettings.net, декабрь 2026.`);
  if (document.fonts) document.fonts.ready.then(fitInline);
})();
