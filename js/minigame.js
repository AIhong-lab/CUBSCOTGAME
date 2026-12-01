// 四款團康：路標遠征、結繩、八方位羅盤、金氏記憶。
import { live } from './live.js';
import { api } from './api.js';
import { Sfx, Speech } from './audio.js';
import { ART, svgWrap } from './art.js';
import { arcadeModal, minigamePanel, overlay } from './dom.js';
import { getBadgeBuffs, getEffectiveStats } from './stats.js';
import { keysDown } from './maze.js';

// =========================================================================
// 5B. 4 種幼童軍互動團康引擎（路標 / 結繩步驟 / 八方位羅盤 / 金氏記憶）
// =========================================================================
export const mgCanvas = document.getElementById('mg-canvas');
export const mgCtx = mgCanvas.getContext('2d');
live.mgRaf = null;
live.mgTimers = [];
live.mgToastTimer = null;
live.mgPracticeMode = false;
live.mgKind = null;
live.mgState = null;
live.mgJoy = { active: false, id: null, bx: 0, by: 0, cx: 0, cy: 0, vx: 0, vy: 0 };

export function stopMiniGame() {
  if (live.mgRaf) { cancelAnimationFrame(live.mgRaf); live.mgRaf = null; }
  live.mgTimers.forEach(id => clearTimeout(id));
  live.mgTimers = [];
  live.mgJoy.active = false; live.mgJoy.vx = 0; live.mgJoy.vy = 0;
  live.mgKind = null;
  live.mgState = null;
}

export function showMgToast(msg) {
  const el = document.getElementById('mg-toast');
  if (!el) return;
  // 羅盤遊戲的「南」按鈕在下方，提示改放上方，避免擋住
  el.classList.toggle('top-[78px]', live.mgKind === 'compass');
  el.classList.toggle('bottom-2.5', live.mgKind !== 'compass');
  el.textContent = msg;
  el.classList.remove('opacity-0');
  el.classList.add('opacity-100');
  if (live.mgToastTimer) clearTimeout(live.mgToastTimer);
  live.mgToastTimer = setTimeout(() => {
    el.classList.remove('opacity-100');
    el.classList.add('opacity-0');
  }, 2100);
}

export function finishMiniGame(winMsg) {
  if (live.activeBadgeTrial && live.activeBadgeTrial.stage === 'mg') {
    stopMiniGame();
    Sfx.win();
    live.activeBadgeTrial.stage = 'quiz';
    live.activeBadgeTrial.qIdx = 0;
    api.openBadgeTrialQuiz(winMsg);
    return;
  }
  const wasPractice = live.mgPracticeMode;
  const playedKind = live.mgKind;
  stopMiniGame();
  Sfx.win();
  if (wasPractice) {
    if (!Array.isArray(live.state.arcadeWins)) live.state.arcadeWins = [];
    let bonusTxt = '';
    api.gainLevels(1, '團康鍛鍊');
    bonusTxt = ` ⬆️ 鍛鍊升級至 Lv.${live.state.level}！`;
    if (playedKind && !live.state.arcadeWins.includes(playedKind)) {
      live.state.arcadeWins.push(playedKind);
      live.state.honey = Math.min(6, (live.state.honey || 0) + 1);
      api.saveProgress();
      api.updateHud();
      bonusTxt += ' 🍯 首次通關再送 1 罐森林蜂蜜！';
    }
    live.mode = 'title';
    const showArcadeDone = () => {
      api.showOverlay('🏆', '團康練習完成', '挑戰成功！', (winMsg || '太厲害了！你已經熟練掌握這項幼童軍互動技能！') + bonusTxt, '再玩其他團康 🎮', () => {
        overlay.classList.add('hidden');
        openArcadeModal();
      });
    };
    if (!api.maybeTriggerRandomBadgeEvent(0.35, '團康鍛鍊獲勝時', showArcadeDone)) {
      showArcadeDone();
    }
  } else {
    api.completeChapter();
  }
}

export function launchMiniGame(kind, opts = {}) {
  api.stopForestLoop();
  stopMiniGame();
  api.hideAllPanels();
  overlay.classList.add('hidden');
  arcadeModal.classList.add('hidden');
  arcadeModal.classList.remove('flex');

  live.mode = 'minigame';
  live.mgKind = kind;
  live.mgPracticeMode = !!opts.practice;
  minigamePanel.classList.remove('hidden');
  minigamePanel.classList.add('flex');

  const exitBtn = document.getElementById('mg-exit-btn');
  if (live.mgPracticeMode) exitBtn.classList.remove('hidden');
  else exitBtn.classList.add('hidden');

  const canvasWrap = document.getElementById('mg-canvas-wrap');
  const controlsBar = document.getElementById('mg-controls');
  const kimWrap = document.getElementById('mg-kim-wrap');

  const knotWrap = document.getElementById('mg-knot-wrap');
  knotWrap.classList.toggle('hidden', kind !== 'knot');
  if (kind === 'knot') {
    canvasWrap.classList.add('hidden');
    controlsBar.classList.add('hidden');
    controlsBar.classList.remove('grid');
    kimWrap.classList.add('hidden');
    initKnotGame(opts.knotSet || 'wolf');
  } else if (kind === 'kim') {
    canvasWrap.classList.add('hidden');
    controlsBar.classList.add('hidden');
    kimWrap.classList.remove('hidden');
    initKimGame();
  } else {
    canvasWrap.classList.remove('hidden');
    kimWrap.classList.add('hidden');
    if (kind === 'beacon') {
      controlsBar.classList.remove('hidden');
      controlsBar.classList.add('grid');
      initBeaconGame();
    } else {
      controlsBar.classList.add('hidden');
      controlsBar.classList.remove('grid');
      if (kind === 'knot') initKnotGame(opts.knotSet || 'wolf');
      else if (kind === 'compass') initCompassGame();
    }
  }
}

// --- 團康 1：路標遠征（類《路標遠征》即時生存＋營火成長三選一＋迷霧守護者 Boss 戰）---
export const STARFIRE_UPGRADES = [
  { id: 'dmg', icon: '🔥', name: '火把強擊', desc: '自動火把攻擊傷害 +6', apply: (s) => { s.dmgBonus += 6; } },
  { id: 'spd', icon: '👟', name: '疾行步伐', desc: '小狼移動速度提升 14%', apply: (s) => { s.speedMult *= 1.14; } },
  { id: 'rate', icon: '⚡', name: '快速整備', desc: '火把攻擊速度提升 18%', apply: (s) => { s.atkInterval = Math.max(0.28, s.atkInterval * 0.82); } },
  { id: 'hp', icon: '❤️', name: '堅韌意志', desc: '最大體力與目前體力 +20', apply: (s) => { s.player.maxHp += 20; s.player.hp += 20; if (s.liveHp) { live.state.maxHp += 20; live.state.hp = s.player.hp; api.updateHud(); } } },
  { id: 'heal', icon: '🍯', name: '補給整備', desc: '立即恢復 35 點體力', apply: (s) => { s.player.hp = Math.min(s.player.maxHp, s.player.hp + 35); if (s.liveHp) { live.state.hp = s.player.hp; api.updateHud(); } } },
  { id: 'cd', icon: '🧭', name: '生存技巧', desc: '定向／繩結／急救冷卻縮短 18%', apply: (s) => { s.cdMult *= 0.82; } }
];

