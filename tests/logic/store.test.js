// 按钮背后的 store 动作边界:购买 / 结算 / 撤销 / 预约 / 导入
import { describe, it, expect } from 'vitest';
import { useGame } from '../../src/game/store.js';
import { BUILDINGS, GRADE_REWARDS, FESTIVAL_REWARD } from '../../src/game/content.js';

const g = () => useGame.getState();
const today = '2026-06-12';
const TOTALS_S = { p: 140, c: 225, f: 60, kcal: 2000 }; // 恰好命中 → S
const payload = (over = {}) => ({
  dayKey: today, totals: TOTALS_S, items: [], electrolyte: null,
  raged: false, backfill: false, ...over,
});

describe('buyBuilding 购买按钮边界', () => {
  it('金币差 1 枚买不到,分文不动', () => {
    useGame.setState({ coins: 199 });
    expect(g().buyBuilding('sign')).toBe(false); // sign 价格 200
    expect(g().coins).toBe(199);
    expect(g().buildings.sign).toBeUndefined();
  });
  it('金币恰好等于价格可以买,余额归零', () => {
    useGame.setState({ coins: 200 });
    expect(g().buyBuilding('sign')).toBeTruthy();
    expect(g().coins).toBe(0);
    expect(g().buildings.sign).toBeTruthy();
  });
  it('重复购买同一建筑被拒绝(双击保护)', () => {
    useGame.setState({ coins: 400 });
    g().buyBuilding('sign');
    expect(g().buyBuilding('sign')).toBe(false);
    expect(g().coins).toBe(200); // 只扣一次
  });
  it('未知建筑 id 返回 false', () => {
    useGame.setState({ coins: 99999 });
    expect(g().buyBuilding('ufo')).toBe(false);
  });
  it('买齐全部 10 座,最后一座解锁「小岛之主」成就', () => {
    useGame.setState({ coins: BUILDINGS.reduce((s, b) => s + b.price, 0) });
    const results = BUILDINGS.map((b) => g().buyBuilding(b.id));
    expect(results.every(Boolean)).toBe(true);
    expect(results.slice(0, -1).every((r) => r.newAchievements.length === 0)).toBe(true);
    expect(results.at(-1).newAchievements).toContain('all_buildings');
    expect(g().coins).toBe(0);
  });
});

describe('confirmDay 收尾按钮边界', () => {
  it('正常结算发放 S 评级奖励 + 1 连胜奖励', () => {
    const r = g().confirmDay(payload());
    expect(r.grade).toBe('S');
    expect(r.earned).toEqual({ xp: GRADE_REWARDS.S.xp + 10, coins: GRADE_REWARDS.S.coins + 5 });
    expect(g().totalClears).toBe(1);
    expect(r.newAchievements).toContain('first_clear');
    expect(r.newAchievements).toContain('first_s');
  });
  it('同一天重复结算返回 null,奖励不重复发放(双击保护)', () => {
    g().confirmDay(payload());
    const xp = g().xp;
    expect(g().confirmDay(payload())).toBeNull();
    expect(g().xp).toBe(xp);
  });
  it('补登的 S 被封顶为 B;本来就是 C 不受影响', () => {
    const r = g().confirmDay(payload({ backfill: true }));
    expect(r.grade).toBe('B');
    const r2 = g().confirmDay(payload({
      dayKey: '2026-06-10', backfill: true,
      totals: { p: 0, c: 0, f: 0, kcal: 0 },
    }));
    expect(r2.grade).toBe('C');
  });
  it('奖励倍率(buff/暴击/疲劳)只乘在经济层并四舍五入', () => {
    const r = g().confirmDay(payload({ mults: { xp: 1.5, coins: 0.8 } }));
    expect(r.earned.xp).toBe(Math.round((GRADE_REWARDS.S.xp + 10) * 1.5));
    expect(r.earned.coins).toBe(Math.round((GRADE_REWARDS.S.coins + 5) * 0.8));
  });
  it('钾≥钠的结算累计钾之盾天数,第 7 天解锁成就', () => {
    useGame.setState({ saltGuardDays: 6 });
    const r = g().confirmDay(payload({ electrolyte: { balanced: true, sodium_mg: 100, potassium_mg: 200 } }));
    expect(g().saltGuardDays).toBe(7);
    expect(r.newAchievements).toContain('salt_guard7');
  });
  it('累计通关 10 天恰好解锁「十胜将军」', () => {
    useGame.setState({ totalClears: 9 });
    const r = g().confirmDay(payload());
    expect(r.newAchievements).toContain('clears10');
  });
  it('连胜恰好 7 天解锁「七日连胜」', () => {
    const days = {};
    for (let i = 1; i <= 6; i++) days[`2026-06-${String(12 - i).padStart(2, '0')}`] = { status: 'cleared' };
    useGame.setState({ days });
    const r = g().confirmDay(payload());
    expect(r.streak).toBe(7);
    expect(r.newAchievements).toContain('streak7');
  });
});

