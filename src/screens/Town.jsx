import React, { useState } from 'react';
import { useGame } from '../game/store.js';
import { BUILDINGS, heroStage, levelFromXp } from '../game/content.js';
import { asset, PxWin } from '../components/pixel.jsx';

// 功能建筑(常驻)
const SPOTS = [
  { id: 'kitchen', name: '自家厨房', img: 'px-bld-kitchen', x: 13, y: 26 },
  { id: 'armory',  name: '武器库',   img: 'px-bld-armory',  x: 47, y: 16 },
  { id: 'battle',  name: '战斗之门', img: 'px-bld-gate',    x: 72, y: 46 },
  { id: 'tavern',  name: '祭典酒馆', img: 'px-bld-tavern',  x: 81, y: 64 },
  { id: 'board',   name: '公告板',   img: 'px-bld-board',   x: 13, y: 66 },
  { id: 'shop',    name: '杂货店',   img: 'px-bld-shop',    x: 49, y: 70 },
];

// 装饰建筑的镇上空地
const DECOR_SLOTS = {
  sign: { x: 30, y: 42 }, tent: { x: 65, y: 40 }, gym: { x: 30, y: 86 },
  bbq: { x: 64, y: 88 }, supply: { x: 6, y: 46 }, fountain: { x: 47, y: 44 },
  sakura: { x: 93, y: 42 }, onsen: { x: 92, y: 86 }, shrine: { x: 6, y: 88 },
  castle: { x: 65, y: 12 },
};

export default function Town({ todayKey, onEnter }) {
  const xp = useGame((s) => s.xp);
  const days = useGame((s) => s.days);
  const festivals = useGame((s) => s.festivals);
  const buildings = useGame((s) => s.buildings);

  const stage = heroStage(levelFromXp(xp).level);
  const rec = days[todayKey];
  const cleared = rec && rec.status && rec.status !== 'open';
  const isFest = !!festivals[todayKey];
  const hasLoadout = Object.values(rec?.inputs?.loadout || {}).some((q) => q > 0);

  const [hero, setHero] = useState({ x: 47, y: 48 });
  const [walking, setWalking] = useState(false);

  const go = (spot) => {
    if (walking) return;
    setWalking(true);
    setHero({ x: spot.x, y: Math.min(92, spot.y + 13) });
    setTimeout(() => { setWalking(false); onEnter(spot.id); }, 700);
  };

  // 建筑提示角标
  const badge = (id) => {
    if (id === 'battle' && !cleared && !isFest && hasLoadout) return '⚔️';
    if (id === 'armory' && !cleared && !hasLoadout) return '❗';
    if (id === 'tavern' && isFest && !cleared) return '🏮';
    return null;
  };

  return (
    <div className="space-y-3.5">
      <div className="relative border-[3px] border-wooddark rounded overflow-hidden select-none" style={{ boxShadow: '5px 5px 0 rgba(0,0,0,0.4)' }}>
        {/* 地图底图 */}
        <div className="relative w-full aspect-[16/10]">
          <img src={asset('px-town')} alt="もぐもぐ小镇" className="px-img absolute inset-0 w-full h-full object-fill" />

          {/* 功能建筑 */}
          {SPOTS.map((s) => (
            <button
              key={s.id}
              onClick={() => go(s)}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-center group"
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
            >
              {badge(s.id) && (
                <span className="absolute -top-2.5 -right-1.5 z-10 text-[13px] px-idle">{badge(s.id)}</span>
              )}
              <div className="w-14 h-14 sm:w-20 sm:h-20 mx-auto transition-transform group-active:scale-95" style={{ filter: 'drop-shadow(2px 3px 0 rgba(0,0,0,0.35))' }}>
                <img src={asset(s.img)} alt={s.name} className="px-img w-full h-full object-contain" />
              </div>
              <div className="text-[9px] sm:text-[10px] font-bold text-white -mt-0.5" style={{ textShadow: '1px 1px 0 #54351A, -1px 1px 0 #54351A' }}>{s.name}</div>
            </button>
          ))}

          {/* 已购装饰建筑 */}
          {BUILDINGS.filter((b) => buildings[b.id]).map((b) => {
            const pos = DECOR_SLOTS[b.id];
            if (!pos) return null;
            return (
              <div key={b.id} className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none" style={{ left: `${pos.x}%`, top: `${pos.y}%` }}>
                <div className="w-11 h-11 sm:w-16 sm:h-16" style={{ filter: 'drop-shadow(2px 2px 0 rgba(0,0,0,0.3))' }}>
                  <img src={asset(`px-bld-${b.id}`)} alt={b.name} className="px-img w-full h-full object-contain" />
                </div>
              </div>
            );
          })}

          {/* 勇者 */}
          <div
            className="hero-walk absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
            style={{ left: `${hero.x}%`, top: `${hero.y}%` }}
          >
            <div className={`w-10 h-10 sm:w-14 sm:h-14 ${walking ? '' : 'px-idle'}`} style={{ filter: 'drop-shadow(2px 2px 0 rgba(0,0,0,0.4))' }}>
              <img src={asset(stage.img.replace('hero', 'px-hero'))} alt="勇者" className="px-img w-full h-full object-contain" />
            </div>
          </div>
        </div>
      </div>

      {/* 今日状态条 */}
      <PxWin className="px-4 py-2.5 flex items-center justify-between">
        <div className="text-[11px] text-inksoft">
          {cleared
            ? <span className="text-grassdark font-bold">✅ 今日讨伐完成 · 评级 {rec.grade === 'F' ? '祭' : rec.grade}</span>
            : isFest
              ? <span className="text-redpx font-bold">🏮 今天是美食祭典 — 去酒馆收尾!</span>
              : hasLoadout
                ? <span className="text-inkpx font-bold">⚔️ 队伍已配好 — 吃完晚餐去战斗之门!</span>
                : '先去厨房记录白天,再到武器库配队'}
        </div>
        <div className="text-[9px] text-inkfaint">{todayKey}</div>
      </PxWin>
    </div>
  );
}
