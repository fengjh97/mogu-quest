// ============================================================
// 游戏内容定义:怪物 / 主角 / 建筑 / 成就 / 评级 / 经济
// ============================================================

// 四天王(每日讨伐对象)+ 支线钠史莱姆
export const MONSTERS = {
  p:    { key: 'p',    name: '普罗汀', species: '蛋白龙',   color: '#FF6F91', img: 'mon-protein', unit: 'g',    flavor: '傲娇的蛋白龙,要喂饱它才肯躺下' },
  c:    { key: 'c',    name: '卡布',   species: '碳水猪',   color: '#FFB84D', img: 'mon-carb',    unit: 'g',    flavor: '憨厚的碳水猪,量大管饱就开心' },
  f:    { key: 'f',    name: '法琪',   species: '脂肪狐',   color: '#F4845F', img: 'mon-fat',     unit: 'g',    flavor: '狡猾的脂肪狐,喂多一点就暴走' },
  kcal: { key: 'kcal', name: '卡洛王', species: '热量魔王', color: '#9B5DE5', img: 'mon-kcal',    unit: 'kcal', flavor: '戴皇冠的热量魔王,总量把关人' },
};
export const MONSTER_KEYS = ['p', 'c', 'f', 'kcal'];

export const SALT_MONSTER = { name: '盐盐', species: '钠史莱姆', color: '#6FC3DF', img: 'mon-salt', flavor: '黏黏的钠史莱姆,用番茄汁的钾之盾镇压它' };

// 主角进化阶段(按等级)
export const HERO_STAGES = [
  { minLevel: 1,  img: 'hero-stage1', title: '见习小勇者' },
  { minLevel: 4,  img: 'hero-stage2', title: '旅途厨士' },
  { minLevel: 8,  img: 'hero-stage3', title: '披风冒险家' },
  { minLevel: 13, img: 'hero-stage4', title: '锅盖骑士' },
  { minLevel: 19, img: 'hero-stage5', title: '黄金主厨英雄' },
  { minLevel: 26, img: 'hero-stage6', title: '传说之星' },
];
export function heroStage(level) {
  let s = HERO_STAGES[0];
  HERO_STAGES.forEach((st) => { if (level >= st.minLevel) s = st; });
  return s;
}

// 等级曲线:升到下一级所需 XP = 120 + (当前级-1)*80
export function levelFromXp(totalXp) {
  let level = 1, rest = Math.max(0, totalXp || 0);
  for (;;) {
    const need = 120 + (level - 1) * 80;
    if (rest < need || level >= 99) return { level, cur: rest, need };
    rest -= need;
    level += 1;
  }
}

// 小岛建筑(金币商店)
export const BUILDINGS = [
  { id: 'sign',     name: '欢迎木牌',   price: 200,   desc: '小岛有名字了!刻着心形的木牌' },
  { id: 'tent',     name: '露营帐篷',   price: 500,   desc: '冒险的起点,粉白条纹小帐篷' },
  { id: 'gym',      name: '小小健身房', price: 1200,  desc: '挂着哑铃招牌,练腿日也不逃' },
  { id: 'bbq',      name: '烤肉摊',     price: 1800,  desc: '滋滋作响的烤肉香,蛋白质补给站' },
  { id: 'supply',   name: '补给小屋',   price: 2500,  desc: '蔬菜满筐的杂货铺,采购清单之家' },
  { id: 'fountain', name: '星星喷泉',   price: 3500,  desc: '泛着星光的喷泉,水分补给的象征' },
  { id: 'sakura',   name: '樱花树',     price: 4500,  desc: '落英缤纷,坚持的日子开出花' },
  { id: 'onsen',    name: '温泉',       price: 6000,  desc: '冒着热气的露天温泉,恢复日专用' },
  { id: 'shrine',   name: '鸡胸神社',   price: 8000,  desc: '红色鸟居,供奉着传说中的蛋白质之神' },
  { id: 'castle',   name: '梦幻城堡',   price: 12000, desc: '星星旗帜飘扬的终极豪宅,岛主的证明' },
];

