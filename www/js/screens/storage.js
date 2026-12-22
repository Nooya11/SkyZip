// 보관함 ⇄ 놀이터 (옆으로 넘기기)
import { back, go } from '../nav.js';
import { slotName, speciesById } from '../species.js';
import { boltagus, freeBottles, pet, photos, state } from '../store.js';
import { $, $$, COIN, ICON, bottle, dateKey, esc, face, josa, modal, rareMark, shortDate, toast } from '../ui.js';
import { lookOf } from '../look.js';
import { DECOR, playMax, REWARD, buy, coins, decorById, owned, placed, playIds, sellBottle, setPlayIds, togglePlaced } from '../shop.js';
import { ART } from '../decor-art.js';
import { FORTUNE_ICON, fortuneOf, openFortune, seenToday } from '../fortune.js';

const PET_LINES = ['헤헤', '쫀득', '더 해줘', '간지러워', '좋아…', '♪'];

export async function render(root, [page]) {
  let [free, bols] = await Promise.all([freeBottles(), boltagus()]);
  state.selected = state.selected.filter((id) => free.some((b) => b.id === id));

  root.innerHTML = `
    <header class="bar bar--paper">
      <button class="bar__btn" data-act="back">${ICON.back}</button>
      <nav class="tabs"><button data-page="0">보관함</button><button data-page="1">놀이터</button></nav>
      <span class="bar__btn coin-chip">${COIN}<b>${coins()}</b></span>
    </header>

    <div class="pager">
      <section class="pager__page shelfroom">
        <h3 class="section-title">모은 병 <small>${free.length}</small></h3>
        ${free.length ? `<div class="jar-grid">
          ${free.map((b) => `<button class="jar" data-id="${b.id}">
            ${bottle({ size: 'sm', color: b.color })}
            <span class="jar__meta">${shortDate(b.date)}<br>${slotName(b.slot)}</span>
            <i class="jar__no"></i>
          </button>`).join('')}
        </div>` : '<p class="empty">아직 모은 병이 없어요.<br>홈에서 하늘을 채집해 병에 담아보세요.</p>'}

        <h3 class="section-title">태어난 하늘냥이 <small>${bols.length}</small></h3>
        ${bols.length ? `<div class="bol-grid">
          ${bols.slice().reverse().map((b) => `<button class="bol" data-bol="${b.id}">
            ${face(lookOf(b), { size: 'sm' })}
            <span>${rareMark(lookOf(b))}${esc(b.name)}</span>
          </button>`).join('')}
        </div>` : '<p class="empty">병 세 개로 첫 번째 하늘냥이를 만들어보세요.</p>'}

        <div class="backup-row">
          <button data-act="backup">백업 파일 만들기</button><span>·</span><button data-act="restore">백업 불러오기</button>
          <input type="file" accept=".json,application/json" hidden class="backup-file">
        </div>

        <div class="actionbar">
          <div class="actionbar__picked"></div>
          <button class="btn btn--sell" data-act="sell" hidden>팔기</button>
          <button class="btn btn--primary" data-act="make">하늘냥이 만들기</button>
        </div>
      </section>

      <section class="pager__page playground">
        <div class="playground__scene">
          <div class="playground__window" hidden></div>
          <div class="playground__decor"></div>
          <div class="playground__field"></div>
          ${bols.length ? '' : '<p class="empty playground__empty">여기는 하늘냥이들이 노는 곳이에요.<br>아직은 조용하네요.</p>'}
        </div>
        <div class="play-dock">
          <button class="dex-btn" data-act="dex" aria-label="하늘냥이 도감">${ICON.book}<span>도감</span></button>
          <button class="dex-btn" data-act="friends" aria-label="놀이터 친구 고르기">${ICON.paw}<span>친구들</span></button>
          <button class="dex-btn" data-act="decor" aria-label="꾸미기">${ICON.brush}<span>꾸미기</span></button>
        </div>
        <div class="sheet" hidden>
          <div class="sheet__head"><b class="sheet__title"></b><span class="coin-chip">${COIN}<b>${coins()}</b></span>
            <button class="icon-btn" data-act="close-sheet" aria-label="닫기">${ICON.close}</button></div>
          <p class="sheet__hint"></p>
          <div class="sheet__grid"></div>
        </div>
      </section>
    </div>`;

  // ── 페이저 ──
  const pager = $('.pager', root);
  const tabs = $$('.tabs button', root);
  const syncTabs = () => {
    const i = Math.round(pager.scrollLeft / pager.clientWidth);
    tabs.forEach((t, k) => t.classList.toggle('on', k === i));
  };
  pager.addEventListener('scroll', syncTabs, { passive: true });
  tabs.forEach((t) => (t.onclick = () => pager.scrollTo({ left: t.dataset.page * pager.clientWidth, behavior: 'smooth' })));
  if (page === '1') requestAnimationFrame(() => { pager.scrollLeft = pager.clientWidth; syncTabs(); });
  syncTabs();

  // ── 병 고르기 (최대 3) ──
  const refresh = () => {
    $$('.jar', root).forEach((j) => {
      const n = state.selected.indexOf(j.dataset.id);
      j.classList.toggle('is-picked', n >= 0);
      $('.jar__no', j).textContent = n >= 0 ? n + 1 : '';
    });
    const picked = state.selected.map((id) => free.find((b) => b.id === id));
    $('.actionbar__picked', root).innerHTML = [0, 1, 2].map((k) =>
      picked[k] ? `<span class="mini-drop" style="--c:${picked[k].color}"></span>` : '<span class="mini-drop is-empty"></span>').join('')
      + `<em>${picked.length}/3</em>`;
    const make = $('[data-act="make"]', root);
    make.disabled = picked.length !== 3;
    const sell = $('[data-act="sell"]', root);
    sell.hidden = picked.length === 0;
    sell.innerHTML = `팔기 ${COIN}${REWARD.sellBottle * picked.length}`;
    make.textContent = picked.length ? '만들기' : '하늘냥이 만들기';
    root.classList.toggle('has-picked', picked.length > 0);
  };
  refresh();

  root.addEventListener('click', (e) => {
    const jar = e.target.closest('.jar');
    if (jar) {
      const id = jar.dataset.id;
      if (state.selected.includes(id)) state.selected = state.selected.filter((x) => x !== id);
      else if (state.selected.length >= 3) toast('병은 세 개까지 고를 수 있어요');
      else state.selected.push(id);
      return refresh();
    }
    const bol = e.target.closest('[data-bol]');
    if (bol) return go(`boltagu/${bol.dataset.bol}`);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') back();
    if (act === 'dex') go('dex');
    if (act === 'make' && state.selected.length === 3) go('birth');
    if (act === 'sell') sellPicked();
    if (act === 'backup') doBackup();
    if (act === 'restore') $('.backup-file', root).click();
  });

  // 안 쓰는 병 팔기: 병은 사라지고 사진은 다이어리에 남는다
  async function sellPicked() {
    const n = state.selected.length;
    const ok = await modal({
      title: `병 ${n}개를 팔까요?`,
      body: `코인 ${REWARD.sellBottle * n}개를 받아요.<br><small>사진은 다이어리에 그대로 남아요.</small>`,
      actions: [{ label: '그만두기', value: false }, { label: '팔기', value: true, primary: true }],
    });
    if (!ok) return;
    for (const id of state.selected) {
      await sellBottle(id);
      root.querySelector(`.jar[data-id="${id}"]`)?.remove();
    }
    free = free.filter((b) => !state.selected.includes(b.id));
    state.selected = [];
    $('.shelfroom .section-title small', root).textContent = free.length;
    toast(`코인 +${REWARD.sellBottle * n}`);
    refresh();
  }

  // 백업 · 불러오기 (다른 폰으로 이어하기)
  async function doBackup() {
    const { exportBackup } = await import('../backup.js');
    toast('백업 파일을 만드는 중…');
    try { await exportBackup(); } catch (err) {
      if (!/cancel/i.test(err?.message ?? '')) toast('백업을 만들지 못했어요');
    }
  }
  $('.backup-file', root).onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const { readBackup, restoreBackup } = await import('../backup.js');
    let data;
    try { data = await readBackup(file); } catch { return toast('하늘냥이 ZIP 백업 파일이 아니에요'); }
    const ok = await modal({
      title: '이 백업으로 바꿀까요?',
      body: `하늘냥이 ${data.boltagus.length}마리 · 사진 ${data.photos.length}장<br><small>지금 이 폰에 있는 기록은 지워져요.</small>`,
      actions: [{ label: '그만두기', value: false }, { label: '불러오기', value: true, primary: true }],
    });
    if (!ok) return;
    toast('불러오는 중…');
    await restoreBackup(data);
    location.hash = '#/home';
    location.reload();
  };

  // 코인 숫자는 어디서 바뀌든 따라간다
  const onCoins = (e) => $$('.coin-chip b', root).forEach((b) => (b.textContent = e.detail));
  document.addEventListener('coins', onCoins);

  // ── 놀이터 ──
  let ids = playIds().filter((id) => bols.some((b) => b.id === id));
  if (!ids.length && bols.length) { ids = bols.slice(-playMax()).map((b) => b.id); setPlayIds(ids); }
  const field = $('.playground__field', root);
  let stopPlay = playground(field, ids.map((id) => bols.find((b) => b.id === id)));
  const replay = () => { stopPlay(); stopPlay = playground(field, playIds().map((id) => bols.find((b) => b.id === id)).filter(Boolean)); };

  // ── 창문: 오늘 채집한 하늘이 비친다 (오늘 사진이 없으면 그려 둔 파란 하늘 그대로) ──
  let skyUrl = null;
  const today = (await photos()).filter((ph) => ph.date === dateKey() && ph.blob);
  if (today.length) {
    const last = today[today.length - 1];
    skyUrl = URL.createObjectURL(last.blob);
    const win = $('.playground__window', root);
    win.style.backgroundImage = `url("${skyUrl}")`;
    win.title = `오늘 ${slotName(last.slot)}의 하늘`;
    win.hidden = false;
  }

  // ── 꾸미기 · 친구들 시트 ──
  const pg = $('.playground', root);
  const sheet = $('.sheet', root);
  let mode = null; // 'decor' | 'friends'
  let preview = null; // 아직 안 산 템 미리보기
  const drawDecor = () => {
    const on = placed();
    const list = preview && !on.includes(preview) ? [...on, preview] : on;
    $('.playground__decor', root).innerHTML = list.map(decorById).filter(Boolean).sort((a, b) => a.z - b.z).map((d) => {
      const id = d.id;
      return `<div class="decor decor--${d.layer} ${id === preview && !owned().includes(id) ? 'is-preview' : ''}"
        style="--x:${d.x}%;--y:${d.y}%;--w:${d.w}%">${ART[id]}</div>`;
    }).join('');
  };
  const drawSheet = () => {
    const grid = $('.sheet__grid', sheet);
    if (mode === 'decor') {
      $('.sheet__title', sheet).textContent = '꾸미기';
      $('.sheet__hint', sheet).textContent = '눌러서 놓고, 한 번 더 누르면 치워요. 안 가진 건 미리 놓아볼 수 있어요.';
      const has = owned(), on = placed();
      grid.innerHTML = DECOR.map((d) => {
        const own = has.includes(d.id);
        const state = own ? (on.includes(d.id) ? 'is-on' : '') : (preview === d.id ? 'is-preview' : 'is-locked');
        return `<button class="item ${state} ${d.backer ? 'item--backer' : ''}" data-item="${d.id}">
          <span class="item__art">${ART[d.id]}</span>
          <span class="item__name">${d.name}</span>
          ${own ? `<span class="item__tag">${on.includes(d.id) ? '놓는 중' : '보관 중'}</span>`
            : d.backer ? '<span class="item__price item__price--backer">후원자 전용</span>'
              : preview === d.id ? `<span class="item__buy" data-buy="${d.id}">${COIN}${d.price} 사기</span>`
                : `<span class="item__price">${COIN}${d.price}</span>`}
        </button>`;
      }).join('');
      const p = preview && decorById(preview);
      if (p) $('.sheet__hint', sheet).textContent = p.backer ? `미리보기 · ${p.name} — 펀딩 후원자분들께 선물로 드려요` : `미리보기 · ${p.name} — ${p.desc}`;
    } else {
      $('.sheet__title', sheet).textContent = `놀이터 친구들 ${playIds().length}/${playMax()}`;
      $('.sheet__hint', sheet).textContent = `놀이터에 나올 아이를 ${playMax()}마리까지 골라요.`;
      const pick = playIds();
      grid.innerHTML = bols.length ? bols.slice().reverse().map((b) => `<button class="item item--cat ${pick.includes(b.id) ? 'is-on' : ''}" data-cat="${b.id}">
          <span class="item__art">${face(lookOf(b), { size: 'sm' })}</span>
          <span class="item__name">${rareMark(lookOf(b))}${esc(b.name)}</span>
          <i class="item__check">${pick.includes(b.id) ? pick.indexOf(b.id) + 1 : ''}</i>
        </button>`).join('') : '<p class="empty">아직 태어난 하늘냥이가 없어요.</p>';
    }
  };
  const openSheet = (m) => {
    mode = m; preview = null;
    sheet.hidden = false;
    requestAnimationFrame(() => pg.classList.add('is-sheet'));
    drawSheet(); drawDecor();
  };
  const closeSheet = () => {
    pg.classList.remove('is-sheet');
    preview = null; drawDecor();
    setTimeout(() => { if (!pg.classList.contains('is-sheet')) sheet.hidden = true; }, 300);
  };
  pg.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'decor' || act === 'friends') return openSheet(act);
    if (act === 'close-sheet') return closeSheet();
    const buyId = e.target.closest('[data-buy]')?.dataset.buy;
    if (buyId) {
      const d = decorById(buyId);
      if (coins() < d.price) return toast(`코인이 ${d.price - coins()}개 모자라요`);
      buy(buyId); preview = null;
      toast(`${josa(d.name, '을', '를')} 놀이터에 놓았어요`);
      return (drawSheet(), drawDecor());
    }
    const item = e.target.closest('[data-item]')?.dataset.item;
    if (item) {
      if (owned().includes(item)) togglePlaced(item);
      else preview = preview === item ? null : item; // 한 번 더 누르면 미리보기 끄기
      return (drawSheet(), drawDecor());
    }
    const cat = e.target.closest('[data-cat]')?.dataset.cat;
    if (cat) {
      const pick = playIds();
      if (pick.includes(cat)) setPlayIds(pick.filter((x) => x !== cat));
      else if (pick.length >= playMax()) return toast(`놀이터에는 ${playMax()}마리까지 나올 수 있어요`);
      else setPlayIds([...pick, cat]);
      drawSheet(); replay();
    }
  });
  drawDecor();

  return () => { stopPlay(); document.removeEventListener('coins', onCoins); if (skyUrl) URL.revokeObjectURL(skyUrl); };
}

