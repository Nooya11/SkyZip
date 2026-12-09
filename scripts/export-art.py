"""art/boltagu.psd → www/img/boltagu/*.png

PSD 구조 (그룹 이름 기준)
  1, 2        포즈(꼬리 모양). 각각 '색' 레이어 + '라인' 그룹
  1-1, 1-2    포즈 1 의 무늬 두 종류 ('무늬' 레이어, '색'에 클리핑)
  2-1, 2-2    포즈 2 의 무늬 두 종류

내보내는 파일 (모두 같은 크기, 같은 위치)
  {pose}-body.png        몸 모양 마스크 — 앱에서 하늘 색으로 칠한다
  {pose}-pattern-{n}.png 무늬 마스크 — 몸 밖으로 나간 부분은 잘라둔다
  {pose}-line.png        선·눈·혀 (색 그대로)

사용법: pip install psd-tools && python3 scripts/export-art.py
"""
from pathlib import Path
from PIL import Image, ImageChops
from psd_tools import PSDImage

SRC = Path('art/boltagu.psd')
OUT = Path('www/img/boltagu')
CROP = (140, 125, 620, 605)  # 캐릭터 둘레 480×480
SIZE = 360

psd = PSDImage.open(SRC)
groups = {g.name: g for g in psd.descendants() if g.kind == 'group'}


def canvas(layer):
    im = Image.new('RGBA', (psd.width, psd.height), (0, 0, 0, 0))
    px = layer.topil()
    if px is not None:
        im.paste(px.convert('RGBA'), (layer.left, layer.top))
    return im


def mask(alpha):
    im = Image.new('RGBA', alpha.size, (255, 255, 255, 255))
    im.putalpha(alpha)
    return im


def save(im, name):
    im.crop(CROP).resize((SIZE, SIZE), Image.LANCZOS).save(OUT / name, optimize=True)
    print('→', OUT / name)


OUT.mkdir(parents=True, exist_ok=True)
for pose in ('1', '2'):
    g = groups[pose]
    body = canvas(next(l for l in g if l.name == '색')).getchannel('A')
    save(mask(body), f'{pose}-body.png')

    line = Image.new('RGBA', (psd.width, psd.height), (0, 0, 0, 0))
    for l in next(l for l in g if l.name == '라인').descendants():  # 아래 → 위 순서
        if l.kind != 'group':
            line.alpha_composite(canvas(l))
    save(line, f'{pose}-line.png')

    for n in ('1', '2'):
        pat = canvas(next(l for l in groups[f'{pose}-{n}'] if l.name == '무늬')).getchannel('A')
        save(mask(ImageChops.multiply(pat, body)), f'{pose}-pattern-{n}.png')
