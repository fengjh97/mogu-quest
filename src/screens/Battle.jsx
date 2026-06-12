import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useGame } from '../game/store.js';
import { MONSTERS, MONSTER_KEYS, SALT_MONSTER, gameDayKey } from '../game/content.js';
import {
  calculate, designLunch, estimateLunchMacros,
  PLANS, DINNER_PROTEINS, FAT_SOURCES, DRINKS, LUNCH_PROTEINS, LUNCH_CARBS, PRE_ITEMS,
} from '../engine/calc.js';
import { Card, Pill, Stepper, NumInput, SectionTitle, asset } from '../components/ui.jsx';
import { MonsterCard } from '../components/MonsterCard.jsx';
import { Settlement } from '../components/Settlement.jsx';

export const DEFAULT_INPUTS = {
  lunchKcal: 800, lunchMode: 'quick', lunchProtein: 'beef', lunchCarb: 'rice',
  planKey: 'pasta', beefFat: 13,
  dinnerProteins: ['beef'], fatSources: ['sauce', 'egg_fried'],
  preChicken: 1, preEggs: 0, preBanana: 0, dinnerOikos: 1,
  drinkKey: 'tomato', drinkMl: 400, saltG: 6.5, foodK: 2000,
  snack: null,
};

// 由输入算出当天完整结果(战斗/战报/祭典共用)
export function deriveDay(inputs, targets) {
  const drinkDef = DRINKS[inputs.drinkKey];
  const sc = (Number(inputs.drinkMl) || 0) / 200;
  const drink = drinkDef
    ? { kcal: Math.round(drinkDef.kcal * sc), p: +(drinkDef.p * sc).toFixed(1), c: +(drinkDef.c * sc).toFixed(1), k: Math.round(drinkDef.k * sc), na: Math.round(drinkDef.na * sc) }
    : { kcal: 0, p: 0, c: 0, k: 0, na: 0 };

  const pre = {
    p: inputs.preChicken * PRE_ITEMS.chicken.p + inputs.preEggs * PRE_ITEMS.egg.p + inputs.preBanana * PRE_ITEMS.banana.p + inputs.dinnerOikos * 12 + drink.p,
    c: inputs.preChicken * PRE_ITEMS.chicken.c + inputs.preEggs * PRE_ITEMS.egg.c + inputs.preBanana * PRE_ITEMS.banana.c + inputs.dinnerOikos * 5 + drink.c,
    f: inputs.preChicken * PRE_ITEMS.chicken.f + inputs.preEggs * PRE_ITEMS.egg.f + inputs.preBanana * PRE_ITEMS.banana.f,
  };
  pre.kcal = Math.round(pre.p * 4 + pre.c * 4 + pre.f * 9);

  const snack = inputs.snack;
  const effectivePre = snack
    ? { p: pre.p + snack.p, c: pre.c + snack.c, f: pre.f + snack.f, kcal: pre.kcal + snack.kcal }
    : pre;

  const lunchDesign = designLunch(inputs.lunchKcal, inputs.lunchProtein, inputs.lunchCarb);
  const override = inputs.lunchMode === 'designer'
    ? { p: lunchDesign.total.p, c: lunchDesign.total.c, f: lunchDesign.total.f, kcal: lunchDesign.total.kcal }
    : null;
  const result = calculate(inputs.lunchKcal, inputs.planKey, override, inputs.beefFat, effectivePre, 0, inputs.dinnerProteins, targets, inputs.fatSources);

  const naFromSalt = Math.round((Number(inputs.saltG) || 0) * 393);
  const totalNa = naFromSalt + drink.na;
  const totalK = drink.k + (Number(inputs.foodK) || 0);
  const electrolyte = { saltG: inputs.saltG, sodium_mg: totalNa, potassium_mg: totalK, balanced: totalK >= totalNa, drink: drinkDef ? drinkDef.label : null, drinkMl: drinkDef ? inputs.drinkMl : 0 };

  // 已吃进肚(午餐+加餐+零食):怪物已受的实际伤害
  const eaten = {
    p: result.lunch.p + effectivePre.p,
    c: result.lunch.c + effectivePre.c,
    f: result.lunch.f + effectivePre.f,
    kcal: result.lunch.kcal + effectivePre.kcal,
  };

  return { result, lunchDesign, drink, pre, effectivePre, eaten, electrolyte };
}

