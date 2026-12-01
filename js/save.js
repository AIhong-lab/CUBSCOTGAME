// 存檔。localStorage 的 key 與 JSON 格式維持原樣。
import { live } from './live.js';
import { api } from './api.js';
import { PROGRESS_ITEMS } from '../data/progress.js';
import { TALENTS } from '../data/talents.js';
import { getEffectiveStats } from './stats.js';

// =========================================================================
// 3. RPG 遊戲狀態與存檔接關
// =========================================================================
export const SAVE_KEY = 'jungle_rpg_save_v2';
live.state = {
  playerName: '毛克利',
  squad: '棕小隊',
  talent: 'service',
  stageIdx: 0,
  level: 1,
  hp: 100,
  maxHp: 100,
  atk: 18,
  def: 10,
  honey: 3,
  bag: [{ icon: '🍯', name: '森林蜂蜜 (x3)', desc: '戰鬥中可恢復 40 HP' }],
  unlockedBadges: [],
  completedProgress: [],
  skillPoints: 0,
  chaptersSinceBadge: 0,
  progressSpGranted: 0,
  arcadeWins: [],
  pendingProgressCount: 0,
  tutorialDone: false,
  reachedStage: 0,
  cleared: new Array(12).fill(false)
};

live.mode = 'title';
live.dlgQueue = [];
live.dlgIdx = 0;
live.dlgCallback = null;

live.enemyHp = 50;
live.enemyMaxHp = 50;
live.defending = false;
live.battleLock = false;

live.quizIdx = 0;
live.quizScore = 0;
live.quizLock = false;
live.activeQuizList = [];

export function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(live.state));
  } catch (e) {}
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.stageIdx === 'number' && Array.isArray(parsed.cleared)) {
        return parsed;
      }
    }
  } catch (e) {}
  return null;
}

export function clearProgress() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
}

export function resetState(name = live.state.playerName || '毛克利', squad = live.state.squad || '棕小隊', talent = live.state.talent || 'service') {
  const isBrown = squad === '棕小隊';
  const isGray = squad === '灰小隊';
  const isBlue = squad === '藍小隊';
  const tKey = TALENTS[talent] ? talent : 'service';
  const bonusHp = (isGray ? 15 : 0) + (tKey === 'fitness' ? 20 : 0);
  const bonusAtk = (isBrown ? 4 : 0) + (tKey === 'craft' ? 5 : 0);
  const bonusHoney = (isBlue ? 2 : 0) + (tKey === 'service' ? 1 : 0);
  live.state = {
    playerName: (name || '毛克利').trim() || '毛克利',
    squad: squad || '棕小隊',
    talent: tKey,
    stageIdx: 0,
    level: 1,
    hp: 100 + bonusHp,
    maxHp: 100 + bonusHp,
    atk: 18 + bonusAtk,
    def: isGray ? 14 : 10,
    honey: 3 + bonusHoney,
    bag: [{ icon: '📜', name: '幼童軍小黃本', desc: `${squad}・${TALENTS[tKey].name}（${TALENTS[tKey].trackName}）` }],
    unlockedBadges: [],
    completedProgress: [],
    skillPoints: 0,
    chaptersSinceBadge: 0,
    progressSpGranted: 0,
    arcadeWins: [],
    pendingProgressCount: 0,
    tutorialDone: false,
  reachedStage: 0,
    easy: !!live.selectedEasy,
    cleared: new Array(12).fill(false)
  };
  clearProgress();
}


export function syncProgressSkillPoints() {
  if (typeof live.state.skillPoints !== 'number') live.state.skillPoints = 1;
  if (typeof live.state.progressSpGranted !== 'number') live.state.progressSpGranted = 0;
  const earned = Math.floor((live.state.completedProgress || []).length / 3);
  if (earned > live.state.progressSpGranted) {
    const diff = earned - live.state.progressSpGranted;
    live.state.progressSpGranted = earned;
    live.state.skillPoints += diff;
    return diff;
  }
  return 0;
}

export function grantNextTalentBadge() {
  if (!Array.isArray(live.state.unlockedBadges)) live.state.unlockedBadges = [];
  if (typeof live.state.skillPoints !== 'number') live.state.skillPoints = 1;
  live.state.skillPoints += 1;
  return null;
}

export function updateHud() {
  document.body.classList.toggle('easy-mode', !!live.state.easy);
  const eff = getEffectiveStats();
  if (live.state.hp > eff.maxHp) live.state.hp = eff.maxHp;
  document.getElementById('hud-lv').textContent = `Lv.${live.state.level}`;
  document.getElementById('hud-ch-num').textContent = `(${live.state.stageIdx + 1}/12)`;
  document.getElementById('hud-rank').textContent = `${live.state.playerName || '毛克利'}·${api.getCurrentEarnedRank()}`;
  document.getElementById('hud-hp-txt').textContent = `${live.state.hp}/${eff.maxHp}`;
  document.getElementById('hud-hp-bar').style.width = `${Math.max(0, Math.round((live.state.hp / Math.max(1, eff.maxHp)) * 100))}%`;
  document.getElementById('bag-count').textContent = `${(live.state.completedProgress || []).length}/${PROGRESS_ITEMS.length}`;
  document.getElementById('stat-atk').textContent = eff.atk;
  document.getElementById('stat-def').textContent = eff.def;
  document.getElementById('act-heal').textContent = `🍯 蜂蜜補血 (${live.state.honey})`;
  if (typeof api.syncAudioToggles === 'function') api.syncAudioToggles();
}

Object.assign(api, {
  saveProgress,
  loadProgress,
  clearProgress,
  resetState,
  syncProgressSkillPoints,
  grantNextTalentBadge,
  updateHud,
});

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  saveProgress,
  loadProgress,
  clearProgress,
  resetState,
  syncProgressSkillPoints,
  grantNextTalentBadge,
  updateHud,
});
