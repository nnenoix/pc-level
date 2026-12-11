// Компьютер с водянкой, вид сбоку через стекло. Перед корпуса справа, задняя стенка слева.
(function () {
  const NS = 'http://www.w3.org/2000/svg';

  // Контур: насос, видеокарта, процессор, радиатор, резервуар. Участки внутри деталей закрыты самими деталями.
  const LOOP = [
    [259, 318], [259, 336], [226, 336], [226, 262], [226, 244], [206, 244], [206, 226],
    [206, 196], [130, 196], [130, 159], [130, 111], [130, 38], [298, 38], [298, 52],
    [298, 300], [284, 300], [272, 300], [259, 300], [259, 318],
  ];
  // Первый шаг идёт до прорисовки контура, у него нет точки на трубке.
  const STEPS = [
    { text: 'Жидкость заливают в резервуар' },
    { at: [259, 330], text: 'Насос гонит её по трубкам' },
    { at: [226, 268], text: 'Она забирает тепло у видеокарты', part: 'gpu' },
    { at: [130, 162], text: 'Потом у процессора', part: 'cpu' },
    { at: [298, 46], text: 'В радиаторе она остывает, вентиляторы выдувают тепло из корпуса', part: 'rad' },
  ];
  // После видеокарты жидкость тёплая, после процессора горячая, в радиаторе снова холодная.
  const HEAT = [
    { id: 'rig-warm', from: [206, 220], to: [130, 150] },
    { id: 'rig-hot', from: [130, 150], to: [298, 60] },
  ];
  const AIR_Y = [98, 182, 266];
  const FITTINGS = [[259, 325, 'v'], [226, 271, 'v'], [206, 217, 'v'], [130, 163, 'v'], [130, 107, 'v'], [298, 43, 'v'], [281, 300, 'h'], [275, 300, 'h']];

  const SVG = `
<svg viewBox="0 0 360 470" class="rig" role="img" aria-label="Компьютер с водяным охлаждением">
  <defs>
    <clipPath id="rig-res-clip"><rect x="248" y="122" width="22" height="176" rx="4"/></clipPath>
    <linearGradient id="rig-glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="rig-metal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5b616b"/><stop offset="1" stop-color="#3a3f47"/>
    </linearGradient>
    <pattern id="rig-fins" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1.1" fill="#000" fill-opacity=".45"/></pattern>
    <pattern id="rig-vent" width="9" height="7" patternUnits="userSpaceOnUse"><rect width="6" height="2.4" rx="1.2" fill="#000" fill-opacity=".4"/></pattern>
    <pattern id="rig-sink" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="1.6" height="4" fill="#000" fill-opacity=".35"/></pattern>
  </defs>
  <rect class="r-foot" x="34" y="450" width="44" height="9" rx="2"/>
  <rect class="r-foot" x="282" y="450" width="44" height="9" rx="2"/>
  <rect class="r-case" x="10" y="12" width="340" height="440" rx="10"/>
  <rect class="r-inner" x="18" y="20" width="324" height="424" rx="6"/>
  <rect class="r-fan-edge" x="22" y="62" width="14" height="90" rx="3"/>
  <g class="r-bracket">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="22" y="${226 + i * 15}" width="11" height="11" rx="1.5"/>`).join('')}</g>
  <rect class="r-pcb" x="40" y="54" width="196" height="276" rx="3"/>
  <rect class="r-io" x="40" y="54" width="18" height="102" rx="2"/>
  <path class="r-sink" d="M62 66h92v18h-74v86h-18z"/>
  <path d="M62 66h92v18h-74v86h-18z" fill="url(#rig-sink)"/>
  <g class="r-ram">${[0, 1, 2, 3].map((i) => `<rect x="${176 + i * 11}" y="80" width="8" height="106" rx="1.5"/><rect class="r-ram-top" x="${176 + i * 11}" y="80" width="8" height="10" rx="1.5"/>`).join('')}</g>
  <rect class="r-sink" x="74" y="204" width="96" height="13" rx="2"/>
  <rect x="74" y="204" width="96" height="13" rx="2" fill="url(#rig-sink)"/>
  <rect class="r-sink" x="174" y="278" width="42" height="32" rx="3"/>
  <rect class="r-port" x="224" y="108" width="11" height="64" rx="2"/>
  <path class="r-cable" d="M234 140H246V348"/>

  <path class="r-tube" id="rig-tube"/>
  <path class="r-coolant" id="rig-coolant"/>
  <path class="r-coolant r-warm" id="rig-warm"/>
  <path class="r-coolant r-hot" id="rig-hot"/>
  <path class="r-streak" id="rig-streak"/>
  <g id="rig-bubbles"></g>

  <rect class="r-gpu" x="36" y="226" width="168" height="36" rx="3"/>
  <rect class="r-window" id="rig-gpu" x="54" y="232" width="132" height="24" rx="5"/>
  <rect class="r-terminal" x="198" y="220" width="40" height="48" rx="5"/>
  <rect class="r-edge" x="36" y="262" width="202" height="4" rx="1"/>
  <circle class="r-block" cx="130" cy="135" r="25"/>
  <circle class="r-window" id="rig-cpu" cx="130" cy="135" r="15"/>
  <circle class="r-screw" cx="111" cy="116" r="2.2"/><circle class="r-screw" cx="149" cy="116" r="2.2"/>
  <circle class="r-screw" cx="111" cy="154" r="2.2"/><circle class="r-screw" cx="149" cy="154" r="2.2"/>

  <rect class="r-tank" x="283" y="46" width="32" height="14" rx="3"/>
  <rect class="r-core" id="rig-rad" x="286" y="60" width="26" height="248"/>
  <rect x="286" y="60" width="26" height="248" fill="url(#rig-fins)"/>
  <rect class="r-tank" x="283" y="306" width="32" height="14" rx="3"/>
  <g class="r-fans">${[0, 1, 2].map((i) => `<rect x="316" y="${58 + i * 84}" width="17" height="80" rx="3"/><rect class="r-hub" x="321" y="${92 + i * 84}" width="7" height="12" rx="1.5"/>`).join('')}</g>
  <g class="r-air" id="rig-air">${AIR_Y.map((y, i) => [-10, 0, 10].map((dy) => `<path d="M337 ${y + dy}h7" style="animation-delay:${i * 150}ms"/>`).join('')).join('')}</g>

  <rect class="r-res" x="246" y="116" width="26" height="186" rx="5"/>
  <g clip-path="url(#rig-res-clip)"><rect class="r-res-fill" id="rig-res-fill" x="248" y="298" width="22" height="0"/></g>
  <rect class="r-res-hi" x="251" y="124" width="2.5" height="168" rx="1"/>
  <rect class="r-cap" x="243" y="108" width="32" height="10" rx="2"/>
  <rect class="r-pump" x="240" y="300" width="38" height="24" rx="4"/>
  <g class="r-fit">${FITTINGS.map(([x, y, o]) => (o === 'v' ? `<rect x="${x - 7}" y="${y - 4}" width="14" height="8" rx="2"/>` : `<rect x="${x - 4}" y="${y - 7}" width="8" height="14" rx="2"/>`)).join('')}</g>

  <rect class="r-shroud" x="18" y="350" width="324" height="94"/>
  <rect x="40" y="374" width="130" height="48" fill="url(#rig-vent)"/>
  <rect class="r-shroud-line" x="18" y="350" width="324" height="2"/>
  <polygon class="r-glass" points="18,20 210,20 18,320" fill="url(#rig-glass)"/>