export function initBeaconGame() {
  document.getElementById('mg-title').textContent = '🔥 路標遠征';
  document.getElementById('mg-sub').textContent = '點亮 3 座路標、收集能量升級並擊敗迷霧守護者！';
  document.getElementById('mg-progress').textContent = '路標 0 / 3';

  const W = 840;
  const isTrial = !!(live.activeBadgeTrial && live.activeBadgeTrial.stage === 'mg');
  const beacons = isTrial
    ? [
        { x: 180, y: 180, name: '試煉路標一', lit: false },
        { x: W - 180, y: 210, name: '試煉路標二', lit: false }
      ]
    : [
        { x: 150, y: 160, name: '林間路標', lit: false },
        { x: W - 150, y: 200, name: '溪畔路標', lit: false },
        { x: W - 160, y: W - 160, name: '古樹路標', lit: false }
      ];
  if (isTrial) {
    document.getElementById('mg-title').textContent = `${live.activeBadgeTrial.badge.icon} ${live.activeBadgeTrial.badge.name}・實作闖關`;
    document.getElementById('mg-sub').textContent = '點亮 2 座試煉路標，即可進入技能章問答！';
    document.getElementById('mg-progress').textContent = '路標 0 / 2';
  }
  const obstacles = [];
  for (let i = 0; i < 22; i++) {
    const ox = 90 + Math.random() * (W - 180);
    const oy = 90 + Math.random() * (W - 180);
    if (Math.hypot(ox - 160, oy - (W - 160)) < 105) continue;
    if (Math.hypot(ox - W / 2, oy - W / 2) < 95) continue;
    if (beacons.some(b => Math.hypot(ox - b.x, oy - b.y) < 92)) continue;
    obstacles.push({ x: ox, y: oy, r: 22 });
  }
  const enemies = [];
  for (let i = 0; i < 7; i++) {
    enemies.push({
      x: 240 + Math.random() * (W - 320),
      y: 120 + Math.random() * (W - 320),
      hp: 40, maxHp: 40, r: 16, frozen: 0
    });
  }

  const effB = getEffectiveStats();
  const bb = effB.buffs;
  live.mgState = {
    W,
    paused: false,
    // 練習場與技能章試煉用獨立的體力，不會扣到主線 HP；只有主線篇章的路標遠征才會同步
    liveHp: !live.mgPracticeMode,
    player: { x: 160, y: W - 160, r: 18, hp: live.mgPracticeMode ? effB.maxHp : Math.min(live.state.hp, effB.maxHp), maxHp: effB.maxHp, invuln: 0 },
    beacons,
    obstacles,
    enemies,
    orbs: [],
    bolts: [],
    bossShots: [],
    boss: null,
    floats: [],
    ropeRing: 0,
    atkCd: 0,
    atkInterval: Math.max(0.28, 0.62 / (1 + bb.atkRatePct)),
    dmgBonus: (live.state.squad === '棕小隊' ? 4 : 0) + (live.state.talent === 'craft' ? 5 : 0) + bb.starfireDmg + Math.floor(bb.atk / 2),
    speedMult: (live.state.squad === '黑小隊' ? 1.1 : 1.0) * (live.state.talent === 'fitness' ? 1.14 : 1.0) * (1 + bb.moveSpeedPct + bb.beaconSpeedPct),
    cdMult: Math.max(0.5, (live.state.talent === 'craft' ? 0.85 : 1.0) * (1 - bb.cdRedPct)),
    starfireRange: 205 + bb.starfireRange,
    ropeDmg: 16 + bb.ropeDmg,
    ropeFreeze: 3.2 + bb.ropeFreeze,
    xpMagnet: 110 + bb.xpMagnet,
    critChance: bb.critChance,
    invulnDur: 1.0 + bb.invulnBonus,
    healBonus: bb.healBonus,
    compassSec: bb.compassSec,
    xp: 0,
    xpNeed: 3,
    xpLv: 1,
    compassTimer: 3.5 + bb.compassSec,
    cd: [0, 0, 0],
    defeated: 0,
    spawnTimer: 2.5
  };

  updateBeaconSkillButtons();
  let last = performance.now();
  const loop = (ts) => {
    if (live.mode !== 'minigame' || live.mgKind !== 'beacon') return;
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    if (!live.mgState.paused && !api.uiBlocking()) stepBeaconGame(dt);
    if (live.mode !== 'minigame' || live.mgKind !== 'beacon' || !live.mgState) return;
    drawBeaconGame(ts);
    live.mgRaf = requestAnimationFrame(loop);
  };
  live.mgRaf = requestAnimationFrame(loop);
}

