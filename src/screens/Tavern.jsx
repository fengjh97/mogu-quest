import React, { useMemo, useState } from 'react';
import { useGame } from '../game/store.js';
import { CHEAT_PLACES } from '../engine/calc.js';
import { nextDayKey } from '../game/content.js';
import { DEFAULT_INPUTS, deriveDaytime } from '../game/derive.js';
import { PxWin, PxTitle, PxBtn, PxPill, asset } from '../components/pixel.jsx';
import { Settlement } from '../components/Settlement.jsx';

export default function Tavern({ todayKey, onDone }) {
  const days = useGame((s) => s.days);
  const festivals = useGame((s) => s.festivals);
  const tdee = useGame((s) => s.tdee);
  const bookFestival = useGame((s) => s.bookFestival);
  const unbookFestival = useGame((s) => s.unbookFestival);
  const confirmFestival = useGame((s) => s.confirmFestival);
  const saveDayInputs = useGame((s) => s.saveDayInputs);

  const rec = days[todayKey];
  const cleared = rec && rec.status && rec.status !== 'open';
  const isToday = !!festivals[todayKey];
  const inputs = useMemo(() => ({ ...DEFAULT_INPUTS, ...(rec?.inputs || {}) }), [rec]);
  const cheat = inputs.cheat || {};
  const upCheat = (c) => saveDayInputs(todayKey, { ...inputs, cheat: c });
  const addCheat = (k, delta) => {
    const n = Math.max(0, (cheat[k] || 0) + delta);
    const nc = { ...cheat };
    if (n) nc[k] = n; else delete nc[k];
    upCheat(nc);
  };

  const [openPlace, setOpenPlace] = useState(null);
  const [settle, setSettle] = useState(null);

  const picked = [];
  let cheatTotal = 0;
  CHEAT_PLACES.forEach((pl) => pl.items.forEach((it, i) => {
    const n = cheat[`${pl.id}:${i}`] || 0;
    if (n > 0) { picked.push({ place: pl.name, emoji: pl.emoji, name: it.name, kcal: it.kcal, n, key: `${pl.id}:${i}` }); cheatTotal += it.kcal * n; }
  }));
  const day = useMemo(() => deriveDaytime(inputs), [inputs]);
  const baseKcal = Math.round(day.eaten.kcal);
  const dayTotal = cheatTotal + baseKcal;
  const surplus = dayTotal - tdee;
  const fatG = Math.max(0, Math.round(surplus / 7.7));
  const runMin = Math.round(cheatTotal / 10);
  const verdict = cheatTotal === 0 ? '' : cheatTotal < 1000 ? '小放纵 😋' : cheatTotal < 2000 ? '正经造一顿 🍔' : cheatTotal < 3500 ? '急头白脸 😤' : '明天腰带松一格 🤡';

  const upcoming = [];
  let k = todayKey;
  for (let i = 0; i < 14; i++) { upcoming.push(k); k = nextDayKey(k); }
  const fmtDay = (key) => {
    const [y, m, dd] = key.split('-').map(Number);
    const w = '日一二三四五六'[new Date(y, m - 1, dd).getDay()];
    return `${m}/${dd}(${w})`;
  };

  const doConfirm = () => {
    const r = confirmFestival(todayKey, { items: picked.map(({ key, ...rest }) => rest), totalKcal: cheatTotal, dayTotal, surplus });
    if (r) setSettle(r);
  };

  return (
    <div className="space-y-4">
      {/* 酒馆内景 */}
      <div className="relative border-[3px] border-wooddark rounded overflow-hidden" style={{ boxShadow: '5px 5px 0 rgba(0,0,0,0.4)' }}>
        <img src={asset('px-bg-tavern')} alt="祭典酒馆" className="px-img w-full h-32 sm:h-44 object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 py-2">
          <div className="font-bold text-white text-[15px]" style={{ textShadow: '2px 2px 0 #54351A' }}>🏮 祭典酒馆</div>
          <div className="text-[9px] text-white/85">计划内的放纵不是罪 · 免评级 · 连胜照算</div>
        </div>
      </div>

      {/* 预约 */}
      <PxWin className="p-4">
        <PxTitle icon="📅" zh="祭典预约" en="BOOK A FESTIVAL" />
        <div className="text-[10px] text-inksoft mb-2.5">提前预约,当天免评级保连胜。出差聚餐先挂祭典,安心吃!</div>
        <div className="flex flex-wrap gap-1.5">
          {upcoming.map((key) => {
            const booked = !!festivals[key];
            const dRec = days[key];
            const done = dRec && dRec.status && dRec.status !== 'open';
            return (
              <PxPill key={key} active={booked} onClick={() => { if (done) return; booked ? unbookFestival(key) : bookFestival(key); }}>
                {booked ? '🏮' : ''}{key === todayKey ? '今天' : fmtDay(key)}
              </PxPill>
            );
          })}
        </div>
      </PxWin>

      {/* 点单 */}
      <PxWin className="p-4">
        <PxTitle icon="🍔" zh="今晚的战利品" en="FESTIVAL LOOT" right={
          cheatTotal > 0 && <span className="font-bold text-redpx tnum text-[13px]">{cheatTotal} kcal</span>
        } />
        <div className="space-y-2">
          {CHEAT_PLACES.map((pl) => {
            const open = openPlace === pl.id;
            const placeCount = pl.items.reduce((s, _, i) => s + (cheat[`${pl.id}:${i}`] || 0), 0);
            return (
              <div key={pl.id} className="border-[3px] border-wood/40 rounded bg-parch2 overflow-hidden">
                <button onClick={() => setOpenPlace(open ? null : pl.id)} className="w-full flex items-center justify-between px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{pl.emoji}</span>
                    <span className="font-bold text-[12px] text-inkpx">{pl.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {placeCount > 0 && <span className="text-[9px] bg-redpx text-white rounded px-1.5 py-0.5 font-bold">{placeCount}</span>}
                    <span className={`text-inkfaint text-[11px] ${open ? 'rotate-90' : ''}`}>▶</span>
                  </div>
                </button>
                {open && (
                  <div className="border-t-2 border-wood/30 divide-y divide-wood/20">
                    {pl.items.map((it, i) => {
                      const key = `${pl.id}:${i}`;
                      const n = cheat[key] || 0;
                      return (
                        <div key={i} className="flex items-center justify-between px-3 py-1.5">
                          <div className="min-w-0 text-[11px] text-inkpx">
                            {it.name} <span className="text-[9px] text-inkfaint tnum">{it.kcal}kcal</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <PxBtn color="plain" onClick={() => addCheat(key, -1)} className="w-6 h-6 grid place-items-center text-xs leading-none">−</PxBtn>
                            <span className={`w-5 text-center font-bold tnum text-[12px] ${n > 0 ? 'text-redpx' : 'text-inkfaint'}`}>{n}</span>
                            <PxBtn color="plain" onClick={() => addCheat(key, 1)} className="w-6 h-6 grid place-items-center text-xs leading-none">+</PxBtn>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </PxWin>

      {/* 账单 */}
      {cheatTotal > 0 && (
        <PxWin className="p-4">
          <PxTitle icon="🧾" zh="祭典账单" en="FESTIVAL BILL" />
          <div className="divide-y divide-wood/20 mb-3">
            {picked.map((it) => (
              <div key={it.key} className="flex items-center justify-between py-1.5 text-[11px]">
                <span className="text-inkpx">{it.emoji} {it.name} ×{it.n}</span>
                <span className="text-inksoft tnum">{it.kcal * it.n} kcal</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            {[
              { v: `${dayTotal}`, l: `全天合计(含白天${baseKcal})` },
              { v: surplus > 0 ? `+${surplus}` : `${surplus}`, l: 'vs TDEE 盈余' },
              { v: `${fatG}g`, l: '理论增脂' },
              { v: `${runMin}分钟`, l: '慢跑偿还' },
            ].map((x) => (
              <div key={x.l} className="border-[3px] border-wood/40 rounded bg-parch2 py-2">
                <div className="font-bold text-[15px] text-inkpx tnum">{x.v}</div>
                <div className="text-[8px] text-inkfaint">{x.l}</div>
              </div>
            ))}
          </div>
          <div className="text-center font-bold text-redpx text-[15px] mt-2.5">{verdict}</div>
        </PxWin>
      )}

      {/* 收尾 */}
      {isToday && !cleared && (
        <PxBtn color="red" onClick={doConfirm} className="w-full py-3.5 text-[15px]">🏮 祭典圆满结束 · 收尾!</PxBtn>
      )}
      {!isToday && !cleared && cheatTotal > 0 && (
        <PxWin className="p-3 text-[10px] text-inksoft text-center">
          ⚠️ 今天不是预约的祭典日 — 想免评级保连胜,先把「今天」预约成祭典再收尾
        </PxWin>
      )}
      {cleared && rec.status === 'festival' && (
        <PxWin className="p-3 text-center text-[13px] font-bold text-redpx">🏮 今日祭典已收尾 · 明天回归讨伐!</PxWin>
      )}

      <Settlement data={settle} onClose={() => { setSettle(null); onDone(); }} />
    </div>
  );
}