</svg>`;

  const CSS = `
.rig { display: block; width: 100%; height: auto; }
.rig .r-case { fill: #23262b; stroke: #3a3e45; stroke-width: 2; }
.rig .r-inner { fill: #1a1c20; }
.rig .r-foot { fill: #111214; }
.rig .r-fan-edge, .rig .r-fans rect { fill: #121316; stroke: #33373e; }
.rig .r-fans .r-hub { fill: #2c3036; stroke: none; }
.rig .r-bracket rect { fill: #2d3138; }
.rig .r-pcb { fill: #202329; stroke: #2b2f36; }
.rig .r-io { fill: #2c3037; }
.rig .r-sink { fill: url(#rig-metal); }
.rig .r-ram rect { fill: #2f343c; }
.rig .r-ram .r-ram-top { fill: #474d57; }
.rig .r-port { fill: #2a2d33; stroke: #3b4048; }
.rig .r-cable { fill: none; stroke: #2b2e34; stroke-width: 12; stroke-linecap: round; stroke-linejoin: round; }
.rig .r-tube { fill: none; stroke: #fff; stroke-opacity: .14; stroke-width: 10; stroke-linecap: round; stroke-linejoin: round; }
.rig .r-coolant { fill: none; stroke: var(--coolant, #3b8cff); stroke-width: 6.5; stroke-linecap: round; stroke-linejoin: round; }
.rig .r-coolant.r-warm { stroke: var(--coolant-warm, #e0a43a); stroke-linecap: butt; }
.rig .r-coolant.r-hot { stroke: var(--coolant-hot, #e5603a); stroke-linecap: butt; }
.rig .r-streak { fill: none; stroke: #fff; stroke-opacity: 0; stroke-width: 1.3; stroke-dasharray: 8 30; stroke-linecap: round; }
.rig.flowing .r-streak { stroke-opacity: .35; }
.rig .r-air path { fill: none; stroke: var(--coolant-hot, #e5603a); stroke-width: 2; stroke-linecap: round; opacity: 0; }
@media (prefers-reduced-motion: no-preference) {
  .rig.flowing .r-streak { animation: rig-flow 1.6s linear infinite; }
  .rig .r-air.go path { animation: rig-air 1.2s cubic-bezier(0.23, 1, 0.32, 1) 3 both; }
}
@keyframes rig-flow { to { stroke-dashoffset: -38; } }
@keyframes rig-air { from { opacity: .7; transform: translateX(0); } to { opacity: 0; transform: translateX(9px); } }
.rig #rig-bubbles circle { fill: #fff; fill-opacity: .75; }
.rig .r-gpu { fill: #2b2f36; stroke: #3a3f47; }
.rig .r-edge { fill: #121316; }
.rig .r-terminal, .rig .r-block { fill: #3a3f47; stroke: #50565f; }
.rig .r-window { fill: var(--coolant, #3b8cff); fill-opacity: 0; stroke: #fff; stroke-opacity: .18; transition: fill-opacity .8s; }
.rig .r-window.on { fill-opacity: .8; }
.rig .r-screw { fill: #23262b; }
.rig .r-tank { fill: #2f333a; stroke: #444a52; }
.rig .r-core { fill: #6b717a; }
.rig .r-res { fill: #fff; fill-opacity: .06; stroke: #fff; stroke-opacity: .28; }
.rig .r-res-fill { fill: var(--coolant, #3b8cff); fill-opacity: .85; }
.rig .r-res-hi { fill: #fff; fill-opacity: .18; }
.rig .r-cap, .rig .r-pump { fill: #3a3f47; stroke: #50565f; }
.rig .r-fit rect { fill: #8a9099; }
.rig .r-shroud { fill: #202328; }
.rig .r-shroud-line { fill: #2e3238; }
.rig.paused .r-streak { animation-play-state: paused; }
.rig.light .r-case { fill: #fff; stroke: #c4c4ca; }
.rig.light .r-inner { fill: #f7f7f8; }
.rig.light .r-foot { fill: #b9b9c0; }
.rig.light .r-fan-edge, .rig.light .r-fans rect { fill: #e6e6ea; stroke: #c4c4ca; }
.rig.light .r-fans .r-hub { fill: #c4c4ca; }
.rig.light .r-bracket rect, .rig.light .r-io, .rig.light .r-port { fill: #e1e1e5; stroke: #cfcfd4; }
.rig.light .r-pcb { fill: #eeeef1; stroke: #d7d7dc; }
.rig.light .r-sink { fill: #cfd0d6; }
.rig.light .r-ram rect { fill: #dcdce1; }
.rig.light .r-ram .r-ram-top { fill: #c4c4ca; }
.rig.light .r-cable { stroke: #dcdce1; }
.rig.light .r-tube { stroke: #000; stroke-opacity: .07; }
.rig.light .r-gpu { fill: #e4e4e8; stroke: #c4c4ca; }
.rig.light .r-edge { fill: #c4c4ca; }
.rig.light .r-terminal, .rig.light .r-block, .rig.light .r-cap, .rig.light .r-pump { fill: #d6d6db; stroke: #b4b4bb; }
.rig.light .r-window { stroke: #000; stroke-opacity: .15; }
.rig.light .r-screw { fill: #a9a9b1; }
.rig.light .r-tank { fill: #d6d6db; stroke: #b4b4bb; }
.rig.light .r-core { fill: #c9c9cf; }
.rig.light .r-res { fill: #fff; stroke: #b4b4bb; stroke-opacity: 1; }
.rig.light .r-res-hi { fill: #fff; fill-opacity: .7; }
.rig.light .r-fit rect { fill: #9a9aa3; }
.rig.light .r-shroud { fill: #ececef; }
.rig.light .r-shroud-line { fill: #d7d7dc; }
.rig.light .r-glass { display: none; }`;

  function roundedPath(points, r) {
    let d = `M${points[0][0]} ${points[0][1]}`;
    for (let i = 1; i < points.length - 1; i++) {
      const [px, py] = points[i - 1];
      const [x, y] = points[i];
      const [nx, ny] = points[i + 1];
      const inLen = Math.hypot(x - px, y - py);
      const outLen = Math.hypot(nx - x, ny - y);
      const k = Math.min(r, inLen / 2, outLen / 2);
      d += ` L${x - ((x - px) / inLen) * k} ${y - ((y - py) / inLen) * k} Q${x} ${y} ${x + ((nx - x) / outLen) * k} ${y + ((ny - y) / outLen) * k}`;
    }
    const last = points[points.length - 1];
    return `${d} L${last[0]} ${last[1]}`;
  }

  function lengthNear(path, total, [x, y]) {
    for (let s = 0; s <= total; s += 2) {
      const p = path.getPointAtLength(s);
      if (Math.hypot(p.x - x, p.y - y) < 5) return s;
    }
    return total;
  }

  function animate(duration, step) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      function frame(now) {
        const k = Math.max(0, Math.min(1, (now - t0) / duration));
        step(k);
        if (k < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  function bubbles(svg, path, total) {
    const group = svg.querySelector('#rig-bubbles');
    const list = Array.from({ length: 16 }, (_, i) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', String(1 + (i % 3) * 0.5));
      group.append(c);
      return { c, offset: (total / 16) * i + (i % 4) * 7 };
    });
    let raf = 0;
    let t = 0;
    let last = 0;
    function frame(now) {
      // На паузе время пузырьков стоит, поэтому после неё они не прыгают.
      if (last && !svg.classList.contains('paused')) t += now - last;
      last = now;
      for (const b of list) {
        const p = path.getPointAtLength((b.offset + (t / 1000) * 70) % total);
        b.c.setAttribute('cx', (p.x + Math.sin(b.offset + t / 300) * 1.2).toFixed(1));
        b.c.setAttribute('cy', (p.y + Math.cos(b.offset + t / 340) * 1.2).toFixed(1));
      }
      raf = requestAnimationFrame(frame);
    }
    // Пузырьки считаются, только пока компьютер на экране.
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (e.isIntersecting) raf = requestAnimationFrame(frame);
    }).observe(svg);
  }

  // Участок контура от a до b, уже прорисованный до drawn.
  function showSegment(el, total, a, b, drawn) {
    el.style.strokeDasharray = `0 ${a} ${Math.max(0, Math.min(drawn, b) - a)} ${total}`;
  }

  // onStep(i) получает номер текущего шага в STEPS; -1, когда анимации нет и все шаги видны сразу.
  async function mount(box, opts) {
    const onStep = (opts && opts.onStep) || (() => {});
    if (!document.getElementById('rig-css')) {
      const style = document.createElement('style');
      style.id = 'rig-css';
      style.textContent = CSS;
      document.head.append(style);
    }
    box.innerHTML = SVG;
    const svg = box.querySelector('svg');
    if (opts && opts.light) svg.classList.add('light');
    // Жёсткие трубки: прямые участки и тесные повороты.
    const d = roundedPath(LOOP, 5);
    ['#rig-tube', '#rig-coolant', '#rig-warm', '#rig-hot', '#rig-streak'].forEach((s) => svg.querySelector(s).setAttribute('d', d));
    const coolant = svg.querySelector('#rig-coolant');
    const total = coolant.getTotalLength();
    const marks = STEPS.map((s, i) => ({ ...s, i })).filter((s) => s.at).map((s) => ({ ...s, len: lengthNear(coolant, total, s.at) }));
    const heat = HEAT.map((h) => ({ el: svg.querySelector(`#${h.id}`), a: lengthNear(coolant, total, h.from), b: lengthNear(coolant, total, h.to) }));
    const drawHeat = (drawn) => heat.forEach((h) => showSegment(h.el, total, h.a, h.b, drawn));
    const fill = svg.querySelector('#rig-res-fill');
    const light = (part) => {
      if (part === 'gpu' || part === 'cpu') svg.querySelector(`#rig-${part}`).classList.add('on');
      if (part === 'rad') svg.querySelector('#rig-air').classList.add('go');
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fill.setAttribute('y', '122');
      fill.setAttribute('height', '176');
      drawHeat(total);
      marks.forEach((m) => light(m.part));
      svg.classList.add('flowing');
      onStep(-1);
      return;
    }
    drawHeat(0);

    coolant.style.strokeDasharray = `${total} ${total}`;
    coolant.style.strokeDashoffset = String(total);
    onStep(0);
    await animate(1200, (k) => {
      const h = 150 * (1 - Math.pow(1 - k, 2));
      fill.setAttribute('y', String(298 - h));
      fill.setAttribute('height', String(h));
    });
    let next = 0;
    await animate(5200, (k) => {
      const drawn = total * k;
      coolant.style.strokeDashoffset = String(total - drawn);
      drawHeat(drawn);
      while (next < marks.length && drawn >= marks[next].len) {
        light(marks[next].part);
        onStep(marks[next].i);
        next++;
      }
    });
    svg.classList.add('flowing');
    bubbles(svg, coolant, total);
  }

  window.PCRig = { mount, steps: STEPS.map((s) => s.text) };
})();
