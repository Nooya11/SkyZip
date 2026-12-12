"""art/boltagu.psd → www/img/boltagu/*.png

PSD 구조 (그룹 이름 기준)
  1, 2        기본 디자인 (1: 긴 S자 꼬리, 2: 말린 꼬리). '색' 레이어 + 선 레이어들
  3, 4        꼬리 1 계열 디자인 (3: 눈 감고 웃음, 4: 생선 물고 윙크)
  5, 6, 7     꼬리 2 계열 디자인 (5: 천사, 6: 눈꽃, 7: 달과 별)
  1-1, 1-2    꼬리 1 무늬 두 종류 ('무늬' 레이어, '색'에 클리핑)
  2-1, 2-2    꼬리 2 무늬 두 종류
  디자인 그룹의 첫 레이어가 몸 색, 나머지(보이는 것만)가 선·장식.

내보내는 파일 (모두 같은 크기, 같은 위치)
  {pose}-body.png        몸 모양 마스크 — 앱에서 하늘 색으로 칠한다
  {pose}-pattern-{n}.png 무늬 마스크 — 같은 꼬리 계열 무늬를 이 디자인 몸 모양으로 잘라둔다
  {pose}-line.png        선·눈·장식 (색 그대로)

사용법: pip install psd-tools && python3 scripts/export-art.py
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from psd_tools import PSDImage

SRC = Path('art/boltagu.psd')
OUT = Path('www/img/boltagu')
CROP = (140, 85, 650, 595)  # 캐릭터 둘레 510×510 (천사 고리까지)
SIZE = 360
POSES = {'1': '1', '2': '2', '3': '1', '4': '1', '5': '2', '6': '2', '7': '2'}  # 디자인 → 무늬 계열
# 무늬는 기본 눈 자리를 피해 홈이 파여 있다. 눈이 다른 디자인은 그 홈을 메운다 (안 메우면 볼터치가 비어 보임)
OWN_EYES = {'3', '4', '5', '7'}
EYE_AREA = (240, 250, 460, 420)


def hull(points):
    """monotone chain 볼록 껍질"""
    pts = sorted(set(points))
    if len(pts) < 3:
        return pts
    cross = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for q in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], q) <= 0:
            lo.pop()
        lo.append(q)
    for q in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], q) <= 0:
            hi.pop()
        hi.append(q)
    return lo[:-1] + hi[:-1]


def fill_eye_bites(pat):
    """눈 근처 무늬를 왼쪽 · 오른쪽 덩어리별 볼록 껍질로 메운다 (눈 홈 · 수염 틈)"""
    x0, y0, x1, y1 = EYE_AREA
    mid = (x0 + x1) // 2
    px = pat.load()
    out = Image.new('L', pat.size, 0)
    d = ImageDraw.Draw(out)
    for a, b in ((x0, mid), (mid, x1)):
        pts = [(x, y) for y in range(y0, y1, 2) for x in range(a, b, 2) if px[x, y] > 128]
        if len(pts) > 50:
            d.polygon(hull(pts), fill=255)
    return ImageChops.lighter(pat, out)

psd = PSDImage.open(SRC)
groups = {g.name: g for g in psd if g.kind == 'group'}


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


def visible_pixels(node):
    """아래 → 위 순서로, 숨긴 폴더/레이어는 건너뛴다"""
    for l in node:
        if not l.visible:
            continue
        if l.kind == 'group':
            yield from visible_pixels(l)
        else:
            yield l


OUT.mkdir(parents=True, exist_ok=True)
for pose, fam in POSES.items():
    g = groups[pose]
    color, *rest = list(g)
    body = canvas(color).getchannel('A')
    save(mask(body), f'{pose}-body.png')

    line = Image.new('RGBA', (psd.width, psd.height), (0, 0, 0, 0))
    for node in rest:
        for l in ([node] if node.kind != 'group' else visible_pixels(node)) if node.visible else []:
            line.alpha_composite(canvas(l))
    save(line, f'{pose}-line.png')

    for n in ('1', '2'):
        pat = canvas(next(l for l in groups[f'{fam}-{n}'] if l.name == '무늬')).getchannel('A')
        if pose in OWN_EYES and (fam, n) != ('1', '1'):  # 1-1 은 눈 홈이 없고, 머리·가슴 덩어리가 이어져 버린다
            pat = fill_eye_bites(pat)
        save(mask(ImageChops.multiply(pat, body)), f'{pose}-pattern-{n}.png')
