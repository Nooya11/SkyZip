// 하늘냥이 생김새: 종은 규칙이 정하고, 생김새(사진 · 무늬 · 꼬리)는 태어나는 순간 굴려서 정한다.
// 몸에는 언제나 재료가 된 하늘 사진 한 장이 그대로 담기고, 가끔(20%) 그 위에 무늬가 생긴다.
import { deltaE, fromHsl, hsl } from './color.js';

export const TIERS = [
  { id: 'photo', name: '하늘 그대로', weight: 80 },
  { id: 'photo-pattern', name: '하늘 + 무늬', weight: 20 },
];
// 이전 버전에서 태어난 아이들의 생김새 이름 (지금은 새로 나오지 않음)
const LEGACY = {
  solid: '단색', gradient: '그라데이션', pattern: '무늬 단색', 'pattern-gradient': '무늬 그라데이션',
};
export const tierById = (id) => TIERS.find((t) => t.id === id) ?? { id, name: LEGACY[id] ?? '단색', weight: 0 };
// 별은 하나만: 희귀한 '하늘 + 무늬'에게만 붙는 작은 훈장
export const isRare = (id) => id === 'photo-pattern';
export const stars = (id) => (isRare(id) ? '★' : '');

const POSES = [1, 2]; // 1: 긴 S자 꼬리, 2: 말린 꼬리
const PATTERNS = [1, 2]; // 포즈마다 무늬 두 가지 (PSD 의 n-1, n-2)
const SKY_PATTERN_CHANCE = 0.6; // 무늬 색: 60% 하늘에서, 40% 랜덤

const pick = (list, rand) => list[Math.floor(rand() * list.length)];

// 너무 어두운 밤하늘이면 검은 선이 묻히니 몸 색의 밝기에 바닥을 둔다
function soften(h) {
  const [hue, s, l] = hsl(h);
  return l >= 0.3 && l <= 0.9 ? h : fromHsl(hue, s, Math.min(0.9, Math.max(0.3, l)));
}

function rollTier(rand) {
  let r = rand() * TIERS.reduce((s, t) => s + t.weight, 0);
  return TIERS.find((t) => (r -= t.weight) < 0) ?? TIERS[0];
}

function patternColor(body, skies, rand) {
  const light = hsl(body)[2] > 0.55;
  if (rand() < SKY_PATTERN_CHANCE) {
    // 세 하늘 중 몸 색과 가장 다른 색. 그래도 비슷하면 밝기를 뒤집어 대비를 만든다
    const far = skies.reduce((a, b) => (deltaE(b, body) > deltaE(a, body) ? b : a));
    if (deltaE(far, body) >= 18) return { color: far, from: 'sky' };
    const [hue, s] = hsl(far);
    return { color: fromHsl(hue, s, light ? 0.32 : 0.85), from: 'sky' };
  }
  return { color: fromHsl(rand() * 360, 0.35 + rand() * 0.35, light ? 0.3 + rand() * 0.15 : 0.78 + rand() * 0.1), from: 'random' };
}

// skies: 재료가 된 세 병의 색, blended: 세 색을 섞은 색
export function rollLook(skies, blended, { rand = Math.random, tier } = {}) {
  const t = tier ? tierById(tier) : rollTier(rand);
  const photoFrom = Math.floor(rand() * skies.length); // 세 장 중 어느 하늘이 몸이 될지
  const body = soften(skies[photoFrom]);
  return {
    tier: t.id,
    pose: pick(POSES, rand),
    fill: [soften(blended)], // 사진을 못 읽을 때 대신 칠할 색
    pattern: t.id === 'photo-pattern' ? { n: pick(PATTERNS, rand), ...patternColor(body, skies, rand) } : null,
    photo: null, // store.preview 가 재료 사진 조각(data URL)으로 채운다
    photoFrom,
  };
}

// 생김새가 생기기 전에 태어난 하늘냥이는 예전처럼 단색으로 본다
export const lookOf = (bol) => bol.look ?? { tier: 'solid', pose: 1, fill: [soften(bol.color)], pattern: null, photo: null };
