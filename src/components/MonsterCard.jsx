import React from 'react';
import { asset } from './ui.jsx';

// 双段血条:实色=已吃进肚(实际伤害),半透明=按配方吃完后(预定伤害)
export function MonsterCard({ mon, eaten, planned, target, cleared, dmgList = [] }) {
  const over = !cleared && eaten > target * 1.05;
  const plannedOver = planned > target * 1.05;
  const img = cleared ? `${mon.img}-down` : over ? `${mon.img}-rage` : `${mon.img}-normal`;
  const pct = (v) => Math.min(100, target > 0 ? (v / target) * 100 : 0);
  const eatenPct = pct(eaten);
  const plannedPct = pct(planned);
  const hitting = dmgList.length > 0;
  const remain = Math.max(0, Math.round(target - eaten));

  return (
    <div className={`relative rounded-blob bg-card border shadow-soft p-3 sm:p-4 overflow-hidden transition-colors ${over ? 'border-red-300 rage-pulse' : 'border-line'}`}>
      {/* 伤害飘字 */}
      {dmgList.map((d) => (
        <div key={d.id} className="dmg-float absolute top-3 right-4 z-20 font-display font-extrabold text-lg" style={{ color: mon.color }}>
          -{d.amt}
        </div>
      ))}
      <div className="flex items-center gap-3">
        <div className={`relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl overflow-hidden border border-linesoft ${cleared ? '' : 'mon-idle'} ${hitting ? 'mon-hit' : ''}`}>
          <img src={asset(img)} alt={mon.species} className="w-full h-full object-cover" draggable={false} />
          {cleared && <div className="absolute inset-0 grid place-items-center bg-white/30"><span className="text-xl">💤</span></div>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <div className="truncate">
              <span className="font-display font-bold text-[15px] text-ink">{mon.name}</span>
              <span className="text-[10px] text-inkfaint ml-1.5">{mon.species}</span>
            </div>
            {over && <span className="text-[10px] font-bold text-red-400 shrink-0">暴走!</span>}
            {cleared && <span className="text-[10px] font-bold text-mintdeep shrink-0">满足✓</span>}
          </div>
          {/* HP 条 */}
          <div className="relative h-3 rounded-full bg-linesoft overflow-hidden mt-1.5">
            <div className="absolute inset-y-0 left-0 rounded-full opacity-35 transition-all duration-700" style={{ width: `${plannedPct}%`, backgroundColor: mon.color }} />
            <div className="absolute inset-y-0 left-0 rounded-full transition-all duration-700" style={{ width: `${eatenPct}%`, backgroundColor: over ? '#EF4444' : mon.color }} />
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-[10px] text-inkfaint tnum">
              已吃 <b className="text-inksoft">{Math.round(eaten)}</b>
              <span className="mx-0.5">·</span>计划 <b className={plannedOver ? 'text-red-400' : 'text-inksoft'}>{Math.round(planned)}</b>
              <span className="mx-0.5">/</span>{Math.round(target)}{mon.unit}
            </span>
            {!cleared && <span className="text-[10px] tnum font-semibold" style={{ color: mon.color }}>余 {remain}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
