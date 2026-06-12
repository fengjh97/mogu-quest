// ============================================================
// 计算引擎 · 从 cutting-protocol 原样移植,逻辑零改动
// ============================================================

// ============ 食材营养数据 (每基础单位) ============
export const FOODS = {
  beef:    { p: 0.19,  c: 0,    f: 0.09,  unit: 'g',   label: '牛肉切り落とし(生)' },
  pasta:   { p: 0.12,  c: 0.71, f: 0.015, unit: 'g',   label: '干意面' },
  sauce:   { p: 0.9,   c: 1.5,  f: 10,    unit: '包',  label: 'ペペロンチーノ酱' },
  banana:  { p: 1,     c: 27,   f: 0.25,  unit: '根',  label: '香蕉(中)' },
  nissin:  { p: 6.7,   c: 55,   f: 4.9,   unit: '包',  label: '日清非油炸泡面' },
  pho:     { p: 4,     c: 43,   f: 2,     unit: '包',  label: '越南米粉(60g)' },
  oikos:   { p: 12,    c: 5,    f: 0,     unit: '個',  label: 'オイコス砂糖不使用' },
};

// ============ 训练前食材(用于动态计算)============
export const PRE_ITEMS = {
  chicken: { p: 22, c: 1, f: 2, label: '速食鸡胸', unit: '块' },
  egg:     { p: 6, c: 0.5, f: 5, label: '全蛋', unit: '个' },
  banana:  { p: 1, c: 27, f: 0.25, label: '香蕉', unit: '根' },
};
// ============ 高钾蔬菜/番茄汁(每 200ml;用来对冲晚餐高钠)============
export const DRINKS = {
  tomato: { label: 'カゴメ トマトジュース(無塩)', sub: 'No-salt tomato', kcal: 39, p: 1.8, c: 7.1, k: 600, na: 5,  note: '🥇低卡高钾,糖最低' },
  yasai1: { label: 'カゴメ 野菜一日これ一本',     sub: 'Veg juice 100%', kcal: 75, p: 3.0, c: 14.5, k: 740, na: 80, note: '钾略高+蛋白3g,糖高' },
  itoen:  { label: '伊藤園 1日分の野菜',          sub: 'Veg juice 100%', kcal: 75, p: 1.5, c: 15.0, k: 730, na: 40, note: '钾730,糖偏高' },
  itoenK: { label: '伊藤園 栄養強化型',           sub: 'Fortified',      kcal: 72, p: 1.5, c: 13.0, k: 646, na: 5,  note: '铁/VC强化,纤维多' },
};

export const DEFAULT_TARGETS = { p: 140, c: 225, f: 60, kcal: 2000 };
export const DEFAULT_TDEE = 2900;

// ============ 午餐设计 · 蛋白源 ============
export const LUNCH_PROTEINS = {
  chicken: {
    label: '速食小鸡胸',
    sub: 'READY-EAT CHICKEN',
    tag: 'POULTRY · LEAN',
    p: 0.22, c: 0.01, f: 0.02,
    perPiece: 100,
    pieceUnit: '块',
    pieceUnitEn: 'PCS',
    note: '低脂高蛋白 · 最经济',
  },
  salmon: {
    label: '三文鱼(空气炸锅)',
    sub: 'AIR-FRIED SALMON',
    tag: 'FISH · OMEGA-3',
    p: 0.20, c: 0, f: 0.13,
    perPiece: null,
    pieceUnit: 'g',
    pieceUnitEn: 'GRAM',
    note: '高脂高 Ω-3 · 饱和脂低',
  },
  beef: {
    label: '牛肉 切り落とし(水煮)',
    sub: 'BOILED BEEF',
    tag: 'RED MEAT · IRON',
    p: 0.19, c: 0, f: 0.09,
    perPiece: null,
    pieceUnit: 'g',
    pieceUnitEn: 'GRAM',
    note: '高铁高锌 · 中等脂肪',
  },
  oikos: {
    label: 'オイコス(高蛋白酸奶)',
    sub: 'OIKOS HI-PROTEIN',
    tag: 'DAIRY · HI-PROTEIN',
    p: 0.106, c: 0.044, f: 0,
    perPiece: 113,
    pieceUnit: '個',
    pieceUnitEn: 'PCS',
    note: '高蛋白零脂 · 当主蛋白',
  },
};

// ============ 午餐设计 · 碳水源 ============
export const LUNCH_CARBS = {
  rice: {
    label: '米饭(熟)',
    sub: 'COOKED RICE',
    p: 0.026, c: 0.28, f: 0.003,
    isDiscrete: false,
  },
  pho: {
    label: '越南米粉(60g 包)',
    sub: 'VIETNAMESE PHO PACK',
    p: 4, c: 43, f: 2,
    perPack: 60,
    isDiscrete: true,
  },
  pasta: {
    label: '干意面',
    sub: 'DRY PASTA',
    p: 0.12, c: 0.71, f: 0.015,
    isDiscrete: false,
  },
  sweet: {
    label: '烤红薯(熟)',
    sub: 'ROASTED SWEET POTATO',
    p: 0.02, c: 0.20, f: 0.001,
    isDiscrete: false,
  },
  nissin: {
    label: '日清非油炸面',
    sub: 'NISSIN NON-FRIED',
    p: 6.7, c: 55, f: 4.9,
    perPack: 88,
    isDiscrete: true,
  },
};

