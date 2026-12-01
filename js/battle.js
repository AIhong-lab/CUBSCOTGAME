// 回合制戰鬥與篇章問答。
import { live } from './live.js';
import { api } from './api.js';
import { Sfx, Speech, readQ } from './audio.js';
import { shuffleQ } from './util.js';
import { art, topicArt } from './art.js';
import { STAGES } from '../data/story.js';
import { CUB_QUESTION_POOL } from '../data/questions.js';
import { battlePanel, ovStoryBtn, overlay, quizPanel } from './dom.js';
import { getBadgeBuffs, getEffectiveStats } from './stats.js';

export function startEncounter() {
  const st = STAGES[live.state.stageIdx];
  api.hideAllPanels();
  if (st.type === 'minigame') {
    api.launchMiniGame(st.minigame, { practice: false, knotSet: st.knotSet });
    return;
  }
  if (st.type === 'battle') {
    live.mode = 'battle';
    live.enemyHp = Math.round(st.enemy.hp * (live.state.easy ? 0.7 : 1));
    live.enemyMaxHp = live.enemyHp;
    live.defending = false;
    live.battleLock = false;
    const eImg = document.getElementById('enemy-img');
    const eIco = document.getElementById('enemy-icon');
    if (st.enemy.icon === '🐯') {
      eImg.classList.remove('hidden');
      eIco.classList.add('hidden');
    } else {
      eImg.classList.add('hidden');
      eIco.classList.remove('hidden');
      eIco.innerHTML = art(st.enemy.icon, st.enemy.name, 'w-28 h-28 mx-auto breathe');
    }
    document.getElementById('enemy-name').textContent = st.enemy.name;
    document.getElementById('battle-log').textContent = `遭遇「${st.enemy.name}」！請選擇你的行動！`;
    updateBattleUI();
    battlePanel.classList.remove('hidden');
    battlePanel.classList.add('flex');
  } else {
    live.mode = 'quiz';
    live.quizIdx = 0;
    live.quizScore = 0;
    const extras = CUB_QUESTION_POOL.filter(q => !st.questions.some(sq => sq.q === q.q))
      .sort(() => Math.random() - 0.5);
    live.activeQuizList = [...st.questions, ...extras].slice(0, 3);
    quizPanel.classList.remove('hidden');
    quizPanel.classList.add('flex');
    renderQuizQuestion();
  }
}

export function updateBattleUI() {
  document.getElementById('enemy-hp-txt').textContent = `敵方體力 ${Math.max(0, live.enemyHp)} / ${live.enemyMaxHp}`;
  document.getElementById('enemy-hp-bar').style.width = `${Math.max(0, Math.round((live.enemyHp / live.enemyMaxHp) * 100))}%`;
  api.updateHud();
}

export function playerBattleTurn(action) {
  if (live.mode !== 'battle' || live.battleLock) return;
  live.battleLock = true;
  const st = STAGES[live.state.stageIdx];
  const logEl = document.getElementById('battle-log');
  live.defending = false;

  const eff = getEffectiveStats();
  const bb = eff.buffs;
  if (action === 'atk') {
    const isCrit = Math.random() < bb.critChance;
    const dmg = Math.round((eff.atk + Math.floor(Math.random() * 8)) * (isCrit ? 1.5 : 1));
    live.enemyHp = Math.max(0, live.enemyHp - dmg);
    Sfx.coin();
    logEl.textContent = isCrit
      ? `💥 會心一擊！${live.state.playerName || '毛克利'}造成 ${dmg} 點暴擊傷害！`
      : `🐺 ${live.state.playerName || '毛克利'}勇氣出擊，造成 ${dmg} 點傷害！`;
  } else if (action === 'skill') {
    const dmg = Math.round((eff.atk * (1.45 + bb.skillMult)) + live.state.level * 2);
    live.enemyHp = Math.max(0, live.enemyHp - dmg);
    Sfx.win();
    logEl.textContent = `🐾 呼叫狼群與夥伴聯手支援，造成 ${dmg} 點強力傷害！`;
  } else if (action === 'def') {
    live.defending = true;
    const dh = 10 + bb.defHeal;
    live.state.hp = Math.min(eff.maxHp, live.state.hp + dh);
    Sfx.blip();
    logEl.textContent = `🛡️ 遵守叢林規律穩住陣腳，減傷並恢復 ${dh} HP！`;
  } else if (action === 'heal') {
    if (live.state.honey <= 0) {
      Sfx.hit();
      logEl.textContent = `🍯 森林蜂蜜已經用完了！請選其他行動！`;
      live.battleLock = false;
      return;
    }
    live.state.honey--;
    const hAmt = 40 + (live.state.talent === 'service' ? 12 : 0) + bb.honeyHeal;
    live.state.hp = Math.min(eff.maxHp, live.state.hp + hAmt);
    Sfx.coin();
    logEl.textContent = `🍯 喝下森林蜂蜜，體力恢復 ${hAmt} HP！`;
  }

  updateBattleUI();

  if (live.enemyHp <= 0) {
    setTimeout(() => completeChapter(), 750);
    return;
  }

  // 敵人反擊回合
  setTimeout(() => {
    if (live.mode !== 'battle') return;
    const cEff = getEffectiveStats();
    const rawDmg = Math.round(st.enemy.atk * (live.state.easy ? 0.7 : 1)) + Math.floor(Math.random() * 5);
    const reduced = Math.max(3, rawDmg - Math.floor(cEff.def / 3) - cEff.buffs.enemyDmgRed);
    const finalDmg = live.defending ? Math.max(2, Math.floor(reduced * 0.4)) : reduced;
    live.state.hp = Math.max(0, live.state.hp - finalDmg);
    Sfx.hit();
    logEl.textContent = `💥 ${st.enemy.name} 反擊！${live.state.playerName || '毛克利'}受到 ${finalDmg} 點傷害！`;
    updateBattleUI();

    if (live.state.hp <= 0) {
      setTimeout(() => {
        live.mode = 'gameover';
        api.showOverlay('😵', st.chapter, '體力耗盡了！', '阿克拉扶起你：小狼不怕困難，補滿體力再挑戰一次！', '補滿體力接關 🔄', () => {
          live.state.hp = getEffectiveStats().maxHp;
          live.state.honey = Math.max(2, live.state.honey);
          api.updateHud();
          startEncounter();
        });
      }, 700);
    } else {
      live.battleLock = false;
    }
  }, 650);
}

