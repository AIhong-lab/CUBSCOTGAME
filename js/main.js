// 主程式：事件綁定與開場。import 順序沿用原本由上到下的初始化順序。
import { live } from './live.js';
import { api } from './api.js';
import './compat.js';
import './images.js';
import { Sfx, Speech, Tts } from './audio.js';
import './util.js';
import './art.js';
import '../data/progress.js';
import { STAGES } from '../data/story.js';
import '../data/talents.js';
import '../data/questions.js';
import { arcadeModal, bagModal, ovArcadeBtn, ovNewBtn, ovStoryBtn, overlay, storyModal } from './dom.js';
import './stats.js';
import './progress.js';
import './save.js';
import './dialogue.js';
import { keysDown } from './maze.js';
import './minigame.js';
import './battle.js';
import './ui.js';
import './badges.js';

export function startChapter(idx) {
  const g = api.checkChapterGate(idx);
  if (!g.ok) {
    api.stopForestLoop();
    api.stopMiniGame();
    api.hideAllPanels();
    live.mode = 'title';
    const curRk = api.getCurrentEarnedRank();
    const missingParts = [];
    if (!g.lvOk) missingParts.push(`等級需達 Lv.${g.gate.minLv}（目前 Lv.${live.state.level}）`);
    if (!g.rankOk) missingParts.push(`【${g.gate.reqRank}】進程需全部通過（目前 ${g.doneCnt}/${g.totalCnt}）`);
    const msg = `你目前仍停留在「${curRk}」，尚無法進入第 ${idx + 1} 篇故事線！\n解鎖條件：${missingParts.join('；')}。`;
    const btnTxt = !g.rankOk ? `📘 前往完成【${g.gate.reqRank}】進程核章` : `🎮 去團康鍛鍊升等 (+1 Lv)`;
    api.showOverlay('🔒', `故事線進程關卡（第 ${idx + 1} 篇）`, `需通過【${g.gate.reqRank}】才能繼續！`, msg, btnTxt, () => {
      overlay.classList.add('hidden');
      if (!g.rankOk) {
        live.activeBagTab = 'progress';
        api.openBagModal();
      } else {
        api.openArcadeModal();
      }
    });
    return;
  }
  api.enterForestMap(idx);
}

// =========================================================================
// 7. 事件綁定與初始化
// =========================================================================
document.getElementById('act-atk').addEventListener('click', () => api.playerBattleTurn('atk'));
document.getElementById('act-skill').addEventListener('click', () => api.playerBattleTurn('skill'));
document.getElementById('act-def').addEventListener('click', () => api.playerBattleTurn('def'));
document.getElementById('act-heal').addEventListener('click', () => api.playerBattleTurn('heal'));

document.getElementById('btn-bag').addEventListener('click', api.openBagModal);
document.getElementById('btn-close-bag').addEventListener('click', () => {
  bagModal.classList.add('hidden');
  bagModal.classList.remove('flex');
  Speech.stop();
  const next = live.afterBagClose;
  live.afterBagClose = null;
  if (typeof next === 'function') next();
  else api.resumeIfFrozen();
  api.ensureSceneVisible();
});

ovStoryBtn.addEventListener('click', api.openFullStory);
live.storyFromBag = false;
document.getElementById('btn-close-story').addEventListener('click', () => {
  Speech.stop();
  storyModal.classList.add('hidden');
  storyModal.classList.remove('flex');
  // 從小黃本打開的故事書，關閉後回到小黃本
  if (live.storyFromBag) { live.storyFromBag = false; api.openBagModal(); }
  else api.ensureSceneVisible();
});




