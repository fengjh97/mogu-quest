#!/bin/bash
# MoguQuest v2 像素素材批量生成:16-bit 星露谷风
NB="$HOME/projects/ccskill-nanobanana"
PY="$NB/venv/bin/python"
OUT="$HOME/projects/mogu-quest/public/assets"
RAW="$HOME/projects/mogu-quest/scripts/raw_pixel"
TMP="$HOME/projects/mogu-quest/scripts/_tmp_px"
LOG="$HOME/projects/mogu-quest/scripts/gen_pixel.log"
mkdir -p "$OUT" "$RAW" "$TMP"

S="16-bit retro pixel art game sprite, SNES-era Stardew Valley style, crisp clean chunky pixels, warm limited color palette, cute cozy wholesome, single subject centered, plain solid pale cream background, no text, no watermark, high quality game asset"
B="16-bit retro pixel art game building sprite, Stardew Valley exterior style, crisp chunky pixels, warm cozy palette, single building centered on small grass patch, plain solid pale cream background, no characters, no text, no watermark"
I="16-bit retro pixel art food item icon, RPG inventory item style, crisp chunky pixels, bold readable silhouette, single item centered, plain solid pale cream background, no text, no watermark"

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

echo "=== pixel gen start $(date) ===" >> "$LOG"

# ---- 风格锚:蛋白龙 normal ----
gen px-mon-protein-normal 1K 1:1 "" "$S. A plump coral-pink baby dragon monster with tiny wings, proud round chest, holding a tiny chicken drumstick, cheerful smile"
gen px-mon-protein-hit  1K 1:1 px-mon-protein-normal "same exact pixel art coral-pink baby dragon, comically bonked: dizzy swirl eyes, stars and sweat drops, wobbling. Identical pixel style, palette, background"
gen px-mon-protein-rage 1K 1:1 px-mon-protein-normal "same exact pixel art coral-pink baby dragon, rage mode: slightly bigger, puffed cheeks, red-orange glow aura, steam puffs, still cute. Identical pixel style, palette, background"
gen px-mon-protein-down 1K 1:1 px-mon-protein-normal "same exact pixel art coral-pink baby dragon, defeated but blissful: lying on back, full round happy tummy, sleepy smile, tiny hearts. Identical pixel style, palette, background"

gen px-mon-carb-normal 1K 1:1 px-mon-protein-normal "$S. A golden-yellow chubby fluffy piglet monster wearing a tiny rice-bowl hat, happily munching. Same pixel style as reference"
gen px-mon-carb-hit  1K 1:1 px-mon-carb-normal "same exact pixel art golden piglet, comically bonked: dizzy swirl eyes, stars and sweat drops, wobbling. Identical pixel style, palette, background"
gen px-mon-carb-rage 1K 1:1 px-mon-carb-normal "same exact pixel art golden piglet, rage mode: slightly bigger, puffed cheeks, red-orange glow aura, steam puffs, still cute. Identical pixel style, palette, background"
gen px-mon-carb-down 1K 1:1 px-mon-carb-normal "same exact pixel art golden piglet, defeated but blissful: lying on back, full round happy tummy, sleepy smile, tiny hearts. Identical pixel style, palette, background"

gen px-mon-fat-normal 1K 1:1 px-mon-protein-normal "$S. A butterscotch-orange chubby fox monster curled round like a croissant, fluffy tail, sly cute smile, hugging a tiny avocado half. Same pixel style as reference"
gen px-mon-fat-hit  1K 1:1 px-mon-fat-normal "same exact pixel art orange fox, comically bonked: dizzy swirl eyes, stars and sweat drops, wobbling. Identical pixel style, palette, background"
gen px-mon-fat-rage 1K 1:1 px-mon-fat-normal "same exact pixel art orange fox, rage mode: slightly bigger, puffed cheeks, red-orange glow aura, steam puffs, still cute. Identical pixel style, palette, background"
gen px-mon-fat-down 1K 1:1 px-mon-fat-normal "same exact pixel art orange fox, defeated but blissful: lying on back, full round happy tummy, sleepy smile, tiny hearts. Identical pixel style, palette, background"

