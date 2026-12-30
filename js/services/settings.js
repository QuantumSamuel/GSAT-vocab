// ============================================================
// 外觀設定（2.1.1 Soft Minimal）
// 基本色調：light／dark；強調色：blue／orange／green／pink／gray
// 存 localStorage，全站共用；由 app.js 在頁面載入時套用
// ============================================================

import { emit } from '../core/eventbus.js';
import { captureOwner, getOwnerId, scopedStorageKey } from './owner-context.js';
const KEY_MODE = 'vocab2_mode';     // 'light' | 'dark'
const KEY_ACCENT = 'vocab2_accent'; // 'blue' | 'orange' | 'green' | 'pink' | 'gray'
const KEY_FONTSIZE = 'vocab2_font'; // 's' | 'm' | 'l'
const KEY_NEW_LIMIT = 'vocab2_daily_new_limit'; // 7.4.0：每天最多新增幾個新字（0＝不限，上限 50）

// Retain the legacy blue key for synced preferences; its H3 palette is graphite.
export const ACCENTS = [
  { id: 'blue', name: '石墨' },
  { id: 'orange', name: '橘' },
  { id: 'green', name: '綠' },
  { id: 'pink', name: '粉' },
  { id: 'gray', name: '灰' },
];

const ACCENT_DOTS = {
  blue: '#262623', orange: '#B8722F', green: '#5A8A6A',
  pink: '#B06E85', gray: '#6B6F76',
};

export function getMode() {
  return localStorage.getItem(KEY_MODE) || 'auto';
}

export function getAccent() {
  const v = localStorage.getItem(KEY_ACCENT) || 'blue';
  return ACCENTS.some((a) => a.id === v) ? v : 'blue';
}

export function getFontSize() {
  return localStorage.getItem(KEY_FONTSIZE) || 'm';
}

export function setMode(mode) {
  if (!['light', 'dark', 'auto'].includes(mode)) return;
  localStorage.setItem(KEY_MODE, mode);
  applyMode();
}

export function setAccent(accent) {
  if (!ACCENTS.some((a) => a.id === accent)) return;
  localStorage.setItem(KEY_ACCENT, accent);
  applyAccent();
}

// 7.4.0：每日新字上限。0 代表不限；超過 50 一律視為 50（避免誤設成幾百）。
export const NEW_LIMIT_MAX = 50;
export function getDailyNewLimit() {
  const n = Number(localStorage.getItem(KEY_NEW_LIMIT));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(Math.round(n), NEW_LIMIT_MAX);
}
export function setDailyNewLimit(value) {
  const n = Number(value);
  const v = !Number.isFinite(n) || n <= 0 ? 0 : Math.min(Math.round(n), NEW_LIMIT_MAX);
  localStorage.setItem(KEY_NEW_LIMIT, String(v));
  return v;
}
export function setFontSize(size) {
  localStorage.setItem(KEY_FONTSIZE, size);
  applyFontSize();
}

// 單字卡預設顯示面（3.0.0）：'en' | 'zh' | 'random'，適用練習與複習所有單字卡
const KEY_FACE = 'vocab2_face';

export function getFace() {
  const v = localStorage.getItem(KEY_FACE) || 'random';
  return ['en', 'zh', 'random'].includes(v) ? v : 'random';
}

export function setFace(face) {
  if (!['en', 'zh', 'random'].includes(face)) return;
  localStorage.setItem(KEY_FACE, face);
}

export function rollFace() {
  const face = getFace();
  return face === 'random' ? (Math.random() < 0.5 ? 'en' : 'zh') : face;
}

// 視覺效果（3.0.5）：'flip' 立體翻轉 | 'soft' 輕柔淡入 | 'spring' 彈性活潑
// 以 <html data-anim="..."> 控制整套 CSS 動畫；JS 換面節奏也依此分流
const KEY_ANIM = 'vocab2_anim';

export function getAnim() {
  const v = localStorage.getItem(KEY_ANIM) || 'flip';
  return ['flip', 'soft', 'spring'].includes(v) ? v : 'flip';
}

