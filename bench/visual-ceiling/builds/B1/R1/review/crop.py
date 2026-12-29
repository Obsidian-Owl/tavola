# Usage: python3 crop.py img.png chunk_height  -> img-0.png, img-1.png ...
import sys
from PIL import Image
im = Image.open(sys.argv[1]); h = int(sys.argv[2])
for i, y in enumerate(range(0, im.height, h)):
    im.crop((0, y, im.width, min(y + h, im.height))).save(sys.argv[1][:-4] + f"-p{i}.png")
print(im.size, (im.height + h - 1) // h)
