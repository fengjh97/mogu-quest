// 配队系统边界:数量上限表 / buff 封顶 / 羁绊激活 / 疲劳 / 裁判阈值 / 军师推荐
import { describe, it, expect } from 'vitest';
import {
  WAREHOUSE, WAREHOUSE_KEYS, battleMods, activeSynergies,
  isFatigued, proteinSetOf, judge, advisorFill, loadoutMacros, beefFatPerG,
} from '../../src/game/loadout.js';

const T = { p: 140, c: 225, f: 60, kcal: 2000 };

describe('battleMods 加成封顶', () => {
  it('空配队只有 20% 基础暴击', () => {
    expect(battleMods({})).toEqual({ xp: 0, coin: 0, crit: 0.20, window: 0, speed: 0, shield: 0 });
  });
  it('数量为 0 的食材不参与加成', () => {
    expect(battleMods({ chicken: 0 })).toEqual(battleMods({}));
  });
  it('全仓库拉满也不会突破封顶(crit≤0.75 / window≤0.8 / speed≤0.5)', () => {
    const all = Object.fromEntries(WAREHOUSE_KEYS.map((k) => [k, WAREHOUSE[k].max]));
    const m = battleMods(all);
    expect(m.crit).toBeLessThanOrEqual(0.75);
    expect(m.window).toBeLessThanOrEqual(0.8);
    expect(m.speed).toBeLessThanOrEqual(0.5);
  });
  it('buff 与数量无关:1 块鸡胸和 5 块鸡胸暴击加成相同', () => {
    expect(battleMods({ chicken: 1 }).crit).toBe(battleMods({ chicken: 5 }).crit);
  });
});

describe('activeSynergies 羁绊激活边界', () => {
  it('缺一个成员不激活,凑齐立即激活', () => {
    expect(activeSynergies({ beef: 100, pasta: 100 }).map((s) => s.id)).toEqual([]);
    expect(activeSynergies({ beef: 100, pasta: 100, sauce: 1 }).map((s) => s.id)).toEqual(['italian']);
  });
  it('成员数量为 0 视为不在队中', () => {
    expect(activeSynergies({ beef: 100, pasta: 100, sauce: 0 })).toEqual([]);
  });
});

describe('isFatigued 疲劳判定边界', () => {
  const today = '2026-06-12';
  const rec = (set) => ({ status: 'cleared', loadoutProteins: set });
  it('蛋白阵容与昨天/前天都相同 → 疲劳', () => {
    const days = { '2026-06-11': rec('chicken'), '2026-06-10': rec('chicken') };
    expect(isFatigued(days, today, { chicken: 1 })).toBe(true);
  });
  it('只连用 2 天(昨天相同、前天不同)→ 不疲劳', () => {
    const days = { '2026-06-11': rec('chicken'), '2026-06-10': rec('beef') };
    expect(isFatigued(days, today, { chicken: 1 })).toBe(false);
  });
  it('空蛋白阵容永不疲劳', () => {
    const days = { '2026-06-11': rec(''), '2026-06-10': rec('') };
    expect(isFatigued(days, today, { pasta: 100 })).toBe(false);
  });
  it('前一天是祭典(非 cleared)不算连用', () => {
    const days = { '2026-06-11': { status: 'festival', loadoutProteins: 'chicken' }, '2026-06-10': rec('chicken') };
    expect(isFatigued(days, today, { chicken: 1 })).toBe(false);
  });
  it('proteinSetOf 只统计蛋白类且排序稳定', () => {
    expect(proteinSetOf({ chicken: 1, beef: 100, pasta: 200 })).toBe('beef,chicken');
    expect(proteinSetOf({ pasta: 200 })).toBe('');
  });
});

describe('judge 裁判判定阈值(ok / near / under / over)', () => {
  const eatenOf = (p) => ({ p, c: 225, f: 60, kcal: 2000 });
  const state = (p) => judge(eatenOf(p), {}, 13, T).verdicts.p.state;
  it('恰好 105% 仍是 ok,刚超过即 over', () => {
    expect(state(140 * 1.05)).toBe('ok');
    expect(state(140 * 1.05 + 0.1)).toBe('over');
  });
  it('95% 是 ok 下限,85% 是 near 下限,再低为 under', () => {
    expect(state(140 * 0.95)).toBe('ok');
    expect(state(140 * 0.95 - 0.1)).toBe('near');
    expect(state(140 * 0.85)).toBe('near');
    expect(state(140 * 0.85 - 0.1)).toBe('under');
  });
  it('目标为 0 时按命中处理(不除零)', () => {
    const v = judge({ p: 50, c: 0, f: 0, kcal: 0 }, {}, 13, { p: 0, c: 0, f: 0, kcal: 0 }).verdicts.p;
    expect(v.state).toBe('ok');
  });
});

describe('loadoutMacros / beefFat 边界', () => {
  it('未知食材与 0 数量被忽略', () => {
    expect(loadoutMacros({ nope: 5, chicken: 0 }, 13).kcal).toBe(0);
  });
  it('beefFat 越界被钳制在 0–40,非数字回退默认 9', () => {
    expect(beefFatPerG(-5)).toBe(0);
    expect(beefFatPerG(100)).toBeCloseTo(40 * 0.8 / 100);
    expect(beefFatPerG('abc')).toBeCloseTo(9 * 0.8 / 100);
  });
});

describe('advisorFill 军师推荐(自动配齐按钮)', () => {
  it('空选择范围回退默认套装,产出合法 loadout', () => {
    const out = advisorFill({ p: 0, c: 0, f: 0, kcal: 0 }, [], 13, T);
    const keys = Object.keys(out);
    expect(keys.length).toBeGreaterThan(0);
    keys.forEach((k) => {
      expect(WAREHOUSE[k]).toBeTruthy();
      expect(out[k]).toBeGreaterThan(0);
    });
  });
  it('白天已吃接近目标时,推荐量随之收敛(不为负)', () => {
    const out = advisorFill({ p: 130, c: 210, f: 55, kcal: 1900 }, [], 13, T);
    Object.values(out).forEach((q) => expect(q).toBeGreaterThanOrEqual(0));
  });
  it('选择范围里的未知食材被过滤,不会崩溃', () => {
    expect(() => advisorFill({ p: 0, c: 0, f: 0, kcal: 0 }, ['ghost', 'chicken', 'pho'], 13, T)).not.toThrow();
  });
});