document.querySelectorAll('.squad-opt').forEach(btn => {
  btn.addEventListener('click', () => {
    live.selectedSquad = btn.getAttribute('data-squad');
    Sfx.blip();
    document.querySelectorAll('.squad-opt').forEach(b => {
      const active = b.getAttribute('data-squad') === live.selectedSquad;
      b.classList.toggle('border-amber-400', active);
      b.classList.toggle('bg-amber-500/25', active);
      b.classList.toggle('border-white/20', !active);
      b.classList.toggle('bg-white/10', !active);
    });
  });
});
document.querySelectorAll('.talent-opt').forEach(btn => {
  btn.addEventListener('click', () => {
    live.selectedTalent = btn.getAttribute('data-talent');
    Sfx.blip();
    document.querySelectorAll('.talent-opt').forEach(b => {
      const active = b.getAttribute('data-talent') === live.selectedTalent;
      b.classList.toggle('border-emerald-400', active);
      b.classList.toggle('bg-emerald-500/25', active);
      b.classList.toggle('border-white/20', !active);
      b.classList.toggle('bg-white/10', !active);
    });
  });
});
document.getElementById('tab-progress').addEventListener('click', () => { live.activeBagTab = 'progress'; Sfx.blip(); api.renderBagTab(); });
document.getElementById('tab-talent').addEventListener('click', () => { live.activeBagTab = 'talent'; Sfx.blip(); api.renderBagTab(); });
document.getElementById('tab-items').addEventListener('click', () => { live.activeBagTab = 'items'; Sfx.blip(); api.renderBagTab(); });
document.getElementById('pc-close').addEventListener('click', () => {
  document.getElementById('prog-challenge-box').classList.add('hidden');
});
document.getElementById('btn-setup-cancel').addEventListener('click', () => {
  document.getElementById('setup-modal').classList.add('hidden');
  document.getElementById('setup-modal').classList.remove('flex');
  live.selectedEasy = null;
  syncAudioToggles();
});
document.getElementById('btn-open-story-from-bag').addEventListener('click', () => {
  bagModal.classList.add('hidden');
  bagModal.classList.remove('flex');
  live.storyFromBag = true;
  api.openFullStory();
});
live.certFromBag = false;
document.getElementById('btn-open-cert-from-bag').addEventListener('click', () => {
  bagModal.classList.add('hidden');
  bagModal.classList.remove('flex');
  live.certFromBag = true;
  api.openCertModal();
});
document.getElementById('btn-close-cert').addEventListener('click', () => {
  document.getElementById('cert-modal').classList.add('hidden');
  document.getElementById('cert-modal').classList.remove('flex');
  if (live.certFromBag) { live.certFromBag = false; api.openBagModal(); }
  else api.ensureSceneVisible();
});
document.getElementById('btn-download-cert').addEventListener('click', () => {
  const cv = document.getElementById('cert-canvas');
  const a = document.createElement('a');
  a.download = `幼童軍榮譽證書_${live.state.playerName || '毛克利'}.png`;
  a.href = cv.toDataURL('image/png');
  a.click();
});

document.getElementById('btn-arcade').addEventListener('click', api.openArcadeModal);
ovArcadeBtn.addEventListener('click', () => {
  Sfx.startBgm();
  api.openArcadeModal();
});
// 關閉練習場：如果正在冒險中就留在原畫面；否則回到森林（保留進度）或標題畫面
export function returnFromArcade() {
  const inScene = ['map', 'battle', 'quiz', 'dialogue'].includes(live.mode) || (live.mode === 'minigame' && !!live.mgKind) || !overlay.classList.contains('hidden');
  if (inScene) return;
  api.stopMiniGame();
  api.hideAllPanels();
  if (live.state.tutorialDone && live.forestData && live.forestData.idx === live.state.stageIdx && !live.state.cleared[live.state.stageIdx]) {
    api.resumeForestMap();
    return;
  }
  api.saveProgress();
  live.mode = 'title';
  showTitleScreen();
}
document.getElementById('btn-close-arcade').addEventListener('click', () => {
  arcadeModal.classList.add('hidden');
  arcadeModal.classList.remove('flex');
  returnFromArcade();
});
document.querySelectorAll('[data-arcade]').forEach(btn => {
  btn.addEventListener('click', () => {
    Sfx.startBgm();
    const k = btn.getAttribute('data-arcade');
    api.launchMiniGame(k, { practice: true, knotSet: 'leopard' });
  });
});
document.getElementById('mg-exit-btn').addEventListener('click', () => {
  api.stopMiniGame();
  if (live.activeBadgeTrial) {
    const cb = live.activeBadgeTrial.onExit;
    live.activeBadgeTrial = null;
    // 放棄實作闖關：回到原本的地方（森林會保留進度），之後仍會再遇到這個奇遇
    if (typeof cb === 'function') cb();
    else { live.activeBagTab = 'talent'; api.openBagModal(); }
  } else {
    // 結束團康本身，再打開練習場選單（關閉選單後會回到冒險或標題）
    api.hideAllPanels();
    live.mode = 'arcade';
    api.openArcadeModal();
  }
});

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key) && (live.mode === 'map' || live.mode === 'minigame')) {
    e.preventDefault();
  }
  keysDown.add(e.key);
  if (live.mode === 'minigame' && live.mgKind === 'beacon') {
    if (e.key === '1') api.triggerBeaconSkill(0);
    if (e.key === '2') api.triggerBeaconSkill(1);
    if (e.key === '3') api.triggerBeaconSkill(2);
  }
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const closable = [['story-modal', 'btn-close-story'], ['cert-modal', 'btn-close-cert'], ['arcade-modal', 'btn-close-arcade'], ['bag-modal', 'btn-close-bag']];
    for (const [mid, bid] of closable) {
      const m = document.getElementById(mid);
      if (m && !m.classList.contains('hidden')) { document.getElementById(bid).click(); break; }
    }
    return;
  }
  if (live.mode === 'quiz' && !live.quizLock && ['1', '2', '3'].includes(e.key)) {
    const btn = document.querySelector(`#quiz-opts [data-qopt="${Number(e.key) - 1}"]`);
    if (btn) btn.click();
  }
  if (live.mode === 'dialogue' && (e.key === 'Enter' || e.key === ' ') && !(document.activeElement && document.activeElement.tagName === 'INPUT')) {
    e.preventDefault();
    document.getElementById('dlg-next').click();
  }
});
window.addEventListener('keyup', (e) => {
  keysDown.delete(e.key);
});
window.addEventListener('blur', () => keysDown.clear());

