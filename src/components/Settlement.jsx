import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CountUp, asset } from './ui.jsx';
import { GRADE_STYLE, ACHIEVEMENTS, MONSTERS, MONSTER_KEYS, heroStage } from '../game/content.js';

// 讨伐结算弹窗:评级揭晓 → 奖励滚动 → 升级/成就。点击任意处关闭(可跳过)
export function Settlement({ data, onClose }) {
  if (!data) return null;
  const gs = GRADE_STYLE[data.grade] || GRADE_STYLE.C;
  const leveledUp = data.levelAfter > data.levelBefore;
  const newAch = (data.newAchievements || []).map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean);
  const isFest = data.grade === 'F';

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 grid place-items-center p-5 bg-ink/40 backdrop-blur-sm"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="w-full max-w-sm rounded-[2rem] bg-card border border-line shadow-pufflg p-6 text-center relative overflow-hidden"
          initial={{ scale: 0.7, y: 30 }} animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        >
          {/* 星星装饰 */}
          <span className="twinkle absolute top-4 left-6 text-lg">✨</span>
          <span className="twinkle absolute top-8 right-8 text-sm" style={{ animationDelay: '0.6s' }}>⭐</span>
          <span className="twinkle absolute bottom-16 left-8 text-sm" style={{ animationDelay: '1.1s' }}>✨</span>

          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-inkfaint mb-1">
            {isFest ? 'FESTIVAL COMPLETE' : 'QUEST CLEAR'}
          </div>
          <div className="font-display font-bold text-lg text-ink mb-3">{isFest ? '🏮 祭典圆满结束!' : '⚔️ 今日讨伐完成!'}</div>

          {/* 评级 */}
          <motion.div
            initial={{ scale: 0, rotate: -16 }} animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.25, type: 'spring', stiffness: 320, damping: 14 }}
            className="mx-auto w-24 h-24 rounded-full grid place-items-center border-4 mb-2"
            style={{ borderColor: gs.color, backgroundColor: `${gs.color}18` }}
          >
            <span className="font-display font-extrabold text-5xl" style={{ color: gs.color }}>{gs.label}</span>
          </motion.div>
          <div className="text-[12px] text-inksoft mb-4">{gs.praise}</div>

          {/* 四怪命中明细(祭典日没有) */}
          {!isFest && data.parts && (
            <div className="flex justify-center gap-2 mb-4">
              {MONSTER_KEYS.map((k) => {
                const sc = data.parts[k];
                return (
                  <div key={k} className="flex flex-col items-center gap-0.5">
                    <div className="w-9 h-9 rounded-xl overflow-hidden border border-linesoft">
                      <img src={asset(`${MONSTERS[k].img}-down`)} alt="" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-[10px]">{sc === 2 ? '💯' : sc === 1 ? '👌' : '😵'}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* 奖励 */}
          <div className="flex justify-center gap-6 mb-3">
            <div>
              <div className="font-display font-extrabold text-3xl text-berrydeep tnum">+<CountUp to={data.earned.xp} /></div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint">XP</div>
            </div>
            <div>
              <div className="font-display font-extrabold text-3xl text-sundeep tnum">+<CountUp to={data.earned.coins} /></div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint">金币 🪙</div>
            </div>
            <div>
              <div className="font-display font-extrabold text-3xl text-pinkdeep tnum"><CountUp to={data.streak} /></div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-inkfaint">连胜 🔥</div>
            </div>
          </div>

          {/* 升级 */}
          {leveledUp && (
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}
              className="rounded-2xl bg-berry/10 border border-berry/30 px-4 py-3 mb-3"
            >
              <div className="font-display font-bold text-berrydeep">🎉 LEVEL UP! Lv.{data.levelBefore} → Lv.{data.levelAfter}</div>
              <div className="text-[11px] text-inksoft mt-0.5">{heroStage(data.levelAfter).title}</div>
            </motion.div>
          )}

          {/* 新成就 */}
          {newAch.map((a, i) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.05 + i * 0.15 }}
              className="flex items-center gap-2.5 rounded-2xl bg-sun/10 border border-sun/40 px-4 py-2.5 mb-2 text-left"
            >
              <span className="text-xl">{a.emoji}</span>
              <div>
                <div className="font-display font-bold text-[13px] text-ink">成就解锁 · {a.name}</div>
                <div className="text-[10px] text-inksoft">{a.desc}</div>
              </div>
            </motion.div>
          ))}

          <button onClick={onClose} className="mt-2 w-full py-3 rounded-full bg-pinkdeep text-white font-display font-bold shadow-puff active:scale-95 transition-transform">
            收下奖励!
          </button>
          <div className="text-[9px] text-inkfaint mt-2">点击任意处跳过</div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