export function designLunch(targetKcal, proteinKey, carbKey) {
  const prot = LUNCH_PROTEINS[proteinKey];
  const carb = LUNCH_CARBS[carbKey];

  // 目标蛋白:中午约占全天蛋白的 35-40%,根据热量动态调整
  // 800 kcal → 约 60 g 蛋白; 600 → 45 g; 1000 → 75 g
  const targetP = Math.max(30, targetKcal * 0.30 / 4);

  // 蛋白源克数
  let protGrams = targetP / prot.p;
  if (prot.perPiece) {
    protGrams = Math.max(prot.perPiece, Math.round(protGrams / prot.perPiece) * prot.perPiece);
  } else {
    protGrams = Math.max(50, Math.round(protGrams / 10) * 10);
  }
  const protP = protGrams * prot.p;
  const protC = protGrams * prot.c;
  const protF = protGrams * prot.f;
  const protKcal = protP * 4 + protC * 4 + protF * 9;

  // 碳水源:剩余 kcal
  const remainingKcal = Math.max(0, targetKcal - protKcal);
  let carbGrams = 0, carbPacks = 0;
  let carbP = 0, carbC = 0, carbF = 0;

  if (carb.isDiscrete) {
    const kcalPerPack = carb.p * 4 + carb.c * 4 + carb.f * 9;
    carbPacks = Math.max(0, Math.round(remainingKcal / kcalPerPack));
    carbGrams = carbPacks * carb.perPack;
    carbP = carbPacks * carb.p;
    carbC = carbPacks * carb.c;
    carbF = carbPacks * carb.f;
  } else {
    const kcalPerG = carb.p * 4 + carb.c * 4 + carb.f * 9;
    if (kcalPerG > 0) {
      carbGrams = Math.max(0, Math.round((remainingKcal / kcalPerG) / 10) * 10);
    }
    carbP = carbGrams * carb.p;
    carbC = carbGrams * carb.c;
    carbF = carbGrams * carb.f;
  }

  const total = {
    p: protP + carbP,
    c: protC + carbC,
    f: protF + carbF,
  };
  total.kcal = total.p * 4 + total.c * 4 + total.f * 9;

  return {
    protein: { key: proteinKey, grams: protGrams, ...prot },
    carb: { key: carbKey, grams: carbGrams, packs: carbPacks, ...carb },
    total,
  };
}

// ============ 四种主食方案 ============
export const PLANS = {
  pasta: {
    name: '意面 + 酱',
    tagline: 'PASTA · SAUCE',
    desc: '慢糖配脂肪,饱腹最强 · 推荐力量训练日',
  },
  nissin: {
    name: '日清 × N',
    tagline: 'NISSIN',
    desc: '汤面清爽 · 推荐有氧日或想吃面',
  },
  pho: {
    name: '越南米粉 × N',
    tagline: 'PHO',
    desc: '低脂米粉清淡 · 嘴想换口味',
  },
  bifun: {
    name: '纯干米粉',
    tagline: 'RICE VERMICELLI · PLAIN',
    desc: '不加任何料 · 纯碳水几乎零脂 · 按克算',
  },
};

export function estimateLunchMacros(kcal) {
  return {
    p: (kcal * 0.31) / 4,
    c: (kcal * 0.49) / 4,
    f: (kcal * 0.20) / 9,
    kcal,
  };
}

// 晚餐蛋白源。p/f/c = 每"单位"的宏量;step=取整步长;
//   牛肉/虾仁 按克(step 10g),鸡胸按整块(step 1 块,每块≈100g/22P/2F/1C)
// lean=true 的蛋白几乎不带脂肪 → 不靠"多加肉"补脂,改为酱放宽到 2 包
export const DINNER_PROTEINS = {
  beef:    { label: '牛肉 切り落とし(生)', sub: 'Beef · raw wt',        tag: 'RED MEAT',      p: 0.19,         c: 0, step: 10, unitEN: 'GRAM', logUnit: 'g', lean: false, logName: '牛肉',   note: '带脂肪 · 可自动补脂' },
  chicken: { label: '速食鸡胸(整块)',     sub: 'Ready-eat · per pack', tag: 'POULTRY · LEAN', p: 22,   f: 2,    c: 1, step: 1,  unitEN: '块',   logUnit: '块', lean: true,  logName: '鸡胸',   note: '每块≈100g/22g蛋白 · 按整块算' },
  duck:     { label: '合鸭胸(去皮)', sub: 'Skinless · 1份≈100g', tag: 'DUCK · 去皮', p: 21, f: 6,  c: 0.5, step: 1, unitEN: '份', logUnit: '份', lean: false, maxUnits: 4, logName: '合鸭(去皮)', note: '1份≈100g · P21/F6/140kcal · 瘦版' },
  duckskin: { label: '合鸭胸(带皮)', sub: 'With skin · 1份≈100g', tag: 'DUCK · 带皮', p: 14, f: 29, c: 0.1, step: 1, unitEN: '份', logUnit: '份', lean: false, maxUnits: 3, logName: '合鸭(带皮)', note: '1份≈100g · P14/F29/304kcal · 肥版' },
  kfc:     { label: 'KFC オリジナルチキン', sub: 'KFC Original · per piece', tag: 'KFC · FAT+PRO', p: 18, f: 14, c: 8, step: 1, unitEN: '块', logUnit: '块', lean: false, logName: 'KFC鸡', note: '1块≈237kcal/P18·F14·C8 · 含盐1.7g/块' },
};