// 하늘냥이들이 어슬렁거리는 곳. 톡 치면 쓰다듬기, 옆으로 끌면 볼이 쭈욱 늘어난다.
function playground(field, bols) {
  const timers = new Map(); // 하늘냥이별 다음 산책 타이머
  // 오늘의 운세는 놀이터 친구 중 한 마리가 머리에 이고 온다 (하루 동안 같은 아이)
  const luckyCat = bols.length ? Math.floor(fortuneOf().catSeed * bols.length) : -1;
  field.innerHTML = bols.map((b, i) => `<div class="critter" data-i="${i}" style="--x:${8 + ((i * 41) % 80)}%;--y:${(i * 29) % 60}%">
      <span class="critter__say"></span>
      ${i === luckyCat ? `<button class="critter__fortune ${seenToday() ? '' : 'is-new'}" aria-label="오늘의 하늘 운세">${FORTUNE_ICON}</button>` : ''}
      ${face(lookOf(b), { size: 'md' })}
      <span class="critter__name">${rareMark(lookOf(b))}${esc(b.name)}</span>
    </div>`).join('');

  $$('.critter', field).forEach((el, i) => {
    const body = $('.face', el);
    // 어슬렁
    const wander = () => {
      if (!el.classList.contains('is-held')) {
        const x = 4 + Math.random() * 84;
        const cur = parseFloat(el.style.getPropertyValue('--x'));
        el.classList.toggle('is-left', x < cur);
        el.style.setProperty('--x', x + '%');
        el.style.setProperty('--y', Math.random() * 62 + '%');
      }
      timers.set(i, setTimeout(wander, 3500 + Math.random() * 4000));
    };
    timers.set(i, setTimeout(wander, 600 + i * 400));

    // 볼 늘리기 / 쓰다듬기
    let x0 = null, pulled = false;
    const fb = $('.critter__fortune', el);
    if (fb) {
      fb.addEventListener('pointerdown', (e) => e.stopPropagation());
      fb.addEventListener('click', (e) => { e.stopPropagation(); fb.classList.remove('is-new'); openFortune(bols[i]); });
    }
    el.addEventListener('pointerdown', (e) => {
      x0 = e.clientX; pulled = false;
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-held');
      body.classList.remove('boing');
    });
    el.addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 6) pulled = true;
      if (!pulled) return;
      const s = 1 + Math.min(Math.abs(dx), 160) / 160 * 0.9;
      body.style.transformOrigin = dx > 0 ? 'left center' : 'right center';
      body.style.setProperty('--sx', s);
      body.style.setProperty('--sy', 1 - (s - 1) * 0.25);
      body.classList.toggle('pull-r', dx > 0);
      body.classList.toggle('pull-l', dx < 0);
    });
    const release = () => {
      if (x0 === null) return;
      x0 = null;
      el.classList.remove('is-held');
      if (pulled) {
        body.style.setProperty('--sx', 1);
        body.style.setProperty('--sy', 1);
        body.classList.remove('pull-l', 'pull-r');
        body.classList.add('boing');
        say(el, '말랑');
      } else {
        body.classList.remove('petted'); void body.offsetWidth; body.classList.add('petted');
        heart(el);
        pet(bols[i].id);
        say(el, PET_LINES[Math.floor(Math.random() * PET_LINES.length)]);
      }
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  });
  return () => timers.forEach((t) => clearTimeout(t));
}

function say(el, text) {
  const b = $('.critter__say', el);
  b.textContent = text;
  b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
}

function heart(el) {
  const h = document.createElement('span');
  h.className = 'heart';
  h.textContent = '♥';
  h.style.setProperty('--dx', (Math.random() * 40 - 20) + 'px');
  el.append(h);
  setTimeout(() => h.remove(), 1100);
}
