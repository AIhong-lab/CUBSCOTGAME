// 介面：覆蓋層、小黃本、報到、證書、新手教學。
import { live } from './live.js';
import { api } from './api.js';
import { IMG } from './images.js';
import { Sfx, Speech, readQ } from './audio.js';
import { escapeHtml, shuffleQ } from './util.js';
import { art, topicArt } from './art.js';
import { PROGRESS_ITEMS, RANK_DEFS } from '../data/progress.js';
import { STAGES } from '../data/story.js';
import { TALENTS } from '../data/talents.js';
import { bagModal, battlePanel, mapPanel, minigamePanel, ovArcadeBtn, ovBtn, ovChapter, ovIcon, ovNewBtn, ovStoryBtn, ovSub, ovTitle, overlay, quizPanel, rpgDialogue, sceneCard, storyModal } from './dom.js';
import { getBadgeBuffs } from './stats.js';

// 任何蓋在遊戲上的視窗打開時，暫停森林與路標遠征（敵人不會在背景攻擊）
export const BLOCKING_MODALS = ['bag-modal', 'arcade-modal', 'tutorial-modal', 'story-modal', 'cert-modal', 'badge-trial-modal', 'setup-modal'];
// 技能章試煉、報到、新手教學這些「最上層」視窗開著時，不讓頂部按鈕把別的視窗開在它後面
export function topModalOpen() {
  return ['badge-trial-modal', 'setup-modal', 'tutorial-modal'].some(id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); });
}
export function uiBlocking() {
  return BLOCKING_MODALS.some(id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); });
}
// 關閉小黃本後要接續的流程（例如技能章奇遇結束後回到森林／進程提醒）
live.afterBagClose = null;
// 關掉視窗後如果畫面上什麼都沒有（例如破關後去小黃本核章、直接按關閉），
// 就接著出發目前這一篇；進程還沒核完時會顯示「需要先核章」的提示，不會空白
export function ensureSceneVisible() {
  const panels = [mapPanel, battlePanel, quizPanel, minigamePanel, sceneCard, rpgDialogue];
  if (panels.some(el => !el.classList.contains('hidden')) || !overlay.classList.contains('hidden') || uiBlocking() || topModalOpen()) return;
  if (!live.state.tutorialDone || live.state.cleared.every(Boolean)) { live.mode = 'title'; api.showTitleScreen(); return; }
  api.startChapter(live.state.stageIdx);
}

export function resumeIfFrozen() {
  // 森林迴圈被停掉、但畫面還停在地圖 → 接回原本那座森林
  if (live.mode === 'map' && live.forestData && !live.forestRaf && live.forestData.idx === live.state.stageIdx && !live.state.cleared[live.state.stageIdx]) api.runForestLoop();
}

export function stageTop() {
  const sa = document.getElementById('stage-area');
  if (sa) sa.scrollTop = 0;
}

export function hideAllPanels() {
  api.stopForestLoop();
  api.stopMiniGame();
  mapPanel.classList.add('hidden');
  mapPanel.classList.remove('flex');
  sceneCard.classList.add('hidden');
  battlePanel.classList.add('hidden');
  battlePanel.classList.remove('flex');
  quizPanel.classList.add('hidden');
  quizPanel.classList.remove('flex');
  minigamePanel.classList.add('hidden');
  minigamePanel.classList.remove('flex');
  rpgDialogue.classList.add('hidden');
}

export const HERO_IMG = IMG.hero;
export const CAMPFIRE_IMG = IMG.campfire;

export function showOverlay(icon, chapter, title, sub, btnText, nextAction) {
  stageTop();
  hideAllPanels();
  const heroEl = document.getElementById('ov-hero-img');
  if (live.mode === 'title') {
    heroEl.src = HERO_IMG;
    heroEl.className = 'w-full max-w-[300px] h-auto rounded-2xl border-2 border-amber-300/70 shadow-lg mb-3 object-cover';
    heroEl.classList.remove('hidden');
    ovIcon.classList.add('hidden');
  } else if (live.mode === 'victory') {
    heroEl.src = CAMPFIRE_IMG;
    heroEl.className = 'w-36 h-36 rounded-2xl border-2 border-amber-300 shadow-lg mb-3 object-cover';
    heroEl.classList.remove('hidden');
    ovIcon.classList.add('hidden');
  } else {
    heroEl.classList.add('hidden');
    ovIcon.classList.remove('hidden');
  }
  ovIcon.textContent = icon;
  if (chapter) {
    ovChapter.textContent = chapter;
    ovChapter.classList.remove('hidden');
  } else {
    ovChapter.classList.add('hidden');
  }
  ovTitle.textContent = title;
  ovSub.textContent = sub;
  ovBtn.textContent = btnText;
  if (live.mode !== 'title') ovNewBtn.classList.add('hidden');
  if (live.mode !== 'victory') ovStoryBtn.classList.add('hidden');
  if (live.mode === 'title' || live.mode === 'victory') ovArcadeBtn.classList.remove('hidden');
  else ovArcadeBtn.classList.add('hidden');
  overlay.classList.remove('hidden');
  ovBtn.onclick = nextAction;
}

// =========================================================================
// 6. 背包與完整故事書彈窗
// =========================================================================
live.activeBagTab = 'progress';
live.selectedTreeBadgeId = null;

