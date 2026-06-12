#!/bin/bash
# MoguQuest 素材批量生成:卡比风 3D 渲染手游风格
# 断点续跑:已存在的文件自动跳过;失败自动重试 3 次
NB="$HOME/projects/ccskill-nanobanana"
PY="$NB/venv/bin/python"
OUT="$HOME/projects/mogu-quest/public/assets"
RAW="$HOME/projects/mogu-quest/scripts/raw"
TMP="$HOME/projects/mogu-quest/scripts/_tmp_out"
LOG="$HOME/projects/mogu-quest/scripts/gen.log"
mkdir -p "$OUT" "$RAW" "$TMP"

# 统一风格基底
STYLE="adorable chibi mascot for a cozy mobile game, Kirby-inspired round squishy body, glossy smooth 3D render, big sparkly eyes, soft pastel palette of cream pink mint and baby blue, soft dreamy studio lighting, centered single character full body, simple soft pale-cream radial gradient background, no text, no watermark, high quality mobile game asset"
ICONSTYLE="cute isometric mobile game building icon, glossy toy-like 3D render, soft pastel colors, sitting on a tiny round grass patch, simple soft pale-cream radial gradient background, no characters, no text, no watermark, high quality game asset"

gen() {
  local name="$1" res="$2" aspect="$3" ref="$4" prompt="$5"
  if ls "$RAW/$name".* >/dev/null 2>&1; then echo "[skip] $name" >> "$LOG"; return 0; fi
  rm -rf "$TMP"; mkdir -p "$TMP"
  local args=(--resolution "$res" --aspect "$aspect" --output "$TMP")
  local reffile
  reffile=$(ls "$RAW/$ref".* 2>/dev/null | head -1)
  if [ -n "$ref" ] && [ -n "$reffile" ]; then args+=(--reference "$reffile"); fi
  local attempt
  for attempt in 1 2 3; do
    if "$PY" "$NB/generate_image.py" "$prompt" "${args[@]}" >> "$LOG" 2>&1; then
      local f ext
      f=$(ls -t "$TMP"/* 2>/dev/null | head -1)
      if [ -n "$f" ]; then ext="${f##*.}"; mv "$f" "$RAW/$name.$ext"; echo "[ok] $name" >> "$LOG"; return 0; fi
    fi
    echo "[retry] $name attempt $attempt failed" >> "$LOG"; sleep 8
  done
  echo "[FAIL] $name" >> "$LOG"; return 1
}

echo "=== gen start $(date) ===" >> "$LOG"

# ---- 四怪 + 钠史莱姆:normal 作为各自状态的风格参照 ----
gen mon-protein-normal 1K 1:1 "" "$STYLE. A plump coral-pink baby dragon with a proud round chest, tiny round wings, holding a tiny chicken drumstick, cheerful confident smile"
gen mon-protein-hit    1K 1:1 mon-protein-normal "same exact coral-pink baby dragon character, now comically bonked: dizzy swirl eyes, little stars and sweat drops around head, wobbling, still adorable. Keep identical style, palette and background"
gen mon-protein-rage   1K 1:1 mon-protein-normal "same exact coral-pink baby dragon character, powered-up rage mode: slightly bigger, puffed cheeks, glowing red-orange aura, small steam puffs from ears, still cute. Keep identical style, palette and background"
gen mon-protein-down   1K 1:1 mon-protein-normal "same exact coral-pink baby dragon character, defeated but blissful: lying on its back with a full round happy tummy, sleepy satisfied smile, tiny hearts floating. Keep identical style, palette and background"

gen mon-carb-normal 1K 1:1 mon-protein-normal "$STYLE. A golden-yellow chubby fluffy piglet wearing a tiny rice-bowl hat, happily munching, round and soft. Same art style as reference"
gen mon-carb-hit    1K 1:1 mon-carb-normal "same exact golden piglet character, comically bonked: dizzy swirl eyes, stars and sweat drops, wobbling, still adorable. Keep identical style, palette and background"
gen mon-carb-rage   1K 1:1 mon-carb-normal "same exact golden piglet character, powered-up rage mode: slightly bigger, puffed cheeks, glowing red-orange aura, steam puffs, still cute. Keep identical style, palette and background"
gen mon-carb-down   1K 1:1 mon-carb-normal "same exact golden piglet character, defeated but blissful: lying on its back with full round happy tummy, sleepy satisfied smile, tiny hearts floating. Keep identical style, palette and background"

gen mon-fat-normal 1K 1:1 mon-protein-normal "$STYLE. A butterscotch-orange chubby fox curled round like a croissant, big fluffy tail, sly cute smile, hugging a tiny avocado half. Same art style as reference"
gen mon-fat-hit    1K 1:1 mon-fat-normal "same exact orange fox character, comically bonked: dizzy swirl eyes, stars and sweat drops, wobbling, still adorable. Keep identical style, palette and background"
gen mon-fat-rage   1K 1:1 mon-fat-normal "same exact orange fox character, powered-up rage mode: slightly bigger, puffed cheeks, glowing red-orange aura, steam puffs, still cute. Keep identical style, palette and background"
gen mon-fat-down   1K 1:1 mon-fat-normal "same exact orange fox character, defeated but blissful: lying on its back with full round happy tummy, sleepy satisfied smile, tiny hearts floating. Keep identical style, palette and background"

gen mon-kcal-normal 1K 1:1 mon-protein-normal "$STYLE. A round lavender-purple flame spirit king with a tiny golden crown, mischievous cute grin, gentle boss aura, floating slightly. Same art style as reference"
gen mon-kcal-hit    1K 1:1 mon-kcal-normal "same exact purple flame spirit king character, comically bonked: dizzy swirl eyes, crown tilted, stars and sweat drops, wobbling, still adorable. Keep identical style, palette and background"
gen mon-kcal-rage   1K 1:1 mon-kcal-normal "same exact purple flame spirit king character, powered-up rage mode: bigger flame, puffed cheeks, glowing red-orange aura, still cute. Keep identical style, palette and background"
gen mon-kcal-down   1K 1:1 mon-kcal-normal "same exact purple flame spirit king character, defeated but blissful: lying on its back, crown slipped off beside it, full round happy tummy, sleepy satisfied smile, tiny hearts floating. Keep identical style, palette and background"

gen mon-salt-normal 1K 1:1 mon-protein-normal "$STYLE. An ice-blue translucent cute slime with a big sparkling salt crystal on its head, droopy mischievous eyes. Same art style as reference"
gen mon-salt-down   1K 1:1 mon-salt-normal "same exact ice-blue slime character, pacified and happy: melted into a relaxed satisfied puddle shape, content smile, tiny tomato and sparkles floating around. Keep identical style, palette and background"

# ---- 主角 6 阶段:stage1 为参照 ----
gen hero-stage1 1K 1:1 mon-protein-normal "$STYLE. A tiny round cream-colored hero blob wearing a simple red apron, holding a wooden spoon, eager wide eyes, beginner adventurer. Same art style as reference"
gen hero-stage2 1K 1:1 hero-stage1 "same exact round cream hero blob character, now slightly more experienced: added orange bandana on head and a small backpack, confident smile. Keep identical style, palette and background"
gen hero-stage3 1K 1:1 hero-stage1 "same exact round cream hero blob character, now an adventurer: added short blue cape and a little belt, determined cheerful smile, wooden spoon raised. Keep identical style, palette and background"
gen hero-stage4 1K 1:1 hero-stage1 "same exact round cream hero blob character, now a knight: cute light silver chestplate over the red apron, small shield shaped like a pot lid, brave expression. Keep identical style, palette and background"
gen hero-stage5 1K 1:1 hero-stage1 "same exact round cream hero blob character, now a master chef hero: golden chef hat, star-tipped ladle staff, sparkles around, proud smile. Keep identical style, palette and background"
gen hero-stage6 1K 1:1 hero-stage1 "same exact round cream hero blob character, legendary final form: rainbow-pastel shimmer aura, tiny star crown, flowing cape, triumphant joyful pose, sparkles and stars around. Keep identical style, palette and background"

# ---- 建筑 10 个 ----
gen bld-sign     1K 1:1 mon-protein-normal "$ICONSTYLE. A small wooden welcome signpost with a carved heart and tiny flowers"
gen bld-tent     1K 1:1 bld-sign "$ICONSTYLE. A cozy pink-and-cream striped camping tent with a tiny flag"
gen bld-gym      1K 1:1 bld-sign "$ICONSTYLE. A tiny cute gym house with a dumbbell sign and round windows"
gen bld-bbq      1K 1:1 bld-sign "$ICONSTYLE. A small yakiniku grill stand with sizzling skewers and a striped awning"
gen bld-supply   1K 1:1 bld-sign "$ICONSTYLE. A little grocery supply hut with vegetable crates and hanging sign"
gen bld-fountain 1K 1:1 bld-sign "$ICONSTYLE. A round park fountain with sparkling pastel-blue water"
gen bld-sakura   1K 1:1 bld-sign "$ICONSTYLE. A fluffy pink cherry blossom tree with falling petals"
gen bld-onsen    1K 1:1 bld-sign "$ICONSTYLE. A small japanese hot spring bath with rising steam and rocks"
gen bld-shrine   1K 1:1 bld-sign "$ICONSTYLE. A tiny japanese shrine with a red torii gate and stone lanterns"
gen bld-castle   1K 1:1 bld-sign "$ICONSTYLE. A small dreamy pastel castle with star-topped towers and flags"

# ---- 场景 + Logo ----
gen island-base 2K 16:9 mon-protein-normal "dreamy cozy floating island in a soft pastel sky, grassy meadow with a few empty round plots, tiny beach corner, fluffy clouds and floating golden stars around, Kirby-like cheerful game world, glossy toy-like 3D render, wide establishing shot, no characters, no text, no watermark"
gen bg-battle   2K 16:9 mon-protein-normal "soft pastel meadow battle arena under a dreamy sky, gentle rolling hills, fluffy clouds, floating sparkles and tiny stars, light airy cheerful mood, glossy toy-like 3D render, wide empty stage centered, no characters, no text, no watermark"
gen bg-festival 2K 16:9 mon-protein-normal "cute japanese summer festival street at dusk, glowing paper lanterns, cozy food stalls, pastel fireworks in the sky, warm inviting glow, glossy toy-like 3D render, no characters, no text, no watermark"
gen logo 2K 16:9 "" "chunky glossy rounded 3D game logo with the text 'MoguQuest', cute bubble letters, pastel pink and mint colors with a golden star accent, tiny sparkles, pale cream background, professional cozy mobile game title logo, only the word 'MoguQuest'"

echo "=== gen done $(date), post-processing ===" >> "$LOG"

# 统一后处理:1:1 缩到 512px、16:9 缩到 1600px 宽,转 q85 jpg 进 public/assets
"$PY" - "$RAW" "$OUT" <<'PYEOF' >> "$LOG" 2>&1
import sys, os
from PIL import Image
raw, out = sys.argv[1], sys.argv[2]
for fn in sorted(os.listdir(raw)):
    name, ext = os.path.splitext(fn)
    if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp'):
        continue
    img = Image.open(os.path.join(raw, fn)).convert('RGB')
    w, h = img.size
    maxw = 1600 if w > h * 1.2 else 512
    if w > maxw:
        img = img.resize((maxw, round(h * maxw / w)), Image.LANCZOS)
    img.save(os.path.join(out, name + '.jpg'), quality=85)
    print('[post]', name)
PYEOF

echo "=== all done $(date) ===" >> "$LOG"
ls "$OUT" | wc -l >> "$LOG"