export function openStarfireUpgrade() {
  api.stageTop();
  const s = live.mgState;
  if (!s || live.mgKind !== 'beacon') return;
  s.paused = true;
  live.mgJoy.active = false; live.mgJoy.vx = 0; live.mgJoy.vy = 0;
  Sfx.win();
  const modal = document.getElementById('upgrade-modal');
  document.getElementById('upgrade-title').textContent = `營火成長 Lv.${s.xpLv}！選一項童軍強化`;
  const picks = [...STARFIRE_UPGRADES].sort(() => Math.random() - 0.5).slice(0, 3);
  const box = document.getElementById('upgrade-choices');
  box.innerHTML = picks.map((u, idx) => `
    <button data-upg="${idx}" type="button" class="w-full text-left p-3.5 rounded-2xl bg-white/10 hover:bg-amber-400/25 active:scale-[0.99] border-2 border-amber-300/50 flex items-center gap-3 transition">
      <span class="text-3xl shrink-0">${u.icon}</span>
      <div>
        <div class="font-black text-sm text-amber-300">${u.name}</div>
        <div class="text-xs text-emerald-100 mt-0.5">${u.desc}</div>
      </div>
    </button>
  `).join('');
  box.querySelectorAll('[data-upg]').forEach(btn => {
    btn.addEventListener('click', () => {
      const u = picks[parseInt(btn.getAttribute('data-upg'), 10)];
      u.apply(s);
      Sfx.coin();
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      s.paused = false;
      showMgToast(`✨ 獲得【${u.name}】！`);
    });
  });
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function updateBeaconSkillButtons() {
  if (!live.mgState || live.mgKind !== 'beacon') return;
  const b1 = document.getElementById('mg-skill-1');
  const b2 = document.getElementById('mg-skill-2');
  const b3 = document.getElementById('mg-skill-3');
  api.setTextIfChanged(b1, live.mgState.cd[0] > 0 ? `🧭 ${Math.ceil(live.mgState.cd[0])}s` : '🧭 定向');
  api.setTextIfChanged(b2, live.mgState.cd[1] > 0 ? `🪢 ${Math.ceil(live.mgState.cd[1])}s` : '🪢 繩結');
  api.setTextIfChanged(b3, live.mgState.cd[2] > 0 ? `🩹 ${Math.ceil(live.mgState.cd[2])}s` : '🩹 急救');
}

export function triggerBeaconSkill(idx) {
  if (live.mode !== 'minigame' || live.mgKind !== 'beacon' || !live.mgState || live.mgState.paused) return;
  if (live.mgState.cd[idx] > 0) return;
  if (idx === 0) {
    live.mgState.cd[0] = 7 * live.mgState.cdMult;
    live.mgState.compassTimer = 4.5 + (live.mgState.compassSec || 0);
    Sfx.coin();
    showMgToast(live.mgState.boss ? '🧭 定向感知：鎖定迷霧守護者弱點！' : '🧭 定向感知：金色導引線指向最近路標！');
  } else if (idx === 1) {
    live.mgState.cd[1] = 9 * live.mgState.cdMult;
    live.mgState.ropeRing = 1.0;
    let hit = 0;
    const rDmg = live.mgState.ropeDmg || 16;
    const rFrz = live.mgState.ropeFreeze || 3.2;
    for (const en of live.mgState.enemies) {
      if (Math.hypot(en.x - live.mgState.player.x, en.y - live.mgState.player.y) < 195) {
        en.frozen = rFrz; en.hp -= rDmg; hit++;
        live.mgState.floats.push({ x: en.x, y: en.y - 14, txt: `🪢 束縛 -${rDmg}`, color: '#38bdf8', life: 0.9 });
      }
    }
    if (live.mgState.boss && Math.hypot(live.mgState.boss.x - live.mgState.player.x, live.mgState.boss.y - live.mgState.player.y) < 210) {
      live.mgState.boss.frozen = Math.max(2.4, rFrz * 0.78);
      live.mgState.boss.hp -= Math.round(rDmg * 1.5);
      hit++;
      live.mgState.floats.push({ x: live.mgState.boss.x, y: live.mgState.boss.y - 26, txt: `🪢 束縛 -${Math.round(rDmg * 1.5)}`, color: '#38bdf8', life: 1.0 });
    }
    Sfx.win();
    showMgToast(`🪢 繩結束縛：定住周圍 ${hit} 個目標！`);
  } else if (idx === 2) {
    if (live.mgState.player.hp >= live.mgState.player.maxHp) {
      showMgToast('🩹 目前體力已滿，保留急救技能！');
      return;
    }
    live.mgState.cd[2] = 11 * live.mgState.cdMult;
    const healAmt = (live.state.squad === '藍小隊' ? 40 : 30) + (live.state.talent === 'service' ? 12 : 0) + (live.mgState.healBonus || 0);
    live.mgState.player.hp = Math.min(live.mgState.player.maxHp, live.mgState.player.hp + healAmt);
    if (live.mgState.liveHp) live.state.hp = live.mgState.player.hp;
    api.updateHud();
    Sfx.coin();
    live.mgState.floats.push({ x: live.mgState.player.x, y: live.mgState.player.y - 18, txt: `+${healAmt} HP`, color: '#4ade80', life: 1.0 });
    showMgToast(`🩹 童軍急救包：恢復 ${healAmt} 點體力！`);
  }
  updateBeaconSkillButtons();
}

export function stepBeaconGame(dt) {
  const s = live.mgState;
  for (let i = 0; i < 3; i++) {
    if (s.cd[i] > 0) s.cd[i] = Math.max(0, s.cd[i] - dt);
  }
  updateBeaconSkillButtons();
  if (s.compassTimer > 0) s.compassTimer = Math.max(0, s.compassTimer - dt);
  if (s.player.invuln > 0) s.player.invuln = Math.max(0, s.player.invuln - dt);
  if (s.ropeRing > 0) s.ropeRing = Math.max(0, s.ropeRing - dt * 2.2);

  // 移動
  let ix = live.mgJoy.active ? live.mgJoy.vx : 0;
  let iy = live.mgJoy.active ? live.mgJoy.vy : 0;
  if (keysDown.has('ArrowLeft') || keysDown.has('a') || keysDown.has('A')) ix -= 1;
  if (keysDown.has('ArrowRight') || keysDown.has('d') || keysDown.has('D')) ix += 1;
  if (keysDown.has('ArrowUp') || keysDown.has('w') || keysDown.has('W')) iy -= 1;
  if (keysDown.has('ArrowDown') || keysDown.has('s') || keysDown.has('S')) iy += 1;
  const mag = Math.hypot(ix, iy);
  if (mag > 0.08) {
    const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
    const spd = 190 * s.speedMult;
    s.player.x = Math.max(30, Math.min(s.W - 30, s.player.x + nx * spd * dt));
    s.player.y = Math.max(30, Math.min(s.W - 30, s.player.y + ny * spd * dt));
    for (const ob of s.obstacles) {
      const dx = s.player.x - ob.x, dy = s.player.y - ob.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < s.player.r + ob.r) {
        const push = s.player.r + ob.r - d;
        s.player.x += (dx / d) * push;
        s.player.y += (dy / d) * push;
      }
    }
  }

  // 自動火把攻擊（含 Boss）
  s.atkCd -= dt;
  if (s.atkCd <= 0) {
    let target = null, bestD = s.starfireRange || 205;
    if (s.boss) {
      const bd = Math.hypot(s.boss.x - s.player.x, s.boss.y - s.player.y);
      if (bd < bestD + 40) { bestD = bd; target = s.boss; }
    }
    for (const en of s.enemies) {
      const d = Math.hypot(en.x - s.player.x, en.y - s.player.y);
      if (d < bestD) { bestD = d; target = en; }
    }
    if (target) {
      s.atkCd = s.atkInterval;
      const isCrit = Math.random() < (s.critChance || 0);
      const dmg = Math.round((16 + s.dmgBonus + Math.floor(Math.random() * 6)) * (isCrit ? 1.5 : 1));
      const ang = Math.atan2(target.y - s.player.y, target.x - s.player.x);
      s.bolts.push({ x: s.player.x, y: s.player.y, vx: Math.cos(ang) * 400, vy: Math.sin(ang) * 400, dmg, life: 0.65 });
      Sfx.blip();
    }
  }

  // 更新火把火球
  for (let i = s.bolts.length - 1; i >= 0; i--) {
    const b = s.bolts[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    let hit = false;
    if (s.boss && Math.hypot(b.x - s.boss.x, b.y - s.boss.y) < s.boss.r + 10) {
      s.boss.hp -= b.dmg;
      s.floats.push({ x: s.boss.x, y: s.boss.y - 24, txt: `-${b.dmg}`, color: '#fde047', life: 0.7 });
      hit = true;
    }
    if (!hit) {
      for (const en of s.enemies) {
        if (Math.hypot(b.x - en.x, b.y - en.y) < en.r + 9) {
          en.hp -= b.dmg;
          s.floats.push({ x: en.x, y: en.y - 12, txt: `-${b.dmg}`, color: '#fde047', life: 0.7 });
          hit = true; break;
        }
      }
    }
    if (hit || b.life <= 0) s.bolts.splice(i, 1);
  }

  // 吸取能量球
  for (let i = s.orbs.length - 1; i >= 0; i--) {
    const orb = s.orbs[i];
    const dx = s.player.x - orb.x, dy = s.player.y - orb.y, d = Math.hypot(dx, dy);
    if (d < (s.xpMagnet || 110)) {
      orb.x += (dx / (d || 1)) * 280 * dt;
      orb.y += (dy / (d || 1)) * 280 * dt;
    }
    if (d < 24) {
      s.orbs.splice(i, 1);
      s.xp++;
      Sfx.coin();
      if (s.xp >= s.xpNeed) {
        s.xp = 0;
        s.xpLv++;
        s.xpNeed = Math.min(6, s.xpNeed + 1);
        openStarfireUpgrade();
        return;
      }
    }
  }

  // 更新迷霧影團
  s.spawnTimer -= dt;
  if (s.spawnTimer <= 0 && s.enemies.length < (s.boss ? 4 : 8)) {
    s.spawnTimer = 3.2;
    const edge = Math.floor(Math.random() * 4);
    const ex = edge === 0 ? 40 : edge === 1 ? s.W - 40 : Math.random() * s.W;
    const ey = edge === 2 ? 40 : edge === 3 ? s.W - 40 : Math.random() * s.W;
    if (Math.hypot(ex - s.player.x, ey - s.player.y) > 180) {
      s.enemies.push({ x: ex, y: ey, hp: 40, maxHp: 40, r: 16, frozen: 0 });
    }
  }

  for (let i = s.enemies.length - 1; i >= 0; i--) {
    const en = s.enemies[i];
    if (en.hp <= 0) {
      s.defeated++;
      s.orbs.push({ x: en.x, y: en.y });
      s.enemies.splice(i, 1);
      Sfx.coin();
      continue;
    }
    if (en.frozen > 0) en.frozen -= dt;
    else {
      const dx = s.player.x - en.x, dy = s.player.y - en.y, d = Math.hypot(dx, dy) || 1;
      en.x += (dx / d) * 62 * dt;
      en.y += (dy / d) * 62 * dt;
    }
    if (Math.hypot(s.player.x - en.x, s.player.y - en.y) < s.player.r + en.r && s.player.invuln <= 0) {
      s.player.invuln = s.invulnDur || 1.0;
      s.player.hp = Math.max(10, s.player.hp - (live.state.easy ? 6 : 10));
      if (s.liveHp) live.state.hp = s.player.hp;
      api.updateHud();
      Sfx.hit();
      s.floats.push({ x: s.player.x, y: s.player.y - 16, txt: live.state.easy ? '-6' : '-10', color: '#fb7185', life: 0.7 });
    }
  }

  // 迷霧守護者 Boss 邏輯
  if (s.boss) {
    const boss = s.boss;
    if (boss.hp <= 0) {
      finishMiniGame(`你點亮 3 座路標、達成能量 Lv.${s.xpLv}，並成功擊敗【迷霧守護者】！`);
      return;
    }
    if (boss.frozen > 0) {
      boss.frozen -= dt;
    } else {
      const dx = s.player.x - boss.x, dy = s.player.y - boss.y, d = Math.hypot(dx, dy) || 1;
      if (d > 95) {
        boss.x += (dx / d) * 58 * dt;
        boss.y += (dy / d) * 58 * dt;
      }
      boss.shootCd -= dt;
      if (boss.shootCd <= 0) {
        boss.shootCd = 2.6;
        const baseAng = Math.atan2(dy, dx);
        for (const offset of [-0.35, 0, 0.35]) {
          s.bossShots.push({
            x: boss.x, y: boss.y,
            vx: Math.cos(baseAng + offset) * 145,
            vy: Math.sin(baseAng + offset) * 145,
            life: 2.8
          });
        }
      }
    }
    for (let i = s.bossShots.length - 1; i >= 0; i--) {
      const sh = s.bossShots[i];
      sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.life -= dt;
      if (Math.hypot(sh.x - s.player.x, sh.y - s.player.y) < s.player.r + 9 && s.player.invuln <= 0) {
        s.player.invuln = 1.0;
        s.player.hp = Math.max(10, s.player.hp - (live.state.easy ? 7 : 12));
        if (s.liveHp) live.state.hp = s.player.hp;
        api.updateHud();
        Sfx.hit();
        s.floats.push({ x: s.player.x, y: s.player.y - 16, txt: live.state.easy ? '-7' : '-12', color: '#fb7185', life: 0.7 });
        s.bossShots.splice(i, 1);
        continue;
      }
      if (sh.life <= 0) s.bossShots.splice(i, 1);
    }
  }

  // 浮動傷害字
  for (let i = s.floats.length - 1; i >= 0; i--) {
    s.floats[i].y -= 28 * dt;
    s.floats[i].life -= dt;
    if (s.floats[i].life <= 0) s.floats.splice(i, 1);
  }

  // 檢查 3 座路標修復 → 召喚迷霧守護者 Boss
  if (!s.boss) {
    // 先點亮走到的路標，再用「全部已點亮的數量」判斷是否過關
    // （原本只算到目前這一座之前的路標，反過來的順序點亮會永遠卡在 1/2）
    for (const b of s.beacons) {
      if (b.lit || Math.hypot(s.player.x - b.x, s.player.y - b.y) >= 38) continue;
      b.lit = true;
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 15);
      if (s.liveHp) live.state.hp = s.player.hp;
      api.updateHud();
      Sfx.win();
      const litNow = s.beacons.filter(x => x.lit).length;
      showMgToast(`✨ 成功修復【${b.name}】！(${litNow}/${s.beacons.length})`);
      document.getElementById('mg-progress').textContent = `路標 ${litNow} / ${s.beacons.length}`;
    }
    const lit = s.beacons.filter(x => x.lit).length;
    {
      {
        if (lit >= s.beacons.length) {
          if (live.activeBadgeTrial && live.activeBadgeTrial.stage === 'mg') {
            finishMiniGame(`實作闖關通過！你成功點亮 ${lit} 座試煉路標！`);
            return;
          }
          s.boss = { x: s.W / 2, y: s.W / 2, r: 30, hp: live.state.easy ? 110 : 170, maxHp: live.state.easy ? 110 : 170, frozen: 0, shootCd: live.state.easy ? 2.2 : 1.5 };
          s.compassTimer = 4.0;
          document.getElementById('mg-progress').textContent = '👑 Boss戰';
          document.getElementById('mg-sub').textContent = '⚠️ 迷霧守護者現身！閃避紫球並擊敗它！';
          showMgToast('⚠️ 迷霧守護者現身！用繩結束縛與火把擊敗它！');
        }
      }
    }
  }
}