export function setAnim(anim) {
  if (!['flip', 'soft', 'spring'].includes(anim)) return;
  localStorage.setItem(KEY_ANIM, anim);
  applyAnim();
}

export function applyAnim() {
  document.documentElement.dataset.anim = getAnim();
}

// 自動同步（3.1.1 上線、4.2.0 改 15 秒輪詢）：登入後比對本機與雲端；'1' 開（預設）｜'0' 關
// 間隔與觸發（15 秒鏈／回到前景／變更去抖）全在 app.js，本檔只管開關
const KEY_AUTOSYNC = 'vocab2_autosync';

export function getAutoSync() {
  return localStorage.getItem(KEY_AUTOSYNC) !== '0'; // 預設開
}

export function setAutoSync(on) {
  localStorage.setItem(KEY_AUTOSYNC, on ? '1' : '0');
}

// 5.1.2：存疑近義顯示開關已移除（用戶指示：存疑近義不再另外標識，與審核通過的近義合併顯示）；
// 舊裝置 localStorage 殘留的 vocab2_syn_tentative 鍵無人讀取，無須清理。

// ---------- 5.0.x 複習強度三段（spec 5.7 第 5 節） ----------
// 為什麼放這裡而不是 store.js：這是「使用者偏好」（localStorage、每台裝置各自設定），
//   store.js 職責是 IndexedDB 資料層、不碰 localStorage；排程天數則由 store.js 的
//   srsIntervals() 現讀這裡的定義——天數只有這一處，不散落。
// 語意（spec 原文）：輕鬆 1/4/9/18、標準 1/3/7/14（＝現行）、紮實 1/2/5/10。
// 變更只影響「新排程」；既有到期日不追溯（spec 明訂，設置頁也有說明）。
const KEY_REVIEW_STRENGTH = 'vocab2_review_strength';
export const REVIEW_STRENGTHS = [
  { id: 'easy', name: '輕鬆', intervals: [1, 4, 9, 18] },
  { id: 'normal', name: '標準', intervals: [1, 3, 7, 14] },
  { id: 'solid', name: '紮實', intervals: [1, 2, 5, 10] },
];
export function getReviewStrength() {
  const v = localStorage.getItem(KEY_REVIEW_STRENGTH);
  return REVIEW_STRENGTHS.some((x) => x.id === v) ? v : 'normal'; // 預設標準（＝現行行為不變）
}
export function setReviewStrength(id) {
  if (!REVIEW_STRENGTHS.some((x) => x.id === id)) return;
  localStorage.setItem(KEY_REVIEW_STRENGTH, id);
}

// ---------- 6.1.1：複習排程引擎（FSRS 6） ----------
// 只決定「新加入」的字用哪個引擎；既有卡的 engine 已寫在標記上，切換／調保留率
// 都不會改寫任何既有到期日。保留率有效範圍 0 < r < 1（設置頁滑桿為 1～99%）。
const KEY_SRS_ALGORITHM = 'vocab2_srs_algorithm';
const KEY_FSRS_RETENTION = 'vocab2_fsrs_retention';

export function getSrsAlgorithm() {
  return localStorage.getItem(KEY_SRS_ALGORITHM) === 'fsrs6' ? 'fsrs6' : 'fixed';
}

export function setSrsAlgorithm(value) {
  if (value !== 'fixed' && value !== 'fsrs6') return false;
  localStorage.setItem(KEY_SRS_ALGORITHM, value);
  return true;
}

export function getFsrsRetention() {
  const n = Number(localStorage.getItem(KEY_FSRS_RETENTION));
  return Number.isFinite(n) && n > 0 && n < 1 ? n : 0.9;
}

// 非法值（含 0、1、NaN、空字串）直接拒絕，保留原本已儲存的值。
export function setFsrsRetention(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n >= 1) return false;
  localStorage.setItem(KEY_FSRS_RETENTION, String(n));
  return true;
}

// 5.0.x：抽卡翻面（中→英）自動朗讀（spec 5.7 第 8 節）——預設關，復用 core/ui.js 的 speak()
const KEY_FLIP_SPEAK = 'vocab2_flip_speak';
export function getFlipSpeak() {
  return localStorage.getItem(KEY_FLIP_SPEAK) === '1'; // 預設關
}
export function setFlipSpeak(on) {
  localStorage.setItem(KEY_FLIP_SPEAK, on ? '1' : '0');
}

