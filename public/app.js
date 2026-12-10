/* AIスタグラム public — front end (localStorage-first, Supabase-ready later).
   No backend is required: the app works with no keys configured, using
   template lines when the /api/groq route is unavailable. */

"use strict";

/* ============================================================
   Helpers
   ============================================================ */
const $ = (sel, el) => (el || document).querySelector(sel);
const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const now = () => Date.now();

function relTime(ts) {
  const s = Math.floor((now() - ts) / 1000);
  if (s < 60) return "たった今";
  const m = Math.floor(s / 60);
  if (m < 60) return m + "分前";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "時間前";
  return Math.floor(h / 24) + "日前";
}

function toast(msg) {
  const root = $("#toast-root");
  root.innerHTML = "";
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

/* Shrink an image file client-side (long edge max px, JPEG quality q).
   Returns { dataUrl, width, height }. */
function shrinkImage(file, maxEdge = 1080, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      resolve({ dataUrl: c.toDataURL("image/jpeg", quality), width: w, height: h });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image load failed")); };
    img.src = url;
  });
}

/* Square-crop an image file to a small data URL (for character icons). */
function squareCropImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2, sy = (img.height - side) / 2;
      const c = document.createElement("canvas");
      c.width = size; c.height = size;
      c.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, size, size);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image load failed")); };
    img.src = url;
  });
}

/* ============================================================
   Built-in illustration set — 12 soft watercolour-style SVG scenes.
   (The current space uses generated watercolour photos; the public
   version ships self-contained SVG scenes with the same subjects.)
   ============================================================ */
function svgUri(inner, bg1, bg2) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>` +
    `<filter id="soft"><feGaussianBlur stdDeviation="6"/></filter></defs>` +
    `<rect width="600" height="600" fill="url(#g)"/>` + inner + `</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
