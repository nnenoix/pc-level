// Вариант C: ответы на вопросы игрока. Чистые функции поверх PCData и PCEngine, без DOM.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CAnswers = api;
})(typeof self !== 'undefined' ? self : this, function () {
  const NB = ' ';
  const SHORT_WORDS = 'в|во|на|к|ко|с|со|у|о|об|и|а|но|до|от|по|за|из|не|ни|для|без|при|под|над|про';
  const SHORT_RE = new RegExp(`(^|[\\s(«])(${SHORT_WORDS}) `, 'gi');
  const UNIT_RE = /(\d) (?=₽|Гц|FPS|ГБ|мс|Вт|час|кадр|%|раз)/g;

  // Неразрывные пробелы после коротких слов и между числом и единицей.
  function typo(s) {
    const once = (t) => t.replace(SHORT_RE, (m, pre, w) => `${pre}${w}${NB}`);
    return once(once(String(s))).replace(UNIT_RE, `$1${NB}`);
  }

  const num = (n) => new Intl.NumberFormat('ru-RU').format(Math.round(n)).replace(/\s/g, NB);
  const rub = (n) => `${num(n)}${NB}₽`;
  const dec1 = (x) => x.toFixed(1).replace('.', ',');
  const frameMs = (hz) => dec1(1000 / hz);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function plural(n, one, few, many) {
    const a = n % 10;
    const b = n % 100;
    if (a === 1 && b !== 11) return one;
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
    return many;
  }

  function joinRu(list) {
    if (list.length < 2) return list.join('');
    return `${list.slice(0, -1).join(', ')} и ${list[list.length - 1]}`;
  }

  const byId = (list, id) => list.find((x) => x.id === id);
  const LIMIT_NOM = { cpu: 'процессор', gpu: 'видеокарта' };
  const LIMIT_ACC = { cpu: 'процессор', gpu: 'видеокарту' };
  const SLOT_ACC = { cpu: 'процессор', board: 'материнскую плату', ram: 'память', gpu: 'видеокарту', monitor: 'монитор', psu: 'блок питания', ssd: 'SSD', case: 'корпус', cooler: 'кулер' };
  const SLOT_NAME = { cpu: 'Процессор', board: 'Материнская плата', ram: 'Память', gpu: 'Видеокарта', monitor: 'Монитор', psu: 'Блок питания', ssd: 'Накопитель', case: 'Корпус', cooler: 'Охлаждение' };

  function levelFor(D, E, choice, hours) {
    return choice === 'hours' ? E.levelFromHours(D, Math.max(0, hours || 0)) : choice;
  }

  // «Хватит ли моего компьютера для CS2?»
  function enough(D, E, pc, levelId, gameId) {
    const f = E.estimateFps(D, pc, gameId);
    const t = E.targetOf(D, levelId, gameId);
    const level = byId(D.levels, levelId);
    const game = byId(D.games, gameId);
    const checks = [
      { key: 'fps', label: `Кадры в ${game.short}`, have: `около ${f.fps}`, need: `от ${t.fps}`, ok: f.fps >= t.fps },
      { key: 'hz', label: 'Монитор', have: `${pc.hz} Гц`, need: `от ${t.hz} Гц`, ok: pc.hz >= t.hz },
      { key: 'ram', label: 'Память', have: `${pc.ramGb} ГБ`, need: `от ${t.ram} ГБ`, ok: pc.ramGb >= t.ram },
    ];
    const weak = [];
    if (!checks[1].ok) weak.push('слабый монитор');
    if (!checks[2].ok) weak.push('мало памяти');
    const fpsOk = checks[0].ok;
    let title;
    let short;
    if (fpsOk && !weak.length) { title = 'Да, хватает.'; short = `Да, около ${f.fps} FPS`; }
    else if (fpsOk) { title = `Кадров хватает, но ${joinRu(weak)}.`; short = `Почти: ${joinRu(weak)}`; }
    else { title = 'Нет, кадров мало.'; short = `Нет: ${f.fps} FPS из ${t.fps}`; }
    const line = fpsOk
      ? `Около ${f.fps} FPS в ${game.short}, а уровню «${level.name}» нужно от ${t.fps}.`
      : `Около ${f.fps} FPS в ${game.short}, а уровню «${level.name}» нужно от ${t.fps}. Упор в ${LIMIT_ACC[f.bottleneck]}.`;
    return { ok: fpsOk && !weak.length, title: typo(title), short: typo(short), line: typo(line), checks, level, fps: f.fps, target: t };
  }

  // «Что у меня тормозит: процессор или видеокарта?»
  function limit(D, E, pc, gameId) {
    const rows = D.games.map((g) => ({ id: g.id, short: g.short, ...E.estimateFps(D, pc, g.id) }));
    const cur = rows.find((r) => r.id === gameId);
    const title = `${cap(LIMIT_NOM[cur.bottleneck])}.`;
    const line = cur.bottleneck === 'gpu'
      ? `В ${cur.short} процессор выдал бы около ${cur.cpuFps} FPS, а видеокарта отдаёт только ${cur.gpuFps}.`
      : `В ${cur.short} видеокарта потянула бы около ${cur.gpuFps} FPS, а процессор успевает только ${cur.cpuFps}.`;
    const other = rows.filter((r) => r.bottleneck !== cur.bottleneck).map((r) => r.short);
    const also = other.length
      ? `В ${joinRu(other)} наоборот: упор в ${LIMIT_ACC[cur.bottleneck === 'gpu' ? 'cpu' : 'gpu']}.`
      : '';
    const max = Math.max(...rows.map((r) => Math.max(r.cpuFps, r.gpuFps)));
    const ordered = [cur, ...rows.filter((r) => r !== cur)];
    return { title: typo(title), short: typo(`${cap(LIMIT_NOM[cur.bottleneck])} в ${cur.short}`), line: typo(line), also: typo(also), rows: ordered, max };
  }

  // Обновления экрана за 0,1 с: какие из них приносят новый кадр.
  function refreshSlots(hz, fps) {
    const n = Math.max(1, Math.round(hz / 10));
    const slots = [];
    for (let i = 0; i < n; i++) {
      const fresh = fps >= hz || Math.floor(((i + 1) * fps) / hz) > Math.floor((i * fps) / hz);
      slots.push(fresh);
    }
    return slots;
  }

  // «Нужен ли монитор на 240 Гц?»
  function monitor(D, E, pc, gameId, newHz) {
    const f = E.estimateFps(D, pc, gameId);
    const game = byId(D.games, gameId);
    const cur = pc.hz;
    const m = D.monitors.find((x) => x.hz === newHz);
    let kind;
    if (newHz <= cur) kind = 'already';
    else if (f.fps <= cur) kind = 'no';
    else kind = 'yes';
    const seenNow = Math.min(f.fps, cur);
    const seenNew = Math.min(f.fps, newHz);
    let title;
    let line;
    let short;
    if (kind === 'already') {
      title = 'У тебя уже не хуже.';
      line = `Твой монитор на ${cur} Гц. Он показывает до ${cur} кадров в секунду, а компьютер выдаёт около ${f.fps} в ${game.short}.`;
      short = `У тебя уже ${cur} Гц`;
    } else if (kind === 'no') {
      title = 'Пока нет.';
      line = `Компьютер выдаёт около ${f.fps} FPS в ${game.short}, и монитор на ${cur} Гц уже показывает их все. Сначала нужна ${LIMIT_NOM[f.bottleneck]} посильнее.`;
      short = `Пока нет, кадров меньше ${cur}`;
    } else {
      title = 'Да.';
      const tail = f.fps < newHz ? `На ${newHz} Гц увидишь все ${f.fps}.` : `На ${newHz} Гц увидишь ${newHz}.`;
      line = `Компьютер выдаёт около ${f.fps} FPS в ${game.short}, а монитор на ${cur} Гц показывает только ${cur} из них. ${tail}`;
      short = `Да: ${seenNew} ${plural(seenNew, 'кадр', 'кадра', 'кадров')} вместо ${seenNow}`;
    }
    const price = m && kind !== 'already' ? `Самый дешёвый такой в Regard: ${m.name} за ${rub(m.price)}.` : '';
    return {
      kind, title: typo(title), line: typo(line), short: typo(short), price: typo(price), fps: f.fps,
      rows: [
        { label: `Твой монитор, ${cur} Гц`, hz: cur, seen: seenNow, slots: refreshSlots(cur, f.fps) },
        { label: `Монитор на ${newHz} Гц`, hz: newHz, seen: seenNew, slots: refreshSlots(newHz, f.fps) },
      ],
    };
  }

  // «Что купить на 50 000 ₽?»
  function upgrade(D, E, pc, levelId, gameId, budget) {
    const r = E.recommendUpgrade(D, pc, { levelId, gameId, budget });
    const level = byId(D.levels, levelId);
    const game = byId(D.games, gameId);
    let title;
    let line;
    let short;
    if (r.kind === 'stay') {
      title = 'Ничего.';
      line = `Компьютер уже тянет уровень «${level.name}» в ${game.short}: около ${r.fps} FPS при цели ${r.target.fps}.`;
      short = 'Ничего не нужно';
    } else if (r.kind === 'nothing') {
      title = 'На эти деньги ничего не улучшить.';
      line = r.minBudget ? `Чтобы закрыть цель уровня «${level.name}», нужно от ${rub(r.minBudget)}.` : '';
      short = r.minBudget ? `Нужно от ${rub(r.minBudget)}` : 'Ничего не улучшить';
    } else {
      const names = r.purchases.map((p) => SLOT_ACC[p.slot]);
      title = `${cap(joinRu(names))} за ${rub(r.cost)}.`;
      line = r.meets
        ? `После этого уровень «${level.name}» закрыт: около ${num(r.fps)} FPS при цели ${r.target.fps}.`
        : `Цель уровня «${level.name}» закрыта не до конца, для неё нужно от ${rub(r.minBudget)}.`;
      const n = r.purchases.length;
      short = n === 1 ? `${cap(names[0])} за ${rub(r.cost)}` : `${n} ${plural(n, 'деталь', 'детали', 'деталей')} за ${rub(r.cost)}`;
    }
    const why = [];
    const slots = r.purchases.map((p) => p.slot);
    if (slots.includes('board')) why.push('Новый процессор не встанет в старую плату, поэтому в списке есть материнская плата.');
    if (slots.includes('ram') && pc.ramGb < 16) why.push('8 ГБ памяти мало для современных игр, отсюда подтормаживания.');
    for (const n of r.notes) why.push(n);
    return {
      kind: r.kind, title: typo(title), line: typo(line), short: typo(short), why: why.map(typo),
      purchases: r.purchases.map((p) => ({ slot: SLOT_NAME[p.slot], name: p.name, price: rub(p.price) })),
      total: rub(r.cost), fpsBefore: r.fpsBefore, fpsAfter: r.fps, targetFps: r.target.fps,
    };
  }

  function partsOf(b) {
    return b.purchases.map((p) => ({ key: p.slot, slot: SLOT_NAME[p.slot], name: p.name, price: rub(p.price) }));
  }

  // «Какой компьютер собрать с нуля?»
  function build(D, E, levelId, gameId, budget, needMonitor) {
    const r = E.recommendBuild(D, { levelId, gameId, budget, needMonitor });
    const level = byId(D.levels, levelId);
    const game = byId(D.games, gameId);
    if (r.kind === 'nothing') {
      const need = r.minBudget ? `Для уровня «${level.name}» нужно от ${rub(r.minBudget)}${needMonitor ? ' вместе с монитором' : ''}.` : 'Ни одна сборка из справочника не закрывает цель.';
      return { kind: 'nothing', title: typo(`На ${rub(budget)} не собрать.`), line: typo(need), short: typo(r.minBudget ? `Нужно от ${rub(r.minBudget)}` : 'Не собрать'), parts: [], alt: null };
    }
    const line = r.meets
      ? `Самая дешёвая сборка, которая закрывает цель: около ${num(r.fps)} FPS в ${game.short}. Из бюджета остаётся ${rub(budget - r.cost)}.`
      : `Лучшее, что влезает в бюджет: около ${num(r.fps)} FPS в ${game.short}. Для полной цели нужно от ${rub(r.minBudget)}.`;
    let alt = null;
    if (r.max && r.max.fps > r.fps) {
      const base = new Map(r.purchases.map((p) => [p.slot, p.name]));
      const changed = r.max.purchases.filter((p) => base.get(p.slot) !== p.name)
        .map((p) => ({ slot: SLOT_NAME[p.slot], from: base.get(p.slot) || 'нет', to: p.name }));
      alt = { line: typo(`Если потратить весь бюджет: около ${num(r.max.fps)} FPS за ${rub(r.max.cost)}.`), changed };
    }
    return {
      kind: 'build', meets: r.meets, title: typo(`Сборка за ${rub(r.cost)}.`), line: typo(line),
      short: typo(`${rub(r.cost)}, около ${num(r.fps)} FPS`), parts: partsOf(r), total: rub(r.cost), alt,
    };
  }

  // «На чём играют профи?»
  function pros(D, gameId, gpuId) {
    const own = byId(D.gpus, gpuId);
    const list = D.pros.filter((p) => p.game === gameId);
    const rows = (list.length ? list : D.pros).map((p) => {
      const g = p.gpuId ? byId(D.gpus, p.gpuId) : null;
      let cmp = 'этой карты нет в справочнике';
      if (g) {
        const k = g.perf / own.perf;
        if (k > 1.15) cmp = `в ${dec1(k)} раза мощнее твоей`;
        else if (k < 0.87) cmp = 'слабее твоей';
        else cmp = 'на уровне твоей';
      }
      return { name: p.name, team: p.team, game: byId(D.games, p.game).short, cpu: p.cpu, gpu: p.gpu, cmp: typo(cmp), monitor: p.monitor, hz: p.hz, src: p.src };
    });
    const minHz = Math.min(...rows.map((r) => r.hz));
    const game = byId(D.games, gameId);
    const title = `Монитор от ${minHz} Гц у каждого.`;
    const line = list.length
      ? `${rows.length} ${plural(rows.length, 'игрок', 'игрока', 'игроков')} ${game.short} по данным prosettings.net. Под каждой видеокартой видно, во сколько раз она мощнее твоей ${own.name}.`
      : `Про ${game.short} данных нет, вот профи CS2 и Valorant. Под каждой видеокартой видно, во сколько раз она мощнее твоей ${own.name}.`;
    return { title: typo(title), line: typo(line), short: typo(`Монитор от ${minHz} Гц у каждого`), rows, forGame: list.length > 0 };
  }

  // Для жюри: три эталонные сборки и куда уходит разница в цене.
  function levelsCompare(D, E, gameId) {
    const builds = D.levels.map((l) => ({ level: l, b: E.typicalBuild(D, l.id, gameId) }));
    const first = builds[0].b;
    const last = builds[builds.length - 1].b;
    const priceOf = (b, slot) => b.purchases.filter((p) => p.slot === slot).reduce((s, p) => s + p.price, 0);
    const MAIN = ['gpu', 'monitor', 'ram', 'cpu'];
    const total = last.cost - first.cost;
    const parts = MAIN.map((slot) => ({ slot, name: SLOT_NAME[slot], diff: priceOf(last, slot) - priceOf(first, slot) }));
    const mainSum = parts.reduce((s, p) => s + p.diff, 0);
    parts.push({ slot: 'rest', name: 'Остальное', diff: total - mainSum });
    return {
      builds: builds.map(({ level, b }) => ({
        id: level.id, name: level.name, cost: rub(b.cost), costRaw: b.cost, fps: b.fps, hz: b.config.hz,
        cpu: b.config.cpu.name, gpu: b.config.gpu.name, ram: b.config.ramGb,
        targetFps: level.targetFps, minHz: level.minHz,
      })),
      total: rub(total), totalRaw: total, share: Math.round((mainSum / total) * 100),
      parts: parts.map((p) => ({ ...p, price: rub(p.diff) })),
    };
  }

  return { typo, rub, num, frameMs, dec1, plural, levelFor, enough, limit, refreshSlots, monitor, upgrade, build, pros, levelsCompare };
});