export function drawBeaconGame(ts) {
  const s = live.mgState;
  if (!s) return; // 團康已結束（例如剛過關），不再畫最後一格
  const { w, h, dpr } = api.resizeCanvasToDisplay(mgCanvas);
  mgCtx.save();
  mgCtx.scale(dpr, dpr);

  const camX = Math.max(0, Math.min(s.W - w, s.player.x - w / 2));
  const camY = Math.max(0, Math.min(s.W - h, s.player.y - h / 2));

  mgCtx.fillStyle = '#183628';
  mgCtx.fillRect(0, 0, w, h);

  // 斜向森林格紋＋樹木障礙：只畫一次存成靜態圖層，之後每格直接貼上
  const bScale = Math.min(2, dpr);
  if (!s._static || s._staticScale !== bScale) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = Math.ceil(s.W * bScale);
    const g = cv.getContext('2d');
    g.scale(bScale, bScale);
    g.fillStyle = '#183628'; g.fillRect(0, 0, s.W, s.W);
    g.strokeStyle = 'rgba(255,255,255,0.05)';
    for (let x = -s.W; x < s.W * 2; x += 44) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + s.W, s.W); g.stroke();
      g.beginPath(); g.moveTo(x, s.W); g.lineTo(x + s.W, 0); g.stroke();
    }
    for (const ob of s.obstacles) {
      g.fillStyle = '#0f291e';
      g.beginPath(); g.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2d6a4f';
      g.beginPath(); g.arc(ob.x - 4, ob.y - 5, ob.r * 0.62, 0, Math.PI * 2); g.fill();
    }
    s._static = cv; s._staticScale = bScale;
  }
  {
    const sx = Math.max(0, camX), sy = Math.max(0, camY);
    const sw = Math.min(s.W - sx, w), sh = Math.min(s.W - sy, h);
    mgCtx.drawImage(s._static, sx * bScale, sy * bScale, sw * bScale, sh * bScale, sx - camX, sy - camY, sw, sh);
  }

  mgCtx.save();
  mgCtx.translate(-camX, -camY);

  // 路標
  const pulse = 0.5 + 0.5 * Math.sin(ts / 220);
  for (const b of s.beacons) {
    mgCtx.save();
    mgCtx.translate(b.x, b.y);
    mgCtx.fillStyle = b.lit ? 'rgba(74, 222, 128, 0.25)' : 'rgba(251, 191, 36, 0.25)';
    mgCtx.beginPath(); mgCtx.arc(0, 0, 28 + pulse * 8, 0, Math.PI * 2); mgCtx.fill();
    mgCtx.fillStyle = b.lit ? '#4ade80' : '#fbbf24';
    mgCtx.strokeStyle = '#ffffff'; mgCtx.lineWidth = 2.5;
    mgCtx.beginPath(); mgCtx.moveTo(0, -18); mgCtx.lineTo(16, 0); mgCtx.lineTo(0, 18); mgCtx.lineTo(-16, 0); mgCtx.closePath();
    mgCtx.fill(); mgCtx.stroke();
    mgCtx.font = 'bold 11px "Noto Sans TC", sans-serif';
    mgCtx.fillStyle = '#fef3c7'; mgCtx.textAlign = 'center';
    mgCtx.fillText(b.lit ? `${b.name} ✓` : b.name, 0, 30);
    mgCtx.restore();
  }

  // 經驗火球
  for (const orb of s.orbs) {
    mgCtx.fillStyle = '#fef08a';
    mgCtx.beginPath(); mgCtx.arc(orb.x, orb.y, 6, 0, Math.PI * 2); mgCtx.fill();
    mgCtx.fillStyle = '#f59e0b';
    mgCtx.beginPath(); mgCtx.arc(orb.x, orb.y, 3, 0, Math.PI * 2); mgCtx.fill();
  }

  // 定向導引線
  if (s.compassTimer > 0) {
    let nearest = s.boss || null, bd = Infinity;
    if (!nearest) {
      for (const b of s.beacons) {
        if (!b.lit) {
          const d = Math.hypot(b.x - s.player.x, b.y - s.player.y);
          if (d < bd) { bd = d; nearest = b; }
        }
      }
    }
    if (nearest) {
      mgCtx.save();
      mgCtx.strokeStyle = s.boss ? '#fb7185' : '#fbbf24';
      mgCtx.lineWidth = 3;
      mgCtx.setLineDash([8, 8]);
      mgCtx.lineDashOffset = -ts / 22;
      mgCtx.beginPath(); mgCtx.moveTo(s.player.x, s.player.y); mgCtx.lineTo(nearest.x, nearest.y); mgCtx.stroke();
      mgCtx.restore();
    }
  }

  // 繩結束縛波
  if (s.ropeRing > 0) {
    mgCtx.strokeStyle = `rgba(56, 189, 248, ${s.ropeRing})`;
    mgCtx.lineWidth = 5;
    mgCtx.beginPath(); mgCtx.arc(s.player.x, s.player.y, (1 - s.ropeRing) * 200 + 25, 0, Math.PI * 2); mgCtx.stroke();
  }

  // 迷霧影團
  for (const en of s.enemies) {
    mgCtx.save();
    mgCtx.translate(en.x, en.y);
    mgCtx.fillStyle = en.frozen > 0 ? '#38bdf8' : '#7c3aed';
    mgCtx.beginPath();
    for (let k = 0; k < 10; k++) {
      const ang = (k / 10) * Math.PI * 2 + ts / 400;
      const rr = k % 2 === 0 ? en.r : en.r * 0.68;
      if (k === 0) mgCtx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else mgCtx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    mgCtx.closePath(); mgCtx.fill();
    mgCtx.fillStyle = '#fef08a';
    mgCtx.beginPath(); mgCtx.arc(-5, -2, 2.5, 0, Math.PI * 2); mgCtx.arc(5, -2, 2.5, 0, Math.PI * 2); mgCtx.fill();
    mgCtx.restore();
  }

  // 迷霧守護者 Boss
  if (s.boss) {
    const boss = s.boss;
    mgCtx.save();
    mgCtx.translate(boss.x, boss.y);
    mgCtx.fillStyle = 'rgba(225, 29, 72, 0.22)';
    mgCtx.beginPath(); mgCtx.arc(0, 0, boss.r + 12 + pulse * 6, 0, Math.PI * 2); mgCtx.fill();
    mgCtx.fillStyle = boss.frozen > 0 ? '#0284c7' : '#581c87';
    mgCtx.strokeStyle = '#f43f5e'; mgCtx.lineWidth = 3;
    mgCtx.beginPath();
    for (let k = 0; k < 14; k++) {
      const ang = (k / 14) * Math.PI * 2 - ts / 350;
      const rr = k % 2 === 0 ? boss.r : boss.r * 0.74;
      if (k === 0) mgCtx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else mgCtx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    mgCtx.closePath(); mgCtx.fill(); mgCtx.stroke();
    mgCtx.fillStyle = '#fde047';
    mgCtx.beginPath(); mgCtx.arc(-9, -4, 4, 0, Math.PI * 2); mgCtx.arc(9, -4, 4, 0, Math.PI * 2); mgCtx.fill();
    mgCtx.font = '18px sans-serif'; mgCtx.textAlign = 'center';
    mgCtx.fillText('👑', 0, -boss.r - 4);
    mgCtx.restore();
  }

  // Boss 紫球彈幕
  for (const sh of s.bossShots) {
    mgCtx.fillStyle = '#e879f9';
    mgCtx.strokeStyle = '#ffffff'; mgCtx.lineWidth = 2;
    mgCtx.beginPath(); mgCtx.arc(sh.x, sh.y, 8, 0, Math.PI * 2); mgCtx.fill(); mgCtx.stroke();
  }

  // 火把火球
  for (const b of s.bolts) {
    mgCtx.fillStyle = '#fde047';
    mgCtx.beginPath(); mgCtx.arc(b.x, b.y, 6, 0, Math.PI * 2); mgCtx.fill();
  }

  // 主角
  mgCtx.save();
  mgCtx.translate(s.player.x, s.player.y);
  if (s.player.invuln <= 0 || Math.floor(ts / 80) % 2 === 0) {
    mgCtx.strokeStyle = '#4ade80'; mgCtx.lineWidth = 2.5;
    mgCtx.beginPath(); mgCtx.arc(0, 0, 21, 0, Math.PI * 2); mgCtx.stroke();
    mgCtx.fillStyle = '#fde68a';
    mgCtx.beginPath(); mgCtx.arc(0, 0, 17, 0, Math.PI * 2); mgCtx.fill();
    mgCtx.font = '20px sans-serif'; mgCtx.textAlign = 'center'; mgCtx.textBaseline = 'middle';
    mgCtx.fillText('🐺', 0, 1);
  }
  mgCtx.restore();

  // 浮動傷害數字
  for (const fl of s.floats) {
    mgCtx.fillStyle = fl.color;
    mgCtx.font = '900 13px Inter, sans-serif';
    mgCtx.textAlign = 'center';
    mgCtx.fillText(fl.txt, fl.x, fl.y);
  }

  mgCtx.restore();

  // 頂部 XP 條（營火成長）
  mgCtx.fillStyle = 'rgba(0,0,0,0.5)';
  mgCtx.fillRect(10, 10, w - 20, 14);
  mgCtx.fillStyle = '#fbbf24';
  mgCtx.fillRect(10, 10, (w - 20) * (s.xp / s.xpNeed), 14);
  mgCtx.fillStyle = '#ffffff';
  mgCtx.font = 'bold 10px Inter, sans-serif';
  mgCtx.textAlign = 'center';
  mgCtx.fillText(`能量 Lv.${s.xpLv}（XP ${s.xp}/${s.xpNeed}）`, w / 2, 20);

  // 小狼體力條（練習場與技能章試煉用的是獨立體力，不會扣主線）
  const hpPct = Math.max(0, Math.min(1, s.player.hp / s.player.maxHp));
  mgCtx.fillStyle = 'rgba(0,0,0,0.5)';
  mgCtx.fillRect(10, 28, w - 20, 12);
  mgCtx.fillStyle = hpPct < 0.3 ? '#ef4444' : '#4ade80';
  mgCtx.fillRect(10, 28, (w - 20) * hpPct, 12);
  mgCtx.fillStyle = '#ffffff';
  mgCtx.font = 'bold 9px "Noto Sans TC", sans-serif';
  mgCtx.fillText(`❤️ 體力 ${Math.round(s.player.hp)} / ${s.player.maxHp}${s.liveHp ? '' : '（練習用，不扣主線）'}`, w / 2, 37);

  // Boss 血條
  if (s.boss) {
    const bw = w - 40;
    mgCtx.fillStyle = 'rgba(0,0,0,0.65)';
    mgCtx.beginPath(); mgCtx.roundRect(20, 46, bw, 16, 8); mgCtx.fill();
    mgCtx.fillStyle = '#e11d48';
    mgCtx.beginPath(); mgCtx.roundRect(20, 46, bw * Math.max(0, s.boss.hp / s.boss.maxHp), 16, 8); mgCtx.fill();
    mgCtx.fillStyle = '#ffffff';
    mgCtx.font = 'bold 10px "Noto Sans TC", sans-serif';
    mgCtx.fillText(`👑 迷霧守護者 ${Math.max(0, Math.ceil(s.boss.hp))} / ${s.boss.maxHp}`, w / 2, 57);
  }

  // 搖桿提示
  const jx = live.mgJoy.active ? live.mgJoy.bx : 58;
  const jy = live.mgJoy.active ? live.mgJoy.by : h - 58;
  mgCtx.fillStyle = 'rgba(255,255,255,0.14)';
  mgCtx.strokeStyle = 'rgba(251,191,36,0.6)';
  mgCtx.lineWidth = 2;
  mgCtx.beginPath(); mgCtx.arc(jx, jy, 32, 0, Math.PI * 2); mgCtx.fill(); mgCtx.stroke();
  mgCtx.fillStyle = 'rgba(251,191,36,0.88)';
  mgCtx.beginPath(); mgCtx.arc(live.mgJoy.active ? jx + live.mgJoy.vx * 22 : jx, live.mgJoy.active ? jy + live.mgJoy.vy * 22 : jy, 13, 0, Math.PI * 2); mgCtx.fill();

  mgCtx.restore();
}

api.bindVirtualJoystick(mgCanvas, live.mgJoy, () => live.mode === 'minigame' && live.mgKind === 'beacon');
document.getElementById('mg-skill-1').addEventListener('click', () => triggerBeaconSkill(0));
document.getElementById('mg-skill-2').addEventListener('click', () => triggerBeaconSkill(1));
document.getElementById('mg-skill-3').addEventListener('click', () => triggerBeaconSkill(2));

// --- 團康 2：結繩高手試煉（依序點擊 / 拖曳連結繩節點）---
// 結繩遊戲：每一步都是真正的打結步驟，要依正確順序點選，才算學會這個繩結
export const KNOT_BANK = {
  wolf: [
    {
      name: '平結', use: '用途：綁小包裹、包紮三角巾', mnemonic: '口訣：右壓左、左壓右',
      tip: '平結打好時，兩邊繩頭會在同一側，結形平整對稱！',
      steps: ['兩條繩頭交叉，右繩壓在左繩上面', '右繩從下方繞過左繩，打出第一個結', '兩條繩頭再交叉，這次左繩壓在右繩上面', '左繩從下方繞過，打出第二個結', '兩端同時拉緊，檢查繩頭在同一側']
    },
    {
      name: '蝴蝶結', use: '用途：綁鞋帶、綁禮物', mnemonic: '口訣：先打單結，再做兩個兔耳朵',
      tip: '蝴蝶結拉一下繩頭就能解開，是生活中最常用的結！',
      steps: ['兩條鞋帶交叉，打一個單結並拉緊', '一條鞋帶折成一個圈（第一個兔耳朵）', '另一條鞋帶繞過這個圈一圈', '把繞過來的鞋帶從中間的洞推出，做出第二個圈', '抓住兩個圈往兩邊拉緊']
    },
    {
      name: '雙半結', use: '用途：把繩子固定在木樁或欄杆上', mnemonic: '口訣：繞樁一圈，同方向繞兩次',
      tip: '兩個半結要繞同一個方向，推緊後就不容易鬆脫！',
      steps: ['繩子繞過木樁一圈', '繩頭繞過主繩，從圈裡穿出來（第一個半結）', '繩頭往同一個方向再繞主繩一次，穿出來（第二個半結）', '把兩個半結推緊，靠在木樁上']
    }
  ],
  leopard: [
    {
      name: '接繩結', use: '用途：連接兩條粗細不同的繩子', mnemonic: '口訣：粗繩做耳，細繩繞過再塞下',
      tip: '接繩結要用粗繩做繩耳，拉緊後兩條繩頭在同一側！',
      steps: ['把比較粗的繩子折成一個繩耳（U 形）', '細繩從繩耳下方往上穿過', '細繩繞到繩耳的後方一圈', '細繩從自己下方塞過去（不要穿進繩耳）', '拉緊兩條主繩，檢查繩頭在同一側']
    },
    {
      name: '稱人結', use: '用途：救援時做一個不會縮緊的繩圈', mnemonic: '口訣：小兔出洞、繞過大樹、回到洞裡',
      tip: '稱人結是「繩結之王」，做出的繩圈不會越拉越緊！',
      steps: ['在主繩上做一個小圈（兔子洞）', '繩頭從小圈下方穿出來（小兔出洞）', '繩頭繞到主繩後面一圈（繞過大樹）', '繩頭再從小圈穿回去（回到洞裡）', '抓住繩頭和繩圈，拉緊主繩']
    },
    {
      name: '雙套結', use: '用途：把繩子快速綁在旗桿或樹幹上', mnemonic: '口訣：繞一圈交叉，再繞一圈塞進去',
      tip: '雙套結打得快又能調整，搭營帳、綁旗桿都用得到！',
      steps: ['繩子繞過旗桿一圈', '繩頭斜跨過主繩，在旗桿上再繞第二圈', '繩頭從第二圈底下塞進去', '兩端拉緊，形成兩個並排的繩圈']
    }
  ]
};

// 語音輕鬆版：前面的步驟先幫忙完成，只要排最後 3 步
export const knotStart = (k) => (live.state.easy ? Math.max(0, k.steps.length - 3) : 0);

export function initKnotGame(setName) {
  const isTrialKn = !!(live.activeBadgeTrial && live.activeBadgeTrial.stage === 'mg');
  const fullList = KNOT_BANK[setName] || KNOT_BANK.wolf;
  const list = isTrialKn ? fullList.slice(0, 2) : fullList;
  live.mgState = { list, idx: 0, step: knotStart(list[0]), mistakes: 0, hint: false };
  document.getElementById('knot-icon').innerHTML = svgWrap(ART.rope(), 'w-10 h-10');
  document.getElementById('mg-title').textContent = isTrialKn ? `${live.activeBadgeTrial.badge.icon} ${live.activeBadgeTrial.badge.name}・結繩闖關` : '🪢 結繩高手試煉';
  document.getElementById('mg-progress').textContent = `繩結 0 / ${list.length}`;
  renderKnot();
}

export function renderKnot(feedback = '', good = true) {
  const s = live.mgState;
  if (!s || live.mgKind !== 'knot') return;
  const k = s.list[s.idx];
  document.getElementById('mg-sub').textContent = `把【${k.name}】的打法步驟，依正確順序點出來！`;
  document.getElementById('knot-name').textContent = `🪢 ${k.name}`;
  document.getElementById('knot-use').textContent = k.use;
  document.getElementById('knot-mnemonic').textContent = k.mnemonic;
  const isStart = s.step === knotStart(k) && !feedback;
  document.getElementById('knot-count').textContent = `${s.step} / ${k.steps.length}`;
  document.getElementById('knot-done').innerHTML = k.steps.map((t, i) => i < s.step
    ? `<li class="flex gap-2 text-xs font-bold text-emerald-900"><span class="shrink-0 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px]">${i + 1}</span><span>${t}</span></li>`
    : `<li class="flex gap-2 text-xs font-bold text-amber-900/50"><span class="shrink-0 w-5 h-5 rounded-full border-2 border-amber-300 flex items-center justify-center text-[11px]">${i + 1}</span><span>？</span></li>`).join('');
  const remaining = k.steps.map((t, i) => i).filter(i => i >= s.step);
  for (let i = remaining.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [remaining[i], remaining[j]] = [remaining[j], remaining[i]]; }
  document.getElementById('knot-choices').innerHTML = remaining.map(i => `
    <button data-kstep="${i}" type="button" class="w-full text-left px-3 py-2 rounded-xl border-2 ${s.hint && i === s.step ? 'border-emerald-500 bg-emerald-100 animate-pulse' : 'border-amber-300 bg-white hover:bg-amber-100'} active:scale-[0.99] text-sm font-bold text-gray-900">${k.steps[i]}</button>`).join('');
  const fb = document.getElementById('knot-feedback');
  fb.className = `text-xs font-black text-center min-h-[18px] ${good ? 'text-emerald-700' : 'text-rose-700'}`;
  fb.textContent = feedback;
  // 唸出：開場介紹（第一次）＋回饋＋這一步的選項
  const intro = isStart ? `${k.name}。${k.use}。${k.mnemonic}。${s.step > 0 ? `前面 ${s.step} 步已經幫你做好了。` : ''}` : '';
  Speech.say(`${intro}${feedback ? feedback + '。' : ''}下一步是哪一個？${remaining.map((i, n) => `第${n + 1}個，${k.steps[i]}`).join('。')}`);
}

export function handleKnotChoice(i) {
  const s = live.mgState;
  if (live.mode !== 'minigame' || live.mgKind !== 'knot' || !s || s.busy) return;
  const k = s.list[s.idx];
  if (i === s.step) {
    s.step++;
    s.hint = false;
    Sfx.coin();
    if (s.step >= k.steps.length) {
      Sfx.win();
      s.busy = true;
      s.idx++;
      document.getElementById('mg-progress').textContent = `繩結 ${s.idx} / ${s.list.length}`;
      // 這個繩結已完成：直接更新畫面（不能再用 renderKnot，因為 idx 已經指向下一個繩結）
      document.getElementById('knot-count').textContent = `${k.steps.length} / ${k.steps.length}`;
      document.getElementById('knot-done').innerHTML = k.steps.map((t, n) => `<li class="flex gap-2 text-xs font-bold text-emerald-900"><span class="shrink-0 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px]">${n + 1}</span><span>${t}</span></li>`).join('');
      document.getElementById('knot-choices').innerHTML = '';
      const kfb = document.getElementById('knot-feedback');
      kfb.className = 'text-sm font-black text-center min-h-[18px] text-emerald-700';
      kfb.textContent = `✅ 完成【${k.name}】！${k.tip}`;
      const tid = setTimeout(() => {
        if (!live.mgState || live.mgKind !== 'knot') return;
        if (s.idx >= s.list.length) { finishMiniGame('你把每個繩結的打法步驟都排對了，是真正的結繩高手！'); return; }
        s.step = knotStart(s.list[s.idx]); s.busy = false;
        renderKnot();
      }, 1600);
      live.mgTimers.push(tid);
    } else {
      renderKnot('👍 對了！繼續下一步');
    }
  } else {
    s.mistakes++;
    Sfx.hit();
    // 「結繩判定放寬」技能章：答錯後提示正確的下一步
    s.hint = getBadgeBuffs().knotForgive > 0 || s.mistakes >= (live.state.easy ? 2 : 3);
    renderKnot(`❌ 這一步還沒到喔！先想想：${k.mnemonic.replace('口訣：', '')}`, false);
  }
}
document.getElementById('knot-choices').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-kstep]');
  if (btn) handleKnotChoice(parseInt(btn.getAttribute('data-kstep'), 10));
});
// 舊的畫布點擊接口保留為空，避免其他地方呼叫時出錯
export function handleKnotPointer() {}

