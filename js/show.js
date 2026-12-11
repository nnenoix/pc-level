(function () {
  const D = window.PCData;
  const E = window.PCEngine;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { ms } = window.PCUi;

  // Контур водянки: насос, видеокарта, процессор, радиатор и обратно в резервуар.
  const LOOP = [[307, 330], [307, 342], [220, 342], [220, 284], [84, 284], [84, 230], [150, 230], [150, 110], [76, 110], [76, 60], [284, 60], [284, 110], [307, 110], [307, 140]];

  function roundedPath(points, r) {
    let d = `M${points[0][0]} ${points[0][1]}`;
    for (let i = 1; i < points.length - 1; i++) {
      const [px, py] = points[i - 1];
      const [x, y] = points[i];
      const [nx, ny] = points[i + 1];
      const inLen = Math.hypot(x - px, y - py);
      const outLen = Math.hypot(nx - x, ny - y);
      const k = Math.min(r, inLen / 2, outLen / 2);
      const ax = x - ((x - px) / inLen) * k;
      const ay = y - ((y - py) / inLen) * k;
      const bx = x + ((nx - x) / outLen) * k;
      const by = y + ((ny - y) / outLen) * k;
      d += ` L${ax} ${ay} Q${x} ${y} ${bx} ${by}`;
    }
    const last = points[points.length - 1];
    return `${d} L${last[0]} ${last[1]}`;
  }

  function lengthNear(path, total, x, y) {
    for (let s = 0; s <= total; s += 2) {
      const p = path.getPointAtLength(s);
      if (Math.hypot(p.x - x, p.y - y) < 4) return s;
    }
    return total;
  }

  function animate(duration, step) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      function frame(now) {
        const k = Math.min(1, (now - t0) / duration);
        step(k);
        if (k < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  const ease = (k) => 1 - Math.pow(1 - k, 3);
  const wait = (t) => new Promise((r) => setTimeout(r, t));

  function light(step) {
    const chip = $(`#chips [data-step="${step}"]`);
    if (chip) chip.classList.add('lit');
    if (step === 'gpu') { $('#gpu-block').classList.add('lit'); $('.gpu-edge').classList.add('lit'); }
    if (step === 'cpu') { $('#cpu-block').classList.add('lit'); $('#cpu-core').classList.add('lit'); }
    if (step === 'rad') $('#rad').classList.add('lit');
  }

  function buildFans() {
    const ns = 'http://www.w3.org/2000/svg';
    $$('.fan-wrap').forEach((wrap) => {
      const ring = wrap.querySelector('.fan-ring');
      const cx = Number(ring.getAttribute('cx'));
      const cy = Number(ring.getAttribute('cy'));
      const fan = wrap.querySelector('.fan');
      for (let i = 0; i < 7; i++) {
        const blade = document.createElementNS(ns, 'ellipse');
        blade.setAttribute('cx', cx);
        blade.setAttribute('cy', cy - 7.5);
        blade.setAttribute('rx', 3);
        blade.setAttribute('ry', 6.5);
        blade.setAttribute('transform', `rotate(${(360 / 7) * i} ${cx} ${cy}) rotate(28 ${cx} ${cy - 7.5})`);
        fan.append(blade);
      }
      const hub = document.createElementNS(ns, 'circle');
      hub.setAttribute('class', 'hub');
      hub.setAttribute('cx', cx);
      hub.setAttribute('cy', cy);
      hub.setAttribute('r', 3.5);
      fan.append(hub);
    });
  }

  function startParticles(path, total) {
    const group = $('#particles');
    const ns = 'http://www.w3.org/2000/svg';
    const dots = Array.from({ length: 12 }, (_, i) => {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('r', i % 3 === 0 ? '2.6' : '1.8');
      group.append(c);
      return { c, offset: (total / 12) * i };
    });
    const speed = 90; // единиц пути в секунду
    function frame(now) {
      for (const d of dots) {
        const p = path.getPointAtLength((d.offset + (now / 1000) * speed) % total);
        d.c.setAttribute('cx', p.x.toFixed(1));
        d.c.setAttribute('cy', p.y.toFixed(1));
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  async function runPc() {
    const d = roundedPath(LOOP, 12);
    ['#tube', '#liquid', '#flow'].forEach((s) => $(s).setAttribute('d', d));
    const liquid = $('#liquid');
    const total = liquid.getTotalLength();
    const marks = [
      ['gpu', lengthNear(liquid, total, 196, 284)],
      ['cpu', lengthNear(liquid, total, 150, 204)],
      ['rad', lengthNear(liquid, total, 76, 76)],
    ];
    liquid.style.strokeDasharray = `${total} ${total}`;
    liquid.style.strokeDashoffset = String(total);
    const fill = $('#res-fill');

    if (reduced) {
      liquid.style.strokeDashoffset = '0';
      fill.setAttribute('y', '142');
      fill.setAttribute('height', '186');
      ['pump', 'gpu', 'cpu', 'rad'].forEach(light);
      $('#pc').classList.add('flowing');
      $('#pc-note').classList.add('on');
      return;
    }

    await wait(500);
    light('pump');
    await animate(900, (k) => {
      const h = 186 * ease(k);
      fill.setAttribute('y', String(328 - h));
      fill.setAttribute('height', String(h));
    });
    let next = 0;
    await animate(3600, (k) => {
      const drawn = total * k;
      liquid.style.strokeDashoffset = String(total - drawn);
      while (next < marks.length && drawn >= marks[next][1]) light(marks[next++][0]);
    });
    $('#pc').classList.add('flowing');
    startParticles(liquid, total);
    $('#pc-note').classList.add('on');
  }

  function setupLanes() {
    const lanes = D.levels.map((l) => ({ label: `${l.name}: ${l.minHz} Гц`, fps: l.minHz }));
    window.PCLanes.mount($('#lanes'), lanes, { slow: 8 });
  }

  // Дуэль: худший случай ожидания следующего кадра на мониторе уровня, замедлено в 100 раз.
  function setupDuel() {
    const SLOW = 100;
    const box = $('#duel-rows');
    const rows = D.levels.map((l) => {
      const row = document.createElement('div');
      row.className = 'duel-row';
      row.innerHTML = '<div class="meter-label"><span></span><b></b></div><div class="duel-track"><div class="duel-fill"></div><div class="duel-enemy"></div></div>';
      row.querySelector('span').textContent = `${l.name}, ${l.minHz} Гц`;
      box.append(row);
      return { l, row, fill: row.querySelector('.duel-fill'), time: row.querySelector('b') };
    });
    const slowest = D.levels[0].minHz;
    const fastestHz = D.levels[D.levels.length - 1].minHz;
    const result = $('#duel-result');

    function reset() {
      result.textContent = '';
      for (const r of rows) {
        r.row.classList.remove('seen');
        r.fill.style.transition = 'none';
        r.fill.style.width = '0';
        r.time.textContent = 'ждёт кадр…';
      }
    }

    async function play() {
      reset();
      await wait(400);
      const maxMs = 1000 / slowest;
      const jobs = rows.map((r) => {
        const frameMs = 1000 / r.l.minHz;
        const pct = (frameMs / maxMs) * 100;
        r.fill.style.transition = `width ${frameMs * SLOW}ms linear`;
        r.fill.style.width = `${pct}%`;
        r.row.querySelector('.duel-enemy').style.left = `max(6px, calc(${pct}% - 28px))`;
        return wait(frameMs * SLOW).then(() => {
          r.row.classList.add('seen');
          r.time.textContent = `увидел через ${ms(r.l.minHz)} мс`;
        });
      });
      await Promise.all(jobs);
      const gap = (1000 / slowest - 1000 / fastestHz).toFixed(1).replace('.', ',');
      result.textContent = `Киберспортсмен видит соперника до ${gap} мс раньше новичка. В дуэли это решает, кто выстрелит первым.`;
    }

    let played = false;
    new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !played) { played = true; play(); }
    }, { threshold: 0.5 }).observe($('#duel'));
    $('#duel-again').addEventListener('click', play);
    reset();
  }

  function countUp(node, to, format) {
    if (reduced) { node.textContent = format(to); return; }
    animate(1400, (k) => { node.textContent = format(to * ease(k)); });
  }

  function setupTiers() {
    const box = $('#tiers');
    const cells = [];
    for (const l of D.levels) {
      const ref = E.typicalBuild(D, l.id, 'cs2');
      const card = document.createElement('article');
      card.className = 'tier';
      card.innerHTML = '<h3></h3><p class="muted"></p><div class="stats"><div class="stat"><b data-k="fps">0</b><small>кадров/с</small></div><div class="stat"><b data-k="hz">0</b><small>Гц монитор</small></div><div class="stat"><b data-k="cost">0</b><small>сборка</small></div></div>';
      card.querySelector('h3').textContent = l.name;
      card.querySelector('p').textContent = l.needs;
      box.append(card);
      cells.push({ card, fps: ref.fps, hz: l.minHz, cost: ref.cost });
    }
    let done = false;
    new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting || done) return;
      done = true;
      for (const c of cells) {
        countUp(c.card.querySelector('[data-k=fps]'), c.fps, (v) => String(Math.round(v / 5) * 5));
        countUp(c.card.querySelector('[data-k=hz]'), c.hz, (v) => String(Math.round(v)));
        countUp(c.card.querySelector('[data-k=cost]'), c.cost, (v) => `${Math.round(v / 1000)} тыс. ₽`);
      }
    }, { threshold: 0.4 }).observe(box);
  }

  $('#to-site').href = `index.html?theme=${window.PCTheme.get()}#pick`;
  buildFans();
  runPc();
  setupLanes();
  setupDuel();
  setupTiers();
  window.PCUi.reveal();
})();
