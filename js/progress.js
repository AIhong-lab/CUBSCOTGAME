// 進程判斷（資料在 data/progress.js）。
import { live } from './live.js';
import { api } from './api.js';
import { CHAPTER_GATES, PROGRESS_ITEMS, RANK_DEFS } from '../data/progress.js';

export function isRankCompleted(rankName) {
  const done = Array.isArray(live.state.completedProgress) ? live.state.completedProgress : [];
  const items = PROGRESS_ITEMS.filter(p => p.rank === rankName);
  return items.length > 0 && items.every(p => done.includes(p.id));
}

export function canAttemptRank(rankName) {
  const def = RANK_DEFS.find(r => r.rank === rankName);
  if (!def) return { ok: false, reason: '未知進程' };
  if (def.prev && !isRankCompleted(def.prev)) {
    return { ok: false, reason: `需先完成【${def.prev}】全部進程` };
  }
  if ((live.state.level || 1) < def.minLv) {
    return { ok: false, reason: `需先升到 Lv.${def.minLv} 以上` };
  }
  if ((live.state.reachedStage || 0) < def.openStage) {
    return { ok: false, reason: `要先出發第 ${def.openStage + 1} 篇（${def.rank}故事線）才開放` };
  }
  return { ok: true, reason: '' };
}

export function getCurrentEarnedRank() {
  if (isRankCompleted('豹級')) return '豹級小狼';
  if (isRankCompleted('鹿級')) return '鹿級小狼';
  if (isRankCompleted('狼級')) return '狼級小狼';
  if (isRankCompleted('羚羊級')) return '羚羊級小狼';
  if (isRankCompleted('剛入團')) return '剛入團(已核章)';
  return '剛入團';
}

export function checkChapterGate(idx) {
  const gate = CHAPTER_GATES[idx];
  if (!gate) return { ok: true };
  const rankOk = isRankCompleted(gate.reqRank);
  const lvOk = (live.state.level || 1) >= gate.minLv;
  if (rankOk && lvOk) return { ok: true };
  const items = PROGRESS_ITEMS.filter(p => p.rank === gate.reqRank);
  const doneCnt = items.filter(p => (live.state.completedProgress || []).includes(p.id)).length;
  return { ok: false, gate, rankOk, lvOk, doneCnt, totalCnt: items.length };
}

export function gainLevels(amount, reasonText) {
  const prevLv = live.state.level || 1;
  live.state.level = Math.min(50, prevLv + amount);
  const actualGain = live.state.level - prevLv;
  if (actualGain > 0) {
    live.state.maxHp += actualGain * 5;
    live.state.atk += actualGain * 1;
    live.state.def += Math.ceil(actualGain * 0.6);
    live.state.pendingProgressCount = (live.state.pendingProgressCount || 0) + 1;
  }
  api.saveProgress();
  api.updateHud();
  return actualGain;
}

Object.assign(api, {
  isRankCompleted,
  canAttemptRank,
  getCurrentEarnedRank,
  checkChapterGate,
  gainLevels,
});

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  isRankCompleted,
  canAttemptRank,
  getCurrentEarnedRank,
  checkChapterGate,
  gainLevels,
});