export function renderQuizQuestion() {
  const qObj = shuffleQ(live.activeQuizList[live.quizIdx % live.activeQuizList.length]);
  live.quizLock = false;
  document.getElementById('quiz-progress').textContent = `答對 ${live.quizScore} / ${live.activeQuizList.length}`;
  document.getElementById('quiz-tag').textContent = qObj.tag;
  document.getElementById('quiz-q').textContent = qObj.q;
  document.getElementById('quiz-art').innerHTML = topicArt(qObj.q, 'w-20 h-20', qObj.tag || '');
  Speech.say(readQ(qObj.q, qObj.opts));
  document.getElementById('quiz-feedback').textContent = '';

  const optsBox = document.getElementById('quiz-opts');
  optsBox.innerHTML = qObj.opts.map((opt, i) => `
    <button data-qopt="${i}" type="button" class="w-full text-left p-3.5 rounded-xl border-2 border-emerald-800/20 bg-emerald-50/70 hover:bg-amber-100 active:scale-[0.99] text-base font-bold text-gray-900 transition">
      ${['A', 'B', 'C'][i]}. ${opt}
    </button>
  `).join('');

  optsBox.querySelectorAll('[data-qopt]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (live.quizLock || live.mode !== 'quiz') return;
      live.quizLock = true;
      const pick = parseInt(btn.getAttribute('data-qopt'), 10);
      const fb = document.getElementById('quiz-feedback');
      if (pick === qObj.ans) {
        live.quizScore++;
        Sfx.coin();
        btn.classList.add('bg-emerald-200', 'border-emerald-600');
        fb.className = 'text-sm font-bold text-emerald-700 min-h-[22px]';
        fb.textContent = '✅ 答對了！真厲害！';
      } else {
        const qPen = Math.max(5, 15 - getBadgeBuffs().quizShield);
        live.state.hp = Math.max(10, live.state.hp - qPen);
        Sfx.hit();
        btn.classList.add('bg-rose-200', 'border-rose-500');
        fb.className = 'text-sm font-bold text-rose-700 min-h-[22px]';
        fb.textContent = `❌ 正確答案是：${qObj.opts[qObj.ans]}（這題稍後會再考一次）`;
        optsBox.querySelector(`[data-qopt="${qObj.ans}"]`).classList.add('bg-emerald-200', 'border-emerald-600');
        api.updateHud();
        // 答錯的題目移到最後重考，避免看完答案馬上原題重答
        const [missed] = live.activeQuizList.splice(live.quizIdx % live.activeQuizList.length, 1);
        live.activeQuizList.push(missed);
      }
      document.getElementById('quiz-progress').textContent = `答對 ${live.quizScore} / ${live.activeQuizList.length}`;

      setTimeout(() => {
        if (live.mode !== 'quiz') return;
        if (live.quizScore >= live.activeQuizList.length) {
          completeChapter();
        } else {
          if (pick === qObj.ans) live.quizIdx++;
          renderQuizQuestion();
        }
      }, pick === qObj.ans ? 1050 : 1900);
    });
  });
}

