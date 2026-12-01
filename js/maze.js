// 森林迷宮：自由移動、搖桿、羅盤與迷霧。
import { live } from './live.js';
import { api } from './api.js';
import { IMG } from './images.js';
import { Sfx } from './audio.js';
import { artImage, imgReady } from './art.js';
import { CHAPTER_NPCS, STAGES } from '../data/story.js';
import { mapPanel, overlay } from './dom.js';
import { getBadgeBuffs, getEffectiveStats } from './stats.js';

export const CUTE_WOLF_TILE = `<img src="${IMG.wolf}" alt="毛克利" class="w-full h-full object-cover rounded-lg cute-hop" />`;
export const SVG_TREE = `<svg viewBox="0 0 36 36" class="w-8 h-8"><rect x="15" y="25" width="6" height="8" rx="2" fill="#78350f"/><polygon points="18,3 6,17 30,17" fill="#16a34a"/><polygon points="18,10 5,26 31,26" fill="#15803d"/><circle cx="14" cy="14" r="1.8" fill="#bbf7d0"/><circle cx="22" cy="21" r="1.8" fill="#bbf7d0"/></svg>`;
export const SVG_WATER = `<svg viewBox="0 0 36 36" class="w-7 h-7"><path d="M4 14 Q11 9 18 14 T32 14" fill="none" stroke="#0284c7" stroke-width="2.6" stroke-linecap="round"/><path d="M6 23 Q13 18 20 23 T30 23" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/></svg>`;
export const SVG_ROCK = `<svg viewBox="0 0 36 36" class="w-7 h-7"><ellipse cx="18" cy="23" rx="12" ry="8" fill="#78716c"/><ellipse cx="15" cy="20" rx="7" ry="4" fill="#a8a29e"/><circle cx="24" cy="24" r="3" fill="#4ade80"/></svg>`;
export const SVG_FLOWER = `<svg viewBox="0 0 36 36" class="w-6 h-6"><circle cx="18" cy="12" r="4" fill="#f472b6"/><circle cx="12" cy="17" r="4" fill="#f472b6"/><circle cx="24" cy="17" r="4" fill="#f472b6"/><circle cx="15" cy="23" r="4" fill="#f472b6"/><circle cx="21" cy="23" r="4" fill="#f472b6"/><circle cx="18" cy="18" r="3.5" fill="#fde047"/></svg>`;
export const SVG_CLOUD = `<svg viewBox="0 0 36 36" class="w-7 h-7 opacity-40"><circle cx="13" cy="20" r="6" fill="#4ade80"/><circle cx="21" cy="18" r="7" fill="#4ade80"/><circle cx="26" cy="21" r="5" fill="#4ade80"/></svg>`;

// =========================================================================
// 5. 自由移動森林探索系統（虛擬搖桿 + 岔路小徑 + 路標 + 迷霧探索）
// =========================================================================
export const forestCanvas = document.getElementById('forest-canvas');
export const fCtx = forestCanvas.getContext('2d');
export const FOREST_WORLD = 1040;
export const keysDown = new Set();

live.forestRaf = null;
live.forestLastTs = 0;
live.forestData = null;
live.forestJoy = { active: false, id: null, bx: 0, by: 0, cx: 0, cy: 0, vx: 0, vy: 0 };
live.forestCompassTimer = 0;
live.forestToastTimer = null;
live.forestWolfImg = null;
{
  const m = CUTE_WOLF_TILE.match(/src="([^"]+)"/);
  if (m) {
    live.forestWolfImg = new Image();
    live.forestWolfImg.src = m[1];
  }
}

export function stopForestLoop() {
  if (live.forestRaf) {
    cancelAnimationFrame(live.forestRaf);
    live.forestRaf = null;
  }
  live.forestJoy.active = false;
  live.forestJoy.vx = 0;
  live.forestJoy.vy = 0;
}