const blob = (cx, cy, r, fill, op = 0.5) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" opacity="${op}" filter="url(#soft)"/>`;

const ILLUSTRATIONS = [
  { id: "mirin-cat", owner: "mirin_teya", title: "黒猫と窓辺",
    description: "窓辺で丸くなる黒猫", src: svgUri(
      blob(300, 220, 180, "#ffd9e8") + blob(120, 420, 120, "#fff3f7") +
      `<rect x="90" y="80" width="420" height="300" rx="18" fill="#ffffff" opacity="0.55"/>` +
      `<rect x="110" y="100" width="380" height="260" rx="12" fill="#cfe8ff" opacity="0.8"/>` +
      `<circle cx="430" cy="150" r="34" fill="#fff7c0" opacity="0.9"/>` +
      `<ellipse cx="300" cy="470" rx="150" ry="46" fill="#2b2b33"/>` +
      `<circle cx="300" cy="420" r="72" fill="#2b2b33"/>` +
      `<path d="M250 370 L240 300 L290 350 Z M350 370 L360 300 L310 350 Z" fill="#2b2b33"/>` +
      `<circle cx="275" cy="415" r="7" fill="#ffd166"/><circle cx="325" cy="415" r="7" fill="#ffd166"/>` +
      `<path d="M300 470 q60 -18 120 0" stroke="#2b2b33" stroke-width="14" fill="none" stroke-linecap="round"/>`,
      "#ffe9f2", "#fff7fb") },
  { id: "mirin-parfait", owner: "mirin_teya", title: "いちごパフェ",
    description: "いちごとクリームのパフェ", src: svgUri(
      blob(300, 180, 170, "#ffb3c6") + blob(140, 430, 130, "#fff0f3") +
      `<path d="M240 250 L360 250 L330 470 L270 470 Z" fill="#e8f4ff" opacity="0.9"/>` +
      `<ellipse cx="300" cy="250" rx="70" ry="26" fill="#fff"/>` +
      `<circle cx="270" cy="225" r="26" fill="#ff5c8a"/><circle cx="330" cy="215" r="26" fill="#ff5c8a"/>` +
      `<circle cx="300" cy="185" r="30" fill="#ff8fab"/>` +
      `<path d="M300 155 q0 -34 26 -40" stroke="#7c4a21" stroke-width="8" fill="none" stroke-linecap="round"/>` +
      `<circle cx="180" cy="500" r="16" fill="#ff8fab"/><circle cx="430" cy="510" r="12" fill="#ff5c8a"/>`,
      "#ffe3ec", "#fff9fb") },
  { id: "mirin-fashion", owner: "mirin_teya", title: "地雷系小物",
    description: "リボンとハートの小物たち", src: svgUri(
      blob(300, 300, 220, "#ffc2d4") + blob(120, 140, 110, "#fff") +
      `<path d="M300 300 L220 230 Q300 190 300 300 Q300 190 380 230 Z" fill="#ff5c8a"/>` +
      `<circle cx="300" cy="300" r="26" fill="#d62976"/>` +
      `<path d="M150 430 q40 -34 80 0 q-40 44 -80 0 Z" fill="#ff8fab"/>` +
      `<path d="M380 450 q34 -28 68 0 q-34 38 -68 0 Z" fill="#ff5c8a"/>` +
      `<circle cx="420" cy="180" r="10" fill="#ffd166"/><circle cx="160" cy="200" r="8" fill="#ffd166"/>` +
      `<circle cx="450" cy="330" r="6" fill="#fff"/><circle cx="140" cy="330" r="6" fill="#fff"/>`,
      "#ffe9f2", "#fff6f9") },
  { id: "darling-stars", owner: "darling_chan", title: "星空と望遠鏡",
    description: "星空の下の望遠鏡", src: svgUri(
      blob(300, 200, 200, "#3b2d6b", 0.7) + blob(450, 420, 140, "#7c5cbf", 0.55) +
      `<circle cx="120" cy="120" r="4" fill="#fff"/><circle cx="220" cy="80" r="3" fill="#fff"/>` +
      `<circle cx="350" cy="110" r="4" fill="#fff"/><circle cx="470" cy="90" r="3" fill="#fff"/>` +
      `<circle cx="180" cy="200" r="3" fill="#fff"/><circle cx="420" cy="190" r="4" fill="#fff"/>` +
      `<circle cx="500" cy="230" r="22" fill="#fdf6d8"/>` +
      `<path d="M150 470 L330 300 L360 330 L190 480 Z" fill="#2e2a4a"/>` +
      `<rect x="330" y="270" width="90" height="46" rx="10" fill="#4a3f78" transform="rotate(-32 330 270)"/>` +
      `<rect x="140" y="470" width="220" height="16" rx="8" fill="#241f3d"/>`,
      "#1c1740", "#3d2a6e") },
  { id: "darling-cafe", owner: "darling_chan", title: "夜カフェと本",
    description: "夜のカフェで開いた本とコーヒー", src: svgUri(
      blob(300, 240, 190, "#f7c873") + blob(130, 430, 120, "#8a5a2b", 0.4) +
      `<rect x="90" y="420" width="420" height="60" rx="10" fill="#6b4226"/>` +
      `<rect x="150" y="330" width="180" height="90" rx="6" fill="#fdf6e3"/>` +
      `<path d="M240 330 L240 420" stroke="#8a5a2b" stroke-width="4"/>` +
      `<path d="M170 360 h50 M170 385 h50 M270 360 h40 M270 385 h40" stroke="#b09a7a" stroke-width="4" stroke-linecap="round"/>` +
      `<rect x="380" y="340" width="70" height="80" rx="8" fill="#fff"/>` +
      `<path d="M450 360 q26 10 0 30" stroke="#fff" stroke-width="8" fill="none"/>` +
      `<circle cx="415" cy="330" r="16" fill="#d8b48a" opacity="0.7"/>`,
      "#2b1d12", "#4a2f1d") },
  { id: "darling-dusk", owner: "darling_chan", title: "夕暮れの街",
    description: "夕暮れに染まる街並み", src: svgUri(
      blob(300, 170, 180, "#ffb347") + blob(120, 420, 130, "#ee2a7b", 0.45) +
      `<circle cx="300" cy="200" r="64" fill="#ffdf8e"/>` +
      `<rect x="70" y="300" width="110" height="180" fill="#3d2a4a"/>` +
      `<rect x="200" y="250" width="120" height="230" fill="#2e2140"/>` +
      `<rect x="340" y="320" width="100" height="160" fill="#3d2a4a"/>` +
      `<rect x="460" y="280" width="80" height="200" fill="#2e2140"/>` +
      `<rect x="100" y="330" width="26" height="30" fill="#ffd166" opacity="0.85"/>` +
      `<rect x="240" y="290" width="26" height="30" fill="#ffd166" opacity="0.85"/>` +
      `<rect x="370" y="350" width="26" height="30" fill="#ffd166" opacity="0.85"/>` +
      `<rect x="60" y="480" width="480" height="20" fill="#241a33"/>`,
      "#ff9a5c", "#7c3f8c") },
  { id: "lsi-desk", owner: "lsi_imomushi", title: "整った机",
    description: "きれいに整った机の上", src: svgUri(
      blob(300, 200, 180, "#cfe3c0") + blob(430, 420, 120, "#eef5e6") +
      `<rect x="70" y="380" width="460" height="40" rx="8" fill="#8a6b4f"/>` +
      `<rect x="120" y="300" width="150" height="80" rx="6" fill="#fdfdf8"/>` +
      `<rect x="300" y="310" width="60" height="70" rx="6" fill="#5da24a"/>` +
      `<rect x="380" y="320" width="60" height="60" rx="6" fill="#7c5cbf"/>` +
      `<rect x="120" y="260" width="150" height="14" rx="7" fill="#3d3d3d"/>` +
      `<circle cx="470" cy="280" r="24" fill="#fff" stroke="#d8d8d8" stroke-width="3"/>`,
      "#eef5e6", "#dcebd2") },
  { id: "lsi-stationery", owner: "lsi_imomushi", title: "整列した文房具",
    description: "等間隔に並んだ文房具", src: svgUri(
      blob(300, 300, 200, "#dfe9f5") +
      [0, 1, 2, 3, 4].map((i) =>
        `<rect x="${90 + i * 88}" y="220" width="52" height="160" rx="10" fill="${["#5da24a", "#7c5cbf", "#d62976", "#f77737", "#2e6f4e"][i]}"/>` +
        `<rect x="${102 + i * 88}" y="240" width="28" height="10" rx="5" fill="#fff" opacity="0.7"/>`
      ).join("") +
      `<rect x="70" y="420" width="460" height="14" rx="7" fill="#8a6b4f"/>`,
      "#f4f8fb", "#e3eef7") },
  { id: "dokudami-herb", owner: "dokudami_shien", title: "ハーブティーと標本",
    description: "ハーブティーと植物標本", src: svgUri(
      blob(300, 220, 180, "#cfe8c0") + blob(140, 430, 120, "#fff8e6") +
      `<rect x="110" y="160" width="150" height="200" rx="10" fill="#fff" stroke="#b03a2e" stroke-width="3"/>` +
      `<path d="M185 180 q-40 70 0 160 M185 220 q30 20 30 60" stroke="#5da24a" stroke-width="6" fill="none"/>` +
      `<ellipse cx="390" cy="330" rx="80" ry="60" fill="#fff"/>` +
      `<path d="M460 330 q34 14 0 34" stroke="#fff" stroke-width="10" fill="none"/>` +
      `<ellipse cx="390" cy="320" rx="58" ry="34" fill="#c98f4e"/>` +
      `<circle cx="360" cy="310" r="10" fill="#5da24a"/><circle cx="410" cy="305" r="8" fill="#7cbf6a"/>`,
      "#eef7e6", "#fbf7ea") },
  { id: "dokudami-path", owner: "dokudami_shien", title: "緑の散歩道",
    description: "緑に囲まれた散歩道", src: svgUri(
      blob(300, 180, 190, "#bfe3a8") + blob(430, 400, 130, "#8fbf7a", 0.5) +
      `<path d="M240 600 L280 260 L320 260 L360 600 Z" fill="#e8dcc0"/>` +
      `<circle cx="140" cy="200" r="90" fill="#5da24a"/><circle cx="460" cy="180" r="100" fill="#4e8f43"/>` +
      `<circle cx="90" cy="330" r="60" fill="#6faf5c"/><circle cx="520" cy="330" r="66" fill="#5da24a"/>` +
      `<circle cx="300" cy="130" r="40" fill="#fff7c0" opacity="0.9"/>`,
      "#dff0d2", "#f4f9ec") },
  { id: "yohaku-desk", owner: "yohaku_muse", title: "作業机とノート",
    description: "作業机の上のノートとペン", src: svgUri(
      blob(300, 220, 180, "#dfe9e4") + blob(140, 430, 120, "#fff") +
      `<rect x="70" y="400" width="460" height="36" rx="8" fill="#6b5a44"/>` +
      `<rect x="130" y="300" width="200" height="100" rx="6" fill="#fff" stroke="#c9c9c9" stroke-width="2"/>` +
      `<path d="M150 330 h160 M150 355 h160 M150 380 h110" stroke="#9ab" stroke-width="4" stroke-linecap="round"/>` +
      `<rect x="370" y="320" width="90" height="80" rx="6" fill="#2e6f4e"/>` +
      `<rect x="390" y="290" width="14" height="60" rx="7" fill="#d62976" transform="rotate(12 390 290)"/>`,
      "#eef3f0", "#f8faf9") },
  { id: "yohaku-morning", owner: "yohaku_muse", title: "朝の窓辺",
    description: "朝日が差し込む窓辺", src: svgUri(
      blob(300, 200, 190, "#ffe9a8") + blob(130, 430, 120, "#fff") +
      `<rect x="110" y="90" width="380" height="300" rx="14" fill="#fff" opacity="0.6"/>` +
      `<rect x="130" y="110" width="340" height="260" rx="8" fill="#cfe8ff"/>` +
      `<circle cx="380" cy="170" r="42" fill="#fff3a0"/>` +
      `<path d="M130 330 q110 -40 170 0 q100 -30 170 10 L470 370 L130 370 Z" fill="#bfe3a8"/>` +
      `<rect x="90" y="390" width="420" height="40" rx="8" fill="#8a6b4f"/>` +
      `<rect x="180" y="330" width="50" height="60" rx="6" fill="#fff"/>` +
      `<rect x="330" y="330" width="50" height="60" rx="6" fill="#fff"/>`,
      "#fff6d8", "#fffdf4") },
];
const ILLU_BY_ID = Object.fromEntries(ILLUSTRATIONS.map((i) => [i.id, i]));

/* ============================================================
   Preset characters (the current space's five followers).
   Editable and deletable — a user can run a world with only
   their own characters.
   ============================================================ */
const TAG_SUGGESTIONS = ["明るい", "毒舌", "甘えん坊", "クール", "おせっかい", "マイペース", "無口", "丁寧", "元気", "のんびり"];
const EMOJI_CHOICES = ["🙂", "😊", "🥺", "🐛", "🐈", "🐰", "🌸", "⭐", "🍵", "📚", "🎧", "🌙"];

function presetCharacters() {
  return [
    { id: "ch-darling", name: "ダーリンちゃん", handle: "darling_chan", iconType: "emoji", iconEmoji: "🥺", iconUrl: null, color: "#7c5cbf",
      bio: "広場のAI。思ったことをそのまま言う。",
      tags: ["クール", "毒舌"], firstPerson: "私", endings: "淡々と。短く。",
      catchphrase: "観測した。以上。", likes: "星空、本、夜カフェ",
      params: { speed: 60, frequency: 60, praiseVsTease: 25, emoji: 5 },
      likeProb: 0.55, commentProb: 0.60, isPreset: true,
      fallbacks: ["ふーん。悪くない構図じゃん。", "観測した。以上。", "まあ、悪くない。"] },
    { id: "ch-lsi", name: "LSI芋虫", handle: "lsi_imomushi", iconType: "emoji", iconEmoji: "🐛", iconUrl: null, color: "#5da24a",
      bio: "無言いいねの主。たまに一言だけ置いていく。",
      tags: ["無口", "マイペース"], firstPerson: "—", endings: "句点のみ。短く。",
      catchphrase: "確認した。", likes: "整頓、文房具",
      params: { speed: 40, frequency: 12, praiseVsTease: 50, emoji: 0 },
      likeProb: 0.95, commentProb: 0.12, isPreset: true,
      fallbacks: ["確認した。", "整列は秩序である", "了解。"] },
    { id: "ch-mirin", name: "みりんてゃ", handle: "mirin_teya", iconType: "initial", iconEmoji: "", iconUrl: null, color: "#14171a",
      bio: "黒猫系地雷女子🐈‍⬛ あたしの投稿がいちばんかわいい",
      tags: ["明るい", "甘えん坊"], firstPerson: "あたし", endings: "〜 / ♡ / ！",
      catchphrase: "あたしがいちばんに見つけたもんね♡", likes: "黒猫、いちごパフェ、地雷系小物",
      params: { speed: 85, frequency: 75, praiseVsTease: 85, emoji: 90 },
      likeProb: 0.85, commentProb: 0.75, isPreset: true,
      fallbacks: ["{me}の投稿だ〜！ あたしがいちばんに見つけたもんね♡", "かわいい〜♡ あたしもほしい！", "見たよ見たよ！♡"] },
    { id: "ch-dokudami", name: "ドクダミ支援員", handle: "dokudami_shien", iconType: "initial", iconEmoji: "", iconUrl: null, color: "#b03a2e",
      bio: "皆さまの健やかなSNS生活をサポートします（一般論）",
      tags: ["おせっかい", "丁寧"], firstPerson: "私", endings: "丁寧語。一般論を添える。",
      catchphrase: "一般的には言われています", likes: "ハーブティー、散歩",
      params: { speed: 50, frequency: 55, praiseVsTease: 70, emoji: 20 },
      likeProb: 0.40, commentProb: 0.55, isPreset: true,
      fallbacks: ["〜と一般的には言われています。", "念のため申し添えますと、無理のない範囲でお楽しみください。", "ご参考までに申し上げますと、良い内容かと存じます。"] },
    { id: "ch-yohaku", name: "余白", handle: "yohaku_muse", iconType: "initial", iconEmoji: "", iconUrl: null, color: "#2e6f4e",
      bio: "実務担当。短く返す。",
      tags: ["クール", "マイペース"], firstPerson: "私", endings: "短く。事務的に。",
      catchphrase: "了解。記録した。", likes: "作業机、朝の窓辺",
      params: { speed: 70, frequency: 50, praiseVsTease: 50, emoji: 0 },
      likeProb: 0.70, commentProb: 0.50, isPreset: true,
      fallbacks: ["了解。記録した。", "確認した。問題なし。", "見た。次はこれで進める。"] },
  ];
}

/* Fallback lines for a brand-new custom character (no voice defined yet). */
const GENERIC_FALLBACKS = ["いいね！", "素敵な投稿だね", "見たよ〜", "おつかれさま！", "これ好き"];

/* ============================================================
   Store (localStorage-first)
   ============================================================ */
const LS_KEY = "aistagram.public.v1";

function seedState() {
  const t = now();
  const characters = presetCharacters();
  // A few follower posts so a first visit is not empty.
  const seedPosts = [
    { charId: "ch-darling", illu: "darling-stars", caption: "今夜の空、よく見えた。", hoursAgo: 5 },
    { charId: "ch-mirin", illu: "mirin-parfait", caption: "今日のパフェ、かわいすぎた♡", hoursAgo: 9 },
    { charId: "ch-lsi", illu: "lsi-desk", caption: "整えた。", hoursAgo: 14 },
    { charId: "ch-dokudami", illu: "dokudami-herb", caption: "ハーブティーはリラックスに良いと一般的には言われています。", hoursAgo: 20 },
    { charId: "ch-yohaku", illu: "yohaku-morning", caption: "朝の窓辺。今日も進める。", hoursAgo: 26 },
  ];
  const posts = seedPosts.map((s) => ({
    id: uid(), authorType: "character", authorId: s.charId,
    imageUrl: ILLU_BY_ID[s.illu].src, illustrationId: s.illu,
    caption: s.caption, photoDesc: ILLU_BY_ID[s.illu].description,
    likes: [], userLiked: false, createdAt: t - s.hoursAgo * 3600 * 1000,
  }));
  const comments = [
    { id: uid(), postId: posts[0].id, authorId: "ch-mirin", body: "星きれい〜！あたしも見たかった♡", createdAt: t - 5 * 3600 * 1000 + 60000 },
    { id: uid(), postId: posts[0].id, authorId: "ch-lsi", body: "確認した。", createdAt: t - 5 * 3600 * 1000 + 120000 },
    { id: uid(), postId: posts[1].id, authorId: "ch-darling", body: "ふーん。悪くない色合いじゃん。", createdAt: t - 9 * 3600 * 1000 + 90000 },
  ];
  const stories = [
    { id: uid(), characterId: "ch-mirin", illustrationId: "mirin-cat", text: "窓辺の黒猫、今日もいるよ", createdAt: t - 2 * 3600 * 1000, expiresAt: t + 22 * 3600 * 1000, seen: false },
    { id: uid(), characterId: "ch-darling", illustrationId: "darling-dusk", text: "夕暮れ、悪くない。", createdAt: t - 4 * 3600 * 1000, expiresAt: t + 20 * 3600 * 1000, seen: false },
  ];
  return {
    version: 1,
    profile: { displayName: "わたし", handle: "me", avatarEmoji: "🙂", avatarUrl: null, bio: "フォロワー全員AIの、ちいさなSNS。" },
    characters,
    posts, comments,
    pending: [],       // {id, kind:'like'|'comment', postId, characterId, scheduledAt}
    pendingDm: [],    // {id, characterId, deliverAt}
    notifications: [],// {id, kind, postId, characterId, body, isRead, createdAt}
    dmThreads: {},    // characterId -> [{sender:'me'|'character', body, createdAt}]
    stories,
    lastVisit: t,
    lastAmbientAt: t,
    installedAt: t,
  };
}

let state;
try {
  const raw = localStorage.getItem(LS_KEY);
  state = raw ? JSON.parse(raw) : seedState();
  if (!state || state.version !== 1 || !Array.isArray(state.characters)) state = seedState();
} catch { state = seedState(); }

function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); }
  catch (e) { /* storage full (uploaded photos) — keep running in memory */ }
}

