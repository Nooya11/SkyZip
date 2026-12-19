// 오늘의 하늘 운세 — 하늘냥이가 물어다 주는 오미쿠지(신사 운세 종이).
// 하루에 하나, 같은 날 다시 열어도 같은 운세. 폰마다 다른 운세가 나오도록 설치할 때 뽑은 소금(salt)을 섞는다.
import { flags } from './db.js';
import { SLOTS, slotName } from './species.js';
import { REWARD, addCoins } from './shop.js';
import { boltagus } from './store.js';
import { lookOf } from './look.js';
import { $, dateKey, esc, face, longDate } from './ui.js';

const GRADES = [ // [이름, 가중치] — 흉은 없다. 힐링 앱이니까.
  ['대길', 14], ['중길', 24], ['소길', 24], ['길', 26], ['말길', 12],
];

const LINES = [
  '오늘은 생각보다 괜찮은 하루가 될 거예요. 고개 한 번만 들어봐요.',
  '작은 일이 하나 잘 풀려요. 그게 오늘의 전부여도 충분해요.',
  '서두르지 않아도 돼요. 구름도 제 속도로 흘러가니까.',
  '반가운 연락이 올지도 몰라요. 먼저 해도 좋고요.',
  '오늘 본 하늘 하나가 오래 기억에 남을 거예요.',
  '조금 지쳐도 괜찮은 날이에요. 쉬는 것도 오늘 할 일이에요.',
  '평소에 지나치던 길에서 좋은 걸 발견해요.',
  '마음에 담아둔 말, 오늘은 꺼내도 괜찮아요.',
  '따뜻한 걸 마시면 운이 조금 더 좋아져요.',
  '누군가 오늘의 당신 덕분에 웃어요.',
  '계획대로 안 돼도 의외로 즐거운 쪽으로 흘러가요.',
  '늦게 일어났어도 하루는 아직 길어요.',
  '오늘은 좋아하는 노래를 한 곡 끝까지 들어봐요.',
  '창밖을 오래 볼수록 좋은 생각이 떠올라요.',
  '작은 친절을 받게 돼요. 고맙다고 꼭 말해줘요.',
  '해 질 녘에 기분 좋은 일이 하나 생겨요.',
  '어제보다 조금 더 가벼운 마음으로 걸을 수 있어요.',
  '오늘의 선택은 대체로 맞아요. 믿고 가도 돼요.',
  '혼자만의 시간이 행운을 불러와요.',
  '맛있는 걸 먹게 되는 날이에요.',
  '잃어버린 줄 알았던 걸 다시 찾게 돼요.',
  '오늘 하늘의 색이 당신 기분이랑 닮아 있을 거예요.',
  '별일 없는 하루가 사실은 제일 좋은 하루예요.',
  '오늘은 사진을 한 장 더 찍어둬요. 나중에 고마워할 거예요.',
];

const SAYS = [
  '물 한 잔 마시고 올래?', '어깨 힘 빼, 냥.', '오늘도 하늘 보러 가자!', '나는 낮잠 잘게. 너도 조금 쉬어.',
  '같이 창밖 볼래?', '잘하고 있어. 진짜로.', '간식은 나눠 먹는 거야.', '천천히 해도 기다릴게.',
  '오늘 하늘, 나 닮았으면 좋겠다.', '기지개 한 번 쭉—', '좋은 일 생기면 나한테도 알려줘.', '꾹, 응원 발도장.',
];

const COLORS = [
  ['새벽 라벤더', '#B9A6D8'], ['아침 레몬', '#F4D97A'], ['맑은 하늘색', '#8EC5EC'], ['노을 주황', '#F2A06C'],
  ['분홍 구름', '#F3B3C2'], ['밤의 남색', '#3E4A7A'], ['비 갠 민트', '#A8DCC8'], ['복숭아빛', '#F7C3A1'],
];