export function renderBagTab() {
  setTimeout(() => renderBagNext(false), 0);
  if (!Array.isArray(live.state.completedProgress)) live.state.completedProgress = [];
  if (!Array.isArray(live.state.unlockedBadges)) live.state.unlockedBadges = [];
  const list = document.getElementById('bag-list');
  const tabs = [
    ['tab-progress', 'progress'],
    ['tab-talent', 'talent'],
    ['tab-items', 'items']
  ];
  tabs.forEach(([id, key]) => {
    const el = document.getElementById(id);
    const on = live.activeBagTab === key;
    el.className = on
      ? 'py-2 rounded-xl bg-amber-500 text-emerald-950 font-black text-xs'
      : 'py-2 rounded-xl bg-white/10 hover:bg-white/15 text-emerald-100 font-bold text-xs';
  });

  if (live.activeBagTab === 'progress') {
    const doneTotal = live.state.completedProgress.length;
    const curRank = api.getCurrentEarnedRank();
    const nextGate = api.checkChapterGate(live.state.stageIdx);
    let out = `
      <div class="p-3 rounded-xl bg-amber-500/20 border border-amber-300/50 space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="font-black text-sm text-amber-300">📘 幼童軍 5 級進程（目前：${curRank}）</div>
            <div class="text-[11px] text-emerald-100 mt-0.5">一次專心過一級：剛入團（第 1～2 篇）→ 羚羊（Lv.4＋第 3 篇）→ 狼（Lv.10＋第 5 篇）→ 鹿（Lv.20＋第 8 篇）→ 豹（Lv.30＋第 11 篇）</div>
          </div>
          <div class="text-right shrink-0">
            <div class="font-black text-base text-amber-300">${doneTotal}/${PROGRESS_ITEMS.length}</div>
            <div class="text-[10px] font-bold text-emerald-200">Lv.${live.state.level}</div>
          </div>
        </div>
        ${(live.state.pendingProgressCount || 0) > 0 ? `<div class="px-2.5 py-1.5 rounded-lg bg-emerald-500/25 border border-emerald-300/50 text-[11px] font-black text-emerald-200">⬆️ 你剛剛升級了！請點下方「⚡ 挑戰核章」完成本級進程（剩餘提醒 ${live.state.pendingProgressCount} 次）</div>` : ''}
        ${!nextGate.ok ? `<div class="px-2.5 py-1.5 rounded-lg bg-rose-500/25 border border-rose-300/50 text-[11px] font-black text-rose-200">🔒 第 ${live.state.stageIdx + 1} 篇故事線鎖定中：需完成【${nextGate.gate.reqRank}】全部進程並達 Lv.${nextGate.gate.minLv}</div>` : ''}
      </div>
    `;
    RANK_DEFS.forEach(rd => {
      const rk = rd.rank;
      const items = PROGRESS_ITEMS.filter(p => p.rank === rk);
      const done = items.filter(p => live.state.completedProgress.includes(p.id)).length;
      const access = api.canAttemptRank(rk);
      const allDone = done === items.length;
      out += `
        <div class="p-3 rounded-2xl ${access.ok || allDone ? 'bg-white/8 border border-white/15' : 'bg-black/35 border border-white/10 opacity-75'} space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="font-black text-sm text-amber-200">${rd.badge} ${rk}</span>
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-emerald-100">${rd.desc}</span>
            </div>
            <span class="text-xs font-black px-2 py-0.5 rounded-full shrink-0 ${allDone ? 'bg-emerald-500 text-emerald-950' : access.ok ? 'bg-amber-400/25 text-amber-200' : 'bg-white/10 text-white/60'}">${done}/${items.length}${allDone ? ' ✓' : ''}</span>
          </div>
          ${!access.ok && !allDone ? `<div class="text-[11px] font-bold text-rose-300">🔒 尚未解鎖：${access.reason}（可先升級或完成前一級進程）</div>` : ''}
          <div class="space-y-1.5">
            ${items.map(it => {
              const ok = live.state.completedProgress.includes(it.id);
              return `
                <div class="flex items-center justify-between gap-2 p-2 rounded-xl ${ok ? 'bg-emerald-500/20 border border-emerald-400/40' : 'bg-black/25 border border-white/10'}">
                  <div class="text-xs font-bold ${ok ? 'text-emerald-200' : 'text-white/90'}">${ok ? '✅' : access.ok ? '⬜' : '🔒'} ${it.title}</div>
                  ${ok
                    ? '<span class="text-[10px] font-black text-emerald-300 shrink-0">已核章</span>'
                    : access.ok
                      ? `<button data-pcheck="${it.id}" type="button" class="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 active:scale-95 text-emerald-950 font-black text-[11px]">⚡ 挑戰核章</button>`
                      : '<span class="text-[10px] font-bold text-white/45 shrink-0">未解鎖</span>'
                  }
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    });
    list.innerHTML = out;
    list.querySelectorAll('[data-pcheck]').forEach(btn => {
      btn.addEventListener('click', () => startProgressChallenge(btn.getAttribute('data-pcheck')));
    });
  } else if (live.activeBagTab === 'talent') {
    const tObj = TALENTS[live.state.talent] || TALENTS.service;
    const unlocked = live.state.unlockedBadges;
    const sp = typeof live.state.skillPoints === 'number' ? live.state.skillPoints : 0;
    const trackUnlocked = tObj.badges.filter(b => unlocked.includes(b.name)).length;
    if (!live.selectedTreeBadgeId || !tObj.badges.some(b => b.id === live.selectedTreeBadgeId)) {
      live.selectedTreeBadgeId = tObj.badges[0].id;
    }

    const isUnlockedById = (bid) => {
      const found = tObj.badges.find(x => x.id === bid);
      return found ? unlocked.includes(found.name) : false;
    };
    const isReqMet = (b) => b.req.length === 0 || b.req.some(rid => isUnlockedById(rid));

    // 計算 SVG 連線座標 (3 欄 x 4 層)
    const colX = [17, 50, 83];
    const tierY = [12, 37, 63, 88];
    let svgLines = '';
    tObj.badges.forEach(b => {
      const bx = colX[b.col], by = tierY[b.tier - 1];
      const bHas = unlocked.includes(b.name);
      b.req.forEach(rid => {
        const parent = tObj.badges.find(x => x.id === rid);
        if (!parent) return;
        const px = colX[parent.col], py = tierY[parent.tier - 1];
        const pHas = unlocked.includes(parent.name);
        const lit = pHas && bHas;
        const ready = pHas && !bHas;
        const stroke = lit ? '#fbbf24' : ready ? '#34d399' : 'rgba(255,255,255,0.22)';
        const sw = lit ? 3.2 : ready ? 2.4 : 1.8;
        const dash = lit ? '' : ready ? 'stroke-dasharray="4 3"' : 'stroke-dasharray="2 3"';
        svgLines += `<line x1="${px}%" y1="${py}%" x2="${bx}%" y2="${by}%" stroke="${stroke}" stroke-width="${sw}" ${dash} stroke-linecap="round" />`;
      });
    });

    // 整理目前已啟動的技能樹總加成標籤
    const bSum = getBadgeBuffs();
    const activeTags = [];
    if (bSum.atk) activeTags.push(`⚔️ 攻擊+${bSum.atk}`);
    if (bSum.def) activeTags.push(`🛡️ 防禦+${bSum.def}`);
    if (bSum.maxHp) activeTags.push(`❤️ HP+${bSum.maxHp}`);
    if (bSum.starfireDmg) activeTags.push(`🔥 火把傷+${bSum.starfireDmg}`);
    if (bSum.atkRatePct) activeTags.push(`⚡ 射速+${Math.round(bSum.atkRatePct * 100)}%`);
    if (bSum.moveSpeedPct) activeTags.push(`👟 移速+${Math.round(bSum.moveSpeedPct * 100)}%`);
    if (bSum.cdRedPct) activeTags.push(`⏱️ 冷卻-${Math.round(bSum.cdRedPct * 100)}%`);
    if (bSum.critChance) activeTags.push(`💥 暴擊+${Math.round(bSum.critChance * 100)}%`);
    if (bSum.visionBonus) activeTags.push(`👁️ 視野+${bSum.visionBonus}`);
    if (bSum.healBonus || bSum.honeyHeal) activeTags.push(`🩹 回復強化`);
    if (bSum.ropeDmg || bSum.ropeFreeze) activeTags.push(`🪢 繩結強化`);
    if (bSum.skillMult) activeTags.push(`🐾 大招+${Math.round(bSum.skillMult * 100)}%`);
    if (bSum.xpMagnet) activeTags.push(`🧲 磁鐵+${bSum.xpMagnet}`);

    const sel = tObj.badges.find(b => b.id === live.selectedTreeBadgeId) || tObj.badges[0];
    const selHas = unlocked.includes(sel.name);
    const selCan = !selHas && isReqMet(sel);
    const reqNames = sel.req.map(rid => (tObj.badges.find(x => x.id === rid) || {}).name || '').filter(Boolean);

    const tierLabels = ['T1 入門根基', 'T2 雙線分支', 'T3 進階專精', 'T4 終極大師'];
    let rowsHtml = '';
    for (let t = 1; t <= 4; t++) {
      let cells = '';
      for (let c = 0; c < 3; c++) {
        const node = tObj.badges.find(b => b.tier === t && b.col === c);
        if (!node) {
          cells += `<div></div>`;
          continue;
        }
        const has = unlocked.includes(node.name);
        const can = !has && isReqMet(node);
        const isSel = node.id === sel.id;
        const ring = isSel ? 'ring-2 ring-white scale-105' : '';
        const cardCls = has
          ? 'bg-[#3b3212] border-amber-300 text-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.35)]'
          : can
            ? 'bg-[#14432c] border-emerald-300 text-emerald-100 animate-pulse'
            : 'bg-[#0f1f17] border-white/15 text-white/50';
        cells += `
          <button data-tree-node="${node.id}" type="button" class="relative z-10 flex flex-col items-center justify-center p-1.5 rounded-2xl border-2 transition ${cardCls} ${ring}">
            <span class="text-xl leading-none">${node.icon}</span>
            <span class="text-[10px] font-black mt-1 leading-tight text-center line-clamp-1">${node.name.replace('技能章', '')}</span>
            <span class="text-[9px] font-bold mt-0.5 ${has ? 'text-amber-300' : can ? 'text-emerald-300' : 'text-white/40'}">${has ? '✅ 已升級' : can ? '🎲 隨機觸發' : '🔒 未解鎖'}</span>
          </button>
        `;
      }
      rowsHtml += `<div class="grid grid-cols-3 gap-2 items-center relative z-10" title="${tierLabels[t - 1]}">${cells}</div>`;
    }

    list.innerHTML = `
      <div class="p-3 rounded-2xl bg-emerald-500/20 border-2 border-emerald-300/60 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div class="font-black text-sm text-amber-300">${tObj.icon} ${tObj.name}・${tObj.trackName}</div>
          <span class="text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-400 text-emerald-950 shrink-0">${trackUnlocked} / ${tObj.badges.length} 章</span>
        </div>
        <div class="text-[11px] text-emerald-100">天賦特性：${tObj.perkDesc}（本樹已點亮 ${trackUnlocked}/${tObj.badges.length} 章）</div>
        <div class="text-[10px] font-bold text-emerald-200/80">🔒 天賦在報到時就決定了，整趟冒險都走這條技能樹；想換天賦要從第 1 篇重新開始。</div>
        ${activeTags.length ? `<div class="flex flex-wrap gap-1 pt-0.5">${activeTags.map(tg => `<span class="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[10px] font-bold text-amber-200">${tg}</span>`).join('')}</div>` : `<div class="text-[10px] text-emerald-200/80">✨ 探索森林、點亮路標、開寶箱或破關升級時，會隨機觸發下方技能章的升級考驗！</div>`}
      </div>

      <div class="relative p-3 rounded-2xl bg-[#0a1911] border border-white/15 space-y-3 overflow-hidden">
        <svg class="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">${svgLines}</svg>
        ${rowsHtml}
      </div>

      <div class="p-3.5 rounded-2xl bg-[#163626] border-2 border-amber-300/70 space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="text-3xl shrink-0">${sel.icon}</span>
            <div>
              <div class="font-black text-sm text-amber-300">${sel.name} <span class="text-[10px] px-1.5 py-0.5 rounded bg-white/15 text-emerald-100">Tier ${sel.tier}</span></div>
              <div class="text-[11px] text-emerald-100/90 mt-0.5">${sel.desc}</div>
            </div>
          </div>
        </div>
        <div class="px-2.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-300/40 text-xs font-black text-amber-200">
          ⚡ 專屬技能加成：${sel.boostLabel}
        </div>
        ${selHas
          ? `<div class="w-full py-2 rounded-xl bg-emerald-500/25 border border-emerald-400/50 text-center text-xs font-black text-emerald-200">✅ 已通過雙關考驗並升級・加成持續生效中</div>`
          : selCan
            ? `<div class="w-full py-2.5 px-3 rounded-xl bg-emerald-500/20 border border-emerald-300/50 text-center text-xs font-black text-emerald-200">🎲 已進入隨機奇遇池！在森林探索、點亮路標、開寶箱或破關升級時將隨機觸發考驗</div>`
            : `<div class="w-full py-2 rounded-xl bg-black/30 text-center text-[11px] font-bold text-white/70">🔒 需先升級前置技能章：${reqNames.join(' 或 ')}</div>`
        }
      </div>
    `;

    list.querySelectorAll('[data-tree-node]').forEach(btn => {
      btn.addEventListener('click', () => {
        live.selectedTreeBadgeId = btn.getAttribute('data-tree-node');
        Sfx.blip();
        renderBagTab();
      });
    });

  } else {
    list.innerHTML = live.state.bag.map(item => `
      <div class="p-3.5 rounded-xl bg-white/10 border border-white/15 flex items-center gap-3">
        <span class="text-3xl shrink-0">${item.icon}</span>
        <div>
          <div class="font-black text-sm text-amber-300">${item.name}</div>
          <div class="text-xs text-emerald-100/90 mt-0.5">${item.desc}</div>
        </div>
      </div>
    `).join('') + `
      <div class="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200">
        目前剩餘森林蜂蜜：<strong>${live.state.honey} 罐</strong>（戰鬥中可點「蜂蜜補血」）
      </div>
      <button id="btn-toggle-easy" type="button" class="w-full p-3.5 rounded-xl ${live.state.easy ? 'bg-sky-500/25 border-sky-300' : 'bg-white/10 border-white/20'} border-2 text-left">
        <div class="font-black text-sm text-sky-200">${live.state.easy ? '🐣 目前：低年級模式（會唸給你聽・大字・2 選 1）' : '🐺 目前：中高年級模式（標準難度）'}</div>
        <div class="text-xs text-emerald-100/90 mt-0.5">點一下切換成${live.state.easy ? '中高年級模式' : '低年級模式'}，已經得到的進度都會保留</div>
      </button>
    `;
    document.getElementById('btn-toggle-easy').addEventListener('click', () => {
      live.state.easy = !live.state.easy;
      api.saveProgress();
      api.updateHud();
      Sfx.coin();
      renderBagTab();
      if (live.state.easy) Speech.say('已切換成低年級模式，我會把題目和故事唸給你聽喔！');
    });
  }
}