gen px-mon-kcal-normal 1K 1:1 px-mon-protein-normal "$S. A round lavender-purple flame spirit king monster with tiny golden crown, mischievous grin, floating slightly, gentle boss aura. Same pixel style as reference"
gen px-mon-kcal-hit  1K 1:1 px-mon-kcal-normal "same exact pixel art purple flame king, comically bonked: dizzy swirl eyes, crown tilted, stars and sweat drops. Identical pixel style, palette, background"
gen px-mon-kcal-rage 1K 1:1 px-mon-kcal-normal "same exact pixel art purple flame king, rage mode: bigger flame, puffed cheeks, red-orange glow aura, still cute. Identical pixel style, palette, background"
gen px-mon-kcal-down 1K 1:1 px-mon-kcal-normal "same exact pixel art purple flame king, defeated but blissful: lying on back, crown slipped off beside, full happy tummy, sleepy smile, tiny hearts. Identical pixel style, palette, background"

gen px-mon-salt-normal 1K 1:1 px-mon-protein-normal "$S. An ice-blue translucent slime monster with a big sparkling salt crystal on its head, droopy mischievous eyes. Same pixel style as reference"
gen px-mon-salt-down   1K 1:1 px-mon-salt-normal "same exact pixel art ice-blue slime, pacified: melted into relaxed satisfied puddle, content smile, tiny tomato and sparkles around. Identical pixel style, palette, background"

# ---- 勇者 6 阶段 ----
gen px-hero-stage1 1K 1:1 px-mon-protein-normal "$S. A tiny round cream-colored hero character wearing a simple red apron, holding a wooden spoon, eager wide eyes, beginner adventurer, standing pose. Same pixel style as reference"
gen px-hero-stage2 1K 1:1 px-hero-stage1 "same exact pixel art cream hero, now with orange bandana on head and small backpack, confident smile. Identical pixel style, palette, background"
gen px-hero-stage3 1K 1:1 px-hero-stage1 "same exact pixel art cream hero, now with short blue cape and little belt, determined smile, spoon raised. Identical pixel style, palette, background"
gen px-hero-stage4 1K 1:1 px-hero-stage1 "same exact pixel art cream hero, now a knight: light silver chestplate over red apron, pot-lid shield, brave expression. Identical pixel style, palette, background"
gen px-hero-stage5 1K 1:1 px-hero-stage1 "same exact pixel art cream hero, now master chef: golden chef hat, star-tipped ladle staff, sparkles, proud smile. Identical pixel style, palette, background"
gen px-hero-stage6 1K 1:1 px-hero-stage1 "same exact pixel art cream hero, legendary form: rainbow-pastel shimmer aura, tiny star crown, flowing cape, triumphant pose, stars around. Identical pixel style, palette, background"

# ---- 功能建筑 6 ----
gen px-bld-kitchen 1K 1:1 px-mon-protein-normal "$B. A cozy small farmhouse cottage with red roof and a chimney with smoke, kitchen window glowing warm"
gen px-bld-armory  1K 1:1 px-bld-kitchen "$B. A sturdy little armory workshop with a sword-and-fork sign hanging above the door"
gen px-bld-gate    1K 1:1 px-bld-kitchen "$B. A mysterious stone battle gate archway with glowing blue portal and torches"
gen px-bld-tavern  1K 1:1 px-bld-kitchen "$B. A festive izakaya tavern with red paper lanterns and noren curtain"
gen px-bld-board   1K 1:1 px-bld-kitchen "$B. A wooden village notice board with pinned papers and a small roof"
gen px-bld-shop    1K 1:1 px-bld-kitchen "$B. A general store with striped awning and crates of goods in front"

