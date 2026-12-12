// 백업 파일 하나로 다른 폰에 이어하기.
// 내보내기: 앱(안드로이드) → 캐시에 파일을 조금씩 써서 공유 시트로 넘긴다 (구글 드라이브, 카톡 나에게 등)
//          브라우저 → 그냥 다운로드
// 불러오기: 파일을 고르면 지금 데이터를 지우고 백업으로 바꾼다.
import { db, flags } from './db.js';

const VERSION = 1;
const STORES = ['bottles', 'boltagus', 'days']; // photos 는 Blob 이라 따로
const SKIP_FLAGS = ['debug', 'debugSlot', 'debugTier', 'debugSpecies'];

const cap = window.Capacitor;
const native = cap?.isNativePlatform?.();
const Filesystem = native ? cap.registerPlugin('Filesystem') : null;
const Share = native ? cap.registerPlugin('Share') : null;

const blobToDataURL = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(blob);
});
const dataURLToBlob = async (url) => (await fetch(url)).blob();

function flagDump() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith('hc.') && !SKIP_FLAGS.includes(k.slice(3))) out[k.slice(3)] = localStorage.getItem(k);
    }
  } catch { /* 막힌 환경 */ }
  return out;
}

// 조각들을 순서대로 내보낸다: 머리 → 사진 하나씩 → 꼬리. 한 번에 큰 문자열을 만들지 않으려고.
async function* chunks() {
  const head = { app: 'haneul-chaejip', v: VERSION, at: Date.now(), flags: flagDump() };
  for (const s of STORES) head[s] = await db.all(s);
  const json = JSON.stringify(head);
  yield json.slice(0, -1) + ',"photos":[';
  const photos = await db.all('photos');
  for (let i = 0; i < photos.length; i++) {
    const { blob, ...rest } = photos[i];
    yield (i ? ',' : '') + JSON.stringify({ ...rest, blob: blob ? await blobToDataURL(blob) : null });
  }
  yield ']}';
}

export async function exportBackup() {
  const d = new Date();
  const name = `하늘냥이ZIP-백업-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
  if (!native) {
    const parts = [];
    for await (const c of chunks()) parts.push(c);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(parts, { type: 'application/json' }));
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return;
  }
  const path = 'backup.json';
  let first = true;
  for await (const c of chunks()) {
    const opts = { path, data: c, directory: 'CACHE', encoding: 'utf8' };
    if (first) await Filesystem.writeFile(opts); else await Filesystem.appendFile(opts);
    first = false;
  }
  const { uri } = await Filesystem.getUri({ path, directory: 'CACHE' });
  await Share.share({ title: name, dialogTitle: '백업 파일 보관하기', files: [uri] });
}

// 파일 → 검사만 (덮어쓰기 전에 몇 개 들었는지 보여주려고)
export async function readBackup(file) {
  const data = JSON.parse(await file.text());
  if (data.app !== 'haneul-chaejip' || !Array.isArray(data.photos)) throw new Error('하늘냥이 ZIP 백업 파일이 아니에요');
  return data;
}

export async function restoreBackup(data) {
  await db.clear();
  for (const s of STORES) for (const row of data[s] ?? []) await db.put(s, row);
  for (const p of data.photos) await db.put('photos', { ...p, blob: p.blob ? await dataURLToBlob(p.blob) : null });
  const keepDebug = flags.get('debug');
  flags.clear();
  for (const [k, v] of Object.entries(data.flags ?? {})) flags.set(k, v);
  if (keepDebug) flags.set('debug', keepDebug);
}
