"""Makes src/letters/*.json: the outlines the Tools page draws with, so a saved file needs no fonts.
Run it again only if a font changes. Needs fontTools and uharfbuzz; the site itself doesn't.
Thai marks move with the letter under them, so every letter + vowel + tone is shaped here once."""
import io, json, re, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools.varLib.instancer import instantiateVariableFont

class Pen(BasePen):
    """Only M L C Q Z with absolute pairs, so the page can scale a path by its numbers."""
    def __init__(self, glyphs): super().__init__(glyphs); self.d = []
    def add(self, c, *points): self.d.append(c + ' '.join(f'{round(x)} {round(y)}' for x, y in points))
    def _moveTo(self, p): self.add('M', p)
    def _lineTo(self, p): self.add('L', p)
    def _curveToOne(self, *p): self.add('C', *p)
    def _qCurveToOne(self, *p): self.add('Q', *p)
    def _closePath(self): self.d.append('Z')

def outline(glyphs, name):
    pen = Pen(glyphs); glyphs[name].draw(pen); return ''.join(pen.d)

LETTERS = 'กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮฤฦ'
VOWELS = ['', *'ัิีึืฺุู็ํ']
TONES = ['', *'่้๊๋์']
ALONE = 'ะาๅเแโใไๆฯฯ๐๑๒๓๔๕๖๗๘๙฿๏ '

def make(out, latin, weight):
    f = TTFont(f'public/fonts/{latin}'); cmap, glyphs = f.getBestCmap(), f.getGlyphSet()
    chars = [c for c in cmap if 0x21 <= c <= 0x24F or 0x2010 <= c <= 0x22FF]
    data = {'cap': f['OS/2'].sCapHeight, 'wide': f['hmtx'][cmap[0x43]][0], 'letters': {chr(c): outline(glyphs, cmap[c]) for c in chars}}
    t = instantiateVariableFont(TTFont('public/fonts/Anuphan-Variable.ttf'), {'wght': weight})
    raw = io.BytesIO(); t.save(raw); font = hb.Font(hb.Face(raw.getvalue())); names, glyphs = t.getGlyphOrder(), t.getGlyphSet()
    shapes, seen, groups = [], {}, {}
    def shape(words):
        b = hb.Buffer(); b.add_str(words); b.guess_segment_properties(); hb.shape(font, b)
        x, all = 0, []
        for i, p in zip(b.glyph_infos, b.glyph_positions):
            assert i.codepoint, f'no glyph in {words!r}'
            all.append((i.codepoint, x + p.x_offset, p.y_offset)); x += p.x_advance
        return x, all
    for g in [*ALONE, *(l + v + tone + am for l in LETTERS for v in VOWELS for tone in TONES for am in (['', 'ำ'] if not v else ['']))]:
        width, all = shape(g); row = [width]
        for i, x, y in all:
            d = outline(glyphs, names[i])
            if d: row += [seen.setdefault(i, len(seen)), x, y]; shapes += [d] if len(shapes) < len(seen) else []
        groups[g] = row
    data['thai'] = {'cap': t['OS/2'].sCapHeight, 'shapes': shapes, 'groups': groups}
    json.dump(data, open(f'src/letters/{out}.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    # Letter groups set one after another have to be as wide as the whole line shaped at once
    split = re.compile('[\u0e01-\u0e2e][\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]*\u0e33?|.')
    for words in ['น้ำใจที่ปั๊มน้ำมัน', 'ทุกคนอยู่ครบ ก่อนเก้าโมง', 'เปลี่ยนกะวันนี้ ฝั่งโน้น', 'ผู้ใหญ่ ญี่ปุ่น ฐานกฎ', 'เติมถังก่อนพรุ่งนี้']:
        whole, a = shape(words); x, b = 0, []
        for g in split.findall(words):
            w, all = shape(g); assert g in groups, g
            b += [(i, x + gx, y) for i, gx, y in all]; x += w
        assert whole == x and a == b, (words, whole, x)
    print(out, len(data['letters']), 'letters', len(groups), 'Thai groups', len(shapes), 'shapes')

make('regular', 'NK57-Monospace-Normal-Regular.otf', 400)
make('bold', 'NK57-Monospace-Expanded-Bold.otf', 700)
