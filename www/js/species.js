// 하늘냥이 18종. 종은 규칙이, 색은 그날의 하늘이 정한다.
// pose: 종마다 어울리는 디자인 (PSD 그룹 번호). 없으면 기본 1·2 중 하나.
//   3 눈 감고 웃음 · 4 생선 물고 윙크 · 5 천사 · 6 눈꽃 · 7 달과 별(잠)
import { deltaE, family } from './color.js';

export const SLOTS = [
  { id: 'dawn', name: '새벽', range: '04–07' },
  { id: 'morning', name: '아침', range: '07–11' },
  { id: 'noon', name: '점심', range: '11–16' },
  { id: 'evening', name: '저녁', range: '16–19' },
  { id: 'night', name: '밤', range: '19–04' },
];
export const slotName = (id) => SLOTS.find((s) => s.id === id)?.name ?? '';

export function slotOf(date) {
  const h = date.getHours();
  if (h >= 4 && h < 7) return 'dawn';
  if (h >= 7 && h < 11) return 'morning';
  if (h >= 11 && h < 16) return 'noon';
  if (h >= 16 && h < 19) return 'evening';
  return 'night';
}

// 생김새(색 · 무늬 · 꼬리)는 종과 따로 태어날 때 정해진다 → look.js
export const SPECIES = [
  { id: 'chirp', name: '찍찍 하늘냥이', kind: 'same', slots: ['dawn'],
    desc: '아무도 깨지 않은 새벽, 제일 먼저 찍찍 인사하는 아이. 목소리가 작아서 잘 안 들려요.' },
  { id: 'blue', name: '파란 하늘냥이', kind: 'same', slots: ['morning'],
    desc: '맑은 아침 하늘만 세 번 모으면 찾아와요. 기분이 좋으면 볼이 더 파래진대요.' },
  { id: 'glutton', pose: [4], name: '먹보 하늘냥이', kind: 'same', slots: ['noon'],
    desc: '점심 하늘을 꼭꼭 씹어 먹고 자란 아이. 구름을 보면 솜사탕인 줄 알아요.' },
  { id: 'glow', pose: [3], name: '잔잔 하늘냥이', kind: 'same', slots: ['evening'],
    desc: '노을이 질 때만 조용히 나타나요. 하루가 끝나가는 게 조금 아쉬운 얼굴.' },
  { id: 'sleepy', pose: [7], name: '잠꾸러기 하늘냥이', kind: 'same', slots: ['night'],
    desc: '밤하늘을 이불처럼 덮고 자는 아이. 깨우면 볼이 말랑하게 부어요.' },

  { id: 'day', name: '하루 하늘냥이', kind: 'mix', slots: ['morning', 'noon', 'evening'],
    desc: '아침부터 저녁까지, 평범한 하루를 전부 기억하고 있는 아이.' },
  { id: 'midnight-snack', pose: [4], name: '야식 하늘냥이', kind: 'mix', slots: ['noon', 'evening', 'night'],
    desc: '점심을 먹고, 저녁을 먹고, 밤에 또 뭔가를 먹는 아이. 후회는 내일 해요.' },
  { id: 'diligent', name: '부지런 하늘냥이', kind: 'mix', slots: ['dawn', 'morning', 'noon'],
    desc: '해보다 먼저 일어나 점심까지 쉬지 않은 날에 태어나요.' },
  { id: 'owl', pose: [7], name: '올빼미 하늘냥이', kind: 'mix', slots: ['dawn', 'evening', 'night'],
    desc: '해가 떠 있는 동안에는 어디 있었는지 아무도 몰라요.' },
  { id: 'patter', name: '종종 하늘냥이', kind: 'mix', slots: ['dawn', 'morning', 'evening'],
    desc: '짧은 다리로 종종종, 하루의 가장자리만 골라 걸어 다녀요.' },
  { id: 'insomnia', pose: [5], name: '지친 천사 하늘냥이', kind: 'mix', slots: ['dawn', 'morning', 'night'],
    desc: '밤에도, 새벽에도, 아침에도 깨어 있었어요. 괜찮은 척하는 중.' },
  { id: 'oversleep', pose: [3], name: '늦잠 하늘냥이', kind: 'mix', slots: ['dawn', 'noon', 'evening'],
    desc: '새벽에 잠깐 깼다가… 눈 떠 보니 점심이었대요.' },
  { id: 'irregular', name: '불규칙 하늘냥이', kind: 'mix', slots: ['dawn', 'noon', 'night'],
    desc: '규칙 같은 건 없어요. 그래도 하늘은 꼬박꼬박 봤어요.' },
  { id: 'busy', pose: [5], name: '바쁨 하늘냥이', kind: 'mix', slots: ['morning', 'noon', 'night'],
    desc: '저녁 하늘은 놓쳤어요. 너무 바빴거든요. 그래서 밤하늘은 꼭 봤대요.' },
  { id: 'offwork', name: '퇴근 하늘냥이', kind: 'mix', slots: ['morning', 'evening', 'night'],
    desc: '출근길 하늘과 퇴근길 하늘을 모아 둔 아이. 퇴근 후가 제일 행복해요.' },

  { id: 'rainbow', name: '알록 하늘냥이', kind: 'hidden',
    hint: '세 색이 서로 다른 계열', desc: '서로 전혀 닮지 않은 세 하늘이 만나 태어난 아이. 볼마다 색이 조금씩 달라요.' },
  { id: 'twin', name: '닮은꼴 하늘냥이', kind: 'hidden',
    hint: '세 색이 거의 같은 톤', desc: '거의 같은 하늘을 세 번 담았어요. 어제와 오늘이 닮아 있던 날들.' },
  { id: 'firstsnow', name: '첫눈 하늘냥이', kind: 'hidden', pose: [6],
    hint: '첫눈 오는 날의 하늘', secret: '일 년에 딱 하루만 오는 아이래요.<br>그날 하늘을 담고, 다이어리에 <b>눈</b>을 남겨 주세요.',
    desc: '그해 처음 눈이 내린 날의 하늘을 품고 태어났어요. 볼에 내려앉은 눈송이는 녹지 않는대요.' },
];
export const BASIC_POSES = [1, 2];
export const posesOf = (id) => speciesById(id)?.pose ?? BASIC_POSES;

