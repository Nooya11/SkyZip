// 코인 · 꾸미기 템. 가벼운 값이라 localStorage(flags)에 둔다.
import { db, flags } from './db.js';

// ── 코인 ──
export const REWARD = { hatch: 10, newSpecies: 50, newHidden: 100, sellBottle: 5, diary: 5, lucky: 5 };
export const coins = () => Number(flags.get('coins') ?? 0);
export function addCoins(n) {
  const v = Math.max(0, coins() + n);
  flags.set('coins', v);
  document.dispatchEvent(new CustomEvent('coins', { detail: v }));
  return v;
}

// 안 쓰는 병 팔기 → 병만 사라지고 사진(다이어리 기록)은 남는다
export async function sellBottle(id) {
  const b = await db.get('bottles', id);
  if (!b || b.usedBy) return false;
  await db.del('bottles', id);
  addCoins(REWARD.sellBottle);
  return true;
}

// ── 꾸미기 템 ── (x: 가운데 %, y: 아래끝 % (위에서부터), w: 너비 % — 손그림 원본 924×2000 캔버스 자리 그대로)
// z 가 작을수록 아래에 깔린다 (러그가 맨 아래)
export const DECOR = [
  { id: 'yarn', name: '털실 공', price: 40, x: 21.2, y: 77.6, w: 29.4, z: 3, layer: 'floor', desc: '굴리면 어딘가로 가버려요' },
  { id: 'bowls', name: '밥그릇과 물그릇', price: 60, x: 76.5, y: 83.0, w: 32.3, z: 3, layer: 'floor', desc: '오늘도 남김없이' },
  { id: 'rug', name: '발도장 러그', price: 90, x: 49.4, y: 71.5, w: 73.9, z: 0, layer: 'floor', desc: '누가 먼저 밟고 지나갔을까' },
  { id: 'cushion', name: '하늘색 쿠션', price: 120, x: 77.6, y: 53.1, w: 37.4, z: 2, layer: 'floor', desc: '하늘 한 조각을 베고 자요' },
  { id: 'bookshelf', name: '작은 책장', price: 220, x: 83.3, y: 44.5, w: 33.4, z: 1, layer: 'floor', desc: '읽지는 않지만 기대기 좋아요' },
  { id: 'tower', name: '캣타워', price: 320, x: 20.1, y: 44.1, w: 37.4, z: 1, layer: 'floor', desc: '꼭대기에선 하늘이 조금 더 가까워요' },
];
export const decorById = (id) => DECOR.find((d) => d.id === id);

const list = (k) => { try { return JSON.parse(flags.get(k) || '[]'); } catch { return []; } };
const save = (k, v) => flags.set(k, JSON.stringify(v));

// 예전 꾸미기 템(첫 시안)은 사라졌으니, 산 만큼 코인으로 돌려준다 (한 번만)
const OLD_PRICE = { zabuton: 40, yarn: 0, watermelon: 50, katori: 60, sunflower: 80, box: 100, furin: 120, lights: 180, postbox: 200, busstop: 300, toro: 380, vending: 550 };
if (!flags.get('decorV2')) {
  const old = list('decorOwned');
  const back = old.reduce((n, id) => n + (OLD_PRICE[id] ?? 0), 0);
  save('decorOwned', old.filter((id) => decorById(id)));
  save('decorPlaced', list('decorPlaced').filter((id) => decorById(id)));
  flags.set('decorV2', '1');
  if (back) flags.set('coins', coins() + back);
}

export const owned = () => list('decorOwned').filter((id) => decorById(id));
export const placed = () => list('decorPlaced').filter((id) => owned().includes(id));
export function buy(id) {
  const d = decorById(id);
  if (!d || owned().includes(id) || coins() < d.price) return false;
  addCoins(-d.price);
  save('decorOwned', [...owned(), id]);
  save('decorPlaced', [...placed(), id]); // 사면 바로 놓아준다
  return true;
}
export function togglePlaced(id) {
  const on = placed().includes(id);
  save('decorPlaced', on ? placed().filter((x) => x !== id) : [...placed(), id]);
  return !on;
}

// ── 놀이터에 나올 하늘냥이 (최대 5) ──
export const PLAY_MAX = 5;
export const playIds = () => list('playIds');
export const setPlayIds = (ids) => save('playIds', ids.slice(0, PLAY_MAX));