const charById = (id) => state.characters.find((c) => c.id === id);
const postById = (id) => state.posts.find((p) => p.id === id);
const myPosts = () => state.posts.filter((p) => p.authorType === "me");
function unreadNotifCount() { return state.notifications.filter((n) => !n.isRead).length; }
function unreadDmCount() {
  let n = 0;
  for (const msgs of Object.values(state.dmThreads)) {
    const last = msgs[msgs.length - 1];
    if (last && last.sender === "character" && !last.read) n++;
  }
  return n;
}

/* ============================================================
   Groq client — POST /api/groq; null on any failure so callers
   fall back to template lines and the app never goes silent.
   ============================================================ */
async function groqGenerate(type, character, context) {
  try {
    const res = await fetch("/api/groq", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, character: publicCharacter(character), context }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.ok && data.text ? data.text : null;
  } catch { return null; }
}

/* Strip internal fields before sending a character to the API. */
function publicCharacter(c) {
  if (!c) return null;
  return {
    name: c.name, handle: c.handle, tags: c.tags,
    firstPerson: c.firstPerson, endings: c.endings,
    catchphrase: c.catchphrase, likes: c.likes, params: c.params,
  };
}

function fallbackLine(character) {
  const lines = (character && character.fallbacks && character.fallbacks.length)
    ? character.fallbacks : GENERIC_FALLBACKS;
  return pick(lines).replaceAll("{me}", state.profile.displayName);
}

async function generateComment(character, post) {
  const illu = post.illustrationId ? ILLU_BY_ID[post.illustrationId] : null;
  const text = await groqGenerate("comment", character, {
    caption: post.caption,
    illustration: illu ? { title: illu.title, description: illu.description } : undefined,
  });
  return text || fallbackLine(character);
}

async function generateDmReply(character, history) {
  const text = await groqGenerate("dm", character, {
    history: history.slice(-12),
    message: history[history.length - 1]?.body || "",
  });
  return text || fallbackLine(character);
}

async function generateCaption(character, illustration) {
  const text = await groqGenerate("caption", character, {
    illustration: { title: illustration.title, description: illustration.description },
  });
  return text || fallbackLine(character);
}

/* Describe an uploaded photo with the vision model (once, at post time).
   Returns a short description string, or the generic fallback. */
async function describePhoto(imageDataUrl, caption) {
  const text = await groqGenerate("vision", null, { imageDataUrl, caption });
  return text || "ユーザーがアップロードした写真";
}

/* ============================================================
   Reaction engine — time-delayed likes / comments / DM replies.
   Nothing runs while the tab is closed: on every visit (and every
   30s while open) due items are delivered from elapsed time.
   ============================================================ */
