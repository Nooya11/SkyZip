// 탄생 증명서: 한 장의 이미지로 그려서 화면에 보여주고, 그대로 저장/공유한다.
// 같은 하늘은 다시 오지 않으니까 — 세 하늘 사진, 태어난 시각, 하늘 지문(세 색 코드)이 그 아이만의 증표.
import { db } from './db.js';
import { lookOf } from './look.js';
import { dexNo, slotName, speciesById } from './species.js';
import { hm, longDate, dateKey } from './ui.js';

const cap = window.Capacitor;
const native = cap?.isNativePlatform?.();
const Filesystem = native ? cap.registerPlugin('Filesystem') : null;
const Share = native ? cap.registerPlugin('Share') : null;

const W = 1080, H = 1560;
const INK = '#3B3A36', INK2 = '#8A857A', PAPER = '#FBF7EE', LINE = '#E3DBC9', GOLD = '#C9963E';
const TITLE = "'Gowun Batang', serif", HAND = "'Gaegu', sans-serif", STAMP = "'Cutive Mono', monospace";

const loadImg = (src) => new Promise((res) => {
  const im = new Image();
  im.onload = () => res(im);
  im.onerror = () => res(null);
  im.src = src;
});

// CSS 마스크 세 겹(몸 · 무늬 · 선)을 캔버스로 그대로 옮긴다
export async function drawFace(look, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const [body, line, pat] = await Promise.all([
    loadImg(`img/boltagu/${look.pose}-body.png`),
    loadImg(`img/boltagu/${look.pose}-line.png`),
    look.pattern ? loadImg(`img/boltagu/${look.pose}-pattern-${look.pattern.n}.png`) : null,
  ]);
  const photo = look.photo ? await loadImg(look.photo) : null;
  if (photo) ctx.drawImage(photo, 0, 0, size, size);
  else if (look.fill.length > 1) {
    const g = ctx.createLinearGradient(0, 0, 0, size);
    look.fill.forEach((f, i) => g.addColorStop(i / (look.fill.length - 1), f));
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  } else { ctx.fillStyle = look.fill[0]; ctx.fillRect(0, 0, size, size); }
  ctx.globalCompositeOperation = 'destination-in';
  if (body) ctx.drawImage(body, 0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';
  if (pat) {
    const p = document.createElement('canvas');
    p.width = p.height = size;
    const px = p.getContext('2d');
    px.fillStyle = look.pattern.color; px.fillRect(0, 0, size, size);
    px.globalCompositeOperation = 'destination-in';
    px.drawImage(pat, 0, 0, size, size);
    ctx.drawImage(p, 0, 0);
  }
  if (line) ctx.drawImage(line, 0, 0, size, size);
  return c;
}

function cover(ctx, img, x, y, w, h, r) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.clip();
  if (img) {
    const s = Math.max(w / img.width, h / img.height);
    ctx.drawImage(img, x + (w - img.width * s) / 2, y + (h - img.height * s) / 2, img.width * s, img.height * s);
  } else { ctx.fillStyle = LINE; ctx.fillRect(x, y, w, h); }
  ctx.restore();
}