// 当天食物清单(结算时入档,战报/JSON 导出用)
export function buildItems(inputs, d) {
  const r0 = (n) => Math.round(n);
  const items = [];
  const { result, drink } = d;
  if (inputs.preChicken > 0) items.push({ slot: 'pre', name: '速食鸡胸', qty: inputs.preChicken, unit: '块', p: inputs.preChicken * 22, c: inputs.preChicken * 1, f: inputs.preChicken * 2, kcal: inputs.preChicken * 110 });
  if (inputs.preEggs > 0) items.push({ slot: 'pre', name: '全蛋', qty: inputs.preEggs, unit: '个', p: inputs.preEggs * 6, c: r0(inputs.preEggs * 0.5), f: inputs.preEggs * 5, kcal: r0(inputs.preEggs * 72) });
  if (inputs.preBanana > 0) items.push({ slot: 'pre', name: '香蕉', qty: inputs.preBanana, unit: '根', p: inputs.preBanana, c: inputs.preBanana * 27, f: r0(inputs.preBanana * 0.25), kcal: r0(inputs.preBanana * 113) });
  if (inputs.dinnerOikos > 0) items.push({ slot: 'snack', name: 'オイコス砂糖不使用', qty: inputs.dinnerOikos, unit: '个', p: inputs.dinnerOikos * 12, c: inputs.dinnerOikos * 5, f: 0, kcal: inputs.dinnerOikos * 68 });
  if (drink.kcal > 0) items.push({ slot: 'drink', name: DRINKS[inputs.drinkKey]?.label || '蔬菜汁', qty: inputs.drinkMl, unit: 'ml', p: r0(drink.p), c: r0(drink.c), f: 0, kcal: drink.kcal, k_mg: drink.k });
  items.push({ slot: 'lunch', name: inputs.lunchMode === 'designer' ? '午餐(自制)' : '食堂午餐', qty: inputs.lunchKcal, unit: 'kcal估', p: r0(result.lunch.p), c: r0(result.lunch.c), f: r0(result.lunch.f), kcal: r0(result.lunch.kcal) });
  if (inputs.snack) items.push({ slot: 'snack', name: inputs.snack.name, qty: 1, unit: inputs.snack.serving || '份', p: r0(inputs.snack.p), c: r0(inputs.snack.c), f: r0(inputs.snack.f), kcal: r0(inputs.snack.kcal) });
  result.proteinList.forEach((pp) => items.push({ slot: 'dinner', name: pp.logName, qty: pp.units, unit: pp.logUnit, p: r0(pp.units * pp.p), c: r0(pp.units * pp.c), f: r0(pp.units * pp.fat), kcal: r0(pp.units * (pp.p * 4 + pp.c * 4 + pp.fat * 9)) }));
  if (result.plan.pasta > 0) items.push({ slot: 'dinner', name: '干意面', qty: result.plan.pasta, unit: 'g', p: r0(result.plan.pasta * 0.12), c: r0(result.plan.pasta * 0.71), f: r0(result.plan.pasta * 0.015), kcal: r0(result.plan.pasta * 3.55) });
  if (result.plan.nissin > 0) items.push({ slot: 'dinner', name: '日清非油炸面', qty: result.plan.nissin, unit: '包', p: r0(result.plan.nissin * 6.7), c: r0(result.plan.nissin * 55), f: r0(result.plan.nissin * 4.9), kcal: r0(result.plan.nissin * 291) });
  if (result.plan.pho > 0) items.push({ slot: 'dinner', name: '越南米粉', qty: result.plan.pho, unit: '包', p: r0(result.plan.pho * 4), c: r0(result.plan.pho * 43), f: r0(result.plan.pho * 2), kcal: r0(result.plan.pho * 210) });
  if (result.plan.bifun > 0) items.push({ slot: 'dinner', name: '纯干米粉', qty: result.plan.bifun, unit: 'g', p: r0(result.plan.bifun * 0.06), c: r0(result.plan.bifun * 0.79), f: r0(result.plan.bifun * 0.005), kcal: r0(result.plan.bifun * 3.45) });
  return items;
}