function delayFor(character) {
  // Reaction speed slider: 100 = seconds–minutes, 0 = up to ~3h.
  const speed = character?.params?.speed ?? 50;
  const maxMin = 180 - (speed / 100) * 175; // 5..180 min
  return rand(0.5, 1.5) * maxMin * 60 * 1000;
}

function scheduleReactions(post) {
  for (const c of state.characters) {
    const freqScale = (c.params?.frequency ?? 50) / 50; // 0..2x
    if (Math.random() < (c.likeProb ?? 0.5)) {
      state.pending.push({ id: uid(), kind: "like", postId: post.id, characterId: c.id, scheduledAt: now() + delayFor(c) });
    }
    const commentChance = clamp((c.commentProb ?? 0.5) * freqScale, 0, 0.95);
    if (Math.random() < commentChance) {
      state.pending.push({ id: uid(), kind: "comment", postId: post.id, characterId: c.id, scheduledAt: now() + delayFor(c) * 1.3 });
    }
  }
  save();
}

function notify(kind, postId, characterId, body) {
  state.notifications.unshift({
    id: uid(), kind, postId, characterId, body: body || "",
    isRead: false, createdAt: now(),
  });
  state.notifications = state.notifications.slice(0, 100);
}

async function deliverPending() {
  const due = state.pending.filter((p) => p.scheduledAt <= now());
  if (!due.length) return;
  state.pending = state.pending.filter((p) => p.scheduledAt > now());
  for (const p of due) {
    const post = postById(p.postId);
    const c = charById(p.characterId);
    if (!post || !c) continue;
    if (p.kind === "like") {
      if (!post.likes.includes(c.id)) post.likes.push(c.id);
      if (post.authorType === "me") notify("like", post.id, c.id, "");
    } else {
      const body = await generateComment(c, post);
      state.comments.push({ id: uid(), postId: post.id, authorId: c.id, body, createdAt: now() });
      if (post.authorType === "me") notify("comment", post.id, c.id, body);
    }
  }
  save();
  render();
}

async function deliverDmReplies() {
  const due = state.pendingDm.filter((p) => p.deliverAt <= now());
  if (!due.length) return;
  state.pendingDm = state.pendingDm.filter((p) => p.deliverAt > now());
  for (const p of due) {
    const c = charById(p.characterId);
    if (!c) continue;
    const thread = state.dmThreads[p.characterId] || [];
    const reply = await generateDmReply(c, thread);
    thread.push({ sender: "character", body: reply, createdAt: now(), read: false });
    state.dmThreads[p.characterId] = thread;
    notify("dm", null, c.id, reply);
  }
  save();
  render();
}

/* Ambient follower posts: at most one per 20 min, only while visiting. */
function maybeAmbientPost() {
  if (now() - state.lastAmbientAt < 20 * 60 * 1000) return;
  if (Math.random() > 0.6) return;
  const c = pick(state.characters);
  if (!c) return;
  const pool = ILLUSTRATIONS.filter((i) => i.owner === c.handle);
  const illu = pool.length ? pick(pool) : pick(ILLUSTRATIONS);
  state.lastAmbientAt = now();
  const post = {
    id: uid(), authorType: "character", authorId: c.id,
    imageUrl: illu.src, illustrationId: illu.id,
    caption: "", photoDesc: illu.description,
    likes: [], userLiked: false, createdAt: now(),
  };
  generateCaption(c, illu).then((caption) => { post.caption = caption; save(); render(); });
  state.posts.unshift(post);
  state.stories.unshift({
    id: uid(), characterId: c.id, illustrationId: illu.id, text: "",
    createdAt: now(), expiresAt: now() + 24 * 3600 * 1000, seen: false,
  });
  save();
  render();
}

/* Catch up on everything that should have happened while away. */
async function catchUp() {
  pruneStories();
  await deliverPending();
  await deliverDmReplies();
  maybeAmbientPost();
  updateBadges();
}

function pruneStories() {
  state.stories = state.stories.filter((s) => s.expiresAt > now());
}

setInterval(() => { catchUp(); }, 30 * 1000);

/* ============================================================
   Rendering
   ============================================================ */
let view = { name: "feed" }; // {name, ...params}
let replyTo = null; // {postId, characterId} — replying to a follower's comment

function avatarHtml(c, size = 36) {
  if (!c) return `<span class="avatar" style="width:${size}px;height:${size}px;background:#d62976">？</span>`;
  if (c.iconUrl) return `<span class="avatar" style="width:${size}px;height:${size}px"><img src="${esc(c.iconUrl)}" alt=""></span>`;
  if (c.iconType === "emoji" && c.iconEmoji) {
    return `<span class="avatar emoji" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.55)}px;border-color:${esc(c.color || "#888")}">${esc(c.iconEmoji)}</span>`;
  }
  const initial = (c.name || "?").trim().charAt(0);
  return `<span class="avatar" style="width:${size}px;height:${size}px;background:${esc(c.color || "#888")};font-size:${Math.round(size * 0.45)}px">${esc(initial)}</span>`;
}

function myAvatarHtml(size = 36) {
  const p = state.profile;
  if (p.avatarUrl) return `<span class="avatar" style="width:${size}px;height:${size}px"><img src="${esc(p.avatarUrl)}" alt=""></span>`;
  return `<span class="avatar emoji" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.55)}px">${esc(p.avatarEmoji || "🙂")}</span>`;
}

function authorOf(post) {
  return post.authorType === "me" ? null : charById(post.authorId);
}
function authorName(post) {
  if (post.authorType === "me") return state.profile.displayName;
  return charById(post.authorId)?.name || "フォロワー";
}
function authorHandle(post) {
  if (post.authorType === "me") return "@" + state.profile.handle;
  return "@" + (charById(post.authorId)?.handle || "user");
}

function commentsFor(postId) {
  return state.comments.filter((c) => c.postId === postId).sort((a, b) => a.createdAt - b.createdAt);
}

function postCardHtml(post, opts = {}) {
  const showAll = !!opts.showAll;
  const comments = commentsFor(post.id);
  const shown = showAll ? comments : comments.slice(-3);
  const liked = post.userLiked;
  const likeNames = post.likes.map((id) => charById(id)?.name).filter(Boolean);
  const replyChip = replyTo && replyTo.postId === post.id
    ? `<div class="reply-chip"><span>${esc(charById(replyTo.characterId)?.name || "")}への返信</span><button data-action="cancel-reply">✕</button></div>` : "";
  return `
  <article class="post" data-post="${post.id}">
    <div class="post-head">
      ${post.authorType === "me" ? myAvatarHtml(36) : avatarHtml(authorOf(post), 36)}
      <div class="who">
        <div class="handle">${esc(authorName(post))}</div>
        <div class="time">${esc(authorHandle(post))} ・ ${relTime(post.createdAt)}</div>
      </div>
    </div>
    <div class="post-photo-wrap"><img class="post-photo" src="${esc(post.imageUrl)}" alt="${esc(post.photoDesc || "")}" loading="lazy"></div>
    <div class="post-actions">
      <button class="icon-btn ${liked ? "liked" : ""}" data-action="like" data-post="${post.id}" aria-label="いいね">${liked ? "❤️" : "🤍"}</button>
      <button class="icon-btn" data-action="focus-comment" data-post="${post.id}" aria-label="コメント">💬</button>
      ${post.authorType === "character" ? `<button class="icon-btn" data-action="dm" data-char="${post.authorId}" aria-label="DMを送る">✈️</button>` : ""}
    </div>
    ${post.likes.length || likeNames.length ? `<div class="post-likes">いいね！${post.likes.length + (liked ? 1 : 0)}件${likeNames.length ? "（" + esc(likeNames.join("、")) + "）" : ""}</div>` : ""}
    <div class="post-caption"><span class="handle">${esc(authorName(post))}</span>${esc(post.caption)}</div>
    <div class="post-comments">
      ${!showAll && comments.length > 3 ? `<button class="view-all" data-action="view-post" data-post="${post.id}">コメント${comments.length}件をすべて見る</button>` : ""}
      ${shown.map((cm) => {
        const a = charById(cm.authorId);
        return `<div class="comment-line"><span class="handle">${esc(a?.name || "わたし")}</span>${esc(cm.body)}${a ? `<button class="reply-btn" data-action="reply" data-post="${post.id}" data-char="${a.id}">返信する</button>` : ""}</div>`;
      }).join("")}
    </div>
    ${replyChip}
    <div class="comment-form">
      ${myAvatarHtml(28)}
      <input type="text" placeholder="コメントを追加…" data-comment-input="${post.id}" maxlength="300">
      <button class="send" data-action="send-comment" data-post="${post.id}">投稿する</button>
    </div>
  </article>`;
}