// 脂肪来源(可多选;脂肪缺口在所选来源之间均分,各自取整 + 封顶)
export const FAT_SOURCES = {
  egg_fried:  { label: '煎蛋',          sub: 'Pan-fried egg',    tag: 'EGG',   f: 7,   p: 6,   c: 0.4, step: 1, unitEN: '個',     logUnit: '個',   logName: '煎蛋',   max: 6 },
  egg_boiled: { label: '全蛋(水煮)',    sub: 'Boiled egg',       tag: 'EGG',   f: 5,   p: 6,   c: 0.5, step: 1, unitEN: '個',     logUnit: '個',   logName: '全蛋',   max: 8 },
  sauce:      { label: 'ペペロン酱',     sub: 'Garlic-oil sauce', tag: 'SAUCE', f: 10,  p: 0.9, c: 1.5, step: 1, unitEN: '包',     logUnit: '包',   logName: '酱',     max: 2 },
  olive:      { label: 'オリーブオイル', sub: 'Olive oil tsp',    tag: 'OIL',   f: 4.5, p: 0,   c: 0,   step: 1, unitEN: '小さじ', logUnit: '小さじ', logName: '橄榄油', max: 6 },
  nuts:       { label: '素焼きナッツ',   sub: 'Mixed nuts 10g',   tag: 'NUTS',  f: 5,   p: 2,   c: 2,   step: 1, unitEN: '×10g',  logUnit: '×10g', logName: '坚果',   max: 5 },
  avocado:    { label: 'アボカド',       sub: 'Avocado half',     tag: 'FRUIT', f: 15,  p: 1,   c: 4,   step: 1, unitEN: '半',     logUnit: '半',   logName: '牛油果', max: 2 },
};