const fileToBase64 = (file) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1]);
  r.onerror = rej;
  r.readAsDataURL(file);
});

export default function Battle({ todayKey }) {
  const days = useGame((s) => s.days);
  const targets = useGame((s) => s.targets);
  const festivals = useGame((s) => s.festivals);
  const geminiKey = useGame((s) => s.geminiKey);
  const setGeminiKey = useGame((s) => s.setGeminiKey);
  const saveDayInputs = useGame((s) => s.saveDayInputs);
  const confirmDay = useGame((s) => s.confirmDay);
  const reopenDay = useGame((s) => s.reopenDay);
  const markScout = useGame((s) => s.markScout);

  const rec = days[todayKey];
  const cleared = rec && rec.status && rec.status !== 'open';
  const isFestivalDay = !!festivals[todayKey];
  const inputs = useMemo(() => ({ ...DEFAULT_INPUTS, ...(rec?.inputs || {}) }), [rec]);
  const up = (patch) => saveDayInputs(todayKey, { ...inputs, ...patch });

  const d = useMemo(() => deriveDay(inputs, targets), [inputs, targets]);
  const { result, lunchDesign, drink, eaten, electrolyte } = d;
  const planned = result.total;

  // ===== 伤害飘字:eaten 变化 → 对应怪物受击 =====
  const prevEaten = useRef(eaten);
  const [dmg, setDmg] = useState({}); // {key: [{id, amt}]}
  useEffect(() => {
    const prev = prevEaten.current;
    prevEaten.current = eaten;
    MONSTER_KEYS.forEach((k) => {
      const delta = eaten[k] - prev[k];
      if (delta > 0.5) {
        const id = `${k}-${Date.now()}-${Math.random()}`;
        const amt = Math.round(delta);
        setDmg((m) => ({ ...m, [k]: [...(m[k] || []), { id, amt }] }));
        setTimeout(() => setDmg((m) => ({ ...m, [k]: (m[k] || []).filter((x) => x.id !== id) })), 1150);
      }
    });
  }, [eaten.p, eaten.c, eaten.f, eaten.kcal]); // eslint-disable-line

  // ===== 零食侦察(Gemini) =====
  const [keyEditing, setKeyEditing] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [snackErr, setSnackErr] = useState('');
  const fileRef = useRef(null);

  const analyzeSnack = async (file) => {
    if (!file) return;
    const key = (geminiKey || '').trim();
    if (!key) { setSnackErr('请先填入 Gemini API Key'); setKeyEditing(true); return; }
    setSnackErr(''); setAnalyzing(true);
    try {
      const data = await fileToBase64(file);
      const body = {
        contents: [{ parts: [
          { text: '你是营养师。这是一张零食包装背面的成分表照片(可能是日文 栄養成分表示 或中文)。请提取整个包装(1袋/1个/单份)的营养:热量kcal、蛋白质p、碳水c、脂肪f(单位克,数字)。若标注的是每100g而净重不同,请按净重换算成整袋/整份。name给出中文零食名称猜测,serving说明你按多少量计算,note用一句中文点评它对减脂期是否友好,confidence取 high/medium/low。' },
          { inline_data: { mime_type: file.type || 'image/jpeg', data } },
        ] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'object',
            properties: {
              name: { type: 'string' }, serving: { type: 'string' },
              kcal: { type: 'number' }, p: { type: 'number' }, c: { type: 'number' }, f: { type: 'number' },
              confidence: { type: 'string' }, note: { type: 'string' },
            },
            required: ['kcal', 'p', 'c', 'f', 'name', 'serving', 'note', 'confidence'],
          },
        },
      };
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || `请求失败 (HTTP ${res.status})`);
      const txt = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!txt) throw new Error('未能识别成分表,请换一张更清晰的照片');
      const o = JSON.parse(txt);
      const num = (x) => Math.max(0, Math.round((Number(x) || 0) * 10) / 10);
      up({ snack: {
        name: o.name || '零食', serving: o.serving || '', note: o.note || '', confidence: o.confidence || '',
        p: num(o.p), c: num(o.c), f: num(o.f), kcal: Math.max(0, Math.round(Number(o.kcal) || 0)),
      } });
      markScout();
    } catch (e) {
      setSnackErr(e?.message || '识别失败,请重试');
    } finally {
      setAnalyzing(false);
    }
  };

  // ===== 收尾结算 =====
  const [settle, setSettle] = useState(null);
  const doConfirm = () => {
    const items = buildItems(inputs, d);
    const totals = { p: planned.p, c: planned.c, f: planned.f, kcal: planned.kcal };
    const raged = MONSTER_KEYS.some((k) => totals[k] > targets[k] * 1.05);
    const r = confirmDay({ dayKey: todayKey, totals, items, electrolyte, raged });
    if (r) setSettle(r);
  };

  // ===== 配方卡内容 =====
  const recipeRows = [];
  result.proteinList.forEach((pp) => recipeRows.push({ icon: '🥩', name: pp.label, sub: pp.sub, qty: pp.units, unit: pp.unitEN }));
  if (result.plan.pasta > 0) recipeRows.push({ icon: '🍝', name: '干意面', sub: 'DRY PASTA', qty: result.plan.pasta, unit: 'g' });
  if (result.plan.nissin > 0) recipeRows.push({ icon: '🍜', name: '日清非油炸面', sub: 'NISSIN', qty: result.plan.nissin, unit: '包' });
  if (result.plan.pho > 0) recipeRows.push({ icon: '🍜', name: '越南米粉', sub: 'PHO 60g', qty: result.plan.pho, unit: '包' });
  if (result.plan.bifun > 0) recipeRows.push({ icon: '🍚', name: '纯干米粉', sub: 'RICE VERMICELLI', qty: result.plan.bifun, unit: 'g' });

  const kcalOver = planned.kcal > targets.kcal + 5;
  const saltDown = electrolyte.balanced;

  return (
    <div className="space-y-5">
      {/* ===== 祭典日横幅 ===== */}
      {isFestivalDay && !cleared && (
        <Card className="p-4 border-pink/50 bg-pink/5">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🏮</span>
            <div>
              <div className="font-display font-bold text-ink">今天是预约好的美食祭典!</div>
              <div className="text-[11px] text-inksoft mt-0.5">免评级 · 连胜照算 · 去「祭典」页点选战利品,吃完收尾</div>
            </div>
          </div>
        </Card>
      )}

      {/* ===== 四天王 ===== */}
      <div>
        <SectionTitle emoji="⚔️" zh="今日讨伐 · 四天王" en="DAILY QUEST" right={
          cleared && (
            <button onClick={() => { if (confirm('撤销今日结算并收回奖励?')) reopenDay(todayKey); }} className="text-[10px] text-inkfaint underline">撤销重开</button>
          )
        } />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MONSTER_KEYS.map((k) => (
            <MonsterCard
              key={k} mon={MONSTERS[k]}
              eaten={cleared && rec.totals ? rec.totals[k] : eaten[k]}
              planned={cleared && rec.totals ? rec.totals[k] : planned[k]}
              target={targets[k]}
              cleared={cleared}
              dmgList={dmg[k] || []}
            />
          ))}
        </div>
      </div>

      {/* ===== 必杀技配方卡(晚餐处方,常驻) ===== */}
      <Card className="p-5 border-berry/30">
        <SectionTitle emoji="📜" zh="必杀技配方 · 晚餐" en="FINISHING RECIPE" right={
          <span className={`text-[11px] font-bold tnum ${kcalOver ? 'text-red-400' : 'text-mintdeep'}`}>全天 {Math.round(planned.kcal)} kcal</span>
        } />
        {recipeRows.length === 0 && <div className="text-[12px] text-inkfaint py-2">今天白天吃得够多,晚餐已砍到最低 🙏</div>}
        <div className="divide-y divide-linesoft">
          {recipeRows.map((r, i) => (
            <div key={i} className="flex items-center justify-between py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-lg shrink-0">{r.icon}</span>
                <div className="min-w-0">
                  <div className="text-[14px] text-ink font-cjk font-medium truncate">{r.name}</div>
                  <div className="text-[9px] text-inkfaint font-mono uppercase tracking-wider truncate">{r.sub}</div>
                </div>
              </div>
              <div className="flex items-baseline gap-1 shrink-0">
                <span className="font-display text-2xl font-bold text-ink tnum">{r.qty}</span>
                <span className="text-[10px] text-inkfaint font-mono">{r.unit}</span>
              </div>
            </div>
          ))}
        </div>
        {kcalOver && (
          <div className="mt-2 text-[11px] text-red-400 bg-red-50 rounded-xl px-3 py-2">⚠️ 白天吃超了,即使晚餐砍到最低全天仍超标 — 怪物会暴走,但打完仍算通关(评级会低)</div>
        )}

        {/* 战术调整 */}
        <details className="mt-3 group">
          <summary className="cursor-pointer text-[11px] font-mono uppercase tracking-[0.18em] text-inkfaint hover:text-ink list-none flex items-center gap-1.5">
            <span className="transition-transform group-open:rotate-90">▸</span> 战术调整(主食 / 蛋白源 / 脂肪源)
          </summary>
          <div className="mt-3 space-y-4">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint mb-2">主食方案</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(PLANS).map(([k, p]) => (
                  <Pill key={k} small active={inputs.planKey === k} onClick={() => up({ planKey: k })}>{p.name}</Pill>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint mb-2">晚餐蛋白(可多选)</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(DINNER_PROTEINS).map(([k, p]) => (
                  <Pill key={k} small color="mint" active={inputs.dinnerProteins.includes(k)} onClick={() => {
                    const arr = inputs.dinnerProteins.includes(k)
                      ? (inputs.dinnerProteins.length > 1 ? inputs.dinnerProteins.filter((x) => x !== k) : inputs.dinnerProteins)
                      : [...inputs.dinnerProteins, k];
                    up({ dinnerProteins: arr });
                  }}>{p.logName}</Pill>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint mb-2">脂肪来源(可多选)</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(FAT_SOURCES).map(([k, f]) => (
                  <Pill key={k} small color="berry" active={inputs.fatSources.includes(k)} onClick={() => {
                    const arr = inputs.fatSources.includes(k) ? inputs.fatSources.filter((x) => x !== k) : [...inputs.fatSources, k];
                    up({ fatSources: arr });
                  }}>{f.logName}</Pill>
                ))}
              </div>
              {inputs.fatSources.length === 0 && <div className="text-[10px] text-red-400 mt-1.5">至少选一个脂肪来源,否则脂肪缺口没人补</div>}
            </div>
            {inputs.dinnerProteins.includes('beef') && (
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint mb-2">牛肉脂肪含量 <b className="text-ink tnum">{inputs.beefFat}</b> g/100g</div>
                <input type="range" min="5" max="30" step="1" value={inputs.beefFat} onChange={(e) => up({ beefFat: Number(e.target.value) })} className="w-full accent-pinkdeep" />
              </div>
            )}
          </div>
        </details>
      </Card>

      {/* ===== 攻击输入:午餐 ===== */}
      <Card className="p-5">
        <SectionTitle emoji="🍱" zh="第一击 · 午餐" en="LUNCH STRIKE" right={
          <div className="flex gap-1.5">
            <Pill small active={inputs.lunchMode === 'quick'} onClick={() => up({ lunchMode: 'quick' })}>快速</Pill>
            <Pill small active={inputs.lunchMode === 'designer'} onClick={() => up({ lunchMode: 'designer' })}>自制设计</Pill>
          </div>
        } />
        {inputs.lunchMode === 'quick' ? (
          <div>
            <NumInput label="食堂午餐估计热量" unit="kcal" value={inputs.lunchKcal} onChange={(v) => up({ lunchKcal: Math.max(0, Math.min(5000, Number(v) || 0)) })} />
            <div className="flex flex-wrap gap-2 mt-3">
              {[600, 700, 800, 900, 1000].map((v) => (
                <Pill key={v} small active={inputs.lunchKcal === v} onClick={() => up({ lunchKcal: v })}>{v}</Pill>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            <NumInput label="午餐目标热量" unit="kcal" value={inputs.lunchKcal} onChange={(v) => up({ lunchKcal: Math.max(0, Math.min(5000, Number(v) || 0)) })} />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint mb-2">蛋白源</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(LUNCH_PROTEINS).map(([k, p]) => (
                  <Pill key={k} small color="mint" active={inputs.lunchProtein === k} onClick={() => up({ lunchProtein: k })}>{p.label}</Pill>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint mb-2">碳水源</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(LUNCH_CARBS).map(([k, c]) => (
                  <Pill key={k} small color="berry" active={inputs.lunchCarb === k} onClick={() => up({ lunchCarb: k })}>{c.label}</Pill>
                ))}
              </div>
            </div>
            <div className="rounded-2xl bg-linesoft/60 px-4 py-3 text-[12px] text-inksoft">
              {lunchDesign.protein.label} <b className="text-ink tnum">{lunchDesign.protein.grams}{lunchDesign.protein.pieceUnit === '块' || lunchDesign.protein.pieceUnit === '個' ? 'g' : 'g'}</b>
              {' + '}{lunchDesign.carb.label} <b className="text-ink tnum">{lunchDesign.carb.isDiscrete ? `${lunchDesign.carb.packs}包` : `${lunchDesign.carb.grams}g`}</b>
              <span className="text-inkfaint"> ｜ P{Math.round(lunchDesign.total.p)} C{Math.round(lunchDesign.total.c)} F{Math.round(lunchDesign.total.f)} · {Math.round(lunchDesign.total.kcal)}kcal</span>
            </div>
          </div>
        )}
      </Card>

      {/* ===== 攻击输入:加餐 ===== */}
      <Card className="p-5">
        <SectionTitle emoji="💪" zh="连击 · 训练前加餐" en="COMBO SNACKS" />
        <div className="flex flex-wrap gap-x-4 gap-y-4">
          <Stepper zh="鸡胸" en="CHICKEN" value={inputs.preChicken} set={(v) => up({ preChicken: v })} max={5} />
          <Stepper zh="全蛋" en="EGG" value={inputs.preEggs} set={(v) => up({ preEggs: v })} max={6} />
          <Stepper zh="香蕉" en="BANANA" value={inputs.preBanana} set={(v) => up({ preBanana: v })} max={3} />
          <Stepper zh="Oikos" en="OIKOS" value={inputs.dinnerOikos} set={(v) => up({ dinnerOikos: v })} max={4} accent="mint" />
        </div>
      </Card>

      {/* ===== 零食侦察 ===== */}
      <Card className="p-5">
        <SectionTitle emoji="🔍" zh="零食侦察镜头" en="SNACK SCOUT" right={
          <button onClick={() => { setKeyDraft(geminiKey); setKeyEditing(!keyEditing); }} className="text-[10px] text-inkfaint underline">API Key</button>
        } />
        {keyEditing && (
          <div className="flex gap-2 mb-3">
            <input
              type="password" placeholder="Gemini API Key" value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              className="flex-1 rounded-xl border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-pink"
            />
            <button onClick={() => { setGeminiKey(keyDraft.trim()); setKeyEditing(false); }} className="px-4 rounded-xl bg-pinkdeep text-white text-[12px] font-bold">保存</button>
          </div>
        )}
        {!inputs.snack ? (
          <div>
            <div className="flex gap-2.5">
              <button
                onClick={() => fileRef.current?.click()}
                disabled={analyzing}
                className="flex-1 py-3 rounded-2xl border-2 border-dashed border-pink/50 text-pinkdeep font-display font-bold text-[14px] active:scale-95 transition-transform disabled:opacity-50"
              >
                {analyzing ? '侦察中…🔭' : '📷 拍成分表 → 自动识别'}
              </button>
              <button
                onClick={() => up({ snack: { name: '手动加餐', serving: '手动输入', note: '', confidence: 'manual', p: 0, c: 0, f: 0, kcal: 0 } })}
                className="px-4 rounded-2xl border border-line text-inksoft text-[12px]"
              >手动</button>
            </div>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { analyzeSnack(e.target.files?.[0]); e.target.value = ''; }} />
            {snackErr && <div className="text-[11px] text-red-400 mt-2">{snackErr}</div>}
            <div className="text-[10px] text-inkfaint mt-2">吃了计划外的零食?拍下包装背面成分表,侦察兵自动换算并实时调整晚餐配方</div>
          </div>
        ) : (
          <div className="rounded-2xl bg-sun/10 border border-sun/30 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-display font-bold text-[14px] text-ink truncate">🍪 {inputs.snack.name}</div>
                <div className="text-[10px] text-inksoft mt-0.5">{inputs.snack.serving}{inputs.snack.note ? ` · ${inputs.snack.note}` : ''}</div>
              </div>
              <button onClick={() => up({ snack: null })} className="text-[10px] text-inkfaint underline shrink-0">移除</button>
            </div>
            <div className="grid grid-cols-4 gap-2 mt-2.5">
              {['kcal', 'p', 'c', 'f'].map((k) => (
                <label key={k} className="block">
                  <div className="text-[9px] font-mono uppercase text-inkfaint mb-1">{k}</div>
                  <input
                    type="number" inputMode="decimal" value={inputs.snack[k]}
                    onChange={(e) => up({ snack: { ...inputs.snack, [k]: Math.max(0, Number(e.target.value) || 0) } })}
                    className="w-full rounded-lg border border-line bg-card px-2 py-1.5 text-[13px] tnum outline-none focus:border-pink"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* ===== 支线:钠史莱姆 ===== */}
      <Card className={`p-5 ${saltDown ? 'border-mint/50' : 'border-salt/50'}`}>
        <div className="flex items-center gap-3.5 mb-4">
          <div className="w-14 h-14 rounded-2xl overflow-hidden border border-linesoft shrink-0">
            <img src={asset(saltDown ? 'mon-salt-down' : 'mon-salt-normal')} alt="钠史莱姆" className="w-full h-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-display font-bold text-[15px] text-ink">支线 · {SALT_MONSTER.name} <span className="text-[10px] text-inkfaint font-normal">{SALT_MONSTER.species}</span></div>
            <div className="text-[11px] mt-0.5">
              {saltDown
                ? <span className="text-mintdeep font-semibold">钾之盾生效!盐盐被镇压了 🍅🛡️</span>
                : <span className="text-inksoft">钠 {electrolyte.sodium_mg} &gt; 钾 {electrolyte.potassium_mg} mg — 喝点番茄汁补钾</span>}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] font-mono text-inkfaint">K / Na</div>
            <div className={`font-display font-bold tnum text-[15px] ${saltDown ? 'text-mintdeep' : 'text-salt'}`}>{electrolyte.potassium_mg}/{electrolyte.sodium_mg}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <NumInput label="今日食盐估计" unit="g" value={inputs.saltG} onChange={(v) => up({ saltG: Math.max(0, Math.min(30, Number(v) || 0)) })} step={0.5} />
          <NumInput label="食物钾粗估" unit="mg" value={inputs.foodK} onChange={(v) => up({ foodK: Math.max(0, Math.min(8000, Number(v) || 0)) })} step={100} />
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          {Object.entries(DRINKS).map(([k, dr]) => (
            <Pill key={k} small color="mint" active={inputs.drinkKey === k} onClick={() => up({ drinkKey: k })}>{dr.label.replace(/カゴメ |伊藤園 /, '')}</Pill>
          ))}
        </div>
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint mb-2">饮用量 <b className="text-ink tnum">{inputs.drinkMl}</b> ml(+{drink.k}mg 钾 / {drink.kcal}kcal)</div>
          <input type="range" min="0" max="800" step="100" value={inputs.drinkMl} onChange={(e) => up({ drinkMl: Number(e.target.value) })} className="w-full accent-mintdeep" />
        </div>
      </Card>

      {/* ===== 收尾确认 ===== */}
      {!cleared ? (
        <button
          onClick={doConfirm}
          className="glow-breathe w-full py-4 rounded-full bg-gradient-to-r from-pinkdeep to-berrydeep text-white font-display font-extrabold text-lg active:scale-[0.98] transition-transform"
        >
          ⚔️ 照配方吃完了 · 终结今日讨伐!
        </button>
      ) : (
        <Card className="p-4 text-center border-mint/50 bg-mint/5">
          <div className="font-display font-bold text-mintdeep">✅ 今日已结算 · 评级 {rec.grade === 'F' ? '祭' : rec.grade} · 四天王已躺平</div>
          <div className="text-[11px] text-inksoft mt-1">明早 4 点新的四天王刷新,记得回来讨伐</div>
        </Card>
      )}

      <Settlement data={settle} onClose={() => setSettle(null)} />
    </div>
  );
}