// 在 <html> 上掛 data-mode / data-accent / dark class
// 3.0.1：mode='auto' 時跟隨系統深色設定
export function applyMode() {
  const mode = getMode();
  const dark = mode === 'dark' ||
    (mode === 'auto' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  document.documentElement.classList.toggle('dark', dark);
}

// 深色跟隨系統（3.0.1）：auto 模式下系統切換即時套用；由 app.js 啟動時呼叫一次
export function watchSystemMode() {
  if (!window.matchMedia) return;
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = () => { if (getMode() === 'auto') applyMode(); };
  if (typeof mq.addEventListener === 'function') mq.addEventListener('change', handler);
  else if (typeof mq.addListener === 'function') mq.addListener(handler); // 舊 Safari
}

export function applyAccent() {
  document.documentElement.dataset.accent = getAccent();
}

export function applyFontSize() {
  const html = document.documentElement;
  html.classList.remove('font-s', 'font-m', 'font-l');
  html.classList.add(`font-${getFontSize()}`);
}

// 單字卡字體大小（4.0.4）：s／m／l／xl，套 html[data-wordsize]
const KEY_WORDSIZE = 'vocab2_wordsize';
export function getWordSize() { return localStorage.getItem(KEY_WORDSIZE) || 'm'; }
export function setWordSize(v) { localStorage.setItem(KEY_WORDSIZE, v); applyWordSize(); }
export function applyWordSize() {
  const html = document.documentElement;
  html.classList.remove('word-s', 'word-m', 'word-l', 'word-xl');
  html.classList.add(`word-${getWordSize()}`);
}

export function applyAll() {
  applyMode();
  applyAccent();
  applyFontSize();
  applyAnim();
  applyWordSize();
}

// 舊 vocab2_theme 遷移（2.1.0 色調制：dark→深色、paper→橘、ink→藍）
export function migrateOldTheme() {
  const old = localStorage.getItem('vocab2_theme');
  if (old === null) return;
  if (old === 'dark') setMode('dark');
  if (old === 'paper') setAccent('orange');
  if (old === 'ink') setAccent('blue');
  localStorage.removeItem('vocab2_theme');
}

export function accentDot(id) {
  return ACCENT_DOTS[id] || '#888';
}

// ------------------------------------------------------------
// 7.2.0：Preset 選項群組（Anki 借鑑）
//   把「演算法＋目標保留率＋複習強度」三個旋鈕存成一組可命名的設定，
//   之後一鍵套用。只影響本機設定，不動任何卡片到期日。
// ------------------------------------------------------------
const KEY_PRESETS = 'vocab2_presets';
export const PRESET_MAX = 12;
export const PRESET_NAME_MAX = 24;

// R7-01：7.8.0 起 Preset 依 owner 分區（'vocab2_presets:<ownerId>'）；沒有後綴的
// 舊資料保留不刪、不自動歸給目前登入者。同步快照讀到的也只會是當前帳戶的分區。
function presetsKey(owner = getOwnerId()) {
  return scopedStorageKey(KEY_PRESETS, owner);
}

function readPresets() {
  try {
    const raw = JSON.parse(localStorage.getItem(presetsKey()) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x) => x && typeof x.name === 'string' && x.values && typeof x.values === 'object')
      .map((x) => {
        // 7.4.0 起存四項（含每日新字上限）；缺此欄位的舊 Preset 記為 null，
        // 套用時不覆寫使用者目前上限，也不把目前上限當成舊值寫回。
        const rawLimit = Number(x.values.dailyNewLimit);
        const hasLimit = x.values.dailyNewLimit !== undefined && x.values.dailyNewLimit !== null && Number.isFinite(rawLimit);
        return { name: String(x.name).slice(0, PRESET_NAME_MAX), savedAt: typeof x.savedAt === 'string' ? x.savedAt : '', values: {
          algorithm: x.values.algorithm === 'fsrs6' ? 'fsrs6' : 'fixed',
          retention: Number.isFinite(Number(x.values.retention)) ? Number(x.values.retention) : 0.9,
          strength: typeof x.values.strength === 'string' ? x.values.strength : 'standard',
          dailyNewLimit: hasLimit ? Math.min(Math.max(Math.round(rawLimit), 0), NEW_LIMIT_MAX) : null,
        }, createdAt: x.createdAt || null };
      });
  } catch { return []; }
}
function writePresets(list, owner = getOwnerId()) {
  localStorage.setItem(presetsKey(owner), JSON.stringify(list.slice(0, PRESET_MAX)));
}