function syncAudioToggles() {
  const soundBtn = document.getElementById('btn-sound');
  const ttsBtn = document.getElementById('btn-tts');
  if (!soundBtn || !ttsBtn) return;
  const soundOn = !!Sfx.enabled;
  const ttsOn = !!Tts.enabled;
  soundBtn.textContent = soundOn ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
  soundBtn.setAttribute('aria-label', soundOn ? '音效：開啟' : '音效：關閉');
  soundBtn.title = soundOn ? '音效：開啟' : '音效：關閉';
  ttsBtn.textContent = ttsOn ? '🗣️' : '🙊';
  ttsBtn.setAttribute('aria-pressed', ttsOn ? 'true' : 'false');
  ttsBtn.setAttribute('aria-label', ttsOn ? '朗讀：開啟' : '朗讀：關閉');
  ttsBtn.title = ttsOn ? '朗讀：開啟' : '朗讀：關閉';
}
syncAudioToggles();
document.getElementById('btn-sound').addEventListener('click', () => {
  Sfx.toggle();
  syncAudioToggles();
});
document.getElementById('btn-tts').addEventListener('click', () => {
  const on = Tts.toggle();
  if (!on) Speech.stop();
  syncAudioToggles();
});
document.getElementById('btn-tutorial').addEventListener('click', () => {
  if (api.topModalOpen()) return;
  api.openTutorialModal(null);
});
document.getElementById('btn-bt-close').addEventListener('click', () => {
  Sfx.blip();
  Speech.stop();
  // 先記住奇遇結束後該回到哪裡，關閉小黃本時再接回去
  live.afterBagClose = (live.activeBadgeTrial && live.activeBadgeTrial.onExit) || null;
  api.stopMiniGame();
  live.activeBadgeTrial = null;
  const m = document.getElementById('badge-trial-modal');
  m.classList.add('hidden');
  m.classList.remove('flex');
  live.activeBagTab = 'talent';
  api.openBagModal();
});
document.getElementById('btn-tut-skip').addEventListener('click', () => {
  Sfx.blip();
  api.closeTutorial(true);
});
document.getElementById('btn-tut-prev').addEventListener('click', () => {
  if (live.tutStep > 0) {
    live.tutStep--;
    Sfx.blip();
    api.renderTutorialStep();
  }
});
document.getElementById('btn-tut-next').addEventListener('click', () => {
  const total = api.getTutorialSteps().length;
  if (live.tutStep < total - 1) {
    live.tutStep++;
    Sfx.coin();
    api.renderTutorialStep();
  } else {
    Sfx.win();
    api.closeTutorial(true);
  }
});