// ============ 放纵餐(祭典:日本暴食套餐 · 不算赤字)============
export const CHEAT_PLACES = [
  // —— バーガー ——
  { id: 'mcd', name: 'マクドナルド', en: "McDonald's", emoji: '🍔', items: [
    { name: 'ビッグマック', kcal: 525 }, { name: 'ダブチ', kcal: 457 }, { name: 'てりやき', kcal: 478 }, { name: 'えびフィレオ', kcal: 393 }, { name: 'ポテトL', kcal: 517 }, { name: 'ナゲット15', kcal: 786 }, { name: '倍ビッグマック', kcal: 723 }, { name: 'トリチ', kcal: 657 }, { name: '倍てりやき', kcal: 731 }, { name: '倍チキンフィレオ', kcal: 725 }, { name: '倍えびフィレオ', kcal: 582 }, { name: 'マックフルーリー', kcal: 233 }, { name: '三角チョコパイ黒', kcal: 324 }, { name: 'ホットアップルパイ', kcal: 211 }, { name: 'ソフトツイスト', kcal: 146 }, { name: 'シェイクM', kcal: 367 } ] },
  { id: 'mos', name: 'モスバーガー', en: 'MOS Burger', emoji: '🍔', items: [
    { name: 'モスバーガー', kcal: 373 }, { name: 'モスチーズ', kcal: 401 }, { name: 'テリヤキ', kcal: 384 }, { name: 'スパイシーモス', kcal: 372 }, { name: 'とびきりハンバーグ', kcal: 485 }, { name: 'モスチキン', kcal: 269 }, { name: 'オニポテ', kcal: 420 }, { name: 'シェイクL', kcal: 290 } ] },
  { id: 'lotteria', name: 'ロッテリア', en: 'Lotteria', emoji: '🧀', items: [
    { name: '絶品チーズ', kcal: 450 }, { name: 'ベーコンチーズ', kcal: 519 }, { name: 'エビバーガー', kcal: 486 }, { name: 'リブサンド', kcal: 520 }, { name: 'ポテトL', kcal: 459 }, { name: 'ふるポテ', kcal: 357 }, { name: 'チーズダッカルビ', kcal: 480 }, { name: 'シェーキ', kcal: 280 } ] },
  { id: 'bk', name: 'バーガーキング', en: 'Burger King', emoji: '👑', items: [
    { name: 'ワッパー', kcal: 667 }, { name: 'ワッパーチーズ', kcal: 745 }, { name: 'ダブルワッパー', kcal: 900 }, { name: 'ベーコンワッパー', kcal: 1017 }, { name: 'ポテトL', kcal: 438 }, { name: 'オニオンリング', kcal: 410 }, { name: 'ナゲット9', kcal: 420 }, { name: 'シェイクM', kcal: 360 } ] },
  { id: 'freshness', name: 'フレッシュネス', en: 'Freshness', emoji: '🥑', items: [
    { name: 'クラシック', kcal: 429 }, { name: 'アボカドバーガー', kcal: 650 }, { name: 'アボカドチーズ', kcal: 721 }, { name: 'ベーコンエッグ', kcal: 540 }, { name: 'スパムバーガー', kcal: 480 }, { name: 'ポテトL', kcal: 346 }, { name: 'オニオンリング', kcal: 300 } ] },
  { id: 'kfc', name: 'ケンタッキー', en: 'KFC', emoji: '🍗', items: [
    { name: 'オリジナルチキン', kcal: 237 }, { name: 'ポテトL', kcal: 420 }, { name: 'ビスケット', kcal: 200 }, { name: 'カーネルクリスピー', kcal: 130 }, { name: 'ナゲット5', kcal: 230 }, { name: 'チキンフィレサンド', kcal: 415 } ] },
  // —— 牛丼・丼・カツ ——
  { id: 'yoshinoya', name: '吉野家', en: 'Yoshinoya', emoji: '🍚', items: [
    { name: '牛丼 並', kcal: 635 }, { name: '牛丼 大盛', kcal: 863 }, { name: '牛丼 特盛', kcal: 1030 }, { name: '牛丼 超特盛', kcal: 1169 }, { name: 'チーズ牛丼 並', kcal: 796 }, { name: '牛カルビ丼', kcal: 850 }, { name: 'から揚げ3個', kcal: 300 } ] },
  { id: 'sukiya', name: 'すき家', en: 'Sukiya', emoji: '🐄', items: [
    { name: '牛丼 並', kcal: 733 }, { name: '牛丼 特盛', kcal: 1130 }, { name: '牛丼 メガ', kcal: 1458 }, { name: '3種チーズ牛丼', kcal: 908 }, { name: 'キムチ牛丼 並', kcal: 759 }, { name: 'ねぎ玉牛丼 並', kcal: 858 }, { name: '牛カルビ丼', kcal: 807 } ] },
  { id: 'matsuya', name: '松屋', en: 'Matsuya', emoji: '🍛', items: [
    { name: '牛めし 並', kcal: 687 }, { name: '牛めし 大盛', kcal: 887 }, { name: '牛めし 特盛', kcal: 1237 }, { name: 'オリジナルカレー', kcal: 897 }, { name: 'ビーフカレー', kcal: 1015 }, { name: '豚バラ生姜焼定食', kcal: 955 }, { name: 'ロースカツ定食', kcal: 1018 } ] },
  { id: 'katsuya', name: 'かつや', en: 'Katsuya', emoji: '🍖', items: [
    { name: 'カツ丼 竹', kcal: 1338 }, { name: 'カツ丼 松', kcal: 1905 }, { name: 'ソースカツ丼', kcal: 1149 }, { name: 'カツカレー 竹', kcal: 1568 }, { name: 'ロースカツ定食', kcal: 1415 }, { name: 'メンチカツ単品', kcal: 310 } ] },
  { id: 'tenya', name: 'てんや', en: 'Tenya', emoji: '🍤', items: [
    { name: '天丼', kcal: 734 }, { name: '天丼 大盛', kcal: 965 }, { name: '上天丼', kcal: 714 }, { name: '特上天丼', kcal: 805 }, { name: 'オールスター天丼', kcal: 889 }, { name: '海老天丼', kcal: 683 } ] },
  { id: 'coco', name: 'CoCo壱番屋', en: 'CoCo Ichi', emoji: '🍛', items: [
    { name: 'ポークカレー(200g)', kcal: 545 }, { name: 'ポークカレー(300g)', kcal: 701 }, { name: 'ポークカレー(400g)', kcal: 857 }, { name: 'ポークカレー(500g)', kcal: 1013 }, { name: 'ハヤシライス', kcal: 845 }, { name: '+ロースカツ', kcal: 415 }, { name: '+手仕込とんかつ', kcal: 571 }, { name: '+手仕込チキンカツ', kcal: 414 }, { name: '+ハンバーグ2個', kcal: 224 }, { name: '+メンチカツ', kcal: 346 }, { name: '+プチエビフライ', kcal: 88 }, { name: '+イカフライ', kcal: 138 }, { name: '+カニクリコロ2個', kcal: 384 }, { name: '+ソーセージ4本', kcal: 279 }, { name: '+チーズ', kcal: 195 }, { name: '+豚しゃぶ', kcal: 351 }, { name: '+なす6個', kcal: 171 }, { name: '+納豆', kcal: 86 }, { name: '+半熟タマゴ', kcal: 67 }, { name: '+ほうれん草', kcal: 11 } ] },
  // —— 回転寿司 ——
  { id: 'sushiro', name: 'スシロー', en: 'Sushiro', emoji: '🍣', items: [
    { name: 'まぐろ(1皿)', kcal: 78 }, { name: 'サーモン(1皿)', kcal: 95 }, { name: 'はまち(1皿)', kcal: 73 }, { name: 'えび(1皿)', kcal: 73 }, { name: 'うなぎ(1皿)', kcal: 103 }, { name: 'いくら(1皿)', kcal: 118 }, { name: 'ハンバーグ(1皿)', kcal: 137 }, { name: '茶碗蒸し', kcal: 86 }, { name: 'ポテト', kcal: 189 } ] },
  { id: 'kura', name: 'くら寿司', en: 'Kura', emoji: '🍣', items: [
    { name: 'まぐろ(1皿)', kcal: 75 }, { name: 'サーモン(1皿)', kcal: 94 }, { name: 'はまち(1皿)', kcal: 80 }, { name: 'えび(1皿)', kcal: 68 }, { name: 'いくら(1皿)', kcal: 110 }, { name: 'うなぎ(1皿)', kcal: 105 }, { name: '茶碗蒸し', kcal: 90 }, { name: '魚介らーめん', kcal: 330 }, { name: 'シャリカレー', kcal: 420 } ] },
  { id: 'hama', name: 'はま寿司', en: 'Hama', emoji: '🍣', items: [
    { name: 'まぐろ(1皿)', kcal: 83 }, { name: 'サーモン(1皿)', kcal: 104 }, { name: 'はまち(1皿)', kcal: 85 }, { name: 'えび(1皿)', kcal: 70 }, { name: 'いくら(1皿)', kcal: 105 }, { name: 'うなぎ(1皿)', kcal: 108 }, { name: '茶碗蒸し', kcal: 87 }, { name: 'えび天ロール', kcal: 192 }, { name: 'ラーメン', kcal: 340 } ] },
  // —— ラーメン・中華・麺 ——
  { id: 'tenka', name: '天下一品', en: 'Tenkaippin', emoji: '🍜', items: [
    { name: 'こってりラーメン', kcal: 949 }, { name: 'あっさり', kcal: 490 }, { name: 'こってりMAX', kcal: 1050 }, { name: '半チャーハン', kcal: 450 }, { name: 'チャーハン', kcal: 720 }, { name: '唐揚げ', kcal: 380 }, { name: '餃子', kcal: 290 }, { name: 'こってり替玉', kcal: 280 } ] },
  { id: 'ichiran', name: '一蘭', en: 'Ichiran', emoji: '🍜', items: [
    { name: 'とんこつラーメン', kcal: 525 }, { name: '替え玉', kcal: 236 }, { name: '釜だれとんこつ', kcal: 560 }, { name: 'チャーシュー入', kcal: 690 }, { name: '半熟塩ゆで卵', kcal: 90 }, { name: 'ラーメン+替え玉', kcal: 761 } ] },
  { id: 'jiro', name: 'ラーメン二郎', en: 'Jiro', emoji: '🍜', items: [
    { name: '小ラーメン', kcal: 1400 }, { name: '大ラーメン', kcal: 2000 }, { name: 'ぶたマシ', kcal: 400 }, { name: 'ニンニクアブラ', kcal: 150 } ] },
  { id: 'iekei', name: '家系ラーメン', en: 'Iekei', emoji: '🍜', items: [
    { name: 'ラーメン(並)', kcal: 900 }, { name: 'ライス', kcal: 250 }, { name: '味玉', kcal: 80 }, { name: 'のり', kcal: 30 }, { name: 'ライスおかわり', kcal: 250 } ] },
  { id: 'ohsho', name: '餃子の王将', en: 'Ohsho', emoji: '🥟', items: [
    { name: '餃子(6個)', kcal: 346 }, { name: '炒飯', kcal: 631 }, { name: '天津飯', kcal: 796 }, { name: '唐揚げ', kcal: 739 }, { name: '王将ラーメン', kcal: 597 }, { name: 'ソース焼そば', kcal: 387 }, { name: '天津炒飯', kcal: 858 } ] },
  { id: 'marugame', name: '丸亀製麺', en: 'Marugame', emoji: '🍢', items: [
    { name: '釜揚げ 並', kcal: 338 }, { name: '釜揚げ 大', kcal: 501 }, { name: '釜揚げ 得', kcal: 663 }, { name: '釜玉 並', kcal: 381 }, { name: '釜玉 大', kcal: 525 }, { name: '釜玉 得', kcal: 669 }, { name: 'ぶっかけ冷 並', kcal: 305 }, { name: 'ぶっかけ温 並', kcal: 301 }, { name: 'ぶっかけ 大', kcal: 445 }, { name: 'ぶっかけ 得', kcal: 588 }, { name: 'かけ 並', kcal: 299 }, { name: 'かけ 大', kcal: 445 }, { name: '釜玉明太 並', kcal: 399 }, { name: 'おろし醤油 並', kcal: 301 }, { name: 'かしわ天', kcal: 143 }, { name: 'えび天', kcal: 110 }, { name: 'いか天', kcal: 136 }, { name: 'ちくわ天', kcal: 164 }, { name: '野菜かき揚げ', kcal: 667 }, { name: '半熟卵天', kcal: 119 }, { name: 'いなり', kcal: 156 }, { name: 'おにぎり', kcal: 154 } ] },
  { id: 'ringerhut', name: 'リンガーハット', en: 'Ringer Hut', emoji: '🥬', items: [
    { name: '長崎ちゃんぽん', kcal: 604 }, { name: '野菜たっぷり', kcal: 762 }, { name: '皿うどん', kcal: 708 }, { name: '麺2倍', kcal: 830 }, { name: 'ぎょうざ5個', kcal: 210 }, { name: 'チャーハン', kcal: 560 }, { name: 'とり唐揚げ', kcal: 320 } ] },
  // —— ピザ・ファミレス ——
  { id: 'domino', name: 'ドミノ・ピザ', en: "Domino's", emoji: '🍕', items: [
    { name: 'マルゲリータ(1切)', kcal: 118 }, { name: 'ガーリック(1切)', kcal: 175 }, { name: 'クアトロ(1切)', kcal: 160 }, { name: 'ペパロニ(1切)', kcal: 150 }, { name: 'M丸ごと', kcal: 944 }, { name: 'ポテトS', kcal: 273 }, { name: 'ナゲット5', kcal: 292 } ] },
  { id: 'pizzahut', name: 'ピザハット', en: 'Pizza Hut', emoji: '🍕', items: [
    { name: 'マルゲリータ(1切)', kcal: 140 }, { name: 'ペパロニ(1切)', kcal: 160 }, { name: 'てりやき(1切)', kcal: 155 }, { name: 'クアトロ(1切)', kcal: 165 }, { name: 'M丸ごと', kcal: 1120 }, { name: 'フライポテト', kcal: 185 }, { name: 'プレミアムチキン', kcal: 160 } ] },
  { id: 'saizeriya', name: 'サイゼリヤ', en: 'Saizeriya', emoji: '🍝', items: [
    { name: 'ミラノ風ドリア', kcal: 521 }, { name: 'ハンバーグ', kcal: 582 }, { name: 'ペペロンチーノ', kcal: 300 }, { name: 'マルゲリータ', kcal: 557 }, { name: '辛味チキン', kcal: 295 }, { name: 'エスカルゴ', kcal: 220 }, { name: 'ミートソース', kcal: 600 } ] },
  { id: 'gusto', name: 'ガスト', en: 'Gusto', emoji: '🍴', items: [
    { name: 'チーズINハンバーグ', kcal: 739 }, { name: '山盛りポテト', kcal: 731 }, { name: 'からあげ4個', kcal: 480 }, { name: 'マルゲリータ', kcal: 620 }, { name: '若鶏のグリル', kcal: 628 }, { name: 'ミラノ風ドリア', kcal: 520 }, { name: 'たらこパスタ', kcal: 640 }, { name: 'オムライス', kcal: 700 } ] },
  // —— カフェ・スイーツ ——
  { id: 'sbux', name: 'スターバックス', en: 'Starbucks', emoji: '☕', items: [
    { name: 'フラペチーノV', kcal: 560 }, { name: 'キャラメルフラペ', kcal: 380 }, { name: 'スコーン', kcal: 420 }, { name: 'チーズケーキ', kcal: 380 } ] },
  { id: 'misdo', name: 'ミスタードーナツ', en: 'Mister Donut', emoji: '🍩', items: [
    { name: 'ポンデリング', kcal: 219 }, { name: 'オールドファッション', kcal: 293 }, { name: 'フレンチクルーラー', kcal: 156 }, { name: 'エンゼルクリーム', kcal: 201 }, { name: 'チョコファッション', kcal: 330 }, { name: 'ハニーディップ', kcal: 201 }, { name: 'ゴールデンチョコ', kcal: 253 } ] },
  { id: 'krispy', name: 'クリスピークリーム', en: 'Krispy Kreme', emoji: '🍩', items: [
    { name: 'オリジナルグレーズド', kcal: 213 }, { name: 'チョコスプリンクル', kcal: 287 }, { name: 'カスタード', kcal: 271 }, { name: 'チョコカスタード', kcal: 291 }, { name: 'ストロベリー', kcal: 252 }, { name: 'オールドファッション', kcal: 340 }, { name: 'クッキー&クリーム', kcal: 332 } ] },
  { id: 'ice', name: 'アイス', en: 'Ice Cream', emoji: '🍦', items: [
    { name: 'ハーゲンダッツ バニラ', kcal: 244 }, { name: 'ハーゲンダッツ 抹茶', kcal: 227 }, { name: '爽 バニラ', kcal: 230 }, { name: 'パルム', kcal: 225 }, { name: 'ジャイアントコーン', kcal: 255 }, { name: 'MOW', kcal: 225 }, { name: 'ピノ1箱', kcal: 186 } ] },
  { id: 'konbini', name: 'コンビニ菓子', en: 'Konbini', emoji: '🍮', items: [
    { name: 'シュークリーム', kcal: 210 }, { name: 'プリン', kcal: 150 }, { name: 'ポテチ1袋', kcal: 336 }, { name: '板チョコ1枚', kcal: 279 }, { name: 'メロンパン', kcal: 380 }, { name: 'あんまん', kcal: 270 }, { name: '肉まん', kcal: 250 }, { name: 'どら焼き', kcal: 240 } ] },
  // —— 酒 ——
  { id: 'sake', name: '酒・おつまみ', en: 'Drinks', emoji: '🍺', items: [
    { name: 'ビール350ml', kcal: 140 }, { name: 'ビール500ml', kcal: 200 }, { name: 'ハイボール缶', kcal: 160 }, { name: 'チューハイ350', kcal: 179 }, { name: '日本酒1合', kcal: 193 }, { name: 'ワイングラス', kcal: 80 }, { name: '唐揚げ3個', kcal: 280 }, { name: 'フライドポテト', kcal: 300 }, { name: '枝豆', kcal: 80 } ] },
];