// 날짜 + 설치 소금 → 0~1 난수 여러 개 (mulberry32)
function rng(seedText) {
  let h = 1779033703;
  for (const c of seedText) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = (h << 13) | (h >>> 19);
  return () => {
    h = (h + 0x6D2B79F5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const salt = () => {
  let s = flags.get('fortuneSalt');
  if (!s) { s = Math.random().toString(36).slice(2, 10); flags.set('fortuneSalt', s); }
  return s;
};
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

export function fortuneOf(date = dateKey()) {
  const r = rng(date + salt());
  let n = r() * GRADES.reduce((a, [, w]) => a + w, 0);
  const grade = GRADES.find(([, w]) => (n -= w) < 0)[0];
  return { date, grade, line: pick(r, LINES), say: pick(r, SAYS), color: pick(r, COLORS), slot: pick(r, SLOTS).id, catSeed: r() };
}

export const seenToday = () => flags.get('fortuneSeen') === dateKey();

// 행운의 시간대에 하늘을 담으면 하루 한 번 코인 보너스
export function luckyBonus(slot) {
  const today = dateKey();
  if (fortuneOf(today).slot !== slot || flags.get('luckyPaid') === today) return 0;
  flags.set('luckyPaid', today);
  addCoins(REWARD.lucky);
  return REWARD.lucky;
}

export async function openFortune() {
  const f = fortuneOf();
  const first = !seenToday();
  flags.set('fortuneSeen', f.date);
  document.dispatchEvent(new Event('fortune-seen'));
  const bols = await boltagus();
  const cat = bols.length ? bols[Math.floor(f.catSeed * bols.length)] : null;
  const paid = flags.get('luckyPaid') === f.date;

  const el = document.createElement('div');
  el.className = `fortune ${first ? 'is-first' : ''}`;
  el.innerHTML = `
    <div class="fortune__paper" role="dialog" aria-label="오늘의 하늘 운세">
      <p class="fortune__date">${longDate(f.date)}</p>
      <h3 class="fortune__title">오늘의 하늘 운세</h3>
      <p class="fortune__grade">${f.grade}</p>
      <p class="fortune__line">${f.line}</p>
      <dl class="fortune__luck">
        <div><dt>행운의 하늘</dt><dd>${slotName(f.slot)}</dd></div>
        <div><dt>행운의 색</dt><dd><i style="background:${f.color[1]}"></i>${f.color[0]}</dd></div>
      </dl>
      <p class="fortune__bonus ${paid ? 'is-done' : ''}">${paid ? `오늘의 행운 코인을 받았어요` : `${slotName(f.slot)} 하늘을 담으면 코인 +${REWARD.lucky}`}</p>
      <div class="fortune__cat">
        ${cat ? face(lookOf(cat), { size: 'sm' }) : face(undefined, { size: 'sm' })}
        <p class="fortune__say"><b>${cat ? esc(cat.name) : '하늘냥이'}</b>${f.say}</p>
      </div>
      <button class="btn btn--primary fortune__ok">고마워</button>
    </div>`;
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('is-in'));
  const close = () => { el.classList.remove('is-in'); setTimeout(() => el.remove(), 300); window.removeEventListener('hashchange', close); };
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.fortune__ok')) close(); });
  window.addEventListener('hashchange', close);
}

// 홈 머리에 붙는 작은 오미쿠지 버튼 (오늘 아직 안 봤으면 점)
export const FORTUNE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h10v17l-2.5-1.6L12 20.5l-2.5-1.6L7 20.5z" fill="#FBF6EA" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 7h10" stroke="#C9483E" stroke-width="2"/><path d="M10 11h4M10 14h3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';

export function fortuneButton(root) {
  const b = $('.fortune-btn', root);
  if (!b) return;
  const sync = () => b.classList.toggle('is-new', !seenToday());
  sync();
  b.onclick = openFortune;
  document.addEventListener('fortune-seen', sync);
  return () => document.removeEventListener('fortune-seen', sync);
}
