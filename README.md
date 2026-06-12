# 🕹️ MoguQuest v2 · 像素小镇版

**吃饭就是战斗!** 16:8 减脂宏量计算器([cutting-protocol](https://github.com/fengjh97/cutting-protocol))的星露谷风像素 RPG 重构。

🎮 **Play**: https://fengjh97.github.io/mogu-quest/

## 玩法

- **🏘️ 像素小镇即菜单**:厨房(白天记录)/武器库(配队)/战斗之门/祭典酒馆/公告板(战报)/杂货店,点建筑勇者走过去进门;买的装饰建筑真的盖到镇上
- **🗡️ 配队 = 核心玩法**:从 16 种食材仓库里自选食材**自己配数量**,裁判实时判定四天王命中(✓/差量/超标)+预测评级;配不出来点「军师推荐」一键填引擎最优解
- **⚔️ 回合制战斗 + QTE**:白天吃的先对怪物预削血,晚上逐食材投掷,QTE 停在金区暴击(XP+5%/次,上限+25%);自动战斗可跳过
- **✨ Buff 经济层**:每种食材带特性(牛肉·铁之力=判定区+30%、鸡胸·精准低脂=暴击+15%…)+ 5 套羁绊(意式套餐/地中海誓约…)+ 蛋白阵容连用 3 天疲劳 -20%(鼓励营养多样性)。**伤害=克数是红线,buff 不碰营养**
- **🏮 祭典系统**:放纵餐预约制,当天免评级保连胜,30+ 家日本连锁店热量库
- **🍅 钠史莱姆支线**:钾≥钠即「钾之盾」镇压盐盐
- **🔍 零食侦察**:拍成分表 → Gemini 识别 → 自动计入白天伤害
- **☁️ 云存档**:localStorage + 私有 GitHub Gist 同步

## 规则

凌晨 4 点切日 · 48h 补登窗口(评级封顶 B) · 评级 S/A/B/C 无失败 · 超标=怪物暴走仍可击破
计算引擎与 cutting-protocol 完全一致,逻辑零改动。

## 开发

```bash
npm install && npm run dev      # 开发
bash scripts/deploy.sh           # 构建并发布 gh-pages
bash scripts/gen_pixel.sh        # 重新生成像素素材(Nano Banana Pro,断点续跑)
```

React 18 · Vite 6 · Tailwind 3 · zustand · framer-motion · Fusion Pixel 中文点阵字体
60 张 16-bit 素材由 Nano Banana Pro 生成,边缘泛洪抠图转透明 PNG。

v1(卡比卡通版)可由 git tag `v1.0` 回滚。
