import { chromium } from 'playwright';
const OUT = '/tmp/claude-0/s/712691199616/scratchpad/fund/shots/';
const URL = 'http://localhost:5173/';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, recordVideo: { dir: OUT + 'rec/', size: { width: 780, height: 1688 } } });
// 진짜 하늘 사진 (funding/assets/skies) 을 앱 주소로 흘려 넣는다
await ctx.route('**/__skies/*', (r) => r.fulfill({ path: '/home/user/SkyZip/funding/assets/skies/' + r.request().url().split('/').pop(), contentType: 'image/jpeg' }));
await ctx.addInitScript(() => {
  const N = { dawn: 2, morning: 4, noon: 3, evening: 6, night: 2, snow: 1 };
  window.paintSky = async (c, slot, seed) => {
    const im = new Image(); im.src = slot.includes('-') ? `/__skies/${slot}.jpg` : `/__skies/${slot}-${(seed % N[slot]) + 1}.jpg`; await im.decode();
    const x = c.getContext('2d'), s = Math.max(c.width / im.width, c.height / im.height);
    x.drawImage(im, (c.width - im.width * s) / 2, (c.height - im.height * s) / 2, im.width * s, im.height * s);
  };
});
await ctx.addInitScript(() => {
  // 카메라 대신 저녁 하늘을 비추는 가짜 영상
  navigator.mediaDevices.getUserMedia = async () => {
    const c = document.createElement('canvas'); c.width = 720; c.height = 960;
    await window.paintSky(c, 'evening', 1);
    const s = c.captureStream(5);
    setInterval(() => { const x = c.getContext('2d'); x.globalAlpha = 0.02; x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); }, 200);
    return s;
  };
  document.addEventListener('DOMContentLoaded', () => {
    const lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=block'; document.head.append(lk);
    const st = document.createElement('style'); st.textContent = '.debug{display:none!important} .toast{display:none!important} .fortune-btn{display:none!important}'; document.head.append(st);
  });
});
const p = await ctx.newPage();
await p.clock.setFixedTime(new Date('2026-12-12T17:42:00'));
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const shot = async (n, wait = 900) => { await p.waitForTimeout(wait); await p.screenshot({ path: OUT + n + '.png' }); console.log('shot', n); };

await p.goto(URL);
await p.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('haneul-chaejip'); });
await p.evaluate(() => { localStorage.setItem('hc.onboarded', '1'); localStorage.setItem('hc.debug', '1'); localStorage.setItem('hc.debugSlot', 'evening'); localStorage.setItem('hc.guideShown', '1'); localStorage.setItem('hc.pro', '1'); });
await p.reload(); await p.waitForTimeout(800);

