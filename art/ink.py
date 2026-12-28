# python3 art/ink.py: each engraving in art/from/ (GPT Image, drawn from the family's photographs) as ink alone,
# its paper made transparent, into art/ink/, so it sits on the page's own paper like print.
import pathlib
from PIL import Image

INK = (0x1F, 0x1A, 0x17)   # the page's --ink
WIDE = 1500                # twice the widest it shows (760px), for sharp screens
here = pathlib.Path(__file__).parent
(here / 'ink').mkdir(exist_ok=True)
for f in sorted((here / 'from').glob('*.*')):
    g = Image.open(f).convert('L')
    if g.width > WIDE: g = g.resize((WIDE, round(g.height * WIDE / g.width)), Image.LANCZOS)
    hist = g.histogram()
    paper = max(range(256), key=lambda v: hist[v])          # the commonest shade is the paper
    black = min(v for v in range(256) if hist[v])
    span = max(paper - black, 1)
    alpha = g.point(lambda v: 0 if v >= paper - 6 else min(255, round((paper - v) / span * 255 * 1.08)))
    out = Image.new('RGBA', g.size, INK + (0,))
    out.putalpha(alpha)
    to = here / 'ink' / (f.stem + '.webp')
    out.save(to, 'WEBP', quality=82, method=6)
    print(f'{f.name}: paper {paper}, darkest {black} -> {to.relative_to(here.parent)} {to.stat().st_size // 1024} KB')
