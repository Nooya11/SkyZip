// 탄생 증명서: 한 장의 이미지로 그려서 화면에 보여주고, 그대로 저장/공유한다.
// 같은 하늘은 다시 오지 않으니까 — 세 하늘 사진, 태어난 시각, 하늘 지문(세 색 코드)이 그 아이만의 증표.
import { db } from './db.js';
import { lookOf } from './look.js';
import { dexNo, slotName, speciesById } from './species.js';
import { together } from './store.js';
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

const center = (ctx, text, y, font, color = INK) => { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, W / 2, y); };

export async function drawCert(bol) {
  await Promise.all([`700 64px ${TITLE}`, `400 30px ${TITLE}`, `400 34px ${HAND}`, `400 26px ${STAMP}`].map((f) => document.fonts.load(f, '하늘냥이ZIP0')));
  const sp = speciesById(bol.species);
  const look = lookOf(bol);
  const photos = await Promise.all(bol.photoIds.map((id) => db.get('photos', id)));
  const imgs = await Promise.all(photos.map((p) => (p?.blob ? loadImg(URL.createObjectURL(p.blob)) : null)));
  const born = new Date(bol.born);
  const { days, level, label } = together(bol);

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

  // 하늘 지문: 세 병의 색
  center(ctx, '하늘 지문', 1312, `700 30px ${TITLE}`);
  const colors = photos.map((p) => p?.color ?? bol.color);
  const cw = 250, cx0 = (W - cw * 3) / 2;
  colors.forEach((col, i) => {
    const x = cx0 + i * cw + cw / 2;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - 70, 1360, 18, 0, Math.PI * 2); ctx.fill();
    ctx.font = `400 26px ${STAMP}`; ctx.fillStyle = INK; ctx.textAlign = 'left';
    ctx.fillText(col.toUpperCase(), x - 40, 1369);
  });

  center(ctx, '같은 하늘은 다시 오지 않아요. 그래서 이 아이도 세상에 하나뿐이에요.', 1438, `400 34px ${HAND}`, INK);
  center(ctx, `함께한 지 D+${days} · ${'♥'.repeat(level)}${'♡'.repeat(5 - level)} ${label}`, 1484, `400 26px ${TITLE}`, INK2);

  // 도장
  ctx.save();
  ctx.translate(W - 170, 200); ctx.rotate(-0.18);
  ctx.strokeStyle = '#C2553F'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#C2553F'; ctx.textAlign = 'center';
  ctx.font = `700 26px ${TITLE}`; ctx.fillText('하늘냥이', 0, -4);
  ctx.font = `400 20px ${STAMP}`; ctx.fillText('ZIP', 0, 26);
  ctx.restore();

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
  const canvas = await drawCert(bol);
  el.innerHTML = `<div class="cert__paper"><img src="${canvas.toDataURL('image/png')}" alt="${bol.name} 탄생 증명서"></div>
    <div class="cert__actions"><button class="btn btn--ghost" data-c="close">닫기</button><button class="btn btn--primary" data-c="save">저장 · 공유</button></div>`;
  el.querySelector('[data-c="close"]').onclick = close;
  el.querySelector('[data-c="save"]').onclick = () => saveCert(canvas, bol.name).catch(() => {});
  return close;
}