// ── 데이터 심기 ──
await p.evaluate(async () => {
  const { db, flags, uid } = await import('/js/db.js');
  const { dominantColor } = await import('/js/color.js');
  const { dateKey } = await import('/js/ui.js');
  const store = await import('/js/store.js');
  const HOUR = { dawn: 5, morning: 8, noon: 13, evening: 17, night: 21 };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const memos = {
    'evening-0': '퇴근길 노을, 오늘도 수고했어', 'noon-1': '구름이 고양이 모양이었다', 'dawn-3': '알람보다 먼저 깬 아침',
    'night-2': '달이 웃는 것 같던 밤', 'morning-4': '출근길 횡단보도에서 찰칵', 'evening-12': '하늘이 불타고 있다.',
  };
  let seed = 1;
  const add = async (daysAgo, slot, bottle = true, img = slot) => {
    const d = new Date(today); d.setDate(d.getDate() - daysAgo); d.setHours(HOUR[slot], 10 + (seed % 40));
    const c = document.createElement('canvas'); c.width = 720; c.height = 960;
    await window.paintSky(c, img, seed++);
    const { color } = dominantColor(c);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
    const ts = d.getTime(), date = dateKey(d);
    const photo = { id: uid(), ts, date, slot, color, memo: memos[`${slot}-${daysAgo}`] ?? '', bottled: bottle, blob };
    await db.put('photos', photo);
    if (!bottle) return null;
    const bt = { id: uid(), photoId: photo.id, ts, date, slot, color, usedBy: null };
    await db.put('bottles', bt);
    return bt.id;
  };
  const B = {};
  const plan = [
    [9, 'evening'], [9, 'night'], [9, 'morning'], [8, 'evening'], [8, 'noon'], [8, 'night'],
    [7, 'morning'], [7, 'evening'], [7, 'night'], [6, 'dawn'], [6, 'noon'], [6, 'night'],
    [5, 'dawn'], [5, 'morning'], [5, 'evening'], [4, 'dawn'], [4, 'morning'], [4, 'noon'],
    [3, 'dawn'], [3, 'noon'], [3, 'evening'], [2, 'morning'], [2, 'noon'], [2, 'night'],
    [1, 'morning'], [1, 'noon'], [1, 'evening'], [0, 'morning'], [0, 'noon'],
    [10, 'dawn'], [10, 'morning'], [10, 'night'], [11, 'noon'], [11, 'night'],
  ];
  B.snow = [await add(11, 'morning', true, 'snow')]; // 첫눈 온 날 아침
  B.glow = [await add(12, 'evening', true, 'evening-4'), await add(13, 'evening', true, 'evening-glow'), await add(14, 'evening', true, 'evening-3')];
  B.off = [await add(15, 'morning', true, 'morning-1'), await add(15, 'evening', true, 'evening-5'), await add(15, 'night', true, 'night-2')];
  for (const [d, s] of plan) (B[s] ??= []).push(await add(d, s));
  await add(0, 'evening', false); // 오늘 저녁 (사진만)
  const take = (s) => B[s].shift();
  const cats = [
    ['firstsnow', '첫눈이', 'gradient', ['snow', 'noon', 'night']],
    ['glow', '노을이', 'photo', ['glow', 'glow', 'glow'], 1],
    ['glutton', '모찌', 'gradient-pattern', ['noon', 'noon', 'noon']],
    ['sleepy', '꿈뭉치', 'gradient', ['night', 'night', 'night']],
    ['offwork', '퇴근이', 'photo-pattern', ['off', 'off', 'off'], 1],
    ['insomnia', '꾸벅이', 'gradient', ['dawn', 'morning', 'night']],
    ['day', '하루', 'gradient', ['morning', 'noon', 'evening']],
    ['chirp', '짹짹이', 'photo', ['dawn', 'dawn', 'dawn']],
    ['diligent', '부지', 'gradient', ['dawn', 'morning', 'noon']],
  ];
  for (const [sp, name, tier, slots, want] of cats) {
    flags.set('debugTier', tier); flags.set('debugSpecies', sp);
    const ids = slots.map(take);
    let res;
    do res = await store.preview(ids); while (want != null && res.look.photoFrom !== want);
    await store.hatch({ ...res, species: sp }, name);
  }
  flags.set('debugTier', ''); flags.set('debugSpecies', '');
  // 시연용 생김새: 자연의 색으로 골고루 + 무늬
  const pat = (n, color) => ({ n, color, from: 'sky' });
  const CURATED = {
    첫눈이: { fill: ['#A9BFE6', '#CCD9F2', '#EEF2FB'] },
    모찌: { fill: ['#F4C25A', '#F8D88E', '#FBEBC3'], pattern: pat(1, '#F09A6A') },
    꿈뭉치: { fill: ['#8F87C9', '#B8AEE1', '#E6D5EF'], pattern: pat(2, '#F7E8B4') },
    퇴근이: { pattern: pat(2, '#FFF0D6') },
    꾸벅이: { fill: ['#93CF8F', '#BFE4B0', '#E8F5DA'], pattern: pat(1, '#FFFFFF') },
    하루: { fill: ['#2F78CF', '#5C9BE0', '#9DC6EF'] },
    짹짹이: { fill: ['#EE9FB1', '#F5C2CD', '#FBE4E9'], pattern: pat(2, '#FFF3E8') },
    부지: { fill: ['#F2A06C', '#F6C49A', '#FBE2C8'], pattern: pat(2, '#FFF6E6') },
  };
  for (const b of await store.boltagus()) {
    const c = CURATED[b.name];
    if (!c) continue;
    const look = { ...b.look };
    if (c.fill) Object.assign(look, { fill: c.fill, photo: null, photoFrom: null });
    if ('pattern' in c) look.pattern = c.pattern;
    look.tier = (look.photo ? 'photo' : 'gradient') + (look.pattern ? '-pattern' : '');
    await db.put('boltagus', { ...b, look });
  }
  // 다이어리
  const notes = [
    [0, 'sun', '조금 지침', '출근길 햇살이 눈부셨다. 오늘따라 햇살이 유난히 눈부시게 빛나는 것 같다. 물결에 반사되어 반짝이는 햇살이 아름다워서 한참을 바라봤다. 그것만으로 괜히 조금 괜찮아졌다'],
    [1, 'sun', '산책', '점심 먹고 회사 앞을 한 바퀴. 구름이 꼭 고양이 같아서 혼자 웃었다.'],
    [2, 'cloud', '느긋', '주말. 창문 열고 하늘만 오래 봤다.'],
    [3, 'sun', '뿌듯', '새벽에 일어나서 하늘을 담았다. 세상이 아직 자는 시간.'],
    [11, 'snow', '설렘', '첫눈! 출근길 화단에 눈이 소복이 쌓여 있었다.'],
  ];
  for (const [d, weather, mood, note] of notes) {
    const dt = new Date(today); dt.setDate(dt.getDate() - d);
    await db.put('days', { date: dateKey(dt), weather, mood, note, coinPaid: true });
  }
  let bols = await store.boltagus();
  for (const [i, b] of bols.entries()) {
    const d = new Date(today); d.setDate(d.getDate() - [11, 9, 8, 7, 6, 5, 4, 3, 2][i]); d.setHours(18, 20 + i);
    await db.put('boltagus', { ...b, born: d.getTime(), pets: [60, 40, 30, 20, 25, 10, 8, 5, 3][i] });
  }
  bols = await store.boltagus();
  flags.set('coins', '260');
  flags.set('decorOwned', JSON.stringify(['rug', 'cushion', 'yarn', 'bowls', 'bookshelf']));
  flags.set('decorPlaced', JSON.stringify(['rug', 'cushion', 'yarn', 'bowls', 'bookshelf']));
  flags.set('playIds', JSON.stringify(bols.slice(0, 5).map((b) => b.id)));
});
console.log('seeded');

