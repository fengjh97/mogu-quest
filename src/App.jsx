import React, { useState, useEffect } from 'react';
import { useGame } from './game/store.js';
import { gameDayKey, levelFromXp, heroStage, currentStreak } from './game/content.js';
import { asset } from './components/ui.jsx';
import Battle from './screens/Battle.jsx';
import Island from './screens/Island.jsx';
import Festival from './screens/Festival.jsx';
import Report from './screens/Report.jsx';
import Settings from './screens/Settings.jsx';

const TABS = [
  { id: 'battle', zh: '讨伐', icon: '⚔️' },
  { id: 'island', zh: '小岛', icon: '🏝️' },
  { id: 'festival', zh: '祭典', icon: '🏮' },
  { id: 'report', zh: '战报', icon: '📜' },
  { id: 'settings', zh: '设置', icon: '⚙️' },
];

export default function App() {
  const [tab, setTab] = useState('battle');
  const [todayKey, setTodayKey] = useState(gameDayKey());
  const xp = useGame((s) => s.xp);
  const coins = useGame((s) => s.coins);
  const days = useGame((s) => s.days);
  const gistToken = useGame((s) => s.gistToken);
  const syncNow = useGame((s) => s.syncNow);

  // 凌晨 4 点切日:每分钟核对一次
  useEffect(() => {
    const t = setInterval(() => {
      const k = gameDayKey();
      setTodayKey((prev) => (prev === k ? prev : k));
    }, 60 * 1000);
    return () => clearInterval(t);
  }, []);

  // 启动时拉一次云存档
  useEffect(() => {
    if (gistToken) syncNow();
  }, []); // eslint-disable-line

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [tab]);

  const lv = levelFromXp(xp);
  const stage = heroStage(lv.level);
  const streak = currentStreak(days, todayKey);

  return (
    <div className="relative min-h-screen text-ink font-sans">
      <div className="relative z-10 max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28">

        {/* ===== 顶栏 ===== */}
        <header className="rise flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl overflow-hidden border-2 border-pink/40 shrink-0">
              <img src={asset(stage.img)} alt="勇者" className="w-full h-full object-cover" />
            </div>
            <div className="leading-tight min-w-0">
              <div className="font-display font-extrabold text-[17px] text-ink truncate">MoguQuest <span className="text-pinkdeep">もぐもぐ冒险</span></div>
              <div className="text-[10px] text-inksoft">Lv.{lv.level} {stage.title} · {todayKey}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1.5 rounded-full bg-sun/15 border border-sun/30 text-[11px] font-bold text-sundeep tnum">🪙 {coins}</span>
            <span className="px-2.5 py-1.5 rounded-full bg-pink/10 border border-pink/30 text-[11px] font-bold text-pinkdeep tnum">🔥 {streak}</span>
          </div>
        </header>

        {/* ===== 内容 ===== */}
        <main className="rise" style={{ animationDelay: '80ms' }}>
          {tab === 'battle' && <Battle todayKey={todayKey} />}
          {tab === 'island' && <Island todayKey={todayKey} />}
          {tab === 'festival' && <Festival todayKey={todayKey} />}
          {tab === 'report' && <Report todayKey={todayKey} />}
          {tab === 'settings' && <Settings />}
        </main>
      </div>

      {/* ===== 底部导航 ===== */}
      <nav className="fixed bottom-0 inset-x-0 z-40 pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-2xl lg:max-w-4xl mx-auto px-4 pb-3">
          <div className="rounded-full bg-card/95 backdrop-blur border border-line shadow-pufflg flex justify-around py-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex flex-col items-center gap-0.5 px-3 sm:px-5 py-1.5 rounded-3xl transition-all active:scale-90 ${
                  tab === t.id ? 'bg-pink/15' : ''
                }`}
              >
                <span className={`text-lg ${tab === t.id ? '' : 'grayscale opacity-60'}`}>{t.icon}</span>
                <span className={`text-[10px] font-bold ${tab === t.id ? 'text-pinkdeep' : 'text-inkfaint'}`}>{t.zh}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}
