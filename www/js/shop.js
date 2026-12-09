// 코인 · 꾸미기 템. 가벼운 값이라 localStorage(flags)에 둔다.
import { db, flags } from './db.js';

// ── 코인 ──
export const REWARD = { hatch: 10, newSpecies: 50, newHidden: 100, sellBottle: 5, diary: 5 };
export const DIARY_MIN = 10; // 오늘 일기에 이만큼 쓰면 하루 한 번 코인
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

// ── 꾸미기 템 ── (x, y: 놀이터 안 위치 %, y 는 위에서부터 / layer: sky 하늘 · floor 바닥)
export const DECOR = [
  { id: 'zabuton', name: '툇마루 방석', price: 30, x: 14, y: 84, w: 18, layer: 'floor', desc: '낮잠 자리 1순위' },
  { id: 'yarn', name: '털실 공', price: 30, x: 70, y: 90, w: 10, layer: 'floor', desc: '굴리면 어딘가로 가버려요' },
  { id: 'watermelon', name: '수박 한 조각', price: 40, x: 44, y: 92, w: 13, layer: 'floor', desc: '여름 하늘 맛' },
  { id: 'katori', name: '모기향', price: 40, x: 88, y: 80, w: 10, layer: 'floor', desc: '시골 여름밤 냄새' },
  { id: 'sunflower', name: '해바라기', price: 60, x: 6, y: 66, w: 13, layer: 'floor', desc: '하늘만 바라보는 꽃' },
  { id: 'box', name: '종이 상자', price: 80, x: 78, y: 66, w: 19, layer: 'floor', desc: '들어가 보고 싶어지는 크기' },
  { id: 'furin', name: '풍경', price: 80, x: 22, y: 8, w: 10, layer: 'sky', desc: '바람이 불면 딸랑' },
  { id: 'lights', name: '별 전구 줄', price: 150, x: 50, y: 3, w: 100, layer: 'sky', desc: '밤이 오면 반짝' },
  { id: 'postbox', name: '빨간 우체통', price: 150, x: 90, y: 50, w: 13, layer: 'floor', desc: '하늘에 보내는 편지' },
  { id: 'busstop', name: '시골 버스 정류장', price: 250, x: 8, y: 44, w: 14, layer: 'floor', desc: '하루에 두 번 오는 버스' },
  { id: 'toro', name: '돌 등롱', price: 300, x: 64, y: 46, w: 13, layer: 'floor', desc: '신사 가는 길' },
  { id: 'vending', name: '자판기', price: 450, x: 36, y: 42, w: 17, layer: 'floor', desc: '논길 끝에 하나쯤 있는' },
];
export const decorById = (id) => DECOR.find((d) => d.id === id);

const list = (k) => { try { return JSON.parse(flags.get(k) || '[]'); } catch { return []; } };
const save = (k, v) => flags.set(k, JSON.stringify(v));

export const owned = () => list('decorOwned');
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