// 1 홈 (구름 카메라)
await p.goto(URL + '#/home'); await p.reload(); await shot('01-home', 2000);

// 2 촬영 → 결과
await p.click('.shutter'); await p.waitForTimeout(1500);
await p.click('[data-act=write]'); await p.fill('.oneline__form input', '오늘 무심코 올려다 본 하늘이 맑고 파래서...'); await p.keyboard.press('Enter');
await shot('02-capture', 1800);
// 3 다이어리
await p.goto(URL + '#/diary'); await shot('03-diary', 1500);
// 4 보관함
await p.goto(URL + '#/storage/0'); await shot('04-storage', 1200);
// 5 놀이터
await p.goto(URL + '#/storage/1'); await p.waitForTimeout(800); await p.evaluate(() => { const w = document.querySelector('.playground__window'); w.style.background = 'url(/__skies/evening-glow.jpg) center 35% / cover no-repeat'; w.hidden = false; }); await shot('05-playground', 3500);
await p.evaluate(() => document.querySelector('.critter__fortune').click()); await shot('12-fortune', 2200); await p.click('.fortune__ok'); await p.waitForTimeout(500);
// 6 꾸미기 시트 + 미리보기
await p.click('[data-act=decor]'); await p.waitForTimeout(500); await p.click('[data-item=tower]'); await shot('06-decor', 1200);
await p.evaluate(async () => { const { setBacker } = await import('/js/shop.js'); setBacker(true); }); await p.goto(URL + '#/storage/0'); await p.goto(URL + '#/storage/1'); await p.waitForTimeout(800); await p.evaluate(() => { const w = document.querySelector('.playground__window'); w.style.background = 'url(/__skies/evening-glow.jpg) center 35% / cover no-repeat'; w.hidden = false; }); await shot('13-trophy', 3500); await p.evaluate(async () => { const { setBacker } = await import('/js/shop.js'); setBacker(false); });
// 7 도감
await p.goto(URL + '#/dex'); await shot('07-dex', 1200);
// 8 카드 (첫눈이) + 탄생 증명서
const id = await p.evaluate(async () => (await (await import('/js/store.js')).boltagus()).find((b) => b.name === '첫눈이').id);
await p.goto(URL + '#/boltagu/' + id); await shot('08-card', 1500);
await p.click('[data-act=cert]'); await shot('11-cert', 2500);
await p.evaluate(async () => {
  const { db } = await import('/js/db.js'); const { drawCert } = await import('/js/cert.js');
  const bol = (await (await import('/js/store.js')).boltagus()).find((b) => b.name === '첫눈이');
  window.__cert = (await drawCert(bol)).toDataURL('image/png');
});
const data = await p.evaluate(() => window.__cert);
(await import('fs')).writeFileSync(OUT + 'cert-full.png', Buffer.from(data.split(',')[1], 'base64'));
// 9 뷰어 (사진 + 한 줄)
const pid = await p.evaluate(async () => (await (await import('/js/store.js')).photos()).find((x) => x.memo === '하늘이 불타고 있다.').id);
await p.goto(URL + '#/viewer/' + pid); await shot('09-viewer', 1200);
// 고양이 투명 PNG 뽑기
await p.setViewportSize({ width: 1000, height: 760 });
await p.goto(URL + '#/home'); await p.waitForTimeout(800);
const n = await p.evaluate(async () => {
  const { face } = await import('/js/ui.js'); const { lookOf } = await import('/js/look.js');
  const bols = await (await import('/js/store.js')).boltagus();
  document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';
  document.getElementById('app').style.display = 'none';
  const box = document.createElement('div'); box.id = 'ex'; box.style.cssText = 'position:fixed;inset:0;display:flex;flex-wrap:wrap;gap:0;z-index:999';
  box.innerHTML = bols.map((b, i) => `<div class="ex" data-name="${b.name}" style="padding:16px">${face(lookOf(b), { size: 'xl' })}</div>`).join('')
    + `<div class="ex" data-name="silhouette" style="padding:16px">${face(undefined, { size: 'xl', silhouette: true })}</div>`
    + [3, 4, 5, 6, 7].map((pose) => `<div class="ex" data-name="design-${pose}" style="padding:16px">${face({ tier: 'solid', pose, fill: ['#A9C4DC'], pattern: null, photo: null }, { size: 'xl' })}</div>`).join('');
  document.body.append(box);
  return bols.length + 6;
});
await p.waitForTimeout(800);
for (let i = 0; i < n; i++) {
  const el = p.locator('.ex').nth(i);
  const name = await el.getAttribute('data-name');
  await el.screenshot({ path: OUT + 'cat-' + i + '.png', omitBackground: true });
  console.log('cat', i, name);
}

