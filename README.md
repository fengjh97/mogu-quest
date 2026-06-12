# 🌸 MoguQuest · もぐもぐ冒险

**吃饭就是战斗!** 把 16:8 减脂晚餐宏量计算器([cutting-protocol](https://github.com/fengjh97/cutting-protocol))重构成卡比风可爱打怪小游戏。

## 玩法

- **⚔️ 每日讨伐**:P/C/F/kcal 四项宏量 = 四天王(蛋白龙普罗汀 / 碳水猪卡布 / 脂肪狐法琪 / 热量魔王卡洛王)。输入午餐、加餐、零食就是攻击;晚餐处方 = 必杀技配方。晚上点「照配方吃完了」收尾结算,按命中度评级 S/A/B/C,发 XP 和金币
- **🏝️ 小岛建造**:金币买建筑(健身房/烤肉摊/鸡胸神社/梦幻城堡…),XP 自动升级,勇者随等级进化 6 个形态
- **🏮 美食祭典**:放纵餐预约制 — 提前挂祭典,当天免评级不断连胜,30+ 家日本连锁店热量库点单
- **🍅 支线·钠史莱姆**:食盐→钠 vs 番茄汁→钾,钾≥钠 即「钾之盾」镇压盐盐
- **🔍 零食侦察**:拍成分表 → Gemini 自动识别宏量并实时调整晚餐配方
- **☁️ 云存档**:localStorage + 私有 GitHub Gist 同步,跨设备不丢档

## 规则

- 凌晨 4 点切日;昨天漏打卡有 48h 补登窗口(评级封顶 B),超时怪物逃走断连胜
- 超标 = 怪物暴走但仍可击破(评级降低),没有"失败"
- 计算引擎与 cutting-protocol 完全一致,逻辑零改动

## 本地运行

```bash
npm install
npm run dev      # 开发
npm run build    # 生产构建到 dist/
```

## 技术栈

React 18 · Vite 6 · Tailwind CSS 3 · zustand · framer-motion
素材:Nano Banana Pro (Gemini 3 Pro Image) 批量生成,卡比风 3D 渲染手游风格

## 部署

`bash scripts/deploy.sh` 本地构建并强推 `gh-pages` 分支 → GitHub Pages。
