// 꾸미기 템 그림 — 손으로 그린 그림 (www/img/decor). 원본은 924×2000 캔버스에 자리까지 잡혀 있던 걸 잘라 둔 것.
import { DECOR } from './shop.js';

export const ART = Object.fromEntries(DECOR.map((d) => [d.id, `<img src="img/decor/${d.id}.webp" alt="" draggable="false">`]));
