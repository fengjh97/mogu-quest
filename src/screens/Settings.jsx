import React, { useState } from 'react';
import { useGame } from '../game/store.js';
import { Card, SectionTitle, NumInput } from '../components/ui.jsx';

export default function Settings() {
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
      setIoMsg(ok ? '✅ 存档导入成功!' : '❌ 文件格式不对,导入失败');
      setTimeout(() => setIoMsg(''), 2500);
    };
    r.readAsText(file);
  };

  return (
    <div className="space-y-5">
      {/* ===== 目标 ===== */}
      <Card className="p-5">
        <SectionTitle emoji="🎯" zh="每日讨伐目标" en="DAILY TARGETS" />
        <div className="grid grid-cols-2 gap-3">
          <NumInput label="蛋白龙 HP(蛋白)" unit="g" value={targets.p} onChange={(v) => setT('p', v, 500)} />
          <NumInput label="碳水猪 HP(碳水)" unit="g" value={targets.c} onChange={(v) => setT('c', v, 800)} />
          <NumInput label="脂肪狐 HP(脂肪)" unit="g" value={targets.f} onChange={(v) => setT('f', v, 300)} />
          <NumInput label="热量魔王 HP(热量)" unit="kcal" value={targets.kcal} onChange={(v) => setT('kcal', v, 8000)} />
        </div>
        <div className="mt-3">
          <NumInput label="TDEE(祭典页盈余计算用)" unit="kcal" value={tdee} onChange={(v) => setTdee(Math.max(0, Math.min(8000, Number(v) || 0)))} />
        </div>
      </Card>

      {/* ===== Gist 云存档 ===== */}
      <Card className="p-5">
        <SectionTitle emoji="☁️" zh="云存档(GitHub Gist)" en="CLOUD SAVE" />
        <div className="text-[11px] text-inksoft mb-3 leading-relaxed">
          填一个 GitHub Personal Access Token(只勾 <b>gist</b> 权限),存档自动同步到你的私有 Gist — 换手机、清缓存都不丢,手机电脑接续同一进度。
        </div>
        <div className="flex gap-2 mb-2">
          <input
            type="password" placeholder="ghp_… (gist scope)" value={tokDraft}
            onChange={(e) => setTokDraft(e.target.value)}
            className="flex-1 rounded-xl border border-line bg-card px-3 py-2.5 text-[12px] outline-none focus:border-pink"
          />
          <button onClick={() => setGistToken(tokDraft.trim())} className="px-4 rounded-xl bg-pinkdeep text-white text-[12px] font-bold active:scale-95">连接</button>
        </div>
        <div className="flex items-center justify-between">
          <span className={`text-[11px] ${syncState.status === 'error' ? 'text-red-400' : syncState.status === 'ok' ? 'text-mintdeep' : 'text-inkfaint'}`}>
            {gistId ? `已连接 Gist · ${syncState.msg || '待同步'}` : '未连接'}
          </span>
          {gistId && <button onClick={syncNow} className="text-[11px] px-3 py-1.5 rounded-full border border-line text-inksoft active:scale-95">🔄 立即同步</button>}
        </div>
      </Card>

      {/* ===== Gemini Key ===== */}
      <Card className="p-5">
        <SectionTitle emoji="🔍" zh="零食侦察 API" en="GEMINI KEY" />
        <div className="flex gap-2">
          <input
            type="password" placeholder="Gemini API Key" value={gemDraft}
            onChange={(e) => setGemDraft(e.target.value)}
            className="flex-1 rounded-xl border border-line bg-card px-3 py-2.5 text-[12px] outline-none focus:border-pink"
          />
          <button onClick={() => setGeminiKey(gemDraft.trim())} className="px-4 rounded-xl bg-pinkdeep text-white text-[12px] font-bold active:scale-95">保存</button>
        </div>
        <div className="text-[10px] text-inkfaint mt-2">{geminiKey ? '✅ 已配置,战斗页可拍成分表识别零食' : '未配置 — 零食侦察镜头需要它'}</div>
      </Card>

      {/* ===== 存档导入导出 ===== */}
      <Card className="p-5">
        <SectionTitle emoji="💾" zh="本地存档备份" en="BACKUP" />
        <div className="flex gap-2.5">
          <button onClick={doExport} className="flex-1 py-2.5 rounded-2xl border border-line text-inksoft text-[12px] font-bold active:scale-95">⬇️ 导出存档</button>
          <label className="flex-1 py-2.5 rounded-2xl border border-line text-inksoft text-[12px] font-bold text-center cursor-pointer active:scale-95">
            ⬆️ 导入存档
            <input type="file" accept="application/json" className="hidden" onChange={(e) => { doImport(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
        {ioMsg && <div className="text-[11px] text-center mt-2 text-inksoft">{ioMsg}</div>}
      </Card>

      <div className="text-center text-[10px] text-inkfaint pb-2">
        MoguQuest · もぐもぐ冒险 v1.0 · 吃饭就是战斗 🌸<br />
        计算引擎与 cutting-protocol 完全一致 · 凌晨4点切日 · 评级S/A/B/C
      </div>
    </div>
  );
}
