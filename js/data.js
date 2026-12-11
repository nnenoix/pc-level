// Справочник железа.
// Цены: Regard (regard.ru), 5 декабря 2026, самая дешёвая позиция в наличии; процессоры — OEM. price: null — в продаже нет, можно только указать как своё.
// perf видеокарт: RTX 4060 = 100, Tom's Hardware 1080p ultra; где нет — TechPowerUp 1080p; «оценка» — источника нет.
// perf процессоров: Ryzen 5 7600 = 100, hardwaredealz (средний FPS по 12 играм) против 7600X, 7600 принят за 0,97 от 7600X; «оценка» — источника нет.
(function (root, factory) {
  const d = factory();
  if (typeof module === 'object' && module.exports) module.exports = d;
  else root.PCData = d;
})(typeof self !== 'undefined' ? self : this, function () {
  return {
    priceDate: '5 декабря 2026',
    priceNote: 'Цены Regard на 5 декабря 2026, самые дешёвые подходящие позиции',
    platforms: {
      lga1200: { name: 'LGA1200', ramType: 'ddr4', boardPrice: null },
      am4: { name: 'AM4 (B550)', ramType: 'ddr4', boardPrice: 6920 },
      lga1700: { name: 'LGA1700 (B760)', ramType: 'ddr4', boardPrice: 7340 },
      am5: { name: 'AM5 (B650)', ramType: 'ddr5', boardPrice: 10310 },
    },
    ram: { ddr4: { 16: 13730, 32: 28450 }, ddr5: { 16: 28000, 32: 55080 } },
    cpus: [
      { id: 'i3-10100f', name: 'Intel Core i3-10100F', platform: 'lga1200', perf: 60, price: null }, // оценка
      { id: 'r5-3600', name: 'AMD Ryzen 5 3600', platform: 'am4', perf: 62, price: null }, // оценка
      { id: 'i5-10400f', name: 'Intel Core i5-10400F', platform: 'lga1200', perf: 65, price: null }, // оценка
      { id: 'i5-12400f', name: 'Intel Core i5-12400F', platform: 'lga1700', perf: 83, price: 12270 },
      { id: 'r5-5600', name: 'AMD Ryzen 5 5600', platform: 'am4', perf: 88, price: 11420 },
      { id: 'i5-13400f', name: 'Intel Core i5-13400F', platform: 'lga1700', perf: 88, price: 14260 }, // perf: оценка
      { id: 'r7-5700x3d', name: 'AMD Ryzen 7 5700X3D', platform: 'am4', perf: 100, price: null }, // оценка
      { id: 'r5-7500f', name: 'AMD Ryzen 5 7500F', platform: 'am5', perf: 100, price: 12800 },
      { id: 'r5-7600', name: 'AMD Ryzen 5 7600', platform: 'am5', perf: 100, price: 19120 },
      { id: 'i5-14600kf', name: 'Intel Core i5-14600KF', platform: 'lga1700', perf: 114, price: 21790 },
      { id: 'r5-9600x', name: 'AMD Ryzen 5 9600X', platform: 'am5', perf: 119, price: 17730 },
      { id: 'i7-14700kf', name: 'Intel Core i7-14700KF', platform: 'lga1700', perf: 124, price: 34200 },
      { id: 'r7-7800x3d', name: 'AMD Ryzen 7 7800X3D', platform: 'am5', perf: 145, price: 28730 },
      { id: 'r7-9800x3d', name: 'AMD Ryzen 7 9800X3D', platform: 'am5', perf: 166, price: 39990 },
    ],
    gpus: [
      { id: 'gtx1650', name: 'GeForce GTX 1650', perf: 37, price: null, psu: 350 }, // оценка
      { id: 'rtx3050', name: 'GeForce RTX 3050 8 ГБ', perf: 62, price: 36150, psu: 550 },
      { id: 'gtx1660s', name: 'GeForce GTX 1660 Super', perf: 56, price: null, psu: 450 },
      { id: 'rtx2060', name: 'GeForce RTX 2060', perf: 68, price: null, psu: 500 },
      { id: 'rx6600', name: 'Radeon RX 6600', perf: 73, price: null, psu: 450 },
      { id: 'rtx3060', name: 'GeForce RTX 3060 12 ГБ', perf: 86, price: 44010, psu: 550 },
      { id: 'rtx4060', name: 'GeForce RTX 4060', perf: 100, price: 54190, psu: 550 },
      { id: 'rtx3070', name: 'GeForce RTX 3070', perf: 122, price: null, psu: 650 },
      { id: 'rtx4060ti', name: 'GeForce RTX 4060 Ti', perf: 123, price: null, psu: 550 },
      { id: 'rtx5060', name: 'GeForce RTX 5060', perf: 124, price: 64350, psu: 550 },
      { id: 'rx9060xt16', name: 'Radeon RX 9060 XT 16 ГБ', perf: 138, price: 85490, psu: 450 },
      { id: 'rtx5060ti16', name: 'GeForce RTX 5060 Ti 16 ГБ', perf: 147, price: 104310, psu: 600 },
      { id: 'rtx4070', name: 'GeForce RTX 4070', perf: 156, price: null, psu: 650 },
      { id: 'rtx4070s', name: 'GeForce RTX 4070 Super', perf: 177, price: null, psu: 650 },
      { id: 'rtx5070', name: 'GeForce RTX 5070', perf: 186, price: 129990, psu: 650 },
      { id: 'rtx5070ti', name: 'GeForce RTX 5070 Ti', perf: 217, price: 193990, psu: 750 },
      { id: 'rx9070xt', name: 'Radeon RX 9070 XT', perf: 219, price: 139990, psu: 750 },
      { id: 'rtx5080', name: 'GeForce RTX 5080', perf: 233, price: 226990, psu: 850 },
      { id: 'rtx4090', name: 'GeForce RTX 4090', perf: 257, price: null, psu: 850 },
      { id: 'rtx5090', name: 'GeForce RTX 5090', perf: 285, price: 849990, psu: 1000 },
    ],
    monitors: [
      { hz: 120, name: 'NicHub MF2457-V, 24", 120 Гц', price: 6560 },
      { hz: 165, name: 'ExeGate Combat EG2407CA, 24", 165 Гц', price: 7490 },
      { hz: 180, name: 'Reletech G25F180, 24", 180 Гц', price: 8800 },
      { hz: 240, name: 'Hisense 24G3Q, 24", 240 Гц', price: 10999 },
      { hz: 540, name: 'Acer XV242F, 24", 540 Гц', price: 53150 },
    ],
    parts: { ssd: 14750, case: 5970, cooler: 1540, psu650: 3460, psu850: 5890 },
    // cpuFps / gpuFps: кадры в 1080p, когда упираемся в Ryzen 5 7600 / в RTX 4060.
    // Dota 2 — по замерам Notebookcheck (1080p high); CS2, Valorant, Fortnite — оценка.
    games: [
      { id: 'cs2', name: 'Counter-Strike 2', short: 'CS2', cpuFps: 450, gpuFps: 330 },
      { id: 'valorant', name: 'Valorant', short: 'Valorant', cpuFps: 600, gpuFps: 550 },
      { id: 'dota2', name: 'Dota 2', short: 'Dota 2', cpuFps: 195, gpuFps: 340, fpsCap: 240 },
      { id: 'fortnite', name: 'Fortnite', short: 'Fortnite', cpuFps: 330, gpuFps: 280 },
    ],
    levels: [
      {
        id: 'novice', name: 'Новичок', targetFps: 80, minHz: 60, minRam: 16, maxHours: 300, budget: 120000,
        who: 'Играешь с друзьями по вечерам.',
        needs: 'Нужно, чтобы игра не тормозила. Хватит монитора на 60–100 Гц.',
      },
      {
        id: 'amateur', name: 'Любитель', targetFps: 165, minHz: 144, minRam: 16, maxHours: 2000, budget: 180000,
        who: 'Наиграл сотни часов, играешь в рейтинге.',
        needs: 'Нужен монитор от 144 Гц и FPS выше его частоты, тогда движение плавное.',
      },
      {
        id: 'pro', name: 'Киберспортсмен', targetFps: 400, minHz: 360, minRam: 32, maxHours: Infinity, budget: 400000,
        who: 'Тысячи часов и турниры.',
        needs: 'Нужен монитор от 360 Гц и FPS без просадок, тогда соперника видно раньше.',
      },
    ],
    currentHz: [60, 75, 100, 144, 165, 180, 240, 360],
    // prosettings.net, декабрь 2026.
    pros: [
      { name: 'donk', team: 'Team Spirit', game: 'cs2', cpu: 'Intel Core i9-13900K', gpu: 'GeForce RTX 4080 Super', gpuId: null, monitor: 'ZOWIE XL2586X+', hz: 600, src: 'https://prosettings.net/players/donk/' },
      { name: 'ZywOo', team: 'Team Vitality', game: 'cs2', cpu: 'AMD Ryzen 7 9800X3D', gpu: 'GeForce RTX 5080', gpuId: 'rtx5080', monitor: 'ZOWIE XL2586X+', hz: 600, src: 'https://prosettings.net/players/zywoo/' },
      { name: 'm0NESY', team: 'Falcons', game: 'cs2', cpu: 'AMD Ryzen 7 9800X3D', gpu: 'GeForce RTX 4080 Super', gpuId: null, monitor: 'ASUS ROG Swift PG259QWS Ace', hz: 720, src: 'https://prosettings.net/players/m0nesy/' },
      { name: 'NiKo', team: 'Falcons', game: 'cs2', cpu: 'AMD Ryzen 9 9950X3D', gpu: 'GeForce RTX 5090', gpuId: 'rtx5090', monitor: 'ZOWIE XL2586X+', hz: 600, src: 'https://prosettings.net/players/niko/' },
      { name: 'ropz', team: 'Team Vitality', game: 'cs2', cpu: 'AMD Ryzen 9 9950X3D', gpu: 'GeForce RTX 4090', gpuId: 'rtx4090', monitor: 'ZOWIE XL2586X+', hz: 600, src: 'https://prosettings.net/players/ropz/' },
      { name: 'sh1ro', team: 'Team Spirit', game: 'cs2', cpu: 'AMD Ryzen 9 9950X3D', gpu: 'GeForce RTX 5080', gpuId: 'rtx5080', monitor: 'ZOWIE XL2586X+', hz: 600, src: 'https://prosettings.net/players/sh1ro/' },
      { name: 'aspas', team: 'FUT Esports', game: 'valorant', cpu: 'Intel Core i7-13700K', gpu: 'GeForce RTX 5080', gpuId: 'rtx5080', monitor: 'ZOWIE XL2586X', hz: 540, src: 'https://prosettings.net/players/aspas/' },
      { name: 'Derke', team: 'Aurora', game: 'valorant', cpu: 'AMD Ryzen 7 9800X3D', gpu: 'GeForce RTX 5090', gpuId: 'rtx5090', monitor: 'ZOWIE XL2566X+', hz: 400, src: 'https://prosettings.net/players/derke/' },
      { name: 'TenZ', team: 'T1', game: 'valorant', cpu: 'Intel Core i9-14900K', gpu: 'GeForce RTX 4090', gpuId: 'rtx4090', monitor: 'SONY INZONE M10S II', hz: 540, src: 'https://prosettings.net/players/tenz/' },
    ],
  };
});
