// 技能章奇遇（實作闖關＋專屬問答）。
import { live } from './live.js';
import { api } from './api.js';
import { Sfx, Speech, readQ } from './audio.js';
import { shuffleQ } from './util.js';
import { topicArt } from './art.js';
import { TALENTS } from '../data/talents.js';
import { BADGE_TRIALS } from '../data/questions.js';
import { bagModal, overlay } from './dom.js';
import { getEffectiveStats } from './stats.js';

// =========================================================================
// 6A. 技能章雙階段升級考驗（① 實作闖關 → ② 專屬問答 → 通過升級）
// =========================================================================
export function getEligibleNextBadges() {
  const tObj = TALENTS[live.state.talent] || TALENTS.service;
  const unlocked = Array.isArray(live.state.unlockedBadges) ? live.state.unlockedBadges : [];
  const isUnlockedById = (bid) => {
    const f = tObj.badges.find(x => x.id === bid);
    return f ? unlocked.includes(f.name) : false;
  };
  return tObj.badges.filter(b =>
    !unlocked.includes(b.name) &&
    (b.req.length === 0 || b.req.some(rid => isUnlockedById(rid)))
  );
}

export function maybeTriggerRandomBadgeEvent(chance, sourceLabel, afterDeclineOrWin = null) {
  if (live.activeBadgeTrial) return false;
  const pool = getEligibleNextBadges();
  if (!pool.length) return false;
  if (Math.random() > chance) return false;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  live.state.chaptersSinceBadge = 0;
  api.saveProgress();
  api.stopForestLoop();
  startBadgeTrial(picked, { randomSource: sourceLabel, onExit: afterDeclineOrWin });
  return true;
}