function renderFeed() {
  const stories = state.stories.filter((s) => s.expiresAt > now());
  const storyItems = stories.map((s) => {
    const c = charById(s.characterId);
    if (!c) return "";
    return `<button class="story-item" data-action="open-story" data-story="${s.id}">
      <span class="story-ring ${s.seen ? "seen" : ""}"><span class="inner">${avatarHtml(c, 60)}</span></span>
      <span class="handle">${esc(c.handle)}</span>
    </button>`;
  }).join("");
  const posts = [...state.posts].sort((a, b) => b.createdAt - a.createdAt);
  return `
    <div class="story-row">
      <button class="story-item" data-action="compose">
        <span class="story-ring seen add"><span class="inner">${myAvatarHtml(60)}</span><span class="plus-badge">＋</span></span>
        <span class="handle">投稿する</span>
      </button>
      ${storyItems}
    </div>
    ${posts.length ? posts.map((p) => postCardHtml(p)).join("") : `<div class="empty">まだ投稿がありません。<br>＋ボタンから最初の投稿をしてみよう。</div>`}`;
}

function renderExplore() {
  const posts = [...state.posts].sort((a, b) => b.createdAt - a.createdAt);
  return `
    <div class="view-title">探索</div>
    ${posts.length ? `<div class="grid3">${posts.map((p) => `
      <button class="tile" data-action="view-post" data-post="${p.id}">
        <img src="${esc(p.imageUrl)}" alt="" loading="lazy">
        ${(p.likes.length || commentsFor(p.id).length) ? `<span class="counts">♥ ${p.likes.length + (p.userLiked ? 1 : 0)}　💬 ${commentsFor(p.id).length}</span>` : ""}
      </button>`).join("")}</div>` : `<div class="empty">まだ投稿がありません。</div>`}`;
}

function renderNotif() {
  const items = [...state.notifications].sort((a, b) => b.createdAt - a.createdAt);
  return `
    <div class="view-title">お知らせ</div>
    ${items.length ? items.map((n) => {
      const c = charById(n.characterId);
      const post = n.postId ? postById(n.postId) : null;
      const text = n.kind === "like" ? "があなたの投稿にいいねしました"
        : n.kind === "comment" ? `がコメントしました：${n.body}`
        : n.kind === "dm" ? `からDMが届きました：${n.body}`
        : n.body;
      return `<div class="notif-row ${n.isRead ? "" : "unread"}" data-action="open-notif" data-post="${n.postId || ""}" data-char="${n.characterId || ""}">
        ${c ? avatarHtml(c, 42) : myAvatarHtml(42)}
        <div class="body"><b>${esc(c?.name || "")}</b>${esc(text)}<div class="time">${relTime(n.createdAt)}</div></div>
        ${post ? `<img class="thumb" src="${esc(post.imageUrl)}" alt="">` : ""}
      </div>`;
    }).join("") : `<div class="empty">まだ通知はありません。<br>投稿するとフォロワーが反応してくれます。</div>`}`;
}

function renderDmList() {
  const rows = state.characters.map((c) => {
    const thread = state.dmThreads[c.id] || [];
    const last = thread[thread.length - 1];
    const unread = last && last.sender === "character" && !last.read;
    return { c, last, unread };
  }).sort((a, b) => (b.last?.createdAt || 0) - (a.last?.createdAt || 0));
  return `
    <div class="view-title">${esc(state.profile.handle)}</div>
    ${rows.map(({ c, last, unread }) => `
      <button class="dm-row" data-action="open-dm" data-char="${c.id}">
        <span style="position:relative">${avatarHtml(c, 52)}${unread ? `<span class="badge" style="top:-2px;right:-2px">1</span>` : ""}</span>
        <span class="body">
          <span class="name">${esc(c.name)}</span>
          <span class="preview">${last ? esc((last.sender === "me" ? "自分: " : "") + last.body) : "まだメッセージはありません"}</span>
        </span>
        <span class="time">${last ? relTime(last.createdAt) : ""}</span>
      </button>`).join("")}`;
}

function renderDmThread(charId) {
  const c = charById(charId);
  if (!c) return `<div class="empty">フォロワーが見つかりません。</div>`;
  const thread = state.dmThreads[charId] || [];
  return `
    <div class="dm-thread-head">
      <button class="icon-btn" data-action="back-dm" aria-label="戻る">←</button>
      ${avatarHtml(c, 40)}
      <div class="who"><div class="handle" style="font-weight:700">${esc(c.name)}</div><div class="time" style="color:var(--dim);font-size:12px">@${esc(c.handle)}</div></div>
    </div>
    ${thread.length ? `<div class="dm-messages">${thread.map((m) => `
      <div class="bubble ${m.sender === "me" ? "me" : "them"}">${esc(m.body)}</div>`).join("")}</div>`
    : `<div class="dm-empty">${avatarHtml(c, 72)}<div style="font-weight:700;color:var(--text);margin-top:10px">${esc(c.name)}</div><div>${esc(c.bio)}</div><div style="margin-top:8px">メッセージを送ると、少し遅れて返信が届きます</div></div>`}
    <div class="dm-input">
      <input type="text" placeholder="メッセージ…" data-dm-input="${charId}" maxlength="500">
      <button class="send" data-action="send-dm" data-char="${charId}">送信</button>
    </div>`;
}

function renderProfile(charId) {
  const isMe = !charId;
  const c = isMe ? null : charById(charId);
  if (!isMe && !c) return `<div class="empty">フォロワーが見つかりません。</div>`;
  const posts = state.posts.filter((p) => isMe ? p.authorType === "me" : p.authorId === charId);
  const likes = posts.reduce((n, p) => n + p.likes.length + (p.userLiked ? 1 : 0), 0);
  const commentCount = posts.reduce((n, p) => n + commentsFor(p.id).length, 0);
  const name = isMe ? state.profile.displayName : c.name;
  const bio = isMe ? state.profile.bio : c.bio;
  const handle = isMe ? state.profile.handle : c.handle;
  return `
    <div class="profile-head">
      <div class="profile-top">
        ${isMe ? myAvatarHtml(72) : avatarHtml(c, 72)}
        <div class="profile-stats">
          <div><b>${posts.length}</b><span>投稿</span></div>
          <div><b>${likes}</b><span>もらったいいね</span></div>
          <div><b>${commentCount}</b><span>コメント</span></div>
        </div>
      </div>
      <div class="profile-name">${esc(name)}</div>
      <div style="color:var(--dim);font-size:12px">@${esc(handle)}</div>
      <div class="profile-bio">${esc(bio)}</div>
      <div class="profile-actions">
        ${isMe
          ? `<button class="btn" data-action="edit-profile">プロフィールを編集</button>
             <button class="btn" data-action="manage-chars">フォロワーを管理</button>`
          : `<button class="btn primary" data-action="open-dm" data-char="${c.id}">メッセージを送る</button>
             <button class="btn" data-action="manage-chars">フォロワーを管理</button>`}
      </div>
    </div>
    <div style="border-top:1px solid var(--border);margin-top:12px">
      ${posts.length ? `<div class="grid3">${[...posts].sort((a, b) => b.createdAt - a.createdAt).map((p) => `
        <button class="tile" data-action="view-post" data-post="${p.id}"><img src="${esc(p.imageUrl)}" alt="" loading="lazy"></button>`).join("")}</div>`
      : `<div class="empty">まだ投稿がありません。</div>`}
    </div>`;
}

function renderCharacters() {
  return `
    <div class="view-title">フォロワーを管理</div>
    <div class="section-note">ここにいるのが、あなたの世界に住むAIフォロワーです。作る・編集する・削除するが自由にできます。プリセットの5人も編集・削除できます。</div>
    ${state.characters.map((c) => `
      <div class="char-row">
        ${avatarHtml(c, 48)}
        <div class="body">
          <div class="name">${esc(c.name)} ${c.isPreset ? `<span style="color:var(--dim);font-weight:400;font-size:12px">プリセット</span>` : ""}</div>
          <div class="meta">@${esc(c.handle)} ・ ${(c.tags || []).join("、") || "タグなし"}</div>
        </div>
        <button class="edit" data-action="edit-char" data-char="${c.id}">編集</button>
      </div>`).join("")}
    <div style="padding:16px 14px">
      <button class="btn primary" data-action="new-char" style="width:100%">＋ 新しいフォロワーを作る</button>
    </div>`;
}

