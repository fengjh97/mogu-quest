import React, { useMemo, useState } from 'react';
import { useGame } from '../game/store.js';
import { CHEAT_PLACES } from '../engine/calc.js';
import { gameDayKey, nextDayKey } from '../game/content.js';
import { Card, SectionTitle, asset, Pill } from '../components/ui.jsx';
import { Settlement } from '../components/Settlement.jsx';
import { DEFAULT_INPUTS, deriveDay } from './Battle.jsx';

export default function Festival({ todayKey }) {
  const days = useGame((s) => s.days);
  const festivals = useGame((s) => s.festivals);
  const targets = useGame((s) => s.targets);
  const tdee = useGame((s) => s.tdee);
  const bookFestival = useGame((s) => s.bookFestival);
  const unbookFestival = useGame((s) => s.unbookFestival);
  const confirmFestival = useGame((s) => s.confirmFestival);
  const saveDayInputs = useGame((s) => s.saveDayInputs);

  const rec = days[todayKey];
  const cleared = rec && rec.status && rec.status !== 'open';
  const isToday = !!festivals[todayKey];
  const inputs = { ...DEFAULT_INPUTS, ...(rec?.inputs || {}) };
  const cheat = inputs.cheat || {};
  const up = (c) => saveDayInputs(todayKey, { ...inputs, cheat: c });
  const addCheat = (k, delta) => {
    const n = Math.max(0, (cheat[k] || 0) + delta);
    const nc = { ...cheat };
    if (n) nc[k] = n; else delete nc[k];
    up(nc);
  };

  const [openPlace, setOpenPlace] = useState(null);
  const [settle, setSettle] = useState(null);

  // ===== 战利品统计 =====
  const picked = [];
  let cheatTotal = 0;
  CHEAT_PLACES.forEach((pl) => pl.items.forEach((it, i) => {
    const n = cheat[`${pl.id}:${i}`] || 0;
    if (n > 0) { picked.push({ place: pl.name, emoji: pl.emoji, name: it.name, kcal: it.kcal, n, key: `${pl.id}:${i}` }); cheatTotal += it.kcal * n; }
  }));
  const d = useMemo(() => deriveDay(inputs, targets), [JSON.stringify(inputs), targets]); // eslint-disable-line
  const baseKcal = Math.round(d.result.lunch.kcal + d.result.preWorkout.kcal);
  const dayTotal = cheatTotal + baseKcal;
  const surplus = dayTotal - tdee;
  const fatG = Math.max(0, Math.round(surplus / 7.7));
  const waistCm = Math.max(0, +(fatG / 1000 * 1.5).toFixed(1));
  const runMin = Math.round(cheatTotal / 10);
  const verdict = cheatTotal === 0 ? '' : cheatTotal < 1000 ? '小放纵 😋' : cheatTotal < 2000 ? '正经造一顿 🍔' : cheatTotal < 3500 ? '急头白脸 😤' : '明天腰带松一格 🤡';

  // ===== 未来 14 天预约 =====
  const upcoming = [];
  let k = todayKey;
  for (let i = 0; i < 14; i++) {
    upcoming.push(k);
    k = nextDayKey(k);
  }
  const fmtDay = (key) => {
    const [y, m, dd] = key.split('-').map(Number);
    const w = '日一二三四五六'[new Date(y, m - 1, dd).getDay()];
    return `${m}/${dd}(${w})`;
  };

  const doConfirmFestival = () => {
    const r = confirmFestival(todayKey, { items: picked.map(({ key, ...rest }) => rest), totalKcal: cheatTotal, dayTotal, surplus });
    if (r) setSettle(r);
  };

  return (
    <div className="space-y-5">
      {/* ===== 祭典头图 ===== */}
      <div className="relative rounded-blob overflow-hidden border border-line shadow-soft">
        <img src={asset('bg-festival')} alt="美食祭典" className="w-full h-40 sm:h-52 object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/60 to-transparent px-5 py-3">
          <div className="font-display font-extrabold text-white text-lg drop-shadow">🏮 美食祭典</div>
          <div className="text-[10px] text-white/85">计划内的放纵不是罪 · 免评级 · 连胜照算</div>
        </div>
      </div>

      {/* ===== 祭典预约 ===== */}
      <Card className="p-5">
        <SectionTitle emoji="📅" zh="祭典预约" en="BOOK A FESTIVAL" />
        <div className="text-[11px] text-inksoft mb-3">提前预约,当天免评级保连胜。出差聚餐先挂个祭典,安心吃!</div>
        <div className="flex flex-wrap gap-2">
          {upcoming.map((key) => {
            const booked = !!festivals[key];
            const dayRec = days[key];
            const done = dayRec && dayRec.status && dayRec.status !== 'open';
            return (
              <Pill
                key={key} small active={booked}
                onClick={() => { if (done) return; booked ? unbookFestival(key) : bookFestival(key); }}
              >
                {booked ? '🏮 ' : ''}{key === todayKey ? '今天' : fmtDay(key)}
              </Pill>
            );
          })}
        </div>
      </Card>

      {/* ===== 战利品点选 ===== */}
      <div>
        <SectionTitle emoji="🍔" zh="今晚的战利品" en="FESTIVAL LOOT" right={
          cheatTotal > 0 && <span className="font-display font-bold text-pinkdeep tnum">{cheatTotal} kcal</span>
        } />
        <div className="space-y-2.5">
          {CHEAT_PLACES.map((pl) => {
            const open = openPlace === pl.id;
            const placeCount = pl.items.reduce((s, _, i) => s + (cheat[`${pl.id}:${i}`] || 0), 0);
            return (
              <Card key={pl.id} className="overflow-hidden">
                <button onClick={() => setOpenPlace(open ? null : pl.id)} className="w-full flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{pl.emoji}</span>
                    <div className="text-left">
                      <div className="font-display font-bold text-[14px] text-ink">{pl.name}</div>
                      <div className="text-[9px] text-inkfaint font-mono uppercase">{pl.en}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {placeCount > 0 && <span className="text-[10px] bg-pinkdeep text-white rounded-full px-2 py-0.5 font-bold">{placeCount}</span>}
                    <span className={`text-inkfaint transition-transform ${open ? 'rotate-90' : ''}`}>▸</span>
                  </div>
                </button>
                {open && (
                  <div className="border-t border-linesoft divide-y divide-linesoft">
                    {pl.items.map((it, i) => {
                      const key = `${pl.id}:${i}`;
                      const n = cheat[key] || 0;
                      return (
                        <div key={i} className="flex items-center justify-between px-4 py-2">
                          <div className="min-w-0">
                            <span className="text-[13px] text-ink font-cjk">{it.name}</span>
                            <span className="text-[10px] text-inkfaint tnum ml-2">{it.kcal}kcal</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button onClick={() => addCheat(key, -1)} className="w-7 h-7 grid place-items-center rounded-full border border-line text-inksoft active:scale-90">−</button>
                            <span className={`w-6 text-center font-display font-bold tnum ${n > 0 ? 'text-pinkdeep' : 'text-inkfaint'}`}>{n}</span>
                            <button onClick={() => addCheat(key, 1)} className="w-7 h-7 grid place-items-center rounded-full border border-line text-inksoft active:scale-90">+</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* ===== 祭典账单 ===== */}
      {cheatTotal > 0 && (
        <Card className="p-5 border-pink/40">
          <SectionTitle emoji="🧾" zh="祭典账单" en="FESTIVAL BILL" />
          <div className="divide-y divide-linesoft mb-3">
            {picked.map((it) => (
              <div key={it.key} className="flex items-center justify-between py-2">
                <span className="text-[13px] text-ink font-cjk">{it.emoji} {it.name} ×{it.n}</span>
                <span className="text-[12px] text-inksoft tnum">{it.kcal * it.n} kcal</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-center">
            {[
              { v: `${dayTotal}`, l: `全天合计 kcal(含白天${baseKcal})` },
              { v: surplus > 0 ? `+${surplus}` : `${surplus}`, l: 'vs TDEE 盈余' },
              { v: `${fatG}g`, l: '理论增脂' },
              { v: `${runMin}分钟`, l: '慢跑偿还时间' },
            ].map((x) => (
              <div key={x.l} className="rounded-2xl bg-linesoft/50 py-2.5 px-2">
                <div className="font-display font-extrabold text-lg text-ink tnum">{x.v}</div>
                <div className="text-[9px] text-inkfaint leading-tight">{x.l}</div>
              </div>
            ))}
          </div>
          {waistCm > 0 && <div className="text-[11px] text-inksoft text-center mt-2">腰围理论 +{waistCm}cm(娱乐换算)</div>}
          <div className="text-center font-display font-bold text-pinkdeep text-lg mt-2">{verdict}</div>
        </Card>
      )}

      {/* ===== 祭典收尾 ===== */}
      {isToday && !cleared && (
        <button
          onClick={doConfirmFestival}
          className="glow-breathe w-full py-4 rounded-full bg-gradient-to-r from-sun to-pinkdeep text-white font-display font-extrabold text-lg active:scale-[0.98] transition-transform"
        >
          🏮 祭典圆满结束 · 收尾!
        </button>
      )}
      {!isToday && !cleared && cheatTotal > 0 && (
        <div className="text-center text-[11px] text-inksoft bg-sun/10 border border-sun/30 rounded-2xl px-4 py-3">
          ⚠️ 今天不是预约的祭典日 — 想免评级保连胜,先在上面把「今天」预约成祭典再收尾
        </div>
      )}
      {cleared && rec.status === 'festival' && (
        <Card className="p-4 text-center border-pink/40 bg-pink/5">
          <div className="font-display font-bold text-pinkdeep">🏮 今日祭典已收尾 · 明天回归讨伐!</div>
        </Card>
      )}

      <Settlement data={settle} onClose={() => setSettle(null)} />
    </div>
  );
}