export function getPresets() { return readPresets(); }

export function currentPresetValues() {
  return { algorithm: getSrsAlgorithm(), retention: getFsrsRetention(), strength: getReviewStrength(), dailyNewLimit: getDailyNewLimit() };
}

// 以「目前設定」建立一組 preset；同名視為更新
export function savePreset(name) {
  const owner = captureOwner();
  const n = String(name || '').trim().slice(0, PRESET_NAME_MAX);
  const savedAt = new Date().toISOString(); // 7.4.0：雲端合併時用來判斷新舊
  // 7.2.0：錯誤以代碼回傳，頁面自己給固定文案（error-display-baseline 只允許三處顯示原始訊息）
  if (!n) return { ok: false, code: 'NAME_REQUIRED', list: readPresets() };
  const list = readPresets();
  const values = currentPresetValues();
  const idx = list.findIndex((x) => x.name === n);
  if (idx >= 0) list[idx] = { name: n, values, createdAt: list[idx].createdAt || savedAt, savedAt };
  else {
    if (list.length >= PRESET_MAX) return { ok: false, code: 'LIMIT_REACHED', list: getPresets() };
    list.push({ name: n, values, createdAt: savedAt, savedAt });
  }
  owner.assertActive();
  writePresets(list, owner.ownerId);
  emit('settings:presets-changed', { reason: 'save' });
  return { ok: true, list: getPresets() };
}

export function deletePreset(name) {
  const owner = captureOwner();
  const n = String(name || '').trim();
  const before = readPresets();
  const after = before.filter((x) => x.name !== n);
  owner.assertActive();
  writePresets(after, owner.ownerId);
  if (after.length !== before.length) emit('settings:presets-changed', { reason: 'delete' });
  return getPresets();
}

export function applyPreset(name) {
  const p = readPresets().find((x) => x.name === String(name || '').trim());
  if (!p) return { ok: false, code: 'NOT_FOUND' };
  setSrsAlgorithm(p.values.algorithm);
  setFsrsRetention(p.values.retention);
  setReviewStrength(p.values.strength);
  // 舊 Preset 沒有第四項：保留目前上限，不擅自重設。
  if (p.values.dailyNewLimit !== null && p.values.dailyNewLimit !== undefined) setDailyNewLimit(p.values.dailyNewLimit);
  return { ok: true, values: p.values };
}


// 7.4.0：把雲端帶下來的 preset 併入本機。只加本機沒有的同名項；同名以本機為準（不覆蓋使用者的設定）。
export function mergePresetsFromCloud(incoming) {
  const list = Array.isArray(incoming) ? incoming : [];
  if (!list.length) return 0;
  const owner = captureOwner();
  const cur = readPresets();
  const byName = new Map(cur.map((p) => [String(p.name).toLowerCase(), p]));
  let added = 0;
  for (const p of list) {
    if (!p || !p.name) continue;
    const key = String(p.name).toLowerCase();
    if (byName.has(key)) continue;
    const values = p.values && typeof p.values === 'object' ? p.values : null;
    if (!values) continue;
    const rec = { name: String(p.name).slice(0, PRESET_NAME_MAX), values: { ...values }, savedAt: p.savedAt || new Date().toISOString() };
    cur.push(rec);
    byName.set(key, rec);
    added += 1;
  }
  if (added) {
    owner.assertActive();
    writePresets(cur.slice(0, PRESET_MAX), owner.ownerId);
    emit('settings:presets-changed', { reason: 'merge', added });
  }
  return added;
}
