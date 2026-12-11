// b-site: все числа на странице считает движок (js/engine.js) по справочнику (js/data.js).
(function () {
  const { D, E, NB, int, dec, rub, el, sv, short, buildBars, groupCost, hzLanes, scrubber } = window.BV;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const levelOf = (id) => D.levels.find((l) => l.id === id);
  const gameOf = (id) => D.games.find((g) => g.id === id);
  const bind = (key, text) => $$(`[data-v="${key}"]`).forEach((n) => { n.textContent = text; });

  // Компьютер, на котором держится вся история страницы.
  const PC = { cpuId: 'i5-10400f', gpuId: 'gtx1660s', ramGb: 16, hz: 60 };
  const cpu = D.cpus.find((c) => c.id === PC.cpuId);
  const gpu = D.gpus.find((g) => g.id === PC.gpuId);

  // Кадры: что отдаёт видеокарта и что успевает показать монитор за 100 мс.
  function hook() {
    const f = E.estimateFps(D, PC, 'cs2');
    bind('fps', String(f.fps));
    bind('hz', String(PC.hz));
    bind('cpu', short(cpu.name));
    bind('gpu', short(gpu.name).replace('GeForce ', ''));
    const W = 1000, span = 100;
    const x = (t) => (t / span) * W;
    const gpuT = [];
    for (let t = 0; t < span - 1e-9; t += 1000 / f.fps) gpuT.push(t);
    const monT = [];
    for (let t = 0; t < span - 1e-9; t += 1000 / PC.hz) monT.push(t);
    const shown = new Map();
    for (const m of monT) {
      let k = 0;
      while (k + 1 < gpuT.length && gpuT[k + 1] <= m + 1e-9) k++;
      shown.set(m, k);
    }
    const used = new Set(shown.values());
    const sg = $('#strip-gpu'), sm = $('#strip-mon'), sl = $('#strip-links');
    gpuT.forEach((t, i) => sg.append(sv('rect', { x: x(t), y: used.has(i) ? 0 : 14, width: 9, height: used.has(i) ? 56 : 42, class: used.has(i) ? 'shown' : 'drop' })));
    monT.forEach((t) => {
      sm.append(sv('rect', { x: x(t), y: 0, width: 9, height: 56, class: 'tick' }));
      const k = shown.get(t);
      sl.append(sv('line', { x1: x(gpuT[k]) + 4.5, y1: 0, x2: x(t) + 4.5, y2: 32 }));
    });
    bind('gpu100', String(gpuT.length));
    bind('mon100', String(monT.length));
    bind('lost100', String(gpuT.length - used.size));
  }

  // Узкое место: процессор, видеокарта, монитор; до экрана доходит меньшее.
  function limits() {
    const box = $('#limits');
    const cap = $('#limit-cap');
    const monPrice = D.monitors.find((m) => m.hz === 165).price;
    bind('mon165', rub(monPrice));
    const SCALE = 420;
    function draw(hz) {
      box.replaceChildren();
      const notes = [];
      for (const g of D.games) {
        const f = E.estimateFps(D, PC, g.id);
        const parts = [
          { k: 'cpu', name: 'Процессор', v: f.cpuFps },
          { k: 'gpu', name: 'Видеокарта', v: f.gpuFps },
          { k: 'mon', name: 'Монитор', v: hz },
        ];
        const lim = parts.reduce((a, b) => (b.v < a.v ? b : a));
        const group = el('div', 'lg');
        const head = el('div', 'lg-head');
        const seen = el('p');
        seen.append('на экране ', el('b', 'num', `${lim.v}${NB}FPS`));
        head.append(el('h3', null, g.name), seen);
        const rows = el('div', 'lg-rows');
        for (const p of parts) {
          const row = el('div', `lg-row k-${p.k}${p === lim ? ' limit' : ''}`);
          const track = el('span', 'lg-track');
          const bar = el('span', 'lg-bar num', p.k === 'mon' ? `${p.v}${NB}Гц` : String(p.v));
          bar.style.width = `${Math.min(100, (p.v / SCALE) * 100)}%`;
          track.append(bar);
          row.append(el('span', null, p.name), track);
          rows.append(row);
        }
        group.append(head, rows);
        box.append(group);
        notes.push({ game: g.short, lim });
      }
      const byMon = notes.filter((n) => n.lim.k === 'mon');
      if (byMon.length === notes.length) {
        cap.textContent = `С монитором ${hz}${NB}Гц в каждой игре видно ${hz}${NB}FPS, сколько бы ни выдавал компьютер. FPS оценочные, для 1080p.`;
      } else {
        const who = { cpu: 'процессор', gpu: 'видеокарта' };
        const rest = notes.filter((n) => n.lim.k !== 'mon').map((n) => `в ${n.game} предел ставит ${who[n.lim.k]} (${n.lim.v}${NB}FPS)`);
        const mon = byMon.map((n) => n.game).join(' и ');
        cap.textContent = `С монитором ${hz}${NB}Гц ${mon ? `в ${mon} видно ${hz}${NB}FPS, ` : ''}${rest.join(', ')}. Там тормозит уже не монитор. FPS оценочные, для 1080p.`;
      }
    }
    $$('input[name=mon]').forEach((r) => r.addEventListener('change', () => draw(Number(r.value))));
    draw(PC.hz);
  }

  // Что помогает: подбор для того же ПК на каждом уровне, деньги на одной линии.
  function help() {
    const box = $('#rline');
    const rows = D.levels.map((l) => {
      let r = E.recommendUpgrade(D, PC, { levelId: l.id, gameId: 'cs2', budget: 0 });
      if (!r.meets) r = E.recommendUpgrade(D, PC, { levelId: l.id, gameId: 'cs2', budget: r.minBudget });
      return { l, r };
    });
    const max = Math.max(...rows.map((x) => x.r.cost));
    const pct = (v) => (v / max) * 100;
    const top = el('div', 'rl-top'), axis = el('div', 'rl-axis'), bottom = el('div', 'rl-bottom');
    const SL = { cpu: 'процессор', board: 'плата', ram: 'память', gpu: 'видеокарта', monitor: 'монитор', psu: 'блок питания' };
    rows.forEach(({ l, r }, i) => {
      const pin = el('span', `rl-pin${r.cost === 0 ? ' k-0' : ''}`);
      pin.style.left = `${pct(r.cost)}%`;
      axis.append(pin);
      if (r.cost > 0 && r.purchases.length === 1) {
        const span = el('span', 'rl-span');
        span.style.width = `${Math.max(pct(r.cost), 1)}%`;
        axis.append(span);
      }
      const note = el('div', 'rl-note');
      note.append(el('b', null, l.name), el('span', 'num', r.cost === 0 ? `0${NB}₽` : rub(r.cost)));
      let what;
      if (r.kind === 'stay') what = `Покупать ничего не нужно: уже ${r.fps}${NB}FPS при цели ${r.target.fps}.`;
      else if (r.purchases.length === 1) {
        const p = r.purchases[0];
        what = `${SL[p.slot][0].toUpperCase()}${SL[p.slot].slice(1)} на${NB}${r.config.hz}${NB}Гц: на экране станет ${Math.min(r.fps, r.config.hz)}${NB}FPS.`;
      } else {
        const list = r.purchases.map((p) => (p.slot === 'ram' ? `${r.config.ramGb}${NB}ГБ памяти` : p.slot === 'monitor' ? `монитор ${r.config.hz}${NB}Гц` : SL[p.slot]));
        what = `${list.join(', ').replace(/^./, (c) => c.toUpperCase())}. Около ${r.fps}${NB}FPS.`;
      }
      note.append(el('p', null, what));
      if (i === rows.length - 1) note.classList.add('right');
      else note.style.left = '0';
      (i === 1 ? top : bottom).append(note);
    });
    for (const v of [0, 50000, 100000, 150000]) {
      const tk = el('span', `rl-tick${v === 150000 && pct(v) > 90 ? ' end' : ''}`);
      tk.style.left = `${pct(v)}%`;
      tk.append(el('span', 'num', v === 0 ? '' : `${int(v / 1000)}${NB}тыс.`));
      axis.append(tk);
    }
    box.replaceChildren(top, axis, bottom);
    bind('help-amateur', rub(rows[1].r.cost));
    const t = rows.map(({ l, r }) => `${l.name}: ${r.target.fps}${NB}FPS и${NB}${r.target.hz}${NB}Гц${r.target.ram > 16 ? `, ${r.target.ram}${NB}ГБ памяти` : ''}`);
    $('#rline-cap').textContent = `Цели уровней в CS2. ${t.join('; ')}. Расстояние на линии равно цене.`;
  }

  // Деньги: три сборки с нуля и разница между крайними.
  function money() {
    const rows = buildBars($('#builds'), 'cs2', { labelMin: 0.09 });
    const a = rows[0].build, b = rows[rows.length - 1].build;
    bind('b-novice', int(a.cost));
    bind('b-pro', rub(b.cost));
    bind('cooler', rub(D.parts.cooler));
    const ga = groupCost(a.purchases), gb = groupCost(b.purchases);
    const diff = gb.map((g, i) => ({ ...g, d: g.price - ga[i].price }));
    const total = b.cost - a.cost;
    const four = diff.filter((g) => g.id !== 'rest');
    const fourSum = four.reduce((s, g) => s + g.d, 0);
    bind('share', String(Math.round((fourSum / total) * 100)));
    const names = { gpu: 'видеокарта', mon: 'монитор', ram: 'память', cpu: 'процессор' };
    const list = four.sort((x, y) => y.d - x.d).map((g) => `${names[g.id]} +${rub(g.d)}`).join(', ');
    const rest = diff.find((g) => g.id === 'rest').d;
    $('#diff-text').textContent = `Из ${rub(total)} разницы ${rub(fourSum)} приходится на четыре детали: ${list}. Плата, блок питания, SSD, корпус и кулер вместе прибавляют ${rub(rest)}.`;
  }

  // Профи: частота мониторов, пороги уровней пунктиром.
  function pros() {
    const box = $('#pbars');
    const max = 720;
    const list = [...D.pros].sort((x, y) => y.hz - x.hz);
    bind('pro-min', String(Math.min(...list.map((p) => p.hz))));
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', `Частота мониторов: ${list.map((p) => `${p.name} ${p.hz} Гц`).join(', ')}`);
    for (const p of list) {
      const row = el('div', 'pb-row');
      const track = el('span', 'pb-track');
      const bar = el('span', 'pb-bar');
      bar.style.width = `${(p.hz / max) * 100}%`;
      track.append(bar, el('span', 'pb-val num', `${p.hz}${NB}Гц`));
      row.append(el('b', null, p.name), track);
      box.append(row);
    }
    const guides = el('div', 'pb-guides');
    guides.setAttribute('aria-hidden', 'true');
    for (const l of D.levels) {
      const g = el('span', 'pb-guide');
      g.style.left = `${(l.minHz / max) * 100}%`;
      g.append(el('span', 'num', String(l.minHz)));
      guides.append(g);
    }
    box.append(guides);
    const body = $('#pros-body');
    const GN = { cs2: 'CS2', valorant: 'Valorant' };
    for (const p of D.pros) {
      const tr = el('tr');
      const who = el('td');
      const a = el('a', null, p.name);
      a.href = p.src;
      a.rel = 'noopener';
      who.append(a, el('small', null, p.team));
      const td = (txt, l) => { const c = el('td', null, txt); c.dataset.l = l; return c; };
      tr.append(who, td(GN[p.game] || p.game, 'Игра'), td(p.gpu.replace(/^GeForce |^Radeon /, ''), 'Видеокарта'), td(`${p.monitor}, ${p.hz}${NB}Гц`, 'Монитор'));
      body.append(tr);
    }
  }

  // Подбор: форма, движок, ответ. Состояние формы живёт в адресе страницы.
  const SLOT = { cpu: 'Процессор', board: 'Материнская плата', ram: 'Память', gpu: 'Видеокарта', monitor: 'Монитор', psu: 'Блок питания', ssd: 'Накопитель', case: 'Корпус', cooler: 'Охлаждение' };
  const LIMIT = { cpu: 'процессор', gpu: 'видеокарту' };

  function fill(sel, items, value) {
    sel.replaceChildren(...items.map(([v, t]) => { const o = el('option', null, t); o.value = String(v); return o; }));
    if (value != null) sel.value = String(value);
  }
  function radios(box, name, items, value) {
    box.replaceChildren(...items.map(([v, t]) => {
      const label = el('label');
      const input = el('input');
      input.type = 'radio'; input.name = name; input.value = v; input.checked = v === value;
      label.append(input, document.createTextNode(t));
      return label;
    }));
  }

  function setupForm() {
    const f = $('#pick-form');
    fill($('#u-cpu'), [...D.cpus].sort((a, b) => a.perf - b.perf).map((c) => [c.id, c.name]), PC.cpuId);
    fill($('#u-gpu'), [...D.gpus].sort((a, b) => a.perf - b.perf).map((g) => [g.id, g.name]), PC.gpuId);
    fill($('#u-ram'), [[8, `8${NB}ГБ`], [16, `16${NB}ГБ`], [32, `32${NB}ГБ`]], PC.ramGb);
    fill($('#u-hz'), D.currentHz.map((h) => [h, `${h}${NB}Гц`]), PC.hz);
    fill($('#game'), D.games.map((g) => [g.id, g.name]), 'cs2');
    radios($('#u-level'), 'ulevel', [['hours', 'По часам'], ...D.levels.map((l) => [l.id, l.name])], 'hours');
    radios($('#b-level'), 'blevel', D.levels.map((l) => [l.id, l.name]), 'amateur');

    readUrl(f);
    const sync = () => {
      const mode = f.mode.value;
      $$('[data-for]', f).forEach((n) => { n.hidden = n.dataset.for !== mode; });
      $('#hours-field').hidden = mode !== 'upgrade' || f.ulevel.value !== 'hours';
    };
    sync();
    f.addEventListener('change', (e) => {
      if (e.target.name === 'mode') {
        const lv = levelOf(f.blevel.value);
        f.budget.value = String(f.mode.value === 'build' ? lv.budget : 30000);
      }
      if (e.target.name === 'blevel') f.budget.value = String(levelOf(f.blevel.value).budget);
      sync();
      run(f);
    });
    f.addEventListener('submit', (e) => { e.preventDefault(); run(f, true); });
    run(f);
  }

  const KEYS = ['mode', 'cpu', 'gpu', 'ram', 'hz', 'game', 'ulevel', 'hours', 'budget', 'blevel'];
  function readUrl(f) {
    const q = new URLSearchParams(location.search);
    for (const k of KEYS) {
      if (!q.has(k) || !f[k]) continue;
      const v = q.get(k);
      const node = f[k];
      if (node instanceof RadioNodeList) { const r = [...node].find((x) => x.value === v); if (r) r.checked = true; }
      else if (node.tagName === 'SELECT') { if ([...node.options].some((o) => o.value === v)) node.value = v; }
      else node.value = v;
    }
    if (q.get('mon') === '0') f.mon.checked = false;
  }
  function writeUrl(f) {
    const q = new URLSearchParams();
    for (const k of KEYS) if (f[k] && f[k].value !== '') q.set(k, f[k].value);
    if (!f.mon.checked) q.set('mon', '0');
    history.replaceState(null, '', `${location.pathname}?${q}${location.hash}`);
  }

  const n0 = (v) => Math.max(0, Number(v) || 0);

  // Тёмная часть полосы доходит до экрана, светлая теряется на мониторе.
  function fpsRows(items, target) {
    const scale = Math.max(target, ...items.map((it) => it.total)) * 1.3;
    const box = el('div', 'r-fps');
    let lost = false;
    for (const it of items) {
      const row = el('div', 'lg-row');
      const track = el('span', 'lg-track');
      const seen = Math.min(it.total, it.hz || Infinity);
      if (it.total > seen) {
        lost = true;
        const ghost = el('span', 'lg-bar r-lost');
        ghost.style.width = `${(it.total / scale) * 100}%`;
        const of = el('span', 'r-of num', `из${NB}${it.total}`);
        of.style.left = `${(it.total / scale) * 100}%`;
        track.append(ghost, of);
      }
      const bar = el('span', 'lg-bar r-seen num', `${seen}${NB}FPS`);
      bar.style.width = `${(seen / scale) * 100}%`;
      const goal = el('span', `r-goal-line${target / scale > 0.6 ? ' flip' : ''}`);
      goal.style.left = `${(target / scale) * 100}%`;
      track.append(bar, goal);
      row.append(el('span', null, it.label), track);
      box.append(row);
    }
    const first = box.querySelector('.r-goal-line');
    if (first) first.append(el('span', null, `цель ${target}${NB}FPS`));
    if (lost) box.append(el('p', 'r-fps-note', 'Тёмная часть полосы доходит до экрана, светлая теряется: монитор столько не показывает.'));
    return box;
  }

  function buyTable(purchases, total) {
    const t = el('table', 'buy num');
    const tb = el('tbody');
    for (const p of purchases) {
      const tr = el('tr');
      const name = el('td');
      if (!p.name.toLowerCase().includes(SLOT[p.slot].toLowerCase())) name.append(el('small', null, SLOT[p.slot]));
      name.append(document.createTextNode(p.name));
      tr.append(name, el('td', null, rub(p.price)));
      tb.append(tr);
    }
    const tr = el('tr', 'total');
    tr.append(el('td', null, 'Итого'), el('td', null, rub(total)));
    tb.append(tr);
    t.append(tb);
    return t;
  }

  function prosLine(config, gameId) {
    const list = D.pros.filter((p) => p.game === gameId);
    if (!list.length) return null;
    const box = el('div', 'r-pros');
    box.append(el('h4', null, `Рядом с профи в ${gameOf(gameId).short}`));
    const ul = el('ul');
    for (const p of list) {
      const li = el('li');
      const g = p.gpuId && D.gpus.find((x) => x.id === p.gpuId);
      const k = g ? g.perf / config.gpu.perf : null;
      const gpuTxt = k && k > 1.15 ? `видеокарта мощнее твоей в ${dec(k)} раза` : g ? 'видеокарта на твоём уровне' : `видеокарта ${p.gpu.replace(/^GeForce /, '')}`;
      li.append(el('b', null, p.name), document.createTextNode(`: монитор ${p.hz}${NB}Гц${config.hz ? ` против твоих ${config.hz}` : ''}, ${gpuTxt}`));
      ul.append(li);
    }
    box.append(ul);
    return box;
  }

  function run(f, fromSubmit) {
    writeUrl(f);
    const out = $('#result');
    out.replaceChildren();
    if (f.mode.value === 'build') showBuild(f, out); else showUpgrade(f, out);
    if (!fromSubmit) return;
    out.focus({ preventScroll: true });
    if (out.getBoundingClientRect().top > window.innerHeight * 0.6) out.scrollIntoView({ block: 'start', behavior: window.BV.reduced() ? 'auto' : 'smooth' });
  }

  function verdict(ok, okText, title, lines) {
    const v = el('div', 'r-verdict');
    v.append(el('p', `r-tag ${ok ? 'ok' : 'part'}`, okText), el('h3', null, title));
    for (const l of lines) if (l) v.append(el('p', null, l));
    return v;
  }

  function showUpgrade(f, out) {
    const pc = { cpuId: f.cpu.value, gpuId: f.gpu.value, ramGb: Number(f.ram.value), hz: Number(f.hz.value) };
    const hours = n0(f.hours.value);
    const lvId = f.ulevel.value === 'hours' ? E.levelFromHours(D, hours) : f.ulevel.value;
    const req = { levelId: lvId, gameId: f.game.value, budget: n0(f.budget.value) };
    const r = E.recommendUpgrade(D, pc, req);
    const lv = levelOf(lvId);
    const game = gameOf(req.gameId).short;
    const title = { stay: 'Покупать ничего не нужно', upgrade: r.meets ? 'Что докупить' : `Что можно взять на ${rub(req.budget)}`, nothing: 'На эти деньги ничего не улучшить' }[r.kind];
    const lines = [];
    if (f.ulevel.value === 'hours') lines.push(`${int(hours)} часов в игре: по нашей шкале это уровень «${lv.name}».`);
    if (r.kind === 'stay') lines.push(`Около ${r.fps}${NB}FPS в ${game} при цели ${r.target.fps}, монитор ${pc.hz}${NB}Гц при нужных ${r.target.hz}.`);
    if (!r.meets && r.minBudget) lines.push(`Чтобы полностью закрыть цель уровня, нужно от ${rub(r.minBudget)}.`);
    out.append(verdict(r.meets, r.meets ? `Хватает для уровня «${lv.name}»` : `Пока не дотягивает до уровня «${lv.name}»`, title, lines));
    const items = [{ label: 'Сейчас', total: r.fpsBefore, hz: pc.hz }];
    if (r.kind === 'upgrade') items.push({ label: 'После покупки', total: r.fps, hz: r.config.hz });
    out.append(fpsRows(items, r.target.fps));
    if (r.purchases.length) out.append(buyTable(r.purchases, r.cost));
    const before = E.estimateFps(D, pc, req.gameId);
    const why = el('div', 'r-why');
    why.append(el('p', null, `Сейчас в ${game} процессор может выдать до ${before.cpuFps}${NB}FPS, видеокарта до ${before.gpuFps}, поэтому всё упирается в ${LIMIT[before.bottleneck]}.${before.fps > pc.hz ? ` Монитор ${pc.hz}${NB}Гц показывает из них только ${pc.hz}.` : ''}`));
    const slots = r.purchases.map((p) => p.slot);
    if (slots.includes('ram') && pc.ramGb < 16) why.append(el('p', null, `8${NB}ГБ памяти мало для современных игр, отсюда подтормаживания.`));
    if (slots.includes('board')) why.append(el('p', null, 'Новый процессор не встанет в старую плату, поэтому в списке есть материнская плата.'));
    if (slots.includes('monitor')) why.append(el('p', null, `Новый монитор на ${r.config.hz}${NB}Гц покажет кадры, которые сейчас пропадают.`));
    for (const n of r.notes) why.append(el('p', 'note', n));
    out.append(why);
    const pros = prosLine(r.config, req.gameId);
    if (pros) out.append(pros);
  }

  function showBuild(f, out) {
    const req = { levelId: f.blevel.value, gameId: f.game.value, budget: n0(f.budget.value), needMonitor: f.mon.checked };
    const r = E.recommendBuild(D, req);
    const lv = levelOf(req.levelId);
    const game = gameOf(req.gameId).short;
    if (r.kind === 'nothing') {
      out.append(verdict(false, 'Бюджета не хватает', `На ${rub(req.budget)} компьютер не собрать`, [r.minBudget ? `Для уровня «${lv.name}» нужно от ${rub(r.minBudget)}.` : '']));
      return;
    }
    const lines = [r.meets
      ? `Самый дешёвый вариант, который закрывает цель: около ${r.fps}${NB}FPS в ${game}. Из бюджета остаётся ${rub(req.budget - r.cost)}.`
      : `Лучшее, что влезает в бюджет. Для полной цели нужно от ${rub(r.minBudget)}.`];
    out.append(verdict(r.meets, r.meets ? 'Хватает для уровня' : 'Не дотягивает до уровня', `Сборка для уровня «${lv.name}»`, lines));
    const items = [{ label: 'Эта сборка', total: r.fps, hz: r.config.hz }];
    if (r.max.fps > r.fps) items.push({ label: 'На весь бюджет', total: r.max.fps, hz: r.max.config.hz });
    out.append(fpsRows(items, r.target.fps), buyTable(r.purchases, r.cost));
    for (const n of r.notes) out.append(el('p', 'note', n));
    if (r.max.fps > r.fps) {
      const alt = el('div', 'r-alt');
      alt.append(el('h4', null, 'Если потратить весь бюджет'), el('p', null, `Около ${r.max.fps}${NB}FPS за ${rub(r.max.cost)}. Запас на новые игры и на рост уровня.`), buyTable(r.max.purchases, r.max.cost));
      out.append(alt);
    }
    const pros = prosLine(r.config, req.gameId);
    if (pros) out.append(pros);
  }

  // Оглавление: отмечаем главу, которую сейчас читают.
  function chapters() {
    const links = $$('.chapters a');
    const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.removeAttribute('aria-current'));
        const a = byId.get(e.target.id);
        if (a) a.setAttribute('aria-current', 'true');
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('.beat').forEach((s) => io.observe(s));
  }

  hook();
  const lanes = hzLanes($('#lanes'), { hzList: [60, 144, 360] });
  scrubber(lanes, $('#t'), $('#t-out'), $('#t-play'));
  limits();
  help();
  money();
  pros();
  setupForm();
  $('#result').tabIndex = -1;
  chapters();
})();
