// 劇情對話與小狼抉擇。
import { live } from './live.js';
import { api } from './api.js';
import { Sfx, Speech, readQ } from './audio.js';
import { shuffleQ } from './util.js';
import { art, artInner, mowgliInner, sceneArt } from './art.js';
import { CHAPTER_NPCS, STAGES, STORY_CHOICES } from '../data/story.js';
import { overlay, rpgDialogue, sceneCard } from './dom.js';

// =========================================================================
// 4. RPG 劇情對話系統
// =========================================================================
live.dlgFinalLabel = '進入挑戰 ⚔️';
live.dlgChoiceDone = true;

// 🐾 小狼抉擇：每篇遇到角色時，選出符合幼童軍規律的行動
export function storyChoiceLine(idx) {
  const c = STORY_CHOICES[idx];
  return c ? { av: c.av, sp: c.sp, txt: `🐾 小狼抉擇：${c.q}`, choice: c } : null;
}

export function renderDialogueChoice(line) {
  const box = document.getElementById('dlg-choices');
  const nextBtn = document.getElementById('dlg-next');
  const c = line.choice;
  const q = shuffleQ({ q: c.q, opts: [c.ok, ...c.no], ans: 0 });
  live.dlgChoiceDone = false;
  let firstTry = true;
  nextBtn.classList.add('hidden');
  box.classList.remove('hidden');
  box.innerHTML = q.opts.map((o, i) => `
    <button data-dchoice="${i}" type="button" class="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-amber-400/25 border-2 border-amber-300/50 text-sm font-bold text-emerald-50 active:scale-[0.99] transition">${['A', 'B', 'C'][i]}. ${o}</button>`).join('');
  Speech.say(readQ(c.q, q.opts));
  box.onclick = (e) => {
    const btn = e.target.closest('[data-dchoice]');
    if (!btn || live.dlgChoiceDone) return;
    const pick = parseInt(btn.getAttribute('data-dchoice'), 10);
    const textEl = document.getElementById('dlg-text');
    if (pick === q.ans) {
      live.dlgChoiceDone = true;
      Sfx.win();
      btn.classList.add('bg-emerald-500/40', 'border-emerald-300');
      box.querySelectorAll('[data-dchoice]').forEach(b => { b.disabled = true; });
      let reward = '';
      if (firstTry) {
        live.state.honey = Math.min(6, live.state.honey + 1);
        reward = '（第一次就選對，獲得 🍯 森林蜂蜜 +1）';
        api.updateHud();
        api.saveProgress();
      }
      textEl.textContent = `✅ ${c.good}${reward}`;
      Speech.say(c.good);
      nextBtn.classList.remove('hidden');
    } else {
      firstTry = false;
      Sfx.hit();
      btn.classList.add('bg-rose-500/35', 'border-rose-400');
      btn.disabled = true;
      textEl.textContent = `🤔 ${c.hint}再選一次看看！`;
      Speech.say(c.hint);
    }
  };
}
export function startDialogue(lines, onFinish, finalLabel = '進入挑戰 ⚔️') {
  live.mode = 'dialogue';
  live.dlgFinalLabel = finalLabel;
  overlay.classList.add('hidden');
  api.hideAllPanels();
  const st = STAGES[live.state.stageIdx];
  document.getElementById('sc-chapter').textContent = st.chapter;
  {
    const idx = live.state.stageIdx;
    const npc = CHAPTER_NPCS[idx] || CHAPTER_NPCS[0];
    const scChars = [mowgliInner(), st.enemy ? artInner(st.enemy.icon, st.enemy.name) : artInner(npc.icon, npc.name)];
    scChars.vs = !!st.enemy;
    const times = ['night', 'day', 'dusk', 'day', 'night', 'day', 'day', 'dusk', 'dusk', 'day', 'night', 'dawn'];
    document.getElementById('sc-emoji').innerHTML = sceneArt(times[idx] || 'day', scChars);
  }
  sceneCard.classList.remove('hidden');

  live.dlgQueue = lines;
  live.dlgIdx = 0;
  live.dlgCallback = onFinish;
  renderDialogueLine();
  rpgDialogue.classList.remove('hidden');
}

export function renderDialogueLine() {
  const line = live.dlgQueue[live.dlgIdx];
  const choiceBox = document.getElementById('dlg-choices');
  choiceBox.classList.add('hidden');
  choiceBox.innerHTML = '';
  document.getElementById('dlg-next').classList.remove('hidden');
  live.dlgChoiceDone = true;
  document.getElementById('dlg-avatar').innerHTML = art(line.av, line.sp, 'w-14 h-14');
  document.getElementById('dlg-speaker').textContent = line.sp;
  document.getElementById('dlg-text').textContent = line.txt;
  document.getElementById('dlg-page').textContent = `${live.dlgIdx + 1} / ${live.dlgQueue.length}`;
  if (line.choice) renderDialogueChoice(line);
  else Speech.say(`${line.sp}說：${line.txt}`);
  document.getElementById('dlg-next').textContent = live.dlgIdx < live.dlgQueue.length - 1 ? '下一句 ▶' : live.dlgFinalLabel;
  Sfx.blip();
}

document.getElementById('dlg-next').addEventListener('click', () => {
  if (!live.dlgChoiceDone) return; // 還沒做出抉擇
  if (live.dlgIdx < live.dlgQueue.length - 1) {
    live.dlgIdx++;
    renderDialogueLine();
  } else {
    rpgDialogue.classList.add('hidden');
    if (live.dlgCallback) live.dlgCallback();
  }
});

Object.assign(api, {
  storyChoiceLine,
  renderDialogueChoice,
  startDialogue,
  renderDialogueLine,
});

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  storyChoiceLine,
  renderDialogueChoice,
  startDialogue,
  renderDialogueLine,
});
