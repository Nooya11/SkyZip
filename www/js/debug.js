// ?debug 로 열거나 홈 제목 7번 탭으로 켜는 테스트 패널: 시간대 강제 · 가짜 하늘 병 만들기 · 초기화
import { db, flags, uid } from './db.js';
import { hex } from './color.js';
import { SLOTS, SPECIES } from './species.js';
import { TIERS } from './look.js';
import { dateKey } from './ui.js';

// 시간대별 대략적인 하늘색 — 가짜 사진을 그릴 때 쓴다
const SKY = {
  dawn: ['#3E4A6B', '#B79AB8'], morning: ['#7FB3E0', '#D6E8F5'], noon: ['#5E9FDB', '#BFDDF6'],
  evening: ['#F0A070', '#6C6FA0'], night: ['#141A33', '#3A3F66'],
};

export function mountDebug() {
  const el = document.createElement('aside');
  el.className = 'debug';
  el.innerHTML = `
    <b>debug</b>
    <label>시간대 <select>${['', ...SLOTS.map((s) => s.id)].map((id) =>
      `<option value="${id}">${id ? SLOTS.find((s) => s.id === id).name : '실제 시각'}</option>`).join('')}</select></label>
    <label>생김새 <select class="debug__tier">${['', ...TIERS.map((t) => t.id)].map((id) =>
      `<option value="${id}">${id ? TIERS.find((t) => t.id === id).name : '확률대로'}</option>`).join('')}</select></label>
    <label>종 <select class="debug__sp">${['', ...SPECIES.map((t) => t.id)].map((id) =>
      `<option value="${id}">${id ? SPECIES.find((t) => t.id === id).name : '규칙대로'}</option>`).join('')}</select></label>
    <button data-d="fake">가짜 병 +1 (선택 시간대)</button>
    <button data-d="twins">같은 종 3마리 태어나기</button>
    <button data-d="coins">코인 +500</button>
    <button data-d="backer">후원자 켜기/끄기</button>
    <button data-d="pro">Pro 켜기/끄기</button>
    <button data-d="off">테스트 모드 끄기</button>
    <button data-d="reset">전체 초기화</button>`;
  document.body.append(el);
  const sel = el.querySelector('select');
  sel.value = flags.get('debugSlot') || '';
  sel.onchange = () => { flags.set('debugSlot', sel.value); location.reload(); };
  const tierSel = el.querySelector('.debug__tier');
  tierSel.value = flags.get('debugTier') || '';
  tierSel.onchange = () => flags.set('debugTier', tierSel.value);
  const spSel = el.querySelector('.debug__sp');
  spSel.value = flags.get('debugSpecies') || '';
  spSel.onchange = () => flags.set('debugSpecies', spSel.value);

  // 선택 시간대의 가짜 하늘 사진 + 병 하나를 만든다
  async function fakeBottle(slot) {
      const [a, b] = SKY[slot];
      const jitter = (h) => hex(h.match(/\w\w/g).map((x) => Math.max(0, Math.min(255, parseInt(x, 16) + (Math.random() * 40 - 20)))));
      const c = document.createElement('canvas');
      c.width = 600; c.height = 700;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 700);
      g.addColorStop(0, jitter(a)); g.addColorStop(1, jitter(b));
      ctx.fillStyle = g; ctx.fillRect(0, 0, 600, 700);
      const { dominantColor } = await import('./color.js');
      const { color } = dominantColor(c);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8));
      const ts = Date.now();
      const photo = { id: uid(), ts, date: dateKey(), slot, color, memo: '', bottled: true, blob };
      await db.put('photos', photo);
      const bottle = { id: uid(), photoId: photo.id, ts, date: 'debug', slot, color, usedBy: null };
      await db.put('bottles', bottle);
      return bottle.id;
  }

  el.onclick = async (e) => {
    const d = e.target.dataset.d;
    if (d === 'fake') { await fakeBottle(sel.value || 'noon'); location.reload(); }
    if (d === 'twins') {
      e.target.textContent = '태어나는 중…';
      const { preview, hatch } = await import('./store.js');
      const { speciesById } = await import('./species.js');
      const slot = sel.value || 'noon';
      let species = null;
      for (let i = 0; i < 3; i++) {
        const ids = [await fakeBottle(slot), await fakeBottle(slot), await fakeBottle(slot)];
        const res = await preview(ids);
        species ??= res.species; // 세 마리 모두 첫 번째와 같은 종으로
        await hatch({ ...res, species }, `${speciesById(species).name.replace('하늘냥이', '').trim()}${i + 1}`);
      }
      location.hash = '#/storage';
      location.reload();
    }
    if (d === 'coins') { const { addCoins } = await import('./shop.js'); addCoins(500); }
    if (d === 'pro') { const { flags } = await import('./db.js'); flags.set('pro', flags.get('pro') === '1' ? '0' : '1'); location.reload(); }
    if (d === 'backer') { const { isBacker, setBacker } = await import('./shop.js'); setBacker(!isBacker()); location.reload(); }
    if (d === 'off') { flags.set('debug', '0'); location.replace(location.pathname + '#/home'); location.reload(); }
    if (d === 'reset' && confirm('모든 데이터를 지울까요?')) {
      await db.clear();
      flags.clear();
      location.hash = '';
      location.reload();
    }
  };
}
