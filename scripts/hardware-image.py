# -*- coding: utf-8 -*-
"""
硬件条目配图规整工具

用法：
    python scripts/hardware-image.py raise3d-pro3-hs=D:\\imgs\\pro3hs.jpg
    python scripts/hardware-image.py a=x.png b=y.png            # 批量
    python scripts/hardware-image.py a=x.png --out D:\\tmp       # 只出预览不改仓库
    python scripts/hardware-image.py a=x.png --mode cover        # 强制整图裁切

输出：public/hardware/<slug>.webp，1000x667 RGB webp quality 88。
规则见 AGENTS.md「硬件配图规范」。
"""
import os, sys, argparse
from PIL import Image, ImageChops

W, H = 1000, 667
PAD = 0.025          # 主体四周留白（相对画布）
BG_TOL = 28          # 与背景色差超过此值视为前景
UNIFORM_STD = 6.0    # 四边像素标准差低于此值视为纯色背景

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_OUT = os.path.join(ROOT, "public", "hardware")


def _flatten(im):
    """RGBA / P / LA 一律合成到白底"""
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        im = Image.alpha_composite(bg, im)
    return im.convert("RGB")


def _edge_pixels(im):
    """采样四条边的像素，用于判断背景是否均匀"""
    w, h = im.size
    px = im.load()
    pts = []
    step_x = max(1, w // 40)
    step_y = max(1, h // 40)
    for x in range(0, w, step_x):
        pts.append(px[x, 0]); pts.append(px[x, h - 1])
    for y in range(0, h, step_y):
        pts.append(px[0, y]); pts.append(px[w - 1, y])
    return pts


def _bg_color(pts):
    n = len(pts)
    return tuple(sorted(p[i] for p in pts)[n // 2] for i in range(3))


def _std(values):
    n = len(values)
    if n < 2:
        return 0.0
    m = sum(values) / n
    return (sum((v - m) ** 2 for v in values) / n) ** 0.5


def process(path, mode="auto"):
    im = _flatten(Image.open(path))
    edge = _edge_pixels(im)
    bgc = _bg_color(edge)
    std = max(_std([p[i] for p in edge]) for i in range(3))
    use_cover = (mode == "cover") or (mode == "auto" and std >= UNIFORM_STD)

    if use_cover:
        s = max(W / im.width, H / im.height)
        nw, nh = int(im.width * s), int(im.height * s)
        canvas = im.resize((nw, nh), Image.LANCZOS).crop(
            ((nw - W) // 2, (nh - H) // 2, (nw - W) // 2 + W, (nh - H) // 2 + H))
        how = "cover(std=%.1f)" % std
    else:
        diff = ImageChops.difference(im, Image.new("RGB", im.size, bgc)).convert("L")
        bbox = diff.point(lambda v: 255 if v > BG_TOL else 0).getbbox() or (0, 0, im.width, im.height)
        sub = im.crop(bbox)
        aw, ah = int(W * (1 - 2 * PAD)), int(H * (1 - 2 * PAD))
        r = min(aw / sub.width, ah / sub.height)
        sub = sub.resize((max(1, int(sub.width * r)), max(1, int(sub.height * r))), Image.LANCZOS)
        canvas = Image.new("RGB", (W, H), bgc)
        canvas.paste(sub, ((W - sub.width) // 2, (H - sub.height) // 2))
        how = "bbox(std=%.1f,bg=%s)" % (std, bgc)
    return canvas, how


def main():
    ap = argparse.ArgumentParser(add_help=True)
    ap.add_argument("pairs", nargs="+", help="slug=原图路径")
    ap.add_argument("--out", default=DEFAULT_OUT, help="输出目录，默认 public/hardware")
    ap.add_argument("--mode", default="auto", choices=["auto", "bbox", "cover"])
    a = ap.parse_args()

    os.makedirs(a.out, exist_ok=True)
    for pair in a.pairs:
        if "=" not in pair:
            print("跳过（缺少 slug=）:", pair); continue
        slug, src = pair.split("=", 1)
        if not os.path.exists(src):
            print("跳过（源文件不存在）:", src); continue
        canvas, how = process(src, a.mode)
        dst = os.path.join(a.out, slug + ".webp")
        canvas.save(dst, "WEBP", quality=88, method=6)
        print("%-26s %-30s -> %s (%dKB)" % (slug, how, dst, os.path.getsize(dst) // 1024))


if __name__ == "__main__":
    main()
