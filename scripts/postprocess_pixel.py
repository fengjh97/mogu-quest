#!/usr/bin/env python3
"""像素素材后处理:
- 1:1 sprite(建筑/勇者/怪物/食材/logo):从边缘泛洪抠掉纯色底 → 透明 PNG,最近邻缩到 320px
- 16:9 场景:无抠图,最近邻缩到 1280px,存 PNG
"""
import sys, os
from collections import deque
from PIL import Image

raw, out = sys.argv[1], sys.argv[2]
TOL = 30

def near(c1, c2, tol=TOL):
    return abs(c1[0]-c2[0]) <= tol and abs(c1[1]-c2[1]) <= tol and abs(c1[2]-c2[2]) <= tol

def chroma_key(img):
    img = img.convert('RGBA')
    w, h = img.size
    px = img.load()
    # 取四角众数当背景色
    corners = [px[0,0], px[w-1,0], px[0,h-1], px[w-1,h-1]]
    bg = corners[0]
    seen = [[False]*w for _ in range(h)]
    q = deque()
    for x in range(w):
        for y in (0, h-1):
            if near(px[x,y], bg): q.append((x,y)); seen[y][x] = True
    for y in range(h):
        for x in (0, w-1):
            if near(px[x,y], bg) and not seen[y][x]: q.append((x,y)); seen[y][x] = True
    while q:
        x, y = q.popleft()
        px[x,y] = (0,0,0,0)
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            nx, ny = x+dx, y+dy
            if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and near(px[nx,ny], bg):
                seen[ny][nx] = True
                q.append((nx, ny))
    return img

n = 0
for fn in sorted(os.listdir(raw)):
    name, ext = os.path.splitext(fn)
    if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp'):
        continue
    img = Image.open(os.path.join(raw, fn))
    w, h = img.size
    is_scene = w > h * 1.2
    if is_scene:
        img = img.convert('RGB')
        if w > 1280:
            img = img.resize((1280, round(h*1280/w)), Image.NEAREST)
        img.save(os.path.join(out, name + '.png'), optimize=True)
    else:
        img = chroma_key(img)
        if w > 320:
            img = img.resize((320, round(h*320/w)), Image.NEAREST)
        img.save(os.path.join(out, name + '.png'), optimize=True)
    n += 1
print('postprocessed', n)