// 小黃本底部的「下一步」：不管捲到哪裡都看得到接下來要做什麼
export function renderBagNext(flash = false) {
  const box = document.getElementById('bag-next');
  const inGame = live.state.tutorialDone && !live.state.cleared.every(Boolean);
  box.classList.toggle('hidden', !inGame);
  if (!inGame) return;
  const idx = live.state.stageIdx;
  const g = api.checkChapterGate(idx);
  const chapterName = (STAGES[idx].chapter.split('｜')[1] || '').replace(/（.*）/, '');
  const inForest = live.mode === 'map' && live.forestData && live.forestData.idx === idx && !live.state.cleared[idx];
  // 小黃本是在挑戰或劇情進行中打開的 → 下一步就是關掉小黃本回去
  const inChallenge = (['battle', 'quiz', 'minigame'].includes(live.mode) && !live.state.cleared[idx]) || (live.mode === 'dialogue' && !rpgDialogue.classList.contains('hidden'));
  const nextItem = (rk) => PROGRESS_ITEMS.find(it => it.rank === rk && !live.state.completedProgress.includes(it.id));
  const btnCls = `w-full py-3 rounded-2xl font-black text-sm shadow-lg active:scale-95 ${flash ? 'ring-4 ring-amber-300 animate-pulse' : ''}`;
  let html = '';
  if (g.ok) {
    const label = inForest ? `🌲 下一步：回到森林，繼續第 ${idx + 1} 篇` : inChallenge ? (live.mode === 'dialogue' ? '📖 下一步：回到故事' : `⚔️ 下一步：回到第 ${idx + 1} 篇的挑戰`) : `🚀 下一步：出發第 ${idx + 1} 篇《${chapterName}》`;
    html = `<button id="bag-next-go" type="button" class="${btnCls} bg-emerald-500 hover:bg-emerald-400 text-emerald-950">${label}</button>`;
  } else {
    const rk = g.gate.reqRank;
    const item = nextItem(rk);
    const access = api.canAttemptRank(rk);
    if (!g.rankOk && item && access.ok) {
      html = `<div class="text-[11px] font-black text-amber-200 mb-1.5">🔒 第 ${idx + 1} 篇要先完成【${rk}】進程（${g.doneCnt}/${g.totalCnt}）</div>
        <button id="bag-next-check" data-id="${item.id}" type="button" class="${btnCls} bg-amber-500 hover:bg-amber-400 text-emerald-950">⚡ 下一步：挑戰「${item.title}」</button>`;
    } else if (!g.rankOk && item) {
      html = `<div class="text-[11px] font-black text-amber-200 mb-1.5">🔒 第 ${idx + 1} 篇要先完成【${rk}】進程，但${access.reason}</div>
        <button id="bag-next-arcade" type="button" class="${btnCls} bg-sky-500 hover:bg-sky-400 text-white">🎮 下一步：去團康鍛鍊升級（每次 +1 Lv）</button>`;
    } else {
      html = `<div class="text-[11px] font-black text-amber-200 mb-1.5">🔒 第 ${idx + 1} 篇需要升到 Lv.${g.gate.minLv}（目前 Lv.${live.state.level}）</div>
        <button id="bag-next-arcade" type="button" class="${btnCls} bg-sky-500 hover:bg-sky-400 text-white">🎮 下一步：去團康鍛鍊升級（每次 +1 Lv）</button>`;
    }
  }
  box.innerHTML = html;
  const go = document.getElementById('bag-next-go');
  if (go) go.onclick = () => {
    if (inForest || inChallenge) { document.getElementById('btn-close-bag').click(); return; }
    bagModal.classList.add('hidden');
    bagModal.classList.remove('flex');
    live.afterBagClose = null;
    Speech.stop();
    api.startChapter(idx);
  };
  const chk = document.getElementById('bag-next-check');
  if (chk) chk.onclick = () => { live.activeBagTab = 'progress'; renderBagTab(); startProgressChallenge(chk.dataset.id); };
  const arc = document.getElementById('bag-next-arcade');
  if (arc) arc.onclick = () => { bagModal.classList.add('hidden'); bagModal.classList.remove('flex'); live.afterBagClose = null; api.openArcadeModal(); };
  if (flash) setTimeout(() => { const b = box.querySelector('button'); if (b) b.classList.remove('animate-pulse'); }, 2600);
}