export function calculate(lunchKcalIn, planKey, lunchOverride, beefFatIn = 9, preWorkout = { p: 22, c: 1, f: 2, kcal: 110 }, oikosIn = 1, dinnerProteinsIn = ['beef'], targetsIn = DEFAULT_TARGETS, fatSourcesIn = ['sauce', 'egg_fried']) {
  // 安全网:用局部常量净化输入(不改写参数本身,避免 iOS 只读报错)
  const lunchKcal = Number.isFinite(lunchKcalIn) ? Math.max(0, Math.min(5000, lunchKcalIn)) : 0;
  const beefFatPer100g = Number.isFinite(beefFatIn) ? Math.max(0, Math.min(40, beefFatIn)) : 9;
  const oikosCount = Number.isFinite(oikosIn) ? Math.max(0, Math.min(10, oikosIn)) : 0;
  const _ks = (Array.isArray(dinnerProteinsIn) ? dinnerProteinsIn : [dinnerProteinsIn]).filter((k) => DINNER_PROTEINS[k]);
  const keys = _ks.length ? _ks : ['beef'];

  // 目标(可由用户修改):净化兜底,防 NaN
  const TARGETS = {
    p: Number.isFinite(targetsIn?.p) ? Math.max(0, Math.min(500, targetsIn.p)) : DEFAULT_TARGETS.p,
    c: Number.isFinite(targetsIn?.c) ? Math.max(0, Math.min(800, targetsIn.c)) : DEFAULT_TARGETS.c,
    f: Number.isFinite(targetsIn?.f) ? Math.max(0, Math.min(300, targetsIn.f)) : DEFAULT_TARGETS.f,
    kcal: Number.isFinite(targetsIn?.kcal) ? Math.max(0, Math.min(8000, targetsIn.kcal)) : DEFAULT_TARGETS.kcal,
  };

  const lunch = lunchOverride
    ? { ...lunchOverride }
    : estimateLunchMacros(lunchKcal);
  if (!lunch.kcal) {
    lunch.kcal = lunch.p * 4 + lunch.c * 4 + lunch.f * 9;
  }

  const beefFatCooked = beefFatPer100g * 0.80 / 100; // 水煮保留 80%

  // 每种蛋白的每单位宏量(牛肉/虾仁 per g;鸡胸/煎蛋 per 個)
  const un = (k) => { const d = DINNER_PROTEINS[k]; return { p: d.p, fat: k === 'beef' ? beefFatCooked : (d.f || 0), c: d.c || 0, step: d.step, max: d.maxUnits || Infinity, label: d.label, sub: d.sub, logName: d.logName, logUnit: d.logUnit, unitEN: d.unitEN }; };

  // Oikos 固定项宏量
  const oikosP = oikosCount * 12;
  const oikosC = oikosCount * 5;

  // ===== 已吃掉(午餐 + 训练前/加餐/Oikos 已并入 preWorkout)=====
  const eatenP = lunch.p + preWorkout.p;
  const eatenF = lunch.f + preWorkout.f;
  const eatenKcal = lunch.kcal + preWorkout.kcal;

  const mainKeys = keys;  // 蛋白主源(牛肉/虾仁/鸡胸);脂肪由 fatSources 单独补

  // ===== 1. 蛋白:主源只补到下限(默认120,够了就行,不强行冲目标),多选则均分 =====
  const protFloor = Math.min(120, TARGETS.p);
  const proteinNeed = Math.max(0, protFloor - eatenP);
  const portions = {};
  mainKeys.forEach((k) => {
    const u = un(k);
    let units = Math.round((proteinNeed / mainKeys.length) / u.p / u.step) * u.step;
    portions[k] = Math.max(0, Math.min(units, u.max));
  });
  if (proteinNeed > 0 && mainKeys.length && mainKeys.every((k) => !portions[k])) portions[mainKeys[0]] = un(mainKeys[0]).step;
  const mP = () => mainKeys.reduce((s2, k) => s2 + portions[k] * un(k).p, 0);
  const mF = () => mainKeys.reduce((s2, k) => s2 + portions[k] * un(k).fat, 0);
  const mC = () => mainKeys.reduce((s2, k) => s2 + portions[k] * un(k).c, 0);

  // ===== 2. 脂肪:在所选脂肪来源之间均分脂肪缺口(各自取整 + 封顶)=====
  const fatKeys = (Array.isArray(fatSourcesIn) ? fatSourcesIn : [fatSourcesIn]).filter((k) => FAT_SOURCES[k]);
  const fatGapTotal = Math.max(0, TARGETS.f - (eatenF + mF()));
  const fatPortions = {};
  fatKeys.forEach((k) => {
    const fsx = FAT_SOURCES[k];
    const units = Math.round((fatGapTotal / fatKeys.length) / fsx.f / fsx.step) * fsx.step;
    fatPortions[k] = Math.max(0, Math.min(units, fsx.max));
  });
  const fatMacro = () => fatKeys.reduce((a, k) => { const fsx = FAT_SOURCES[k]; const u = fatPortions[k] || 0; return { p: a.p + u * fsx.p, c: a.c + u * fsx.c, f: a.f + u * fsx.f }; }, { p: 0, c: 0, f: 0 });

  // ===== 3. 碳水:把剩余热量预算全部填进主食(碳水可略超,守目标 kcal 上限)=====
  const protKcal = () => mP() * 4 + mC() * 4 + mF() * 9;
  const fatKcal = () => { const m = fatMacro(); return m.p * 4 + m.c * 4 + m.f * 9; };
  let pasta = 0, nissin = 0, pho = 0, bifun = 0, carbFoodP = 0, carbFoodC = 0, carbFoodF = 0;
  const setCarb = (budget) => {
    if (planKey === 'pasta') { pasta = Math.max(0, Math.round(budget / 3.55 / 10) * 10); carbFoodP = pasta * 0.12; carbFoodC = pasta * 0.71; carbFoodF = pasta * 0.015; }
    else if (planKey === 'nissin') { nissin = Math.max(0, Math.round(budget / 291)); carbFoodP = nissin * 6.7; carbFoodC = nissin * 55; carbFoodF = nissin * 4.9; }
    else if (planKey === 'pho') { pho = Math.max(0, Math.round(budget / 210)); carbFoodP = pho * 4; carbFoodC = pho * 43; carbFoodF = pho * 2; }
    else if (planKey === 'bifun') { bifun = Math.max(0, Math.round(budget / 3.45 / 10) * 10); carbFoodP = bifun * 0.06; carbFoodC = bifun * 0.79; carbFoodF = bifun * 0.005; }
  };
  setCarb(Math.max(0, TARGETS.kcal - eatenKcal - protKcal() - fatKcal()));

  // 守上限:超了先缩碳水 → 再砍脂肪来源(kcal最大的一份)→ 最后兜底缩主蛋白
  const dayKcal = () => eatenKcal + protKcal() + fatKcal() + (carbFoodP * 4 + carbFoodC * 4 + carbFoodF * 9);
  let guard = 0;
  while (dayKcal() > TARGETS.kcal + 5 && guard < 200) {
    guard += 1;
    if (planKey === 'pasta' && pasta > 0) { pasta = Math.max(0, pasta - 10); carbFoodP = pasta * 0.12; carbFoodC = pasta * 0.71; carbFoodF = pasta * 0.015; }
    else if (planKey === 'nissin' && nissin > 0) { nissin -= 1; carbFoodP = nissin * 6.7; carbFoodC = nissin * 55; carbFoodF = nissin * 4.9; }
    else if (planKey === 'pho' && pho > 0) { pho -= 1; carbFoodP = pho * 4; carbFoodC = pho * 43; carbFoodF = pho * 2; }
    else if (planKey === 'bifun' && bifun > 0) { bifun = Math.max(0, bifun - 10); carbFoodP = bifun * 0.06; carbFoodC = bifun * 0.79; carbFoodF = bifun * 0.005; }
    else {
      let bk = null, bv = -1;
      fatKeys.forEach((k) => { if (fatPortions[k] > 0) { const fsx = FAT_SOURCES[k]; const kc = (fsx.p * 4 + fsx.c * 4 + fsx.f * 9) * fsx.step; if (kc > bv) { bv = kc; bk = k; } } });
      if (bk) { fatPortions[bk] -= FAT_SOURCES[bk].step; continue; }
      let mk = null, mv = -1;
      mainKeys.forEach((k) => { if (portions[k] > 0) { const u = un(k); const kc = (u.p * 4 + u.c * 4 + u.fat * 9) * u.step; if (kc > mv) { mv = kc; mk = k; } } });
      if (!mk) break; portions[mk] -= un(mk).step;
    }
  }

  // ===== 4. 组装:主蛋白 + 脂肪来源 都进 proteinList(菜单/明细/JSON 自动渲染)=====
  const proteinList = mainKeys.map((k) => { const u = un(k); return { key: k, units: portions[k] || 0, p: u.p, fat: u.fat, c: u.c, label: u.label, sub: u.sub, logName: u.logName, logUnit: u.logUnit, unitEN: u.unitEN }; }).filter((x) => x.units > 0);
  fatKeys.forEach((k) => { const fsx = FAT_SOURCES[k]; const u = fatPortions[k] || 0; if (u > 0) proteinList.push({ key: 'fat_' + k, units: u, p: fsx.p, fat: fsx.f, c: fsx.c, label: fsx.label, sub: fsx.sub, logName: fsx.logName, logUnit: fsx.logUnit, unitEN: fsx.unitEN }); });
  const plan = { proteins: proteinList, pasta, nissin, pho, bifun, banana: 0, oikos: oikosCount };

  // ===== 5. 实际晚餐宏量 =====
  const fm = proteinList.reduce((a, x) => ({ p: a.p + x.units * x.p, c: a.c + x.units * x.c, f: a.f + x.units * x.fat }), { p: 0, c: 0, f: 0 });
  const dinner = {
    p: fm.p + carbFoodP + oikosP,
    c: fm.c + carbFoodC + oikosC,
    f: fm.f + carbFoodF,
  };
  dinner.kcal = dinner.p * 4 + dinner.c * 4 + dinner.f * 9;

  const total = {
    p: lunch.p + preWorkout.p + dinner.p,
    c: lunch.c + preWorkout.c + dinner.c,
    f: lunch.f + preWorkout.f + dinner.f,
    kcal: lunch.kcal + preWorkout.kcal + dinner.kcal,
  };
  return { plan, lunch, dinner, total, beefFatPer100g, preWorkout, oikosKcal: oikosCount * 71, dinnerProteins: keys, fatSources: fatKeys, proteinList };
}
