"""Package cartography v2 masters; preserve generated colour and real alpha.

Run with Pillow after copying the six PNG masters into assets/src/cartography-v2.
Only resampling/format conversion happens here; the paintings remain intact.
"""
from pathlib import Path
from PIL import Image

assets = Path(__file__).resolve().parent.parent / 'assets'
source = assets / 'src' / 'cartography-v2'
for name in ('station', 'iris', 'galaxy', 'forge', 'verdant', 'abyss'):
    image = Image.open(source / (name + '.png')).convert('RGBA')
    assert image.getchannel('A').getextrema()[0] == 0, name + ' must retain transparency'
    size = (768, 768) if name in ('station', 'iris') else (1536, 1024) if name == 'galaxy' else (1080, 720)
    image.thumbnail(size, Image.Resampling.LANCZOS)
    dest = assets / ('cartography-' + name + '-v2.webp')
    image.save(dest, 'WEBP', quality=92, method=6)
    print(f'{dest.name}: {image.width}x{image.height}, {dest.stat().st_size // 1024} KB')