export function startProgressChallenge(itemId) {
  const raw = PROGRESS_ITEMS.find(p => p.id === itemId);
  if (!raw) return;
  const item = shuffleQ(raw);
  Sfx.blip();
  const box = document.getElementById('prog-challenge-box');
  document.getElementById('pc-tag').textContent = `📘 ${item.rank}核章：${item.title}`;
  document.getElementById('pc-q').textContent = item.q;
  document.getElementById('pc-art').innerHTML = topicArt(`${item.q}｜${item.title}`, 'w-full h-full', /進程|獸章|級別/.test(item.title) ? item.title : '');
  Speech.say(readQ(item.q, item.opts));
  const fb = document.getElementById('pc-fb');
  fb.textContent = '';
  const opts = document.getElementById('pc-opts');
  opts.innerHTML = item.opts.map((o, i) => `
    <button data-pco="${i}" type="button" class="w-full text-left px-3 py-2 rounded-xl bg-white/10 hover:bg-amber-400/30 border border-white/20 text-xs font-bold text-white">
      ${['A', 'B', 'C'][i]}. ${o}
    </button>
  `).join('');
  opts.querySelectorAll('[data-pco]').forEach(btn => {
    btn.addEventListener('click', () => {
      const pick = parseInt(btn.getAttribute('data-pco'), 10);
      if (pick === item.ans) {
        Sfx.win();
        const gateWasOk = api.checkChapterGate(live.state.stageIdx).ok;
        const rankWasDone = api.isRankCompleted(item.rank);
        if (!live.state.completedProgress.includes(item.id)) {
          live.state.completedProgress.push(item.id);
          if ((live.state.pendingProgressCount || 0) > 0) live.state.pendingProgressCount--;
        }
        const rankJustDone = !rankWasDone && api.isRankCompleted(item.rank);
        const gateJustOpened = !gateWasOk && api.checkChapterGate(live.state.stageIdx).ok;
        const bonusSp = api.syncProgressSkillPoints();
        api.saveProgress();
        api.updateHud();
        fb.className = 'text-xs font-black text-emerald-300 min-h-[16px]';
        let cheer = `✅ 核章成功！【${item.rank}・${item.title}】已達成！`;
        if (rankJustDone) cheer = `🎉 恭喜！【${item.rank}】${PROGRESS_ITEMS.filter(x => x.rank === item.rank).length} 項全部核章，晉升${item.rank === '剛入團' ? '正式入團' : item.rank + '小狼'}！`;
        if (gateJustOpened) cheer += ` 🔓 第 ${live.state.stageIdx + 1} 篇解鎖了，按下方「下一步」出發！`;
        else if (!rankJustDone) cheer += ' 看看下方的「下一步」。';
        fb.textContent = cheer;
        Speech.say(cheer);
        renderBagTab();
        setTimeout(() => renderBagNext(true), 10);
        setTimeout(() => {
          box.classList.add('hidden');
          renderBagTab();
          setTimeout(() => renderBagNext(rankJustDone || gateJustOpened), 10);
        }, rankJustDone || gateJustOpened ? 2600 : 1200);
      } else {
        Sfx.hit();
        fb.className = 'text-xs font-black text-rose-300 min-h-[16px]';
        fb.textContent = '❌ 再想一下喔，正確觀念才過關！（選項會重新排列）';
        opts.querySelectorAll('[data-pco]').forEach(b => { b.disabled = true; });
        setTimeout(() => {
          if (box.classList.contains('hidden')) return;
          startProgressChallenge(itemId);
          document.getElementById('pc-fb').className = 'text-xs font-black text-rose-300 min-h-[16px]';
          document.getElementById('pc-fb').textContent = '再試一次，看清楚每個選項喔！';
        }, 1200);
      }
    });
  });
  box.classList.remove('hidden');
}

