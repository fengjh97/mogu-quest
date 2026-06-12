// ============================================================
// v2 配队系统:食材仓库 / buff / 羁绊 / 疲劳 / 裁判 / 军师推荐
// 红线:伤害 = 克数,buff 只作用于经济层(XP/金币/QTE),不碰营养
// ============================================================
import { calculate, DEFAULT_TARGETS } from '../engine/calc.js';
import { gradeDay, prevDayKey } from './content.js';

// 食材仓库:per-unit 宏量与引擎数据表完全一致
// cat: protein | fat | carb | dairy ; step=数量步长 ; max=封顶
// buff: {kind: 'xp'|'coin'|'crit'|'window'|'speed'|'shield', v}
export const WAREHOUSE = {
  beef:       { cat: 'protein', label: '牛肉切落', icon: 'px-item-beef',      unit: 'g',     step: 10, max: 500, p: 0.19, f: null, c: 0,
                buff: { kind: 'window', v: 0.30 }, buffName: '铁之力',     buffDesc: 'QTE判定区+30%' },
  chicken:    { cat: 'protein', label: '速食鸡胸', icon: 'px-item-chicken',   unit: '块',    step: 1,  max: 5,   p: 22,  f: 2,  c: 1,
                buff: { kind: 'crit', v: 0.15 },   buffName: '精准低脂',   buffDesc: '暴击率+15%' },
  duck:       { cat: 'protein', label: '合鸭(去皮)', icon: 'px-item-duck',    unit: '份',    step: 1,  max: 4,   p: 21,  f: 6,  c: 0.5,
                buff: { kind: 'xp', v: 0.08 },     buffName: '合鸭匀称',   buffDesc: 'XP+8%' },
  duckskin:   { cat: 'protein', label: '合鸭(带皮)', icon: 'px-item-duckskin', unit: '份',   step: 1,  max: 3,   p: 14,  f: 29, c: 0.1,
                buff: { kind: 'coin', v: 0.12 },   buffName: '油脂爆发',   buffDesc: '金币+12%' },
  kfc:        { cat: 'protein', label: 'KFC炸鸡', icon: 'px-item-kfc',       unit: '块',    step: 1,  max: 6,   p: 18,  f: 14, c: 8,
                buff: { kind: 'coin', v: 0.08 },   buffName: '上校的诱惑', buffDesc: '金币+8%' },
  egg_fried:  { cat: 'fat', label: '煎蛋',        icon: 'px-item-eggfried',  unit: '個',    step: 1,  max: 6,   p: 6,   f: 7,  c: 0.4,
                buff: { kind: 'coin', v: 0.10 },   buffName: '黄金日轮',   buffDesc: '金币+10%' },
  egg_boiled: { cat: 'fat', label: '水煮蛋',      icon: 'px-item-eggboiled', unit: '個',    step: 1,  max: 8,   p: 6,   f: 5,  c: 0.5,
                buff: { kind: 'xp', v: 0.08 },     buffName: '完全营养',   buffDesc: 'XP+8%' },
  sauce:      { cat: 'fat', label: 'ペペロン酱',  icon: 'px-item-sauce',     unit: '包',    step: 1,  max: 2,   p: 0.9, f: 10, c: 1.5,
                buff: { kind: 'speed', v: 0.20 },  buffName: '蒜油之魂',   buffDesc: 'QTE变慢20%' },
  olive:      { cat: 'fat', label: '橄榄油',      icon: 'px-item-olive',     unit: '小さじ', step: 1, max: 6,   p: 0,   f: 4.5, c: 0,
                buff: { kind: 'xp', v: 0.06 },     buffName: '地中海加护', buffDesc: 'XP+6%' },
  nuts:       { cat: 'fat', label: '素焼坚果',    icon: 'px-item-nuts',      unit: '×10g',  step: 1,  max: 5,   p: 2,   f: 5,  c: 2,
                buff: { kind: 'shield', v: 1 },    buffName: '坚果护壁',   buffDesc: '首次脱靶判暴击' },
  avocado:    { cat: 'fat', label: '牛油果',      icon: 'px-item-avocado',   unit: '半',    step: 1,  max: 2,   p: 1,   f: 15, c: 4,
                buff: { kind: 'coin', v: 0.12 },   buffName: '森林黄油',   buffDesc: '金币+12%' },
  pasta:      { cat: 'carb', label: '干意面',     icon: 'px-item-pasta',     unit: 'g',     step: 10, max: 400, p: 0.12, f: 0.015, c: 0.71,
                buff: { kind: 'xp', v: 0.10 },     buffName: '慢糖坚甲',   buffDesc: 'XP+10%' },
  nissin:     { cat: 'carb', label: '日清非油炸', icon: 'px-item-nissin',    unit: '包',    step: 1,  max: 4,   p: 6.7, f: 4.9, c: 55,
                buff: { kind: 'window', v: 0.20 }, buffName: '速食疾风',   buffDesc: 'QTE判定区+20%' },
  pho:        { cat: 'carb', label: '越南米粉',   icon: 'px-item-pho',       unit: '包',    step: 1,  max: 5,   p: 4,   f: 2,  c: 43,
                buff: { kind: 'crit', v: 0.10 },   buffName: '清汤之心',   buffDesc: '暴击率+10%' },
  bifun:      { cat: 'carb', label: '纯干米粉',   icon: 'px-item-bifun',     unit: 'g',     step: 10, max: 400, p: 0.06, f: 0.005, c: 0.79,
                buff: { kind: 'xp', v: 0.06 },     buffName: '纯米之魄',   buffDesc: 'XP+6%' },
  oikos:      { cat: 'dairy', label: 'オイコス',  icon: 'px-item-oikos',     unit: '個',    step: 1,  max: 4,   p: 12,  f: 0,  c: 5,
                buff: { kind: 'crit', v: 0.10 },   buffName: '乳清祝福',   buffDesc: '暴击率+10%' },
};
export const WAREHOUSE_KEYS = Object.keys(WAREHOUSE);
export const CAT_LABEL = { protein: '🥩 蛋白武器', fat: '🧈 脂肪秘药', carb: '🍝 碳水法器', dairy: '🥛 乳制圣物' };

