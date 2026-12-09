// 볼따구 생김새: 종은 규칙이 정하고, 생김새(색 · 무늬 · 꼬리)는 태어나는 순간 굴려서 정한다.
// 단색 > 그라데이션 > 무늬 단색 > 무늬 그라데이션 > 하늘 그대로(찍은 사진) 순으로 귀하다.
import { deltaE, fromHsl, hsl } from './color.js';

export const TIERS = [
  { id: 'solid', name: '단색', weight: 52 },
  { id: 'gradient', name: '그라데이션', weight: 25 },
  { id: 'pattern', name: '무늬 단색', weight: 14 },
  { id: 'pattern-gradient', name: '무늬 그라데이션', weight: 6 },
  { id: 'photo', name: '하늘 그대로', weight: 3 }, // 몸에 재료 사진 한 장이 그대로 담긴다
];
export const tierById = (id) => TIERS.find((t) => t.id === id) ?? TIERS[0];
export const stars = (id) => '★'.repeat(TIERS.indexOf(tierById(id)) + 1).padEnd(TIERS.length, '☆');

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
  const body = soften(blended);
  const gradient = t.id.endsWith('gradient');
  const patterned = t.id.startsWith('pattern');
  return {
    tier: t.id,
    pose: pick(POSES, rand),
    fill: gradient ? skies.map(soften) : [body],
    pattern: patterned ? { n: pick(PATTERNS, rand), ...patternColor(body, skies, rand) } : null,
    photo: null, // 'photo' 등급이면 store.preview 가 재료 사진으로 채운다 (data URL)
    photoFrom: t.id === 'photo' ? Math.floor(rand() * skies.length) : null,
  };
}

// 생김새가 생기기 전에 태어난 볼따구는 예전처럼 단색으로 본다
export const lookOf = (bol) => bol.look ?? { tier: 'solid', pose: 1, fill: [soften(bol.color)], pattern: null, photo: null };
