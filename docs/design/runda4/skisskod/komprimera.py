# Komprimerar bilderna i designrunda 4 till 200 färger för att hålla nere storleken (samma som runda 3).
# Kör: python3 docs/design/runda4/skisskod/komprimera.py [skisser|byggt]  (standard: skisser)
import sys
from pathlib import Path
from PIL import Image

mapp = Path(__file__).resolve().parent.parent / (sys.argv[1] if len(sys.argv) > 1 else 'skisser')
for fil in sorted(mapp.glob('*.png')):
    bild = Image.open(fil).convert('RGB')
    bild.quantize(colors=200, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(fil, optimize=True)
    print(fil.name, fil.stat().st_size // 1024, 'kB')
