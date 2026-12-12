// 하늘냥이 카드: 도감 한 장처럼
import { db, photoURL } from '../db.js';
import { back, go } from '../nav.js';
import { dexNo, recipe, slotName, speciesById } from '../species.js';
import { pet, rename, together } from '../store.js';
import { openCert } from '../cert.js';
import { lookOf, stars, tierById } from '../look.js';
import { $, ICON, esc, face, hm, longDate, dateKey, rareMark, shortDate } from '../ui.js';

export async function render(root, [id]) {
  const bol = await db.get('boltagus', id);
  if (!bol) return go('storage', { replace: true });
  const sp = speciesById(bol.species);
  const look = lookOf(bol);
  const skies = await Promise.all(bol.photoIds.map((pid) => db.get('photos', pid)));
  root.style.setProperty('--c', bol.color);

  root.innerHTML = `
    <header class="bar bar--paper">
      <button class="bar__btn" data-act="back">${ICON.back}</button>
      <span class="bar__title">하늘냥이 카드</span>
      <span class="bar__btn"></span>
    </header>
    <article class="card">
      <p class="card__no">No.${dexNo(sp.id)} · ${sp.name}${sp.kind === 'hidden' ? ' <em>HIDDEN</em>' : ''}</p>
      <div class="card__hero">${face(look, { size: 'xl' })}</div>
      <button class="card__name" data-act="rename" title="이름 바꾸기">${rareMark(look)}${esc(bol.name)}</button>
      <div class="card__bond">
        <span>함께한 지 <b>D+${together(bol).days}</b></span>
        <span class="bond" aria-label="애정 ${together(bol).level}단계">${'<i class="on">♥</i>'.repeat(together(bol).level)}${'<i>♥</i>'.repeat(5 - together(bol).level)}<em>${together(bol).label}</em></span>
      </div>
      <dl class="card__facts">
        <div><dt>탄생일</dt><dd>${longDate(dateKey(new Date(bol.born)))}</dd></div>
        <div><dt>재료</dt><dd>${recipe(sp)}</dd></div>
        <div><dt>생김새</dt><dd class="rarity rarity--${look.tier}">${stars(look.tier) ? `<span>${stars(look.tier)}</span>` : ''}${tierById(look.tier).name}</dd></div>
        <div><dt>빛깔</dt><dd><span class="mini-drop" style="--c:${bol.color}"></span>${bol.color.toUpperCase()}</dd></div>
      </dl>
      <p class="card__desc">${sp.desc}</p>
      <h4 class="card__sub">재료가 된 하늘</h4>
      <div class="card__skies">
        ${skies.map((p) => p ? `<button class="sky" data-photo="${p.id}">
          <img src="${photoURL(p)}" alt="">
          <span>${shortDate(p.date)} ${slotName(p.slot)} ${hm(p.ts)}</span>
        </button>` : '').join('')}
      </div>
      <button class="btn btn--ghost btn--wide card__cert" data-act="cert">${ICON.book} 탄생 증명서 보기</button>
    </article>`;

  root.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-act], [data-photo]');
    if (!t) return;
    if (t.dataset.photo) go(`viewer/${t.dataset.photo}`);
    if (t.dataset.act === 'back') back('storage');
    if (t.dataset.act === 'cert') openCert({ ...bol, ...(await db.get('boltagus', bol.id)) });
    if (t.dataset.act === 'rename') {
      const name = prompt('새 이름', bol.name)?.trim();
      if (name) { bol.name = name.slice(0, 10); await rename(bol.id, bol.name); t.innerHTML = rareMark(look) + esc(bol.name); }
    }
  });
  $('.card__hero .face', root).addEventListener('click', (e) => {
    e.currentTarget.classList.remove('petted'); void e.currentTarget.offsetWidth; e.currentTarget.classList.add('petted');
    pet(bol.id);
  });
}
