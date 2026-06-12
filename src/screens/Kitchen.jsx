import React, { useMemo, useState, useRef } from 'react';
import { useGame } from '../game/store.js';
import { SALT_MONSTER } from '../game/content.js';
import { DRINKS, LUNCH_PROTEINS, LUNCH_CARBS } from '../engine/calc.js';
import { DEFAULT_INPUTS, deriveDaytime } from '../game/derive.js';
import { PxWin, PxTitle, PxBtn, PxPill, PxStepper, PxNum, asset } from '../components/pixel.jsx';

const fileToBase64 = (file) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1]);
  r.onerror = rej;
  r.readAsDataURL(file);
});

export default function Kitchen({ todayKey }) {
  const days = useGame((s) => s.days);
  const geminiKey = useGame((s) => s.geminiKey);
  const setGeminiKey = useGame((s) => s.setGeminiKey);
  const saveDayInputs = useGame((s) => s.saveDayInputs);
  const markScout = useGame((s) => s.markScout);

  const rec = days[todayKey];
  const inputs = useMemo(() => ({ ...DEFAULT_INPUTS, ...(rec?.inputs || {}) }), [rec]);
  const up = (patch) => saveDayInputs(todayKey, { ...inputs, ...patch });
  const day = useMemo(() => deriveDaytime(inputs), [inputs]);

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

  const saltDown = day.electrolyte.balanced;

  return (
    <div className="space-y-4">
      {/* 白天战况 */}
      <PxWin className="p-4">
        <PxTitle icon="📋" zh="今日战况(白天已造成的伤害)" en="DAYTIME DAMAGE" />
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { l: '蛋白', v: Math.round(day.eaten.p), u: 'g', c: '#FF6F91' },
            { l: '碳水', v: Math.round(day.eaten.c), u: 'g', c: '#FFB84D' },
            { l: '脂肪', v: Math.round(day.eaten.f), u: 'g', c: '#F4845F' },
            { l: '热量', v: Math.round(day.eaten.kcal), u: '', c: '#9B5DE5' },
          ].map((x) => (
            <div key={x.l} className="border-[3px] border-wood/40 rounded bg-parch2 py-2">
              <div className="text-lg font-bold tnum" style={{ color: x.c }}>{x.v}<span className="text-[9px]">{x.u}</span></div>
              <div className="text-[9px] text-inksoft">{x.l}</div>
            </div>
          ))}
        </div>
        <div className="text-[10px] text-inkfaint mt-2">这些会在晚上进战斗时自动对四天王预削血</div>
      </PxWin>

      {/* 午餐 */}
      <PxWin className="p-4">
        <PxTitle icon="🍱" zh="午餐" en="LUNCH" right={
          <div className="flex gap-1.5">
            <PxPill active={inputs.lunchMode === 'quick'} onClick={() => up({ lunchMode: 'quick' })}>快速</PxPill>
            <PxPill active={inputs.lunchMode === 'designer'} onClick={() => up({ lunchMode: 'designer' })}>自制</PxPill>
          </div>
        } />
        {inputs.lunchMode === 'quick' ? (
          <div>
            <PxNum label="食堂午餐估计热量" unit="kcal" value={inputs.lunchKcal} onChange={(v) => up({ lunchKcal: Math.max(0, Math.min(5000, Number(v) || 0)) })} />
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {[600, 700, 800, 900, 1000].map((v) => (
                <PxPill key={v} active={inputs.lunchKcal === v} onClick={() => up({ lunchKcal: v })}>{v}</PxPill>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <PxNum label="午餐目标热量" unit="kcal" value={inputs.lunchKcal} onChange={(v) => up({ lunchKcal: Math.max(0, Math.min(5000, Number(v) || 0)) })} />
            <div>
              <div className="text-[10px] text-inksoft mb-1.5">蛋白源</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(LUNCH_PROTEINS).map(([k, p]) => (
                  <PxPill key={k} active={inputs.lunchProtein === k} onClick={() => up({ lunchProtein: k })}>{p.label}</PxPill>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-inksoft mb-1.5">碳水源</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(LUNCH_CARBS).map(([k, c]) => (
                  <PxPill key={k} active={inputs.lunchCarb === k} onClick={() => up({ lunchCarb: k })}>{c.label}</PxPill>
                ))}
              </div>
            </div>
            <div className="border-[3px] border-wood/40 rounded bg-parch2 px-3 py-2 text-[11px] text-inksoft">
              {day.lunchDesign.protein.label} <b className="text-inkpx tnum">{day.lunchDesign.protein.grams}g</b>
              {' + '}{day.lunchDesign.carb.label} <b className="text-inkpx tnum">{day.lunchDesign.carb.isDiscrete ? `${day.lunchDesign.carb.packs}包` : `${day.lunchDesign.carb.grams}g`}</b>
              <span className="text-inkfaint"> ｜ {Math.round(day.lunchDesign.total.kcal)}kcal</span>
            </div>
          </div>
        )}
      </PxWin>

      {/* 训练前加餐 */}
      <PxWin className="p-4">
        <PxTitle icon="💪" zh="训练前加餐" en="PRE-WORKOUT" />
        <div className="flex flex-wrap gap-x-5 gap-y-3">
          <PxStepper label="鸡胸(块)" value={inputs.preChicken} set={(v) => up({ preChicken: v })} max={5} />
          <PxStepper label="全蛋(个)" value={inputs.preEggs} set={(v) => up({ preEggs: v })} max={6} />
          <PxStepper label="香蕉(根)" value={inputs.preBanana} set={(v) => up({ preBanana: v })} max={3} />
        </div>
      </PxWin>

      {/* 零食侦察 */}
      <PxWin className="p-4">
        <PxTitle icon="🔍" zh="零食侦察镜头" en="SNACK SCOUT" right={
          <button onClick={() => { setKeyDraft(geminiKey); setKeyEditing(!keyEditing); }} className="text-[9px] text-inkfaint underline">API Key</button>
        } />
        {keyEditing && (
          <div className="flex gap-2 mb-3">
            <input
              type="password" placeholder="Gemini API Key" value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              className="flex-1 border-[3px] border-wooddark rounded bg-parch2 px-2.5 py-1.5 text-[11px] outline-none"
            />
            <PxBtn onClick={() => { setGeminiKey(keyDraft.trim()); setKeyEditing(false); }} className="px-3 py-1.5 text-[11px]">保存</PxBtn>
          </div>
        )}
        {!inputs.snack ? (
          <div>
            <div className="flex gap-2">
              <PxBtn color="blue" onClick={() => fileRef.current?.click()} disabled={analyzing} className="flex-1 py-2.5 text-[13px]">
                {analyzing ? '侦察中…🔭' : '📷 拍成分表识别'}
              </PxBtn>
              <PxBtn color="plain" onClick={() => up({ snack: { name: '手动加餐', serving: '手动输入', note: '', confidence: 'manual', p: 0, c: 0, f: 0, kcal: 0 } })} className="px-3 py-2.5 text-[11px]">手动</PxBtn>
            </div>
            <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { analyzeSnack(e.target.files?.[0]); e.target.value = ''; }} />
            {snackErr && <div className="text-[10px] text-redpx mt-2">{snackErr}</div>}
            <div className="text-[9px] text-inkfaint mt-2">吃了计划外零食?拍包装成分表,自动算进白天伤害</div>
          </div>
        ) : (
          <div className="border-[3px] border-gold/60 rounded bg-gold/15 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-[13px] text-inkpx truncate">🍪 {inputs.snack.name}</div>
                <div className="text-[9px] text-inksoft mt-0.5">{inputs.snack.serving}{inputs.snack.note ? ` · ${inputs.snack.note}` : ''}</div>
              </div>
              <button onClick={() => up({ snack: null })} className="text-[9px] text-inkfaint underline shrink-0">移除</button>
            </div>
            <div className="grid grid-cols-4 gap-2 mt-2">
              {['kcal', 'p', 'c', 'f'].map((k) => (
                <label key={k} className="block">
                  <div className="text-[8px] uppercase text-inkfaint mb-0.5">{k}</div>
                  <input
                    type="number" inputMode="decimal" value={inputs.snack[k]}
                    onChange={(e) => up({ snack: { ...inputs.snack, [k]: Math.max(0, Number(e.target.value) || 0) } })}
                    className="w-full border-2 border-wood/60 rounded bg-parch px-1.5 py-1 text-[12px] tnum outline-none"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </PxWin>

      {/* 钠史莱姆支线 */}
      <PxWin className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-14 h-14 shrink-0 border-[3px] border-wooddark rounded overflow-hidden ${saltDown ? '' : 'px-idle'}`}>
            <img src={asset(saltDown ? 'px-mon-salt-down' : 'px-mon-salt-normal')} alt="钠史莱姆" className="px-img w-full h-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-[13px] text-inkpx">支线 · {SALT_MONSTER.name} <span className="text-[9px] text-inkfaint">{SALT_MONSTER.species}</span></div>
            <div className="text-[10px] mt-0.5">
              {saltDown
                ? <span className="text-grassdark font-bold">钾之盾生效!盐盐被镇压 🍅</span>
                : <span className="text-inksoft">钠 {day.electrolyte.sodium_mg} &gt; 钾 {day.electrolyte.potassium_mg} — 番茄汁补钾</span>}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[8px] text-inkfaint">K / Na</div>
            <div className={`font-bold tnum text-[13px] ${saltDown ? 'text-grassdark' : 'text-bluepx'}`}>{day.electrolyte.potassium_mg}/{day.electrolyte.sodium_mg}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 mb-2.5">
          <PxNum label="今日食盐估计" unit="g" value={inputs.saltG} onChange={(v) => up({ saltG: Math.max(0, Math.min(30, Number(v) || 0)) })} step={0.5} />
          <PxNum label="食物钾粗估" unit="mg" value={inputs.foodK} onChange={(v) => up({ foodK: Math.max(0, Math.min(8000, Number(v) || 0)) })} step={100} />
        </div>
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {Object.entries(DRINKS).map(([k, dr]) => (
            <PxPill key={k} active={inputs.drinkKey === k} onClick={() => up({ drinkKey: k })}>{dr.label.replace(/カゴメ |伊藤園 /, '')}</PxPill>
          ))}
        </div>
        <div>
          <div className="text-[10px] text-inksoft mb-1">饮用量 <b className="text-inkpx tnum">{inputs.drinkMl}</b> ml(+{day.drink.k}mg钾 / {day.drink.kcal}kcal)</div>
          <input type="range" min="0" max="800" step="100" value={inputs.drinkMl} onChange={(e) => up({ drinkMl: Number(e.target.value) })} className="w-full" />
        </div>
      </PxWin>
    </div>
  );
}
