"""Package the approved miniature art without changing its painted content.

Keep generated PNG masters in assets/src/diorama. Run this once when those
masters change; build.py then embeds the optimized offline WebP assets.
Requires Pillow, as do the other prepare-*-art.py tools.
"""
from pathlib import Path
from PIL import Image

assets = Path(__file__).resolve().parent.parent / 'assets'
source = assets / 'src' / 'diorama'


def save(image, name, quality=88):
    dest = assets / (name + '.webp')
    image.save(dest, 'WEBP', quality=quality, method=6)
    print(f'{dest.name}: {image.width}x{image.height}, {dest.stat().st_size // 1024} KB')


for name in ('diorama-field-sprites', 'diorama-field-terrain', 'diorama-cruise', 'diorama-stars'):
    image = Image.open(source / (name + '.png'))
    image = image.convert('RGBA' if name.endswith(('sprites', 'stars')) else 'RGB')
    save(image, name)

# Each generated globe has transparent padding. Normalize its cell bounds so
# world() can place the sphere at the exact radius of its clickable map target.
worlds = Image.open(source / 'diorama-worlds.png').convert('RGBA')
atlas = Image.new('RGBA', (4 * 384, 3 * 384))
for i in range(12):
    x, y = i % 4, i // 4
    tile = worlds.crop((round(x * worlds.width / 4), round(y * worlds.height / 3),
                        round((x + 1) * worlds.width / 4), round((y + 1) * worlds.height / 3)))
    box = tile.getchannel('A').point(lambda a: 255 if a > 128 else 0).getbbox()
    if box:
        cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
        side = max(box[2] - box[0], box[3] - box[1])
        tile = tile.crop((round(cx - side / 2), round(cy - side / 2),
                          round(cx + side / 2), round(cy + side / 2)))
    tile = tile.resize((384, 384), Image.Resampling.LANCZOS)
    atlas.paste(tile, (x * 384, y * 384))
save(atlas, 'diorama-worlds', 90)

rooms = Image.open(source / 'diorama-rooms.png').convert('RGB')
for i in range(6):
    x, y = i % 2, i // 2
    tile = rooms.crop((round(x * rooms.width / 2), round(y * rooms.height / 3),
                       round((x + 1) * rooms.width / 2), round((y + 1) * rooms.height / 3)))
    save(tile, 'diorama-room-' + str(i))

bootstrap = Image.open(source / 'diorama-cruise.png').convert('RGB')
bootstrap.thumbnail((160, 90), Image.Resampling.LANCZOS)
save(bootstrap, 'diorama-bootstrap', 70)

story = Image.open(source / 'diorama-story.png').convert('RGB')
for i in range(4):
    x, y = i % 2, i // 2
    tile = story.crop((round(x * story.width / 2), round(y * story.height / 2),
                      round((x + 1) * story.width / 2), round((y + 1) * story.height / 2)))
    save(tile, 'diorama-story-' + str(i))
