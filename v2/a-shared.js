// Общее для обеих страниц варианта A: форматы чисел и сводка трёх эталонных сборок.
(function () {
  const D = window.PCData;
  const E = window.PCEngine;
  const NB = ' ';
  const intFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const oneFmt = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const num = (n) => intFmt.format(Math.round(n)).replace(/ /g, NB);
  const rub = (n) => `${num(n)}${NB}₽`;
  const frameMs = (hz) => oneFmt.format(1000 / hz);

  const SLOT = {
    cpu: 'Процессор', board: 'Материнская плата', ram: 'Память', gpu: 'Видеокарта', monitor: 'Монитор',
    psu: 'Блок питания', ssd: 'Накопитель', case: 'Корпус', cooler: 'Кулер',
  };

  // Куда уходят деньги сборки: четыре главные статьи и всё остальное.
  const GROUPS = [
    { id: 'gpu', name: 'Видеокарта', slots: ['gpu'] },
    { id: 'monitor', name: 'Монитор', slots: ['monitor'] },
    { id: 'cpu', name: 'Процессор и плата', slots: ['cpu', 'board'] },
    { id: 'ram', name: 'Память', slots: ['ram'] },
    { id: 'rest', name: 'Остальное', slots: ['psu', 'ssd', 'case', 'cooler'] },
  ];

  function priceGroups(build) {
    return GROUPS.map((g) => ({
      ...g,
      sum: build.purchases.filter((p) => g.slots.includes(p.slot)).reduce((s, p) => s + p.price, 0),
    }));
  }

  function levelBuilds(gameId) {
    return D.levels.map((l) => ({ level: l, build: E.typicalBuild(D, l.id, gameId) }));
  }

  // Какая доля разницы в цене между первым и последним уровнем приходится на главные статьи.
  function mainShare(rows) {
    const first = priceGroups(rows[0].build);
    const last = priceGroups(rows[rows.length - 1].build);
    const diff = rows[rows.length - 1].build.cost - rows[0].build.cost;
    const main = last.filter((g) => g.id !== 'rest').reduce((s, g, i) => s + g.sum - first[i].sum, 0);
    return { diff, share: Math.round((main / diff) * 100) };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  window.AShared = { NB, num, rub, frameMs, SLOT, GROUPS, priceGroups, levelBuilds, mainShare, el };
})();
