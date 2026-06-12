// 评级 / 等级 / 连胜 / 日界线的纯逻辑边界(这些是结算按钮背后的判定)
import { describe, it, expect } from 'vitest';
import {
  gradeDay, streakBonus, levelFromXp, heroStage,
  prevDayKey, nextDayKey, canBackfill, streakUpTo, currentStreak, gameDayKey,
} from '../../src/game/content.js';

const T = { p: 140, c: 225, f: 60, kcal: 2000 };

describe('gradeDay 评级边界', () => {
  it('全部精确命中 → 8 分 S', () => {
    const r = gradeDay({ p: 140, c: 225, f: 60, kcal: 2000 }, T);
    expect(r.score).toBe(8);
    expect(r.grade).toBe('S');
  });

  it('宏量误差恰好 5% 仍得 2 分(闭区间)', () => {
    const r = gradeDay({ p: 147, c: 225, f: 60, kcal: 2000 }, T); // 140*1.05=147
    expect(r.parts.p).toBe(2);
  });

  it('宏量误差刚超 5% 降为 1 分;恰好 12% 仍 1 分;超 12% 得 0 分', () => {
    // 用 100 作目标避免浮点误差干扰精确边界
    const T100 = { ...T, p: 100 };
    expect(gradeDay({ p: 105.1, c: 225, f: 60, kcal: 2000 }, T100).parts.p).toBe(1);
    expect(gradeDay({ p: 112, c: 225, f: 60, kcal: 2000 }, T100).parts.p).toBe(1);
    expect(gradeDay({ p: 112.1, c: 225, f: 60, kcal: 2000 }, T100).parts.p).toBe(0);
  });

  it('热量上界:目标+5 以内得 2 分,+6 降 1 分;1.05 倍是 1 分的上限', () => {
    expect(gradeDay({ p: 140, c: 225, f: 60, kcal: 2005 }, T).parts.kcal).toBe(2);
    expect(gradeDay({ p: 140, c: 225, f: 60, kcal: 2006 }, T).parts.kcal).toBe(1);
    expect(gradeDay({ p: 140, c: 225, f: 60, kcal: 2100 }, T).parts.kcal).toBe(1);
    expect(gradeDay({ p: 140, c: 225, f: 60, kcal: 2101 }, T).parts.kcal).toBe(0);
  });

  it('热量下界:85% 得 2 分,84.9% 降 1 分;75% 是 1 分下限', () => {
    expect(gradeDay({ p: 140, c: 225, f: 60, kcal: 1700 }, T).parts.kcal).toBe(2);
    expect(gradeDay({ p: 140, c: 225, f: 60, kcal: 1699 }, T).parts.kcal).toBe(1);
    expect(gradeDay({ p: 140, c: 225, f: 60, kcal: 1500 }, T).parts.kcal).toBe(1);
    expect(gradeDay({ p: 140, c: 225, f: 60, kcal: 1499 }, T).parts.kcal).toBe(0);
  });

  it('评级阈值:8=S / 6=A / 4=B / 3=C', () => {
    // 8 分
    expect(gradeDay({ p: 140, c: 225, f: 60, kcal: 2000 }, T).grade).toBe('S');
    // 6 分:p、c 各掉 1 分
    expect(gradeDay({ p: 140 * 1.1, c: 225 * 1.1, f: 60, kcal: 2000 }, T).grade).toBe('A');
    // 4 分:p、c 各 0 分
    expect(gradeDay({ p: 0, c: 0, f: 60, kcal: 2000 }, T).grade).toBe('B');
    // 3 分以下:再把 f 掉 1 分
    expect(gradeDay({ p: 0, c: 0, f: 60 * 1.1, kcal: 2000 }, T).grade).toBe('C');
  });

  it('目标为 0 的项直接给 2 分(不除零)', () => {
    const r = gradeDay({ p: 999, c: 0, f: 0, kcal: 0 }, { p: 0, c: 0, f: 0, kcal: 0 });
    expect(r.score).toBe(8);
  });
});

describe('streakBonus 连胜奖励封顶', () => {
  it('0 连胜无奖励', () => {
    expect(streakBonus(0)).toEqual({ xp: 0, coins: 0 });
  });
  it('10 连胜到达上限,11 连胜不再增长', () => {
    expect(streakBonus(10)).toEqual({ xp: 100, coins: 50 });
    expect(streakBonus(11)).toEqual({ xp: 100, coins: 50 });
  });
});

describe('levelFromXp 等级曲线边界', () => {
  it('0 XP = Lv.1,需 120 升级', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, cur: 0, need: 120 });
  });
  it('119 XP 仍 Lv.1,120 XP 恰好升 Lv.2', () => {
    expect(levelFromXp(119).level).toBe(1);
    expect(levelFromXp(120)).toEqual({ level: 2, cur: 0, need: 200 });
  });
  it('负数 / undefined 按 0 处理', () => {
    expect(levelFromXp(-50).level).toBe(1);
    expect(levelFromXp(undefined).level).toBe(1);
  });
  it('等级封顶 99,不会死循环', () => {
    expect(levelFromXp(1e9).level).toBe(99);
  });
});

describe('heroStage 进化阶段边界', () => {
  it('Lv.3 仍是一阶,Lv.4 恰好进化二阶', () => {
    expect(heroStage(3).title).toBe('见习小勇者');
    expect(heroStage(4).title).toBe('旅途厨士');
  });
  it('Lv.26 起最终阶段,Lv.99 不越界', () => {
    expect(heroStage(26).title).toBe('传说之星');
    expect(heroStage(99).title).toBe('传说之星');
  });
});

describe('日界线 / 补登窗口', () => {
  it('跨月跨年 prevDayKey / nextDayKey', () => {
    expect(prevDayKey('2026-01-01')).toBe('2025-12-31');
    expect(nextDayKey('2025-12-31')).toBe('2026-01-01');
    expect(nextDayKey('2026-02-28')).toBe('2026-03-01'); // 平年
    expect(nextDayKey('2024-02-28')).toBe('2024-02-29'); // 闰年
  });
  it('凌晨 4 点切日:03:59 算前一天,04:00 算当天', () => {
    expect(gameDayKey(new Date(2026, 5, 12, 3, 59))).toBe('2026-06-11');
    expect(gameDayKey(new Date(2026, 5, 12, 4, 0))).toBe('2026-06-12');
  });
  it('canBackfill 只允许补昨天', () => {
    expect(canBackfill('2026-06-11', '2026-06-12')).toBe(true);
    expect(canBackfill('2026-06-12', '2026-06-12')).toBe(false);
    expect(canBackfill('2026-06-10', '2026-06-12')).toBe(false);
  });
});

describe('连胜计算边界', () => {
  const mk = (status) => ({ status });
  it('cleared 与 festival 都算打卡,open 中断', () => {
    const days = {
      '2026-06-12': mk('cleared'),
      '2026-06-11': mk('festival'),
      '2026-06-10': mk('cleared'),
      '2026-06-09': mk('open'),
      '2026-06-08': mk('cleared'),
    };
    expect(streakUpTo(days, '2026-06-12')).toBe(3);
  });
  it('今天未结算不算断:从昨天往前数', () => {
    const days = { '2026-06-11': mk('cleared'), '2026-06-10': mk('cleared') };
    expect(currentStreak(days, '2026-06-12')).toBe(2);
  });
  it('空记录连胜为 0', () => {
    expect(currentStreak({}, '2026-06-12')).toBe(0);
  });
});