# ---- 装饰建筑 10 ----
gen px-bld-sign     1K 1:1 px-bld-kitchen "$B. A small wooden welcome signpost with carved heart and flowers"
gen px-bld-tent     1K 1:1 px-bld-kitchen "$B. A cozy pink-striped camping tent with tiny flag"
gen px-bld-gym      1K 1:1 px-bld-kitchen "$B. A tiny gym house with dumbbell sign and round windows"
gen px-bld-bbq      1K 1:1 px-bld-kitchen "$B. A small yakiniku grill stand with sizzling skewers and striped awning"
gen px-bld-supply   1K 1:1 px-bld-kitchen "$B. A little grocery supply hut with vegetable crates"
gen px-bld-fountain 1K 1:1 px-bld-kitchen "$B. A round park fountain with sparkling water"
gen px-bld-sakura   1K 1:1 px-bld-kitchen "$B. A fluffy pink cherry blossom tree with falling petals"
gen px-bld-onsen    1K 1:1 px-bld-kitchen "$B. A small japanese hot spring bath with steam and rocks"
gen px-bld-shrine   1K 1:1 px-bld-kitchen "$B. A tiny japanese shrine with red torii gate and stone lanterns"
gen px-bld-castle   1K 1:1 px-bld-kitchen "$B. A small dreamy castle with star-topped towers and flags"

# ---- 食材图标 16 ----
gen px-item-beef      1K 1:1 px-mon-protein-normal "$I. A raw marbled beef slice cut"
gen px-item-chicken   1K 1:1 px-item-beef "$I. A plump cooked chicken breast fillet"
gen px-item-duck      1K 1:1 px-item-beef "$I. A skinless duck breast fillet, lean red meat"
gen px-item-duckskin  1K 1:1 px-item-beef "$I. A duck breast with golden crispy fat skin layer"
gen px-item-kfc       1K 1:1 px-item-beef "$I. A crispy golden fried chicken drumstick piece"
gen px-item-eggfried  1K 1:1 px-item-beef "$I. A sunny-side-up fried egg with golden yolk"
gen px-item-eggboiled 1K 1:1 px-item-beef "$I. A boiled egg cut in half showing yolk"
gen px-item-sauce     1K 1:1 px-item-beef "$I. A small sauce packet with garlic and chili oil"
gen px-item-olive     1K 1:1 px-item-beef "$I. A small glass bottle of olive oil"
gen px-item-nuts      1K 1:1 px-item-beef "$I. A small pile of mixed nuts, almonds and cashews"
gen px-item-avocado   1K 1:1 px-item-beef "$I. An avocado half with pit"
gen px-item-pasta     1K 1:1 px-item-beef "$I. A bundle of dry spaghetti pasta"
gen px-item-nissin    1K 1:1 px-item-beef "$I. A block of instant ramen noodles"
gen px-item-pho       1K 1:1 px-item-beef "$I. A bundle of flat white rice noodles"
gen px-item-bifun     1K 1:1 px-item-beef "$I. A nest of thin white rice vermicelli noodles"
gen px-item-oikos     1K 1:1 px-item-beef "$I. A small yogurt cup with spoon, blue lid"

# ---- 场景 ----
gen px-town 2K 16:9 px-mon-protein-normal "top-down 16-bit pixel art cozy village map, Stardew Valley style, lush green grass with dirt paths, small pond, scattered trees and flowers, several open empty grass plots ready for buildings, warm sunny lighting, crisp chunky pixels, no buildings, no characters, no text, no watermark"
gen px-bg-battle 2K 16:9 px-mon-protein-normal "16-bit pixel art battle background, sunny meadow clearing with gentle hills and fluffy clouds, RPG battle scene backdrop, warm palette, crisp pixels, empty center stage, no characters, no text, no watermark"
gen px-bg-tavern 2K 16:9 px-mon-protein-normal "16-bit pixel art cozy izakaya tavern interior at night, paper lanterns, wooden counter with food dishes, warm glow, festival mood, crisp pixels, no characters, no text, no watermark"
gen px-logo 2K 16:9 "" "16-bit pixel art game title logo with the text 'MoguQuest', chunky retro pixel lettering, warm pastel pink and mint colors, golden star accent, pale cream background, SNES game box logo style, only the word 'MoguQuest'"

echo "=== pixel gen done $(date), post-processing ===" >> "$LOG"

# 后处理:最近邻缩放保持像素锐利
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
    maxw = 1280 if w > h * 1.2 else 320
    if w > maxw:
        img = img.resize((maxw, round(h * maxw / w)), Image.NEAREST)
    img.save(os.path.join(out, name + '.jpg'), quality=90)
    print('[post]', name)
PYEOF

echo "=== all done $(date) ===" >> "$LOG"
ls "$OUT"/px-* | wc -l >> "$LOG"
