import React, { useState } from 'react';
import { useGame } from '../game/store.js';
import { PxWin, PxTitle, PxBtn, PxNum } from '../components/pixel.jsx';

export default function SettingsV2() {
  const targets = useGame((s) => s.targets);
  const tdee = useGame((s) => s.tdee);
  const geminiKey = useGame((s) => s.geminiKey);
  const gistToken = useGame((s) => s.gistToken);
  const gistId = useGame((s) => s.gistId);
  const syncState = useGame((s) => s.syncState);
  const setTargets = useGame((s) => s.setTargets);
  const setTdee = useGame((s) => s.setTdee);
  const setGeminiKey = useGame((s) => s.setGeminiKey);
  const setGistToken = useGame((s) => s.setGistToken);
  const syncNow = useGame((s) => s.syncNow);
  const exportSave = useGame((s) => s.exportSave);
  const importSave = useGame((s) => s.importSave);

  const [gemDraft, setGemDraft] = useState(geminiKey);
  const [tokDraft, setTokDraft] = useState(gistToken);
  const [ioMsg, setIoMsg] = useState('');

  const setT = (k, v, max) => setTargets({ ...targets, [k]: Math.max(0, Math.min(max, Number(v) || 0)) });

  const doExport = () => {
    const blob = new Blob([exportSave()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `mogu-save-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(url);
  };
  const doImport = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const ok = importSave(String(r.result));
      setIoMsg(ok ? '✅ 存档导入成功!' : '❌ 文件格式不对');
      setTimeout(() => setIoMsg(''), 2500);
    };
    r.readAsText(file);
  };

  return (
    <div className="space-y-4">
      <PxWin className="p-4">
        <PxTitle icon="🎯" zh="每日讨伐目标(四天王HP)" en="DAILY TARGETS" />
        <div className="grid grid-cols-2 gap-2.5">
          <PxNum label="蛋白龙(蛋白)" unit="g" value={targets.p} onChange={(v) => setT('p', v, 500)} />
          <PxNum label="碳水猪(碳水)" unit="g" value={targets.c} onChange={(v) => setT('c', v, 800)} />
          <PxNum label="脂肪狐(脂肪)" unit="g" value={targets.f} onChange={(v) => setT('f', v, 300)} />
          <PxNum label="热量魔王(热量)" unit="kcal" value={targets.kcal} onChange={(v) => setT('kcal', v, 8000)} />
        </div>
        <div className="mt-2.5">
          <PxNum label="TDEE(祭典盈余计算)" unit="kcal" value={tdee} onChange={(v) => setTdee(Math.max(0, Math.min(8000, Number(v) || 0)))} />
        </div>
      </PxWin>

      <PxWin className="p-4">
        <PxTitle icon="☁️" zh="云存档(GitHub Gist)" en="CLOUD SAVE" />
        <div className="text-[10px] text-inksoft mb-2.5 leading-relaxed">
          填 GitHub PAT(只勾 <b>gist</b> 权限),存档自动同步私有 Gist — 换设备/清缓存不丢档。
        </div>
        <div className="flex gap-2 mb-2">
          <input
            type="password" placeholder="ghp_… (gist scope)" value={tokDraft}
            onChange={(e) => setTokDraft(e.target.value)}
            className="flex-1 border-[3px] border-wooddark rounded bg-parch2 px-2.5 py-1.5 text-[11px] outline-none"
          />
          <PxBtn onClick={() => setGistToken(tokDraft.trim())} className="px-3 py-1.5 text-[11px]">连接</PxBtn>
        </div>
        <div className="flex items-center justify-between">
          <span className={`text-[10px] ${syncState.status === 'error' ? 'text-redpx' : syncState.status === 'ok' ? 'text-grassdark' : 'text-inkfaint'}`}>
            {gistId ? `已连接 · ${syncState.msg || '待同步'}` : '未连接'}
          </span>
          {gistId && <PxBtn color="plain" onClick={syncNow} className="px-2.5 py-1 text-[10px]">🔄 立即同步</PxBtn>}
        </div>
      </PxWin>

      <PxWin className="p-4">
        <PxTitle icon="🔍" zh="零食侦察 API" en="GEMINI KEY" />
        <div className="flex gap-2">
          <input
            type="password" placeholder="Gemini API Key" value={gemDraft}
            onChange={(e) => setGemDraft(e.target.value)}
            className="flex-1 border-[3px] border-wooddark rounded bg-parch2 px-2.5 py-1.5 text-[11px] outline-none"
          />
          <PxBtn onClick={() => { setGeminiKey(gemDraft.trim()); }} className="px-3 py-1.5 text-[11px]">保存</PxBtn>
        </div>
        <div className="text-[9px] text-inkfaint mt-1.5">{geminiKey ? '✅ 已配置' : '未配置 — 厨房的零食侦察需要它'}</div>
      </PxWin>

      <PxWin className="p-4">
        <PxTitle icon="💾" zh="本地存档备份" en="BACKUP" />
        <div className="flex gap-2.5">
          <PxBtn color="plain" onClick={doExport} className="flex-1 py-2 text-[11px]">⬇️ 导出存档</PxBtn>
          <label className="flex-1">
            <PxBtn color="plain" onClick={() => {}} className="w-full py-2 text-[11px] pointer-events-none">⬆️ 导入存档</PxBtn>
            <input type="file" accept="application/json" className="hidden" onChange={(e) => { doImport(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
        {ioMsg && <div className="text-[10px] text-center mt-2 text-inksoft">{ioMsg}</div>}
      </PxWin>

      <div className="text-center text-[9px] text-parch/60 pb-2">
        MoguQuest v2.0 像素小镇版 · 吃饭就是战斗 ⚔️<br />
        伤害=克数 · 评级S/A/B/C · 凌晨4点切日
      </div>
    </div>
  );
}
