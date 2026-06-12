// ============================================================
// v2 派生计算:白天摄入(=怪物预削血) / 当日清单构建
// ============================================================
import { DRINKS, PRE_ITEMS, designLunch, estimateLunchMacros } from '../engine/calc.js';
import { WAREHOUSE, unitMacros } from './loadout.js';

export const DEFAULT_INPUTS = {
  lunchKcal: 800, lunchMode: 'quick', lunchProtein: 'beef', lunchCarb: 'rice',
  beefFat: 13,
  preChicken: 1, preEggs: 0, preBanana: 0,
  drinkKey: 'tomato', drinkMl: 400, saltG: 6.5, foodK: 2000,
  snack: null,
  loadout: {},          // {食材key: 数量} 出战配置
  advisorSel: ['beef', 'sauce', 'egg_fried', 'pasta'], // 军师推荐的食材范围
};

// 白天部分:午餐 + 训练前 + 蔬菜汁 + 零食(不含晚餐 loadout)
export function deriveDaytime(inputs) {
  const drinkDef = DRINKS[inputs.drinkKey];
  const sc = (Number(inputs.drinkMl) || 0) / 200;
  const drink = drinkDef
    ? { kcal: Math.round(drinkDef.kcal * sc), p: +(drinkDef.p * sc).toFixed(1), c: +(drinkDef.c * sc).toFixed(1), k: Math.round(drinkDef.k * sc), na: Math.round(drinkDef.na * sc) }
    : { kcal: 0, p: 0, c: 0, k: 0, na: 0 };

  const lunchDesign = designLunch(inputs.lunchKcal, inputs.lunchProtein, inputs.lunchCarb);
  const lunch = inputs.lunchMode === 'designer'
    ? { p: lunchDesign.total.p, c: lunchDesign.total.c, f: lunchDesign.total.f, kcal: lunchDesign.total.kcal }
    : estimateLunchMacros(Math.max(0, Math.min(5000, Number(inputs.lunchKcal) || 0)));

  const snack = inputs.snack || { p: 0, c: 0, f: 0, kcal: 0 };
  const pre = {
    p: inputs.preChicken * PRE_ITEMS.chicken.p + inputs.preEggs * PRE_ITEMS.egg.p + inputs.preBanana * PRE_ITEMS.banana.p,
    c: inputs.preChicken * PRE_ITEMS.chicken.c + inputs.preEggs * PRE_ITEMS.egg.c + inputs.preBanana * PRE_ITEMS.banana.c,
    f: inputs.preChicken * PRE_ITEMS.chicken.f + inputs.preEggs * PRE_ITEMS.egg.f + inputs.preBanana * PRE_ITEMS.banana.f,
  };
  pre.kcal = pre.p * 4 + pre.c * 4 + pre.f * 9;

  const eaten = {
    p: lunch.p + pre.p + drink.p + snack.p,
    c: lunch.c + pre.c + drink.c + snack.c,
    f: lunch.f + pre.f + snack.f,
    kcal: lunch.kcal + pre.kcal + drink.kcal + snack.kcal,
  };

  const naFromSalt = Math.round((Number(inputs.saltG) || 0) * 393);
  const totalNa = naFromSalt + drink.na;
  const totalK = drink.k + (Number(inputs.foodK) || 0);
  const electrolyte = {
    saltG: inputs.saltG, sodium_mg: totalNa, potassium_mg: totalK,
    balanced: totalK >= totalNa,
    drink: drinkDef ? drinkDef.label : null, drinkMl: drinkDef ? inputs.drinkMl : 0,
  };

  return { lunch, lunchDesign, pre, drink, snack: inputs.snack, eaten, electrolyte };
}

// 结算入档的食物清单
export function buildItemsV2(inputs, day, loadout) {
  const r0 = (n) => Math.round(n);
  const items = [];
  if (inputs.preChicken > 0) items.push({ slot: 'pre', name: '速食鸡胸', qty: inputs.preChicken, unit: '块', p: inputs.preChicken * 22, c: inputs.preChicken * 1, f: inputs.preChicken * 2, kcal: inputs.preChicken * 110 });
  if (inputs.preEggs > 0) items.push({ slot: 'pre', name: '全蛋', qty: inputs.preEggs, unit: '个', p: inputs.preEggs * 6, c: r0(inputs.preEggs * 0.5), f: inputs.preEggs * 5, kcal: r0(inputs.preEggs * 72) });
  if (inputs.preBanana > 0) items.push({ slot: 'pre', name: '香蕉', qty: inputs.preBanana, unit: '根', p: inputs.preBanana, c: inputs.preBanana * 27, f: r0(inputs.preBanana * 0.25), kcal: r0(inputs.preBanana * 113) });
  if (day.drink.kcal > 0) items.push({ slot: 'drink', name: day.electrolyte.drink || '蔬菜汁', qty: inputs.drinkMl, unit: 'ml', p: r0(day.drink.p), c: r0(day.drink.c), f: 0, kcal: day.drink.kcal, k_mg: day.drink.k });
  items.push({ slot: 'lunch', name: inputs.lunchMode === 'designer' ? '午餐(自制)' : '食堂午餐', qty: inputs.lunchKcal, unit: 'kcal估', p: r0(day.lunch.p), c: r0(day.lunch.c), f: r0(day.lunch.f), kcal: r0(day.lunch.kcal) });
  if (inputs.snack) items.push({ slot: 'snack', name: inputs.snack.name, qty: 1, unit: inputs.snack.serving || '份', p: r0(inputs.snack.p), c: r0(inputs.snack.c), f: r0(inputs.snack.f), kcal: r0(inputs.snack.kcal) });
  Object.entries(loadout || {}).forEach(([k, q]) => {
    if (!WAREHOUSE[k] || !q) return;
    const w = WAREHOUSE[k];
    const u = unitMacros(k, inputs.beefFat);
    items.push({ slot: 'dinner', name: w.label, qty: q, unit: w.unit, p: r0(u.p * q), c: r0(u.c * q), f: r0(u.f * q), kcal: r0((u.p * 4 + u.c * 4 + u.f * 9) * q) });
  });
  return items;
}