export function openBagModal() {
  if (topModalOpen()) return;
  stageTop();
  Sfx.blip();
  document.getElementById('prog-challenge-box').classList.add('hidden');
  renderBagTab();
  bagModal.classList.remove('hidden');
  bagModal.classList.add('flex');
}

export function openFullStory() {
  stageTop();
  Sfx.blip();
  const box = document.getElementById('story-content');
  box.innerHTML = STAGES.map((st) => {
    const lines = [...st.intro, ...st.outro]
      .map(l => `<p class="text-base text-gray-800 leading-relaxed"><span class="font-bold text-emerald-900"><span class="inline-block w-7 h-7 align-middle">${art(l.av, l.sp, 'w-7 h-7')}</span> ${l.sp}：</span>${l.txt}</p>`)
      .join('');
    return `
      <article class="p-4 rounded-2xl bg-white border-2 border-emerald-900/15 shadow-sm space-y-2">
        <div class="flex items-center gap-2 border-b border-amber-200 pb-2">
          <span class="text-2xl">${st.emoji}</span>
          <h3 class="font-black text-base text-emerald-950">${st.chapter}</h3>
        </div>
        <div class="space-y-1.5">${lines}</div>
      </article>
    `;
  }).join('');
  storyModal.classList.remove('hidden');
  storyModal.classList.add('flex');
}