// 하늘냥이 발도장: 종이에 꾹 눌린 음각 발자국, 색은 세 하늘 그라데이션
function drawPaw(colors, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  const u = size / 100;
  x.translate(size / 2, size / 2); x.rotate(-0.14); x.translate(-size / 2, -size / 2);
  // 발바닥: 뒤집어진 하트 (위는 동그란 꼭지, 아래는 말랑한 두 볼) + 통통한 발가락 넷
  const pads = [null, [17, 47, 10.5, 13, -0.5], [38, 23, 11, 14, -0.12], [62, 23, 11, 14, 0.12], [83, 47, 10.5, 13, 0.5]];
  const heart = [[50, 47], [[59, 47, 67, 57, 74, 65], [81, 73, 83, 89, 68, 91], [60, 92, 55, 88, 50, 88], [45, 88, 40, 92, 32, 91], [17, 89, 19, 73, 26, 65], [33, 57, 41, 47, 50, 47]]];
  const path = (i, dx = 0, dy = 0) => {
    const p = new Path2D();
    const X = (v) => v * u + dx, Y = (v) => v * u + dy;
    if (i === 0) {
      p.moveTo(X(heart[0][0]), Y(heart[0][1]));
      for (const [a1, b1, a2, b2, a3, b3] of heart[1]) p.bezierCurveTo(X(a1), Y(b1), X(a2), Y(b2), X(a3), Y(b3));
    } else {
      const [cx, cy, rx, ry, rot] = pads[i];
      p.ellipse(X(cx), Y(cy), rx * u, ry * u, rot, 0, Math.PI * 2);
    }
    return p;
  };
  const g = x.createLinearGradient(0, 12 * u, 0, 86 * u);
  colors.forEach((col, i) => g.addColorStop(i / Math.max(1, colors.length - 1), col));
  pads.forEach((_, i) => {
    const shape = path(i);
    // 눌린 자국의 가장자리: 아래·오른쪽은 빛을 받아 밝고, 위·왼쪽은 살짝 어둡다
    x.fillStyle = 'rgba(60, 50, 40, 0.16)'; x.fill(path(i, -0.7 * u, -1 * u));
    x.fillStyle = 'rgba(255, 255, 255, 0.95)'; x.fill(path(i, 0.8 * u, 1.3 * u));
    x.fillStyle = g; x.globalAlpha = 0.88; x.fill(shape); x.globalAlpha = 1;
    // 안쪽 그림자: 위·왼쪽 벽이 드리우는 그늘
    x.save();
    x.clip(shape);
    const ring = new Path2D(); ring.rect(-size, -size, size * 3, size * 3); ring.addPath(shape);
    x.shadowColor = 'rgba(30, 24, 18, 0.55)'; x.shadowBlur = 4 * u; x.shadowOffsetX = 1.4 * u; x.shadowOffsetY = 2 * u;
    x.fillStyle = '#000'; x.fill(ring, 'evenodd');
    x.restore();
  });
  return c;
}

const center = (ctx, text, y, font, color = INK) => { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, W / 2, y); };