// ── 실제 앱 연출 녹화 (새 페이지 = 새 영상 파일) ──
const q = await ctx.newPage(); const T0 = Date.now(); const marks = {};
const mark = (k) => { marks[k] = (Date.now() - T0) / 1000; console.log('mark', k, marks[k]); };
await q.clock.setFixedTime(new Date('2026-12-12T17:42:00'));
await q.goto(URL + '#/home'); await q.waitForTimeout(2500); mark('home');
await q.click('.shutter'); mark('shutter'); await q.waitForTimeout(1600);
await q.click('[data-act=write]'); await q.waitForTimeout(500); mark('typeStart'); await q.type('.oneline__form input', '오늘 무심코 올려다 본 하늘이 맑고 파래서...', { delay: 140 }); mark('typeEnd'); await q.waitForTimeout(500); await q.keyboard.press('Enter');
await q.waitForTimeout(1200); mark('result'); await q.screenshot({ path: OUT + '02-capture.png' });
await q.waitForTimeout(800); mark('save'); await q.click('[data-act=save]');
await q.waitForTimeout(4600); mark('homeBack'); await q.waitForTimeout(1200);
await q.goto(URL + '#/storage/0'); await q.waitForTimeout(1500);
const pick = await q.evaluate(async () => {
  const st = await import('/js/store.js');
  const ph = (await st.photos()).filter((x) => x.memo.startsWith('오늘 무심코')).sort((a, b) => b.ts - a.ts)[0];
  const ids = [...document.querySelectorAll('.jar')].map((j) => j.dataset.id);
  const { db } = await import('/js/db.js');
  const bts = await st.bottles();
  const mine = bts.find((x) => x.photoId === ph.id).id;
  const others = bts.filter((x) => ids.includes(x.id) && x.id !== mine && x.slot === 'evening').map((x) => x.id);
  return [mine, ...others.slice(0, 2)];
});
console.log('pick', pick);
for (const id of pick) { await q.click(`.jar[data-id="${id}"]`); await q.waitForTimeout(350); }
await q.evaluate(() => { localStorage.setItem('hc.debugTier', 'photo'); window.__r = Math.random; Math.random = () => 0.1; setTimeout(() => { Math.random = window.__r; }, 1500); });
await q.waitForTimeout(500); mark('make'); await q.click('[data-act=make]');
await q.waitForTimeout(9000); mark('born'); await q.screenshot({ path: OUT + '10-birth.png' });
const rect = await q.evaluate(() => { const r = document.querySelector('.birth .face, .face').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
await q.waitForTimeout(5000); mark('end');
const born = await q.evaluate(() => {
  const f = document.querySelector('.birth .face') ?? document.querySelector('.face');
  const html = f.outerHTML.replace(/class="face /, 'class="face face--xl ');
  document.body.innerHTML = `<div id="bx" style="position:fixed;left:0;top:0;width:${f.offsetWidth}px;height:${f.offsetHeight}px">${f.outerHTML}</div>`;
  document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';
  const g = document.querySelector('#bx .face'); g.style.animation = 'none'; g.style.transform = 'none';
  return document.querySelector('.birth__name, h2, .birth__title')?.textContent ?? 'born';
});
await q.waitForTimeout(600); await q.locator('#bx').screenshot({ path: OUT + 'born.png', omitBackground: true });
(await import('fs')).writeFileSync(OUT + 'marks.json', JSON.stringify({ marks, rect, born }, null, 1));
const vpath = await q.video().path(); await q.close(); console.log('video', vpath);
(await import('fs')).copyFileSync(vpath, OUT + 'flow.webm');
console.log(errs.join('\n') || 'no errors');
await b.close();