live.selectedSquad = '棕小隊';
live.selectedTalent = 'service';
live.selectedEasy = false;
export function paintGradeOpts() {
  document.querySelectorAll('.grade-opt').forEach(b => {
    const active = (b.getAttribute('data-grade') === 'easy') === live.selectedEasy;
    b.classList.toggle('border-amber-400', active);
    b.classList.toggle('bg-amber-500/25', active);
    b.classList.toggle('border-white/20', !active);
    b.classList.toggle('bg-white/10', !active);
  });
}
document.querySelectorAll('.grade-opt').forEach(btn => btn.addEventListener('click', () => {
  live.selectedEasy = btn.getAttribute('data-grade') === 'easy';
  document.getElementById('grade-warn').classList.add('hidden');
  if (typeof api.syncAudioToggles === 'function') api.syncAudioToggles();
  if (live.selectedEasy) Speech.say('你選了語音輕鬆版，我會把故事和題目唸給你聽喔！', true);
  Sfx.blip();
  paintGradeOpts();
}));
export function openSetupModal(onConfirm) {
  stageTop();
  Sfx.blip();
  const modal = document.getElementById('setup-modal');
  const nameInput = document.getElementById('setup-name');
  nameInput.value = live.state.playerName === '毛克利' ? '' : live.state.playerName;
  live.selectedSquad = live.state.squad || '棕小隊';
  live.selectedTalent = live.state.talent || 'service';
  live.selectedEasy = null; // 新冒險一定要自己選版本，不預設
  if (typeof api.syncAudioToggles === 'function') api.syncAudioToggles();
  document.getElementById('grade-warn').classList.add('hidden');
  paintGradeOpts();
  document.querySelectorAll('.squad-opt').forEach(b => {
    const active = b.getAttribute('data-squad') === live.selectedSquad;
    b.classList.toggle('border-amber-400', active);
    b.classList.toggle('bg-amber-500/25', active);
    b.classList.toggle('border-white/20', !active);
    b.classList.toggle('bg-white/10', !active);
  });
  document.querySelectorAll('.talent-opt').forEach(b => {
    const active = b.getAttribute('data-talent') === live.selectedTalent;
    b.classList.toggle('border-emerald-400', active);
    b.classList.toggle('bg-emerald-500/25', active);
    b.classList.toggle('border-white/20', !active);
    b.classList.toggle('bg-white/10', !active);
  });
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.getElementById('btn-setup-start').onclick = () => {
    if (live.selectedEasy === null) {
      const warn = document.getElementById('grade-warn');
      warn.classList.remove('hidden');
      warn.scrollIntoView({ block: 'center', behavior: 'smooth' });
      Sfx.hit();
      Speech.say('請先選一個版本。不會讀字的小狼，請選語音輕鬆版。', true);
      return;
    }
    const nm = nameInput.value.trim() || '毛克利';
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    onConfirm(nm, live.selectedSquad, live.selectedTalent);
  };
}