// --- 團康 3：八方位羅盤定向（即時信號彈夾攻）---
export const COMPASS_DIRS = [
  { label: '北', code: 'N', angle: -Math.PI / 2 },
  { label: '東北', code: 'NE', angle: -Math.PI / 4 },
  { label: '東', code: 'E', angle: 0 },
  { label: '東南', code: 'SE', angle: Math.PI / 4 },
  { label: '南', code: 'S', angle: Math.PI / 2 },
  { label: '西南', code: 'SW', angle: (3 * Math.PI) / 4 },
  { label: '西', code: 'W', angle: Math.PI },
  { label: '西北', code: 'NW', angle: -(3 * Math.PI) / 4 }
];

export function initCompassGame() {
  const targetIdx = Math.floor(Math.random() * 8);
  const isTrialC = !!(live.activeBadgeTrial && live.activeBadgeTrial.stage === 'mg');
  live.mgState = {
    score: 0,
    goal: (isTrialC || live.state.easy) ? 4 : 6,
    targetIdx,
    needleAngle: -Math.PI / 2,
    flare: null
  };
  document.getElementById('mg-title').textContent = '🧭 八方位羅盤定向';
  document.getElementById('mg-sub').textContent = `快點羅盤上的【${COMPASS_DIRS[targetIdx].label}方】發射信號！`;
  document.getElementById('mg-progress').textContent = `0 / ${live.mgState.goal}`;
  if (isTrialC) document.getElementById('mg-title').textContent = `${live.activeBadgeTrial.badge.icon} ${live.activeBadgeTrial.badge.name}・定向闖關`;

  const loop = (ts) => {
    if (live.mode !== 'minigame' || live.mgKind !== 'compass') return;
    drawCompassGame(ts);
    live.mgRaf = requestAnimationFrame(loop);
  };
  live.mgRaf = requestAnimationFrame(loop);
}