// 成就(解锁发限定徽章)
export const ACHIEVEMENTS = [
  { id: 'first_clear',     name: '初次讨伐',     emoji: '⚔️', desc: '完成第一天的讨伐' },
  { id: 'first_s',         name: '完美一餐',     emoji: '⭐', desc: '拿到第一个 S 评级' },
  { id: 's_streak3',       name: '三连S',        emoji: '✨', desc: '连续 3 天 S 评级' },
  { id: 'streak7',         name: '七日连胜',     emoji: '🔥', desc: '连胜达到 7 天' },
  { id: 'streak30',        name: '月间霸者',     emoji: '👑', desc: '连胜达到 30 天' },
  { id: 'clears10',        name: '十胜将军',     emoji: '🎖️', desc: '累计 10 天通关' },
  { id: 'clears50',        name: '五十胜传说',   emoji: '🏆', desc: '累计 50 天通关' },
  { id: 'clears100',       name: '百战英雄',     emoji: '💎', desc: '累计 100 天通关' },
  { id: 'first_festival',  name: '祭典初体验',   emoji: '🏮', desc: '第一次举办美食祭典' },
  { id: 'festival_return', name: '庆典后的自律', emoji: '🌅', desc: '祭典次日拿到 A 以上评级' },
  { id: 'rage_clear',      name: '暴走镇压者',   emoji: '🛡️', desc: '有怪物暴走的日子仍完成讨伐' },
  { id: 'salt_guard7',     name: '钾之盾',       emoji: '🍅', desc: '钾≥钠的日子累计 7 天' },
  { id: 'scout1',          name: '零食侦察兵',   emoji: '🔍', desc: '第一次用侦察镜头识别零食' },
  { id: 'level10',         name: '十级勇者',     emoji: '🌟', desc: '达到等级 10' },
  { id: 'all_buildings',   name: '小岛之主',     emoji: '🏝️', desc: '买下全部 10 座建筑' },
];

// ============ 评级:按全天宏量命中度 ============
// 每项宏量:误差≤5% 得 2 分,≤12% 得 1 分;kcal 不超标(≤目标+5)且 ≥85% 得 2 分
export function gradeDay(total, targets) {
  const scoreOf = (v, t, isKcal) => {
    if (!t) return 2;
    if (isKcal) {
      if (v <= t + 5 && v >= t * 0.85) return 2;
      if (v <= t * 1.05 && v >= t * 0.75) return 1;
      return 0;
    }
    const r = Math.abs(v - t) / t;
    if (r <= 0.05) return 2;
    if (r <= 0.12) return 1;
    return 0;
  };
  const parts = {
    p: scoreOf(total.p, targets.p, false),
    c: scoreOf(total.c, targets.c, false),
    f: scoreOf(total.f, targets.f, false),
    kcal: scoreOf(total.kcal, targets.kcal, true),
  };
  const score = parts.p + parts.c + parts.f + parts.kcal;
  const grade = score >= 8 ? 'S' : score >= 6 ? 'A' : score >= 4 ? 'B' : 'C';
  return { grade, score, parts };
}

// 评级 → 奖励
export const GRADE_REWARDS = {
  S: { xp: 240, coins: 300 },
  A: { xp: 160, coins: 200 },
  B: { xp: 100, coins: 120 },
  C: { xp: 60,  coins: 60 },
};
export const FESTIVAL_REWARD = { xp: 80, coins: 60 };
export function streakBonus(streak) {
  const n = Math.min(streak, 10);
  return { xp: n * 10, coins: n * 5 };
}

export const GRADE_STYLE = {
  S: { color: '#E8A23C', label: 'S', praise: '完美讨伐!四天王心服口服' },
  A: { color: '#E96B93', label: 'A', praise: '漂亮!今天的怪物们很满足' },
  B: { color: '#8B5CF6', label: 'B', praise: '通关成功,明天再精准一点' },
  C: { color: '#7A6878', label: 'C', praise: '有点勉强,但坚持就是胜利' },
  F: { color: '#FF8FB1', label: '祭', praise: '祭典之夜,尽情享受!' },
};

// ============ 游戏日界线:凌晨 4 点切日 ============
export function gameDayKey(date = new Date()) {
  const d = new Date(date.getTime() - 4 * 3600 * 1000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}
export function prevDayKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
export function nextDayKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
// 某日是否在补登窗口内(漏掉的昨天还能补,前天就来不及了)
export function canBackfill(dayKey, today = gameDayKey()) {
  return dayKey === prevDayKey(today);
}

// 从 days 记录算「截至 endKey 的连胜」(cleared/festival/backfill 都算打卡)
export function streakUpTo(days, endKey) {
  let n = 0, k = endKey;
  for (;;) {
    const rec = days[k];
    if (!rec || (rec.status !== 'cleared' && rec.status !== 'festival')) break;
    n += 1;
    k = prevDayKey(k);
    if (n > 3650) break;
  }
  return n;
}
// 当前连胜:今天打卡了从今天数,没打卡从昨天数(今天还没结束不算断)
export function currentStreak(days, today = gameDayKey()) {
  const rec = days[today];
  if (rec && (rec.status === 'cleared' || rec.status === 'festival')) return streakUpTo(days, today);
  return streakUpTo(days, prevDayKey(today));
}