export function showTitleScreen() {
  const saved = api.loadProgress();
  const hasProgress = saved && (saved.stageIdx > 0 || saved.cleared.some(Boolean) || (saved.level || 1) > 1 ||
    (saved.completedProgress || []).length > 0 || (saved.unlockedBadges || []).length > 0 || saved.tutorialDone);
  if (hasProgress) {
    live.state = { ...live.state, ...saved };
    if (typeof saved.reachedStage !== 'number') {
      const lastCleared = live.state.cleared.lastIndexOf(true);
      live.state.reachedStage = Math.max(0, lastCleared);
    }
    if (live.state.cleared.every(Boolean) && api.isRankCompleted('豹級')) {
      api.updateHud();
      live.mode = 'victory';
      ovStoryBtn.classList.remove('hidden');
      ovNewBtn.classList.remove('hidden');
      ovNewBtn.onclick = () => {
        Sfx.startBgm();
        api.openSetupModal((nm, sq, tl) => {
          api.resetState(nm, sq, tl);
          api.updateHud();
          live.mode = 'title';
          ovNewBtn.classList.add('hidden');
          api.openTutorialModal(() => startChapter(0));
        });
      };
      api.showOverlay('👑', '《叢林奇談》12 篇全破・豹級傳奇', `Lv.${live.state.level} 豹級傳奇小狼・${live.state.playerName || '毛克利'}`, '你已經完成全部冒險！可以再看一次證書、重溫故事，或重新開始一段新的冒險。', '🎓 查看通關證書', () => api.openCertModal());
      return;
    }
    api.updateHud();
    ovNewBtn.classList.remove('hidden');
    ovNewBtn.onclick = () => {
      Sfx.startBgm();
      api.openSetupModal((nm, sq, tl) => {
        api.resetState(nm, sq, tl);
        api.updateHud();
        ovNewBtn.classList.add('hidden');
        api.openTutorialModal(() => startChapter(0));
      });
    };
    api.showOverlay('🐺', `已記錄進度：第 ${live.state.stageIdx + 1} 篇`, '叢林奇談 RPG', `上次冒險到「${STAGES[live.state.stageIdx].chapter}」，要直接接關嗎？`, `繼續接關 (第 ${live.state.stageIdx + 1} 篇) ▶️`, () => {
      ovNewBtn.classList.add('hidden');
      Sfx.startBgm();
      startChapter(live.state.stageIdx);
    });
  } else {
    api.updateHud();
    api.showOverlay('🐺', '自由探索 × 技能章樹 × 新手教學', '叢林奇談：幼童軍探險 RPG', '拖曳搖桿自由穿梭岔路與路標！選擇天賦點亮專屬技能章樹，26 枚技能章各自強化不同能力，還有 5 級 28 項進程核章與新手引導！', '開始冒險 🚀', () => {
      Sfx.startBgm();
      api.openSetupModal((nm, sq, tl) => {
        api.resetState(nm, sq, tl);
        api.updateHud();
        api.openTutorialModal(() => startChapter(0));
      });
    });
  }
}
// 🐣 語音輕鬆版：戰鬥戰況、團康提示、地圖提示與擋關說明也會唸出來
[['battle-log', () => live.mode === 'battle'], ['mg-toast', () => live.mode === 'minigame'], ['mg-sub', () => live.mode === 'minigame' && live.mgKind !== 'knot'],
 ['map-toast', () => live.mode === 'map'], ['ov-sub', () => !overlay.classList.contains('hidden') && live.mode !== 'title']].forEach(([id, when]) => {
  const el = document.getElementById(id);
  if (!el || typeof MutationObserver === 'undefined') return;
  let lastText = '';
  new MutationObserver(() => {
    const t = el.textContent.trim();
    if (!t || t === lastText || !when()) return;
    lastText = t;
    if (id === 'ov-sub') Speech.say(`${document.getElementById('ov-title').textContent}。${t}`);
    else Speech.add(t);
  }).observe(el, { childList: true, characterData: true, subtree: true });
});
// 中文字型載入完成後，重畫一次森林靜態圖層（指示牌文字才會是正確字型）
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (live.forestData) live.forestData._static = null; });
window.onload = showTitleScreen;

Object.assign(api, {
  startChapter,
  returnFromArcade,
  showTitleScreen,
  syncAudioToggles,
});

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  startChapter,
  returnFromArcade,
  showTitleScreen,
  syncAudioToggles,
});
