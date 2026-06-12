import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { useGame } from '../game/store.js';
import { MONSTERS, MONSTER_KEYS, heroStage, levelFromXp } from '../game/content.js';
import { DEFAULT_INPUTS, deriveDaytime, buildItemsV2 } from '../game/derive.js';
import { WAREHOUSE, unitMacros, battleMods, isFatigued, FATIGUE_MULT, proteinSetOf, judge } from '../game/loadout.js';
import { PxWin, PxBtn, PxBar, asset } from '../components/pixel.jsx';
import { Settlement } from '../components/Settlement.jsx';

const CRIT_XP_EACH = 0.05;   // 每次暴击 XP +5%
const CRIT_XP_CAP = 0.25;

export default function BattleV2({ todayKey, onDone }) {
  const days = useGame((s) => s.days);
  const targets = useGame((s) => s.targets);
  const xp = useGame((s) => s.xp);
  const confirmDay = useGame((s) => s.confirmDay);

  const rec = days[todayKey];
  const inputs = useMemo(() => ({ ...DEFAULT_INPUTS, ...(rec?.inputs || {}) }), [rec]);
  const loadout = inputs.loadout || {};
  const day = useMemo(() => deriveDaytime(inputs), [inputs]);
  const j = useMemo(() => judge(day.eaten, loadout, inputs.beefFat, targets), [day, loadout, inputs.beefFat, targets]);
  const mods = useMemo(() => battleMods(loadout), [loadout]);
  const fatigued = isFatigued(days, todayKey, loadout);
  const stage = heroStage(levelFromXp(xp).level);

  const itemKeys = Object.keys(loadout).filter((k) => loadout[k] > 0 && WAREHOUSE[k]);

  // ===== 战斗状态机 =====
  const [phase, setPhase] = useState('intro'); // intro | turn | qte | anim | done
  const [applied, setApplied] = useState({ p: 0, c: 0, f: 0, kcal: 0 }); // 已入账伤害
  const [thrown, setThrown] = useState([]);    // 已投掷的食材 key
  const [crits, setCrits] = useState(0);
  const [shieldLeft, setShieldLeft] = useState(mods.shield);
  const [currentItem, setCurrentItem] = useState(null);
  const [dmgPops, setDmgPops] = useState([]);  // {id, monKey, amt, crit}
  const [hitMon, setHitMon] = useState(null);
  const [lastResult, setLastResult] = useState(''); // 暴击!/命中
  const [auto, setAuto] = useState(false);
  const [settle, setSettle] = useState(null);

  // 开场:白天伤害预入账
  useEffect(() => {
    const t = setTimeout(() => {
      setApplied({ ...day.eaten });
      const pops = MONSTER_KEYS.filter((k) => day.eaten[k] > 1).map((k) => ({ id: `pre-${k}`, monKey: k, amt: Math.round(day.eaten[k]), crit: false }));
      setDmgPops(pops);
      setTimeout(() => { setDmgPops([]); setPhase('turn'); }, 1100);
    }, 700);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line

  // ===== QTE =====
  const [cursor, setCursor] = useState(0);
  const [zone, setZone] = useState({ center: 50, width: 22 });
  const rafRef = useRef(null);
  const dirRef = useRef(1);
  const posRef = useRef(0);

  const startQte = (key) => {
    setCurrentItem(key);
    const width = Math.min(60, 22 * (1 + mods.window));
    setZone({ center: 28 + ((thrown.length * 37) % 45), width });
    posRef.current = 0; dirRef.current = 1;
    setPhase('qte');
  };

  useEffect(() => {
    if (phase !== 'qte') return undefined;
    const speed = 120 * (1 - mods.speed); // %/s
    let last = performance.now();
    const tick = (t) => {
      const dt = (t - last) / 1000; last = t;
      let p = posRef.current + dirRef.current * speed * dt;
      if (p >= 100) { p = 100; dirRef.current = -1; }
      if (p <= 0) { p = 0; dirRef.current = 1; }
      posRef.current = p;
      setCursor(p);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, mods.speed]);

  // 投掷结算(QTE 命中与否)
  const resolveThrow = useCallback((key, isCrit) => {
    let crit = isCrit;
    if (!crit && shieldLeft > 0) { crit = true; setShieldLeft((s) => s - 1); }
    const q = loadout[key];
    const u = unitMacros(key, inputs.beefFat);
    const dmg = { p: u.p * q, c: u.c * q, f: u.f * q };
    dmg.kcal = dmg.p * 4 + dmg.c * 4 + dmg.f * 9;

    setApplied((a) => ({ p: a.p + dmg.p, c: a.c + dmg.c, f: a.f + dmg.f, kcal: a.kcal + dmg.kcal }));
    if (crit) setCrits((c) => c + 1);
    setLastResult(crit ? '💥 暴击!' : '⚔️ 命中');

    const pops = MONSTER_KEYS.filter((k) => dmg[k] > 0.5).map((k) => ({ id: `${key}-${k}-${Date.now()}`, monKey: k, amt: Math.round(dmg[k]), crit }));
    setDmgPops(pops);
    const mainTarget = ['p', 'c', 'f'].reduce((bk, k) => (dmg[k] > (dmg[bk] || 0) ? k : bk), 'kcal');
    setHitMon(mainTarget);

    setThrown((arr) => [...arr, key]);
    setPhase('anim');
    setTimeout(() => {
      setDmgPops([]); setHitMon(null); setLastResult('');
      setPhase('turn');
    }, 900);
  }, [loadout, inputs.beefFat, shieldLeft]);

  const onQteTap = () => {
    if (phase !== 'qte' || !currentItem) return;
    cancelAnimationFrame(rafRef.current);
    const baseCrit = Math.abs(posRef.current - zone.center) <= zone.width / 2;
    const luckyCrit = !baseCrit && ((thrown.length * 7919 + Math.floor(posRef.current * 100)) % 100) < mods.crit * 100 * 0.4;
    resolveThrow(currentItem, baseCrit || luckyCrit);
  };

  // 自动战斗
  useEffect(() => {
    if (!auto || phase !== 'turn') return undefined;
    const remain = itemKeys.filter((k) => !thrown.includes(k));
    if (!remain.length) return undefined;
    const t = setTimeout(() => resolveThrow(remain[0], false), 450);
    return () => clearTimeout(t);
  }, [auto, phase, thrown]); // eslint-disable-line

  // 全部投掷完 → 结算
  const allThrown = itemKeys.length > 0 && thrown.length >= itemKeys.length;
  useEffect(() => {
    if (!allThrown || phase === 'done' || settle) return undefined;
    const t = setTimeout(() => {
      setPhase('done');
      const critBonus = Math.min(CRIT_XP_CAP, crits * CRIT_XP_EACH);
      const fat = fatigued ? FATIGUE_MULT : 1;
      const mults = {
        xp: (1 + mods.xp) * (1 + critBonus) * fat,
        coins: (1 + mods.coin) * fat,
      };
      const totals = j.planned;
      const raged = MONSTER_KEYS.some((k) => totals[k] > targets[k] * 1.05);
      const items = buildItemsV2(inputs, day, loadout);
      const r = confirmDay({
        dayKey: todayKey, totals, items, electrolyte: day.electrolyte, raged,
        mults, loadoutProteins: proteinSetOf(loadout),
        battleLog: { crits, throws: itemKeys.length, mods, fatigued },
      });
      if (r) setSettle({ ...r, crits, throws: itemKeys.length });
      else onDone();
    }, 800);
    return () => clearTimeout(t);
  }, [allThrown]); // eslint-disable-line

  // ===== 渲染 =====
  const remainItems = itemKeys.filter((k) => !thrown.includes(k));
  const cleared = rec && rec.status && rec.status !== 'open';
  if (cleared && !settle) {
    return (
      <PxWin className="p-5 text-center">
        <div className="text-[14px] font-bold text-grassdark">今日已结算,四天王已躺平 💤</div>
        <PxBtn color="plain" onClick={onDone} className="mt-3 px-5 py-2 text-[12px]">返回小镇</PxBtn>
      </PxWin>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* ===== 战场 ===== */}
      <div className="relative border-[3px] border-wooddark rounded overflow-hidden" style={{ boxShadow: '5px 5px 0 rgba(0,0,0,0.4)' }}>
        <img src={asset('px-bg-battle')} alt="" className="px-img absolute inset-0 w-full h-full object-cover" />
        <div className="relative p-3 sm:p-4">
          {/* 四天王 */}
          <div className="grid grid-cols-4 gap-2">
            {MONSTER_KEYS.map((k) => {
              const mon = MONSTERS[k];
              const t = targets[k];
              const dealt = Math.min(applied[k], t);
              const remainHp = Math.max(0, t - applied[k]);
              const over = applied[k] > t * 1.05;
              const downed = applied[k] >= t * 0.95 && !over;
              const img = downed ? `${mon.img.replace('mon', 'px-mon')}-down` : over ? `${mon.img.replace('mon', 'px-mon')}-rage` : `${mon.img.replace('mon', 'px-mon')}-normal`;
              const pops = dmgPops.filter((d) => d.monKey === k);
              return (
                <div key={k} className="relative text-center">
                  {pops.map((d) => (
                    <div key={d.id} className={`px-dmg absolute -top-1 left-1/2 -translate-x-1/2 z-20 font-bold ${d.crit ? 'text-[17px]' : 'text-[13px]'}`}
                      style={{ color: d.crit ? '#FFE14D' : '#FFF', textShadow: '2px 2px 0 #54351A' }}>
                      -{d.amt}{d.crit ? '!' : ''}
                    </div>
                  ))}
                  <div className={`mx-auto w-14 h-14 sm:w-20 sm:h-20 border-[3px] rounded overflow-hidden bg-parch/70 ${over ? 'border-redpx px-rage' : 'border-wooddark'} ${downed ? '' : 'px-idle'} ${hitMon === k ? 'px-hit' : ''}`}>
                    <img src={asset(img)} alt={mon.species} className="px-img w-full h-full object-cover" />
                  </div>
                  <div className="text-[9px] font-bold mt-1 text-white" style={{ textShadow: '1px 1px 0 #54351A' }}>{mon.name}</div>
                  <div className="mt-0.5"><PxBar pct={(dealt / t) * 100} color={over ? '#D04638' : mon.color} h="h-2" /></div>
                  <div className="text-[8px] text-white tnum" style={{ textShadow: '1px 1px 0 #54351A' }}>
                    {over ? `暴走+${Math.round(applied[k] - t)}` : downed ? '击破!' : `余${Math.round(remainHp)}${mon.unit}`}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 勇者 */}
          <div className="flex items-end justify-between mt-3">
            <div className={`w-16 h-16 sm:w-24 sm:h-24 ${phase === 'anim' ? 'px-lunge' : 'px-idle'}`}>
              <img src={asset(stage.img.replace('hero', 'px-hero'))} alt="勇者" className="px-img w-full h-full object-contain" style={{ filter: 'drop-shadow(2px 3px 0 rgba(0,0,0,0.4))' }} />
            </div>
            <div className="text-right">
              {lastResult && <div className="text-[15px] font-bold text-white px-rise" style={{ textShadow: '2px 2px 0 #54351A' }}>{lastResult}</div>}
              {crits > 0 && <div className="text-[10px] text-gold font-bold" style={{ textShadow: '1px 1px 0 #54351A' }}>暴击 ×{crits}(XP+{Math.min(25, crits * 5)}%)</div>}
              {phase === 'intro' && <div className="text-[11px] text-white font-bold px-rise" style={{ textShadow: '1px 1px 0 #54351A' }}>白天的伤害入账中…</div>}
            </div>
          </div>
        </div>
      </div>

      {/* ===== QTE 条 ===== */}
      {phase === 'qte' && (
        <PxWin className="p-4" onClick={onQteTap}>
          <div className="text-center text-[12px] font-bold text-inkpx mb-2">
            ⚡ 投掷「{WAREHOUSE[currentItem]?.label}」 — 点击停在金区!
          </div>
          <div className="relative h-7 border-[3px] border-wooddark rounded bg-parch2 overflow-hidden cursor-pointer">
            <div className="absolute inset-y-0 bg-gold/80" style={{ left: `${zone.center - zone.width / 2}%`, width: `${zone.width}%` }} />
            <div className="absolute inset-y-0 w-1.5 bg-redpx" style={{ left: `calc(${cursor}% - 3px)` }} />
          </div>
          <div className="text-center text-[9px] text-inkfaint mt-1.5">暴击 = XP+5%/次(上限+25%) · 基础暴击率{Math.round(mods.crit * 100)}%脱靶也可能触发</div>
        </PxWin>
      )}

      {/* ===== 指令菜单 ===== */}
      {phase === 'turn' && remainItems.length > 0 && (
        <PxWin className="p-4">
          <div className="flex items-center justify-between mb-2.5">
            <div className="text-[12px] font-bold text-inkpx">▼ 选择投掷的食材({thrown.length}/{itemKeys.length})</div>
            <PxBtn color="plain" onClick={() => setAuto(true)} className="px-2.5 py-1 text-[10px]">⏩ 自动战斗(无暴击)</PxBtn>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {remainItems.map((k) => {
              const w = WAREHOUSE[k];
              return (
                <PxBtn key={k} color="plain" onClick={() => startQte(k)} className="flex items-center gap-2 p-2 text-left">
                  <div className="w-9 h-9 shrink-0 border-2 border-wood/50 rounded overflow-hidden">
                    <img src={asset(w.icon)} alt="" className="px-img w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold truncate">{w.label}</div>
                    <div className="text-[9px] text-inksoft tnum">{loadout[k]}{w.unit}</div>
                  </div>
                </PxBtn>
              );
            })}
          </div>
        </PxWin>
      )}

      {itemKeys.length === 0 && (
        <PxWin className="p-4 text-center">
          <div className="text-[12px] text-inksoft">背包是空的!先去武器库配队</div>
          <PxBtn color="plain" onClick={onDone} className="mt-2.5 px-4 py-2 text-[11px]">返回</PxBtn>
        </PxWin>
      )}

      <Settlement data={settle} onClose={() => { setSettle(null); onDone(); }} />
    </div>
  );
}
