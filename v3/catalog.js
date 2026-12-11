// Фото и ссылки на конкретные товары Regard для деталей из js/data.js (по имени детали).
(function (root, factory) {
  const c = factory();
  if (typeof module === 'object' && module.exports) module.exports = c;
  else root.PCCatalog = c;
})(typeof self !== 'undefined' ? self : this, function () {
  const items = {
    'Intel Core i5-12400F': ['cpu-i5-12400f', 421881, 'OEM, без кулера'],
    'AMD Ryzen 5 5600': ['cpu-r5-5600', 418665, 'OEM, без кулера'],
    'Intel Core i5-13400F': ['cpu-i5-13400f', 468799, 'OEM, без кулера'],
    'AMD Ryzen 5 7500F': ['cpu-r5-7500f', 661697, 'OEM, без кулера'],
    'AMD Ryzen 5 7600': ['cpu-r5-7600', 73869, 'OEM, без кулера'],
    'Intel Core i5-14600KF': ['cpu-i5-14600kf', 83145, 'OEM, без кулера'],
    'AMD Ryzen 5 9600X': ['cpu-r5-9600x', 703286, 'OEM, без кулера'],
    'Intel Core i7-14700KF': ['cpu-i7-14700kf', 83914, 'OEM, без кулера'],
    'AMD Ryzen 7 7800X3D': ['cpu-r7-7800x3d', 73872, 'OEM, без кулера'],
    'AMD Ryzen 7 9800X3D': ['cpu-r7-9800x3d', 718588, 'OEM, без кулера'],
    'GeForce RTX 3050 8 ГБ': ['gpu-rtx3050', 737859, 'AFOX RTX 3050 8 ГБ'],
    'GeForce RTX 3060 12 ГБ': ['gpu-rtx3060', 1062770, 'CBR RTX 3060'],
    'GeForce RTX 4060': ['gpu-rtx4060', 1080688, 'AFOX RTX 4060 8 ГБ'],
    'GeForce RTX 5060': ['gpu-rtx5060', 500471, 'Gigabyte RTX 5060 Windforce OC'],
    'Radeon RX 9060 XT 16 ГБ': ['gpu-rx9060xt16', 500978, 'Sapphire Pulse Gaming OC'],
    'GeForce RTX 5060 Ti 16 ГБ': ['gpu-rtx5060ti16', 492953, 'MSI RTX 5060 Ti Inspire 2X OC'],
    'GeForce RTX 5070': ['gpu-rtx5070', 735795, 'MSI Ventus 2X OC'],
    'GeForce RTX 5070 Ti': ['gpu-rtx5070ti', 535168, 'Palit GamingPro-S OC'],
    'Radeon RX 9070 XT': ['gpu-rx9070xt', 737761, 'Sapphire Pulse'],
    'GeForce RTX 5080': ['gpu-rtx5080', 789888, 'Palit Infinity 3 OC'],
    'GeForce RTX 5090': ['gpu-rtx5090', 732202, 'Palit GameRock'],
    'NicHub MF2457-V, 24", 120 Гц': ['mon-mf2457v', 1058327, ''],
    'ExeGate Combat EG2407CA, 24", 165 Гц': ['mon-eg2407ca', 742947, ''],
    'Reletech G25F180, 24", 180 Гц': ['mon-g25f180', 785340, ''],
    'Hisense 24G3Q, 24", 240 Гц': ['mon-24g3q', 771741, ''],
    'Acer XV242F, 24", 540 Гц': ['mon-xv242f', 500358, 'Acer Nitro'],
    'Оперативная память DDR4 16 ГБ': ['ram-ddr4-16', 380377, 'Patriot Signature 3200 МГц, 2 × 8 ГБ'],
    'Оперативная память DDR4 32 ГБ': ['ram-ddr4-32', 799203, 'Fanxiang UD01 3200 МГц, 2 × 16 ГБ'],
    'Оперативная память DDR5 16 ГБ': ['ram-ddr5-16', 774319, 'Patriot Signature 5600 МГц, 2 × 8 ГБ'],
    'Оперативная память DDR5 32 ГБ': ['ram-ddr5-32', 7514, 'Patriot Viper Venom 5600 МГц, 2 × 16 ГБ'],
    'Материнская плата AM4 (B550)': ['board-b550', 746692, 'Biostar B550MT'],
    'Материнская плата LGA1700 (B760)': ['board-b760', 77584, 'Maxsun Challenger B760M-F, под DDR4'],
    'Материнская плата AM5 (B650)': ['board-b650', 667773, 'MSI PRO B650M-B'],
    'Блок питания 650 Вт': ['psu-650', 1054735, 'CBR PSU-ATX650-12MB'],
    'Блок питания 850 Вт': ['psu-850', 759720, 'Formula FV-850GM'],
    'SSD NVMe 1 ТБ': ['ssd-1tb', 8334, 'KingSpec NX 1 ТБ'],
    'Корпус с хорошим продувом': ['case-mesh', 723219, 'PCcooler ME200 Mesh'],
    'Башенный кулер': ['cooler-tower', 654703, 'ID-Cooling SE-214-XT Basic'],
  };
  function find(name) {
    const it = items[name];
    if (!it) return null;
    return { img: `img/parts/${it[0]}.webp`, url: `https://www.regard.ru/product/${it[1]}/`, model: it[2] };
  }
  return { find };
});
