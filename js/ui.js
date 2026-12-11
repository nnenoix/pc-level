// Общее для обеих страниц: форматы чисел и появление блоков при прокрутке.
(function () {
  const rub = (n) => `${Math.round(n).toLocaleString('ru-RU')} ₽`;
  const ms = (hz) => (1000 / hz).toFixed(1).replace('.', ',');

  function reveal() {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('on');
      io.unobserve(e.target);
    }), { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((n) => io.observe(n));
  }

  window.PCUi = { rub, ms, reveal };
})();
