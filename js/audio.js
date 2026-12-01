// 音效（Web Audio）與低年級語音朗讀。
import { live } from './live.js';

// 🐣 低年級模式的語音朗讀（瀏覽器內建，不需網路下載）
export const Speech = (() => {
  const ok = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  let voice = null;
  let last = '';
  const pickVoice = () => {
    if (!ok) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /zh[-_](HK|Hant)/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null;
  };
  if (ok) { pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {} }
  const clean = (t) => String(t)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/[「」『』【】《》]/g, '').replace(/[（(]/g, '，').replace(/[）)]/g, '，')
    .replace(/\s+/g, ' ').trim();
  return {
    ok,
    say(text, force = false) {
      if (!ok || (!force && !live.state.easy) || !Sfx.enabled) return;
      last = text;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean(text));
        u.lang = 'zh-TW';
        if (voice) u.voice = voice;
        u.rate = 0.9;
        speechSynthesis.speak(u);
      } catch (e) {}
    },
    // 排在目前這句後面播報，不打斷（戰況、團康提示用）
    add(text) {
      if (!ok || !live.state.easy || !Sfx.enabled || !text) return;
      try {
        const u = new SpeechSynthesisUtterance(clean(text));
        u.lang = 'zh-TW';
        if (voice) u.voice = voice;
        u.rate = 0.95;
        speechSynthesis.speak(u);
      } catch (e) {}
    },
    again() { if (last) this.say(last, true); },
    stop() { if (ok) { try { speechSynthesis.cancel(); } catch (e) {} } }
  };
})();
export const readQ = (q, opts) => `${q}。${opts.map((o, i) => `${'ABC'[i]}，${o}`).join('。')}`;
document.addEventListener('click', (e) => { if (e.target.closest('[data-say-again]')) { e.stopPropagation(); Speech.again(); } });

// =========================================================================
// 1. Web Audio RPG 合成音效
// =========================================================================
export const Sfx = (() => {
  let ctx = null;
  let enabled = true;
  try { enabled = localStorage.getItem('jungle_rpg_sound') !== 'off'; } catch (e) {}
  let bgmTimer = null;
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  });
  let step = 0;
  const notes = [261.63, 329.63, 392.00, 523.25, 392.00, 329.63];

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, dur, type = 'triangle', vol = 0.08) {
    if (!enabled || !ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function startBgm() {
    init();
    if (bgmTimer) clearInterval(bgmTimer);
    bgmTimer = setInterval(() => {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      tone(notes[step % notes.length], 0.35, 'sine', 0.025);
      step++;
    }, 480);
  }

  return {
    init,
    startBgm,
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      try { localStorage.setItem('jungle_rpg_sound', enabled ? 'on' : 'off'); } catch (e) {}
      return enabled;
    },
    blip() { init(); tone(440, 0.05, 'square', 0.04); },
    coin() { init(); tone(659.25, 0.1, 'triangle', 0.09); setTimeout(() => tone(880, 0.14, 'triangle', 0.09), 60); },
    hit() { init(); tone(150, 0.2, 'sawtooth', 0.09); },
    win() {
      init();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.1), i * 90));
    }
  };
})();