describe('confirmFestival 祭典收尾按钮边界', () => {
  it('发放固定奖励并解锁祭典成就', () => {
    const r = g().confirmFestival(today, null);
    expect(r.earned).toEqual(FESTIVAL_REWARD);
    expect(r.newAchievements).toContain('first_festival');
    expect(g().days[today].status).toBe('festival');
  });
  it('已结算的日子再点收尾返回 null', () => {
    g().confirmFestival(today, null);
    expect(g().confirmFestival(today, null)).toBeNull();
    expect(g().confirmDay(payload())).toBeNull(); // 祭典日也不能再讨伐结算
  });
});

describe('reopenDay 撤销按钮边界', () => {
  it('收回奖励且 XP/金币/通关数不会被扣成负数', () => {
    g().confirmDay(payload()); // earned 250xp/305coin
    useGame.setState({ xp: 10, coins: 5 }); // 模拟奖励已被花掉
    g().reopenDay(today);
    expect(g().xp).toBe(0);
    expect(g().coins).toBe(0);
    expect(g().totalClears).toBe(0);
    expect(g().days[today].status).toBe('open');
  });
  it('撤销保留当日输入快照', () => {
    g().saveDayInputs(today, { lunchKcal: 750 });
    g().confirmDay(payload());
    g().reopenDay(today);
    expect(g().days[today].inputs.lunchKcal).toBe(750);
  });
  it('对未结算/不存在的日子撤销是无操作', () => {
    const before = g().xp;
    g().reopenDay('2099-01-01');
    g().saveDayInputs(today, {});
    g().reopenDay(today); // status=open
    expect(g().xp).toBe(before);
  });
  it('撤销钾之盾日同时回退 saltGuardDays', () => {
    g().confirmDay(payload({ electrolyte: { balanced: true } }));
    expect(g().saltGuardDays).toBe(1);
    g().reopenDay(today);
    expect(g().saltGuardDays).toBe(0);
  });
});

describe('bookFestival / unbookFestival 预约按钮', () => {
  it('预约与取消互逆', () => {
    g().bookFestival(today);
    expect(g().festivals[today]).toBe(true);
    g().unbookFestival(today);
    expect(g().festivals[today]).toBeUndefined();
  });
  it('取消不存在的预约不报错', () => {
    expect(() => g().unbookFestival('2099-01-01')).not.toThrow();
  });
});

describe('markScout 零食侦察成就幂等', () => {
  it('首次返回成就,再次返回空数组', () => {
    expect(g().markScout()).toEqual(['scout1']);
    expect(g().markScout()).toEqual([]);
  });
});

describe('importSave 导入按钮边界', () => {
  it('非法 JSON / 缺 days 字段 → false,存档不被污染', () => {
    const xpBefore = g().xp;
    expect(g().importSave('not json at all')).toBe(false);
    expect(g().importSave('{"xp": 999}')).toBe(false);
    expect(g().importSave('null')).toBe(false);
    expect(g().xp).toBe(xpBefore);
  });
  it('合法存档 → true 并写入', () => {
    expect(g().importSave(JSON.stringify({ days: {}, xp: 777, coins: 88 }))).toBe(true);
    expect(g().xp).toBe(777);
    expect(g().coins).toBe(88);
  });
  it('exportSave → importSave 往返一致', () => {
    useGame.setState({ xp: 123, coins: 456 });
    const dump = g().exportSave();
    useGame.setState({ xp: 0, coins: 0 });
    expect(g().importSave(dump)).toBe(true);
    expect(g().xp).toBe(123);
    expect(g().coins).toBe(456);
  });
});
