"""EXP-23 exploratory item 6: one abstract cover per brief, drawn with code (PIL). No text, no photos.
Run: python3 -I x/make-covers.py <out dir>   (writes cover-B1.jpg ... cover-B6.jpg)"""
import math, random, sys
from PIL import Image, ImageDraw, ImageFilter

W, H = 1600, 1200
OUT = sys.argv[1]

def hexc(h, a=255):
    h = h.lstrip("#"); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

def vgrad(top, bottom):
    img = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(img)
    t, b = hexc(top), hexc(bottom)
    for y in range(H):
        k = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(int(t[i] + (b[i] - t[i]) * k) for i in range(3)) + (255,))
    return img

def overlay(base, draw_fn, blur=0):
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0)); draw_fn(ImageDraw.Draw(layer))
    if blur: layer = layer.filter(ImageFilter.GaussianBlur(blur))
    return Image.alpha_composite(base, layer)

def save(img, name):
    img.convert("RGB").save(f"{OUT}/{name}", "JPEG", quality=84, optimize=True, progressive=True)

# B1 freight: stacked containers at dusk over harbour water.
def b1():
    r = random.Random(1)
    img = vgrad("#0f2a4a", "#0b5c6e")
    img = overlay(img, lambda d: d.ellipse([980, 140, 1380, 540], fill=hexc("#f4934e", 190)), blur=60)
    cols = ["#d1580b", "#0b7a5b", "#0b5c8f", "#e0b44a", "#3cc3c9", "#b0283e", "#eef3f8"]
    def stacks(d):
        x = 60
        while x < W - 60:
            w = r.choice([150, 190, 230]); levels = r.randint(2, 6)
            for k in range(levels):
                y1 = 860 - k * 92; c = hexc(r.choice(cols), 255)
                d.rectangle([x, y1 - 84, x + w, y1], fill=c)
                for rib in range(x + 10, x + w - 6, 14): d.line([(rib, y1 - 78), (rib, y1 - 6)], fill=(0, 0, 0, 46), width=3)
            x += w + 10
    img = overlay(img, stacks)
    def crane(d):
        d.line([(300, 860), (300, 200)], fill=hexc("#eef3f8", 230), width=14)
        d.line([(160, 230), (900, 230)], fill=hexc("#eef3f8", 230), width=12)
        d.line([(700, 230), (700, 420)], fill=hexc("#eef3f8", 200), width=4)
        d.rectangle([640, 420, 760, 500], fill=hexc("#f4934e", 255))
    img = overlay(img, crane)
    def water(d):
        d.rectangle([0, 860, W, H], fill=hexc("#0a2238", 255))
        for i in range(60):
            y = 880 + i * 6 + r.randint(0, 4); x = r.randint(0, W)
            d.line([(x, y), (x + r.randint(60, 260), y)], fill=hexc(r.choice(["#3cc3c9", "#f4934e", "#7cc4f2"]), r.randint(60, 150)), width=3)
    img = overlay(img, water)
    save(img, "cover-B1.jpg")

# B2 incident: a signal trace on a grid that drops out, then recovers.
def b2():
    img = vgrad("#111827", "#1f2937")
    def grid(d):
        for x in range(0, W, 80): d.line([(x, 0), (x, H)], fill=(255, 255, 255, 18), width=1)
        for y in range(0, H, 80): d.line([(0, y), (W, y)], fill=(255, 255, 255, 18), width=1)
    img = overlay(img, grid)
    img = overlay(img, lambda d: d.rectangle([620, 0, 1000, H], fill=hexc("#b42318", 70)), blur=30)
    def trace(d, col, width):
        pts = []
        for x in range(0, W + 1, 6):
            if 620 < x < 1000: y = 820 + 18 * math.sin(x / 9)
            else: y = 560 + 120 * math.sin(x / 55) * math.exp(-((x % 220) - 110) ** 2 / 900) - 30 * math.sin(x / 17)
            pts.append((x, y))
        d.line(pts, fill=col, width=width, joint="curve")
    img = overlay(img, lambda d: trace(d, hexc("#f87168", 160), 22), blur=14)
    img = overlay(img, lambda d: trace(d, hexc("#ffd1cc", 255), 5))
    def dots(d):
        r = random.Random(2)
        for _ in range(140):
            x, y = r.randint(0, W), r.randint(0, H); s = r.randint(2, 5)
            d.ellipse([x, y, x + s, y + s], fill=hexc("#8ab4ff", r.randint(40, 120)))
    img = overlay(img, dots)
    save(img, "cover-B2.jpg")

# B3 heat: a city skyline under an ember night sky, heat shimmer bands, few stars.
def b3():
    r = random.Random(3)
    img = vgrad("#1c1420", "#c2410c")
    img = overlay(img, lambda d: d.ellipse([500, 760, 1300, 1500], fill=hexc("#fb8c4a", 220)), blur=110)
    def stars(d):
        for _ in range(120):
            x, y = r.randint(0, W), r.randint(0, 520); s = r.choice([2, 2, 3, 4])
            d.ellipse([x, y, x + s, y + s], fill=(255, 240, 220, r.randint(80, 220)))
    img = overlay(img, stars)
    def shimmer(d):
        for i in range(14):
            y = 520 + i * 34
            pts = [(x, y + 10 * math.sin(x / 70 + i)) for x in range(0, W + 1, 10)]
            d.line(pts, fill=hexc("#fde2cf", 26 + i * 3), width=6)
    img = overlay(img, shimmer, blur=4)
    def city(d):
        x = 0
        while x < W:
            w = r.randint(50, 130); h = r.randint(160, 560)
            d.rectangle([x, H - h, x + w, H], fill=hexc("#140d12", 255))
            for wy in range(H - h + 20, H - 20, 34):
                for wx in range(x + 10, x + w - 14, 22):
                    if r.random() < 0.38: d.rectangle([wx, wy, wx + 9, wy + 14], fill=hexc(r.choice(["#fdba74", "#fbbf24", "#fb8c4a"]), r.randint(150, 255)))
            x += w + r.randint(2, 10)
    img = overlay(img, city)
    save(img, "cover-B3.jpg")

