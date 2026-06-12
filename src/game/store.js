// ============================================================
// 游戏存档 store:zustand + localStorage 持久化 + Gist 云同步
// ============================================================
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { DEFAULT_TARGETS, DEFAULT_TDEE } from '../engine/calc.js';
import {
  ACHIEVEMENTS, BUILDINGS, GRADE_REWARDS, FESTIVAL_REWARD,
  gradeDay, streakBonus, levelFromXp, gameDayKey, prevDayKey, streakUpTo,
} from './content.js';
import { ensureGist, pullSave, pushSave } from './gist.js';

const SAVE_KEY = 'mogu-save-v1';

// 需要同步到云端的字段(UI 瞬态不进存档)
const SAVE_FIELDS = [
  'targets', 'tdee', 'xp', 'coins', 'totalClears', 'saltGuardDays',
  'buildings', 'achievements', 'days', 'festivals',
  'geminiKey', 'gistToken', 'gistId', 'savedAt',
];
const pickSave = (s) => Object.fromEntries(SAVE_FIELDS.map((k) => [k, s[k]]));

let pushTimer = null;

export const useGame = create(
  persist(
    (set, get) => ({
      // ===== 档案 =====
      targets: { ...DEFAULT_TARGETS },
      tdee: DEFAULT_TDEE,
      xp: 0,
      coins: 0,
      totalClears: 0,
      saltGuardDays: 0,
      buildings: {},     // {id: 购买时间戳}
      achievements: {},  // {id: 解锁时间戳}
      days: {},          // {YYYY-MM-DD: dayRecord}
      festivals: {},     // {YYYY-MM-DD: true} 预约的祭典日
      geminiKey: '',
      gistToken: '',
      gistId: '',
      savedAt: 0,
      syncState: { status: 'idle', msg: '' }, // idle|syncing|ok|error(瞬态)

      // ===== 基础设置 =====
      setTargets: (t) => get()._mut({ targets: t }),
      setTdee: (v) => get()._mut({ tdee: v }),
      setGeminiKey: (v) => get()._mut({ geminiKey: v }),

      // 写入 + 打时间戳 + 触发云推送
      _mut: (patch) => {
        set({ ...patch, savedAt: Date.now() });
        get()._schedulePush();
      },

      // ===== 每日输入快照(随时保存,刷新不丢) =====
      saveDayInputs: (dayKey, inputs) => {
        const days = { ...get().days };
        const rec = days[dayKey] || { status: 'open' };
        days[dayKey] = { ...rec, inputs };
        // 输入快照高频变化,不打 savedAt / 不推云(收尾时一并推)
        set({ days });
      },

      // ===== 收尾确认:讨伐结算 =====
      // payload: { dayKey, totals, items, electrolyte, raged, backfill,
      //            mults: {xp, coins}(buff/羁绊/疲劳/暴击加成), loadoutProteins, battleLog }
      confirmDay: (payload) => {
        const s = get();
        const { dayKey, totals, items, electrolyte, raged, backfill, mults, loadoutProteins, battleLog } = payload;
        const prevRec = s.days[dayKey];
        if (prevRec && prevRec.status !== 'open') return null; // 已结算过

        let { grade, score, parts } = gradeDay(totals, s.targets);
        if (backfill && (grade === 'S' || grade === 'A')) grade = 'B'; // 补登封顶 B

        const days = { ...s.days };
        days[dayKey] = {
          ...(prevRec || {}),
          status: 'cleared',
          grade, score, parts,
          totals, items, electrolyte,
          raged: !!raged,
          backfill: !!backfill,
          confirmedAt: Date.now(),
        };

        const streak = streakUpTo(days, dayKey);
        const base = GRADE_REWARDS[grade];
        const bonus = streakBonus(streak);
        const xpMult = mults?.xp ?? 1;
        const coinMult = mults?.coins ?? 1;
        const earned = {
          xp: Math.round((base.xp + bonus.xp) * xpMult),
          coins: Math.round((base.coins + bonus.coins) * coinMult),
        };
        days[dayKey].earned = earned;
        days[dayKey].streak = streak;
        if (loadoutProteins != null) days[dayKey].loadoutProteins = loadoutProteins;
        if (battleLog) days[dayKey].battleLog = battleLog;

        const levelBefore = levelFromXp(s.xp).level;
        const xp = s.xp + earned.xp;
        const coins = s.coins + earned.coins;
        const totalClears = s.totalClears + 1;
        const kBalanced = !!(electrolyte && electrolyte.balanced);
        const saltGuardDays = s.saltGuardDays + (kBalanced ? 1 : 0);
        const levelAfter = levelFromXp(xp).level;

        // ===== 成就判定 =====
        const newly = [];
        const ach = { ...s.achievements };
        const unlock = (id) => { if (!ach[id]) { ach[id] = Date.now(); newly.push(id); } };
        if (totalClears >= 1) unlock('first_clear');
        if (grade === 'S') unlock('first_s');
        if (totalClears >= 10) unlock('clears10');
        if (totalClears >= 50) unlock('clears50');
        if (totalClears >= 100) unlock('clears100');
        if (streak >= 7) unlock('streak7');
        if (streak >= 30) unlock('streak30');
        if (raged) unlock('rage_clear');
        if (saltGuardDays >= 7) unlock('salt_guard7');
        if (levelAfter >= 10) unlock('level10');
        // 三连 S
        let sRun = 0, k = dayKey;
        for (;;) {
          const r = days[k];
          if (!r || r.status !== 'cleared' || r.grade !== 'S') break;
          sRun += 1; k = prevDayKey(k);
          if (sRun >= 3) break;
        }
        if (sRun >= 3) unlock('s_streak3');
        // 祭典次日自律
        const yest = days[prevDayKey(dayKey)];
        if (yest && yest.status === 'festival' && (grade === 'S' || grade === 'A')) unlock('festival_return');

        set({ days, xp, coins, totalClears, saltGuardDays, achievements: ach, savedAt: Date.now() });
        get()._schedulePush();
        return { grade, score, parts, earned, streak, levelBefore, levelAfter, newAchievements: newly };
      },

      // ===== 祭典收尾(免评级,保连胜) =====
      confirmFestival: (dayKey, cheatSummary) => {
        const s = get();
        const prevRec = s.days[dayKey];
        if (prevRec && prevRec.status !== 'open') return null;
        const days = { ...s.days };
        days[dayKey] = {
          ...(prevRec || {}),
          status: 'festival',
          grade: 'F',
          cheat: cheatSummary || null,
          confirmedAt: Date.now(),
        };
        const streak = streakUpTo(days, dayKey);
        days[dayKey].earned = { ...FESTIVAL_REWARD };
        days[dayKey].streak = streak;
        const ach = { ...s.achievements };
        const newly = [];
        if (!ach.first_festival) { ach.first_festival = Date.now(); newly.push('first_festival'); }
        const levelBefore = levelFromXp(s.xp).level;
        const xp = s.xp + FESTIVAL_REWARD.xp;
        set({
          days, achievements: ach,
          xp, coins: s.coins + FESTIVAL_REWARD.coins,
          savedAt: Date.now(),
        });
        get()._schedulePush();
        return { grade: 'F', earned: { ...FESTIVAL_REWARD }, streak, levelBefore, levelAfter: levelFromXp(xp).level, newAchievements: newly };
      },

      bookFestival: (dateKey) => {
        const festivals = { ...get().festivals, [dateKey]: true };
        get()._mut({ festivals });
      },
      unbookFestival: (dateKey) => {
        const festivals = { ...get().festivals };
        delete festivals[dateKey];
        get()._mut({ festivals });
      },

      // ===== 误操作撤销:重开当日(收回奖励) =====
      reopenDay: (dayKey) => {
        const s = get();
        const rec = s.days[dayKey];
        if (!rec || rec.status === 'open') return;
        const days = { ...s.days };
        const earned = rec.earned || { xp: 0, coins: 0 };
        const wasClear = rec.status === 'cleared';
        const kBalanced = !!(rec.electrolyte && rec.electrolyte.balanced);
        days[dayKey] = { status: 'open', inputs: rec.inputs };
        set({
          days,
          xp: Math.max(0, s.xp - earned.xp),
          coins: Math.max(0, s.coins - earned.coins),
          totalClears: Math.max(0, s.totalClears - (wasClear ? 1 : 0)),
          saltGuardDays: Math.max(0, s.saltGuardDays - (wasClear && kBalanced ? 1 : 0)),
          savedAt: Date.now(),
        });
        get()._schedulePush();
      },

      // ===== 建筑购买 =====
      buyBuilding: (id) => {
        const s = get();
        const b = BUILDINGS.find((x) => x.id === id);
        if (!b || s.buildings[id] || s.coins < b.price) return false;
        const buildings = { ...s.buildings, [id]: Date.now() };
        const ach = { ...s.achievements };
        const newly = [];
        if (Object.keys(buildings).length >= BUILDINGS.length && !ach.all_buildings) {
          ach.all_buildings = Date.now(); newly.push('all_buildings');
        }
        set({ buildings, coins: s.coins - b.price, achievements: ach, savedAt: Date.now() });
        get()._schedulePush();
        return { newAchievements: newly };
      },

      // ===== 零食侦察成就 =====
      markScout: () => {
        const s = get();
        if (s.achievements.scout1) return [];
        const achievements = { ...s.achievements, scout1: Date.now() };
        get()._mut({ achievements });
        return ['scout1'];
      },

      // ===== Gist 云同步 =====
      setGistToken: async (token) => {
        if (!token) { get()._mut({ gistToken: '', gistId: '' }); return; }
        set({ syncState: { status: 'syncing', msg: '连接 GitHub…' } });
        try {
          const gistId = await ensureGist(token);
          set({ gistToken: token, gistId, savedAt: Date.now() });
          await get().syncNow();
        } catch (e) {
          set({ syncState: { status: 'error', msg: e.message || '连接失败' } });
        }
      },

      syncNow: async () => {
        const s = get();
        if (!s.gistToken || !s.gistId) return;
        set({ syncState: { status: 'syncing', msg: '同步中…' } });
        try {
          const remote = await pullSave(s.gistToken, s.gistId);
          if (remote && remote.savedAt && remote.savedAt > get().savedAt) {
            // 远端更新:整档采用远端,但本地多出来的日子合并保留
            const mergedDays = { ...remote.days };
            Object.entries(get().days || {}).forEach(([k, v]) => {
              const rv = mergedDays[k];
              if (!rv || ((v.confirmedAt || 0) > (rv.confirmedAt || 0))) mergedDays[k] = v;
            });
            set({ ...remote, days: mergedDays, gistToken: s.gistToken, gistId: s.gistId });
          } else {
            await pushSave(s.gistToken, s.gistId, pickSave(get()));
          }
          set({ syncState: { status: 'ok', msg: `已同步 ${new Date().toLocaleTimeString()}` } });
        } catch (e) {
          set({ syncState: { status: 'error', msg: e.message || '同步失败' } });
        }
      },

      _schedulePush: () => {
        const s = get();
        if (!s.gistToken || !s.gistId) return;
        if (pushTimer) clearTimeout(pushTimer);
        pushTimer = setTimeout(async () => {
          try {
            await pushSave(get().gistToken, get().gistId, pickSave(get()));
            set({ syncState: { status: 'ok', msg: `已同步 ${new Date().toLocaleTimeString()}` } });
          } catch (e) {
            set({ syncState: { status: 'error', msg: e.message || '推送失败' } });
          }
        }, 2500);
      },

      // ===== 导入导出 =====
      exportSave: () => JSON.stringify(pickSave(get()), null, 2),
      importSave: (text) => {
        try {
          const obj = JSON.parse(text);
          if (!obj || typeof obj !== 'object' || !('days' in obj)) throw new Error('bad');
          set({ ...obj, savedAt: Date.now() });
          get()._schedulePush();
          return true;
        } catch { return false; }
      },
    }),
    {
      name: SAVE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => pickSave(s),
    }
  )
);

export { gameDayKey };