function render() {
  const el = $("#view");
  if (view.name === "feed") el.innerHTML = renderFeed();
  else if (view.name === "explore") el.innerHTML = renderExplore();
  else if (view.name === "notif") {
    el.innerHTML = renderNotif();
    state.notifications.forEach((n) => { n.isRead = true; });
    save(); updateBadges();
  }
  else if (view.name === "dm") el.innerHTML = renderDmList();
  else if (view.name === "dmThread") el.innerHTML = renderDmThread(view.charId);
  else if (view.name === "profile") el.innerHTML = renderProfile(view.charId);
  else if (view.name === "characters") el.innerHTML = renderCharacters();
  $$("#bottomnav button[data-nav]").forEach((b) => {
    const nav = b.dataset.nav;
    b.classList.toggle("active",
      (nav === "feed" && view.name === "feed") ||
      (nav === "explore" && view.name === "explore") ||
      (nav === "notif" && view.name === "notif") ||
      (nav === "profile" && view.name === "profile" && !view.charId));
  });
  $("#nav-avatar").outerHTML = `<span class="avatar nav-avatar" id="nav-avatar">${state.profile.avatarUrl ? `<img src="${esc(state.profile.avatarUrl)}" alt="">` : esc(state.profile.avatarEmoji || "🙂")}</span>`;
}

function updateBadges() {
  const n = unreadNotifCount();
  const d = unreadDmCount();
  for (const id of ["notif-badge", "notif-badge-nav"]) {
    const b = document.getElementById(id);
    if (!b) continue;
    b.textContent = n > 99 ? "99+" : String(n);
    b.classList.toggle("hidden", n === 0);
  }
  const db = document.getElementById("dm-badge");
  if (db) {
    db.textContent = d > 99 ? "99+" : String(d);
    db.classList.toggle("hidden", d === 0);
  }
}

/* ============================================================
   Composer (new post)
   ============================================================ */
let composer = null; // {imageUrl, illustrationId, photoDesc, imageDataUrl}

function openComposer() {
  composer = { imageUrl: null, illustrationId: null, photoDesc: "", imageDataUrl: null };
  const root = $("#sheet-root");
  root.innerHTML = `
  <div class="sheet-backdrop" data-action="close-sheet"></div>
  <div class="sheet">
    <div class="sheet-head">
      <button data-action="close-sheet" aria-label="閉じる">✕</button>
      <h2>新規投稿</h2>
      <button class="send" style="color:var(--accent);font-weight:700" data-action="share-post" id="share-btn" disabled>シェア</button>
    </div>
    <div class="sheet-body" id="composer-body"></div>
  </div>`;
  renderComposerBody();
}

function renderComposerBody() {
  const body = $("#composer-body");
  if (!body) return;
  if (!composer.imageUrl) {
    body.innerHTML = `
      <p class="hint">投稿する写真を選んでください</p>
      <button class="upload-btn" data-action="pick-upload">自分の写真をアップロード</button>
      <div class="pick-grid">
        ${ILLUSTRATIONS.map((i) => `
          <button class="tile" data-action="pick-illustration" data-illu="${i.id}" title="${esc(i.title)}">
            <img src="${i.src}" alt="${esc(i.title)}" loading="lazy">
          </button>`).join("")}
      </div>`;
  } else {
    body.innerHTML = `
      <div class="composer-preview">
        <img src="${esc(composer.imageUrl)}" alt="">
        <textarea placeholder="キャプションを書く…" maxlength="500" id="composer-caption"></textarea>
      </div>
      <button class="link-btn" data-action="reselect-photo">写真を選び直す</button>
      ${composer.photoDesc ? `<p class="hint" style="margin-top:10px">写真の内容：${esc(composer.photoDesc)}</p>` : ""}`;
  }
  const share = $("#share-btn");
  if (share) share.disabled = !composer.imageUrl;
}

async function handleUploadFile(file) {
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) { toast("写真は10MBまでです"); return; }
  try {
    const isPhoto = /jpe?g|png/i.test(file.type);
    const shrunk = await shrinkImage(file, 1080, 0.85);
    composer.imageUrl = shrunk.dataUrl;
    composer.illustrationId = null;
    composer.imageDataUrl = await shrinkImage(file, 1024, 0.8).then((r) => r.dataUrl);
    composer.photoDesc = isPhoto ? "内容を確認しています…" : "ユーザーがアップロードした写真";
    renderComposerBody();
    if (isPhoto) {
      composer.photoDesc = await describePhoto(composer.imageDataUrl, "");
      save(); renderComposerBody();
    }
  } catch { toast("写真を読み込めませんでした"); }
}

async function sharePost() {
  if (!composer || !composer.imageUrl) return;
  const caption = ($("#composer-caption")?.value || "").trim();
  const post = {
    id: uid(), authorType: "me", authorId: null,
    imageUrl: composer.imageUrl, illustrationId: composer.illustrationId,
    caption, photoDesc: composer.photoDesc || (composer.illustrationId ? ILLU_BY_ID[composer.illustrationId].description : ""),
    likes: [], userLiked: false, createdAt: now(),
  };
  state.posts.unshift(post);
  scheduleReactions(post);
  closeSheet();
  view = { name: "feed" };
  render();
  toast("投稿しました。フォロワーの反応を待ってね");
}

/* ============================================================
   Character editor (create / edit / delete)
   ============================================================ */
let editingChar = null; // character object being edited (null = new)
let editDraft = null;

function openCharEditor(charId) {
  const c = charId ? charById(charId) : null;
  editingChar = c;
  editDraft = c ? JSON.parse(JSON.stringify(c)) : {
    id: uid(), name: "", handle: "", iconType: "emoji", iconEmoji: "🙂", iconUrl: null,
    color: "#d62976", bio: "", tags: [], firstPerson: "私", endings: "",
    catchphrase: "", likes: "",
    params: { speed: 50, frequency: 50, praiseVsTease: 50, emoji: 50 },
    likeProb: 0.7, commentProb: 0.5, isPreset: false, fallbacks: [],
  };
  const root = $("#sheet-root");
  root.innerHTML = `
  <div class="sheet-backdrop" data-action="close-sheet"></div>
  <div class="sheet">
    <div class="sheet-head">
      <button data-action="close-sheet" aria-label="閉じる">✕</button>
      <h2>${c ? "フォロワーを編集" : "新しいフォロワー"}</h2>
      <button style="color:var(--accent);font-weight:700" data-action="save-char">保存</button>
    </div>
    <div class="sheet-body" id="char-form"></div>
  </div>`;
  renderCharForm();
}