export function handleCompassPointer(clientX, clientY) {
  if (live.mode !== 'minigame' || live.mgKind !== 'compass' || !live.mgState) return;
  const r = mgCanvas.getBoundingClientRect();
  const x = clientX - r.left, y = clientY - r.top;
  const cx = r.width / 2, cy = r.height * 0.56;
  const rad = Math.min(r.width, r.height) * 0.34;
  let picked = -1, bestD = 42;
  COMPASS_DIRS.forEach((d, i) => {
    const bx = cx + Math.cos(d.angle) * rad;
    const by = cy + Math.sin(d.angle) * rad;
    const dist = Math.hypot(x - bx, y - by);
    if (dist < bestD) { bestD = dist; picked = i; }
  });
  if (picked < 0) return;

  const dObj = COMPASS_DIRS[picked];
  live.mgState.needleAngle = dObj.angle;
  if (picked === live.mgState.targetIdx) {
    live.mgState.score++;
    live.mgState.flare = { angle: dObj.angle, t: 0 };
    Sfx.coin();
    document.getElementById('mg-progress').textContent = `${live.mgState.score} / ${live.mgState.goal}`;
    showMgToast(`🎯 準確指向【${dObj.label}方】！水牛群成功夾攻！`);
    if (live.mgState.score >= live.mgState.goal) {
      const tid = setTimeout(() => finishMiniGame(`你連續判讀 ${live.mgState.goal} 次八方位羅盤，完美引導狼群與水牛！`), 750);
      live.mgTimers.push(tid);
    } else {
      let next = Math.floor(Math.random() * 8);
      if (next === live.mgState.targetIdx) next = (next + 3) % 8;
      live.mgState.targetIdx = next;
      document.getElementById('mg-sub').textContent = `快點羅盤上的【${COMPASS_DIRS[next].label}方】發射信號！`;
    }
  } else {
    Sfx.hit();
    showMgToast(`那是【${dObj.label}方】，請找【${COMPASS_DIRS[live.mgState.targetIdx].label}方】喔！`);
  }
}

