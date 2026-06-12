import React, { useMemo, useState } from 'react';
import { useGame } from '../game/store.js';
import { GRADE_STYLE, MONSTERS, MONSTER_KEYS, prevDayKey, ACHIEVEMENTS, heroStage, levelFromXp, currentStreak, streakUpTo } from '../game/content.js';
import { PxWin, PxTitle, PxBtn, PxNum, PxBar, asset } from '../components/pixel.jsx';
import { Settlement } from '../components/Settlement.jsx';

export default function Board({ todayKey }) {
  const days = useGame((s) => s.days);
  const targets = useGame((s) => s.targets);
  const tdee = useGame((s) => s.tdee);
  const xp = useGame((s) => s.xp);
  const totalClears = useGame((s) => s.totalClears);
  const saltGuardDays = useGame((s) => s.saltGuardDays);
  const achievements = useGame((s) => s.achievements);
  const confirmDay = useGame((s) => s.confirmDay);
  const reopenDay = useGame((s) => s.reopenDay);

  const [ym, setYm] = useState(todayKey.slice(0, 7));
  const [selected, setSelected] = useState(todayKey);
  const [settle, setSettle] = useState(null);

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

  const calendar = useMemo(() => {
    const [y, m] = ym.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const dim = new Date(y, m, 0).getDate();
    const cells = [];
    for (let i = 0; i < first.getDay(); i++) cells.push(null);
    for (let d = 1; d <= dim; d++) cells.push(`${ym}-${String(d).padStart(2, '0')}`);
    return cells;
  }, [ym]);
  const shiftMonth = (delta) => {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setYm(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const rec = days[selected];
  const confirmed = rec && rec.status && rec.status !== 'open';

  const yesterday = prevDayKey(todayKey);
  const yRec = days[yesterday];
  const yMissed = !yRec || !yRec.status || yRec.status === 'open';
  const [bf, setBf] = useState({ p: targets.p, c: targets.c, f: targets.f, kcal: targets.kcal });
  const doBackfill = () => {
    const totals = { p: Number(bf.p) || 0, c: Number(bf.c) || 0, f: Number(bf.f) || 0, kcal: Number(bf.kcal) || 0 };
    const r = confirmDay({ dayKey: yesterday, totals, items: [{ slot: 'backfill', name: '补登(估算)', qty: 1, unit: '天', ...totals }], electrolyte: null, raged: false, backfill: true });
    if (r) setSettle(r);
  };

  const [copied, setCopied] = useState(false);
  const buildJSON = () => ({
    date: selected, targets: { ...targets, tdee },
    grade: rec?.grade || null, status: rec?.status || 'open',
    electrolyte: rec?.electrolyte || null, items: rec?.items || [],
    total: rec?.totals || null, earned: rec?.earned || null, battleLog: rec?.battleLog || null,
  });
  const copyJSON = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(buildJSON(), null, 2));
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch {
      const blob = new Blob([JSON.stringify(buildJSON(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `mogu-${selected}.json`; a.click();
      URL.revokeObjectURL(url);
    }
  };

  const SLOT_LABEL = { pre: '训练前', lunch: '午餐', snack: '加餐', drink: '饮品', dinner: '晚餐', backfill: '补登' };

  return (
    <div className="space-y-4">
      {/* 勇者状态 */}
      <PxWin className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 shrink-0 border-[3px] border-wooddark rounded overflow-hidden bg-parch2 px-idle">
            <img src={asset(stage.img.replace('hero', 'px-hero'))} alt="勇者" className="px-img w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="font-bold text-[16px] text-inkpx">Lv.{lv.level}</span>
              <span className="text-[11px] text-redpx font-bold">{stage.title}</span>
            </div>
            <div className="mt-1.5"><PxBar pct={(lv.cur / lv.need) * 100} color="#9B5DE5" h="h-2.5" /></div>
            <div className="text-[9px] text-inkfaint tnum mt-0.5">{lv.cur} / {lv.need} XP → Lv.{lv.level + 1}</div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2 mt-3 text-center">
          {[
            { v: totalClears, l: '总通关' }, { v: streak, l: '当前连胜' },
            { v: bestStreak, l: '最高连胜' }, { v: saltGuardDays, l: '钾之盾日' },
          ].map((x) => (
            <div key={x.l} className="border-[3px] border-wood/40 rounded bg-parch2 py-1.5">
              <div className="font-bold text-[15px] text-inkpx tnum">{x.v}</div>
              <div className="text-[8px] text-inkfaint">{x.l}</div>
            </div>
          ))}
        </div>
      </PxWin>

      {/* 月历 */}
      <PxWin className="p-4">
        <PxTitle icon="📜" zh="讨伐战报" en="BATTLE LOG" right={
          <div className="flex items-center gap-1.5">
            <PxBtn color="plain" onClick={() => shiftMonth(-1)} className="w-7 h-7 grid place-items-center text-xs leading-none">‹</PxBtn>
            <span className="font-bold text-[12px] text-inkpx tnum">{ym}</span>
            <PxBtn color="plain" onClick={() => shiftMonth(1)} className="w-7 h-7 grid place-items-center text-xs leading-none">›</PxBtn>
          </div>
        } />
        <div className="grid grid-cols-7 gap-1 text-center">
          {['日', '一', '二', '三', '四', '五', '六'].map((w) => (
            <div key={w} className="text-[8px] text-inkfaint py-0.5">{w}</div>
          ))}
          {calendar.map((key, i) => {
            if (!key) return <div key={`e${i}`} />;
            const r = days[key];
            const g = r && r.status === 'cleared' ? r.grade : r && r.status === 'festival' ? 'F' : null;
            const gs = g ? GRADE_STYLE[g] : null;
            const future = key > todayKey;
            return (
              <button
                key={key} onClick={() => setSelected(key)} disabled={future}
                className={`relative aspect-square grid place-items-center text-[11px] tnum border-2 rounded ${
                  key === selected ? 'border-gold bg-gold/20' : 'border-transparent'
                } ${future ? 'opacity-25' : ''} ${key === todayKey ? 'font-bold' : ''}`}
              >
                {g
                  ? <span className="font-bold text-[13px]" style={{ color: gs.color }}>{gs.label}</span>
                  : <span className="text-inksoft">{Number(key.slice(8))}</span>}
              </button>
            );
          })}
        </div>
      </PxWin>

      {/* 补登 */}
      {yMissed && (
        <PxWin className="p-4">
          <PxTitle icon="💨" zh="昨天的怪物要逃了!" en="BACKFILL 48H" />
          <div className="text-[10px] text-inksoft mb-2.5">昨天({yesterday})没收尾。现在补登可保连胜(评级封顶B);过了今天就真逃了:</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2.5">
            <PxNum label="蛋白P" unit="g" value={bf.p} onChange={(v) => setBf({ ...bf, p: v })} />
            <PxNum label="碳水C" unit="g" value={bf.c} onChange={(v) => setBf({ ...bf, c: v })} />
            <PxNum label="脂肪F" unit="g" value={bf.f} onChange={(v) => setBf({ ...bf, f: v })} />
            <PxNum label="热量" unit="kcal" value={bf.kcal} onChange={(v) => setBf({ ...bf, kcal: v })} />
          </div>
          <PxBtn onClick={doBackfill} className="w-full py-2.5 text-[13px]">⏪ 补登昨天 · 拦住怪物</PxBtn>
        </PxWin>
      )}

      {/* 日详情 */}
      <PxWin className="p-4">
        <PxTitle icon="🗒️" zh={`${selected} 详情`} en="DAY DETAIL" right={
          confirmed && (
            <div className="flex gap-1.5">
              <PxBtn color="plain" onClick={copyJSON} className="px-2.5 py-1 text-[9px]">{copied ? '✅ 已复制' : '复制JSON'}</PxBtn>
              {selected === todayKey && (
                <PxBtn color="plain" onClick={() => { if (confirm('撤销今日结算并收回奖励?')) reopenDay(selected); }} className="px-2.5 py-1 text-[9px]">撤销</PxBtn>
              )}
            </div>
          )
        } />
        {!confirmed ? (
          <div className="text-[11px] text-inkfaint py-3 text-center">这一天没有战报{selected === todayKey ? ' — 去战斗之门完成讨伐!' : ''}</div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-11 h-11 grid place-items-center border-[3px] rounded font-bold text-xl bg-parch2"
                style={{ borderColor: GRADE_STYLE[rec.grade].color, color: GRADE_STYLE[rec.grade].color }}>
                {GRADE_STYLE[rec.grade].label}
              </span>
              <div>
                <div className="font-bold text-[12px] text-inkpx">{rec.status === 'festival' ? '美食祭典' : GRADE_STYLE[rec.grade].praise}</div>
                <div className="text-[10px] text-inksoft tnum">
                  {rec.earned && `+${rec.earned.xp}XP · +${rec.earned.coins}🪙`}
                  {rec.streak ? ` · 连胜${rec.streak}` : ''}
                  {rec.backfill ? ' · 补登' : ''}
                  {rec.battleLog?.crits ? ` · 暴击×${rec.battleLog.crits}` : ''}
                </div>
              </div>
            </div>
            {rec.totals && (
              <div className="space-y-1.5">
                {MONSTER_KEYS.map((k) => {
                  const mon = MONSTERS[k];
                  const v = rec.totals[k], t = targets[k];
                  const over = v > t * 1.05;
                  return (
                    <div key={k}>
                      <div className="flex justify-between text-[10px] mb-0.5">
                        <span className="text-inksoft">{mon.name}</span>
                        <span className={`tnum font-bold ${over ? 'text-redpx' : 'text-inksoft'}`}>{Math.round(v)}/{t}{mon.unit}</span>
                      </div>
                      <PxBar pct={t > 0 ? (v / t) * 100 : 0} color={over ? '#D04638' : mon.color} h="h-2" />
                    </div>
                  );
                })}
              </div>
            )}
            {rec.items?.length > 0 && (
              <div className="divide-y divide-wood/20">
                {rec.items.map((it, i) => (
                  <div key={i} className="flex items-center justify-between py-1.5 text-[10px]">
                    <span className="text-inkpx"><span className="text-inkfaint mr-1.5">{SLOT_LABEL[it.slot] || it.slot}</span>{it.name} ×{it.qty}{it.unit}</span>
                    <span className="text-inkfaint tnum shrink-0">P{it.p} C{it.c} F{it.f} · {it.kcal}</span>
                  </div>
                ))}
              </div>
            )}
            {rec.electrolyte && (
              <div className="text-[10px] text-inksoft border-2 border-wood/30 rounded bg-parch2 px-2.5 py-1.5 tnum">
                🧂钠{rec.electrolyte.sodium_mg} / 🍅钾{rec.electrolyte.potassium_mg} {rec.electrolyte.balanced ? '· 钾之盾🛡️' : ''}
              </div>
            )}
            {rec.cheat?.items?.length > 0 && (
              <div className="text-[10px] text-inksoft border-2 border-redpx/30 rounded bg-redpx/5 px-2.5 py-1.5">
                🏮 {rec.cheat.items.map((it) => `${it.name}×${it.n}`).join('、')} · 共{rec.cheat.totalKcal}kcal
              </div>
            )}
          </div>
        )}
      </PxWin>

      {/* 成就墙 */}
      <PxWin className="p-4">
        <PxTitle icon="🏆" zh="成就墙" en="ACHIEVEMENTS" right={<span className="text-[10px] text-inkfaint tnum">{Object.keys(achievements).length}/{ACHIEVEMENTS.length}</span>} />
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {ACHIEVEMENTS.map((a) => {
            const got = !!achievements[a.id];
            return (
              <div key={a.id} className={`border-[3px] rounded p-2 text-center ${got ? 'border-gold/70 bg-gold/15' : 'border-wood/30 bg-parch2'}`}>
                <div className={`text-xl ${got ? '' : 'grayscale opacity-35'}`}>{a.emoji}</div>
                <div className={`text-[9px] font-bold mt-0.5 ${got ? 'text-inkpx' : 'text-inkfaint'}`}>{a.name}</div>
                <div className="text-[7px] text-inkfaint leading-tight mt-0.5">{a.desc}</div>
              </div>
            );
          })}
        </div>
      </PxWin>

      <Settlement data={settle} onClose={() => setSettle(null)} />
    </div>
  );
}
