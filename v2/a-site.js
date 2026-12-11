// Вариант A, сайт: верстак подбора. Форма слева, результат справа пересчитывается на каждое изменение.
(function () {
  const D = window.PCData;
  const E = window.PCEngine;
  const S = window.AShared;
  const { el, rub, num, NB, SLOT } = S;
  const $ = (s) => document.querySelector(s);
  const form = $('#f');
  const gameOf = (id) => D.games.find((g) => g.id === id);
  const levelOf = (id) => D.levels.find((l) => l.id === id);
  const gpuOf = (id) => D.gpus.find((g) => g.id === id);

  // Падеж для «Докупить …».
  const ACC = { cpu: 'процессор', board: 'материнскую плату', ram: 'память', gpu: 'видеокарту', monitor: 'монитор' };
  const PART = { cpu: 'процессор', gpu: 'видеокарту', monitor: 'монитор' };
  const DEFAULTS = { mode: 'upgrade', cpu: 'i5-10400f', gpu: 'gtx1660s', ram: '16', hz: '60', game: 'cs2', level: 'hours', hours: 400 };
  const budgets = { upgrade: 60000, build: 180000 };

  // ---------- форма ----------

  function options(sel, items, value) {
    sel.replaceChildren(...items.map(([v, t]) => {
      const o = el('option', null, t);
      o.value = String(v);
      return o;
    }));
    sel.value = String(value);
  }

  function radios(box, name, items, value) {
    box.replaceChildren(...items.map(([v, t]) => {
      const label = el('label');
      const input = el('input');
      input.type = 'radio';
      input.name = name;
      input.value = String(v);
      input.checked = String(v) === String(value);
      label.append(input, el('span', null, t));
      return label;
    }));
  }

  function setupForm() {
    const byPerf = (a, b) => a.perf - b.perf;
    options($('#cpu'), [...D.cpus].sort(byPerf).map((c) => [c.id, c.name]), DEFAULTS.cpu);
    options($('#gpu'), [...D.gpus].sort(byPerf).map((g) => [g.id, g.name]), DEFAULTS.gpu);
    options($('#hz'), D.currentHz.map((h) => [h, `${h}${NB}Гц`]), DEFAULTS.hz);
    radios($('#ram'), 'ram', [[8, `8${NB}ГБ`], [16, `16${NB}ГБ`], [32, `32${NB}ГБ`]], DEFAULTS.ram);
    radios($('#game'), 'game', D.games.map((g) => [g.id, g.short]), DEFAULTS.game);
    radios($('#level'), 'level', [['hours', 'По часам'], ...D.levels.map((l) => [l.id, l.name])], DEFAULTS.level);
    $('#price-note').textContent = `${D.priceNote}. FPS примерные, для${NB}1080p.`;
  }

  // Состояние живёт в адресе: ссылку на подбор можно отправить другу.
  function applyParams() {
    const q = new URLSearchParams(location.search);
    const pick = (name, allowed) => {
      const v = q.get(name);
      if (v == null || !allowed.includes(v)) return;
      const field = form.elements[name];
      if (field instanceof RadioNodeList) {
        for (const r of field) r.checked = r.value === v;
      } else field.value = v;
    };
    pick('mode', ['upgrade', 'build']);
    pick('cpu', D.cpus.map((c) => c.id));
    pick('gpu', D.gpus.map((g) => g.id));
    pick('ram', ['8', '16', '32']);
    pick('hz', D.currentHz.map(String));
    pick('game', D.games.map((g) => g.id));
    pick('level', ['hours', ...D.levels.map((l) => l.id)]);
    const hours = Number(q.get('h'));
    if (q.has('h') && Number.isFinite(hours) && hours >= 0) $('#hours').value = String(Math.floor(hours));
    const budget = Number(q.get('b'));
    if (q.has('b') && Number.isFinite(budget) && budget >= 0) budgets[form.elements.mode.value] = Math.round(budget);
    if (q.get('mon') === '0') $('#need-monitor').checked = false;
  }

  function writeParams(s) {
    const q = new URLSearchParams({ mode: s.mode, game: s.gameId, level: s.levelPick, b: String(s.budget) });
    if (s.levelPick === 'hours') q.set('h', String(s.hours));
    if (s.mode === 'upgrade') {
      q.set('cpu', s.pc.cpuId); q.set('gpu', s.pc.gpuId); q.set('ram', String(s.pc.ramGb)); q.set('hz', String(s.pc.hz));
    } else if (!s.needMonitor) q.set('mon', '0');
    history.replaceState(null, '', `?${q}`);
  }

  function read() {
    const v = (n) => form.elements[n].value;
    const hours = Math.max(0, Math.floor(Number($('#hours').value) || 0));
    const levelPick = v('level');
    return {
      mode: v('mode'),
      gameId: v('game'),
      levelPick,
      hours,
      levelId: levelPick === 'hours' ? E.levelFromHours(D, hours) : levelPick,
      budget: Math.max(0, Math.round(Number($('#budget').value) || 0)),
      needMonitor: $('#need-monitor').checked,
      pc: { cpuId: v('cpu'), gpuId: v('gpu'), ramGb: Number(v('ram')), hz: Number(v('hz')) },
    };
  }

  function syncForm(s) {
    $('#own').hidden = s.mode !== 'upgrade';
    $('#monitor-row').hidden = s.mode !== 'build';
    $('#hours-row').hidden = s.levelPick !== 'hours';
    const level = levelOf(s.levelId);
    const t = E.targetOf(D, s.levelId, s.gameId);
    const game = gameOf(s.gameId).short;
    const scale = `До${NB}300${NB}часов ты новичок, до${NB}2000 любитель, дальше киберспортсмен.`;
    const goal = `Цель уровня «${level.name}» в${NB}${game}: ${t.fps}${NB}FPS, монитор от${NB}${t.hz}${NB}Гц, память от${NB}${t.ram}${NB}ГБ.`;
    $('#level-hint').textContent = s.levelPick === 'hours' ? `${scale} ${goal}` : goal;
  }

  // ---------- расчёт ----------

  const withHz = (fps, hz) => ({ ...fps, hz: hz == null ? null : hz });
  const pcOf = (config) => ({ cpuId: config.cpu.id, gpuId: config.gpu.id, ramGb: config.ramGb });

  function compute(s) {
    const target = E.targetOf(D, s.levelId, s.gameId);
    if (s.mode === 'upgrade') {
      const r = E.recommendUpgrade(D, s.pc, { levelId: s.levelId, gameId: s.gameId, budget: s.budget });
      return {
        s, r, target, config: r.config,
        before: withHz(E.estimateFps(D, s.pc, s.gameId), s.pc.hz),
        after: withHz(E.estimateFps(D, pcOf(r.config), s.gameId), r.config.hz),
      };
    }
    const r = E.recommendBuild(D, { levelId: s.levelId, gameId: s.gameId, budget: s.budget, needMonitor: s.needMonitor });
    if (r.kind === 'nothing') return { s, r, target, config: null, before: null, after: null };
    return { s, r, target, config: r.config, before: null, after: withHz(E.estimateFps(D, pcOf(r.config), s.gameId), r.config.hz) };
  }

  // Во что упирается то, что видно на экране: процессор, видеокарта или монитор.
  function limitOf(st) {
    if (st.hz != null && st.hz < st.fps) return 'monitor';
    return st.bottleneck;
  }

  // Что мешает цели уровня: сначала кадры, потом частота монитора, иначе то, что режет картинку.
  function limitFor(st, target) {
    if (st.fps < target.fps) return st.bottleneck;
    if (st.hz != null && st.hz < target.hz) return 'monitor';
    return limitOf(st);
  }

  // ---------- вывод ----------

  function listRu(words) {
    if (words.length < 2) return words.join('');
    return `${words.slice(0, -1).join(', ')} и${NB}${words[words.length - 1]}`;
  }

  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  function verdict(c) {
    const { s, r, target } = c;
    const level = levelOf(s.levelId);
    const game = gameOf(s.gameId).short;
    const goal = `цель уровня «${level.name}» в${NB}${game}`;
    if (s.mode === 'upgrade') {
      if (r.kind === 'stay') return { ok: true, status: `Твой ПК уже закрывает ${goal}`, title: 'Покупать ничего не нужно' };
      if (r.kind === 'nothing') {
        return { ok: false, status: `${cap(goal)} не закрыта`, title: `За${NB}${rub(s.budget)} ничего не улучшить` };
      }
      const what = [...new Set(r.purchases.map((p) => ACC[p.slot]))];
      return {
        ok: r.meets,
        status: r.meets ? `С этой покупкой ${goal} закрыта` : `Бюджета хватает только на часть: ${goal} не закрыта`,
        title: `Докупить ${listRu(what)}: ${rub(r.cost)}`,
      };
    }
    if (r.kind === 'nothing') return { ok: false, status: `${cap(goal)} не закрыта`, title: `За${NB}${rub(s.budget)} ПК не собрать` };
    return {
      ok: r.meets,
      status: r.meets ? `Сборка закрывает ${goal}` : `Сборка в бюджете, но ${goal} не закрыта`,
      title: `Сборка за${NB}${rub(r.cost)}`,
    };
  }

  function whyText(c) {
    const { s, r, target, before, after } = c;
    const game = gameOf(s.gameId).short;
    const lines = [];
    if (s.mode === 'upgrade') {
      const fpsLim = before.bottleneck;
      const other = fpsLim === 'gpu' ? `процессор потянул бы ${before.cpuFps}` : `видеокарта потянула бы ${before.gpuFps}`;
      lines.push(before.fps < target.fps
        ? `Сейчас в${NB}${game} около ${before.fps}${NB}FPS при цели ${target.fps}. Упирается в${NB}${PART[fpsLim]}: ${other}.`
        : `Сейчас в${NB}${game} около ${before.fps}${NB}FPS при цели ${target.fps}, кадров хватает.`);
      if (before.hz < target.hz) {
        lines.push(`Монитор на${NB}${before.hz}${NB}Гц показывает не${NB}больше ${before.hz}${NB}кадров в${NB}секунду, а${NB}для уровня нужен от${NB}${target.hz}${NB}Гц.`);
      }
      if (s.pc.ramGb < target.ram) lines.push(`Памяти ${s.pc.ramGb}${NB}ГБ, а${NB}для уровня нужно от${NB}${target.ram}${NB}ГБ.`);
      const slots = r.purchases.map((p) => p.slot);
      if (slots.includes('board')) lines.push('Новый процессор не встанет в старую плату, поэтому в списке есть материнская плата.');
      if (!r.meets && r.minBudget) lines.push(`Чтобы закрыть цель полностью, нужно от${NB}${rub(r.minBudget)}.`);
      if (r.kind === 'upgrade' && after.fps !== before.fps) lines.push(`После покупки будет около ${after.fps}${NB}FPS.`);
    } else if (r.kind === 'nothing') {
      if (r.minBudget) lines.push(`Самая дешёвая сборка, которая закрывает цель, стоит ${rub(r.minBudget)}.`);
    } else {
      lines.push(r.meets
        ? `Это самый дешёвый вариант, который закрывает цель: около ${r.fps}${NB}FPS в${NB}${game}. Из бюджета остаётся ${rub(s.budget - r.cost)}.`
        : `Лучшее, что влезает в бюджет. Чтобы закрыть цель, нужно от${NB}${rub(r.minBudget)}.`);
    }
    for (const n of r.notes || []) lines.push(n);
    return lines;
  }

  function figure(value, label, big) {
    const box = el('div', big ? 'fig fig-big' : 'fig');
    box.append(el('b', null, value), el('span', null, label));
    return box;
  }

  function renderReadout(c) {
    const box = $('#readout');
    const { s, r, target, before, after } = c;
    const goal = figure(`${target.fps}${NB}FPS`, `цель, монитор от${NB}${target.hz}${NB}Гц`);
    if (s.mode === 'upgrade') {
      const same = after.fps === before.fps;
      const big = r.kind !== 'upgrade' ? 'FPS сейчас' : (same ? 'FPS, как и сейчас' : 'FPS после покупки');
      const figs = [figure(String(after.fps), big, true)];
      if (!same) figs.push(figure(`${before.fps}${NB}FPS`, 'сейчас'));
      figs.push(figure(`${after.hz}${NB}Гц`, after.hz !== before.hz ? `монитор, сейчас ${before.hz}${NB}Гц` : 'монитор'));
      figs.push(goal, figure(rub(r.cost), r.cost ? `к покупке из${NB}${rub(s.budget)}` : 'к покупке'));
      box.replaceChildren(...figs);
      return;
    }
    if (r.kind === 'nothing') {
      box.replaceChildren(goal, figure(r.minBudget ? rub(r.minBudget) : 'нет', 'нужно на сборку'));
      return;
    }
    box.replaceChildren(
      figure(String(after.fps), 'FPS этой сборки', true),
      goal,
      figure(rub(r.cost), 'цена сборки'),
      figure(rub(s.budget - r.cost), 'останется'),
    );
  }

  // Строки графика: что выдаёт процессор, видеокарта и монитор, до и после.
  function chainRows(c) {
    const rows = [
      { id: 'cpu', name: 'Процессор', unit: 'FPS', goal: c.target.fps, get: (st) => st.cpuFps },
      { id: 'gpu', name: 'Видеокарта', unit: 'FPS', goal: c.target.fps, get: (st) => st.gpuFps },
    ];
    const hasHz = (c.before || c.after).hz != null;
    if (hasHz) rows.push({ id: 'monitor', name: 'Монитор', unit: 'Гц', goal: c.target.hz, get: (st) => st.hz });
    return rows;
  }

  function bar(value, unit, scale, cls) {
    const line = el('div', `bar ${cls}`);
    line.style.setProperty('--w', `${Math.min(100, (value / scale) * 100)}%`);
    line.append(el('i'), el('span', null, `${value}${NB}${unit}`));
    return line;
  }

  function renderChain(c) {
    const box = $('#chain');
    const legend = $('#chain-legend');
    const note = $('#chain-note');
    if (!c.after) {
      box.replaceChildren();
      legend.replaceChildren();
      note.textContent = 'Сборки в этот бюджет нет, считать нечего.';
      return;
    }
    const states = c.before ? [['before', c.before], ['after', c.after]] : [['after', c.after]];
    const rows = chainRows(c);
    const values = states.flatMap(([, st]) => rows.map((row) => row.get(st)));
    const scale = Math.max(...values, c.target.fps, c.target.hz) * 1.12;
    const limitNow = limitFor(states[0][1], c.target);
    note.textContent = 'Игра идёт со скоростью самой медленной части. Монитор показывает не больше кадров, чем его частота. FPS примерные, 1080p.';

    const items = [];
    if (c.before) items.push(['before', 'сейчас'], ['after', 'после покупки']);
    else items.push(['after', 'эта сборка']);
    items.push(['limit', 'узкое место'], ['goal', 'цель уровня']);
    legend.replaceChildren(...items.map(([cls, t]) => {
      const i = el('span', `key key-${cls}`);
      i.append(el('i'), document.createTextNode(t));
      return i;
    }));

    box.replaceChildren(...rows.map((row) => {
      const line = el('div', 'chain-row');
      const head = el('div', 'chain-name');
      head.append(el('b', null, row.name));
      if (row.id === limitNow) head.append(el('span', 'tag', 'узкое место'));
      const bars = el('div', 'bars');
      for (const [kind, st] of states) {
        const isLimit = row.id === limitFor(st, c.target) && kind === states[0][0];
        bars.append(bar(row.get(st), row.unit, scale, isLimit ? 'bar-limit' : `bar-${kind}`));
      }
      const tick = el('i', 'goal');
      tick.style.left = `${(row.goal / scale) * 100}%`;
      tick.title = `Цель: ${row.goal}${NB}${row.unit}`;
      bars.append(tick);
      line.append(head, bars);
      return line;
    }));
  }

  function buyTable(purchases, total) {
    const table = el('table', 'spec buy-table');
    const body = el('tbody');
    for (const p of purchases) {
      const tr = el('tr');
      const name = p.name.replace(/^(Материнская плата|Блок питания)\s/, '');
      tr.append(el('th', null, SLOT[p.slot]), el('td', null, name), el('td', 'n', rub(p.price)));
      tr.firstChild.scope = 'row';
      body.append(tr);
    }
    const foot = el('tfoot');
    const tr = el('tr');
    const th = el('th', null, 'Итого');
    th.scope = 'row';
    th.colSpan = 2;
    tr.append(th, el('td', 'n', rub(total)));
    foot.append(tr);
    table.append(body, foot);
    return table;
  }

  function renderBuy(c) {
    const box = $('#buy');
    const { s, r } = c;
    box.replaceChildren();
    if (!r.purchases || !r.purchases.length) return;
    box.append(el('h3', null, s.mode === 'upgrade' ? 'Что купить' : 'Из чего сборка'));
    box.append(buyTable(r.purchases, r.cost));
    if (s.mode === 'build' && r.max && r.max.fps > r.fps) {
      const more = el('details', 'more');
      more.append(el('summary', null, `Весь бюджет: около ${r.max.fps}${NB}FPS за${NB}${rub(r.max.cost)}`));
      more.append(buyTable(r.max.purchases, r.max.cost));
      box.append(more);
    }
  }

  // Ты и профи: видеокарта (RTX 4060 = 100) и частота монитора.
  function renderVs(c) {
    const box = $('#vs');
    box.replaceChildren();
    if (!c.config) return;
    const own = D.pros.filter((p) => p.game === c.s.gameId);
    const pros = own.length ? own : D.pros;
    const game = gameOf(c.s.gameId).short;
    box.append(el('h3', null, own.length ? `Ты и профи в${NB}${game}` : 'Ты и профи CS2 и Valorant'));
    if (!own.length) box.append(el('p', 'muted', `По${NB}${game} данных о железе профи у${NB}нас нет, поэтому сравниваем с${NB}игроками CS2 и${NB}Valorant.`));

    const group = (key) => {
      const map = new Map();
      for (const p of pros) {
        const k = p[key];
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(p.name);
      }
      return [...map.entries()];
    };

    const gpuRows = group('gpu').map(([name, who]) => {
      const p = pros.find((x) => x.gpu === name);
      const g = p.gpuId && gpuOf(p.gpuId);
      return { name, who, value: g ? g.perf : null };
    }).sort((a, b) => (b.value || 0) - (a.value || 0));
    const mine = c.config.gpu;
    const gpuScale = Math.max(mine.perf, ...gpuRows.map((x) => x.value || 0)) * 1.1;

    const gpuBox = el('div', 'vs-part');
    gpuBox.append(el('h4', null, 'Видеокарта, RTX 4060 = 100'));
    gpuBox.append(vsRow(`Твоя: ${mine.name}`, mine.perf, gpuScale, 'bar-after', ''));
    for (const row of gpuRows) {
      const ratio = row.value ? `×${(row.value / mine.perf).toFixed(1).replace('.', ',')}` : '';
      gpuBox.append(vsRow(`${row.name}: ${row.who.join(', ')}`, row.value, gpuScale, 'bar-before', ratio));
    }

    const hzRows = group('hz').map(([hz, who]) => ({ hz: Number(hz), who })).sort((a, b) => b.hz - a.hz);
    const myHz = c.config.hz;
    const hzScale = Math.max(myHz || 0, ...hzRows.map((x) => x.hz)) * 1.1;
    const hzBox = el('div', 'vs-part');
    hzBox.append(el('h4', null, 'Монитор, Гц'));
    if (myHz) hzBox.append(vsRow(`Твой: ${myHz}${NB}Гц`, myHz, hzScale, 'bar-after', ''));
    else hzBox.append(el('p', 'muted', 'Монитор в сборку не входит.'));
    for (const row of hzRows) hzBox.append(vsRow(row.who.join(', '), row.hz, hzScale, 'bar-before', ''));

    const grid = el('div', 'vs-grid');
    grid.append(gpuBox, hzBox);
    box.append(grid);
  }

  function vsRow(label, value, scale, cls, extra) {
    const row = el('div', 'vs-row');
    row.append(el('span', 'vs-label', label));
    if (value == null) {
      row.append(el('span', 'vs-none muted', 'нет в справочнике'));
      return row;
    }
    const line = el('div', `bar ${cls}`);
    line.style.setProperty('--w', `${(value / scale) * 100}%`);
    line.append(el('i'), el('span', null, extra ? `${value} ${extra}` : String(value)));
    row.append(line);
    return row;
  }

  function renderDock(c) {
    const dock = $('#dock');
    const v = verdict(c);
    const fps = c.after ? `≈${NB}${c.after.fps}${NB}FPS` : 'нет сборки';
    const cost = c.r.cost ? rub(c.r.cost) : (c.r.kind === 'stay' ? 'без покупок' : rub(0));
    dock.textContent = `${fps} · ${cost}`;
    dock.append(el('span', null, 'К результату'));
    dock.dataset.ok = String(v.ok);
  }

  let lastMode = null;
  function setBudget(value) {
    $('#budget').value = String(value);
    $('#budget-range').value = String(value);
  }

  function render() {
    const mode = form.elements.mode.value;
    if (mode !== lastMode) setBudget(budgets[mode]);
    lastMode = mode;
    const s = read();
    budgets[s.mode] = s.budget;
    syncForm(s);
    const c = compute(s);
    const v = verdict(c);
    const status = $('#status');
    status.textContent = v.status;
    status.dataset.ok = String(v.ok);
    $('#verdict-title').textContent = v.title;
    $('#why').replaceChildren(...whyText(c).map((t) => el('p', null, t)));
    renderReadout(c);
    renderChain(c);
    renderBuy(c);
    renderVs(c);
    renderDock(c);
    renderLevels(s.gameId);
    writeParams(s);
  }

  // ---------- блоки под верстаком ----------

  function renderPros() {
    const body = $('#pros-body');
    body.replaceChildren(...D.pros.map((p) => {
      const tr = el('tr');
      const name = el('th', null, p.name);
      name.scope = 'row';
      name.setAttribute('translate', 'no');
      const src = el('td');
      const a = el('a', null, 'Источник');
      a.href = p.src;
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', `Источник: страница ${p.name} на prosettings.net`);
      src.append(a);
      const cells = [
        ['Команда', p.team], ['Игра', gameOf(p.game).short], ['Процессор', p.cpu], ['Видеокарта', p.gpu],
        ['Монитор', p.monitor], ['Гц', String(p.hz)],
      ].map(([label, text]) => {
        const td = el('td', label === 'Гц' ? 'n' : null, text);
        td.dataset.label = label;
        return td;
      });
      tr.append(name, ...cells, src);
      return tr;
    }));
  }

  let levelsGame = null;
  function renderLevels(gameId) {
    if (levelsGame === gameId) return;
    levelsGame = gameId;
    const rows = S.levelBuilds(gameId);
    const game = gameOf(gameId).short;
    $('#levels-title').textContent = `Три сборки для${NB}${game}`;
    $('#levels-note').textContent = `Что подбор находит в${NB}типичный бюджет каждого уровня. Во${NB}всех трёх воздушное охлаждение: башенный кулер. FPS примерные, для${NB}1080p.`;
    const head = el('tr');
    for (const t of ['Уровень', 'Цель', 'Процессор', 'Видеокарта', 'Память', 'Монитор', `FPS в${NB}${game}`, 'Цена']) {
      const th = el('th', /FPS|Цена/.test(t) ? 'n' : null, t);
      th.scope = 'col';
      head.append(th);
    }
    $('#levels-head').replaceChildren(head);
    $('#levels-body').replaceChildren(...rows.map(({ level, build }) => {
      const t = E.targetOf(D, level.id, gameId);
      const mon = build.purchases.find((p) => p.slot === 'monitor');
      const tr = el('tr');
      const th = el('th', null, level.name);
      th.scope = 'row';
      const cell = (label, text, cls) => {
        const td = el('td', cls || null, text);
        td.dataset.label = label;
        return td;
      };
      tr.append(
        th,
        cell('Цель', `${t.fps}${NB}FPS, от${NB}${t.hz}${NB}Гц`),
        cell('Процессор', build.config.cpu.name),
        cell('Видеокарта', build.config.gpu.name),
        cell('Память', `${build.config.ramGb}${NB}ГБ`),
        cell('Монитор', mon ? mon.name : 'нет'),
        cell(`FPS в${NB}${game}`, `≈${NB}${build.fps}`, 'n'),
        cell('Цена', rub(build.cost), 'n'),
      );
      return tr;
    }));
    renderMoney(rows);
  }

  function renderMoney(rows) {
    const box = $('#money');
    const max = Math.max(...rows.map((r) => r.build.cost));
    const { diff, share } = S.mainShare(rows);
    const first = rows[0].level.name;
    const last = rows[rows.length - 1].level.name;
    box.replaceChildren(el('h3', null, 'Куда уходят деньги'));
    box.append(el('p', 'muted', `Сборка «${last}» дороже сборки «${first}» на${NB}${rub(diff)}, и${NB}${share}${NB}% разницы уходит на${NB}видеокарту, монитор, процессор с${NB}платой и${NB}память.`));
    const legend = el('div', 'legend');
    for (const g of S.GROUPS) {
      const k = el('span', `key key-${g.id}`);
      k.append(el('i'), document.createTextNode(g.name));
      legend.append(k);
    }
    box.append(legend);
    for (const { level, build } of rows) {
      const row = el('div', 'money-row');
      row.append(el('b', null, level.name));
      const stack = el('div', 'stack');
      stack.style.width = `${(build.cost / max) * 100}%`;
      for (const g of S.priceGroups(build)) {
        if (!g.sum) continue;
        const seg = el('i', `seg-${g.id}`);
        seg.style.flexGrow = String(g.sum);
        seg.title = `${g.name}: ${rub(g.sum)}`;
        stack.append(seg);
      }
      const track = el('div', 'stack-track');
      track.append(stack);
      row.append(track, el('span', 'n', rub(build.cost)));
      box.append(row);
    }
  }

  // ---------- нижняя плашка на телефоне ----------

  function setupDock() {
    const dock = $('#dock');
    const result = $('#result');
    const io = new IntersectionObserver(([e]) => {
      dock.hidden = e.isIntersecting || e.boundingClientRect.top < 0;
    });
    io.observe(result);
    dock.addEventListener('click', (e) => {
      e.preventDefault();
      result.scrollIntoView({ block: 'start' });
      result.focus({ preventScroll: true });
    });
  }

  function setupEvents() {
    const budget = $('#budget');
    const range = $('#budget-range');
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('input', (e) => {
      if (e.target === range) budget.value = range.value;
      if (e.target === budget) range.value = budget.value;
      render();
    });
    form.addEventListener('change', render);
  }

  setupForm();
  applyParams();
  renderPros();
  setupEvents();
  setupDock();
  render();
})();
