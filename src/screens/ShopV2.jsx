import React, { useMemo, useState } from 'react';
import { useGame } from '../game/store.js';
import { BUILDINGS } from '../game/content.js';
import { DEFAULT_INPUTS, deriveDaytime } from '../game/derive.js';
import { WAREHOUSE, advisorFill } from '../game/loadout.js';
import { PxWin, PxTitle, PxBtn, PxPill, asset } from '../components/pixel.jsx';
import { Settlement } from '../components/Settlement.jsx';

export default function ShopV2({ todayKey }) {
  const coins = useGame((s) => s.coins);
  const buildings = useGame((s) => s.buildings);
  const days = useGame((s) => s.days);
  const targets = useGame((s) => s.targets);
  const buyBuilding = useGame((s) => s.buyBuilding);

  const [achPop, setAchPop] = useState(null);
  const [justBought, setJustBought] = useState(null);

  // ===== 补给清单:按今日 loadout(没有则军师默认配置)× 天数 =====
  const [shopDays, setShopDays] = useState(7);
  const rec = days[todayKey];
  const inputs = { ...DEFAULT_INPUTS, ...(rec?.inputs || {}) };
  const day = useMemo(() => deriveDaytime(inputs), [JSON.stringify(inputs)]); // eslint-disable-line
  const loadout = useMemo(() => {
    const cur = inputs.loadout || {};
    if (Object.values(cur).some((q) => q > 0)) return cur;
    return advisorFill(day.eaten, inputs.advisorSel, inputs.beefFat, targets);
  }, [JSON.stringify(inputs), day, targets]); // eslint-disable-line

  const wk = (daily, unit) => {
    if (!daily || daily <= 0) return null;
    const total = daily * shopDays;
    if (unit === 'g') { const g = Math.ceil(total / 50) * 50; return g >= 1000 ? `≈ ${(g / 1000).toFixed(1)}kg` : `≈ ${g}g`; }
    if (unit === 'ml') { const ml = Math.ceil(total / 100) * 100; return ml >= 1000 ? `≈ ${(ml / 1000).toFixed(1)}L` : `≈ ${ml}ml`; }
    return `≈ ${Math.ceil(total)}${unit}`;
  };
  const supplyRows = [
    ...Object.entries(loadout).filter(([k, q]) => WAREHOUSE[k] && q > 0).map(([k, q]) => ({ name: WAREHOUSE[k].label, qty: wk(q, WAREHOUSE[k].unit) })),
    { name: '速食鸡胸(训练前)', qty: inputs.preChicken > 0 ? wk(inputs.preChicken, '块') : null },
    { name: '番茄汁/蔬菜汁', qty: wk(inputs.drinkMl, 'ml') },
  ].filter((r) => r.qty);

  return (
    <div className="space-y-4">
      {/* 建筑商店 */}
      <PxWin className="p-4">
        <PxTitle icon="🏗️" zh="装饰建筑(买了盖在镇上)" en="BUILD &amp; DECORATE" right={<span className="font-bold text-golddark tnum text-[13px]">🪙 {coins}</span>} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {BUILDINGS.map((b) => {
            const owned = !!buildings[b.id];
            const affordable = coins >= b.price;
            return (
              <div key={b.id} className={`border-[3px] rounded overflow-hidden bg-parch2 ${owned ? 'border-grassdark/60' : 'border-wood/40'}`}>
                <div className="relative bg-parch">
                  <img src={asset(`px-bld-${b.id}`)} alt={b.name} className={`px-img w-full h-20 sm:h-24 object-contain p-1 ${owned ? '' : 'grayscale opacity-55'}`} />
                  {owned && <span className="absolute top-1 right-1 text-[8px] bg-grassdark text-white rounded px-1.5 py-0.5 font-bold">已建成</span>}
                </div>
                <div className="p-2">
                  <div className="font-bold text-[11px] text-inkpx">{b.name}</div>
                  <div className="text-[8px] text-inkfaint leading-tight mt-0.5 h-6 overflow-hidden">{b.desc}</div>
                  {!owned && (
                    <PxBtn
                      onClick={() => {
                        const r = buyBuilding(b.id);
                        if (r) {
                          setJustBought(b.id);
                          setTimeout(() => setJustBought(null), 1500);
                          if (r.newAchievements?.length) setAchPop({ grade: 'S', earned: { xp: 0, coins: 0 }, streak: 0, levelBefore: 1, levelAfter: 1, newAchievements: r.newAchievements });
                        }
                      }}
                      disabled={!affordable}
                      className="mt-1.5 w-full py-1 text-[10px]"
                    >🪙 {b.price}</PxBtn>
                  )}
                  {justBought === b.id && <div className="text-center text-[9px] text-grassdark font-bold mt-1">🎉 已盖到镇上!</div>}
                </div>
              </div>
            );
          })}
        </div>
      </PxWin>

      {/* 补给清单 */}
      <PxWin className="p-4">
        <PxTitle icon="🛒" zh="补给清单" en="SUPPLY LIST" right={
          <div className="flex gap-1.5">
            {[3, 7, 14].map((n) => <PxPill key={n} active={shopDays === n} onClick={() => setShopDays(n)}>{n}天</PxPill>)}
          </div>
        } />
        <div className="divide-y divide-wood/20">
          {supplyRows.map((r) => (
            <div key={r.name} className="flex items-center justify-between py-2 text-[12px]">
              <span className="text-inkpx">{r.name}</span>
              <span className="font-bold text-inksoft tnum">{r.qty}</span>
            </div>
          ))}
        </div>
        <div className="text-[9px] text-inkfaint mt-2">按今日出战配置 × {shopDays} 天推算(没配队时按军师默认套装)</div>
      </PxWin>

      <Settlement data={achPop} onClose={() => setAchPop(null)} />
    </div>
  );
}