export function startBadgeTrial(badge, opts = {}) {
  api.stageTop();
  const cfg = BADGE_TRIALS[badge.id] || { mg: 'compass', mgLabel: '八方位羅盤定向（4 次）', qs: [] };
  live.activeBadgeTrial = { badge, cfg, stage: 'intro', qIdx: 0, onExit: opts.onExit || null };
  live.afterBagClose = null;
  bagModal.classList.add('hidden');
  bagModal.classList.remove('flex');
  overlay.classList.add('hidden');
  Sfx.win();

  const srcBanner = opts.randomSource
    ? `✨ 叢林奇遇！${opts.randomSource}隨機觸發！`
    : '雙關考驗・通過即可升級';
  const modal = document.getElementById('badge-trial-modal');
  document.getElementById('bt-header').textContent = `✨ 技能章奇遇：${badge.name}`;
  const body = document.getElementById('bt-body');
  body.innerHTML = `
    <div class="text-center space-y-2">
      <div class="inline-block px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-300 text-xs font-black">${srcBanner}</div>
      <div class="text-5xl py-1">${badge.icon}</div>
      <h3 class="text-xl font-black text-amber-200">${badge.name}</h3>
      <p class="text-xs text-emerald-100/90">${badge.desc}</p>
    </div>
    <div class="p-3.5 rounded-2xl bg-white/8 border border-white/15 space-y-2 text-xs">
      <div class="font-black text-amber-300">📋 通過以下雙關考驗，即可點亮升級技能章：</div>
      <div class="flex items-center gap-2 text-emerald-50 font-bold"><span>1️⃣</span><span>實作闖關：${cfg.mgLabel}</span></div>
      <div class="flex items-center gap-2 text-emerald-50 font-bold"><span>2️⃣</span><span>幼童軍問答：答對 2 題【${badge.name}】專屬考題</span></div>
      <div class="pt-1 border-t border-white/10 text-amber-200 font-black">⚡ 升級後立即獲得：${badge.boostLabel}</div>
    </div>
    <div class="space-y-2">
      <button id="btn-bt-go-mg" type="button" class="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-emerald-950 font-black text-base shadow-xl">
        ⚔️ 接受考驗：開始第 1 關闖關
      </button>
      <button id="btn-bt-later" type="button" class="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-100 font-bold text-xs">
        稍後繼續冒險（之後仍會隨機再遇見）
      </button>
    </div>
  `;
  document.getElementById('btn-bt-later').addEventListener('click', () => {
    Sfx.blip();
    const cb = live.activeBadgeTrial && live.activeBadgeTrial.onExit;
    live.activeBadgeTrial = null;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    if (typeof cb === 'function') cb();
    else if (live.mode === 'map' || live.forestData) api.resumeForestMap();
  });
  document.getElementById('btn-bt-go-mg').addEventListener('click', () => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    live.activeBadgeTrial.stage = 'mg';
    api.launchMiniGame(cfg.mg, { practice: true, knotSet: 'wolf' });
  });
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function openBadgeTrialQuiz(prevMsg) {
  api.stageTop();
  if (!live.activeBadgeTrial) return;
  const { badge, cfg } = live.activeBadgeTrial;
  const qs = (cfg.qs && cfg.qs.length) ? cfg.qs : [
    { q: `獲得【${badge.name}】最重要的童軍精神是？`, opts: ['誠實練習、樂於助人並遵守規律', '隨便敷衍過關', '自己玩不管隊友'], ans: 0 }
  ];
  const modal = document.getElementById('badge-trial-modal');
  document.getElementById('bt-header').textContent = `${badge.icon} ${badge.name}・第 2 關問答`;
  const body = document.getElementById('bt-body');

  const renderQ = () => {
    if (!live.activeBadgeTrial) return;
    const qObj = shuffleQ(qs[live.activeBadgeTrial.qIdx]);
    Speech.say(readQ(qObj.q, qObj.opts));
    body.innerHTML = `
      <div class="space-y-2 text-center">
        <div class="inline-block px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-300/50 text-emerald-200 text-xs font-black">✅ 第 1 關實作已通過！</div>
        <div class="text-xs font-black text-amber-300">第 2 關：技能章專屬問答（${live.activeBadgeTrial.qIdx + 1} / ${qs.length}）</div>
        <div class="w-16 h-16 mx-auto rounded-2xl bg-white/90 p-1">${topicArt(qObj.q, 'w-full h-full', badge.name)}</div>
        <h3 class="text-base sm:text-lg font-black text-white leading-snug pt-1">${qObj.q}</h3>
      </div>
      <div id="bt-opts" class="space-y-2">
        ${qObj.opts.map((o, i) => `
          <button data-bto="${i}" type="button" class="w-full text-left p-3 rounded-xl bg-white/10 hover:bg-amber-400/25 border-2 border-white/20 text-xs sm:text-sm font-bold text-white transition">
            ${['A', 'B', 'C'][i]}. ${o}
          </button>
        `).join('')}
      </div>
      <div id="bt-fb" class="text-center text-xs font-black min-h-[20px]"></div>
    `;
    let locked = false;
    body.querySelectorAll('[data-bto]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (locked) return;
        const pick = parseInt(btn.getAttribute('data-bto'), 10);
        const fb = document.getElementById('bt-fb');
        if (pick === qObj.ans) {
          locked = true;
          Sfx.coin();
          btn.classList.add('bg-emerald-500/40', 'border-emerald-300');
          fb.className = 'text-center text-xs font-black text-emerald-300 min-h-[20px]';
          fb.textContent = '✅ 答對了！觀念超棒！';
          setTimeout(() => {
            live.activeBadgeTrial.qIdx++;
            if (live.activeBadgeTrial.qIdx >= qs.length) {
              completeBadgeTrialUpgrade();
            } else {
              renderQ();
            }
          }, 700);
        } else {
          Sfx.hit();
          btn.classList.add('bg-rose-500/35', 'border-rose-400');
          fb.className = 'text-center text-xs font-black text-rose-300 min-h-[20px]';
          fb.textContent = '❌ 再想一下喔，答對這題就能升級技能章！（選項會重新排列）';
          locked = true;
          setTimeout(renderQ, 1200);
        }
      });
    });
  };

  renderQ();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function completeBadgeTrialUpgrade() {
  api.stageTop();
  if (!live.activeBadgeTrial) return;
  const { badge, onExit } = live.activeBadgeTrial;
  live.activeBadgeTrial = null;
  if (!live.state.unlockedBadges.includes(badge.name)) {
    live.state.unlockedBadges.push(badge.name);
    api.gainLevels(1, '技能章考驗通過');
    if (badge.effect && badge.effect.maxHp) {
      live.state.hp = Math.min(getEffectiveStats().maxHp, live.state.hp + badge.effect.maxHp);
    }
    api.saveProgress();
    api.updateHud();
  }
  window.__btAfterUpgrade = onExit;
  Sfx.win();
  const body = document.getElementById('bt-body');
  document.getElementById('bt-header').textContent = `🎉 技能章升級成功！`;
  body.innerHTML = `
    <div class="text-center space-y-2.5">
      <div class="text-6xl py-1">${badge.icon}</div>
      <div class="inline-block px-3 py-1 rounded-full bg-amber-400 text-emerald-950 text-xs font-black">雙關考驗全數通過！</div>
      <h3 class="text-2xl font-black text-amber-300">${badge.name} 已升級！</h3>
      <div class="p-3.5 rounded-2xl bg-amber-400/15 border-2 border-amber-300/60 text-sm font-black text-amber-200">
        ⚡ 立即生效：${badge.boostLabel}
      </div>
      <p class="text-xs text-emerald-100/90">技能樹已點亮這枚技能章，並開啟下一層分支！</p>
    </div>
    <div class="flex flex-col gap-2 pt-2">
      <button id="btn-bt-tree" type="button" class="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-emerald-950 font-black text-sm shadow-lg">
        🌳 回到技能章樹查看分支
      </button>
      <button id="btn-bt-continue" type="button" class="w-full py-2.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white font-black text-xs">
        🚀 繼續森林冒險
      </button>
    </div>
  `;
  document.getElementById('btn-bt-tree').addEventListener('click', () => {
    const m = document.getElementById('badge-trial-modal');
    m.classList.add('hidden'); m.classList.remove('flex');
    // 看完技能樹、關閉小黃本後，接回原本的冒險流程
    live.afterBagClose = window.__btAfterUpgrade || (() => api.startChapter(live.state.stageIdx));
    window.__btAfterUpgrade = null;
    live.activeBagTab = 'talent';
    api.openBagModal();
  });
  document.getElementById('btn-bt-continue').addEventListener('click', () => {
    const m = document.getElementById('badge-trial-modal');
    m.classList.add('hidden'); m.classList.remove('flex');
    const cb = window.__btAfterUpgrade;
    window.__btAfterUpgrade = null;
    if (typeof cb === 'function') cb();
    else api.startChapter(live.state.stageIdx);
  });
}

Object.assign(api, {
  getEligibleNextBadges,
  maybeTriggerRandomBadgeEvent,
  startBadgeTrial,
  openBadgeTrialQuiz,
  completeBadgeTrialUpgrade,
});

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  getEligibleNextBadges,
  maybeTriggerRandomBadgeEvent,
  startBadgeTrial,
  openBadgeTrialQuiz,
  completeBadgeTrialUpgrade,
});
