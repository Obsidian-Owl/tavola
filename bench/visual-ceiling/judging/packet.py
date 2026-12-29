"""EXP-23 judge packets: one composite image per build (FR-010, FR-011), names hide the rung.
Usage: python3 -I packet.py <brief> <exemplar_dir> <out_dir> <seed>"""
import sys, json, random, pathlib
from PIL import Image, ImageDraw
bench = pathlib.Path(__file__).resolve().parent.parent
brief, exdir, outdir, seed = sys.argv[1], pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3]), int(sys.argv[4])
import os
RUNGS = os.environ.get("RUNGS", "R1,R2,R3,R4,T0,T1,T2").split(",")
W = 1600

def fit(im, w, hmax):
    im = im.convert("RGB")
    h = int(im.height * w / im.width)
    im = im.resize((w, h))
    return im.crop((0, 0, w, min(h, hmax)))

def composite(media, title):
    top = fit(Image.open(media / "1440-light.png"), 760, 1500)
    dark = fit(Image.open(media / "1440-dark.png"), 760, 1500)
    p1 = fit(Image.open(media / "390-light.png"), 240, 1500)
    p2 = fit(Image.open(media / "390-dark.png"), 240, 1500)
    frames = [fit(Image.open(media / f"clip-{i}.png"), 260, 170) for i in range(1, 7) if (media / f"clip-{i}.png").exists()]
    c = Image.new("RGB", (W + 40, 1560 + 280 + 40), "white")
    d = ImageDraw.Draw(c)
    d.text((20, 4), title, fill="black")
    c.paste(top, (20, 30)); c.paste(dark, (800, 30))
    for i, f in enumerate(frames): c.paste(f, (20 + i * 270, 1560) if False else (20 + (i % 6) * 270, 1570))
    return c, (p1, p2)

def phone_sheet(p1, p2, title):
    c = Image.new("RGB", (540, max(p1.height, p2.height) + 40), "white")
    ImageDraw.Draw(c).text((10, 4), title, fill="black")
    c.paste(p1, (20, 30)); c.paste(p2, (280, 30))
    return c

outdir.mkdir(parents=True, exist_ok=True)
order = RUNGS[:]
random.Random(seed).shuffle(order)
key = {}
for i, rung in enumerate(order):
    label = "ABCDEFGHIJ"[i]
    media = bench / "judging" / "media" / brief / rung
    if not (media / "1440-light.png").exists():
        continue
    c, (p1, p2) = composite(media, f"Build {label}: desktop light | desktop dark | six clip frames along the bottom")
    # Shrink the clip frames row into the page: frames are 390x250 scaled to 260 wide.
    c.save(outdir / f"{label}-desktop.png")
    phone_sheet(p1, p2, f"Build {label}: phone light | phone dark").save(outdir / f"{label}-phone.png")
    key[label] = rung
ex = sorted(exdir.glob(f"{brief}-*.png"))
if ex:
    ims = [fit(Image.open(p), 800, 500) for p in ex[:3]]
    c = Image.new("RGB", (820, 40 + 510 * len(ims)), "white")
    ImageDraw.Draw(c).text((10, 4), "Exemplar (the bar; do not score)", fill="black")
    for i, im in enumerate(ims): c.paste(im, (10, 30 + 510 * i))
    c.save(outdir / "exemplar.png")
(outdir / "key.json").write_text(json.dumps({"brief": brief, "seed": seed, "key": key}, indent=1))
print(brief, seed, key)