// paw: false 면 발도장 자리만 비워 둔다 (화면에서는 마지막에 따로 꾹 찍으려고). 발도장 정보는 c.paw 에.
export async function drawCert(bol, { paw = true } = {}) {
  await Promise.all([`700 64px ${TITLE}`, `400 30px ${TITLE}`, `400 34px ${HAND}`, `400 26px ${STAMP}`].map((f) => document.fonts.load(f, '하늘냥이ZIP0')));
  const sp = speciesById(bol.species);
  const look = lookOf(bol);
  const photos = await Promise.all(bol.photoIds.map((id) => db.get('photos', id)));
  const imgs = await Promise.all(photos.map((p) => (p?.blob ? loadImg(URL.createObjectURL(p.blob)) : null)));
  const born = new Date(bol.born);

  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  // 종이 + 이중 테두리
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = LINE; ctx.lineWidth = 3; ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.strokeRect(56, 56, W - 112, H - 112);

  center(ctx, 'CERTIFICATE OF BIRTH', 140, `400 26px ${STAMP}`, INK2);
  center(ctx, '하늘냥이 탄생 증명서', 214, `700 60px ${TITLE}`);
  center(ctx, `No.${dexNo(sp.id)} · ${sp.name}${sp.kind === 'hidden' ? ' · HIDDEN' : ''}`, 268, `400 28px ${TITLE}`, INK2);

  // 아이 + 은은한 원
  ctx.fillStyle = bol.color + '33';
  ctx.beginPath(); ctx.arc(W / 2, 470, 190, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(await drawFace(look, 400), W / 2 - 200, 270);

  center(ctx, bol.name, 740, `700 64px ${TITLE}`);
  center(ctx, `${longDate(dateKey(born))} ${hm(bol.born)} 에 태어났어요`, 798, `400 30px ${TITLE}`, INK2);

  // 재료가 된 하늘 세 장
  center(ctx, '— 이 아이를 만든 세 하늘 —', 878, `400 26px ${TITLE}`, INK2);
  const tw = 270, th = 300, gap = 30, x0 = (W - tw * 3 - gap * 2) / 2;
  photos.forEach((p, i) => {
    const x = x0 + i * (tw + gap);
    cover(ctx, imgs[i], x, 910, tw, th, 18);
    ctx.font = `400 22px ${STAMP}`; ctx.fillStyle = INK2; ctx.textAlign = 'center';
    if (p) ctx.fillText(`${p.date.slice(2).replaceAll('-', '.')} ${slotName(p.slot)} ${hm(p.ts)}`, x + tw / 2, 1244);
  });

  // 하늘냥이 발도장: 오른쪽 아래 서명란에 꾹
  const colors = photos.map((p) => p?.color ?? bol.color);
  const ly = 1440, right = 940;
  ctx.strokeStyle = INK2; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(right - 300, ly + 8); ctx.lineTo(right, ly + 8); ctx.stroke();
  ctx.font = `700 30px ${TITLE}`; ctx.fillStyle = INK; ctx.textAlign = 'right';
  ctx.fillText('하늘냥이 발도장', right - 320, ly);
  c.paw = { img: drawPaw(colors, 190), x: right - 245, y: ly - 165, size: 190 };
  if (paw) ctx.drawImage(c.paw.img, c.paw.x, c.paw.y);

  imgs.forEach((im) => im && URL.revokeObjectURL(im.src));
  return c;
}

export async function saveCert(canvas, name) {
  const file = `하늘냥이-증명서-${name}.png`;
  if (!native) {
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = file;
    document.body.append(a); a.click(); a.remove();
    return;
  }
  const data = canvas.toDataURL('image/png').split(',')[1];
  const path = 'certificate.png';
  await Filesystem.writeFile({ path, data, directory: 'CACHE' });
  const { uri } = await Filesystem.getUri({ path, directory: 'CACHE' });
  await Share.share({ title: file, dialogTitle: '탄생 증명서 저장하기', files: [uri] });
}

// 화면 위에 증명서 한 장을 띄운다
export async function openCert(bol) {
  const el = document.createElement('div');
  el.className = 'cert';
  el.innerHTML = '<div class="cert__paper"><p class="muted">증명서를 쓰는 중…</p></div>';
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('is-in'));
  const close = () => { el.classList.remove('is-in'); setTimeout(() => el.remove(), 300); };
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  window.addEventListener('hashchange', close, { once: true }); // 다른 화면으로 가면 같이 닫힌다
  const base = await drawCert(bol, { paw: false });
  const { img: pawImg, x, y, size } = base.paw;
  const canvas = document.createElement('canvas'); // 저장용: 발도장까지 찍힌 완성본
  canvas.width = base.width; canvas.height = base.height;
  canvas.getContext('2d').drawImage(base, 0, 0);
  canvas.getContext('2d').drawImage(pawImg, x, y);
  const pct = (v, of) => `${(v / of) * 100}%`;
  el.innerHTML = `<div class="cert__paper"><div class="cert__sheet">
      <img class="cert__img" src="${base.toDataURL('image/png')}" alt="${bol.name} 탄생 증명서">
      <img class="cert__paw" src="${pawImg.toDataURL('image/png')}" alt="" style="left:${pct(x, base.width)};top:${pct(y, base.height)};width:${pct(size, base.width)}">
    </div></div>
    <div class="cert__actions"><button class="btn btn--ghost" data-c="close">닫기</button><button class="btn btn--primary" data-c="save">저장 · 공유</button></div>`;
  el.querySelector('[data-c="close"]').onclick = close;
  el.querySelector('[data-c="save"]').onclick = () => saveCert(canvas, bol.name).catch(() => {});
  // 증명서가 자리 잡고 나면 마지막에 발도장을 꾹
  const paw = el.querySelector('.cert__paw');
  el.querySelector('.cert__img').decode().catch(() => {}).then(() => setTimeout(() => {
    paw.classList.add('is-pressed');
    setTimeout(() => navigator.vibrate?.(18), 380);
  }, 700));
  return close;
}