# B4 notes: fanned sheets of paper on indigo, with ruled lines and soft shadows.
def b4():
    img = vgrad("#312e81", "#4f46e5")
    img = overlay(img, lambda d: d.ellipse([200, 100, 1400, 1100], fill=hexc("#a5b4fc", 120)), blur=140)
    for i, (ang, dx, dy) in enumerate([(-16, -90, 40), (-6, 0, 0), (5, 80, -20), (14, 150, 30)]):
        sheet = Image.new("RGBA", (720, 940), (0, 0, 0, 0)); d = ImageDraw.Draw(sheet)
        d.rounded_rectangle([0, 0, 719, 939], radius=36, fill=hexc("#fbfaf7"))
        for y in range(150, 900, 52): d.line([(60, y), (660, y)], fill=hexc("#c7cbf5"), width=3)
        d.line([(110, 40), (110, 900)], fill=hexc("#f9a8d4"), width=3)
        if i == 3:
            for k, w in enumerate([420, 520, 300, 480, 360]): d.rounded_rectangle([140, 120 + k * 104, 140 + w, 138 + k * 104], radius=9, fill=hexc("#4f46e5", 210))
            d.ellipse([520, 640, 640, 760], fill=hexc("#fcd34d"))
        rot = sheet.rotate(ang, resample=Image.BICUBIC, expand=True)
        shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
        cx, cy = W // 2 - rot.width // 2 + dx, H // 2 - rot.height // 2 + dy
        sh = Image.new("RGBA", rot.size, (10, 8, 40, 0)); sh.putalpha(rot.split()[3].point(lambda a: a * 0.45))
        shadow.paste(sh, (cx + 24, cy + 36), sh); shadow = shadow.filter(ImageFilter.GaussianBlur(26))
        img = Image.alpha_composite(img, shadow)
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0)); layer.paste(rot, (cx, cy), rot)
        img = Image.alpha_composite(img, layer)
    save(img, "cover-B4.jpg")

# B5 retrieval: a quiet lattice of points, a few ranked and joined, on paper.
def b5():
    r = random.Random(5)
    img = vgrad("#f4f4f1", "#e6e8ea")
    pts = [(r.randint(40, W - 40), r.randint(40, H - 40)) for _ in range(420)]
    q = (W * 0.62, H * 0.48)
    near = [p for p in sorted(pts, key=lambda p: (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) if (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > 140 ** 2][:10:1]
    near = near[:10]
    def lattice(d):
        for p in pts:
            d.ellipse([p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5], fill=hexc("#8a8a84", 120))
        for k, p in enumerate(near):
            d.line([q, p], fill=hexc("#1f4e79", 200 - k * 12), width=4)
        for k, p in enumerate(near):
            s = 18 - k
            d.ellipse([p[0] - s, p[1] - s, p[0] + s, p[1] + s], fill=hexc("#1f4e79" if k < 4 else "#c2410c"))
        for rad in (120, 220, 340):
            d.ellipse([q[0] - rad, q[1] - rad, q[0] + rad, q[1] + rad], outline=hexc("#1f4e79", 70), width=3)
        d.ellipse([q[0] - 26, q[1] - 26, q[0] + 26, q[1] + 26], fill=hexc("#1a1a1a"))
    img = overlay(img, lattice)
    save(img, "cover-B5.jpg")

# B6 studio: topographic contours (Hobart hills), forest and clay, on warm paper.
def b6():
    img = vgrad("#fbf8f2", "#f0ebe0")
    small = Image.new("L", (200, 150)); px = small.load(); r = random.Random(6)
    peaks = [(r.uniform(0, 200), r.uniform(0, 150), r.uniform(20, 55), r.uniform(0.5, 1)) for _ in range(16)]
    vals = [[sum(a * math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s)) for cx, cy, s, a in peaks) for x in range(200)] for y in range(150)]
    top = max(max(row) for row in vals)
    for y in range(150):
        for x in range(200):
            px[x, y] = int(vals[y][x] / top * 250)
    field = small.resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(6))
    fp = field.load()
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0)); lp = layer.load()
    for y in range(0, H):
        for x in range(0, W, 1):
            v = fp[x, y]
            if v % 14 in (0, 1) and v > 10:
                lvl = v // 14
                lp[x, y] = hexc("#b54a1f", 230) if lvl in (6, 12) else hexc("#2f5d3a", 170 + min(80, lvl * 8))
    img = Image.alpha_composite(img, layer.filter(ImageFilter.GaussianBlur(0.8)))
    img = overlay(img, lambda d: d.ellipse([1080, 180, 1300, 400], fill=hexc("#b54a1f", 235)))
    save(img, "cover-B6.jpg")

for f in (b1, b2, b3, b4, b5, b6): f()