// 그해 겨울(9월 1일부터)의 첫눈 날: 다이어리에 '눈'을 남긴 가장 이른 날
export function firstSnowDay(days, today = new Date()) {
  const y = today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1;
  const from = `${y}-09-01`;
  return days.filter((d) => d.weather === 'snow' && d.date >= from).map((d) => d.date).sort()[0] ?? null;
}
export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const dexNo = (id) => String(SPECIES.findIndex((s) => s.id === id) + 1).padStart(2, '0');

const ORDER = SLOTS.map((s) => s.id);
const key = (slots) => [...slots].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).join('+');

// 병 3개 → 종 판정. 히든(색 기반)이 먼저, 그다음 시간대 규칙.
// snowDay: 그해 첫눈 날 — 그날 담은 하늘이 한 병이라도 있으면 첫눈하늘냥이가 온다 (제일 먼저)
export function judge(bottles, { snowDay = null } = {}) {
  if (snowDay && bottles.some((b) => b.date === snowDay)) return 'firstsnow';
  const colors = bottles.map((b) => b.color);
  const fams = colors.map(family);
  if (!fams.includes('neutral') && new Set(fams).size === 3) return 'rainbow';
  const pairs = [[0, 1], [0, 2], [1, 2]];
  if (pairs.every(([a, b]) => deltaE(colors[a], colors[b]) < 8)) return 'twin';

  const slots = bottles.map((b) => b.slot);
  const distinct = new Set(slots);
  if (distinct.size === 1) return SPECIES.find((s) => s.kind === 'same' && s.slots[0] === slots[0]).id;
  if (distinct.size === 3) return SPECIES.find((s) => s.kind === 'mix' && key(s.slots) === key(slots)).id;
  // 2+1 조합은 기획서에 없음 → 두 번 나온 시간대의 동일 시간대 종으로 태어난다
  const major = slots.find((s, i) => slots.indexOf(s) !== i);
  return SPECIES.find((s) => s.kind === 'same' && s.slots[0] === major).id;
}

export const recipe = (sp) =>
  sp.kind === 'hidden' ? sp.hint : sp.kind === 'same' ? `${slotName(sp.slots[0])} × 3` : sp.slots.map(slotName).join(' + ');
