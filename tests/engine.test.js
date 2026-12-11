const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../js/engine.js');

const data = {
  platforms: {
    old: { name: 'Old', ramType: 'ddr4', boardPrice: null },
    am4: { name: 'AM4', ramType: 'ddr4', boardPrice: 8000 },
    am5: { name: 'AM5', ramType: 'ddr5', boardPrice: 12000 },
  },
  ram: { ddr4: { 16: 3000, 32: 6000 }, ddr5: { 16: 4000, 32: 8000 } },
  cpus: [
    { id: 'oldcpu', name: 'Old CPU', platform: 'old', perf: 40, price: null },
    { id: 'am4cpu', name: 'AM4 CPU', platform: 'am4', perf: 80, price: 10000 },
    { id: 'am5cpu', name: 'AM5 CPU', platform: 'am5', perf: 100, price: 15000 },
    { id: 'am5top', name: 'AM5 Top', platform: 'am5', perf: 150, price: 40000 },
  ],
  gpus: [
    { id: 'oldgpu', name: 'Old GPU', perf: 40, price: null, psu: 400 },
    { id: 'midgpu', name: 'Mid GPU', perf: 100, price: 30000, psu: 550 },
    { id: 'topgpu', name: 'Top GPU', perf: 250, price: 100000, psu: 850 },
  ],
  monitors: [
    { hz: 144, name: '144 Hz', price: 12000 },
    { hz: 240, name: '240 Hz', price: 25000 },
  ],
  parts: { ssd: 6000, case: 5000, cooler: 2000, psu650: 6000, psu850: 10000 },
  games: [{ id: 'cs2', name: 'CS2', cpuFps: 400, gpuFps: 300 }],
  levels: [
    { id: 'novice', name: 'Новичок', targetFps: 80, minHz: 60, minRam: 16, maxHours: 300 },
    { id: 'amateur', name: 'Любитель', targetFps: 165, minHz: 144, minRam: 16, maxHours: 2000 },
    { id: 'pro', name: 'Киберспортсмен', targetFps: 300, minHz: 240, minRam: 32, maxHours: Infinity },
  ],
};

const sum = (purchases) => purchases.reduce((s, p) => s + p.price, 0);
const slots = (purchases) => purchases.map((p) => p.slot).sort();

test('level follows hours played', () => {
  assert.equal(Engine.levelFromHours(data, 10), 'novice');
  assert.equal(Engine.levelFromHours(data, 300), 'amateur');
  assert.equal(Engine.levelFromHours(data, 5000), 'pro');
});

test('weak processor with strong card is limited by the processor', () => {
  const r = Engine.estimateFps(data, { cpuId: 'oldcpu', gpuId: 'topgpu', ramGb: 16 }, 'cs2');
  assert.equal(r.bottleneck, 'cpu');
  assert.equal(r.fps, 160);
});

test('8 GB of memory lowers fps', () => {
  const r8 = Engine.estimateFps(data, { cpuId: 'am5cpu', gpuId: 'midgpu', ramGb: 8 }, 'cs2');
  const r16 = Engine.estimateFps(data, { cpuId: 'am5cpu', gpuId: 'midgpu', ramGb: 16 }, 'cs2');
  assert.ok(r8.fps < r16.fps);
});

test('strong pc for a novice: stay on current hardware', () => {
  const pc = { cpuId: 'am5top', gpuId: 'topgpu', ramGb: 32, hz: 240 };
  const r = Engine.recommendUpgrade(data, pc, { levelId: 'novice', gameId: 'cs2', budget: 100000 });
  assert.equal(r.kind, 'stay');
  assert.equal(r.cost, 0);
  assert.equal(r.meets, true);
});

test('weak card: buys a card within budget and reaches the target', () => {
  const pc = { cpuId: 'am5cpu', gpuId: 'oldgpu', ramGb: 16, hz: 144 };
  const r = Engine.recommendUpgrade(data, pc, { levelId: 'amateur', gameId: 'cs2', budget: 50000 });
  assert.equal(r.kind, 'upgrade');
  assert.deepEqual(slots(r.purchases), ['gpu']);
  assert.equal(r.cost, 30000);
  assert.equal(r.meets, true);
  assert.ok(r.fps > r.fpsBefore);
});

test('processor on another platform brings a board, same memory type is kept', () => {
  const pc = { cpuId: 'oldcpu', gpuId: 'midgpu', ramGb: 16, hz: 144 };
  const r = Engine.recommendUpgrade(data, pc, { levelId: 'amateur', gameId: 'cs2', budget: 40000 });
  assert.deepEqual(slots(r.purchases), ['board', 'cpu']);
  assert.equal(r.cost, 18000);
  assert.equal(r.meets, true);
});

