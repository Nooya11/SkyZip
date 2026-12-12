// 앱 데이터 로직: 채집 · 병 · 하늘냥이 탄생
import { db, flags, uid } from './db.js';
import { blend } from './color.js';
import { firstSnowDay, judge, posesOf, slotOf, speciesById } from './species.js';
import { PLAY_MAX, REWARD, addCoins, playIds, setPlayIds } from './shop.js';
import { rollLook } from './look.js';
import { dateKey } from './ui.js';

export const DAILY_LIMIT = 3;

// 화면 사이에서 잠깐 들고 다니는 값들 (새로고침하면 사라져도 되는 것만)
export const state = {
  pending: null, // 방금 찍은 사진 { blob, url, ts, slot, color, spot }
  selected: [], // 보관함에서 고른 병 id
  newBottleId: null,
};

// ?debug 로 열거나, 앱에서 홈 제목을 7번 연속 탭하면 켜진다
export const debug = new URLSearchParams(location.search).has('debug') || flags.get('debug') === '1';
export const currentSlot = (d = new Date()) => (debug && flags.get('debugSlot')) || slotOf(d);

const byTs = (a, b) => a.ts - b.ts;

export async function photos() { return (await db.all('photos')).sort(byTs); }
export async function bottles() { return (await db.all('bottles')).sort(byTs); }
export async function boltagus() { return (await db.all('boltagus')).sort((a, b) => a.born - b.born); }

export async function todayBottles() {
  const today = dateKey();
  return (await bottles()).filter((b) => b.date === today);
}
export async function freeBottles() { return (await bottles()).filter((b) => !b.usedBy); }

// 채집 저장. 오늘 병이 3개 미만이면 병에도 담고, 아니면 사진(다이어리)만.
export async function collect({ blob, ts, slot, color, memo = '' }) {
  const canBottle = (await todayBottles()).length < DAILY_LIMIT;
  const date = dateKey(new Date(ts));
  const photo = { id: uid(), ts, date, slot, color, memo, bottled: canBottle, blob };
  await db.put('photos', photo);
  let bottle = null;
  if (canBottle) {
    bottle = { id: uid(), photoId: photo.id, ts, date, slot, color, usedBy: null };
    await db.put('bottles', bottle);
    // 생애 첫 병 3개가 모인 순간 → 보관함 안내 1회
    if ((await bottles()).length === 3 && !flags.get('guideShown')) flags.set('guidePending', 1);
  }
  return { photo, bottle };
}

export async function updateMemo(photoId, memo) {
  const p = await db.get('photos', photoId);
  p.memo = memo;
  await db.put('photos', p);
}

export async function day(date) { return (await db.get('days', date)) ?? { date, weather: null, mood: '', note: '' }; }
// 저장하면서, 오늘 처음 글을 적었다면(기분이나 일기에 한 단어라도) 코인을 준다. 날씨 아이콘만으로는 X (지난 날짜는 소급 X). 준 코인 수를 돌려준다.
export async function saveDay(d) {
  let reward = 0;
  if (d.date === dateKey() && !d.coinPaid && ((d.mood ?? '').trim() || (d.note ?? '').trim())) {
    d.coinPaid = true;
    reward = REWARD.diary;
    addCoins(reward);
  }
  await db.put('days', d);
  return reward;
}

// 병 3개 → 종 판정 + 색 블렌딩 + 생김새 굴리기.
// 탄생 연출에서 본 모습 그대로 저장되도록 hatch 에는 이 결과를 그대로 넘긴다.
export async function preview(bottleIds) {
  const list = await Promise.all(bottleIds.map((id) => db.get('bottles', id)));
  const skies = list.map((b) => b.color);
  const color = blend(skies);
  const species = (debug && flags.get('debugSpecies')) || judge(list, { snowDay: firstSnowDay(await db.all('days')) });
  const look = rollLook(skies, color, { tier: (debug && flags.get('debugTier')) || undefined, poses: posesOf(species) });
  if (look.photoFrom != null) look.photo = await skyPatch(list[look.photoFrom].photoId); // 못 읽으면 null → 섞은 색으로 칠해진다
  return { bottles: list, species, color, look };
}

// 사진 가운데를 정사각형으로 잘라 작은 JPEG 로. 하늘냥이 몸에 담길 한 조각의 하늘.
async function skyPatch(photoId) {
  const p = await db.get('photos', photoId);
  if (!p) return null;
  const img = await createImageBitmap(p.blob);
  const side = Math.min(img.width, img.height) * 0.8; // 우측 하단 시각 각인은 피한다
  const c = document.createElement('canvas');
  c.width = c.height = 240;
  c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2 - side * 0.08, side, side, 0, 0, 240, 240);
  return c.toDataURL('image/jpeg', 0.82);
}

export async function hatch({ bottles: list, species, color, look }, name) {
  const bol = {
    id: uid(), species, name, born: Date.now(), color, look,
    bottleIds: list.map((b) => b.id), photoIds: list.map((b) => b.photoId),
  };
  const isNew = !(await boltagus()).some((b) => b.species === species);
  await db.put('boltagus', bol);
  for (const b of list) await db.put('bottles', { ...b, usedBy: bol.id });
  // 코인: 탄생 + 새 종 발견 보너스
  bol.reward = REWARD.hatch + (isNew ? (speciesById(species).kind === 'hidden' ? REWARD.newHidden : REWARD.newSpecies) : 0);
  addCoins(bol.reward);
  // 놀이터 자리가 남아 있으면 바로 데려간다
  if (playIds().length < PLAY_MAX) setPlayIds([...playIds(), bol.id]);
  return bol;
}

// 쓰다듬기: 하루 20번까지만 애정으로 센다
export const PET_DAILY = 20;
export async function pet(id) {
  const b = await db.get('boltagus', id);
  if (!b) return;
  const today = dateKey();
  if (b.petDay !== today) { b.petDay = today; b.petToday = 0; }
  if (b.petToday >= PET_DAILY) return;
  b.petToday += 1;
  b.pets = (b.pets ?? 0) + 1;
  await db.put('boltagus', b);
}

// 함께한 시간: 태어난 날이 D+1. 애정은 함께한 날 + 쓰다듬은 횟수로 5단계
export function together(bol, now = Date.now()) {
  const day0 = new Date(bol.born); day0.setHours(0, 0, 0, 0);
  const days = Math.floor((now - day0) / 864e5) + 1;
  const score = days + Math.floor((bol.pets ?? 0) / 5);
  const level = [0, 4, 12, 30, 60].filter((t) => score >= t).length; // 1–5
  return { days, level, label: ['낯가리는 중', '조금 친해짐', '단짝', '가족', '영원한 짝꿍'][level - 1] };
}

export async function rename(id, name) {
  const b = await db.get('boltagus', id);
  b.name = name;
  await db.put('boltagus', b);
}
