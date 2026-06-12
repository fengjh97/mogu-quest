import React, { useState, useEffect } from 'react';
import { useGame } from './game/store.js';
import { gameDayKey, levelFromXp, heroStage, currentStreak } from './game/content.js';
import { asset, PxWin, PxBtn } from './components/pixel.jsx';
import Town from './screens/Town.jsx';
import Kitchen from './screens/Kitchen.jsx';
import Armory from './screens/Armory.jsx';
import BattleV2 from './screens/BattleV2.jsx';
import Tavern from './screens/Tavern.jsx';
import Board from './screens/Board.jsx';
import ShopV2 from './screens/ShopV2.jsx';
import SettingsV2 from './screens/SettingsV2.jsx';

const TITLES = {
  kitchen: ['🍳', '自家厨房 · 白天记录'],
  armory: ['🗡️', '武器库 · 出战配队'],
  battle: ['⚔️', '战斗之门'],
  tavern: ['🏮', '祭典酒馆'],
  board: ['📜', '公告板 · 战报'],
  shop: ['🛒', '杂货店'],
  settings: ['⚙️', '设定'],
};

const QUICK = [
  { id: 'town', icon: '🏘️', zh: '小镇' },
  { id: 'kitchen', icon: '🍳', zh: '厨房' },
  { id: 'armory', icon: '🗡️', zh: '配队' },
  { id: 'battle', icon: '⚔️', zh: '出战' },
];

export default function App() {
  const [screen, setScreen] = useState('town');
  const [todayKey, setTodayKey] = useState(gameDayKey());
  const xp = useGame((s) => s.xp);
  const coins = useGame((s) => s.coins);
  const days = useGame((s) => s.days);
  const festivals = useGame((s) => s.festivals);
  const gistToken = useGame((s) => s.gistToken);
  const syncNow = useGame((s) => s.syncNow);

  // 凌晨 4 点切日
  useEffect(() => {
    const t = setInterval(() => {
      const k = gameDayKey();
      setTodayKey((prev) => (prev === k ? prev : k));
    }, 60 * 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { if (gistToken) syncNow(); }, []); // eslint-disable-line
  useEffect(() => { window.scrollTo({ top: 0 }); }, [screen]);

  const lv = levelFromXp(xp);
  const stage = heroStage(lv.level);
  const streak = currentStreak(days, todayKey);
  const rec = days[todayKey];
  const cleared = rec && rec.status && rec.status !== 'open';
  const isFest = !!festivals[todayKey];

  const title = TITLES[screen];

  return (
    <div className="relative min-h-screen font-px text-inkpx">
      <div className="relative z-10 max-w-2xl lg:max-w-4xl mx-auto px-3 sm:px-5 pt-4 pb-28">

        {/* ===== 顶栏 ===== */}
        <header className="px-rise mb-4">
          <PxWin className="px-3 py-2 flex items-center justify-between gap-2">
            <button onClick={() => setScreen('town')} className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 border-[3px] border-wooddark rounded overflow-hidden bg-parch2 shrink-0">
                <img src={asset(stage.img.replace('hero', 'px-hero'))} alt="勇者" className="px-img w-full h-full object-cover" />
              </div>
              <div className="leading-tight text-left min-w-0">
                <div className="font-bold text-[14px] text-inkpx truncate">MoguQuest <span className="text-redpx text-[10px]">像素小镇</span></div>
                <div className="text-[9px] text-inksoft">Lv.{lv.level} {stage.title}</div>
              </div>
            </button>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="border-2 border-golddark/60 rounded bg-gold/20 px-2 py-1 text-[10px] font-bold text-golddark tnum">🪙{coins}</span>
              <span className="border-2 border-redpx/50 rounded bg-redpx/10 px-2 py-1 text-[10px] font-bold text-redpx tnum">🔥{streak}</span>
              <button onClick={() => setScreen('settings')} className="border-2 border-wood/50 rounded bg-parch2 px-2 py-1 text-[12px]">⚙️</button>
            </div>
          </PxWin>
        </header>

        {/* ===== 子屏标题 + 返回 ===== */}
        {screen !== 'town' && title && (
          <div className="px-rise flex items-center justify-between mb-3">
            <div className="font-bold text-[14px] text-parch" style={{ textShadow: '2px 2px 0 rgba(0,0,0,0.5)' }}>
              {title[0]} {title[1]}
            </div>
            <PxBtn color="plain" onClick={() => setScreen('town')} className="px-3 py-1.5 text-[11px]">⬅ 回小镇</PxBtn>
          </div>
        )}

        {/* ===== 屏幕 ===== */}
        <main className="px-rise" style={{ animationDelay: '60ms' }}>
          {screen === 'town' && <Town todayKey={todayKey} onEnter={setScreen} />}
          {screen === 'kitchen' && <Kitchen todayKey={todayKey} />}
          {screen === 'armory' && <Armory todayKey={todayKey} onBattle={() => setScreen('battle')} />}
          {screen === 'battle' && (
            isFest && !cleared ? (
              <PxWin className="p-5 text-center">
                <div className="text-[13px] font-bold text-inkpx mb-1">🏮 今天是预约好的美食祭典!</div>
                <div className="text-[11px] text-inksoft mb-3">四天王放假一天 — 去酒馆点战利品收尾,连胜照算</div>
                <PxBtn color="red" onClick={() => setScreen('tavern')} className="px-5 py-2.5 text-[13px]">前往祭典酒馆</PxBtn>
              </PxWin>
            ) : (
              <BattleV2 todayKey={todayKey} onDone={() => setScreen('town')} />
            )
          )}
          {screen === 'tavern' && <Tavern todayKey={todayKey} onDone={() => setScreen('town')} />}
          {screen === 'board' && <Board todayKey={todayKey} />}
          {screen === 'shop' && <ShopV2 todayKey={todayKey} />}
          {screen === 'settings' && <SettingsV2 />}
        </main>
      </div>

      {/* ===== 底部快捷栏 ===== */}
      <nav className="fixed bottom-0 inset-x-0 z-40 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-2xl lg:max-w-4xl mx-auto px-3 pb-3">
          <div className="px-win flex justify-around py-1">
            {QUICK.map((t) => (
              <button
                key={t.id}
                onClick={() => setScreen(t.id)}
                className={`flex flex-col items-center gap-0 px-3 sm:px-6 py-1 rounded ${screen === t.id ? 'bg-gold/30' : ''}`}
              >
                <span className={`text-base ${screen === t.id ? '' : 'grayscale opacity-60'}`}>{t.icon}</span>
                <span className={`text-[9px] font-bold ${screen === t.id ? 'text-inkpx' : 'text-inkfaint'}`}>{t.zh}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}
