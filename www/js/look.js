// 하늘냥이 생김새: 종은 규칙이 정하고, 생김새(사진 · 무늬 · 꼬리)는 태어나는 순간 굴려서 정한다.
// 몸은 둘 중 하나: 재료 하늘 사진 한 장 그대로(50%) 또는 세 하늘 색 그라데이션(50%).
// 그 위에 따로 20% 확률로 무늬가 생긴다 → 네 가지 생김새.
import { deltaE, fromHsl, hsl } from './color.js';
import { BASIC_POSES, posesOf } from './species.js';

export const BASES = [
  { id: 'photo', name: '하늘 그대로', weight: 50 },
  { id: 'gradient', name: '하늘 그라데이션', weight: 50 },
];
export const PATTERN_CHANCE = 0.2;
export const TIERS = BASES.flatMap((b) => [
  { id: b.id, name: b.name, weight: b.weight * (1 - PATTERN_CHANCE) },
  { id: `${b.id}-pattern`, name: `${b.name} + 무늬`, weight: b.weight * PATTERN_CHANCE },
]);
// 이전 버전에서 태어난 아이들의 생김새 이름 (지금은 새로 나오지 않음)
const LEGACY = { solid: '단색', pattern: '무늬 단색', 'pattern-gradient': '무늬 그라데이션' };
export const tierById = (id) => TIERS.find((t) => t.id === id) ?? { id, name: LEGACY[id] ?? '단색', weight: 0 };
// 별은 하나만: 무늬가 생긴 희귀한 아이에게만
export const isRare = (id) => /pattern/.test(id ?? '');
export const stars = (id) => (isRare(id) ? '★' : '');

// 디자인(pose)은 종이 정한다 → species.js. 기본 1: 긴 S자 꼬리, 2: 말린 꼬리
const PATTERNS = [1, 2]; // 디자인마다 무늬 두 가지 (같은 꼬리 계열 PSD 의 n-1, n-2)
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
export function rollLook(skies, blended, { rand = Math.random, tier, poses = BASIC_POSES } = {}) {
  const t = tier ? tierById(tier) : rollTier(rand);
  const isPhoto = t.id.startsWith('photo');
  const photoFrom = isPhoto ? Math.floor(rand() * skies.length) : null; // 세 장 중 어느 하늘이 몸이 될지
  const body = soften(isPhoto ? skies[photoFrom] : blended);
  // 그라데이션은 진짜 하늘처럼 위가 짙고 아래(지평선 쪽)가 옅게
  const sky3 = [...skies].sort((a, b) => hsl(a)[2] - hsl(b)[2]).map(soften);
  return {
    tier: t.id,
    pose: pick(poses, rand),
    fill: isPhoto ? [soften(blended)] : sky3, // 사진: 못 읽을 때 대신 칠할 색
    pattern: isRare(t.id) ? { n: pick(PATTERNS, rand), ...patternColor(body, skies, rand) } : null,
    photo: null, // 사진 몸이면 store.preview 가 재료 사진 조각(data URL)으로 채운다
    photoFrom,
  };
}

// 생김새가 생기기 전에 태어난 하늘냥이는 예전처럼 단색으로 본다
// 종 디자인이 생기기 전에 태어난 아이는 지금 종 디자인으로 입혀 준다 (저장값은 그대로)
export function lookOf(bol) {
  const look = bol.look ?? { tier: 'solid', pose: 1, fill: [soften(bol.color)], pattern: null, photo: null };
  const poses = posesOf(bol.species);
  return poses.includes(look.pose) ? look : { ...look, pose: poses[(look.pose - 1) % poses.length] };
}