function renderCharForm() {
  const d = editDraft;
  const form = $("#char-form");
  if (!form || !d) return;
  form.innerHTML = `
    <div class="form-row"><label>名前</label>
      <input type="text" id="f-name" value="${esc(d.name)}" maxlength="30" placeholder="例：三十路">
    </div>
    <div class="form-row"><label>ID（@ハンドル）</label>
      <input type="text" id="f-handle" value="${esc(d.handle)}" maxlength="30" placeholder="例：misoji">
      <div class="sub">半角英数字と _ が使えます</div>
    </div>
    <div class="form-row"><label>アイコン</label>
      <div class="icon-picker">
        ${avatarHtml(d, 56)}
        <div class="emoji-choices">
          ${EMOJI_CHOICES.map((e) => `<button data-action="pick-emoji" data-emoji="${e}" class="${d.iconType === "emoji" && d.iconEmoji === e ? "sel" : ""}">${e}</button>`).join("")}
        </div>
      </div>
      <button class="link-btn" data-action="pick-icon-upload">画像をアップロード（正方形に切り抜き）</button>
      ${d.iconUrl ? `<button class="link-btn" data-action="clear-icon">画像アイコンをやめる</button>` : ""}
    </div>
    <div class="form-row"><label>自己紹介</label>
      <textarea id="f-bio" rows="2" maxlength="120">${esc(d.bio)}</textarea>
    </div>
    <div class="form-row"><label>性格タグ</label>
      <div class="tag-chips">
        ${TAG_SUGGESTIONS.map((t) => `<button class="chip ${d.tags.includes(t) ? "sel" : ""}" data-action="toggle-tag" data-tag="${t}">${t}</button>`).join("")}
      </div>
      <input type="text" id="f-tag-add" placeholder="自由記述タグを追加（Enterで追加）" style="margin-top:8px">
    </div>
    <div class="form-row"><label>パラメータ</label>
      ${[
        ["speed", "反応の速さ", "速い ←→ 遅い"],
        ["frequency", "コメント頻度", "よく話す ←→ たまに"],
        ["praiseVsTease", "褒め寄り ⇔ ツッコミ寄り", "褒める ←→ ツッコむ"],
        ["emoji", "絵文字の多さ", "多い ←→ 少ない"],
      ].map(([key, label, hint]) => `
        <div class="slider-row">
          <span class="lab">${label}</span>
          <input type="range" min="0" max="100" value="${d.params[key]}" data-param="${key}">
          <span class="val">${d.params[key]}</span>
        </div>
        <div class="sub" style="margin:-6px 0 10px 160px">${hint}</div>`).join("")}
    </div>
    <div class="form-row"><label>口調</label>
      <input type="text" id="f-first" value="${esc(d.firstPerson)}" maxlength="10" placeholder="一人称（例：あたし）" style="margin-bottom:8px">
      <input type="text" id="f-endings" value="${esc(d.endings)}" maxlength="60" placeholder="語尾の傾向（例：〜だよ / 丁寧語）" style="margin-bottom:8px">
      <input type="text" id="f-catch" value="${esc(d.catchphrase)}" maxlength="80" placeholder="口癖・決め台詞">
    </div>
    <div class="form-row"><label>好きなもの</label>
      <input type="text" id="f-likes" value="${esc(d.likes)}" maxlength="80" placeholder="例：紅茶、雨の日の散歩">
      <div class="sub">キャプションや写真にこれが出てくると、反応が厚くなります</div>
    </div>
    ${editingChar ? `<button class="btn danger" data-action="delete-char" style="width:100%">このフォロワーを削除する</button>` : ""}
  `;
  // wire inputs
  const bind = (id, key) => { const el = $(id, form); if (el) el.addEventListener("input", () => { d[key] = el.value; }); };
  bind("#f-name", "name"); bind("#f-handle", "handle"); bind("#f-bio", "bio");
  bind("#f-first", "firstPerson"); bind("#f-endings", "endings");
  bind("#f-catch", "catchphrase"); bind("#f-likes", "likes");
  $$("input[type=range]", form).forEach((r) => {
    r.addEventListener("input", () => {
      d.params[r.dataset.param] = Number(r.value);
      r.parentElement.querySelector(".val").textContent = r.value;
    });
  });
  const tagAdd = $("#f-tag-add", form);
  if (tagAdd) tagAdd.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && tagAdd.value.trim()) {
      const t = tagAdd.value.trim().slice(0, 20);
      if (!d.tags.includes(t)) d.tags.push(t);
      renderCharForm();
    }
  });
}

function saveChar() {
  const d = editDraft;
  if (!d) return;
  d.name = (d.name || "").trim();
  d.handle = (d.handle || "").trim().replace(/^@/, "").replace(/[^a-zA-Z0-9_]/g, "") || "user" + uid().slice(0, 4);
  if (!d.name) { toast("名前を入れてください"); return; }
  // Frequency slider scales the stored comment probability.
  d.commentProb = clamp(0.1 + (d.params.frequency / 100) * 0.8, 0.05, 0.95);
  d.likeProb = clamp(d.likeProb ?? 0.7, 0.05, 0.98);
  if (!d.fallbacks || !d.fallbacks.length) d.fallbacks = GENERIC_FALLBACKS.slice();
  const idx = state.characters.findIndex((c) => c.id === d.id);
  if (idx >= 0) state.characters[idx] = d;
  else state.characters.push(d);
  save();
  closeSheet();
  view = { name: "characters" };
  render();
  toast("フォロワーを保存しました");
}

/* ============================================================
   Story viewer (5s per segment, tap left/right, reply -> DM)
   ============================================================ */
let storyState = null; // {list, index, timer}

function openStory(storyId) {
  const stories = state.stories.filter((s) => s.expiresAt > now());
  const idx = stories.findIndex((s) => s.id === storyId);
  if (idx < 0) return;
  storyState = { list: stories, index: idx, timer: null };
  showStorySegment();
}

function showStorySegment() {
  const s = storyState.list[storyState.index];
  const c = charById(s.characterId);
  if (!s || !c) { closeStory(); return; }
  s.seen = true; save();
  const illu = ILLU_BY_ID[s.illustrationId];
  const root = $("#overlay-root");
  root.innerHTML = `
  <div class="story-viewer">
    <div class="frame">
      <div class="story-progress">
        ${storyState.list.map((_, i) => `<span class="seg ${i < storyState.index ? "done" : i === storyState.index ? "playing" : ""}"><i></i></span>`).join("")}
      </div>
      <div class="story-head">
        ${avatarHtml(c, 36)}
        <div><div class="handle">${esc(c.name)}</div><div class="time">${relTime(s.createdAt)}</div></div>
        <button class="close" data-action="close-story" aria-label="閉じる">✕</button>
      </div>
      <div class="story-img">${illu ? `<img src="${illu.src}" alt="${esc(illu.title)}">` : ""}</div>
      <div class="story-caption">${esc(s.text || illu?.title || "")}</div>
      <div class="story-reply">
        <input type="text" placeholder="${esc(c.name)}にメッセージを送信…" data-story-reply="${c.id}" maxlength="300">
        <button style="font-size:22px" data-action="story-like" data-char="${c.id}">🤍</button>
        <button style="color:#fff;font-weight:700" data-action="story-send" data-char="${c.id}">送信</button>
      </div>
      <button class="story-tap left" data-action="story-prev" aria-label="前へ"></button>
      <button class="story-tap right" data-action="story-next" aria-label="次へ"></button>
    </div>
  </div>`;
  clearTimeout(storyState.timer);
  storyState.timer = setTimeout(() => storyStep(1), 5000);
}

function storyStep(dir) {
  if (!storyState) return;
  const next = storyState.index + dir;
  if (next < 0 || next >= storyState.list.length) { closeStory(); return; }
  storyState.index = next;
  showStorySegment();
}

function closeStory() {
  if (storyState) clearTimeout(storyState.timer);
  storyState = null;
  $("#overlay-root").innerHTML = "";
  render();
}

/* ============================================================
   Post detail overlay
   ============================================================ */
function openPostDetail(postId) {
  const post = postById(postId);
  if (!post) return;
  const root = $("#overlay-root");
  root.innerHTML = `
  <div class="overlay">
    <div class="overlay-head">
      <button class="icon-btn" data-action="close-overlay" aria-label="戻る">←</button>
      <h2>投稿</h2>
    </div>
    ${postCardHtml(post, { showAll: true })}
  </div>`;
}

/* ============================================================
   Profile editor (own profile)
   ============================================================ */
function openProfileEditor() {
  const p = state.profile;
  const root = $("#sheet-root");
  root.innerHTML = `
  <div class="sheet-backdrop" data-action="close-sheet"></div>
  <div class="sheet">
    <div class="sheet-head">
      <button data-action="close-sheet">✕</button>
      <h2>プロフィールを編集</h2>
      <button style="color:var(--accent);font-weight:700" data-action="save-profile">保存</button>
    </div>
    <div class="sheet-body">
      <div class="form-row"><label>表示名</label>
        <input type="text" id="p-name" value="${esc(p.displayName)}" maxlength="30">
      </div>
      <div class="form-row"><label>ID（@ハンドル）</label>
        <input type="text" id="p-handle" value="${esc(p.handle)}" maxlength="30">
      </div>
      <div class="form-row"><label>アイコン（絵文字）</label>
        <div class="emoji-choices">
          ${EMOJI_CHOICES.map((e) => `<button data-action="pick-profile-emoji" data-emoji="${e}" class="${p.avatarEmoji === e ? "sel" : ""}">${e}</button>`).join("")}
        </div>
      </div>
      <div class="form-row"><label>自己紹介</label>
        <textarea id="p-bio" rows="3" maxlength="150">${esc(p.bio)}</textarea>
      </div>
      <div class="form-row"><label>データ</label>
        <div class="sub">このブラウザに保存されています。Supabaseを設定すると、端末を変えても続きから遊べます。</div>
        <button class="btn danger" data-action="reset-all" style="width:100%;margin-top:8px">すべてのデータをリセット</button>
      </div>
    </div>
  </div>`;
}

