import React, { useMemo } from 'react';
import { useGame } from '../game/store.js';
import { MONSTERS, MONSTER_KEYS } from '../game/content.js';
import { DEFAULT_INPUTS, deriveDaytime } from '../game/derive.js';
import {
  WAREHOUSE, WAREHOUSE_KEYS, CAT_LABEL, SYNERGIES,
  judge, advisorFill, activeSynergies, battleMods, isFatigued, unitMacros,
} from '../game/loadout.js';
import { PxWin, PxTitle, PxBtn, PxBar, asset } from '../components/pixel.jsx';

const VERDICT_UI = {
  ok:    { icon: '✓', color: '#3D7A36', label: '命中' },
  near:  { icon: '▲', color: '#B8862A', label: '略少' },
  under: { icon: '▽', color: '#B8862A', label: '不足' },
  over:  { icon: '✖', color: '#D04638', label: '超标' },
};

export default function Armory({ todayKey, onBattle }) {
  const days = useGame((s) => s.days);
  const targets = useGame((s) => s.targets);
  const saveDayInputs = useGame((s) => s.saveDayInputs);

  const rec = days[todayKey];
  const cleared = rec && rec.status && rec.status !== 'open';
  const inputs = useMemo(() => ({ ...DEFAULT_INPUTS, ...(rec?.inputs || {}) }), [rec]);
  const loadout = inputs.loadout || {};
  const up = (patch) => saveDayInputs(todayKey, { ...inputs, ...patch });
  const setQty = (k, q) => {
    const w = WAREHOUSE[k];
    const nq = Math.max(0, Math.min(w.max, q));
    const nl = { ...loadout };
    if (nq > 0) nl[k] = nq; else delete nl[k];
    up({ loadout: nl });
  };

  const day = useMemo(() => deriveDaytime(inputs), [inputs]);
  const j = useMemo(() => judge(day.eaten, loadout, inputs.beefFat, targets), [day, loadout, inputs.beefFat, targets]);
  const syn = activeSynergies(loadout);
  const mods = battleMods(loadout);
  const fatigued = isFatigued(days, todayKey, loadout);
  const picked = Object.keys(loadout).filter((k) => loadout[k] > 0);

  const doAdvisor = () => {
    const range = picked.length ? picked : inputs.advisorSel;
    const filled = advisorFill(day.eaten, range, inputs.beefFat, targets);
    up({ loadout: filled, advisorSel: range });
  };

  const cats = ['protein', 'fat', 'carb', 'dairy'];

  return (
    <div className="space-y-4">
      {/* ===== 裁判面板 ===== */}
      <PxWin className="p-4">
        <PxTitle icon="⚖️" zh="裁判 · 出战预测" en="JUDGE" right={
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] text-inkfaint">预测评级</span>
            <span className="w-8 h-8 grid place-items-center border-[3px] border-wooddark rounded font-bold text-lg bg-parch2"
              style={{ color: j.predictedGrade === 'S' ? '#B8862A' : j.predictedGrade === 'A' ? '#3D7A36' : j.predictedGrade === 'B' ? '#4A90D9' : '#D04638' }}>
              {j.predictedGrade}
            </span>
          </div>
        } />
        <div className="space-y-2.5">
          {MONSTER_KEYS.map((k) => {
            const mon = MONSTERS[k];
            const v = j.verdicts[k];
            const vu = VERDICT_UI[v.state];
            const eatenPct = targets[k] > 0 ? (day.eaten[k] / targets[k]) * 100 : 0;
            const planPct = targets[k] > 0 ? (v.value / targets[k]) * 100 : 0;
            return (
              <div key={k}>
                <div className="flex justify-between items-baseline text-[11px] mb-0.5">
                  <span className="text-inksoft font-bold">{mon.name} <span className="text-inkfaint font-normal text-[9px]">{mon.species}</span></span>
                  <span className="tnum" style={{ color: vu.color }}>
                    {vu.icon} {Math.round(v.value)}/{v.target}{mon.unit}
                    {v.state !== 'ok' && <span className="ml-1 text-[9px]">({v.gap > 0 ? `差${v.gap}` : `超${-v.gap}`})</span>}
                  </span>
                </div>
                <PxBar pct={eatenPct} ghostPct={planPct} color={v.state === 'over' ? '#D04638' : mon.color} h="h-3" />
              </div>
            );
          })}
        </div>
        <div className="flex gap-2 mt-3.5">
          <PxBtn color="blue" onClick={doAdvisor} className="flex-1 py-2.5 text-[13px]">🧙 军师推荐(自动配齐)</PxBtn>
          {picked.length > 0 && <PxBtn color="plain" onClick={() => up({ loadout: {} })} className="px-3 py-2.5 text-[11px]">清空</PxBtn>}
        </div>
        <div className="text-[9px] text-inkfaint mt-1.5">军师只在你已选的食材范围里配量;什么都没选时用默认套装(牛肉+酱+煎蛋+意面)</div>
      </PxWin>

      {/* ===== buff / 羁绊 / 疲劳 ===== */}
      <PxWin className="p-4">
        <PxTitle icon="✨" zh="战斗加成" en="BUFFS &amp; SYNERGY" />
        <div className="flex flex-wrap gap-1.5 text-[10px]">
          <span className="border-2 border-wood/50 rounded px-2 py-1 bg-parch2">暴击率 <b className="tnum">{Math.round(mods.crit * 100)}%</b></span>
          {mods.window > 0 && <span className="border-2 border-wood/50 rounded px-2 py-1 bg-parch2">判定区 <b className="tnum">+{Math.round(mods.window * 100)}%</b></span>}
          {mods.speed > 0 && <span className="border-2 border-wood/50 rounded px-2 py-1 bg-parch2">QTE减速 <b className="tnum">{Math.round(mods.speed * 100)}%</b></span>}
          {mods.xp > 0 && <span className="border-2 border-grassdark/50 rounded px-2 py-1 bg-grass/15 text-grassdark">XP <b className="tnum">+{Math.round(mods.xp * 100)}%</b></span>}
          {mods.coin > 0 && <span className="border-2 border-golddark/50 rounded px-2 py-1 bg-gold/15 text-golddark">金币 <b className="tnum">+{Math.round(mods.coin * 100)}%</b></span>}
          {mods.shield > 0 && <span className="border-2 border-bluepx/50 rounded px-2 py-1 bg-bluepx/10 text-bluepx">护壁 ×{mods.shield}</span>}
        </div>
        {syn.length > 0 && (
          <div className="mt-2.5 space-y-1">
            {syn.map((s) => (
              <div key={s.id} className="text-[11px] text-golddark font-bold">🔗 羁绊「{s.name}」激活 · {s.desc}</div>
            ))}
          </div>
        )}
        {fatigued && (
          <div className="mt-2.5 text-[11px] text-redpx font-bold border-2 border-redpx/40 rounded bg-redpx/10 px-2.5 py-1.5">
            😪 蛋白阵容连用第 3 天,怪物产生抗性:今日奖励 -20%。换个蛋白源就能恢复!
          </div>
        )}
      </PxWin>

      {/* ===== 食材仓库 ===== */}
      {cats.map((cat) => (
        <PxWin key={cat} className="p-4">
          <PxTitle zh={CAT_LABEL[cat]} en={cat.toUpperCase()} />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {WAREHOUSE_KEYS.filter((k) => WAREHOUSE[k].cat === cat).map((k) => {
              const w = WAREHOUSE[k];
              const q = loadout[k] || 0;
              const on = q > 0;
              const u = unitMacros(k, inputs.beefFat);
              const kcal1 = Math.round((u.p * 4 + u.c * 4 + u.f * 9) * (w.step));
              return (
                <div key={k} className={`border-[3px] rounded p-2 bg-parch2 ${on ? 'px-slot-on border-wooddark' : 'border-wood/40'}`}>
                  <button onClick={() => setQty(k, on ? 0 : w.step)} className="w-full text-left">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 shrink-0 border-2 border-wood/50 rounded overflow-hidden bg-parch">
                        <img src={asset(w.icon)} alt={w.label} className="px-img w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-inkpx truncate">{w.label}</div>
                        <div className="text-[8px] text-inkfaint truncate">{w.buffName}·{w.buffDesc}</div>
                        <div className="text-[8px] text-inksoft tnum">P{u.p}{w.unit === 'g' ? '/g' : ''} F{typeof u.f === 'number' ? +u.f.toFixed(3) : u.f}{w.unit === 'g' ? '/g' : ''} · {kcal1}kcal/{w.step}{w.unit}</div>
                      </div>
                    </div>
                  </button>
                  {on && (
                    <div className="flex items-center justify-between mt-2">
                      <PxBtn color="plain" onClick={() => setQty(k, q - w.step)} className="w-7 h-7 grid place-items-center text-sm leading-none">−</PxBtn>
                      <span className="font-bold text-[14px] text-inkpx tnum">{q}<span className="text-[8px] text-inkfaint">{w.unit}</span></span>
                      <PxBtn color="plain" onClick={() => setQty(k, q + w.step)} className="w-7 h-7 grid place-items-center text-sm leading-none">+</PxBtn>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {cat === 'protein' && (loadout.beef || 0) > 0 && (
            <div className="mt-3">
              <div className="text-[10px] text-inksoft mb-1">牛肉脂肪含量 <b className="text-inkpx tnum">{inputs.beefFat}</b> g/100g(水煮按80%保留)</div>
              <input type="range" min="5" max="30" step="1" value={inputs.beefFat} onChange={(e) => up({ beefFat: Number(e.target.value) })} className="w-full" />
            </div>
          )}
        </PxWin>
      ))}

      {/* ===== 羁绊图鉴 ===== */}
      <PxWin className="p-4">
        <PxTitle icon="📖" zh="羁绊图鉴" en="SYNERGY DEX" />
        <div className="space-y-1.5">
          {SYNERGIES.map((s) => {
            const active = syn.some((x) => x.id === s.id);
            return (
              <div key={s.id} className={`text-[11px] flex justify-between border-2 rounded px-2.5 py-1.5 ${active ? 'border-golddark bg-gold/20 text-inkpx font-bold' : 'border-wood/30 text-inkfaint'}`}>
                <span>{s.name}:{s.members.map((m) => WAREHOUSE[m].label).join('+')}</span>
                <span>{s.desc}</span>
              </div>
            );
          })}
        </div>
      </PxWin>

      {/* ===== 出战 ===== */}
      {!cleared ? (
        <PxBtn
          color="red"
          onClick={onBattle}
          disabled={picked.length === 0}
          className="w-full py-3.5 text-[16px]"
        >
          ⚔️ 带上 {picked.length} 件食材 · 前往战斗之门!
        </PxBtn>
      ) : (
        <PxWin className="p-3 text-center">
          <div className="text-[13px] font-bold text-grassdark">✅ 今日已结算 · 明早 4 点四天王刷新</div>
        </PxWin>
      )}
    </div>
  );
}