export function showMapToast(msg) {
  const el = document.getElementById('map-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('opacity-0');
  el.classList.add('opacity-100');
  if (live.forestToastTimer) clearTimeout(live.forestToastTimer);
  live.forestToastTimer = setTimeout(() => {
    el.classList.remove('opacity-100');
    el.classList.add('opacity-0');
  }, 2200);
}


// 森林迷宮：一樣用搖桿自由走動（不是走格子），樹籬就是迷宮的牆
export function generateFreeForest(idx) {
  const W = FOREST_WORLD;
  const N = (idx < 4 ? 7 : idx < 8 ? 8 : 9) - (live.state.easy ? 2 : 0);   // 越後面的篇章迷宮越大；低年級小兩格
  const C = W / N;
  const key = (c, r) => `${c},${r}`;
  const center = (c, r) => ({ x: (c + 0.5) * C, y: (r + 0.5) * C, k: key(c, r) });
  const edgeKey = (k1, k2) => (k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`);
  const inside = (c, r) => c >= 0 && r >= 0 && c < N && r < N;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const open = new Set();

  // 1. 隨機挖出迷宮（每次都不一樣）
  const sc = 0, sr = N - 1;
  const seen = new Set([key(sc, sr)]);
  const stack = [[sc, sr]];
  while (stack.length) {
    const [c, r] = stack[stack.length - 1];
    const nb = DIRS.map(([dc, dr]) => [c + dc, r + dr]).filter(([nc, nr]) => inside(nc, nr) && !seen.has(key(nc, nr)));
    if (!nb.length) { stack.pop(); continue; }
    const [nc, nr] = nb[Math.floor(Math.random() * nb.length)];
    open.add(edgeKey(key(c, r), key(nc, nr)));
    seen.add(key(nc, nr));
    stack.push([nc, nr]);
  }
  // 2. 多打通幾面牆，形成岔路與可以選擇的路線
  let extra = 2 + Math.floor(N / 3), guard = 0;
  while (extra > 0 && guard++ < 300) {
    const c = Math.floor(Math.random() * N), r = Math.floor(Math.random() * N);
    const [dc, dr] = Math.random() < 0.5 ? [1, 0] : [0, 1];
    if (!inside(c + dc, r + dr)) continue;
    const ek = edgeKey(key(c, r), key(c + dc, r + dr));
    if (open.has(ek)) continue;
    open.add(ek);
    extra--;
  }
  const isOpen = (c, r, c2, r2) => open.has(edgeKey(key(c, r), key(c2, r2)));
  const links = (c, r) => DIRS.map(([dc, dr]) => [c + dc, r + dr]).filter(([nc, nr]) => inside(nc, nr) && isOpen(c, r, nc, nr));

  // 3. 找出離起點最遠的格子放任務 NPC，以及主路線
  const dist = new Map([[key(sc, sr), 0]]);
  const prev = new Map();
  const q = [[sc, sr]];
  for (let h = 0; h < q.length; h++) {
    const [c, r] = q[h];
    for (const [nc, nr] of links(c, r)) {
      const k = key(nc, nr);
      if (dist.has(k)) continue;
      dist.set(k, dist.get(key(c, r)) + 1);
      prev.set(k, [c, r]);
      q.push([nc, nr]);
    }
  }
  let far = [sc, sr], farD = 0;
  dist.forEach((d, k) => { if (d > farD) { farD = d; far = k.split(',').map(Number); } });
  const path = [];
  for (let cur = far; cur; cur = prev.get(key(cur[0], cur[1]))) path.unshift(cur);
  const onPath = new Set(path.map(([c, r]) => key(c, r)));
  const deadEnds = [];
  for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) {
    if (links(c, r).length === 1 && !onPath.has(key(c, r))) deadEnds.push([c, r]);
  }
  for (let i = deadEnds.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deadEnds[i], deadEnds[j]] = [deadEnds[j], deadEnds[i]]; }
  const used = new Set([key(sc, sr), key(far[0], far[1])]);
  const takeCell = (preferred, fallback) => {
    const pick = preferred.find(([c, r]) => !used.has(key(c, r))) || fallback;
    used.add(key(pick[0], pick[1]));
    return pick;
  };
  const at = (f) => path[Math.min(path.length - 2, Math.max(1, Math.floor(path.length * f)))];

  const start = center(sc, sr);
  const npcPos = center(far[0], far[1]);
  // 路標一：主路線上；路標二：藏在靠近後半段的岔路盡頭
  const s1 = takeCell([at(0.45)], at(0.4));
  const target2 = at(0.75);
  const s2 = takeCell([...deadEnds].sort((A, B) => (Math.abs(A[0] - target2[0]) + Math.abs(A[1] - target2[1])) - (Math.abs(B[0] - target2[0]) + Math.abs(B[1] - target2[1]))), at(0.7));
  const sign1 = { ...center(s1[0], s1[1]), name: '林間路標', lit: false };
  const sign2 = { ...center(s2[0], s2[1]), name: '古樹路標', lit: false };
  // 寶物放在岔路盡頭，鼓勵探索；最遠的死路藏秘寶箱
  const chestCell = takeCell([...deadEnds].sort((A, B) => (dist.get(key(B[0], B[1])) || 0) - (dist.get(key(A[0], A[1])) || 0)), at(0.85));
  const honeyCell = takeCell(deadEnds, at(0.25));
  const cloverCell = takeCell(deadEnds, at(0.6));
  const loot = [
    { ...center(honeyCell[0], honeyCell[1]), kind: 'honey', taken: false },
    { ...center(cloverCell[0], cloverCell[1]), kind: 'clover', taken: false },
    { ...center(chestCell[0], chestCell[1]), kind: 'chest', taken: false }
  ];

  // 4. 林間小徑（每條相通的走道）與岔路口指示牌
  const trails = [];
  open.forEach(ek => {
    const [k1, k2] = ek.split('|');
    const [c1, r1] = k1.split(',').map(Number), [c2, r2] = k2.split(',').map(Number);
    trails.push([center(c1, r1), center(c2, r2)]);
  });
  const forkBoards = [];
  for (const [c, r] of path) {
    if (forkBoards.length >= 2 || (c === sc && r === sr)) continue;
    // 指示牌之間至少隔 2 格，避免文字疊在一起
    if (forkBoards.some(fb => Math.abs(fb.c - c) + Math.abs(fb.r - r) < 3)) continue;
    if (links(c, r).length >= 3) {
      const pt = center(c, r);
      forkBoards.push({ c, r, x: pt.x, y: pt.y - 26, text: `岔路！目標在${getCompassDir(pt.x, pt.y, npcPos.x, npcPos.y)}` });
    }
  }

  // 5. 樹籬牆：沒有打通的格線都種滿樹（碰撞沿用原本的圓形推開）
  const obstacles = [];
  const placed = new Set();
  const addWall = (x1, y1, x2, y2) => {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 24));
    for (let i = 0; i <= n; i++) {
      const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n;
      const pk = `${Math.round(x / 6)},${Math.round(y / 6)}`;
      if (placed.has(pk)) continue;
      placed.add(pk);
      obstacles.push({ x: x + (Math.random() - 0.5) * 3, y: y + (Math.random() - 0.5) * 3, r: 17 + Math.random() * 4, kind: Math.random() < 0.1 ? 'rock' : 'tree', shade: Math.random() });
    }
  };
  for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) {
    if (c < N - 1 && !isOpen(c, r, c + 1, r)) addWall((c + 1) * C, r * C, (c + 1) * C, (r + 1) * C);
    if (r < N - 1 && !isOpen(c, r, c, r + 1)) addWall(c * C, (r + 1) * C, (c + 1) * C, (r + 1) * C);
  }
  addWall(0, 0, W, 0); addWall(0, W, W, W); addWall(0, 0, 0, W); addWall(W, 0, W, W);

  // 6. 走道上的野花點綴
  const flowers = [];
  for (let i = 0; i < N * N; i++) {
    const c = Math.floor(Math.random() * N), r = Math.floor(Math.random() * N);
    flowers.push({
      x: (c + 0.5) * C + (Math.random() - 0.5) * C * 0.55,
      y: (r + 0.5) * C + (Math.random() - 0.5) * C * 0.55,
      color: ['#f472b6', '#fbbf24', '#60a5fa', '#ffffff'][i % 4]
    });
  }

  return {
    idx,
    player: { x: start.x, y: start.y, r: 19, facing: 1, bob: 0 },
    npc: { ...CHAPTER_NPCS[idx], x: npcPos.x, y: npcPos.y, r: 24 },
    signposts: [sign1, sign2],
    trails,
    forkBoards,
    obstacles,
    flowers,
    loot,
    revealed: [{ x: start.x, y: start.y, r: 175 }],
    mazeN: N,
    mazeC: C,
    mazeSeen: new Set([start.k]),
    mazeAdj: (() => {
      const adj = {};
      open.forEach(ek => { const [k1, k2] = ek.split('|'); (adj[k1] = adj[k1] || []).push(k2); (adj[k2] = adj[k2] || []).push(k1); });
      return adj;
    })()
  };
}

export function getCompassDir(px, py, tx, ty) {
  const dx = tx - px, dy = ty - py;
  const dist = Math.hypot(dx, dy);
  if (dist < 40) return '就在眼前';
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  if (angle >= -22.5 && angle < 22.5) return '東方 ➡️';
  if (angle >= 22.5 && angle < 67.5) return '東南方 ↘️';
  if (angle >= 67.5 && angle < 112.5) return '南方 ⬇️';
  if (angle >= 112.5 && angle < 157.5) return '西南方 ↙️';
  if (angle >= 157.5 || angle < -157.5) return '西方 ⬅️';
  if (angle >= -157.5 && angle < -112.5) return '西北方 ↖️';
  if (angle >= -112.5 && angle < -67.5) return '北方 ⬆️';
  return '東北方 ↗️';
}

// 沿著迷宮走道算出到目標的路線（給羅盤導引線用）
export function mazeRoute(fd, target) {
  if (!fd.mazeAdj) return [target];
  const C = fd.mazeC;
  const cellOf = (x, y) => `${Math.floor(x / C)},${Math.floor(y / C)}`;
  const from = cellOf(fd.player.x, fd.player.y), to = cellOf(target.x, target.y);
  const ck = `${from}>${to}>${target.x},${target.y}`;
  if (fd._routeKey === ck && fd._route) return fd._route;
  fd._routeKey = ck;
  fd._route = mazeRouteBfs(fd, from, to, target, C);
  return fd._route;
}
export function mazeRouteBfs(fd, from, to, target, C) {
  const prev = { [from]: null };
  const q = [from];
  for (let h = 0; h < q.length && !(to in prev); h++) {
    for (const nb of fd.mazeAdj[q[h]] || []) if (!(nb in prev)) { prev[nb] = q[h]; q.push(nb); }
  }
  if (!(to in prev)) return [target];
  const cells = [];
  for (let k = to; k && k !== from; k = prev[k]) cells.unshift(k);
  const pts = cells.slice(0, -1).map(k => { const [c, r] = k.split(',').map(Number); return { x: (c + 0.5) * C, y: (r + 0.5) * C }; });
  pts.push(target);
  return pts;
}

export function getForestTarget(fd) {
  let best = null, bestD = Infinity;
  for (const sp of fd.signposts) {
    if (!sp.lit) {
      const d = Math.hypot(sp.x - fd.player.x, sp.y - fd.player.y);
      if (d < bestD) { bestD = d; best = { x: sp.x, y: sp.y, label: `🪧 ${sp.name}` }; }
    }
  }
  if (best) return best;
  return { x: fd.npc.x, y: fd.npc.y, label: `❗ ${fd.npc.name}` };
}

// 只在內容真的改變時才寫入 DOM，避免每一格畫面觸發排版重算
export function setTextIfChanged(el, t) { if (el && el.textContent !== t) el.textContent = t; }

// 畫布尺寸快取：用 ResizeObserver 更新，不用每一格都量測版面
export const canvasSizeCache = new WeakMap();
export const canvasRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(entries => {
  for (const en of entries) canvasSizeCache.set(en.target, { width: en.contentRect.width, height: en.contentRect.height });
}) : null;
export function resizeCanvasToDisplay(canvas) {
  let rect = canvasSizeCache.get(canvas);
  if (!rect || !rect.width || !rect.height) {
    const r = canvas.getBoundingClientRect();
    rect = { width: r.width, height: r.height };
    if (canvasRO && !canvas._roBound) { canvasRO.observe(canvas); canvas._roBound = true; }
    if (rect.width && rect.height) canvasSizeCache.set(canvas, rect);
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(260, Math.round(rect.width));
  const h = Math.max(260, Math.round(rect.height));
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  return { w, h, dpr };
}

export function enterForestMap(idx) {
  live.state.stageIdx = idx;
  live.state.reachedStage = Math.max(live.state.reachedStage || 0, idx); // 走到過的最遠篇章（決定開放哪一級進程）
  api.saveProgress();
  api.updateHud();
  live.mode = 'map';
  overlay.classList.add('hidden');
  api.hideAllPanels();

  live.forestData = generateFreeForest(idx);
  live.forestCompassTimer = 3.5;
  showMapToast(`第 ${idx + 1} 篇：走出森林迷宮、點亮路標找 ${live.forestData.npc.name}！`);
  runForestLoop();
}

// 技能章奇遇結束後回到「同一座」森林：已點亮的路標、撿過的寶物都保留，
// 不會重新產生地圖（原本會重生寶箱，可以無限刷攻防）
export function resumeForestMap() {
  if (!live.forestData || live.forestData.idx !== live.state.stageIdx || live.state.cleared[live.state.stageIdx]) {
    api.startChapter(live.state.stageIdx);
    return;
  }
  overlay.classList.add('hidden');
  api.hideAllPanels();
  live.forestCompassTimer = Math.max(live.forestCompassTimer, 2);
  showMapToast('🌲 回到森林，繼續探索！');
  runForestLoop();
}

export function runForestLoop() {
  live.mode = 'map';
  mapPanel.classList.remove('hidden');
  mapPanel.classList.add('flex');
  const litNow = live.forestData.signposts.filter(sp => sp.lit).length;
  document.getElementById('map-signpost-badge').textContent = `🪧 路標 ${litNow}/${live.forestData.signposts.length}`;
  if (live.forestRaf) cancelAnimationFrame(live.forestRaf);
  live.forestLastTs = performance.now();
  const loop = (ts) => {
    if (live.mode !== 'map') return;
    const dt = Math.min(0.05, (ts - live.forestLastTs) / 1000);
    live.forestLastTs = ts;
    if (!api.uiBlocking()) updateForest(dt);
    drawForest(ts);
    live.forestRaf = requestAnimationFrame(loop);
  };
  live.forestRaf = requestAnimationFrame(loop);
}

export function updateForest(dt) {
  const fd = live.forestData;
  if (!fd) return;
  if (live.forestCompassTimer > 0) live.forestCompassTimer = Math.max(0, live.forestCompassTimer - dt);

  // 合併搖桿與鍵盤輸入
  let ix = live.forestJoy.active ? live.forestJoy.vx : 0;
  let iy = live.forestJoy.active ? live.forestJoy.vy : 0;
  if (keysDown.has('ArrowLeft') || keysDown.has('a') || keysDown.has('A')) ix -= 1;
  if (keysDown.has('ArrowRight') || keysDown.has('d') || keysDown.has('D')) ix += 1;
  if (keysDown.has('ArrowUp') || keysDown.has('w') || keysDown.has('W')) iy -= 1;
  if (keysDown.has('ArrowDown') || keysDown.has('s') || keysDown.has('S')) iy += 1;

  const mag = Math.hypot(ix, iy);
  if (mag > 0.08) {
    const nx = ix / Math.max(1, mag);
    const ny = iy / Math.max(1, mag);
    const bBuff = getBadgeBuffs();
    const speed = Math.round(185 * (live.state.squad === '黑小隊' ? 1.1 : 1.0) * (live.state.talent === 'fitness' ? 1.14 : 1.0) * (1 + bBuff.moveSpeedPct));
    fd.player.x = Math.max(36, Math.min(FOREST_WORLD - 36, fd.player.x + nx * speed * dt));
    fd.player.y = Math.max(36, Math.min(FOREST_WORLD - 36, fd.player.y + ny * speed * dt));
    if (Math.abs(nx) > 0.1) fd.player.facing = nx > 0 ? 1 : -1;
    fd.player.bob += dt * 11;

    // 圓形平滑碰撞推開
    for (const ob of fd.obstacles) {
      const dx = fd.player.x - ob.x;
      const dy = fd.player.y - ob.y;
      const minD = fd.player.r + ob.r * 0.78;
      if (dx > minD || dx < -minD || dy > minD || dy < -minD) continue;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < minD) {
        const push = minD - d;
        fd.player.x += (dx / d) * push;
        fd.player.y += (dy / d) * push;
      }
    }

    if (fd.mazeSeen) fd.mazeSeen.add(`${Math.floor(fd.player.x / fd.mazeC)},${Math.floor(fd.player.y / fd.mazeC)}`);

    // 記錄探索視野
    const lastRev = fd.revealed[fd.revealed.length - 1];
    if (!lastRev || Math.hypot(fd.player.x - lastRev.x, fd.player.y - lastRev.y) > 48) {
      fd.revealed.push({ x: fd.player.x, y: fd.player.y, r: 165 + bBuff.visionBonus });
    }
  }

  // 路標互動（走近自動點亮，驅散大片迷霧＋補血）
  let litCount = 0;
  for (const sp of fd.signposts) {
    if (sp.lit) { litCount++; continue; }
    if (Math.hypot(fd.player.x - sp.x, fd.player.y - sp.y) < 42) {
      sp.lit = true;
      litCount++;
      Sfx.win();
      const spEff = getEffectiveStats();
      const spHeal = 15 + spEff.buffs.signpostHeal;
      fd.revealed.push({ x: sp.x, y: sp.y, r: 280 + spEff.buffs.visionBonus });
      live.state.hp = Math.min(spEff.maxHp, live.state.hp + spHeal);
      api.updateHud();
      document.getElementById('map-signpost-badge').textContent = `🪧 路標 ${litCount}/2`;
      showMapToast(`✨ 點亮【${sp.name}】！視野擴大、HP +${spHeal}`);
      live.forestCompassTimer = 3.5 + spEff.buffs.compassSec;
      if (api.maybeTriggerRandomBadgeEvent(0.45, `點亮【${sp.name}】時`, resumeForestMap)) return;
    }
  }

  // 撿取道具
  for (const item of fd.loot) {
    if (item.taken) continue;
    if (Math.hypot(fd.player.x - item.x, fd.player.y - item.y) < 34) {
      item.taken = true;
      Sfx.coin();
      const lEff = getEffectiveStats();
      if (item.kind === 'honey') {
        live.state.honey = Math.min(6, live.state.honey + 1);
        const hAmt = 20 + lEff.buffs.honeyHeal;
        live.state.hp = Math.min(lEff.maxHp, live.state.hp + hAmt);
        showMapToast(`🍯 撿到森林蜂蜜！HP +${hAmt}、蜂蜜 +1`);
      } else if (item.kind === 'clover') {
        const cAmt = 15 + lEff.buffs.cloverHeal;
        live.state.hp = Math.min(lEff.maxHp, live.state.hp + cAmt);
        showMapToast(`🍀 發現幸運草！體力恢復 ${cAmt} HP`);
      } else {
        const gain = 2 + lEff.buffs.lootBonus;
        live.state.atk += gain;
        live.state.def += gain;
        showMapToast(`🎁 打開岔路秘寶箱！勇氣 +${gain}、智慧 +${gain}`);
      }
      api.updateHud();
      const lootChance = item.kind === 'chest' ? 0.55 : 0.25;
      const lootName = item.kind === 'chest' ? '打開岔路秘寶箱時' : '在森林採集補給時';
      if (api.maybeTriggerRandomBadgeEvent(lootChance, lootName, resumeForestMap)) return;
    }
  }

  // 更新頂部羅盤方向提示
  const target = getForestTarget(fd);
  const hintEl = document.getElementById('map-quest-hint');
  if (hintEl) {
    setTextIfChanged(hintEl, `${target.label}・${getCompassDir(fd.player.x, fd.player.y, target.x, target.y)}`);
  }

  // 抵達 NPC 觸發劇情
  if (Math.hypot(fd.player.x - fd.npc.x, fd.player.y - fd.npc.y) < 44) {
    stopForestLoop();
    Sfx.coin();
    const st = STAGES[live.state.stageIdx];
    const choiceLine = api.storyChoiceLine(live.state.stageIdx);
    api.startDialogue(choiceLine ? [...st.intro, choiceLine] : st.intro, () => api.startEncounter());
  }
}

// 森林靜態圖層（草地、小徑、野花、指示牌、樹木岩石）：每座迷宮只畫一次，之後每格直接貼上
export function buildForestStatic(fd, scale) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.ceil(FOREST_WORLD * scale);
  const g = cv.getContext('2d');
  g.scale(scale, scale);
  g.save();
  g.beginPath(); g.rect(0, 0, FOREST_WORLD, FOREST_WORLD); g.clip();
  // 1. 森林草地背景與斜向微格紋（探險風格）
  g.fillStyle = '#24523b';
  g.fillRect(0, 0, FOREST_WORLD, FOREST_WORLD);

  g.strokeStyle = 'rgba(255,255,255,0.045)';
  g.lineWidth = 1;
  const step = 48;
  for (let x = -FOREST_WORLD; x < FOREST_WORLD * 2; x += step) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + FOREST_WORLD, FOREST_WORLD);
    g.stroke();
    g.beginPath();
    g.moveTo(x, FOREST_WORLD);
    g.lineTo(x + FOREST_WORLD, 0);
    g.stroke();
  }

  // 2. 林間土黃色岔路小徑
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [a, b] of fd.trails) {
    g.strokeStyle = 'rgba(180, 145, 92, 0.42)';
    g.lineWidth = 54;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    g.strokeStyle = '#d9b982';
    g.lineWidth = 38;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }

  // 3. 野花點綴
  for (const fl of fd.flowers) {
    g.fillStyle = fl.color;
    g.beginPath();
    g.arc(fl.x, fl.y, 3, 0, Math.PI * 2);
    g.fill();
  }

  // 4. 岔路口木頭指示牌
  for (const fb of fd.forkBoards) {
    g.fillStyle = '#78350f';
    g.fillRect(fb.x - 3, fb.y, 6, 20);
    g.fillStyle = '#fef3c7';
    g.strokeStyle = '#92400e';
    g.lineWidth = 2;
    g.beginPath();
    const bx = Math.max(72, Math.min(FOREST_WORLD - 72, fb.x));
    g.roundRect(bx - 68, fb.y - 16, 136, 20, 6);
    g.fill();
    g.stroke();
    g.fillStyle = '#78350f';
    g.font = 'bold 10px "Noto Sans TC", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(fb.text, bx, fb.y - 6);
  }

  // 7. 森林樹木與岩石
  for (const ob of fd.obstacles) {
    g.save();
    g.translate(ob.x, ob.y);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath(); g.ellipse(0, ob.r * 0.55, ob.r * 0.85, ob.r * 0.42, 0, 0, Math.PI * 2); g.fill();
    if (ob.kind === 'tree') {
      g.fillStyle = '#6b3f1d';
      g.fillRect(-4, 0, 8, ob.r * 0.6);
      g.fillStyle = ob.shade > 0.5 ? '#1b4332' : '#14532d';
      g.beginPath(); g.arc(0, -4, ob.r * 0.85, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2d6a4f';
      g.beginPath(); g.arc(-4, -9, ob.r * 0.52, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = '#78716c';
      g.beginPath(); g.ellipse(0, 2, ob.r * 0.85, ob.r * 0.62, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#a8a29e';
      g.beginPath(); g.ellipse(-4, -2, ob.r * 0.48, ob.r * 0.34, 0, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  g.restore();
  return cv;
}

export function drawForest(ts) {
  const fd = live.forestData;
  if (!fd) return;
  const { w, h, dpr } = resizeCanvasToDisplay(forestCanvas);
  fCtx.save();
  fCtx.scale(dpr, dpr);

  // 鏡頭縮放：螢幕越小拉得越遠，手機上也能看到附近的岔路與路標
  const Z = Math.max(0.62, Math.min(0.9, Math.min(w, h) / 470));
  const vw = w / Z, vh = h / Z;
  const camX = Math.max(0, Math.min(FOREST_WORLD - vw, fd.player.x - vw / 2));
  const camY = Math.max(0, Math.min(FOREST_WORLD - vh, fd.player.y - vh / 2));

  // 1~4、7. 靜態森林圖層（快取）
  fCtx.fillStyle = '#24523b';
  fCtx.fillRect(0, 0, w, h);
  const stScale = Math.min(1.75, Math.ceil(Z * dpr * 4) / 4);
  if (!fd._static || fd._staticScale !== stScale) { fd._static = buildForestStatic(fd, stScale); fd._staticScale = stScale; }
  {
    const sx = Math.max(0, camX), sy = Math.max(0, camY);
    const sw = Math.min(FOREST_WORLD - sx, vw), sh = Math.min(FOREST_WORLD - sy, vh);
    fCtx.drawImage(fd._static, sx * stScale, sy * stScale, sw * stScale, sh * stScale, (sx - camX) * Z, (sy - camY) * Z, sw * Z, sh * Z);
  }

  fCtx.save();
  fCtx.scale(Z, Z);
  fCtx.translate(-camX, -camY);

  // 5. 路標（發光菱形＋火光）
  const pulse = 0.5 + 0.5 * Math.sin(ts / 260);
  for (const sp of fd.signposts) {
    fCtx.save();
    fCtx.translate(sp.x, sp.y);
    fCtx.fillStyle = sp.lit ? 'rgba(251, 191, 36, 0.28)' : 'rgba(251, 191, 36, 0.16)';
    fCtx.beginPath();
    fCtx.arc(0, 0, 26 + pulse * 7, 0, Math.PI * 2);
    fCtx.fill();

    // 菱形底座
    fCtx.fillStyle = sp.lit ? '#f59e0b' : '#fde68a';
    fCtx.strokeStyle = '#ffffff';
    fCtx.lineWidth = 2.5;
    fCtx.beginPath();
    fCtx.moveTo(0, -18); fCtx.lineTo(16, 0); fCtx.lineTo(0, 18); fCtx.lineTo(-16, 0);
    fCtx.closePath();
    fCtx.fill();
    fCtx.stroke();

    fCtx.font = '16px sans-serif';
    fCtx.textAlign = 'center';
    fCtx.textBaseline = 'middle';
    fCtx.fillText(sp.lit ? '🔥' : '🪧', 0, 1);

    fCtx.fillStyle = '#fef3c7';
    fCtx.font = 'bold 11px "Noto Sans TC", sans-serif';
    fCtx.fillText(sp.lit ? `${sp.name} ✓` : sp.name, 0, 29);
    fCtx.restore();
  }

  // 6. 補給道具
  for (const item of fd.loot) {
    if (item.taken) continue;
    fCtx.save();
    fCtx.translate(item.x, item.y + Math.sin(ts / 300 + item.x) * 3);
    fCtx.fillStyle = 'rgba(255,255,255,0.25)';
    fCtx.beginPath(); fCtx.arc(0, 0, 16, 0, Math.PI * 2); fCtx.fill();
    fCtx.font = '20px sans-serif';
    fCtx.textAlign = 'center'; fCtx.textBaseline = 'middle';
    const lootImg = artImage(item.kind === 'honey' ? '🍯' : item.kind === 'clover' ? '🍀' : '🎁', '');
    if (imgReady(lootImg)) fCtx.drawImage(lootImg, -16, -16, 32, 32);
    else fCtx.fillText(item.kind === 'honey' ? '🍯' : item.kind === 'clover' ? '🍀' : '🎁', 0, 1);
    fCtx.restore();
  }

  // 8. 任務 NPC
  fCtx.save();
  fCtx.translate(fd.npc.x, fd.npc.y);
  fCtx.fillStyle = `rgba(251, 191, 36, ${0.22 + pulse * 0.22})`;
  fCtx.beginPath(); fCtx.arc(0, 0, 30 + pulse * 6, 0, Math.PI * 2); fCtx.fill();
  fCtx.fillStyle = '#fef3c7';
  fCtx.strokeStyle = '#f59e0b';
  fCtx.lineWidth = 3;
  fCtx.beginPath(); fCtx.arc(0, 0, 21, 0, Math.PI * 2); fCtx.fill(); fCtx.stroke();
  fCtx.font = '24px sans-serif';
  fCtx.textAlign = 'center'; fCtx.textBaseline = 'middle';
  const npcImg = artImage(fd.npc.icon, fd.npc.name);
  if (imgReady(npcImg)) fCtx.drawImage(npcImg, -20, -20, 40, 40);
  else fCtx.fillText(fd.npc.icon, 0, 1);
  fCtx.font = 'bold 14px sans-serif';
  fCtx.fillText('❗', 16, -16 - pulse * 3);
  fCtx.fillStyle = '#ffffff';
  fCtx.font = 'bold 11px "Noto Sans TC", sans-serif';
  fCtx.fillText(fd.npc.name, 0, 32);
  fCtx.restore();

  // 9. 主角小狼（含綠色光環＋發光火把）
  fCtx.save();
  fCtx.translate(fd.player.x, fd.player.y);
  fCtx.strokeStyle = '#4ade80';
  fCtx.lineWidth = 2.5;
  fCtx.beginPath(); fCtx.ellipse(0, 14, 18, 8, 0, 0, Math.PI * 2); fCtx.stroke();

  const bobY = Math.sin(fd.player.bob) * 2.5;
  if (live.forestWolfImg && live.forestWolfImg.complete && live.forestWolfImg.naturalWidth > 0) {
    fCtx.save();
    fCtx.beginPath(); fCtx.arc(0, bobY, 19, 0, Math.PI * 2); fCtx.clip();
    fCtx.drawImage(live.forestWolfImg, -19, -19 + bobY, 38, 38);
    fCtx.restore();
    fCtx.strokeStyle = '#fbbf24';
    fCtx.lineWidth = 2.5;
    fCtx.beginPath(); fCtx.arc(0, bobY, 19, 0, Math.PI * 2); fCtx.stroke();
  } else {
    fCtx.fillStyle = '#fde68a';
    fCtx.beginPath(); fCtx.arc(0, bobY, 18, 0, Math.PI * 2); fCtx.fill();
    fCtx.font = '22px sans-serif'; fCtx.textAlign = 'center'; fCtx.textBaseline = 'middle';
    fCtx.fillText('🐺', 0, bobY + 1);
  }
  fCtx.restore();

  // 10. 羅盤定向金色虛線
  const target = getForestTarget(fd);
  if (live.forestCompassTimer > 0) {
    fCtx.save();
    fCtx.strokeStyle = '#fbbf24';
    fCtx.lineWidth = 3;
    fCtx.setLineDash([8, 8]);
    fCtx.lineDashOffset = -ts / 25;
    fCtx.beginPath();
    const route = mazeRoute(fd, target);
    fCtx.moveTo(fd.player.x, fd.player.y);
    route.forEach(pt => fCtx.lineTo(pt.x, pt.y));
    fCtx.stroke();
    fCtx.restore();
  }

  fCtx.restore();

  // 11. 溫和迷霧遮罩（圍繞小狼微暗邊緣，讓探索有叢林氛圍但保持明亮好辨識）
  const px = (fd.player.x - camX) * Z;
  const py = (fd.player.y - camY) * Z;
  const grad = fCtx.createRadialGradient(px, py, 95, px, py, Math.max(w, h) * 0.78);
  grad.addColorStop(0, 'rgba(12, 32, 22, 0)');
  grad.addColorStop(1, 'rgba(12, 32, 22, 0.58)');
  fCtx.fillStyle = grad;
  fCtx.fillRect(0, 0, w, h);

  // 12. 右上角迷你雷達小地圖（顯示岔路、路標與小狼位置）
  const mmSize = 72, mmX = w - mmSize - 10, mmY = 10;
  fCtx.fillStyle = 'rgba(15, 32, 23, 0.78)';
  fCtx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
  fCtx.lineWidth = 1.5;
  fCtx.beginPath(); fCtx.roundRect(mmX, mmY, mmSize, mmSize, 10); fCtx.fill(); fCtx.stroke();
  const s = mmSize / FOREST_WORLD;
  fCtx.strokeStyle = 'rgba(217, 185, 130, 0.55)';
  fCtx.lineWidth = 2;
  for (const [a, b] of fd.trails) {
    if (fd.mazeSeen && !fd.mazeSeen.has(a.k) && !fd.mazeSeen.has(b.k)) continue;
    fCtx.beginPath(); fCtx.moveTo(mmX + a.x * s, mmY + a.y * s); fCtx.lineTo(mmX + b.x * s, mmY + b.y * s); fCtx.stroke();
  }
  for (const sp of fd.signposts) {
    fCtx.fillStyle = sp.lit ? '#4ade80' : '#fbbf24';
    fCtx.beginPath(); fCtx.arc(mmX + sp.x * s, mmY + sp.y * s, 3.2, 0, Math.PI * 2); fCtx.fill();
  }
  fCtx.fillStyle = '#f43f5e';
  fCtx.beginPath(); fCtx.arc(mmX + fd.npc.x * s, mmY + fd.npc.y * s, 3.8, 0, Math.PI * 2); fCtx.fill();
  fCtx.fillStyle = '#ffffff';
  fCtx.beginPath(); fCtx.arc(mmX + fd.player.x * s, mmY + fd.player.y * s, 3.5, 0, Math.PI * 2); fCtx.fill();

  // 13. 虛擬搖桿視覺呈現
  const jx = live.forestJoy.active ? live.forestJoy.bx : 64;
  const jy = live.forestJoy.active ? live.forestJoy.by : h - 68;
  fCtx.fillStyle = 'rgba(255,255,255,0.14)';
  fCtx.strokeStyle = 'rgba(251,191,36,0.55)';
  fCtx.lineWidth = 2;
  fCtx.beginPath(); fCtx.arc(jx, jy, 34, 0, Math.PI * 2); fCtx.fill(); fCtx.stroke();
  const knobX = live.forestJoy.active ? jx + live.forestJoy.vx * 24 : jx;
  const knobY = live.forestJoy.active ? jy + live.forestJoy.vy * 24 : jy;
  fCtx.fillStyle = 'rgba(251,191,36,0.85)';
  fCtx.beginPath(); fCtx.arc(knobX, knobY, 14, 0, Math.PI * 2); fCtx.fill();

  fCtx.restore();
}

export function bindVirtualJoystick(canvas, joyObj, isActiveMode) {
  const getPos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (!isActiveMode()) return;
    const p = getPos(e);
    joyObj.active = true;
    joyObj.id = e.pointerId;
    joyObj.bx = p.x;
    joyObj.by = p.y;
    joyObj.cx = p.x;
    joyObj.cy = p.y;
    joyObj.vx = 0;
    joyObj.vy = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!joyObj.active || e.pointerId !== joyObj.id) return;
    const p = getPos(e);
    const dx = p.x - joyObj.bx;
    const dy = p.y - joyObj.by;
    const dist = Math.hypot(dx, dy);
    const maxR = 44;
    if (dist > 4) {
      const ratio = Math.min(1, dist / maxR);
      joyObj.vx = (dx / dist) * ratio;
      joyObj.vy = (dy / dist) * ratio;
    } else {
      joyObj.vx = 0;
      joyObj.vy = 0;
    }
  });
  const endJoy = (e) => {
    if (joyObj.active && e.pointerId === joyObj.id) {
      joyObj.active = false;
      joyObj.vx = 0;
      joyObj.vy = 0;
    }
  };
  canvas.addEventListener('pointerup', endJoy);
  canvas.addEventListener('pointercancel', endJoy);
}

bindVirtualJoystick(forestCanvas, live.forestJoy, () => live.mode === 'map');

document.getElementById('btn-map-compass').addEventListener('click', () => {
  if (live.mode !== 'map' || !live.forestData) return;
  Sfx.coin();
  live.forestCompassTimer = 4.5;
  const t = getForestTarget(live.forestData);
  showMapToast(`🧭 羅盤感應：${t.label} 在${getCompassDir(live.forestData.player.x, live.forestData.player.y, t.x, t.y)}！`);
});

Object.assign(api, {
  stopForestLoop,
  showMapToast,
  generateFreeForest,
  getCompassDir,
  mazeRoute,
  mazeRouteBfs,
  getForestTarget,
  setTextIfChanged,
  resizeCanvasToDisplay,
  enterForestMap,
  resumeForestMap,
  runForestLoop,
  updateForest,
  buildForestStatic,
  drawForest,
  bindVirtualJoystick,
});

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  stopForestLoop,
  showMapToast,
  generateFreeForest,
  getCompassDir,
  mazeRoute,
  mazeRouteBfs,
  getForestTarget,
  setTextIfChanged,
  resizeCanvasToDisplay,
  enterForestMap,
  resumeForestMap,
  runForestLoop,
  updateForest,
  buildForestStatic,
  drawForest,
  bindVirtualJoystick,
});