export function openCertModal() {
  stageTop();
  Sfx.win();
  const modal = document.getElementById('cert-modal');
  const cv = document.getElementById('cert-canvas');
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;

  // 羊皮紙與金色雙框
  ctx.fillStyle = '#fdfbf5';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#1b4332';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  // 頂部標題
  ctx.fillStyle = '#1b4332';
  ctx.font = '900 22px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚜️ 幼童軍《叢林奇談》探險榮譽證書 ⚜️', W / 2, 82);

  ctx.fillStyle = '#b45309';
  ctx.font = 'bold 15px "Noto Sans TC", sans-serif';
  ctx.fillText('SEONEE WOLF PACK · CUB SCOUT CERTIFICATE', W / 2, 112);

  // 小狼姓名與小隊
  ctx.fillStyle = '#111827';
  ctx.font = '900 42px "Noto Sans TC", sans-serif';
  ctx.fillText(`${live.state.playerName || '毛克利'}`, W / 2, 185);

  const clearedCount = live.state.cleared.filter(Boolean).length;
  const progCount = Array.isArray(live.state.completedProgress) ? live.state.completedProgress.length : 0;
  const tObj = TALENTS[live.state.talent] || TALENTS.service;
  const badgeCount = Array.isArray(live.state.unlockedBadges) ? live.state.unlockedBadges.length : 0;
  ctx.fillStyle = '#065f46';
  ctx.font = 'bold 19px "Noto Sans TC", sans-serif';
  ctx.fillText(`${live.state.squad || '棕小隊'} ｜ ${tObj.icon}${tObj.name}（${tObj.trackName}）`, W / 2, 232);

  // 認證內文
  ctx.fillStyle = '#374151';
  ctx.font = '600 17px "Noto Sans TC", sans-serif';
  ctx.fillText(`進程檢核達成：${progCount} / ${PROGRESS_ITEMS.length} 項　｜　《叢林奇談》通關：${clearedCount} / 12 篇`, W / 2, 280);
  // TODO(團長確認)：證書內文沿用幼童軍銘言「竭盡所能」，尚未核對，文字暫不修改。
  ctx.fillText(`已解鎖 ${badgeCount} 枚${tObj.trackName.replace('路線', '')}，展現「竭盡所能 (Do Your Best)」精神！`, W / 2, 312);

  // 徽章列
  const icons = live.state.bag.slice(0, 10).map(b => b.icon).join('  ');
  ctx.font = '28px sans-serif';
  ctx.fillText(icons || '🐺 🐾 🦌', W / 2, 372);

  // 簽章與日期
  const today = new Date().toLocaleDateString('zh-TW');
  ctx.fillStyle = '#6b7280';
  ctx.font = 'bold 15px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`核發日期：${today}`, 64, 444);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#92400e';
  ctx.fillText('西奧尼狼群・老狼王 阿克拉 認證 🐾', W - 64, 444);

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

// =========================================================================
// 6B. 新手互動教學系統（一開始自動引導，亦可隨時重播）
// =========================================================================
live.tutStep = 0;
live.tutOnFinish = null;

