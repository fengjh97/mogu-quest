import React, { useMemo, useState } from 'react';
import { useGame } from '../game/store.js';
import { GRADE_STYLE, MONSTERS, MONSTER_KEYS, canBackfill, prevDayKey } from '../game/content.js';
import { Card, SectionTitle, NumInput, Pill } from '../components/ui.jsx';
import { Settlement } from '../components/Settlement.jsx';

export default function Report({ todayKey }) {
  const days = useGame((s) => s.days);
  const targets = useGame((s) => s.targets);
  const tdee = useGame((s) => s.tdee);
  const confirmDay = useGame((s) => s.confirmDay);

  const [ym, setYm] = useState(todayKey.slice(0, 7)); // YYYY-MM
  const [selected, setSelected] = useState(todayKey);
  const [settle, setSettle] = useState(null);

  // ===== 月历 =====
  const calendar = useMemo(() => {
    const [y, m] = ym.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const cells = [];
    for (let i = 0; i < first.getDay(); i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(`${ym}-${String(d).padStart(2, '0')}`);
    return cells;
  }, [ym]);
  const shiftMonth = (delta) => {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setYm(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const rec = days[selected];
  const confirmed = rec && rec.status && rec.status !== 'open';

  // ===== 补登(只开放昨天) =====
  const yesterday = prevDayKey(todayKey);
  const yRec = days[yesterday];
  const yMissed = !yRec || !yRec.status || yRec.status === 'open';
  const [bf, setBf] = useState({ p: targets.p, c: targets.c, f: targets.f, kcal: targets.kcal });
  const doBackfill = () => {
    const totals = { p: Number(bf.p) || 0, c: Number(bf.c) || 0, f: Number(bf.f) || 0, kcal: Number(bf.kcal) || 0 };
    const r = confirmDay({ dayKey: yesterday, totals, items: [{ slot: 'backfill', name: '补登(估算)', qty: 1, unit: '天', ...totals }], electrolyte: null, raged: false, backfill: true });
    if (r) setSettle(r);
  };

  // ===== JSON 导出 =====
  const [copied, setCopied] = useState(false);
  const buildJSON = () => ({
    date: selected,
    targets: { ...targets, tdee },
    grade: rec?.grade || null,
    status: rec?.status || 'open',
    electrolyte: rec?.electrolyte || null,
    items: rec?.items || [],
    total: rec?.totals || null,
    earned: rec?.earned || null,
  });
  const copyJSON = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(buildJSON(), null, 2));
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch { downloadJSON(); }
  };
  const downloadJSON = () => {
    const blob = new Blob([JSON.stringify(buildJSON(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `mogu-${selected}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const SLOT_LABEL = { pre: '训练前', lunch: '午餐', snack: '加餐', drink: '饮品', dinner: '晚餐', backfill: '补登' };

  return (
    <div className="space-y-5">
      {/* ===== 月历 ===== */}
      <Card className="p-5">
        <SectionTitle emoji="📜" zh="讨伐战报" en="BATTLE LOG" right={
          <div className="flex items-center gap-2">
            <button onClick={() => shiftMonth(-1)} className="w-7 h-7 grid place-items-center rounded-full border border-line text-inksoft">‹</button>
            <span className="font-display font-bold text-[13px] text-ink tnum">{ym}</span>
            <button onClick={() => shiftMonth(1)} className="w-7 h-7 grid place-items-center rounded-full border border-line text-inksoft">›</button>
          </div>
        } />
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {['日', '一', '二', '三', '四', '五', '六'].map((w) => (
            <div key={w} className="text-[9px] text-inkfaint py-1">{w}</div>
          ))}
          {calendar.map((key, i) => {
            if (!key) return <div key={`e${i}`} />;
            const r = days[key];
            const g = r && r.status === 'cleared' ? r.grade : r && r.status === 'festival' ? 'F' : null;
            const gs = g ? GRADE_STYLE[g] : null;
            const isToday = key === todayKey;
            const isSel = key === selected;
            const future = key > todayKey;
            return (
              <button
                key={key}
                onClick={() => setSelected(key)}
                disabled={future}
                className={`relative aspect-square rounded-xl grid place-items-center text-[12px] tnum transition-all border ${
                  isSel ? 'border-pinkdeep bg-pink/10' : 'border-transparent'
                } ${future ? 'opacity-30' : 'hover:bg-linesoft/60'} ${isToday ? 'font-extrabold' : ''}`}
              >
                <span className={g ? 'sr-only' : 'text-inksoft'}>{Number(key.slice(8))}</span>
                {g && (
                  <span className="font-display font-extrabold text-[15px]" style={{ color: gs.color }}>{gs.label}</span>
                )}
                {isToday && <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-pinkdeep" />}
              </button>
            );
          })}
        </div>
      </Card>

      {/* ===== 补登昨天 ===== */}
      {yMissed && (
        <Card className="p-5 border-sun/40 bg-sun/5">
          <SectionTitle emoji="💨" zh="昨天的怪物要逃了!" en="BACKFILL WINDOW 48H" />
          <div className="text-[11px] text-inksoft mb-3">昨天({yesterday})还没收尾。现在补登还能保连胜(评级封顶 B);过了今天就真逃了。填昨天大概吃了多少:</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3">
            <NumInput label="蛋白 P" unit="g" value={bf.p} onChange={(v) => setBf({ ...bf, p: v })} />
            <NumInput label="碳水 C" unit="g" value={bf.c} onChange={(v) => setBf({ ...bf, c: v })} />
            <NumInput label="脂肪 F" unit="g" value={bf.f} onChange={(v) => setBf({ ...bf, f: v })} />
            <NumInput label="热量" unit="kcal" value={bf.kcal} onChange={(v) => setBf({ ...bf, kcal: v })} />
          </div>
          <button onClick={doBackfill} className="w-full py-3 rounded-full bg-sundeep text-white font-display font-bold active:scale-95 transition-transform">
            ⏪ 补登昨天 · 拦住怪物
          </button>
        </Card>
      )}

      {/* ===== 选中日详情 ===== */}
      <Card className="p-5">
        <SectionTitle emoji="🗒️" zh={`${selected} 详情`} en="DAY DETAIL" right={
          confirmed && (
            <div className="flex gap-2">
              <button onClick={copyJSON} className="text-[10px] px-3 py-1.5 rounded-full border border-line text-inksoft">{copied ? '✅ 已复制' : '复制JSON'}</button>
              <button onClick={downloadJSON} className="text-[10px] px-3 py-1.5 rounded-full border border-line text-inksoft">下载</button>
            </div>
          )
        } />
        {!confirmed ? (
          <div className="text-[12px] text-inkfaint py-4 text-center">这一天没有战报{selected === todayKey ? ' — 去战斗页完成今日讨伐!' : ''}</div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span
                className="w-12 h-12 rounded-full grid place-items-center border-2 font-display font-extrabold text-2xl"
                style={{ borderColor: GRADE_STYLE[rec.grade].color, color: GRADE_STYLE[rec.grade].color, backgroundColor: `${GRADE_STYLE[rec.grade].color}14` }}
              >{GRADE_STYLE[rec.grade].label}</span>
              <div>
                <div className="font-display font-bold text-ink">{rec.status === 'festival' ? '美食祭典' : GRADE_STYLE[rec.grade].praise}</div>
                <div className="text-[11px] text-inksoft tnum">
                  {rec.earned && `+${rec.earned.xp} XP · +${rec.earned.coins} 🪙`}
                  {rec.streak ? ` · 连胜 ${rec.streak}` : ''}
                  {rec.backfill ? ' · 补登' : ''}
                </div>
              </div>
            </div>

            {rec.totals && (
              <div className="space-y-2.5">
                {MONSTER_KEYS.map((k) => {
                  const mon = MONSTERS[k];
                  const v = rec.totals[k], t = targets[k];
                  const pct = Math.min(120, t > 0 ? (v / t) * 100 : 0);
                  const over = v > t * 1.05;
                  return (
                    <div key={k}>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-inksoft">{mon.name} <span className="text-inkfaint">{mon.species}</span></span>
                        <span className={`tnum font-semibold ${over ? 'text-red-400' : 'text-inksoft'}`}>{Math.round(v)} / {t}{mon.unit}</span>
                      </div>
                      <div className="h-2 rounded-full bg-linesoft overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: over ? '#EF4444' : mon.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {rec.items && rec.items.length > 0 && (
              <div className="divide-y divide-linesoft">
                {rec.items.map((it, i) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <div className="min-w-0">
                      <span className="text-[9px] font-mono uppercase text-inkfaint mr-2">{SLOT_LABEL[it.slot] || it.slot}</span>
                      <span className="text-[13px] text-ink font-cjk">{it.name} ×{it.qty}{it.unit}</span>
                    </div>
                    <span className="text-[10px] text-inkfaint tnum shrink-0">P{it.p} C{it.c} F{it.f} · {it.kcal}kcal</span>
                  </div>
                ))}
              </div>
            )}

            {rec.electrolyte && (
              <div className="text-[11px] text-inksoft bg-linesoft/50 rounded-xl px-3 py-2 tnum">
                🧂 钠 {rec.electrolyte.sodium_mg}mg / 🍅 钾 {rec.electrolyte.potassium_mg}mg {rec.electrolyte.balanced ? '· 钾之盾生效 🛡️' : ''}
              </div>
            )}

            {rec.cheat && rec.cheat.items?.length > 0 && (
              <div className="text-[11px] text-inksoft bg-pink/5 rounded-xl px-3 py-2">
                🏮 祭典战利品:{rec.cheat.items.map((it) => `${it.name}×${it.n}`).join('、')} · 共 {rec.cheat.totalKcal}kcal
              </div>
            )}
          </div>
        )}
      </Card>

      <Settlement data={settle} onClose={() => setSettle(null)} />
    </div>
  );
}
