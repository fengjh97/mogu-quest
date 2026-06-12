import React, { useMemo, useState } from 'react';
import { useGame } from '../game/store.js';
import { BUILDINGS, ACHIEVEMENTS, heroStage, levelFromXp, currentStreak, streakUpTo, MONSTERS } from '../game/content.js';
import { DINNER_PROTEINS, DEFAULT_TARGETS } from '../engine/calc.js';
import { Card, SectionTitle, asset, Pill } from '../components/ui.jsx';
import { Settlement } from '../components/Settlement.jsx';
import { DEFAULT_INPUTS, deriveDay } from './Battle.jsx';

export default function Island({ todayKey }) {
  const xp = useGame((s) => s.xp);
  const coins = useGame((s) => s.coins);
  const totalClears = useGame((s) => s.totalClears);
  const saltGuardDays = useGame((s) => s.saltGuardDays);
  const buildings = useGame((s) => s.buildings);
  const achievements = useGame((s) => s.achievements);
  const days = useGame((s) => s.days);
  const targets = useGame((s) => s.targets);
  const buyBuilding = useGame((s) => s.buyBuilding);

  const lv = levelFromXp(xp);
  const stage = heroStage(lv.level);
  const streak = currentStreak(days, todayKey);
  const bestStreak = useMemo(() => {
    let best = 0;
    Object.keys(days).forEach((k) => {
      const r = days[k];
      if (r && (r.status === 'cleared' || r.status === 'festival')) best = Math.max(best, streakUpTo(days, k));
    });
    return best;
  }, [days]);

  const [justBought, setJustBought] = useState(null);
  const [achPop, setAchPop] = useState(null);
  const ownedCount = Object.keys(buildings).length;

  // ===== 补给小屋:采购清单(按今日配方推算) =====
  const [shopDays, setShopDays] = useState(7);
  const rec = days[todayKey];
  const inputs = { ...DEFAULT_INPUTS, ...(rec?.inputs || {}) };
  const d = useMemo(() => deriveDay(inputs, targets), [JSON.stringify(inputs), targets]); // eslint-disable-line
  const dailyProtein = (k) => {
    const def = DINNER_PROTEINS[k];
    const eatenP = (d.result.lunch?.p || 0) + (d.result.preWorkout?.p || 0);
    const need = Math.max(0, Math.min(120, targets.p) - eatenP);
    return Math.max(0, Math.round(need / def.p / def.step) * def.step);
  };
  const carbKcalNow = (d.result.plan.pasta || 0) * 3.55 + (d.result.plan.nissin || 0) * 291 + (d.result.plan.pho || 0) * 210 + (d.result.plan.bifun || 0) * 3.45;
  const dailyCarb = (k) => {
    const b = carbKcalNow > 0 ? carbKcalNow : 500;
    if (k === 'pasta') return Math.round(b / 3.55 / 10) * 10;
    if (k === 'bifun') return Math.round(b / 3.45 / 10) * 10;
    if (k === 'nissin') return Math.max(1, Math.round(b / 291));
    if (k === 'pho') return Math.max(1, Math.round(b / 210));
    return 0;
  };
  const wk = (daily, unit) => {
    if (!daily || daily <= 0) return null;
    const total = daily * shopDays;
    if (unit === 'g') { const g = Math.ceil(total / 50) * 50; return g >= 1000 ? `≈ ${(g / 1000).toFixed(1)}kg` : `≈ ${g}g`; }
    if (unit === 'ml') { const ml = Math.ceil(total / 100) * 100; return ml >= 1000 ? `≈ ${(ml / 1000).toFixed(1)}L` : `≈ ${ml}ml`; }
    return `≈ ${Math.ceil(total)}${unit}`;
  };
  const supplyRows = [
    { name: '牛肉 切り落とし', qty: wk(dailyProtein('beef'), 'g') },
    { name: '速食鸡胸', qty: wk(Math.max(inputs.preChicken, dailyProtein('chicken')), '块') },
    { name: '鸡蛋', qty: wk(Math.max(2, inputs.preEggs), '个') },
    { name: 'オイコス', qty: wk(inputs.dinnerOikos, '個') },
    { name: '干意面', qty: inputs.planKey === 'pasta' ? wk(dailyCarb('pasta'), 'g') : null },
    { name: '日清非油炸面', qty: inputs.planKey === 'nissin' ? wk(dailyCarb('nissin'), '包') : null },
    { name: '越南米粉', qty: inputs.planKey === 'pho' ? wk(dailyCarb('pho'), '包') : null },
    { name: '纯干米粉', qty: inputs.planKey === 'bifun' ? wk(dailyCarb('bifun'), 'g') : null },
    { name: 'ペペロン酱', qty: inputs.fatSources.includes('sauce') ? wk(1, '包') : null },
    { name: '番茄汁/蔬菜汁', qty: wk(inputs.drinkMl, 'ml') },
  ].filter((r) => r.qty);

  return (
    <div className="space-y-5">
      {/* ===== 岛屿全景 ===== */}
      <div className="relative rounded-blob overflow-hidden border border-line shadow-soft">
        <img src={asset('island-base')} alt="MoguQuest 小岛" className="w-full h-44 sm:h-56 object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/55 to-transparent px-5 py-3 flex items-end justify-between">
          <div>
            <div className="font-display font-extrabold text-white text-lg drop-shadow">もぐもぐ小岛</div>
            <div className="text-[10px] text-white/85">已建成 {ownedCount}/{BUILDINGS.length} 座建筑</div>
          </div>
          <div className="text-right">
            <div className="font-display font-extrabold text-sun text-xl tnum drop-shadow">🪙 {coins}</div>
          </div>
        </div>
      </div>

      {/* ===== 勇者 ===== */}
      <Card className="p-5">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl overflow-hidden border-2 border-pink/40 shrink-0 mon-idle">
            <img src={asset(stage.img)} alt={stage.title} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="font-display font-extrabold text-xl text-ink">Lv.{lv.level}</span>
              <span className="text-[12px] text-pinkdeep font-bold">{stage.title}</span>
            </div>
            <div className="relative h-2.5 rounded-full bg-linesoft overflow-hidden mt-2">
              <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-pink to-berry transition-all duration-700" style={{ width: `${Math.min(100, (lv.cur / lv.need) * 100)}%` }} />
            </div>
            <div className="text-[10px] text-inkfaint tnum mt-1">{lv.cur} / {lv.need} XP → Lv.{lv.level + 1}</div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2 mt-4 text-center">
          {[
            { v: totalClears, l: '总通关' },
            { v: streak, l: '当前连胜' },
            { v: bestStreak, l: '最高连胜' },
            { v: saltGuardDays, l: '钾之盾日' },
          ].map((x) => (
            <div key={x.l} className="rounded-2xl bg-linesoft/50 py-2.5">
              <div className="font-display font-extrabold text-lg text-ink tnum">{x.v}</div>
              <div className="text-[9px] text-inkfaint">{x.l}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* ===== 建筑商店 ===== */}
      <div>
        <SectionTitle emoji="🏗️" zh="岛屿建设" en="BUILD &amp; DECORATE" right={<span className="font-display font-bold text-sundeep tnum">🪙 {coins}</span>} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {BUILDINGS.map((b) => {
            const owned = !!buildings[b.id];
            const affordable = coins >= b.price;
            return (
              <Card key={b.id} className={`overflow-hidden ${owned ? '' : 'opacity-95'}`}>
                <div className="relative">
                  <img
                    src={asset(`bld-${b.id}`)} alt={b.name}
                    className={`w-full h-24 sm:h-28 object-cover transition-all ${owned ? '' : 'grayscale opacity-60'}`}
                  />
                  {owned && <span className="absolute top-2 right-2 text-[9px] bg-mintdeep text-white rounded-full px-2 py-0.5 font-bold">已建成</span>}
                </div>
                <div className="p-3">
                  <div className="font-display font-bold text-[13px] text-ink">{b.name}</div>
                  <div className="text-[9px] text-inkfaint leading-relaxed mt-0.5 h-7 overflow-hidden">{b.desc}</div>
                  {!owned && (
                    <button
                      onClick={() => {
                        const r = buyBuilding(b.id);
                        if (r) {
                          setJustBought(b.id);
                          setTimeout(() => setJustBought(null), 1500);
                          if (r.newAchievements?.length) setAchPop({ grade: 'S', earned: { xp: 0, coins: 0 }, streak: 0, levelBefore: 1, levelAfter: 1, newAchievements: r.newAchievements });
                        }
                      }}
                      disabled={!affordable}
                      className={`mt-2 w-full py-1.5 rounded-full text-[11px] font-bold transition-all active:scale-95 ${
                        affordable ? 'bg-sundeep text-white shadow-puff' : 'bg-linesoft text-inkfaint cursor-not-allowed'
                      }`}
                    >🪙 {b.price}</button>
                  )}
                  {justBought === b.id && <div className="text-center text-[10px] text-mintdeep font-bold mt-1">🎉 建成!</div>}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* ===== 补给小屋(采购清单) ===== */}
      <Card className="p-5">
        <SectionTitle emoji="🛖" zh="补给小屋 · 采购清单" en="SUPPLY HUT" right={
          <div className="flex gap-1.5">
            {[3, 7, 14].map((n) => <Pill key={n} small active={shopDays === n} onClick={() => setShopDays(n)}>{n}天</Pill>)}
          </div>
        } />
        {!buildings.supply && <div className="text-[10px] text-inkfaint mb-2">(还没盖补给小屋也能看清单 — 盖了之后小屋会出现在岛上 ✨)</div>}
        <div className="divide-y divide-linesoft">
          {supplyRows.map((r) => (
            <div key={r.name} className="flex items-center justify-between py-2.5">
              <span className="text-[13px] text-ink font-cjk">{r.name}</span>
              <span className="font-display font-bold text-[14px] text-inksoft tnum">{r.qty}</span>
            </div>
          ))}
        </div>
        <div className="text-[10px] text-inkfaint mt-2">按今日配方 × {shopDays} 天推算,可买量已取整</div>
      </Card>

      {/* ===== 成就墙 ===== */}
      <div>
        <SectionTitle emoji="🏆" zh="成就墙" en="ACHIEVEMENTS" right={<span className="text-[11px] text-inkfaint tnum">{Object.keys(achievements).length}/{ACHIEVEMENTS.length}</span>} />
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
          {ACHIEVEMENTS.map((a) => {
            const got = !!achievements[a.id];
            return (
              <div key={a.id} className={`rounded-2xl border p-3 text-center transition-all ${got ? 'bg-sun/10 border-sun/40' : 'bg-linesoft/40 border-linesoft'}`}>
                <div className={`text-2xl ${got ? '' : 'grayscale opacity-40'}`}>{a.emoji}</div>
                <div className={`text-[10px] font-bold mt-1 ${got ? 'text-ink' : 'text-inkfaint'}`}>{a.name}</div>
                <div className="text-[8px] text-inkfaint mt-0.5 leading-tight">{a.desc}</div>
              </div>
            );
          })}
        </div>
      </div>

      <Settlement data={achPop} onClose={() => setAchPop(null)} />
    </div>
  );
}