export function getTutorialSteps() {
  const tObj = TALENTS[live.state.talent] || TALENTS.service;
  return [
    {
      badge: '步驟 1 / 5・自由探索',
      icon: '🕹️',
      title: '滑動搖桿，自由穿梭森林岔路！',
      desc: `森林變成了樹籬迷宮！在畫面按住拖曳「虛擬搖桿」（或用鍵盤 WASD / 方向鍵）360° 自由走動，找出通往任務角色的路。越後面的篇章迷宮越大${live.state.easy ? '（5×5 → 6×6 → 7×7）' : '（7×7 → 8×8 → 9×9）'}！`,
      tips: [
        '🪧 靠近「林間路標／古樹路標」自動點亮，驅散大片迷霧並補血！',
        '🧭 迷路時點右下角「定向指引」，金色導引線會幫你帶路！',
        '🎁 岔路盡頭藏著森林蜂蜜與秘寶箱，記得去探索！'
      ]
    },
    {
      badge: '步驟 2 / 5・天賦與技能章樹',
      icon: '🌳',
      title: `你的【${tObj.icon} ${tObj.name}】決定技能樹走向！`,
      desc: `你的天賦決定「${tObj.trackName}」的成長方向！技能章不能一開始就選，而是在探索路標、開寶箱或破關升級時「隨機觸發奇遇考驗」！`,
      tips: [
        '🎲 冒險途中隨機觸發技能章奇遇 → 通過「實作闖關＋2 題專屬問答」就能正式升級！',
        '⚡ 全部 26 枚技能章各自加強不同能力（移速、視野、火把傷害、暴擊、繩結束縛、冷卻等）！',
        '🌳 隨時可在「🎖️ 榮譽帶 → 🌳 技能章樹」查看你的成長分支與已啟動加成！'
      ]
    },
    {
      badge: '步驟 3 / 5・升級與 5 級進程關卡',
      icon: '📘',
      title: '每次升級完成 1 項進程，解鎖完整故事！',
      desc: '進程依等級與故事線分階段開放：剛入團（第 1～2 篇）→ 羚羊 Lv.4＋第 3 篇 → 狼 Lv.10＋第 5 篇 → 鹿 Lv.20＋第 8 篇 → 豹 Lv.30＋第 11 篇！一次只能專心過一級。',
      tips: [
        '🔒 如果一直沒通過目前進程，雖然還能繼續升級，但級別會停在原地、無法解鎖下一段主線故事！',
        '⚡ 破關或鍛鍊升級後，記得點「🎖️ 榮譽帶 → 📘 進程核章」挑戰過關！'
      ]
    },
    {
      badge: '步驟 4 / 5・4 款互動團康',
      icon: '🎮',
      title: '邊玩邊練幼童軍真功夫！',
      desc: '冒險途中與右上角「🎮 團康」練習場，內建 4 款專屬互動玩法：',
      tips: [
        '🔥 路標遠征：自由走位＋自動攻擊＋定向/繩結/急救三技能（鍵盤 1/2/3）打敗迷霧守護者！',
        '🪢 結繩步驟・🧭 八方位羅盤・🔍 金氏記憶：每一款都受你的技能章樹加成！'
      ]
    },
    {
      badge: '步驟 5 / 5・小狼宣誓出發',
      icon: '🐺',
      title: `歡迎加入【${escapeHtml(live.state.squad || '棕小隊')}】，${escapeHtml(live.state.playerName || '毛克利')}！`,
      desc: '阿克拉：「小狼們，準備好喊出幼童軍大吼聲 DYB（盡我所能），展開《叢林奇談》大冒險了嗎？」',
      isFinal: true,
      tips: [
        '💡 隨時可點右上角「❓」再次打開本教學，或點「🎖️ 榮譽帶 → 🎓 證書」查看榮譽證書！'
      ]
    }
  ];
}

export function renderTutorialStep() {
  const steps = getTutorialSteps();
  const s = steps[live.tutStep];
  const body = document.getElementById('tut-body');
  const dots = document.getElementById('tut-dots');
  const prevBtn = document.getElementById('btn-tut-prev');
  const nextBtn = document.getElementById('btn-tut-next');

  body.innerHTML = `
    <div class="text-center space-y-2">
      <div class="inline-block px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-black">${s.badge}</div>
      <div class="text-5xl py-1">${s.icon}</div>
      <h3 class="text-xl font-black text-amber-200 leading-snug">${s.title}</h3>
      <p class="text-xs sm:text-sm text-emerald-100/95 leading-relaxed">${s.desc}</p>
    </div>
    <div class="p-3.5 rounded-2xl bg-white/8 border border-white/15 space-y-2">
      ${s.tips.map(t => `<div class="text-xs text-emerald-50 font-bold leading-relaxed">${t}</div>`).join('')}
    </div>

  `;

  dots.innerHTML = steps.map((_, i) => `
    <span class="h-2 rounded-full transition-all ${i === live.tutStep ? 'w-6 bg-amber-400' : 'w-2 bg-white/25'}"></span>
  `).join('');

  prevBtn.style.visibility = live.tutStep === 0 ? 'hidden' : 'visible';
  Speech.say(`${s.title}。${s.desc}`);
  nextBtn.textContent = s.isFinal ? '🐺 大吼 DYB！開始第 1 篇冒險 🚀' : '下一步 ▶';


}

export function openTutorialModal(onFinish = null) {
  stageTop();
  live.tutStep = 0;
  live.tutOnFinish = onFinish;
  if (onFinish) overlay.classList.add('hidden');
  Sfx.blip();
  renderTutorialStep();
  const m = document.getElementById('tutorial-modal');
  m.classList.remove('hidden');
  m.classList.add('flex');
}

export function closeTutorial(runCallback) {
  Speech.stop();
  const m = document.getElementById('tutorial-modal');
  m.classList.add('hidden');
  m.classList.remove('flex');
  live.state.tutorialDone = true;
  api.saveProgress();
  const cb = live.tutOnFinish;
  live.tutOnFinish = null;
  if (runCallback && typeof cb === 'function') cb();
}

Object.assign(api, {
  topModalOpen,
  uiBlocking,
  ensureSceneVisible,
  resumeIfFrozen,
  stageTop,
  hideAllPanels,
  showOverlay,
  renderBagTab,
  renderBagNext,
  startProgressChallenge,
  openBagModal,
  openFullStory,
  paintGradeOpts,
  openSetupModal,
  openCertModal,
  getTutorialSteps,
  renderTutorialStep,
  openTutorialModal,
  closeTutorial,
});

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  topModalOpen,
  uiBlocking,
  ensureSceneVisible,
  resumeIfFrozen,
  stageTop,
  hideAllPanels,
  showOverlay,
  renderBagTab,
  renderBagNext,
  startProgressChallenge,
  openBagModal,
  openFullStory,
  paintGradeOpts,
  openSetupModal,
  openCertModal,
  getTutorialSteps,
  renderTutorialStep,
  openTutorialModal,
  closeTutorial,
});