// 牛肉脂肪按引擎口径:标示脂肪 × 水煮保留80%
export const beefFatPerG = (beefFat) => (Number.isFinite(beefFat) ? Math.max(0, Math.min(40, beefFat)) : 9) * 0.80 / 100;

// 单位宏量(beefFat 感知)
export function unitMacros(key, beefFat) {
  const w = WAREHOUSE[key];
  return { p: w.p, f: key === 'beef' ? beefFatPerG(beefFat) : w.f, c: w.c };
}

// loadout = {key: qty} → 总宏量
export function loadoutMacros(loadout, beefFat) {
  const t = { p: 0, c: 0, f: 0 };
  Object.entries(loadout || {}).forEach(([k, q]) => {
    if (!WAREHOUSE[k] || !q) return;
    const u = unitMacros(k, beefFat);
    t.p += u.p * q; t.c += u.c * q; t.f += u.f * q;
  });
  t.kcal = t.p * 4 + t.c * 4 + t.f * 9;
  return t;
}

// ============ 羁绊套装(队里同时有这些食材即激活) ============
export const SYNERGIES = [
  { id: 'italian',   name: '意式套餐',   members: ['beef', 'pasta', 'sauce'],      buff: { kind: 'xp', v: 0.15 },   desc: 'XP+15%' },
  { id: 'light',     name: '轻装疾走',   members: ['chicken', 'pho'],              buff: { kind: 'coin', v: 0.15 }, desc: '金币+15%' },
  { id: 'twoduck',   name: '一鸭两吃',   members: ['duck', 'duckskin'],            buff: { kind: 'xp', v: 0.10 },   desc: 'XP+10%' },
  { id: 'twoegg',    name: '双蛋流',     members: ['egg_fried', 'egg_boiled'],     buff: { kind: 'crit', v: 0.10 }, desc: '暴击率+10%' },
  { id: 'mediterra', name: '地中海誓约', members: ['olive', 'nuts', 'avocado'],    buff: { kind: 'xp', v: 0.20 },   desc: 'XP+20%' },
];
export function activeSynergies(loadout) {
  const keys = Object.keys(loadout || {}).filter((k) => loadout[k] > 0);
  return SYNERGIES.filter((s) => s.members.every((m) => keys.includes(m)));
}

