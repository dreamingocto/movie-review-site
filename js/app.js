/* 나는 문어 — 화면을 그리는 코드 (글을 추가할 때는 movies.js만 고치면 됩니다) */
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const SITE_TITLE = document.title;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad2 = (n) => String(n).padStart(2, '0');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover)').matches;

  /* ---------- 색 분류 ---------- */
  const GROUPS = [
    // meaning: 그 색이 품은 감정을 한 문장으로 (색 패널과 '색으로 묶어 보기'에 보임)
    { key: 'red',    ko: '빨강',     color: '#d4483b', meaning: '뜨겁다. 가끔은 위험할 만큼.' },
    { key: 'orange', ko: '주황',     color: '#e08a3c', meaning: '해 질 녘 같아서 괜히 옛날 생각이 난다.' },
    { key: 'yellow', ko: '노랑',     color: '#e3c34f', meaning: '내일이 조금 궁금해지는 빛.' },
    { key: 'green',  ko: '초록',     color: '#6fa35a', meaning: '낯선 곳에서도 뭔가는 자라고 있다.' },
    { key: 'teal',   ko: '청록',     color: '#3fa39a', meaning: '멀어진 것들을 자꾸 오래 보게 된다.' },
    { key: 'blue',   ko: '파랑',     color: '#4a7fd0', meaning: '혼자 있는 밤에 제일 잘 어울린다.' },
    { key: 'purple', ko: '보라·분홍', color: '#a86bc9', meaning: '꿈에서 본 것 같은 장면들.' },
    { key: 'mono',   ko: '무채색',   color: '#a3a3a3', meaning: '색을 빼니 얼굴만 남았다.' },
  ];
  const GROUP = Object.fromEntries(GROUPS.map((g, i) => [g.key, { ...g, order: i }]));

  function normHex(h) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(h || '').trim());
    if (!m) return null;
    let x = m[1].toLowerCase();
    if (x.length === 3) x = [...x].map((c) => c + c).join('');
    return '#' + x;
  }
  const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  function hslOf(hex) {
    const [r, g, b] = rgbOf(hex).map((v) => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h, s, l };
  }
  function groupOf(hex) {
    const { h, s, l } = hslOf(hex);
    if (s < 0.12 || l < 0.07 || l > 0.95) return 'mono';
    if (h >= 345 || h < 15) return 'red';
    if (h < 42) return 'orange';
    if (h < 70) return 'yellow';
    if (h < 160) return 'green';
    if (h < 200) return 'teal';
    if (h < 255) return 'blue';
    return 'purple';
  }
  /* ---------- 색 세부 이름: 같은 계열 안에서 가장 가까운 이름 (라임·올리브·네이비 …) ---------- */
  function labOf(hex) {
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const [r, g, b] = rgbOf(hex).map(lin);
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  const labDist = (a, b) => { const p = labOf(a), q = labOf(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  const COLOR_NAMES = [
    ['진홍', '#c8102e'], ['다홍', '#e2452f'], ['토마토', '#e84c3d'], ['버건디', '#800020'], ['와인', '#6b2a2e'],
    ['벽돌', '#a5432f'], ['말린 장미', '#b56a6a'], ['산호', '#ef7f6f'],
    ['주황', '#f08a24'], ['귤', '#f7a03c'], ['살구', '#f2b48a'], ['황토', '#b5762e'], ['구릿빛', '#a2692e'],
    ['갈색', '#6b4423'], ['초콜릿', '#4a2a16'], ['모래', '#d9b48f'], ['캐러멜', '#c28754'], ['테라코타', '#b85c38'], ['호박', '#e5b47d'],
    ['노랑', '#f2d43d'], ['레몬', '#f5e663'], ['겨자', '#c9a227'], ['올리브', '#8c7b37'], ['크림', '#f3e3b0'], ['바랜 금빛', '#b9a15a'],
    ['라임', '#6fdc4e'], ['연두', '#a8d86b'], ['초록', '#3fa34d'], ['숲', '#2f6b3a'], ['이끼', '#5b6b3a'], ['세이지', '#8fa98a'], ['짙은 숲', '#1f3d2b'], ['민트', '#9fe2bf'],
    ['청록', '#2a9d8f'], ['에메랄드', '#2e8b7a'], ['터키석', '#40c4c4'], ['바닷물', '#2c7a7c'], ['깊은 청록', '#1f5257'], ['아쿠아', '#8fd6d8'],
    ['하늘', '#7cb8e6'], ['연하늘', '#b7d4ea'], ['파랑', '#3a74c4'], ['코발트', '#2047a8'], ['남색', '#2a3580'], ['네이비', '#1c2a4a'],
    ['강철', '#4a6a86'], ['먼지 낀 파랑', '#8aa7c2'], ['깊은 바다', '#1f4e79'], ['얼음', '#a0bdcf'],
    ['보라', '#7d4ab0'], ['라벤더', '#b9a3d9'], ['자주', '#8e3a6e'], ['마젠타', '#d31f7a'], ['분홍', '#e48fb5'], ['연분홍', '#f2c4d6'], ['체리', '#d31153'],
  ].map(([name, hex]) => ({ name, hex, group: groupOf(hex) }));
  function colorName(hex) {
    const g = groupOf(hex);
    if (g === 'mono') {
      const { l } = hslOf(hex);
      return l < 0.15 ? '먹색' : l < 0.3 ? '숯빛' : l < 0.45 ? '잿빛' : l < 0.62 ? '회색' : l < 0.8 ? '은회색' : '안개빛';
    }
    let best = null, bd = Infinity;
    for (const c of COLOR_NAMES) {
      if (c.group !== g) continue;
      const d = labDist(hex, c.hex);
      if (d < bd) { bd = d; best = c; }
    }
    return best ? best.name : GROUP[g].ko;
  }

  function inkFor(hex) {
    const [r, g, b] = rgbOf(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#111' : '#fff';
  }
  function hashStr(s) { let h = 0; for (const c of s) h = (h * 31 + c.codePointAt(0)) | 0; return Math.abs(h); }
  const slug = (s) => String(s || '').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  const unique = (arr) => arr.filter((x, i) => arr.indexOf(x) === i);

  /* ---------- 데이터 정리 ---------- */
  const FALLBACK = ['#3a3f47', '#6b7280', '#9ca3af', '#1f2328', '#111317'];
  // draft: true 인 작품(포스터만 먼저 올려 둔 준비 중 작품)은 사이트에 보이지 않음
  const MOVIES = (window.MOVIES || []).filter((raw) => !raw.draft).map((raw, i) => {
    let palette = (raw.palette || []).map(normHex).filter(Boolean);
    if (!palette.length) palette = FALLBACK.slice();
    const base = palette.slice();
    for (let k = 0; palette.length < 5; k++) palette.push(base[k % base.length]);
    const id = slug(raw.id) || slug(raw.title) || `movie-${i + 1}`;
    return {
      title: '제목 없음', ...raw,
      id,
      palette,
      order: i,
      chapter: Number(raw.chapter) || null,
      rating: raw.rating === null || raw.rating === undefined || raw.rating === '' ? null : Math.max(0, Math.min(5, Number(raw.rating) || 0)),
      year: raw.year || (raw.release ? String(raw.release).slice(0, 4) : ''),
      cast: Array.isArray(raw.cast) ? raw.cast : (raw.cast ? [raw.cast] : []),
      genres: Array.isArray(raw.genres) ? raw.genres : [],
      stills: Array.isArray(raw.stills) ? raw.stills.filter(Boolean) : [],
      motif: hashStr(id) % 3,
    };
  });
  const byId = Object.fromEntries(MOVIES.map((m) => [m.id, m]));
  // 이야기 순서: 1~3장은 movies.js의 chapter 번호대로 고정,
  // 그 뒤는 국내 개봉일 순으로 자동 정렬하고 장 번호도 자동으로 매김
  const FIXED_CHAPTERS = 3;
  const releaseKey = (m) => String(m.release || m.year || '9999');
  const fixedPart = MOVIES.filter((m) => m.chapter && m.chapter <= FIXED_CHAPTERS).sort((a, b) => a.chapter - b.chapter);
  // after / before 를 적은 작품은 개봉일 대신 '본 시기'에 맞춰 그 작품 바로 뒤/앞에 놓음
  const anchored = MOVIES.filter((m) => !fixedPart.includes(m) && (m.after || m.before));
  const restPart = MOVIES.filter((m) => !fixedPart.includes(m) && !anchored.includes(m)).sort((a, b) => releaseKey(a).localeCompare(releaseKey(b)) || a.order - b.order);
  const STORY = [...fixedPart, ...restPart];
  // 기준 작품이 아직 안 놓였을 수 있으니(예: A는 B 뒤, B는 C 앞) 놓일 때까지 반복
  let pending = anchored.slice();
  for (let guard = 0; pending.length && guard < 20; guard++) {
    pending = pending.filter((m) => {
      const at = STORY.findIndex((x) => x.id === slug(m.after || m.before));
      if (at < 0) return true;
      STORY.splice(m.after ? at + 1 : at, 0, m);
      return false;
    });
  }
  pending.forEach((m) => { // 기준 작품을 끝내 못 찾으면 개봉일 순서 자리로
    const i = STORY.findIndex((x, k) => k >= fixedPart.length && releaseKey(x) > releaseKey(m));
    STORY.splice(i < 0 ? STORY.length : i, 0, m);
  });
  STORY.forEach((m, i) => { m.chapter = i + 1; });

  /* ---------- DOM ---------- */
  const heroEl = $('#hero'), slidesEl = $('#heroSlides'), dotsEl = $('#heroDots');
  const stripEl = $('.strip'), stripTrack = $('#stripTrack');
  const cpanel = $('#cpanel'), cpanelBody = $('#cpanelBody');
  const detailEl = $('#detail'), mainEl = $('main'), headerEl = $('.site-header');
  const toastEl = $('#toast');

  /* ---------- 배경색: 항상 맨 위 슬라이드의 영화 기준 ---------- */
  function hslToHex(h, s, l) {
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  }
  function lum(hex) {
    const [r, g, b] = rgbOf(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  /* 배경: 각진 금속 판. 바탕은 영화의 대표색이 아주 살짝 밴 짙은 회색,
     영화의 두 색은 판 사이 이음선으로 새어 나오는 빛. 글자는 늘 밝은 색 (바탕과 대비 12 이상) */
  const INK = '#f7f4ee';
  const clamp01 = (v, a, b) => Math.min(b, Math.max(a, v));
  // 어두운 판 위에서 빛처럼 보이도록 선명하고 밝게 (무채색은 은빛)
  const vivid = (hex, l = 0.62) => {
    const { h, s } = hslOf(hex);
    return groupOf(hex) === 'mono' ? hslToHex(h, Math.min(s, 0.08), Math.max(l, 0.72)) : hslToHex(h, clamp01(s, 0.6, 0.95), l);
  };
  function themeOf(p) {
    const { h, s } = hslOf(p[0]);
    const bg = hslToHex(h, groupOf(p[0]) === 'mono' ? Math.min(s, 0.06) : Math.min(s, 0.32), 0.115);
    const p2 = p.find((c) => c !== p[0]) || p[0];
    // 포인트 색(짧은 선·강조): 영화의 색 중 무채색이 아닌 것을 밝게
    const accent = vivid(p.find((c) => groupOf(c) !== 'mono') || p[0], 0.66);
    return { bg, ink: INK, accent, glowA: vivid(p[0]), glowB: vivid(p2, 0.6) };
  }

  /* ---------- 이음선 빛: 두 장을 번갈아 써서 영화가 바뀌면 천천히 겹쳐 바뀜 (색만 바꾸고 투명도로 겹침) ---------- */
  const seams = $$('.seam');
  let seamIdx = 0;
  function setSeams(a, b) {
    if (seams.length < 2) return;
    const cur = seams[seamIdx], next = seams[1 - seamIdx];
    next.style.setProperty('--sa', a);
    next.style.setProperty('--sb', b);
    next.classList.add('is-on');
    cur.classList.remove('is-on');
    seamIdx = 1 - seamIdx;
  }
  // 색을 고르면 이음선 전체가 그 색으로 빛남 (풀면 다시 지금 영화의 색)
  function applyPick() { if (!detailOpenId) setAmbient(heroPalette()); }

  const themeMeta = document.createElement('meta');
  themeMeta.name = 'theme-color';
  document.head.appendChild(themeMeta);
  let ambientKey = '';
  const bgfill = $('.bgfill');
  const rootVals = {};
  const setRoot = (k, v) => { if (rootVals[k] !== v) { rootVals[k] = v; document.documentElement.style.setProperty(k, v); } };
  function setAmbient(p, scope) {
    if (!p) return;
    // 맨 위에서 색을 골랐으면 이음선은 전부 그 색 (글을 읽는 동안에는 그 영화의 색)
    const pick = colorFilter && !scope ? colorFilter.hex : '';
    const key = `${p.join(',')}|${pick}|${scope ? 1 : 0}`;
    if (key === ambientKey) return;
    ambientKey = key;
    const t = themeOf(p);
    if (scope) {
      // 글 화면: 그 창과 배경색 층에만 색을 입힘
      // (페이지 전체 색을 바꾸면 약 3천 개 요소를 다시 계산해서, 글을 열고 닫을 때 잠깐 멈칫했음)
      [scope, bgfill].forEach((el) => { if (el) { el.style.setProperty('--bg', t.bg); el.style.setProperty('--accent', t.accent); } });
    } else {
      if (bgfill) { bgfill.style.removeProperty('--bg'); bgfill.style.removeProperty('--accent'); }
      setRoot('--bg', t.bg);
      setRoot('--ink', t.ink);
      setRoot('--accent', t.accent);
    }
    themeMeta.content = t.bg;
    if (pick) setSeams(vivid(pick, 0.6), vivid(pick, 0.7));
    else setSeams(t.glowA, t.glowB);
  }

  /* ---------- 흐린 포스터 배경: 두 장을 번갈아 써서 천천히 겹쳐 바뀜 ---------- */
  const backdropImgs = $$('.backdrop img');
  let bdIndex = 0, bdSrc = null, bdToken = 0;
  function setBackdrop(m) {
    if (backdropImgs.length < 2) return;
    const src = (m && m.poster) || '';
    if (src === bdSrc) return;
    bdSrc = src;
    const token = ++bdToken;
    const cur = backdropImgs[bdIndex], next = backdropImgs[1 - bdIndex];
    if (!src) { cur.classList.remove('is-on'); return; }
    const show = () => {
      if (token !== bdToken) return;          // 그사이 다른 영화로 바뀌었으면 무시
      next.classList.add('is-on');
      cur.classList.remove('is-on');
      bdIndex = 1 - bdIndex;
    };
    next.onload = show;
    next.onerror = () => { if (token === bdToken) cur.classList.remove('is-on'); };
    if (next.getAttribute('src') === src && next.complete && next.naturalWidth) show();
    else next.setAttribute('src', src);
  }

  /* ---------- 조각 HTML ---------- */
  function artHTML(m, variant = 'poster') {
    const [c1, c2, c3, c4, c5] = m.palette;
    return `<div class="art art--${variant} art--m${m.motif}" style="--c1:${c1};--c2:${c2};--c3:${c3};--c4:${c4};--c5:${c5}" aria-hidden="true">
      <span class="art__year">${esc(m.year)}</span>
      <span class="art__title">${esc(m.title)}</span>
      <span class="art__dir">${esc(m.director)}</span>
    </div>`;
  }
  const imgHTML = (src, alt) => `<img class="cover-img" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="this.remove()">`;
  const posterHTML = (m) => artHTML(m) + (m.poster ? imgHTML(m.poster, `${m.title} 포스터`) : '');
  // 작게 보이는 카드용: posters/thumbs/ 의 폭 300px 썸네일 (없으면 원본으로 대체)
  const thumbOf = (src) => String(src).replace(/^posters\//, 'posters/thumbs/').replace(/\.[a-z0-9]+$/i, '.jpg');
  // eager: 옆으로 흘러가는 줄(색 패널·이럴 때)은 화면 밖에서 들어오므로 미리 불러 둠
  //        (늦게 불러오기를 쓰면 흘러 들어오는 동안 포스터가 비어 보이는 경우가 있었음. 썸네일이라 가벼움)
  const thumbHTML = (m, eager = false) => artHTML(m) + (m.poster
    ? `<img class="cover-img" src="${esc(thumbOf(m.poster))}" alt="${esc(`${m.title} 포스터`)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='${esc(m.poster)}'}else{this.remove()}">`
    : '');
  const starsHTML = (r) => `<span class="stars" style="--r:${r}" role="img" aria-label="별점 ${r}점"></span>`;
  const hasRating = (m) => m.rating !== null;
  const charCount = (m) => String(m.review || '').replace(/\s|\*\*/g, '').length;
  const readMin = (m) => Math.max(1, Math.round(charCount(m) / 500)); // 한국어 1분에 약 500자
  // 몇 번째 이야기인지 우리말로 (1 → 첫 번째, 3 → 세 번째, 20 → 스무 번째, 23 → 스물세 번째)
  function ordinalKo(n) {
    const ones = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
    const tens = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
    if (n === 1) return '첫 번째';
    if (n === 20) return '스무 번째';
    if (!(n > 0 && n < 100)) return `${n}번째`;
    return `${tens[Math.floor(n / 10)]}${ones[n % 10]} 번째`;
  }
  const chapterLabel = (m) => (m.chapter ? `${ordinalKo(m.chapter)} 이야기` : '이야기');
  function fmtDate(s) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || ''));
    return m ? `${m[1]}. ${+m[2]}. ${+m[3]}.` : esc(s);
  }

  /* ---------- 맨 위 슬라이드 ---------- */
  let featured = STORY.filter((m) => m.featured);
  if (!featured.length) featured = STORY.slice(0, 5);
  // 첫 슬라이드: heroFirst: true 로 지정한 영화 (나머지는 이야기 순서대로)
  const firstK = featured.findIndex((m) => m.heroFirst);
  if (firstK > 0) featured = [featured[firstK], ...featured.slice(0, firstK), ...featured.slice(firstK + 1)];
  // 슬라이드에 걸린 영화들. 색을 고르면 그 색을 가진 영화들로 바뀜 (슬라이드 모양·개수는 그대로)
  let heroList = featured;
  const HERO_MAX = Math.max(5, featured.length);
  let colorFilter = null;    // 색을 고르면 { hex, group } → 위 슬라이드와 배경 이음선 전체가 그 색을 따라감
  let heroIndex = 0, heroBack = 0, heroVisible = true, hoverHero = false, detailOpenId = null;

  function updatePause() {
    heroEl.classList.toggle('is-paused', reduceMotion || hoverHero || !heroVisible || !!detailOpenId || allOpen || document.hidden);
  }
  // 배경 기준: 늘 지금 슬라이드의 영화 (색을 골랐으면 이음선만 그 색)
  const heroPalette = () => heroList[heroIndex]?.palette;

  // 첫 화면을 채우는 내 글: keyLines 첫 문장 → 없으면 본문에서 **강조**한 첫 문장 (너무 길면 생략)
  const heroQuote = (m) => {
    const k = (Array.isArray(m.keyLines) && m.keyLines[0]) || ((m.review || '').match(/\*\*([\s\S]+?)\*\*/) || [])[1];
    return k && k.trim().length <= 80 ? k.trim() : '';
  };
  // 제목 길이에 따라 글자 크기 단계 (한글은 영문보다 넓어서 1.8자로 셈)
  const titleSize = (t) => {
    const w = [...String(t)].reduce((a, c) => a + (/[가-힣]/.test(c) ? 1.8 : 1), 0);
    return w > 26 ? ' is-xlong' : w > 15 ? ' is-long' : '';
  };

  function renderSlides(start = 0) {
    slidesEl.innerHTML = heroList.map((m, i) => `
      <article class="hero__slide" aria-hidden="true">
        <span class="hero__bgword" aria-hidden="true" data-y="${esc(m.year)}">${esc(m.year)}</span>
        <div class="hero__text">
          ${m.stage ? `<p class="hero__eyebrow" style="--d:0">${esc(m.stage)}</p>` : ''}
          <h2 class="hero__title${titleSize(m.title)}" style="--d:1">${esc(m.title)}</h2>
          <p class="hero__meta" style="--d:2">${[m.year, m.director].filter(Boolean).map(esc).join(' · ')}</p>
          ${m.oneLine ? `<p class="hero__line" style="--d:3">${esc(m.oneLine)}</p>` : ''}
          ${heroQuote(m) ? `<blockquote class="hero__quote" style="--d:3">${esc(heroQuote(m))}</blockquote>` : ''}
          <div class="hero__actions" style="--d:4">
            <a class="btn btn--solid" href="#movie/${m.id}">글 읽기 <span class="btn__arrow" aria-hidden="true">→</span></a>
            <span class="hero__rating">${hasRating(m) ? `<b>★ ${m.rating.toFixed(1)}</b>` : ''}${m.genres.length ? `<i>${m.genres.slice(0, 2).map(esc).join(' · ')}</i>` : ''}<i>읽는 데 약 ${readMin(m)}분</i></span>
          </div>
        </div>
        <a class="hero__visual" href="#movie/${m.id}" tabindex="-1" aria-hidden="true">
          <div class="hero__float"><div class="hero__poster art-host">${posterHTML(m)}</div></div>
        </a>
      </article>`).join('');
    dotsEl.innerHTML = heroList.map((m) => `<button class="hero__dot" type="button" role="tab" aria-label="${esc(m.title)}"><span></span></button>`).join('');
    dotsEl.classList.toggle('is-single', heroList.length < 2);
    // 처음 열 때의 첫 슬라이드만: 글자를 바로 보여 줌 (다른 슬라이드로 넘어가면 이 표시는 지움)
    if (heroFirstPaint) { heroFirstPaint = false; slidesEl.children[Math.min(start, heroList.length - 1)]?.classList.add('is-instant'); }
    goHero(Math.min(start, heroList.length - 1));
  }
  let heroFirstPaint = true;
  // 슬라이드 묶음 교체: 잠깐 흐려졌다가 같은 모양의 새 슬라이드로
  let switchT = 0;
  function setHeroList(list, start = 0) {
    if (!list.length) return;
    clearTimeout(switchT);
    const same = list.length === heroList.length && list.every((m, i) => m === heroList[i]);
    if (same) { heroEl.classList.remove('is-switching'); goHero(Math.min(start, list.length - 1)); return; }
    const swap = () => { heroList = list; renderSlides(start); heroEl.classList.remove('is-switching'); };
    if (reduceMotion) { swap(); return; }
    heroEl.classList.add('is-switching');
    switchT = setTimeout(swap, 380);
  }


  function renderHero() {
    if (!featured.length) { heroEl.hidden = true; return; }
    dotsEl.addEventListener('click', (e) => {
      const b = e.target.closest('.hero__dot');
      if (b) goHero($$('.hero__dot', dotsEl).indexOf(b));
    });
    dotsEl.addEventListener('animationend', (e) => {
      if (e.target.parentElement?.classList.contains('is-active')) goHero((heroIndex + 1) % heroList.length);
    });

    heroEl.addEventListener('pointerenter', () => { hoverHero = true; updatePause(); });
    heroEl.addEventListener('pointerleave', () => {
      hoverHero = false; updatePause();
      const p = $('.hero__slide.is-active .hero__poster');
      if (p) { p.style.removeProperty('--rx'); p.style.removeProperty('--ry'); }
    });
    if (canHover && !reduceMotion) {
      heroEl.addEventListener('pointermove', (e) => {
        const r = heroEl.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        const p = $('.hero__slide.is-active .hero__poster');
        if (p) { p.style.setProperty('--ry', `${x * 16}deg`); p.style.setProperty('--rx', `${-y * 10}deg`); }
      });
    }
    new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; updatePause(); }, { threshold: 0.35 }).observe(heroEl);

    renderSlides();
  }

  function goHero(i) {
    if (i !== heroIndex) $$('.hero__slide.is-instant', slidesEl).forEach((s) => s.classList.remove('is-instant'));
    heroIndex = i;
    $$('.hero__slide', slidesEl).forEach((s, k) => {
      s.classList.toggle('is-active', k === i);
      s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      $$('a', s).forEach((a) => { if (!a.classList.contains('hero__visual')) a.tabIndex = k === i ? 0 : -1; });
    });
    const dots = $$('.hero__dot', dotsEl);
    const again = dots[i].classList.contains('is-active'); // 같은 칸을 다시 채울 때만
    dots.forEach((d, k) => {
      d.classList.remove('is-active');
      d.classList.toggle('is-done', k < i);
      d.setAttribute('aria-selected', String(k === i));
    });
    if (again) void dots[i].offsetWidth; // 애니메이션 재시작 (매번 하면 페이지 전체를 그 자리에서 다시 계산함)
    dots[i].classList.add('is-active');
    if (!detailOpenId) { setAmbient(heroPalette()); setBackdrop(heroList[i]); }
    syncPanelToHero(heroList[i]);
  }

  /* ---------- 색 띠: 누르면 그 색의 영화가 아래로 펼쳐짐 ---------- */
  const swatches = [];
  MOVIES.forEach((m) => unique(m.palette).forEach((hex) => swatches.push({ hex, m, group: groupOf(hex), hsl: hslOf(hex) })));
  swatches.sort((a, b) => GROUP[a.group].order - GROUP[b.group].order || a.hsl.h - b.hsl.h || a.hsl.l - b.hsl.l);
  let openSwatch = -1;

  function renderStrip() {
    const n = swatches.length;
    if (!n) { $('#palette').hidden = true; return; }
    const one = (s, k, dup) => `<button class="swatch" type="button" data-k="${k}" style="background:${s.hex}" title="${colorName(s.hex)} ${s.hex.toUpperCase()}" ${dup ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${colorName(s.hex)} 색의 영화 보기" aria-controls="cpanel"`}></button>`;
    // 영화가 적어도 띠가 화면을 꽉 채우도록 반복
    const reps = Math.max(1, Math.ceil(2200 / (n * 40)));
    const half = Array.from({ length: reps }, (_, r) => swatches.map((s, k) => one(s, k, r > 0)).join('')).join('');
    stripTrack.innerHTML = half + swatches.map((s, k) => one(s, k, true)).join('').repeat(reps);
    stripTrack.style.setProperty('--dur', `${Math.max(40, n * reps * 1.7)}s`);
    stripTrack.addEventListener('click', (e) => {
      const b = e.target.closest('.swatch');
      if (b) toggleSwatch(+b.dataset.k, b);
    });
    // 처음에는 맨 위 슬라이드 첫 영화의 대표 색으로 펼쳐 둠 (띠는 계속 흐름)
    const first = featured[0] || STORY[0];
    const k0 = Math.max(0, swatches.findIndex((s) => s.m === first && s.hex === first.palette[0]));
    // 처음부터 펼친 채로 그려서, 불러온 뒤 패널이 자라며 아래를 밀어내지 않게
    cpanel.classList.add('no-anim');
    toggleSwatch(k0, $(`.swatch[data-k="${k0}"]`, stripTrack), true);
    requestAnimationFrame(() => requestAnimationFrame(() => cpanel.classList.remove('no-anim')));
  }

  // 직접 색을 고르기 전(기본으로 펼쳐 둔 상태)에는, 패널 색이 늘 지금 슬라이드 영화의 대표색을 따라감
  // → 배경색(슬라이드 기준)과 패널 색이 어긋나지 않음
  let panelAuto = false, panelHover = false;
  cpanel.addEventListener('pointerenter', () => { panelHover = true; });
  cpanel.addEventListener('pointerleave', () => { panelHover = false; });
  // 색을 고르면 띠가 잠깐 멈췄다가, 마우스가 띠를 떠나고 4초 뒤 다시 흐름
  // (예전엔 '닫기'를 눌러야 다시 흘렀는데, 닫기 버튼을 없애면서 계속 멈춰 있던 문제)
  let holdT = 0;
  function holdStrip() {
    stripEl.classList.add('is-holding');
    clearTimeout(holdT);
    if (!stripEl.matches(':hover')) holdT = setTimeout(() => stripEl.classList.remove('is-holding'), 4000);
  }
  stripEl.addEventListener('pointerleave', () => {
    if (!stripEl.classList.contains('is-holding')) return;
    clearTimeout(holdT);
    holdT = setTimeout(() => stripEl.classList.remove('is-holding'), 4000);
  });
  function syncPanelToHero(m) {
    if (!panelAuto || openSwatch === -1 || colorFilter || panelHover || !m) return;
    const k = swatches.findIndex((s) => s.m === m && s.hex === m.palette[0]);
    if (k < 0 || k === openSwatch) return;
    toggleSwatch(k, $(`.swatch[data-k="${k}"]`, stripTrack), true);
  }
  function toggleSwatch(k, btn, initial = false) {
    if (openSwatch === k && !initial) { closePanel(); return; }
    const prev = openSwatch >= 0 ? swatches[openSwatch] : null;
    openSwatch = k;
    panelAuto = initial;
    const s = swatches[k];
    const grp = GROUP[s.group];
    $$('.swatch', stripTrack).forEach((b) => b.classList.remove('is-on'));
    btn?.classList.add('is-on');
    if (!initial) holdStrip(); // 직접 고른 색은 흘러가 버리지 않게 잠깐만 멈춤 (몇 초 뒤 다시 흐름)
    // 같은 색 계열 안에서 따라가는 경우: 목록은 그대로 두고 색 칩만 바꿈 (깜빡임 없이)
    const chip = $('.readout__chip', cpanelBody);
    if (initial && prev && prev.group === s.group && chip && cpanel.classList.contains('is-open')) {
      const [r0, g0, b0] = rgbOf(s.hex);
      chip.style.background = s.hex; chip.style.color = inkFor(s.hex); chip.textContent = s.hex.toUpperCase();
      const info = $('.readout__info', cpanelBody);
      if (info) info.textContent = `RGB ${r0}, ${g0}, ${b0}`;
      const nameEl = $('.cpanel__name', cpanelBody), dot = $('.cpanel__group i', cpanelBody);
      if (nameEl) nameEl.textContent = colorName(s.hex);
      if (dot) dot.style.background = s.hex;
      return;
    }

    // 같은 계열의 영화들을, 고른 색과 가까운 색을 가진 영화부터
    const films = STORY
      .map((m) => {
        const hits = unique(m.palette).filter((x) => groupOf(x) === s.group);
        return { m, hits, d: hits.length ? Math.min(...hits.map((x) => labDist(x, s.hex))) : Infinity };
      })
      .filter((o) => o.hits.length)
      .sort((a, b) => a.d - b.d);
    const [r, g, b] = rgbOf(s.hex);
    const html = `
      <div class="cpanel__head">
        <span class="readout__chip" style="background:${s.hex};color:${inkFor(s.hex)}">${s.hex.toUpperCase()}</span>
        <span class="cpanel__group"><i style="background:${s.hex}"></i><span class="cpanel__name">${colorName(s.hex)}</span><small>${grp.ko} 계열</small></span>
        <span class="cpanel__meaning">${grp.meaning}</span>
        <span class="readout__info">RGB ${r}, ${g}, ${b}</span>
      </div>
      <div class="cpanel__films${cpanel.classList.contains('no-anim') ? ' is-instant' : ''}"><div class="cpanel__track">${films.map((o, i) => `
        <a class="cfilm" href="#movie/${o.m.id}" style="--i:${i}">
          <div class="cfilm__poster art-host">${thumbHTML(o.m, true)}</div>
          <span class="cfilm__title">${esc(o.m.title)}</span>
          ${o.m.stage ? `<span class="cfilm__sub">${esc(o.m.stage)}</span>` : ''}
          <span class="cfilm__dots" aria-hidden="true">${o.hits.map((c) => `<i style="background:${c}"></i>`).join('')}</span>
        </a>`).join('')}</div></div>`;

    // 아래 목록: 이미 열려 있으면 살짝 사라졌다가 새 목록으로 교체
    const wasOpen = cpanel.classList.contains('is-open');
    const panFilms = () => setupPan($('.cpanel__films', cpanelBody), $('.cpanel__track', cpanelBody));
    if (wasOpen && !reduceMotion) {
      cpanelBody.classList.add('is-swapping');
      setTimeout(() => { cpanelBody.innerHTML = html; cpanelBody.classList.remove('is-swapping'); panFilms(); }, 260);
    } else {
      cpanelBody.innerHTML = html;
      setTimeout(panFilms, 60); // 패널이 그려진 뒤 폭을 재도록
    }
    cpanel.classList.add('is-open');
    cpanel.setAttribute('aria-hidden', 'false');

    // 위쪽: 슬라이드가 그 색을 가진 영화들로 바뀌고(가까운 색부터, 모양은 그대로), 이음선 전체가 그 색으로 빛남
    if (!initial) {
      if (!colorFilter) heroBack = heroIndex;
      colorFilter = { hex: s.hex, group: s.group };
      applyPick();
      setHeroList(films.slice(0, HERO_MAX).map((o) => o.m));
    }
  }
  // 패널은 접지 않음 → 아래 섹션들이 위아래로 들썩이지 않게.
  // 고른 색만 풀고, 다시 지금 슬라이드 영화의 색을 따라가게 함
  function closePanel() {
    stripEl.classList.remove('is-holding');
    panelAuto = true;
    if (colorFilter) { colorFilter = null; applyPick(); setHeroList(featured, heroBack); } // 원래 슬라이드로 (보던 자리부터)
    else syncPanelToHero(heroList[heroIndex]);
  }

  /* ---------- 이럴 때, 이 영화 (상황별 묶음) ---------- */
  const MOMENTS = (window.MOMENTS || [])
    .map((mo) => ({ ...mo, films: (mo.films || []).map((id) => byId[slug(id)]).filter(Boolean) }))
    .filter((mo) => mo.films.length);
  const momentList = $('#momentList'), momentFilms = $('#momentFilms');
  let momentIndex = -1, momentT;

  function renderMoments() {
    if (!momentList) return;
    if (!MOMENTS.length) { $('#moments').hidden = true; return; }
    momentList.innerHTML = MOMENTS.map((mo, i) => `
      <button class="moment" type="button" role="tab" data-i="${i}" aria-selected="false" aria-controls="momentFilms">
        <span class="moment__no">${pad2(i + 1)}</span>
        <span class="moment__title">${esc(mo.title)}</span>
        <span class="moment__count">${mo.films.length}편</span>
      </button>`).join('');
    momentList.addEventListener('click', (e) => {
      const b = e.target.closest('.moment');
      if (b) selectMoment(+b.dataset.i);
    });
    selectMoment(0);
    lockMomentHeight();
  }

  function momentHTML(mo, probe = false) {
    return `
      ${mo.desc ? `<p class="moments__desc">${esc(mo.desc)}</p>` : ''}
      <div class="moments__row"><div class="moments__track">${mo.films.map((m, k) => `
        <a class="mfilm" href="#movie/${m.id}" style="--i:${k}"${probe ? ' tabindex="-1"' : ''}>
          <div class="mfilm__poster art-host">${probe ? artHTML(m) : thumbHTML(m, true)}</div>
          <span class="mfilm__title">${esc(m.title)}</span>
          ${m.oneLine ? `<span class="mfilm__line">${esc(m.oneLine)}</span>` : ''}
        </a>`).join('')}</div></div>`;
  }
  // 항목마다 높이가 달라 아래 '나의 연대기'가 들썩이지 않도록, 가장 높은 항목 높이로 자리를 고정
  // 모든 항목을 안 보이는 칸에 한꺼번에 그려 두고 한 번에 잼 (포스터 사진은 빼고: 칸 비율이 정해져 있어 높이에 영향 없음)
  // (예전엔 항목마다 바꿔 끼우며 쟀는데, 그때마다 페이지 전체를 다시 계산해서 첫 화면이 늦게 떴음)
  function lockMomentHeight() {
    if (!momentFilms || !MOMENTS.length) return;
    const probe = document.createElement('div');
    probe.className = 'moments__probe';
    probe.setAttribute('aria-hidden', 'true');
    probe.inert = true;
    probe.innerHTML = MOMENTS.map((mo) => `<div>${momentHTML(mo, true)}</div>`).join('');
    momentFilms.appendChild(probe);
    const max = Math.max(0, ...[...probe.children].map((c) => c.offsetHeight));
    probe.remove();
    momentFilms.style.minHeight = `${max + 38}px`; // + 아래 넘기기 버튼 자리(38px)
    setupMomentPan();
  }
  let momentResizeT;
  window.addEventListener('resize', () => { clearTimeout(momentResizeT); momentResizeT = setTimeout(lockMomentHeight, 200); });
  document.fonts?.ready.then(lockMomentHeight); // 글씨체가 늦게 적용돼 높이가 바뀌는 경우까지

  function selectMoment(i) {
    if (i === momentIndex) return;
    const first = momentIndex === -1;
    momentIndex = i;
    $$('.moment', momentList).forEach((b, k) => {
      b.classList.toggle('is-on', k === i);
      b.setAttribute('aria-selected', String(k === i));
    });
    const html = momentHTML(MOMENTS[i]);
    clearTimeout(momentT);
    if (first || reduceMotion) { momentFilms.innerHTML = html; setupMomentPan(); return; }
    // 살짝 사라졌다가 새 묶음이 하나씩 떠오름
    momentFilms.classList.add('is-swapping');
    momentT = setTimeout(() => { momentFilms.innerHTML = html; momentFilms.classList.remove('is-swapping'); setupMomentPan(); }, 230);
  }
  // 영화가 칸을 넘치면, 옆으로 천천히 흘러가며 끝까지 보여줌 (마우스를 올리면 멈춤)
  function setupMomentPan() {
    const row = $('.moments__row', momentFilms);
    setupPan(row, row && $('.moments__track', row));
  }
  // 공통: 줄이 칸보다 길면 천천히 옆으로 흘러갔다가 돌아옴 (초당 약 26px)
  // 줄 아래 [← · 정지/시작 · →] 버튼으로 직접 넘겨 볼 수 있고, 손가락·트랙패드로 끌어도 됨
  const SCROLLERS = new WeakMap();
  function setupPan(row, track) {
    if (!row || !track) return;
    let sc = SCROLLERS.get(row);
    if (!sc) { sc = makeScroller(row); SCROLLERS.set(row, sc); }
    sc.refresh();
  }
  function makeScroller(row) {
    row.classList.add('is-scroller');
    // 목록을 다시 그리며 복사돼 남은(동작하지 않는) 버튼 묶음이 있으면 지움
    if (row.nextElementSibling?.classList.contains('pan-ctrl')) row.nextElementSibling.remove();
    const ctrl = document.createElement('div');
    ctrl.className = 'pan-ctrl';
    ctrl.innerHTML = `
      <button type="button" data-pan="prev" aria-label="왼쪽으로">←</button>
      <button type="button" data-pan="toggle" aria-label="정지"><span class="pan-ico"></span></button>
      <button type="button" data-pan="next" aria-label="오른쪽으로">→</button>`;
    row.after(ctrl);
    const st = { playing: !reduceMotion, hover: false, visible: true, dir: 1, pos: 0, wait: 0, last: 0, raf: 0 };
    const max = () => row.scrollWidth - row.clientWidth;
    const paint = () => {
      ctrl.classList.toggle('is-paused', !st.playing);
      const t = $('[data-pan="toggle"]', ctrl);
      t.setAttribute('aria-label', st.playing ? '정지' : '시작');
    };
    const tick = (now) => {
      if (!row.isConnected) return; // 목록이 바뀌어 사라진 줄은 멈춤
      // 화면 밖이거나 탭이 뒤에 있으면 아무것도 재지 않고 다음 프레임만 기다림 (안 보이는 줄 때문에 버벅이지 않게)
      if (!st.visible || document.hidden) { st.last = 0; st.raf = requestAnimationFrame(tick); return; }
      const dt = st.last ? Math.min(0.25, (now - st.last) / 1000) : 0; // 화면이 느려도 같은 속도로
      st.last = now;
      const m = max();
      if (Math.abs(row.scrollLeft - st.pos) > 2) st.pos = row.scrollLeft; // 손으로 넘긴 위치를 따라감
      if (st.playing && !st.hover && st.visible && !document.hidden && m > 4) {
        if (st.wait > 0) st.wait -= dt;
        else {
          st.pos += st.dir * 26 * dt;
          if (st.pos >= m) { st.pos = m; st.dir = -1; st.wait = 1.6; }
          else if (st.pos <= 0) { st.pos = 0; st.dir = 1; st.wait = 1.6; }
          row.scrollLeft = st.pos;
        }
      }
      st.raf = requestAnimationFrame(tick);
    };
    ctrl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pan]');
      if (!b) return;
      if (b.dataset.pan === 'toggle') { st.playing = !st.playing; st.wait = 0; paint(); return; }
      st.playing = false; paint(); // 직접 넘기면 자동 흐름은 멈춤 (가운데 버튼으로 다시 시작)
      const step = Math.max(200, row.clientWidth * 0.7) * (b.dataset.pan === 'prev' ? -1 : 1);
      row.scrollBy({ left: step, behavior: 'smooth' });
    });
    row.addEventListener('pointerenter', () => { st.hover = true; });
    row.addEventListener('pointerleave', () => { st.hover = false; st.pos = row.scrollLeft; });
    new IntersectionObserver(([en]) => { st.visible = en.isIntersecting; }, { threshold: 0.1 }).observe(row);
    paint();
    st.raf = requestAnimationFrame(tick);
    return {
      refresh() {
        const over = max() > 4;
        row.classList.toggle('is-over', over);
        ctrl.style.visibility = over ? '' : 'hidden'; // 자리는 남겨 둠 → 아래 내용이 들썩이지 않게
        row.scrollLeft = 0; st.pos = 0; st.dir = 1; st.wait = 1.6;
      },
    };
  }

  /* ---------- 영화로 자라 온 시간 (성장 타임라인, 길면 천천히 옆으로 흐름) ---------- */
  const growthRow = $('#growthRow'), growthTrack = $('#growthTrack');
  function renderGrowth() {
    const stages = (window.GROWTH || [])
      .map((g) => ({ ...g, items: (g.items || []).map((it) => ({ ...it, m: byId[slug(it.id)] })).filter((it) => it.m) }))
      .filter((g) => g.items.length);
    if (!growthTrack || !stages.length) { $('#growth')?.setAttribute('hidden', ''); return; }
    growthTrack.innerHTML = stages.map((g, s) => {
      const years = g.items.map((it) => +it.m.year).filter(Boolean);
      const span = years.length ? (Math.min(...years) === Math.max(...years) ? `${Math.min(...years)}` : `${Math.min(...years)}–${Math.max(...years)}`) : '';
      return `
      <div class="gstage">
        <div class="gstage__head">
          <div class="gstage__row"><span class="gstage__no">${pad2(s + 1)}</span><b>${esc(g.stage)}</b><em>${esc(g.title || '')}</em>${span ? `<span class="gstage__span">${span}</span>` : ''}</div>
          ${g.note ? `<p class="gstage__note">${esc(g.note)}</p>` : ''}
        </div>
        <div class="gstage__items">${g.items.map((it) => `
          <a class="gitem" href="#movie/${it.m.id}" style="--c:${it.m.palette[0]}">
            <span class="gitem__dot" aria-hidden="true"><i>${esc(it.m.year)}</i></span>
            <div class="gitem__poster art-host">${thumbHTML(it.m, true)}</div>
            <span class="gitem__title">${esc(it.m.title)}</span>
            ${it.line ? `<span class="gitem__line">${esc(it.line)}</span>` : ''}
          </a>`).join('')}</div>
      </div>`;
    }).join('');
    setTimeout(() => setupPan(growthRow, growthTrack), 80);
  }
  window.addEventListener('resize', () => { clearTimeout(renderGrowth.t); renderGrowth.t = setTimeout(() => setupPan(growthRow, growthTrack), 200); });

  /* ---------- 누르면 반투명해지며 글이 드러나는 카드 (장면 · 감독과 배우 공통) ---------- */
  const REVEAL = '.scene, .person';
  function setReveal(card, on) {
    card.classList.toggle('is-open', on);
    $('[aria-expanded]', card)?.setAttribute('aria-expanded', String(on));
    const veil = $('.reveal-veil', card);
    if (veil) veil.inert = !on; // 닫혀 있을 땐 안의 링크로 포커스가 가지 않게
    if (card.matches('.scene')) (on ? openScenePop : closeScenePop)(card); // 장면은 펼침 창으로
  }
  function closeReveals() {
    $$(`:is(${REVEAL}).is-open`).forEach((c) => setReveal(c, false));
    holdScenes();
  }
  function bindReveal(box) {
    box.addEventListener('click', (e) => {
      const card = e.target.closest(REVEAL);
      if (!card || e.target.closest('a')) return; // 글 읽기 링크는 그대로 이동
      const on = !card.classList.contains('is-open');
      closeReveals();
      setReveal(card, on);
      holdScenes();
      // 키보드로 열었으면 펼침 창의 '글 읽기'로 바로 이동할 수 있게
      if (on && e.detail === 0 && card.matches('.scene')) $('.scn-pop__read')?.focus({ preventScroll: true });
    });
  }
  document.addEventListener('click', (e) => { if (!e.target.closest(REVEAL)) closeReveals(); });

  /* ---------- 잊히지 않는 장면 (window.SCENES): 세 줄이 살짝 어긋난 채 엇갈려 흐름 ---------- */
  // 위·아래 줄은 왼쪽으로, 가운데 줄은 오른쪽으로 끝없이 이어서 흐름 (같은 묶음을 여러 번 이어 붙여 빈틈 없이)
  // 마우스를 올리거나 장면을 펼쳐 읽는 동안에는 멈춤. [← · 정지/시작 · →]로 세 줄을 함께 넘김
  const sceneRow = $('#sceneRow'), sceneCtrl = $('#sceneCtrl');
  const SCN = { playing: !reduceMotion, hover: false, hold: false, visible: true, lanes: [], nudge: null, last: 0 };
  const SCENE_SPEED = 24; // 초당 px
  function holdScenes() { SCN.hold = !!$('.scene.is-open', sceneRow); }
  // 흐르는 작은 카드는 사진만. 누르면 아래의 펼침 창(.scn-pop)에 크게 보여 줌
  const sceneHTML = (s, i, dup) => `
      <figure class="scene" data-i="${i}"${dup ? ' aria-hidden="true"' : ''}>
        <img src="${esc(s.still)}" alt="${dup ? '' : esc(`${s.m.title}의 장면`)}" loading="eager" decoding="async"${s.focus ? ` style="object-position:${esc(s.focus)}"` : ''}>
        <button class="scene__hit" type="button" aria-expanded="false" aria-controls="scenePop"${dup ? ' tabindex="-1"' : ''} aria-label="${esc(s.m.title)} 장면 크게 보기"></button>
      </figure>`;
  // 문장마다 줄을 나눔 (한 단어만 덩그러니 남지 않게)
  const capLines = (t) => t.split(/(?<=[.?!])\s+/).map((x) => `<span>${esc(x)}</span>`).join('');

  /* 펼침 창: 누른 카드 자리에서 커지며 나와, 사진 전체를 크게 보여 주고 그 아래에 글
     (카드 안에 글을 겹치면 사진도 글도 답답해져서, 사진과 글을 위아래로 나눔) */
  const SPOP = { el: null, card: null, anim: null, list: [] };
  function openScenePop(card) {
    const pop = SPOP.el, s = SPOP.list[+card.dataset.i];
    if (!pop || !s) return;
    if (SPOP.anim) SPOP.anim.cancel();
    SPOP.card = card;
    const im = $('img', card);
    const ratio = im && im.naturalWidth ? `${im.naturalWidth} / ${im.naturalHeight}` : '16 / 9';
    pop.innerHTML = `
      <div class="scn-pop__img" style="aspect-ratio:${ratio}"><img src="${esc(s.still)}" alt="${esc(`${s.m.title}의 장면`)}"></div>
      <div class="scn-pop__body">
        <p class="scn-pop__film">${esc(s.m.title)} · ${esc(s.m.year)}</p>
        ${s.caption ? `<p class="scn-pop__cap">${capLines(s.caption)}</p>` : ''}
        ${s.desc ? `<p class="scn-pop__desc">${esc(s.desc)}</p>` : ''}
        <a class="scn-pop__read" href="#movie/${s.m.id}">글 읽기</a>
      </div>`;
    pop.hidden = false;
    // 자리: 누른 장면 위쪽 가운데. 좌우는 화면 밖으로 나가지 않게, 위아래는 장면 영역 가운데
    const host = pop.offsetParent || document.body;
    const hr = host.getBoundingClientRect(), cr = card.getBoundingClientRect(), rr = sceneRow.getBoundingClientRect();
    const W = pop.offsetWidth, H = pop.offsetHeight, pad = 12;
    const left = Math.max(pad, Math.min(cr.left + cr.width / 2 - W / 2 - hr.left, hr.width - W - pad));
    const top = rr.top - hr.top + rr.height / 2 - H / 2;
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
    if (!reduceMotion) { // 카드 크기·자리에서 시작해 제자리로 커짐
      const dx = cr.left + cr.width / 2 - (hr.left + left + W / 2), dy = cr.top + cr.height / 2 - (hr.top + top + H / 2);
      SPOP.anim = pop.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(${cr.width / W})`, opacity: 0.5 }, { transform: 'none', opacity: 1 }],
        { duration: 420, easing: 'cubic-bezier(.2, .7, .2, 1)' }
      );
    }
  }
  function closeScenePop(card) {
    const pop = SPOP.el;
    if (!pop || pop.hidden || (card && SPOP.card !== card)) return;
    SPOP.card = null;
    if (SPOP.anim) SPOP.anim.cancel();
    if (reduceMotion) { pop.hidden = true; return; }
    SPOP.anim = pop.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 180, easing: 'ease-out' });
    SPOP.anim.onfinish = () => { if (!SPOP.card) pop.hidden = true; };
  }
  // 한 묶음의 폭(= 이만큼 흐르면 처음과 똑같은 모습)을 재고, 위치를 그 안으로 맞춤
  function measureScenes() {
    SCN.lanes.forEach((L) => {
      const kids = L.track.children;
      L.w = kids.length > L.n ? kids[L.n].offsetLeft - kids[0].offsetLeft : 0;
      if (L.w) { L.x = ((L.x % L.w) - L.w) % L.w; L.track.style.transform = `translate3d(${L.x}px,0,0)`; }
    });
  }
  function paintSceneCtrl() {
    sceneCtrl.classList.toggle('is-paused', !SCN.playing);
    $('[data-pan="toggle"]', sceneCtrl).setAttribute('aria-label', SCN.playing ? '정지' : '시작');
  }
  function sceneTick(now) {
    const dt = SCN.last ? Math.min(0.25, (now - SCN.last) / 1000) : 0;
    SCN.last = now;
    let move = 0;
    if (SCN.playing && !SCN.hover && !SCN.hold && SCN.visible && !document.hidden) move += SCENE_SPEED * dt;
    const nd = SCN.nudge;
    if (nd) { // 버튼으로 넘길 때: 부드럽게 감속하며 이동
      const p = Math.min(1, (now - nd.t0) / 650), e = 1 - (1 - p) ** 3;
      move += nd.dist * (e - nd.e); nd.e = e;
      if (p >= 1) SCN.nudge = null;
    }
    if (move) SCN.lanes.forEach((L) => {
      if (!L.w) return;
      L.x = (((L.x + L.dir * move) % L.w) - L.w) % L.w;
      L.track.style.transform = `translate3d(${L.x}px,0,0)`;
    });
    requestAnimationFrame(sceneTick);
  }
  function renderScenes() {
    const sec = $('#scenes');
    const list = (window.SCENES || []).map((s) => ({ ...s, m: byId[slug(s.id)] })).filter((s) => s.m && s.still)
      .map((s, i) => ({ ...s, i }));
    if (!sec || !sceneRow || !list.length) { sec?.setAttribute('hidden', ''); return; }
    sec.hidden = false;
    // 펼침 창 (흐르는 줄 밖에 두어야 줄과 함께 움직이거나 잘리지 않음)
    SPOP.list = list;
    SPOP.el = document.createElement('div');
    SPOP.el.className = 'scn-pop';
    SPOP.el.id = 'scenePop';
    SPOP.el.setAttribute('aria-live', 'polite');
    SPOP.el.hidden = true;
    sec.appendChild(SPOP.el);
    // 세 줄: 배열 순서대로 1·2·3번째 줄에 차례로 나눔 (장면이 적으면 줄 수를 줄임)
    const LANES = Math.min(3, list.length);
    const groups = Array.from({ length: LANES }, (_, k) => list.filter((_, i) => i % LANES === k)).filter((g) => g.length);
    // 아무리 넓은 화면이어도 끝이 비지 않을 만큼 이어 붙임 (첫 묶음만 읽기·키보드 대상)
    const minN = Math.min(...groups.map((g) => g.length));
    const reps = Math.max(2, Math.ceil(1 + (Math.max(screen.width || 0, innerWidth) * 1.1) / (minN * 230)));
    sceneRow.innerHTML = groups.map((g, k) => `
      <div class="scn__lane scn__lane--${k + 1}"><div class="scn__track">${Array.from({ length: reps }, (_, r) => g.map((s) => sceneHTML(s, s.i, r > 0)).join('')).join('')}</div></div>`).join('');
    // 가운데 줄만 오른쪽으로, 위·아래 줄은 왼쪽으로
    SCN.lanes = $$('.scn__track', sceneRow).map((track, k) => ({ track, n: groups[k].length, dir: k % 2 ? 1 : -1, x: 0, w: 0 }));
    // 폭 재기는 첫 화면을 그리는 프레임에 함께 (불러오는 도중에 따로 재면 페이지 전체를 한 번 더 계산해 첫 화면이 늦어짐)
    // 줄마다 시작 위치를 조금씩 다르게 밀어 두어, 세로로 나란히 맞지 않고 살짝 어긋나게
    const SHIFT = [0, 0.5, 0.25]; // 한 칸 기준
    requestAnimationFrame(() => {
      measureScenes();
      SCN.lanes.forEach((L, k) => { if (L.w) L.x = -(L.w / L.n) * (SHIFT[k] || 0); });
      measureScenes();
    });
    bindReveal(sceneRow);
    sceneRow.addEventListener('pointerenter', () => { SCN.hover = true; });
    sceneRow.addEventListener('pointerleave', () => { SCN.hover = false; });
    new IntersectionObserver(([en]) => { SCN.visible = en.isIntersecting; }, { threshold: 0.05 }).observe(sceneRow);
    let lastW = innerWidth;
    window.addEventListener('resize', () => {
      // 창 폭이 바뀌면 펼침 창 자리가 어긋나므로 닫음 (휴대폰에서 주소창이 접힐 때처럼 높이만 바뀌면 그대로)
      if (innerWidth !== lastW) { lastW = innerWidth; if (SPOP.card) closeReveals(); }
      clearTimeout(measureScenes.t); measureScenes.t = setTimeout(measureScenes, 150);
    });
    sceneCtrl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pan]');
      if (!btn) return;
      if (btn.dataset.pan === 'toggle') SCN.playing = !SCN.playing;
      else { // 직접 넘기면 자동 흐름은 멈춤 (가운데 버튼으로 다시 시작). 앞(→) = 세 줄이 각자 흐르던 방향으로
        SCN.playing = false;
        const L = SCN.lanes[0], step = L && L.w ? (L.w / L.n) * 2 : 500;
        const left = SCN.nudge ? SCN.nudge.dist * (1 - SCN.nudge.e) : 0;
        SCN.nudge = { t0: performance.now(), dist: left + (btn.dataset.pan === 'next' ? step : -step), e: 0 };
      }
      paintSceneCtrl();
    });
    paintSceneCtrl();
    requestAnimationFrame(sceneTick);
  }

  /* ---------- 영화가 남긴 질문 (window.QUESTIONS): 구간 사이사이에 조용히 스며 있음 ----------
     따로 칸을 만들어 펼쳐 두지 않고, 구간과 구간 사이에서 한 문장씩 떠올랐다가 다음 질문으로 천천히 바뀜
     (반쯤 찾은 답은 질문 → 찾은 방향 → 남은 것 순서로 차례로 떠오름. 누르면 바로 다음 질문, 마우스를 올리면 멈춤) */
  function renderQuestions() {
    const Q = window.QUESTIONS;
    if (!Q) return;
    $$('.qw').forEach((el) => {
      const kind = el.dataset.q, g = Q[kind];
      if (!g) return;
      const label = g.label ? `<p class="qw__label">${esc(g.label)}</p>` : '';
      if (kind === 'core') {
        if (!g.text) return;
        el.innerHTML = `${label}<p class="qw__core reveal">${String(g.text).split('\n').map(esc).join('<br>')}</p>`;
        el.hidden = false;
        return;
      }
      let items = g.items || [];
      // 같은 묶음을 두 곳에 나눠 둘 때 (data-part="1" / "2")
      if (el.dataset.part) {
        const half = Math.ceil(items.length / 2);
        items = el.dataset.part === '1' ? items.slice(0, half) : items.slice(half);
      }
      if (!items.length) return;
      // 질문 → (반쯤 찾은 답이면) 찾은 것과 남은 것을 이은 한 문장 → 이 질문이 나온 영화
      const body = (x) => {
        if (typeof x === 'string') return `<p class="qw__q">${esc(x)}</p>`;
        const m = x.film ? byId[slug(x.film)] : null;
        const ans = x.a || x.left
          ? `<p class="qw__a">${x.a ? `<span class="qw__found">${esc(x.a)}</span>` : ''}${x.a && x.left ? ' ' : ''}${x.left ? `<span class="qw__left">${esc(x.left)}</span>` : ''}</p>` : '';
        const cite = m ? `<a class="qw__film" href="#movie/${m.id}">— 《${esc(m.title)}》</a>` : '';
        return `<p class="qw__q">${esc(x.q)}</p>${ans}${cite}`;
      };
      el.innerHTML = `${label}<ol class="qw__stage" title="누르면 다음 질문">${items.map((x, i) => `<li class="qw__item${i ? '' : ' is-on'}"${i ? ' aria-hidden="true"' : ''}>${body(x)}</li>`).join('')}</ol>`;
      el.hidden = false;
      whisper(el, items.map((x) => (typeof x === 'string' ? x : x.q + (x.a || '') + (x.left || ''))));
      // 지금 보이지 않는 질문 안의 영화 링크는 키보드로 가지 않게
      $$('.qw__item[aria-hidden] a', el).forEach((a) => { a.tabIndex = -1; });
    });
  }
  function whisper(root, texts) {
    const items = $$('.qw__item', root), N = items.length;
    if (N < 2) return;
    let i = 0, timer = 0, hover = false, visible = false;
    const holdFor = (k) => Math.min(12000, 3800 + texts[k].length * 70); // 글이 길수록 오래 머묾
    function schedule() {
      clearTimeout(timer);
      if (!reduceMotion && !hover && visible) timer = setTimeout(() => go(i + 1), holdFor(i));
    }
    function go(k) {
      items[i].classList.remove('is-on');
      items[i].setAttribute('aria-hidden', 'true');
      $$('a', items[i]).forEach((a) => { a.tabIndex = -1; });
      i = (k + N) % N;
      items[i].classList.add('is-on');
      items[i].removeAttribute('aria-hidden');
      $$('a', items[i]).forEach((a) => { a.removeAttribute('tabindex'); });
      schedule();
    }
    // 처음 들어올 때는 각자 다른 질문부터 (구간마다 같은 박자로 바뀌지 않게)
    go(Math.floor(Math.random() * N));
    root.addEventListener('pointerenter', () => { hover = true; schedule(); });
    root.addEventListener('pointerleave', () => { hover = false; schedule(); });
    $('.qw__stage', root).addEventListener('click', (e) => { if (!e.target.closest('a')) go(i + 1); }); // 영화 이름은 그 글로 이동
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; schedule(); }, { threshold: 0.4 }).observe(root);
  }

  /* ---------- 마음에 남은 감독과 배우 (window.PEOPLE): 큰 한 사람 + 작은 사진들 ---------- */
  const baseName = (s) => String(s).replace(/\s*\(.*?\)\s*/g, '').trim();
  function filmsOf(p, kind) {
    if (Array.isArray(p.films)) return p.films.map((id) => byId[slug(id)]).filter(Boolean);
    return STORY.filter((m) => (kind === 'actors'
      ? m.cast.map(baseName).includes(p.name)
      : String(m.director || '').split(/\s*,\s*/).map(baseName).includes(p.name)));
  }
  // 빈칸이 남지 않게: 4칸 기준(맨 앞 사람은 2×2)으로 남는 칸 수에 맞춰 몇 장을 가로로 넓힘
  function personSpans(n) {
    const cls = Array(n).fill('');
    if (n <= 5) { // 맨 앞 사람 옆의 2×2 자리를 채움
      const k = n - 1;
      if (k === 1) cls[1] = ' person--big';
      else if (k === 2) { cls[1] = ' person--w2'; cls[2] = ' person--w2'; }
      else if (k === 3) cls[1] = ' person--w2';
      return cls;
    }
    const r = (n - 5) % 4; // 그 아래 줄들에서 마지막 줄에 남는 사람 수
    if (r === 1) cls[n - 1] = ' person--w4';
    else if (r === 2) { cls[n - 1] = ' person--w2'; cls[n - 2] = ' person--w2'; }
    else if (r === 3) cls[n - 3] = ' person--w2';
    return cls;
  }
  function personHTML(p, kind, i, span = '') {
    const big = p.en ? p.en.toUpperCase() : p.name; // 외국 사람은 영어 대문자, 한국 사람은 한국어
    // 빨간 한마디: 그 사람의 생각 (배우는 배역 이름을 쓸 수도 있음)
    const tag = (kind === 'actors' && p.role) || p.tag || '';
    return `
      <article class="person${i === 0 ? ' person--lead' : ''}${span}">
        <img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" decoding="async" style="object-position:${esc(p.focus || '50% 25%')}">
        <button class="person__hit" type="button" aria-expanded="false" aria-label="${esc(p.name)}, 왜 마음에 남았는지 보기"></button>
        <div class="person__name" aria-hidden="true"><b>${esc(big)}</b>${tag ? `<i>${esc(tag)}</i>` : ''}</div>
        <div class="person__veil reveal-veil" inert>
          <span class="person__role">${esc(p.label || (kind === 'actors' ? 'ACTOR' : 'DIRECTOR'))}</span>
          <h3 class="person__ko">${esc(p.name)}${p.en ? `<small>${esc(p.en)}</small>` : ''}</h3>
          ${p.line ? `<p class="person__line">${esc(p.line)}</p>` : ''}
          ${p.films.length ? `<div class="person__films"><span>이 사이트의 글</span>${p.films.map((m) => `<a href="#movie/${m.id}">${esc(m.title)}</a>`).join('')}</div>` : ''}
        </div>
      </article>`;
  }
  function renderPeople() {
    const sec = $('#people'), grid = $('#peopleGrid'), tabs = $('#peopleTabs');
    const P = window.PEOPLE || {};
    const groups = [['directors', '감독'], ['actors', '배우']]
      .map(([kind, label]) => ({ kind, label, list: (P[kind] || []).filter((p) => p.name && p.photo).map((p) => ({ ...p, films: filmsOf(p, kind) })) }))
      .filter((g) => g.list.length);
    if (!sec || !grid || !groups.length) { sec?.setAttribute('hidden', ''); return; }
    sec.hidden = false;
    const show = (k) => {
      const g = groups[k];
      const spans = personSpans(g.list.length);
      grid.innerHTML = g.list.map((p, i) => personHTML(p, g.kind, i, spans[i])).join('');
      $$('button', tabs).forEach((b, j) => b.setAttribute('aria-pressed', String(j === k)));
    };
    // 감독과 배우가 둘 다 있을 때만 고르는 버튼을 보여 줌
    tabs.hidden = groups.length < 2;
    tabs.innerHTML = groups.length < 2 ? '' : groups.map((g, k) => `<button type="button" data-k="${k}" aria-pressed="false">${g.label} <span>${g.list.length}</span></button>`).join('');
    tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) show(+b.dataset.k); });
    bindReveal(grid);
    show(0);
  }

  /* ---------- 글 상세 ---------- */
  const fact = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '');
  function detailHTML(m, prev, next) {
    const paras = String(m.review || '').trim().split(/\n\s*\n/).filter((p) => p.trim())
      .map((p) => {
        const t = p.trim();
        const quote = /^[“"].*[”"]$/s.test(t); // 따옴표로만 된 문단은 인용구로
        // **문장** → 형광펜 강조
        const body = t.split('\n').map((l) => esc(l.trim()).replace(/\*\*(.+?)\*\*/g, '<mark class="hl">$1</mark>')).join('<br>');
        return `<p${quote ? ' class="pull"' : ''}>${body}</p>`;
      }).join('');
    const solo = prev === m;
    return `
      <div class="detail__bar">
        <button class="detail__close" type="button" data-close><span aria-hidden="true">←</span> 목록으로</button>
        ${solo ? '' : `<nav class="detail__step" aria-label="다른 글">
          <a href="#movie/${prev.id}" data-replace title="${esc(prev.title)}">← 이전 글</a>
          <a href="#movie/${next.id}" data-replace title="${esc(next.title)}">다음 글 →</a>
        </nav>`}
        <span class="detail__progress" aria-hidden="true"></span>
      </div>
      <article class="detail__inner">
        <div class="detail__aside">
          <div class="detail__float"><div class="detail__poster art-host">${posterHTML(m)}</div></div>
        </div>
        <div class="detail__body">
          <p class="eyebrow">${chapterLabel(m)}${m.stage ? ` · ${esc(m.stage)}` : ''}</p>
          <h2 class="detail__title" id="detailTitle">${esc(m.title)}</h2>
          ${m.original ? `<p class="detail__orig">${esc(m.original)}</p>` : ''}
          <dl class="detail__facts">
            ${fact('개봉일', m.release ? fmtDate(m.release) : esc(m.year))}
            ${fact('감독', esc(m.director))}
            ${fact('출연', m.cast.map(esc).join(', '))}
            ${m.watched ? fact('본 날', fmtDate(m.watched)) : ''}
          </dl>
          ${m.oneLine ? `<blockquote class="detail__epigraph">${esc(m.oneLine)}</blockquote>` : ''}
          <p class="detail__readmeta"><span>읽는 데 약 ${readMin(m)}분</span><span>${charCount(m).toLocaleString('ko-KR')}자</span></p>
          <div class="detail__review">${paras || '<p class="muted">아직 글을 쓰지 않았어요.</p>'}</div>
          ${m.stills.length ? `<div class="stills">${m.stills.map((s) => `<figure class="still">${imgHTML(s, `${m.title} 장면`)}</figure>`).join('')}</div>` : ''}
          <div class="detail__colors">
            <p class="detail__label">이 영화의 색</p>
            <div class="detail__palette">${unique(m.palette).map((c) => `<button type="button" data-copy="${c}" style="background:${c};color:${inkFor(c)}" aria-label="${c} 복사">${c.toUpperCase()}</button>`).join('')}</div>
          </div>
          ${hasRating(m) ? `<div class="detail__sign"><span class="detail__rate">내 별점 ${starsHTML(m.rating)} <b>${m.rating.toFixed(1)}</b> / 5</span>
            <p class="detail__ratenote">완성도가 아닌, 내 생각과 시야를 얼마나 바꿔놓았는지로 매긴 별점.</p></div>` : ''}
          ${solo ? '' : `<div class="detail__next"><a href="#movie/${next.id}" data-replace><span>다음 이야기${next.chapter ? ` · ${ordinalKo(next.chapter)}` : ''}</span><strong>${esc(next.title)}</strong></a></div>`}
        </div>
      </article>`;
  }

  let closeTimer = null, openedByNav = false, opener = null;
  function openMovie(id) {
    const m = byId[id];
    if (!m) return false;
    clearTimeout(closeTimer);
    if (!detailOpenId) opener = document.activeElement; // 닫으면 누른 그 자리로 키보드 위치를 돌려놓음
    const idx = STORY.indexOf(m), len = STORY.length;
    detailEl.innerHTML = detailHTML(m, STORY[(idx - 1 + len) % len], STORY[(idx + 1) % len]);
    detailEl.hidden = false;
    detailEl.scrollTop = 0;
    // 그사이 닫혔으면 다시 열지 않음 (아주 빠르게 열고 닫을 때 닫힌 글이 다시 떠 있던 문제)
    requestAnimationFrame(() => requestAnimationFrame(() => { if (detailOpenId === id) detailEl.classList.add('is-open'); }));
    detailOpenId = id;
    syncLock();
    setAmbient(m.palette, detailEl); // 글을 읽는 동안에는 그 영화의 색 (글 창과 배경에만)
    setBackdrop(m);
    document.title = `${m.title} — 나는 문어`;
    updatePause();
    $('[data-close]', detailEl).focus({ preventScroll: true });
    return true;
  }
  // 글을 읽은 만큼 상단 선이 채워짐
  detailEl.addEventListener('scroll', () => {
    const bar = $('.detail__progress', detailEl);
    if (!bar) return;
    const max = detailEl.scrollHeight - detailEl.clientHeight;
    bar.style.transform = `scaleX(${max > 0 ? detailEl.scrollTop / max : 0})`;
  }, { passive: true });
  function closeMovie() {
    if (!detailOpenId) return;
    const lastId = detailOpenId;
    // 닫은 뒤 키보드 위치를 돌려놓을 곳 (뒤 화면 잠금이 풀린 뒤에 옮김)
    const usable = (a) => a && a.isConnected && mainEl.contains(a) && a.tabIndex !== -1 && a.offsetParent;
    focusBack = usable(opener) ? opener : ($$(`main a[href="#movie/${CSS.escape(lastId)}"]`).find(usable) || null);
    opener = null;
    detailOpenId = null;
    detailEl.classList.remove('is-open');
    syncLock(); // '모든 영화' 화면이 열려 있으면 그대로 잠금 유지
    document.title = SITE_TITLE;
    closeTimer = setTimeout(() => { detailEl.hidden = true; detailEl.innerHTML = ''; }, 500);
    updatePause();
    setAmbient(heroPalette()); // 다시 맨 위 기준 (고른 색이 있으면 그 색)
    setBackdrop(heroList[heroIndex]);
  }
  function requestClose() {
    if (openedByNav) history.back();
    else { history.replaceState(null, '', location.pathname + location.search); closeMovie(); }
  }
  /* ---------- 모든 영화 (8편을 한곳에) ---------- */
  const allEl = $('#allView'), allGrid = $('#allGrid');
  let allOpen = false, allByNav = false, allCloseT = null;

  // 글 화면이나 '모든 영화' 화면이 열려 있으면 뒤 페이지는 스크롤·조작 잠금
  // 조작 잠금(inert)은 페이지 전체를 다시 계산하는 일이라, 창이 다 열린 뒤에 걸고 다 닫힌 뒤에 풂
  // (여닫는 첫 순간에 하면 창이 뜨기 전에 잠깐 멈칫했음)
  let inertT = 0, focusBack = null;
  function syncLock() {
    const locked = !!detailOpenId || allOpen;
    if (locked && !document.body.classList.contains('is-locked')) {
      document.body.style.setProperty('--sbw', `${window.innerWidth - document.documentElement.clientWidth}px`);
    }
    document.body.classList.toggle('is-locked', locked);
    clearTimeout(inertT);
    const apply = () => {
      if (mainEl.inert !== locked) { mainEl.inert = locked; headerEl.inert = locked; }
      if (!locked && focusBack && focusBack.isConnected) focusBack.focus({ preventScroll: true });
      focusBack = null;
    };
    if (mainEl.inert === locked) apply();
    else inertT = setTimeout(apply, locked ? 480 : 520);
  }

  // 정렬: 별점 · 개봉일 · 제목 · 색으로 묶어 보기
  const byRating = (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || releaseKey(b).localeCompare(releaseKey(a));
  const SORTS = {
    rating: { label: '별점 높은 순',     fn: byRating },
    newest: { label: '최신 개봉 순',     fn: (a, b) => releaseKey(b).localeCompare(releaseKey(a)) },
    oldest: { label: '오래된 개봉 순',   fn: (a, b) => releaseKey(a).localeCompare(releaseKey(b)) },
    color:  { label: '색으로 묶어 보기', fn: byRating, grouped: true }, // 대표색 계열별로 나누고, 그 안은 별점 순
  };
  let allSort = 'rating';
  const acardHTML = (m, i) => `
      <a class="acard" href="#movie/${m.id}" style="--i:${Math.min(i, 14)}">
        <div class="acard__poster art-host">${thumbHTML(m)}</div>
        ${hasRating(m) ? `<span class="acard__no"><b>★ ${m.rating.toFixed(1)}</b></span>` : ''}
        <span class="acard__title">${esc(m.title)}</span>
        <span class="acard__meta">${[m.year, m.director].filter(Boolean).map(esc).join(' · ')}</span>
        ${m.oneLine ? `<span class="acard__line">${esc(m.oneLine)}</span>` : ''}
      </a>`;
  $('#allSort')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sort]');
    if (!b || b.dataset.sort === allSort) return;
    allSort = b.dataset.sort;
    $$('[data-sort]', $('#allSort')).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderAll();
  });
  function renderAll() {
    if (!allGrid) return;
    const sort = SORTS[allSort];
    $('#allNote').textContent = `${MOVIES.length}편 · ${sort.label}`;
    const list = STORY.slice().sort(sort.fn);
    allGrid.classList.toggle('is-grouped', !!sort.grouped);
    if (!sort.grouped) { allGrid.innerHTML = list.map(acardHTML).join(''); return; }
    // 색으로 묶어 보기: 대표색 계열마다 한 구역, 구역마다 그 색으로 구별
    allGrid.innerHTML = GROUPS.map((g) => {
      const films = list.filter((m) => groupOf(m.palette[0]) === g.key);
      if (!films.length) return '';
      return `
      <section class="agroup" style="--g:${g.color}">
        <header class="agroup__head">
          <i aria-hidden="true"></i>
          <h3>${g.ko}</h3>
          <span class="agroup__meaning">${g.meaning}</span>
          <span class="agroup__count">${films.length}편</span>
        </header>
        <div class="agroup__grid">${films.map(acardHTML).join('')}</div>
      </section>`;
    }).join('');
  }
  function openAll() {
    if (!allEl || allOpen) return;
    clearTimeout(allCloseT);
    allOpen = true;
    syncLock(); // 스크롤바 폭을 창을 띄우기 전에 잼 (띄운 뒤 재면 79편 카드를 그 자리에서 한 번 더 계산해 멈칫함)
    allEl.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => { if (allOpen) allEl.classList.add('is-open'); }));
    updatePause();
    requestAnimationFrame(() => { if (allOpen) $('[data-all-close]', allEl).focus({ preventScroll: true }); });
  }
  function closeAll() {
    if (!allOpen) return;
    allOpen = false;
    allEl.classList.remove('is-open');
    // 다 사라진 뒤 맨 위로 돌려놓고 숨김 (다음에 열 때 처음부터)
    allCloseT = setTimeout(() => { allEl.scrollTop = 0; allEl.hidden = true; }, 450);
    syncLock();
    updatePause();
  }
  function requestCloseAll() {
    if (allByNav) history.back();
    else { history.replaceState(null, '', location.pathname + location.search); closeAll(); }
  }

  function route(fromNav) {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('movie/')) {
      if (!detailOpenId) openedByNav = !!fromNav;
      openMovie(h.slice(6));          // '모든 영화'에서 열었다면 그 화면은 뒤에 그대로 둠
    } else if (h === 'all') {
      closeMovie();
      if (!allOpen) allByNav = !!fromNav;
      openAll();
    } else {
      closeMovie();
      closeAll();
    }
  }

  /* ---------- 공통 이벤트 ---------- */
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('is-on'), 1700);
  }
  async function copyHex(hex) {
    try { await navigator.clipboard.writeText(hex); toast(`${hex.toUpperCase()} 복사했어요`); }
    catch { toast(hex.toUpperCase()); }
  }

  document.addEventListener('click', (e) => {
    const copy = e.target.closest('[data-copy]');
    if (copy) { copyHex(copy.dataset.copy); return; }
    if (e.target.closest('[data-close]')) { requestClose(); return; }
    if (e.target.closest('[data-panel-close], [data-filter-clear]')) { closePanel(); return; }
    if (e.target.closest('[data-all-close]')) { requestCloseAll(); return; }
    const rep = e.target.closest('a[data-replace]');
    if (rep) { e.preventDefault(); location.replace(rep.getAttribute('href')); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (detailOpenId) requestClose();
    else if (allOpen) requestCloseAll();
    else if (colorFilter) closePanel();
    else closeReveals();
  });

  const onScroll = () => {
    headerEl.classList.toggle('is-scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', updatePause);
  window.addEventListener('hashchange', () => route(true));

  /* ---------- 시작 ---------- */
  $('#headerCount').textContent = MOVIES.length;
  renderAll();
  updatePause();
  renderHero();
  renderStrip();
  renderMoments();
  renderGrowth();
  renderScenes();
  renderPeople();
  renderQuestions();

  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { threshold: 0.15 });
  $$('.reveal').forEach((el) => io.observe(el));

  onScroll();
  route(false);
  // 첫 색이 자리 잡은 뒤부터 색 전환 애니메이션을 켬
  const endThemeInit = () => document.documentElement.classList.remove('theme-init');
  requestAnimationFrame(() => requestAnimationFrame(endThemeInit));
  setTimeout(endThemeInit, 120); // 탭이 뒤에 있어 화면 갱신이 멈춘 경우에도 확실히 해제
})();
