import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CountUp, asset } from './pixel.jsx';
import { GRADE_STYLE, ACHIEVEMENTS, MONSTERS, MONSTER_KEYS, heroStage } from '../game/content.js';

// 讨伐结算弹窗(像素风):评级揭晓 → 奖励滚动 → 升级/成就
export function Settlement({ data, onClose }) {
  if (!data) return null;
  const gs = GRADE_STYLE[data.grade] || GRADE_STYLE.C;
  const leveledUp = data.levelAfter > data.levelBefore;
  const newAch = (data.newAchievements || []).map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean);
  const isFest = data.grade === 'F';

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 grid place-items-center p-5 bg-black/60"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="px-win w-full max-w-sm p-5 text-center relative"
          initial={{ scale: 0.7, y: 24 }} animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 18 }}
        >
          <div className="text-[8px] uppercase tracking-[0.3em] text-inkfaint mb-1">
            {isFest ? 'FESTIVAL COMPLETE' : 'QUEST CLEAR'}
          </div>
          <div className="font-bold text-[15px] text-inkpx mb-3">{isFest ? '🏮 祭典圆满结束!' : '⚔️ 今日讨伐完成!'}</div>

          <motion.div
            initial={{ scale: 0, rotate: -12 }} animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.22, type: 'spring', stiffness: 340, damping: 13 }}
            className="mx-auto w-20 h-20 grid place-items-center border-4 rounded bg-parch2 mb-2"
            style={{ borderColor: gs.color }}
          >
            <span className="font-bold text-4xl" style={{ color: gs.color }}>{gs.label}</span>
          </motion.div>
          <div className="text-[11px] text-inksoft mb-3.5">{gs.praise}</div>

          {!isFest && data.parts && (
            <div className="flex justify-center gap-2 mb-3.5">
              {MONSTER_KEYS.map((k) => {
                const sc = data.parts[k];
                return (
                  <div key={k} className="flex flex-col items-center gap-0.5">
                    <div className="w-9 h-9 border-2 border-wooddark rounded overflow-hidden">
                      <img src={asset(`${MONSTERS[k].img.replace('mon', 'px-mon')}-down`)} alt="" className="px-img w-full h-full object-cover" />
                    </div>
                    <span className="text-[10px]">{sc === 2 ? '💯' : sc === 1 ? '👌' : '😵'}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex justify-center gap-5 mb-3">
            <div>
              <div className="font-bold text-2xl text-kcal tnum">+<CountUp to={data.earned.xp} /></div>
              <div className="text-[8px] uppercase tracking-wider text-inkfaint">XP</div>
            </div>
            <div>
              <div className="font-bold text-2xl text-golddark tnum">+<CountUp to={data.earned.coins} /></div>
              <div className="text-[8px] uppercase tracking-wider text-inkfaint">金币 🪙</div>
            </div>
            <div>
              <div className="font-bold text-2xl text-redpx tnum"><CountUp to={data.streak} /></div>
              <div className="text-[8px] uppercase tracking-wider text-inkfaint">连胜 🔥</div>
            </div>
          </div>

          {data.crits > 0 && (
            <div className="text-[10px] text-golddark font-bold mb-2">💥 暴击 ×{data.crits} — XP 加成 +{Math.min(25, data.crits * 5)}%</div>
          )}

          {leveledUp && (
            <motion.div
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
              className="border-[3px] border-kcal/60 rounded bg-kcal/10 px-3 py-2 mb-2"
            >
              <div className="font-bold text-[13px]" style={{ color: '#9B5DE5' }}>🎉 LEVEL UP! Lv.{data.levelBefore} → Lv.{data.levelAfter}</div>
              <div className="text-[10px] text-inksoft mt-0.5">{heroStage(data.levelAfter).title}</div>
            </motion.div>
          )}

          {newAch.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.95 + i * 0.15 }}
              className="flex items-center gap-2.5 border-[3px] border-gold/70 rounded bg-gold/15 px-3 py-2 mb-1.5 text-left"
            >
              <span className="text-lg">{a.emoji}</span>
              <div>
                <div className="font-bold text-[12px] text-inkpx">成就解锁 · {a.name}</div>
                <div className="text-[9px] text-inksoft">{a.desc}</div>
              </div>
            </motion.div>
          ))}

          <button onClick={onClose} className="px-btn bg-redpx text-parch font-bold mt-2 w-full py-2.5 text-[14px]">
            收下奖励!
          </button>
          <div className="text-[8px] text-inkfaint mt-1.5">点击任意处跳过</div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