// ============ 汇总战斗加成(buff + 羁绊) ============
// 返回 {xp, coin, crit, window, speed, shield} 累加值
export function battleMods(loadout) {
  const mods = { xp: 0, coin: 0, crit: 0.20, window: 0, speed: 0, shield: 0 }; // 基础暴击率20%
  Object.keys(loadout || {}).forEach((k) => {
    if (!(loadout[k] > 0) || !WAREHOUSE[k]) return;
    const b = WAREHOUSE[k].buff;
    mods[b.kind] += b.v;
  });
  activeSynergies(loadout).forEach((s) => { mods[s.buff.kind] += s.buff.v; });
  mods.crit = Math.min(0.75, mods.crit);
  mods.window = Math.min(0.8, mods.window);
  mods.speed = Math.min(0.5, mods.speed);
  return mods;
}

// ============ 疲劳:蛋白阵容连用 3 天,奖励 -20% ============
export function proteinSetOf(loadout) {
  return Object.keys(loadout || {})
    .filter((k) => loadout[k] > 0 && WAREHOUSE[k]?.cat === 'protein')
    .sort()
    .join(',');
}
// days 记录里存了 loadoutProteins;今天的阵容若与昨天/前天都相同 → 疲劳
export function isFatigued(days, todayKey, loadout) {
  const set = proteinSetOf(loadout);
  if (!set) return false;
  const y1 = days[prevDayKey(todayKey)];
  const y2 = days[prevDayKey(prevDayKey(todayKey))];
  const same = (r) => r && r.status === 'cleared' && r.loadoutProteins === set;
  return same(y1) && same(y2);
}
export const FATIGUE_MULT = 0.8;

// ============ 裁判:实时判定 ============
// eaten=白天已吃宏量, loadout=出战配置 → 每只怪的判定与预测评级
export function judge(eaten, loadout, beefFat, targets = DEFAULT_TARGETS) {
  const lm = loadoutMacros(loadout, beefFat);
  const planned = {
    p: eaten.p + lm.p, c: eaten.c + lm.c, f: eaten.f + lm.f,
    kcal: eaten.kcal + lm.kcal,
  };
  const verdicts = {};
  ['p', 'c', 'f', 'kcal'].forEach((k) => {
    const v = planned[k], t = targets[k];
    const r = t > 0 ? v / t : 1;
    verdicts[k] = {
      value: v, target: t, gap: Math.round(t - v),
      state: r > 1.05 ? 'over' : r >= 0.95 ? 'ok' : r >= 0.85 ? 'near' : 'under',
    };
  });
  const { grade, score, parts } = gradeDay(planned, targets);
  return { planned, loadoutMacros: lm, verdicts, predictedGrade: grade, score, parts };
}

// ============ 军师推荐:调引擎反推,填出最优 loadout ============
// selected: 玩家勾选的食材范围(空则用默认 beef+sauce+egg_fried+pasta)
export function advisorFill(eaten, selected, beefFat, targets = DEFAULT_TARGETS) {
  const sel = (selected && selected.length ? selected : ['beef', 'sauce', 'egg_fried', 'pasta'])
    .filter((k) => WAREHOUSE[k]);
  const proteins = sel.filter((k) => WAREHOUSE[k].cat === 'protein');
  const fats = sel.filter((k) => WAREHOUSE[k].cat === 'fat');
  const carbs = sel.filter((k) => WAREHOUSE[k].cat === 'carb');
  const hasOikos = sel.includes('oikos');

  // oikos 并入"已吃"侧参与守门(引擎的 oikosIn 不参与 kcal 守门,故不用)
  const ok = hasOikos ? 1 : 0;
  const pre = { p: eaten.p + 12 * ok, c: eaten.c + 5 * ok, f: eaten.f, kcal: eaten.kcal + 68 * ok };
  const planKey = carbs[0] || 'pasta';
  const r = calculate(
    0, planKey, { p: 0, c: 0, f: 0, kcal: 0 }, beefFat, pre, 0,
    proteins.length ? proteins : ['beef'],
    targets,
    fats.length ? fats : ['sauce'],
  );
  const loadout = {};
  r.proteinList.forEach((x) => {
    const key = x.key.startsWith('fat_') ? x.key.slice(4) : x.key;
    if (WAREHOUSE[key] && x.units > 0) loadout[key] = x.units;
  });
  if (r.plan.pasta > 0) loadout.pasta = r.plan.pasta;
  if (r.plan.nissin > 0) loadout.nissin = r.plan.nissin;
  if (r.plan.pho > 0) loadout.pho = r.plan.pho;
  if (r.plan.bifun > 0) loadout.bifun = r.plan.bifun;
  if (hasOikos) loadout.oikos = 1;
  return loadout;
}