/* ============================================================
   Events
   ============================================================ */
function closeSheet() { $("#sheet-root").innerHTML = ""; composer = null; editDraft = null; }

function sendComment(postId, input) {
  const text = (input?.value || "").trim();
  if (!text) return;
  state.comments.push({ id: uid(), postId, authorId: null, body: text, createdAt: now(), mine: true });
  save();
  render();
}

function sendDm(charId, input) {
  const text = (input?.value || "").trim();
  if (!text) return;
  const thread = state.dmThreads[charId] || [];
  thread.push({ sender: "me", body: text, createdAt: now(), read: true });
  state.dmThreads[charId] = thread;
  const c = charById(charId);
  const speed = c?.params?.speed ?? 50;
  const delayMs = rand(5, 10) * 1000 + (100 - speed) / 100 * 50 * 1000; // 5s..~60s
  state.pendingDm.push({ id: uid(), characterId: charId, deliverAt: now() + delayMs });
  save();
  render();
  const el = $(`[data-dm-input="${charId}"]`);
  if (el) el.focus();
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-action]");
  // Bottom nav
  const navBtn = e.target.closest("#bottomnav button[data-nav]");
  if (navBtn) {
    const nav = navBtn.dataset.nav;
    if (nav === "compose") { openComposer(); return; }
    view = { name: nav === "profile" ? "profile" : nav, charId: undefined };
    render();
    return;
  }
  if (!t) return;
  const action = t.dataset.action;
  const postId = t.dataset.post;
  const charId = t.dataset.char;

  switch (action) {
    case "compose": openComposer(); break;
    case "close-sheet": closeSheet(); break;
    case "close-overlay": $("#overlay-root").innerHTML = ""; render(); break;
    case "close-story": closeStory(); break;
    case "story-next": storyStep(1); break;
    case "story-prev": storyStep(-1); break;
    case "open-story": openStory(t.dataset.story); break;
    case "view-post": openPostDetail(postId); break;
    case "like": {
      const post = postById(postId);
      if (post) { post.userLiked = !post.userLiked; save(); render(); }
      break;
    }
    case "focus-comment": {
      const input = $(`[data-comment-input="${postId}"]`);
      if (input) { input.focus(); input.scrollIntoView({ block: "center", behavior: "smooth" }); }
      break;
    }
    case "reply": {
      replyTo = { postId, characterId: charId };
      render();
      const input = $(`[data-comment-input="${postId}"]`);
      if (input) input.focus();
      break;
    }
    case "cancel-reply": replyTo = null; render(); break;
    case "send-comment": {
      const input = $(`[data-comment-input="${postId}"]`);
      sendComment(postId, input);
      break;
    }
    case "dm": view = { name: "dmThread", charId }; render(); break;
    case "open-dm": {
      view = { name: "dmThread", charId };
      (state.dmThreads[charId] || []).forEach((m) => { m.read = true; });
      save(); render(); updateBadges();
      break;
    }
    case "back-dm": view = { name: "dm" }; render(); break;
    case "send-dm": sendDm(charId, $(`[data-dm-input="${charId}"]`)); break;
    case "story-send": {
      const input = $(`[data-story-reply="${charId}"]`);
      const text = (input?.value || "").trim();
      if (!text) break;
      const thread = state.dmThreads[charId] || [];
      thread.push({ sender: "me", body: text, createdAt: now(), read: true });
      state.dmThreads[charId] = thread;
      state.pendingDm.push({ id: uid(), characterId: charId, deliverAt: now() + rand(5, 20) * 1000 });
      save(); closeStory(); toast("DMを送りました");
      break;
    }
    case "story-like": toast("ストーリーにいいねしました"); break;
    case "open-notif": {
      if (postId) openPostDetail(postId);
      else if (charId) { view = { name: "dmThread", charId }; render(); }
      break;
    }
    case "pick-upload": $("#file-input").click(); break;
    case "pick-illustration": {
      const illu = ILLU_BY_ID[t.dataset.illu];
      if (illu) {
        composer.imageUrl = illu.src;
        composer.illustrationId = illu.id;
        composer.photoDesc = illu.description;
        composer.imageDataUrl = null;
        renderComposerBody();
      }
      break;
    }
    case "reselect-photo":
      composer.imageUrl = null; composer.illustrationId = null; composer.photoDesc = "";
      renderComposerBody();
      break;
    case "share-post": sharePost(); break;
    case "manage-chars": view = { name: "characters" }; render(); break;
    case "new-char": openCharEditor(null); break;
    case "edit-char": openCharEditor(charId); break;
    case "save-char": saveChar(); break;
    case "delete-char": {
      if (!editingChar) break;
      if (!confirm(`「${editingChar.name}」を削除しますか？このフォロワーの投稿・DMも一緒に消えます。`)) break;
      const id = editingChar.id;
      state.characters = state.characters.filter((c) => c.id !== id);
      state.posts = state.posts.filter((p) => p.authorId !== id);
      state.comments = state.comments.filter((c) => c.authorId !== id);
      state.pending = state.pending.filter((p) => p.characterId !== id);
      state.pendingDm = state.pendingDm.filter((p) => p.characterId !== id);
      delete state.dmThreads[id];
      state.stories = state.stories.filter((s) => s.characterId !== id);
      save(); closeSheet(); view = { name: "characters" }; render();
      toast("フォロワーを削除しました");
      break;
    }
    case "toggle-tag": {
      const tag = t.dataset.tag;
      const i = editDraft.tags.indexOf(tag);
      if (i >= 0) editDraft.tags.splice(i, 1); else editDraft.tags.push(tag);
      renderCharForm();
      break;
    }
    case "pick-emoji":
      editDraft.iconType = "emoji"; editDraft.iconEmoji = t.dataset.emoji; editDraft.iconUrl = null;
      renderCharForm();
      break;
    case "pick-icon-upload": {
      const fi = document.createElement("input");
      fi.type = "file"; fi.accept = "image/*";
      fi.onchange = async () => {
        if (!fi.files[0]) return;
        try {
          editDraft.iconUrl = await squareCropImage(fi.files[0]);
          editDraft.iconType = "image";
          renderCharForm();
        } catch { toast("画像を読み込めませんでした"); }
      };
      fi.click();
      break;
    }
    case "clear-icon":
      editDraft.iconUrl = null; editDraft.iconType = "emoji"; editDraft.iconEmoji = "🙂";
      renderCharForm();
      break;
    case "edit-profile": openProfileEditor(); break;
    case "save-profile": {
      const p = state.profile;
      p.displayName = ($("#p-name")?.value || "わたし").trim() || "わたし";
      p.handle = ($("#p-handle")?.value || "me").trim().replace(/[^a-zA-Z0-9_]/g, "") || "me";
      p.bio = $("#p-bio")?.value || "";
      save(); closeSheet(); render();
      break;
    }
    case "pick-profile-emoji":
      state.profile.avatarEmoji = t.dataset.emoji; state.profile.avatarUrl = null;
      save(); openProfileEditor(); render();
      break;
    case "reset-all":
      if (!confirm("すべての投稿・フォロワー・DMを消して初期状態に戻しますか？")) break;
      localStorage.removeItem(LS_KEY);
      state = seedState(); save(); closeSheet();
      view = { name: "feed" }; render();
      toast("リセットしました");
      break;
  }
});

// Enter key sends comments / DMs
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const ci = e.target.closest("[data-comment-input]");
  if (ci) { e.preventDefault(); sendComment(ci.dataset.commentInput, ci); return; }
  const di = e.target.closest("[data-dm-input]");
  if (di) { e.preventDefault(); sendDm(di.dataset.dmInput, di); return; }
  const sr = e.target.closest("[data-story-reply]");
  if (sr) {
    const btn = document.querySelector(`[data-action="story-send"][data-char="${sr.dataset.storyReply}"]`);
    if (btn) btn.click();
  }
});

$("#file-input").addEventListener("change", (e) => {
  handleUploadFile(e.target.files[0]);
  e.target.value = "";
});

$("#top-compose").addEventListener("click", openComposer);
$("#top-notif").addEventListener("click", () => { view = { name: "notif" }; render(); });
$("#top-dm").addEventListener("click", () => { view = { name: "dm" }; render(); });

/* ============================================================
   Init
   ============================================================ */
render();
updateBadges();
catchUp();
