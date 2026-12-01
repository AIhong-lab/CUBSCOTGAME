// 技能章加成與實戰數值。
import { live } from './live.js';
import { ALL_BADGES } from '../data/talents.js';

live.activeBadgeTrial = null; // { badge, stage: 'mg'|'quiz'|'done', qIdx: 0 }

live.badgeBuffCache = { key: null, val: null };
export function getBadgeBuffs() {
  const ukey = Array.isArray(live.state.unlockedBadges) ? live.state.unlockedBadges.join('|') : '';
  if (live.badgeBuffCache.key === ukey && live.badgeBuffCache.val) return { ...live.badgeBuffCache.val };
  const buffs = {
    visionBonus: 0, compassSec: 0, signpostHeal: 0, cloverHeal: 0,
    moveSpeedPct: 0, beaconSpeedPct: 0, def: 0, atk: 0, maxHp: 0,
    honeyHeal: 0, healBonus: 0, skillMult: 0, quizShield: 0, defHeal: 0,
    ropeDmg: 0, ropeFreeze: 0, knotForgive: 0, cdRedPct: 0, xpMagnet: 0,
    atkRatePct: 0, starfireDmg: 0, starfireRange: 0, critChance: 0,
    invulnBonus: 0, kimTimeBonus: 0, enemyDmgRed: 0, lootBonus: 0
  };
  const unlocked = Array.isArray(live.state.unlockedBadges) ? live.state.unlockedBadges : [];
  ALL_BADGES.forEach(b => {
    if (unlocked.includes(b.name) && b.effect) {
      Object.entries(b.effect).forEach(([k, v]) => {
        if (typeof buffs[k] === 'number') buffs[k] += v;
      });
    }
  });
  live.badgeBuffCache = { key: ukey, val: { ...buffs } };
  return buffs;
}

export function getEffectiveStats() {
  const b = getBadgeBuffs();
  return {
    maxHp: live.state.maxHp + b.maxHp,
    atk: live.state.atk + b.atk,
    def: live.state.def + b.def,
    buffs: b
  };
}

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  getBadgeBuffs,
  getEffectiveStats,
});
