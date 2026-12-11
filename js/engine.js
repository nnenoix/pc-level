// Подбор железа: чистые функции над справочником из data.js.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PCEngine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  const RAM_FACTOR = { 8: 0.8, 16: 1, 32: 1.02 };
  const RAM_SIZES = [16, 32];
  const WEIGHT = { fps: 2, hz: 1, ram: 0.5 };

  function find(list, id, what) {
    const item = list.find((x) => x.id === id);
    if (!item) throw new Error(`Неизвестный ${what}: ${id}`);
    return item;
  }

  function level(data, id) { return find(data.levels, id, 'уровень'); }
  function game(data, id) { return find(data.games, id, 'игра'); }
  function cpu(data, id) { return find(data.cpus, id, 'процессор'); }
  function gpu(data, id) { return find(data.gpus, id, 'видеокарта'); }

  function levelFromHours(data, hours) {
    return data.levels.find((l) => hours < l.maxHours).id;
  }

  function fpsOf(theGame, theCpu, theGpu, ramGb) {
    const cpuFps = (theGame.cpuFps * theCpu.perf) / 100;
    const gpuFps = (theGame.gpuFps * theGpu.perf) / 100;
    const factor = RAM_FACTOR[ramGb] || 1;
    return {
      raw: Math.min(cpuFps, gpuFps) * factor,
      cpuFps: cpuFps * factor,
      gpuFps: gpuFps * factor,
      bottleneck: cpuFps < gpuFps ? 'cpu' : 'gpu',
    };
  }

  const round5 = (x) => Math.round(x / 5) * 5;

  function estimateFps(data, pc, gameId) {
    const f = fpsOf(game(data, gameId), cpu(data, pc.cpuId), gpu(data, pc.gpuId), pc.ramGb);
    return { fps: round5(f.raw), cpuFps: round5(f.cpuFps), gpuFps: round5(f.gpuFps), bottleneck: f.bottleneck };
  }

  function targetOf(data, levelId, gameId) {
    const l = level(data, levelId);
    const g = game(data, gameId);
    return { fps: Math.min(l.targetFps, g.fpsCap || Infinity), hz: l.minHz, ram: l.minRam };
  }

  // Оценка конфигурации: насколько она закрывает цель уровня.
  function evaluate(theGame, config, target) {
    const f = fpsOf(theGame, config.cpu, config.gpu, config.ramGb);
    const hz = config.hz == null ? Infinity : config.hz;
    const gain =
      WEIGHT.fps * Math.min(f.raw, target.fps) / target.fps +
      WEIGHT.hz * Math.min(hz, f.raw, target.hz) / target.hz +
      WEIGHT.ram * Math.min(config.ramGb, target.ram) / target.ram;
    const meets = f.raw >= target.fps && hz >= target.hz && config.ramGb >= target.ram;
    return { fps: f.raw, bottleneck: f.bottleneck, gain, meets };
  }

  function better(a, b) {
    if (Math.abs(a.gain - b.gain) > 1e-9) return a.gain > b.gain;
    if (a.cost !== b.cost) return a.cost < b.cost;
    return a.fps > b.fps;
  }

  function best(candidates, budget) {
    let top = null;
    for (const c of candidates) if (c.cost <= budget && (!top || better(c, top))) top = c;
    return top;
  }

  function cheapestMeeting(candidates) {
    let top = null;
    for (const c of candidates) if (c.meets && (!top || c.cost < top.cost)) top = c;
    return top ? top.cost : null;
  }

  function fastest(candidates, budget, gain) {
    let top = null;
    for (const c of candidates) {
      if (c.cost > budget || gain - c.gain > 1e-9) continue;
      if (!top || c.fps > top.fps || (c.fps === top.fps && c.cost < top.cost)) top = c;
    }
    return top;
  }

  function candidate(theGame, target, config, purchases) {
    const e = evaluate(theGame, config, target);
    const cost = purchases.reduce((s, p) => s + p.price, 0);
    return { config, purchases, cost, ...e };
  }

  function ramPurchase(data, platformId, gb) {
    const type = data.platforms[platformId].ramType;
    return { slot: 'ram', name: `Оперативная память ${type.toUpperCase()} ${gb} ГБ`, price: data.ram[type][gb] };
  }

  // Варианты процессора и памяти: смена платформы тянет за собой плату, а иной тип памяти — новую память.
  function cpuRamOptions(data, curCpu, curRam) {
    const options = [];
    const curPlatform = data.platforms[curCpu.platform];
    const sameRam = [curRam].concat(RAM_SIZES.filter((g) => g > curRam));
    const addRam = (c, gb) => (gb > curRam ? [ramPurchase(data, c.platform, gb)] : []);
    for (const gb of sameRam) options.push({ cpu: curCpu, ramGb: gb, purchases: addRam(curCpu, gb) });
    for (const c of data.cpus) {
      if (c.price == null || c.perf <= curCpu.perf) continue;
      const buyCpu = { slot: 'cpu', name: c.name, price: c.price };
      if (c.platform === curCpu.platform) {
        for (const gb of sameRam) options.push({ cpu: c, ramGb: gb, purchases: [buyCpu, ...addRam(c, gb)] });
        continue;
      }
      const p = data.platforms[c.platform];
      const board = { slot: 'board', name: `Материнская плата ${p.name}`, price: p.boardPrice };
      if (p.ramType === curPlatform.ramType) {
        for (const gb of sameRam) options.push({ cpu: c, ramGb: gb, purchases: [buyCpu, board, ...addRam(c, gb)] });
      } else {
        for (const gb of RAM_SIZES.filter((g) => g >= Math.min(Math.max(curRam, 16), 32))) {
          options.push({ cpu: c, ramGb: gb, purchases: [buyCpu, board, ramPurchase(data, c.platform, gb)] });
        }
      }
    }
    return options;
  }

  function gpuOptions(data, curGpu) {
    const opts = [{ gpu: curGpu, purchases: [] }];
    for (const g of data.gpus) {
      if (g.price != null && g.perf > curGpu.perf) opts.push({ gpu: g, purchases: [{ slot: 'gpu', name: g.name, price: g.price }] });
    }
    return opts;
  }

  function monitorOptions(data, curHz) {
    const opts = curHz == null ? [] : [{ hz: curHz, purchases: [] }];
    for (const m of data.monitors) {
      if (curHz == null || m.hz > curHz) opts.push({ hz: m.hz, purchases: [{ slot: 'monitor', name: m.name, price: m.price }] });
    }
    return opts;
  }

  function upgradeCandidates(data, pc, theGame, target) {
    const list = [];
    const cr = cpuRamOptions(data, cpu(data, pc.cpuId), pc.ramGb);
    const gs = gpuOptions(data, gpu(data, pc.gpuId));
    const ms = monitorOptions(data, pc.hz);
    for (const a of cr) for (const g of gs) for (const m of ms) {
      const config = { cpu: a.cpu, gpu: g.gpu, ramGb: a.ramGb, hz: m.hz };
      list.push(candidate(theGame, target, config, [...a.purchases, ...g.purchases, ...m.purchases]));
    }
    return list;
  }

  function notesFor(choice) {
    const notes = [];
    const has = (slot) => choice.purchases.some((p) => p.slot === slot);
    if (has('gpu') && !has('psu') && choice.config.gpu.psu) {
      notes.push(`Проверь блок питания: для ${choice.config.gpu.name} нужен блок от ${choice.config.gpu.psu} Вт.`);
    }
    return notes;
  }

  function present(kind, choice, extra) {
    return {
      kind,
      config: { cpu: choice.config.cpu, gpu: choice.config.gpu, ramGb: choice.config.ramGb, hz: choice.config.hz },
      purchases: choice.purchases,
      cost: choice.cost,
      fps: round5(choice.fps),
      bottleneck: choice.bottleneck,
      meets: choice.meets,
      notes: notesFor(choice),
      ...extra,
    };
  }

  function recommendUpgrade(data, pc, req) {
    const theGame = game(data, req.gameId);
    const target = targetOf(data, req.levelId, req.gameId);
    const list = upgradeCandidates(data, pc, theGame, target);
    const current = list[0];
    const extra = { target, fpsBefore: round5(current.fps), minBudget: cheapestMeeting(list) };
    if (current.meets) return present('stay', current, extra);
    const choice = best(list, req.budget);
    return present(choice.cost === 0 ? 'nothing' : 'upgrade', choice, extra);
  }

  function buildCandidates(data, req, theGame, target) {
    const list = [];
    const ramGb = target.ram;
    const fixed = [
      { slot: 'ssd', name: 'SSD NVMe 1 ТБ', price: data.parts.ssd },
      { slot: 'case', name: 'Корпус с хорошим продувом', price: data.parts.case },
      { slot: 'cooler', name: 'Башенный кулер', price: data.parts.cooler },
    ];
    const monitors = req.needMonitor ? monitorOptions(data, null) : [{ hz: null, purchases: [] }];
    for (const c of data.cpus) {
      if (c.price == null) continue;
      const p = data.platforms[c.platform];
      if (p.boardPrice == null) continue;
      const base = [
        { slot: 'cpu', name: c.name, price: c.price },
        { slot: 'board', name: `Материнская плата ${p.name}`, price: p.boardPrice },
        ramPurchase(data, c.platform, ramGb),
      ];
      for (const g of data.gpus) {
        if (g.price == null) continue;
        const big = (g.psu || 0) > 650;
        const psu = { slot: 'psu', name: big ? 'Блок питания 850 Вт' : 'Блок питания 650 Вт', price: big ? data.parts.psu850 : data.parts.psu650 };
        for (const m of monitors) {
          const config = { cpu: c, gpu: g, ramGb, hz: m.hz };
          const purchases = [...base, { slot: 'gpu', name: g.name, price: g.price }, psu, ...fixed, ...m.purchases];
          list.push(candidate(theGame, target, config, purchases));
        }
      }
    }
    return list;
  }

  function recommendBuild(data, req) {
    const theGame = game(data, req.gameId);
    const target = targetOf(data, req.levelId, req.gameId);
    const list = buildCandidates(data, req, theGame, target);
    const minBudget = cheapestMeeting(list);
    const choice = best(list, req.budget);
    if (!choice) return { kind: 'nothing', target, minBudget, meets: false, purchases: [], cost: 0 };
    const top = fastest(list, req.budget, choice.gain);
    const max = top && top.fps > choice.fps * 1.05 ? present('build', top, {}) : null;
    return present('build', choice, { target, minBudget, max: max || present('build', choice, {}) });
  }

  // Лучшая сборка в типичном бюджете уровня, но не дешевле минимальной, что закрывает цель.
  function typicalBuild(data, levelId, gameId) {
    const req = { levelId, gameId, needMonitor: true };
    const inBudget = recommendBuild(data, { ...req, budget: level(data, levelId).budget });
    if (inBudget.meets) return inBudget.max;
    const enough = inBudget.minBudget == null ? Infinity : inBudget.minBudget;
    return recommendBuild(data, { ...req, budget: enough }).max;
  }

  return { levelFromHours, estimateFps, recommendUpgrade, recommendBuild, typicalBuild, targetOf };
});