export function drawCompassGame(ts) {
  const s = live.mgState;
  const { w, h, dpr } = api.resizeCanvasToDisplay(mgCanvas);
  mgCtx.save();
  mgCtx.scale(dpr, dpr);

  mgCtx.fillStyle = '#132a1e';
  mgCtx.fillRect(0, 0, w, h);

  // 頂部指令橫幅
  const tDir = COMPASS_DIRS[s.targetIdx];
  mgCtx.fillStyle = '#fef3c7';
  mgCtx.beginPath(); mgCtx.roundRect(18, 16, w - 36, 56, 16); mgCtx.fill();
  mgCtx.fillStyle = '#92400e';
  mgCtx.font = 'bold 12px "Noto Sans TC", sans-serif';
  mgCtx.textAlign = 'center';
  mgCtx.fillText('🐃 灰狼兄弟喊話：快發射信號指向', w / 2, 34);
  mgCtx.fillStyle = '#b91c1c';
  mgCtx.font = '900 22px "Noto Sans TC", sans-serif';
  mgCtx.fillText(`【 ${tDir.label}方 (${tDir.code}) 】`, w / 2, 58);

  const cx = w / 2, cy = h * 0.56;
  const rad = Math.min(w, h) * 0.34;

  // 羅盤外圈與掃描雷達
  mgCtx.fillStyle = '#1b4332';
  mgCtx.strokeStyle = '#fbbf24';
  mgCtx.lineWidth = 4;
  mgCtx.beginPath(); mgCtx.arc(cx, cy, rad + 26, 0, Math.PI * 2); mgCtx.fill(); mgCtx.stroke();

  mgCtx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
  mgCtx.lineWidth = 1.5;
  mgCtx.beginPath(); mgCtx.arc(cx, cy, rad * 0.58, 0, Math.PI * 2); mgCtx.stroke();

  // 磁針
  mgCtx.save();
  mgCtx.translate(cx, cy);
  mgCtx.rotate(s.needleAngle + Math.PI / 2);
  mgCtx.fillStyle = '#ef4444';
  mgCtx.beginPath(); mgCtx.moveTo(0, -rad * 0.62); mgCtx.lineTo(8, 0); mgCtx.lineTo(-8, 0); mgCtx.closePath(); mgCtx.fill();
  mgCtx.fillStyle = '#e5e7eb';
  mgCtx.beginPath(); mgCtx.moveTo(0, rad * 0.45); mgCtx.lineTo(8, 0); mgCtx.lineTo(-8, 0); mgCtx.closePath(); mgCtx.fill();
  mgCtx.fillStyle = '#fbbf24';
  mgCtx.beginPath(); mgCtx.arc(0, 0, 7, 0, Math.PI * 2); mgCtx.fill();
  mgCtx.restore();

  // 信號彈動畫
  if (s.flare) {
    s.flare.t += 0.05;
    const dist = s.flare.t * rad * 1.1;
    mgCtx.fillStyle = '#fde047';
    mgCtx.beginPath();
    mgCtx.arc(cx + Math.cos(s.flare.angle) * dist, cy + Math.sin(s.flare.angle) * dist, 9, 0, Math.PI * 2);
    mgCtx.fill();
    if (s.flare.t > 1) s.flare = null;
  }

  // 八方位按鈕
  COMPASS_DIRS.forEach((d) => {
    const bx = cx + Math.cos(d.angle) * rad;
    const by = cy + Math.sin(d.angle) * rad;
    mgCtx.fillStyle = d.code === 'N' ? '#dc2626' : '#fef3c7';
    mgCtx.strokeStyle = '#fbbf24';
    mgCtx.lineWidth = 2.5;
    mgCtx.beginPath(); mgCtx.arc(bx, by, 23, 0, Math.PI * 2); mgCtx.fill(); mgCtx.stroke();
    mgCtx.fillStyle = d.code === 'N' ? '#ffffff' : '#14532d';
    mgCtx.font = '900 13px "Noto Sans TC", sans-serif';
    mgCtx.textAlign = 'center'; mgCtx.textBaseline = 'middle';
    mgCtx.fillText(d.label, bx, by + 1);
  });

  mgCtx.restore();
}

mgCanvas.addEventListener('pointerdown', (e) => {
  if (live.mode !== 'minigame') return;
  if (live.mgKind === 'knot') handleKnotPointer(e.clientX, e.clientY);
  else if (live.mgKind === 'compass') handleCompassPointer(e.clientX, e.clientY);
});
mgCanvas.addEventListener('pointermove', (e) => {
  if (live.mode === 'minigame' && live.mgKind === 'knot' && e.buttons > 0) {
    handleKnotPointer(e.clientX, e.clientY);
  }
});

