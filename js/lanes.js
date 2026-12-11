// Дорожки FPS: одна и та же цель движется, но каждая дорожка рисует её только в моменты своих кадров.
// Время замедлено, поэтому разницу 60 и 240 кадров видно даже на обычном экране телефона.
(function () {
  const PERIOD = 0.5; // секунд игрового времени на одно движение туда-обратно
  const TRAIL = 7;

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function mount(canvas, lanes, opts) {
    const slow = (opts && opts.slow) || 8;
    const ctx = canvas.getContext('2d');
    let colors = {};
    let running = false;
    let raf = 0;
    let width = 0;
    let height = 0;

    function readColors() {
      colors = { text: cssVar('--text'), muted: cssVar('--muted'), line: cssVar('--line'), a: cssVar('--liquid1'), b: cssVar('--liquid2') };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function xAt(tau, left, right) {
      const mid = (left + right) / 2;
      const amp = (right - left) / 2;
      return mid + amp * Math.sin((2 * Math.PI * tau) / PERIOD);
    }

    function drawLane(lane, i, t) {
      const laneH = height / lanes.length;
      const top = i * laneH;
      const y = top + laneH * 0.62;
      const left = 18;
      const right = width - 18;
      ctx.fillStyle = colors.text;
      ctx.font = '600 14px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(lane.label, left, top + laneH * 0.3);
      const labelW = ctx.measureText(lane.label).width;
      ctx.fillStyle = colors.muted;
      ctx.font = '500 13px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
      const fpsText = `${lane.fps} кадров/с`;
      const fpsW = ctx.measureText(fpsText).width;
      if (left + labelW + 16 + fpsW <= right) ctx.fillText(fpsText, right - fpsW, top + laneH * 0.3);
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();

      const frame = Math.floor(t * lane.fps);
      for (let k = TRAIL; k >= 0; k--) {
        const tau = (frame - k) / lane.fps;
        const x = xAt(tau, left + 14, right - 14);
        const alpha = k === 0 ? 1 : 0.32 * (1 - k / (TRAIL + 1));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = k === 0 ? colors.a : colors.b;
        ctx.beginPath();
        ctx.arc(x, y, k === 0 ? 11 : 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const xNow = xAt(frame / lane.fps, left + 14, right - 14);
      ctx.strokeStyle = colors.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(xNow, y, 16, 0, Math.PI * 2);
      ctx.stroke();
    }

    function tick(now) {
      if (!running) return;
      const t = now / 1000 / slow;
      ctx.clearRect(0, 0, width, height);
      lanes.forEach((lane, i) => drawLane(lane, i, t));
      raf = requestAnimationFrame(tick);
    }

    function start() {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    readColors();
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('themechange', readColors);
    new IntersectionObserver((entries) => (entries[0].isIntersecting ? start() : stop())).observe(canvas);
    return { start, stop };
  }

  window.PCLanes = { mount };
})();