export function completeChapter() {
  Sfx.win();
  const st = STAGES[live.state.stageIdx];
  live.state.cleared[live.state.stageIdx] = true;
  api.gainLevels(3, '章節通關');
  live.state.honey = Math.min(6, live.state.honey + 1);
  if (!live.state.bag.some(b => b.name === st.reward.name)) {
    live.state.bag.push(st.reward);
  }
  const progSp = api.syncProgressSkillPoints();
  api.grantNextTalentBadge();
  live.state.hp = getEffectiveStats().maxHp;
  api.saveProgress();
  api.updateHud();

  const spTotalGain = 1 + progSp;
  const outroLines = [
    ...st.outro,
    { av: '⬆️', sp: '升級與進程提醒', txt: `冒險升級到 Lv.${live.state.level}（目前級別：${api.getCurrentEarnedRank()}）。記得完成 1 項「📘 進程核章」，探索森林時也可能遇到技能章奇遇喔！` }
  ];

  api.startDialogue(outroLines, () => {
    if (live.state.stageIdx >= STAGES.length - 1) {
      if (!api.isRankCompleted('豹級')) {
        api.showOverlay('🐆', `最終試煉・Lv.${live.state.level}`, '完成豹級進程領取傳奇證書！', '你已完成 12 篇《叢林奇談》主線！只要把「豹級」6 項進程全部核章通過，就能正式成為傳奇豹級小狼並領取證書！', '📘 前往完成豹級進程', () => {
          overlay.classList.add('hidden');
          live.activeBagTab = 'progress';
          api.openBagModal();
        });
        return;
      }
      live.mode = 'victory';
      ovStoryBtn.classList.remove('hidden');
      api.showOverlay('👑', '《叢林奇談》12 篇全破・豹級傳奇', `Lv.${live.state.level} 豹級傳奇小狼・${live.state.playerName || '毛克利'}`, `恭喜【${live.state.squad || '棕小隊'}】的你完成全部 12 篇史詩故事與 5 級幼童軍進程！快領取專屬通關證書或開啟完整故事書回味！`, '🎓 領取專屬通關證書', () => {
        api.openCertModal();
      });
    } else {
      const nextIdx = live.state.stageIdx + 1;
      live.state.stageIdx = nextIdx;
      api.saveProgress();
      api.updateHud();
      live.state.chaptersSinceBadge = (live.state.chaptersSinceBadge || 0) + 1;
      const badgeChance = live.state.chaptersSinceBadge >= 2 ? 1.0 : 0.65;
      const showProgStep = () => {
        const g = api.checkChapterGate(nextIdx);
        const title = g.ok ? '每次升級都要完成 1 項進程！' : `第 ${nextIdx + 1} 篇要先完成【${g.gate.reqRank}】進程！`;
        const sub = g.ok
          ? `你目前級別是「${api.getCurrentEarnedRank()}」。請先到「📘 進程核章」挑戰過關，再從小黃本按「繼續」出發第 ${nextIdx + 1} 篇！`
          : `【${g.gate.reqRank}】進程目前完成 ${g.doneCnt} / ${g.totalCnt} 項${g.lvOk ? '' : `，而且要升到 Lv.${g.gate.minLv}`}。全部核章後才能進入第 ${nextIdx + 1} 篇，點下面的按鈕馬上去小黃本！`;
        const btn = g.ok ? '📘 前往完成進程核章' : `📘 前往【${g.gate.reqRank}】進程核章（${g.doneCnt}/${g.totalCnt}）`;
        api.showOverlay(g.ok ? '⬆️' : '📘', `升級 Lv.${live.state.level}！`, title, sub, btn, () => {
          overlay.classList.add('hidden');
          live.activeBagTab = 'progress';
          api.openBagModal();
        });
      };
      if (!api.maybeTriggerRandomBadgeEvent(badgeChance, `破關升級 Lv.${live.state.level} 時`, showProgStep)) {
        showProgStep();
      }
    }
  }, live.state.stageIdx >= STAGES.length - 1 ? '完成冒險 👑' : '繼續 ▶');
}

Object.assign(api, {
  startEncounter,
  updateBattleUI,
  playerBattleTurn,
  renderQuizQuestion,
  completeChapter,
});

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  startEncounter,
  updateBattleUI,
  playerBattleTurn,
  renderQuizQuestion,
  completeChapter,
});
