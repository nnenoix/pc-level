(function () {
  const D = window.PCData;
  const E = window.PCEngine;
  const C = window.PCCatalog;
  const $ = (id) => document.getElementById(id);

  const SLOT = { cpu: 'Процессор', board: 'Материнская плата', ram: 'Память', gpu: 'Видеокарта', psu: 'Блок питания', ssd: 'Накопитель', case: 'Корпус', cooler: 'Охлаждение', monitor: 'Монитор' };
  const state = { mode: 'upgrade', gameId: 'cs2', level: 'hours', hours: 400, budgets: { upgrade: 60000, build: 150000 }, needMonitor: true, pc: { cpuId: 'i5-10400f', gpuId: 'gtx1660s', ramGb: 16, hz: 60 } };
  Object.defineProperty(state, 'budget', { get() { return this.budgets[this.mode]; }, set(v) { this.budgets[this.mode] = v; } });
  const TITLE = { upgrade: 'Что докупить к компьютеру', build: 'Какой компьютер собрать' };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (n) => n.toLocaleString('ru-RU');
  const rub = (n) => `${num(n)} ₽`;
  const game = () => D.games.find((g) => g.id === state.gameId);
  const levelId = () => (state.level === 'hours' ? E.levelFromHours(D, state.hours) : state.level);
  const level = () => D.levels.find((l) => l.id === levelId());

  function product(p) {
    const c = C.find(p.name);
    const img = c ? `<img src="${c.img}" alt="" width="72" height="72" loading="lazy">` : '<span class="noimg" aria-hidden="true"></span>';
    const model = c && c.model ? `<span class="prod-m">${esc(c.model)}</span>` : '';
    const link = c ? `<a class="prod-a" href="${c.url}" target="_blank" rel="noopener">В Regard</a>` : '';
    return `<div class="prod">${img}<div class="prod-t"><b>${esc(p.name)}</b>${model}</div><div class="prod-p">${rub(p.price)}</div>${link}</div>`;
  }

  function games() {
    $('games').innerHTML = D.games.map((g) => `<label><input type="radio" name="game" value="${g.id}"${g.id === state.gameId ? ' checked' : ''}><span>${esc(g.short)}</span></label>`).join('');
  }

  function options(list, value, label) {
    return list.map((x) => `<option value="${x.id}"${x.id === value ? ' selected' : ''}>${esc(label(x))}</option>`).join('');
  }

  function upgradeRows() {
    const pc = state.pc;
    const ram = [8, 16, 32].map((gb) => `<label><input type="radio" name="ram" value="${gb}"${gb === pc.ramGb ? ' checked' : ''}><span>${gb}&nbsp;ГБ</span></label>`).join('');
    const hz = D.currentHz.map((h) => `<option value="${h}"${h === pc.hz ? ' selected' : ''}>${h}&nbsp;Гц</option>`).join('');
    const row = (slot, control) => `<div class="row" id="row-${slot}"><div class="row-c">${control}</div><p class="row-s"><span class="st"></span><span class="why"></span></p><div class="buy"></div></div>`;
    $('rows').innerHTML = [
      row('cpu', `<label for="cpu">Процессор</label><select id="cpu">${options(D.cpus, pc.cpuId, (c) => c.name)}</select>`),
      row('gpu', `<label for="gpu">Видеокарта</label><select id="gpu">${options(D.gpus, pc.gpuId, (g) => g.name)}</select>`),
      row('ram', `<span class="lbl" id="ram-l">Память</span><div class="seg seg-s" role="radiogroup" aria-labelledby="ram-l">${ram}</div>`),
      row('monitor', `<label for="hz">Монитор</label><select id="hz">${hz}</select>`),
    ].join('');
    $('parts-h').textContent = 'Твой компьютер';
  }

  function setRow(slot, status, why, buys) {
    const r = $(`row-${slot}`);
    r.dataset.state = status;
    r.querySelector('.st').textContent = { ok: 'Оставить', buy: 'Заменить', weak: 'Слабое место' }[status];
    r.querySelector('.why').textContent = why;
    r.querySelector('.buy').innerHTML = buys.map(product).join('');
  }

  function renderUpgrade() {
    const g = game();
    const l = level();
    const pc = state.pc;
    const res = E.recommendUpgrade(D, pc, { levelId: l.id, gameId: g.id, budget: state.budget });
    const now = E.estimateFps(D, pc, g.id);
    const t = res.target;
    const of = (slot) => res.purchases.filter((p) => p.slot === slot || (slot === 'cpu' && p.slot === 'board'));
    const status = (slot, weak) => (of(slot).length ? 'buy' : weak ? 'weak' : 'ok');

    setRow('cpu', status('cpu', now.cpuFps < t.fps), `тянет до ${num(now.cpuFps)} FPS`, of('cpu'));
    setRow('gpu', status('gpu', now.gpuFps < t.fps), `тянет до ${num(now.gpuFps)} FPS`, of('gpu'));
    setRow('ram', status('ram', pc.ramGb < t.ram), `для уровня нужно от ${t.ram} ГБ`, of('ram'));
    setRow('monitor', status('monitor', pc.hz < t.hz), `показывает до ${pc.hz} кадров в секунду, нужно от ${t.hz} Гц`, of('monitor'));

    const shownNow = Math.min(now.fps, pc.hz);
    const shownAfter = Math.min(res.fps, res.config.hz);
    const names = res.purchases.filter((p) => p.slot !== 'board').map((p) => SLOT[p.slot].toLowerCase()).join(', ');
    const title = {
      stay: 'Ничего покупать не нужно',
      upgrade: res.meets ? `Докупить: ${names}` : `Что можно взять за ${rub(state.budget)}`,
      nothing: 'За эти деньги ничего не улучшить',
    }[res.kind];
    const goal = res.meets
      ? '<p class="goal ok">Цель уровня закрыта</p>'
      : `<p class="goal bad">Цель уровня не закрыта${res.minBudget ? `. Нужно от ${rub(res.minBudget)}` : ''}</p>`;
    const after = res.kind === 'upgrade'
      ? `<div><dt>После покупки</dt><dd>${num(res.fps)} FPS, на экране ${num(shownAfter)}</dd></div>`
      : '';
    $('total').innerHTML = `
      <p class="t-for">${esc(g.short)}, уровень «${esc(l.name)}»</p>
      <h2 class="t-title" id="total-h">${esc(title)}</h2>
      ${res.cost ? `<p class="t-sum">${rub(res.cost)}</p>` : ''}
      <dl class="t-dl">
        <div><dt>Сейчас</dt><dd>${num(now.fps)} FPS, на экране ${num(shownNow)}</dd></div>
        ${after}
        <div><dt>Цель уровня</dt><dd>от ${num(t.fps)} FPS, монитор от ${t.hz} Гц</dd></div>
      </dl>
      ${goal}
      ${res.notes.map((n) => `<p class="note">${esc(n)}</p>`).join('')}
      <p class="t-foot">На экране не бывает больше кадров, чем герц у монитора. FPS примерные, 1080p. Цены Regard на ${D.priceDate}.</p>`;
  }

  function renderBuild() {
    const g = game();
    const l = level();
    const res = E.recommendBuild(D, { levelId: l.id, gameId: g.id, budget: state.budget, needMonitor: state.needMonitor });
    $('parts-h').textContent = 'Сборка';
    $('rows').innerHTML = res.purchases.length
      ? res.purchases.map((p) => `<div class="row row-b"><p class="slot">${SLOT[p.slot]}</p>${product(p)}</div>`).join('')
      : `<p class="empty">В бюджет ${rub(state.budget)} сборка для уровня «${esc(l.name)}» не помещается${res.minBudget ? `. Нужно от ${rub(res.minBudget)}` : ''}.</p>`;
    const t = res.target;
    $('total').innerHTML = `
      <p class="t-for">${esc(g.short)}, уровень «${esc(l.name)}»</p>
      <h2 class="t-title" id="total-h">${res.purchases.length ? 'Сборка с нуля' : 'Не хватает бюджета'}</h2>
      ${res.cost ? `<p class="t-sum">${rub(res.cost)}</p>` : ''}
      <dl class="t-dl">
        ${res.purchases.length ? `<div><dt>FPS в ${esc(g.short)}</dt><dd>около ${num(res.fps)}</dd></div>` : ''}
        ${res.config && res.config.hz ? `<div><dt>Монитор</dt><dd>${res.config.hz} Гц</dd></div>` : ''}
        <div><dt>Цель уровня</dt><dd>от ${num(t.fps)} FPS, монитор от ${t.hz} Гц</dd></div>
      </dl>
      ${res.meets ? '<p class="goal ok">Цель уровня закрыта</p>' : ''}
      ${(res.notes || []).map((n) => `<p class="note">${esc(n)}</p>`).join('')}
      <p class="t-foot">FPS примерные, 1080p. Цены Regard на ${D.priceDate}.</p>`;
  }

  // Свободных фото sh1ro, aspas и Derke на Wikimedia Commons нет: взяты фото организаторов с Liquipedia.
  const PHOTOS = {
    donk: ['TS.BigFARGO', 'CC BY-SA 4.0, Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Team_spirit_19.01.202531303_%D0%BA%D0%BE%D0%BF%D0%B8%D1%8F_(further_cropped).jpg'],
    zywoo: ['Esports Kingdom', 'CC BY 2.0, Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:IEM_Chicago_Final_Edits-9731_ZywOo_(48353577846)_(cropped).jpg'],
    m0nesy: ['G2 Esports', 'CC BY 3.0, Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:M0nesy.png'],
    niko: ['BLAST Premier', 'CC BY 3.0, Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:NiKo_2020_interview_crop.jpg'],
    ropz: ['Karrigan', 'CC BY 3.0, Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Ropz_at_IEM_Sydney_2023_-_01_(cropped).jpg'],
    sh1ro: ['Adela Sznajder / ESL', 'с разрешения ESL, Liquipedia', 'https://liquipedia.net/commons/File:Sh1ro_at_IEM_Rio_2026.jpg'],
    aspas: ['Riot Games', 'с разрешения Riot Games, Liquipedia', 'https://liquipedia.net/commons/File:MIBR_aspas_at_Valorant_Champions_-_Day_3.jpg'],
    derke: ['Colin Young-Wolff / Riot Games', 'с разрешения Riot Games, Liquipedia', 'https://liquipedia.net/commons/File:VIT_Derke_at_Valorant_Champions_2026.jpg'],
    tenz: ['Billgatenguyen', 'CC BY 4.0, Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:SEN_TENZ_2023.jpg'],
  };
  const ROWS = [['gpu', 'Видеокарта'], ['cpu', 'Процессор'], ['ram', 'Память'], ['monitor', 'Монитор'], ['board', 'Материнская плата'], ['psu', 'Блок питания']];
  const REST = ['ssd', 'case', 'cooler'];

  function cell(p) {
    const c = C.find(p.name);
    const img = c ? `<img src="${c.img}" alt="" width="56" height="56" loading="lazy">` : '';
    return `<td><div class="cell">${img}<span>${esc(p.name)}</span><b>${rub(p.price)}</b></div></td>`;
  }

  function renderBuilds() {
    const g = game();
    const builds = D.levels.map((l) => ({ l, b: E.typicalBuild(D, l.id, g.id) }));
    const hours = (l, i) => (l.maxHours === Infinity ? `больше ${num(D.levels[i - 1].maxHours)} ч` : `до ${num(l.maxHours)} ч`);
    $('builds-h').textContent = `Три сборки для ${g.short}`;
    const head = builds.map(({ l }, i) => `<th scope="col">${esc(l.name)}<span>${hours(l, i)}</span></th>`).join('');
    const rows = ROWS.map(([slot, name]) => `<tr><th scope="row">${name}</th>${builds.map(({ b }) => cell(b.purchases.find((p) => p.slot === slot))).join('')}</tr>`).join('');
    const rest = builds.map(({ b }) => {
      const sum = b.purchases.filter((p) => REST.includes(p.slot)).reduce((s, p) => s + p.price, 0);
      return `<td><div class="cell cell-rest"><span>SSD 1&nbsp;ТБ, корпус, башенный кулер</span><b>${rub(sum)}</b></div></td>`;
    }).join('');
    $('cmp').innerHTML = `
      <thead><tr><th scope="col"><span class="vh">Деталь</span></th>${head}</tr></thead>
      <tbody>${rows}<tr><th scope="row">Остальное</th>${rest}</tr></tbody>
      <tfoot>
        <tr><th scope="row">FPS в ${esc(g.short)}</th>${builds.map(({ b }) => `<td>около ${num(b.fps)}</td>`).join('')}</tr>
        <tr class="sum"><th scope="row">Итого</th>${builds.map(({ b }) => `<td>${rub(b.cost)}</td>`).join('')}</tr>
      </tfoot>`;
  }

  function renderPros() {
    const mine = D.gpus.find((x) => x.id === state.pc.gpuId);
    const g = game();
    const list = D.pros.filter((p) => p.game === g.id);
    const pros = list.length ? list : D.pros;
    $('pros-sub').textContent = list.length
      ? `Игроки ${g.short} по данным prosettings.net. Под видеокартой видно, во сколько раз она мощнее твоей ${mine.name}.`
      : `Для ${g.short} данных нет, ниже игроки CS2 и Valorant по prosettings.net.`;
    $('pro-list').innerHTML = pros.map((p) => {
      const key = p.name.toLowerCase();
      const photo = PHOTOS[key] ? `<img src="img/pros/${key}.webp" alt="" width="56" height="56">` : `<span class="ph" aria-hidden="true">${esc(p.name[0].toUpperCase())}</span>`;
      const ref = p.gpuId && D.gpus.find((x) => x.id === p.gpuId);
      const r = ref ? ref.perf / mine.perf : 0;
      const ratio = !ref ? 'нет в справочнике'
        : r >= 1.05 ? `в ${r.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} раза мощнее твоей`
        : r > 0.95 ? 'как твоя' : 'слабее твоей';
      return `<div class="pro">${photo}
        <div class="pro-n"><a href="${p.src}" target="_blank" rel="noopener">${esc(p.name)}</a><span>${esc(p.team)}</span></div>
        <div class="pro-c"><span class="k">Процессор</span>${esc(p.cpu)}</div>
        <div class="pro-c"><span class="k">Видеокарта</span>${esc(p.gpu)}<span class="r">${ratio}</span></div>
        <div class="pro-c"><span class="k">Монитор</span>${esc(p.monitor)}<span class="r">${p.hz}&nbsp;Гц</span></div>
      </div>`;
    }).join('');
  }

  function renderCredits() {
    $('credits').innerHTML = Object.entries(PHOTOS)
      .map(([k, [author, lic, url]]) => `${esc(D.pros.find((p) => p.name.toLowerCase() === k).name)}: <a href="${url}" target="_blank" rel="noopener">${esc(author)}</a>, ${lic}`)
      .join('; ') + '.';
  }

  function render() {
    renderBuilds();
    renderPros();
    const l = level();
    $('level-line').textContent = state.level === 'hours' ? `${num(state.hours)} ч в ${game().short}: уровень «${l.name}»` : '';
    $('hours-f').hidden = state.level !== 'hours';
    $('mon-f').hidden = state.mode !== 'build';
    if (state.mode === 'upgrade') renderUpgrade();
    else renderBuild();
  }

  function setMode(mode) {
    state.mode = mode;
    document.querySelector('h1').textContent = TITLE[mode];
    $('budget').value = state.budget;
    if (mode === 'upgrade') upgradeRows();
    render();
  }

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.name === 'mode') return setMode(el.value);
    if (el.name === 'game') state.gameId = el.value;
    else if (el.name === 'ram') state.pc.ramGb = Number(el.value);
    else if (el.id === 'cpu') state.pc.cpuId = el.value;
    else if (el.id === 'gpu') state.pc.gpuId = el.value;
    else if (el.id === 'hz') state.pc.hz = Number(el.value);
    else if (el.id === 'level') state.level = el.value;
    else if (el.id === 'need-mon') state.needMonitor = el.checked;
    else return;
    render();
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id !== 'hours' && el.id !== 'budget') return;
    const v = Math.max(0, Number(el.value) || 0);
    if (el.id === 'hours') state.hours = v;
    else state.budget = v;
    render();
  });

  $('price-date').textContent = D.priceDate;
  games();
  renderCredits();
  setMode('upgrade');
})();