// --- 團康 4：金氏遊戲與營火裝備記憶（3 回合）---
export const KIM_ITEMS = [
  { id: 'compass', icon: '🧭', name: '指北針' },
  { id: 'rope', icon: '🪢', name: '童軍繩' },
  { id: 'firstaid', icon: '🩹', name: '急救包' },
  { id: 'torch', icon: '🔥', name: '紅花火把' },
  { id: 'flashlight', icon: '🔦', name: '手電筒' },
  { id: 'honey', icon: '🍯', name: '森林蜂蜜' },
  { id: 'scarf', icon: '🧣', name: '黃領巾' },
  { id: 'flag', icon: '🚩', name: '小隊旗' },
  { id: 'whistle', icon: '🎺', name: '哨子' }
];

export function initKimGame() {
  const isTrialK = !!(live.activeBadgeTrial && live.activeBadgeTrial.stage === 'mg');
  live.mgState = { round: 0, totalRounds: isTrialK ? 2 : 3, targets: [], found: new Set(), phase: 'observe' };
  document.getElementById('mg-title').textContent = isTrialK ? `${live.activeBadgeTrial.badge.icon} ${live.activeBadgeTrial.badge.name}・觀察闖關` : '🔍 金氏遊戲：營火裝備觀察';
  document.getElementById('mg-sub').textContent = '限時記住出現的童軍裝備，再把它們找出來！';
  document.getElementById('mg-progress').textContent = `第 1 / ${live.mgState.totalRounds} 關`;
  startKimRound();
}

export function startKimRound() {
  const s = live.mgState;
  if (!s || live.mgKind !== 'kim') return;
  const isMissingMode = s.round === 2;
  const count = isMissingMode ? 5 : (s.round === 0 ? 3 : 4);
  const shuffled = [...KIM_ITEMS].sort(() => Math.random() - 0.5);
  s.isMissingMode = isMissingMode;
  s.shownItems = shuffled.slice(0, count);
  s.missingItem = isMissingMode ? s.shownItems[0] : null;
  s.targets = isMissingMode ? [s.missingItem] : s.shownItems;
  s.found = new Set();
  s.phase = 'observe';

  const promptEl = document.getElementById('kim-prompt');
  const timerEl = document.getElementById('kim-timer');
  const barEl = document.getElementById('kim-bar');
  const gridEl = document.getElementById('kim-grid');
  const fbEl = document.getElementById('kim-feedback');

  document.getElementById('mg-progress').textContent = `第 ${s.round + 1} / ${s.totalRounds} 關`;
  promptEl.textContent = isMissingMode ? '🕵️ 進階題：記住這 5 樣，待會會少 1 樣！' : `🔥 仔細記住這 ${count} 樣童軍裝備！`;
  fbEl.textContent = '布幔即將蓋上，睜大眼睛觀察喔！';
  Speech.say(`${promptEl.textContent}。有：${s.shownItems.map(it => it.name).join('、')}。`);

  gridEl.innerHTML = s.shownItems.map(it => `
    <div class="p-3 rounded-2xl bg-amber-50 border-2 border-amber-400 flex flex-col items-center justify-center gap-1 shadow-sm">
      <span class="text-3xl">${it.icon}</span>
      <span class="text-xs font-black text-emerald-950">${it.name}</span>
    </div>
  `).join('');

  const duration = 3500 + getBadgeBuffs().kimTimeBonus + (live.state.easy ? 2500 : 0);
  const startTs = performance.now();
  const tick = () => {
    if (live.mode !== 'minigame' || live.mgKind !== 'kim' || s.phase !== 'observe') return;
    const left = Math.max(0, duration - (performance.now() - startTs));
    timerEl.textContent = `${Math.ceil(left / 1000)} 秒`;
    barEl.style.width = `${Math.round((left / duration) * 100)}%`;
    if (left <= 0) {
      renderKimRecall();
    } else {
      const tid = setTimeout(tick, 90);
      live.mgTimers.push(tid);
    }
  };
  tick();
}

export function renderKimRecall() {
  const s = live.mgState;
  if (!s || live.mgKind !== 'kim') return;
  s.phase = 'recall';
  const promptEl = document.getElementById('kim-prompt');
  const timerEl = document.getElementById('kim-timer');
  const gridEl = document.getElementById('kim-grid');
  const fbEl = document.getElementById('kim-feedback');

  promptEl.textContent = s.isMissingMode
    ? '🕵️ 剛剛少了哪一樣裝備？把它點出來！'
    : `🎯 點出剛剛看到的 ${s.targets.length} 樣裝備！`;
  Speech.say(promptEl.textContent);
  timerEl.textContent = s.isMissingMode ? '找出缺少的 1 樣' : `已找 0 / ${s.targets.length}`;
  fbEl.textContent = s.isMissingMode
    ? `目前還留在營火旁：${s.shownItems.slice(1).map(x => x.icon + x.name).join('、')}`
    : '';

  const pool = [...KIM_ITEMS].sort(() => Math.random() - 0.5);
  gridEl.innerHTML = pool.map(it => `
    <button data-kim="${it.id}" type="button" class="p-2.5 rounded-2xl bg-emerald-50 hover:bg-amber-100 active:scale-95 border-2 border-emerald-800/20 flex flex-col items-center justify-center gap-1 transition">
      <span class="text-2xl">${it.icon}</span>
      <span class="text-xs font-black text-emerald-950">${it.name}</span>
    </button>
  `).join('');

  gridEl.querySelectorAll('[data-kim]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (live.mode !== 'minigame' || live.mgKind !== 'kim' || s.phase !== 'recall') return;
      const id = btn.getAttribute('data-kim');
      if (s.found.has(id)) return;
      if (s.targets.some(t => t.id === id)) {
        s.found.add(id);
        Sfx.coin();
        btn.classList.add('bg-emerald-200', 'border-emerald-600');
        timerEl.textContent = `已找 ${s.found.size} / ${s.targets.length}`;
        fbEl.textContent = '✅ 觀察敏銳，找對了！';
        if (s.found.size >= s.targets.length) {
          s.phase = 'done';
          s.round++;
          Sfx.win();
          if (s.round >= s.totalRounds) {
            const tid = setTimeout(() => finishMiniGame(`金氏遊戲 ${s.totalRounds} 關全過！你的童軍觀察力超強！`), 700);
            live.mgTimers.push(tid);
          } else {
            fbEl.textContent = '🎉 過關！準備下一回合…';
            const tid = setTimeout(() => startKimRound(), 850);
            live.mgTimers.push(tid);
          }
        }
      } else {
        Sfx.hit();
        btn.classList.add('bg-rose-200', 'border-rose-500');
        fbEl.textContent = '❌ 這個剛剛不在營火旁喔，再想一下！';
      }
    });
  });
}

export function openArcadeModal() {
  if (api.topModalOpen()) return;
  api.stageTop();
  Sfx.blip();
  arcadeModal.classList.remove('hidden');
  arcadeModal.classList.add('flex');
}

Object.assign(api, {
  stopMiniGame,
  showMgToast,
  finishMiniGame,
  launchMiniGame,
  initBeaconGame,
  openStarfireUpgrade,
  updateBeaconSkillButtons,
  triggerBeaconSkill,
  stepBeaconGame,
  drawBeaconGame,
  knotStart,
  initKnotGame,
  renderKnot,
  handleKnotChoice,
  handleKnotPointer,
  initCompassGame,
  handleCompassPointer,
  drawCompassGame,
  initKimGame,
  startKimRound,
  renderKimRecall,
  openArcadeModal,
});

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  stopMiniGame,
  showMgToast,
  finishMiniGame,
  launchMiniGame,
  initBeaconGame,
  openStarfireUpgrade,
  updateBeaconSkillButtons,
  triggerBeaconSkill,
  stepBeaconGame,
  drawBeaconGame,
  initKnotGame,
  renderKnot,
  handleKnotChoice,
  handleKnotPointer,
  initCompassGame,
  handleCompassPointer,
  drawCompassGame,
  initKimGame,
  startKimRound,
  renderKimRecall,
  openArcadeModal,
});