test('processor on a platform with another memory type brings memory too', () => {
  const noAm4 = { ...data, cpus: data.cpus.filter((c) => c.id !== 'am4cpu') };
  const pc = { cpuId: 'oldcpu', gpuId: 'midgpu', ramGb: 16, hz: 144 };
  const r = Engine.recommendUpgrade(noAm4, pc, { levelId: 'amateur', gameId: 'cs2', budget: 40000 });
  assert.deepEqual(slots(r.purchases), ['board', 'cpu', 'ram']);
  assert.equal(r.cost, 31000);
  assert.equal(r.cost, sum(r.purchases));
});

test('60 Hz monitor for an amateur: buys a 144 Hz monitor', () => {
  const pc = { cpuId: 'am5top', gpuId: 'topgpu', ramGb: 32, hz: 60 };
  const r = Engine.recommendUpgrade(data, pc, { levelId: 'amateur', gameId: 'cs2', budget: 20000 });
  assert.deepEqual(slots(r.purchases), ['monitor']);
  assert.equal(r.config.hz, 144);
  assert.equal(r.meets, true);
});

test('no budget and weak pc: nothing to buy, target not met, minimum budget named', () => {
  const pc = { cpuId: 'oldcpu', gpuId: 'oldgpu', ramGb: 8, hz: 60 };
  const r = Engine.recommendUpgrade(data, pc, { levelId: 'amateur', gameId: 'cs2', budget: 0 });
  assert.equal(r.kind, 'nothing');
  assert.equal(r.meets, false);
  assert.ok(r.minBudget > 0);
});

test('small budget: best partial upgrade that fits', () => {
  const pc = { cpuId: 'oldcpu', gpuId: 'oldgpu', ramGb: 8, hz: 60 };
  const r = Engine.recommendUpgrade(data, pc, { levelId: 'pro', gameId: 'cs2', budget: 30000 });
  assert.equal(r.kind, 'upgrade');
  assert.equal(r.meets, false);
  assert.ok(r.cost <= 30000);
  assert.equal(r.cost, sum(r.purchases));
});

test('new build for a pro: cheapest build that meets the target, within budget', () => {
  const r = Engine.recommendBuild(data, { levelId: 'pro', gameId: 'cs2', budget: 300000, needMonitor: true });
  assert.equal(r.kind, 'build');
  assert.equal(r.meets, true);
  assert.equal(r.cost, 98000);
  assert.equal(r.cost, sum(r.purchases));
  assert.equal(r.config.hz, 240);
  assert.equal(r.config.ramGb, 32);
});

test('new build: a variant for the whole budget is never slower', () => {
  const r = Engine.recommendBuild(data, { levelId: 'amateur', gameId: 'cs2', budget: 300000, needMonitor: true });
  assert.ok(r.max.fps >= r.fps);
  assert.ok(r.max.cost <= 300000);
});

test('new build already has a power supply, so no power warning', () => {
  const r = Engine.recommendBuild(data, { levelId: 'pro', gameId: 'cs2', budget: 300000, needMonitor: true });
  assert.deepEqual(r.notes, []);
});

test('upgrade with a new card warns about the power supply', () => {
  const pc = { cpuId: 'am5cpu', gpuId: 'oldgpu', ramGb: 16, hz: 144 };
  const r = Engine.recommendUpgrade(data, pc, { levelId: 'amateur', gameId: 'cs2', budget: 50000 });
  assert.equal(r.notes.length, 1);
});

test('new build without a monitor buys no monitor', () => {
  const r = Engine.recommendBuild(data, { levelId: 'novice', gameId: 'cs2', budget: 100000, needMonitor: false });
  assert.ok(!slots(r.purchases).includes('monitor'));
});

test('new build with too small a budget says how much is needed', () => {
  const r = Engine.recommendBuild(data, { levelId: 'novice', gameId: 'cs2', budget: 10000, needMonitor: true });
  assert.equal(r.kind, 'nothing');
  assert.ok(r.minBudget > 10000);
});

test('typical build of a level spends at most the level budget and is not slower than the cheapest', () => {
  const withBudget = { ...data, levels: data.levels.map((l) => ({ ...l, budget: 200000 })) };
  const typical = Engine.typicalBuild(withBudget, 'amateur', 'cs2');
  const cheapest = Engine.recommendBuild(withBudget, { levelId: 'amateur', gameId: 'cs2', budget: Infinity, needMonitor: true });
  assert.ok(typical.cost <= 200000);
  assert.ok(typical.fps >= cheapest.fps);
});

test('typical build when the level budget is too small: the cheapest build that meets the target', () => {
  const tight = { ...data, levels: data.levels.map((l) => ({ ...l, budget: 1000 })) };
  const typical = Engine.typicalBuild(tight, 'novice', 'cs2');
  const cheapest = Engine.recommendBuild(tight, { levelId: 'novice', gameId: 'cs2', budget: Infinity, needMonitor: true });
  assert.equal(typical.meets, true);
  assert.equal(typical.cost, cheapest.minBudget);
});

test('unknown component id is rejected', () => {
  assert.throws(() => Engine.estimateFps(data, { cpuId: 'nope', gpuId: 'midgpu', ramGb: 16 }, 'cs2'));
});
