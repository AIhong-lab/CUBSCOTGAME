// 題目洗牌與 HTML 跳脫。
import { live } from './live.js';

// 題目選項洗牌：正確答案不會永遠在 A；低年級模式只留正確答案和一個錯的（2 選 1）
export function shuffleQ(q) {
  let order = q.opts.map((_, i) => i);
  if (live.state.easy && order.length > 2) {
    const wrong = order.filter(i => i !== q.ans);
    order = [q.ans, wrong[Math.floor(Math.random() * wrong.length)]];
  }
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, opts: order.map(i => q.opts[i]), ans: order.indexOf(q.ans) };
}

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  shuffleQ,
  escapeHtml,
});
