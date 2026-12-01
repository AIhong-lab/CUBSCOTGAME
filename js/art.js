// 毛克利造型與手繪 SVG。
import { live } from './live.js';
import { escapeHtml } from './util.js';

// 毛克利造型（只能扮演毛克利，但可以換膚色、髮型、表情、領巾）
export const AVATAR_KEY = 'jungle_rpg_avatar';
export const AV = {
  skin: [{ label: '淺', c: '#f6d2b0' }, { label: '小麥', c: '#d9a066' }, { label: '深', c: '#9c6236' }],
  hair: [{ id: 'spiky', label: '叢林亂髮' }, { id: 'short', label: '清爽短髮' }, { id: 'cap', label: '幼童軍帽' }],
  face: [{ id: 'smile', label: '微笑' }, { id: 'grin', label: '大笑' }, { id: 'brave', label: '勇敢' }],
  scarf: [{ label: '黃', c: '#f59e0b' }, { label: '紅', c: '#dc2626' }, { label: '藍', c: '#2563eb' }, { label: '綠', c: '#16a34a' }, { label: '紫', c: '#7c3aed' }]
};
export const avatar = { skin: 1, hair: 0, face: 0, scarf: 0 };
try {
  const a = JSON.parse(localStorage.getItem(AVATAR_KEY) || 'null');
  if (a) Object.keys(avatar).forEach(k => { if (Number.isInteger(a[k]) && a[k] >= 0 && a[k] < AV[k].length) avatar[k] = a[k]; });
} catch (e) {}

export function mowgliSVG(a = avatar, cls = 'w-full h-full') {
  const skin = AV.skin[a.skin].c, scarf = AV.scarf[a.scarf].c, hair = AV.hair[a.hair].id, face = AV.face[a.face].id;
  const hc = '#1f1a17';
  const hairSvg = hair === 'spiky'
    ? `<path d="M13 31 Q10 11 32 9 Q54 11 51 31 L47 21 L43 27 L39 18 L34 25 L29 17 L25 25 L20 19 L17 27 Z" fill="${hc}"/>`
    : hair === 'short'
      ? `<path d="M14 29 Q14 11 32 11 Q50 11 50 29 Q46 19 32 19 Q18 19 14 29 Z" fill="${hc}"/>`
      : `<path d="M15 28 Q15 18 32 18 Q49 18 49 28 Z" fill="${hc}"/><path d="M14 24 Q16 7 32 7 Q48 7 50 24 Z" fill="#166534"/><path d="M11 24 Q32 19 53 24 L53 27 Q32 22 11 27 Z" fill="#14532d"/><circle cx="32" cy="15" r="3.2" fill="#fbbf24"/>`;
  const eyes = face === 'brave'
    ? `<path d="M20 28 L28 31" stroke="${hc}" stroke-width="2.2" stroke-linecap="round"/><path d="M44 28 L36 31" stroke="${hc}" stroke-width="2.2" stroke-linecap="round"/><circle cx="25" cy="34" r="2.4" fill="#111827"/><circle cx="39" cy="34" r="2.4" fill="#111827"/>`
    : `<circle cx="25" cy="34" r="2.6" fill="#111827"/><circle cx="39" cy="34" r="2.6" fill="#111827"/><circle cx="26" cy="33" r="0.9" fill="#fff"/><circle cx="40" cy="33" r="0.9" fill="#fff"/>`;
  const mouth = face === 'grin'
    ? `<path d="M26 40 Q32 48 38 40 Z" fill="#7f1d1d"/>`
    : face === 'brave'
      ? `<path d="M27 42 Q32 44 37 42" fill="none" stroke="#7f1d1d" stroke-width="2" stroke-linecap="round"/>`
      : `<path d="M27 41 Q32 46 37 41" fill="none" stroke="#7f1d1d" stroke-width="2" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 64 64" class="${cls}" aria-hidden="true">`
    + `<path d="M12 64 Q14 50 32 49 Q50 50 52 64 Z" fill="#b08d57"/>`
    + `<rect x="28" y="44" width="8" height="7" fill="${skin}"/>`
    + `<circle cx="14" cy="34" r="4" fill="${skin}"/><circle cx="50" cy="34" r="4" fill="${skin}"/>`
    + `<ellipse cx="32" cy="33" rx="17" ry="17" fill="${skin}"/>`
    + hairSvg
    + `<ellipse cx="21" cy="39" rx="3" ry="1.8" fill="#f87171" opacity=".35"/><ellipse cx="43" cy="39" rx="3" ry="1.8" fill="#f87171" opacity=".35"/>`
    + eyes + mouth
    + `<polygon points="19,50 45,50 32,63" fill="${scarf}"/>`
    + `<path d="M19 50 L32 55 L45 50" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>`
    + `<circle cx="32" cy="54" r="2.8" fill="#92400e"/></svg>`;
}


// =========================================================================
// 手繪 SVG 美術（角色、敵人、地圖、阻礙、寶物、場景）— 全部 64×64 座標
// =========================================================================
export const ink = '#1f2937';
export const svgWrap = (inner, cls, vb = '0 0 64 64') => `<svg viewBox="${vb}" class="${cls}" aria-hidden="true">${inner}</svg>`;
export const nest = (inner, x, y, w, h) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 64 64">${inner}</svg>`;
export const mirror = (inner) => `<g transform="matrix(-1 0 0 1 64 0)">${inner}</g>`;
export const mowgliInner = (a = avatar) => mowgliSVG(a).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

export const EYES = {
  normal: (y = 32) => `<circle cx="24" cy="${y}" r="3.4" fill="${ink}"/><circle cx="40" cy="${y}" r="3.4" fill="${ink}"/><circle cx="25.2" cy="${y - 1.2}" r="1.1" fill="#fff"/><circle cx="41.2" cy="${y - 1.2}" r="1.1" fill="#fff"/>`,
  happy: (y = 32) => `<path d="M20 ${y + 1} Q24 ${y - 4} 28 ${y + 1}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/><path d="M36 ${y + 1} Q40 ${y - 4} 44 ${y + 1}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`,
  cat: (iris, y = 32) => `<ellipse cx="24" cy="${y}" rx="4.2" ry="4.6" fill="${iris}"/><ellipse cx="40" cy="${y}" rx="4.2" ry="4.6" fill="${iris}"/><ellipse cx="24" cy="${y}" rx="1.3" ry="3.6" fill="#111"/><ellipse cx="40" cy="${y}" rx="1.3" ry="3.6" fill="#111"/><circle cx="25.4" cy="${y - 1.8}" r="1" fill="#fff"/><circle cx="41.4" cy="${y - 1.8}" r="1" fill="#fff"/>`
};
export const BROW = {
  angry: `<path d="M17 25 L29 29.5" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><path d="M47 25 L35 29.5" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`,
  old: `<path d="M18 27 Q23.5 23 29 27" fill="none" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/><path d="M35 27 Q40.5 23 46 27" fill="none" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>`
};
export const MOUTH = {
  smile: (c = ink) => `<path d="M32 42.5 V45 M27 45 Q29.5 48 32 45 Q34.5 48 37 45" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,
  fangs: () => MOUTH.smile() + `<path d="M27.6 45.6 L29 50 L30.6 46.6 Z M36.4 45.6 L35 50 L33.4 46.6 Z" fill="#fff" stroke="${ink}" stroke-width=".6"/>`,
  growl: () => `<path d="M25 45 Q32 53 39 45 Q32 48 25 45 Z" fill="#7f1d1d" stroke="${ink}" stroke-width="1.2"/><path d="M27 45.6 L28.4 49 L29.8 46.4 Z M37 45.6 L35.6 49 L34.2 46.4 Z" fill="#fff"/>`,
  grin: () => `<path d="M24 45 Q32 54 40 45 Z" fill="#7f1d1d"/><path d="M25.5 45.6 H38.5" stroke="#fff" stroke-width="2"/>`
};

export function beast(o) {
  let s = o.behind || '';
  if (o.ear === 'pointy') s += `<path d="M13 28 L17 5 L30 18 Z" fill="${o.fur}"/><path d="M51 28 L47 5 L34 18 Z" fill="${o.fur}"/><path d="M16.5 23 L18.5 11 L26 18.5 Z" fill="${o.earIn}"/><path d="M47.5 23 L45.5 11 L38 18.5 Z" fill="${o.earIn}"/>`;
  else if (o.ear === 'round') s += `<circle cx="15" cy="18" r="8.5" fill="${o.fur}"/><circle cx="49" cy="18" r="8.5" fill="${o.fur}"/><circle cx="15" cy="18" r="4.6" fill="${o.earIn}"/><circle cx="49" cy="18" r="4.6" fill="${o.earIn}"/>`;
  if (o.ruff) s += `<path d="M12 36 L3 41 L12 44 L5 50 L17 48 Z" fill="${o.fur}"/><path d="M52 36 L61 41 L52 44 L59 50 L47 48 Z" fill="${o.fur}"/>`;
  s += `<ellipse cx="32" cy="35" rx="22" ry="20" fill="${o.fur}"/>`;
  s += o.marks || '';
  s += `<ellipse cx="32" cy="${o.my || 44}" rx="${o.mw || 12}" ry="${o.mh || 9}" fill="${o.muzzle}"/>`;
  s += o.eyes + (o.brow || '');
  s += o.nose ?? `<path d="M28.5 39 Q32 37.5 35.5 39 Q34 42.5 32 42.5 Q30 42.5 28.5 39 Z" fill="${ink}"/>`;
  s += o.mouth ?? MOUTH.smile();
  s += o.front || '';
  return s;
}

export function snake(c) {
  return `${c.hood ? `<ellipse cx="30" cy="22" rx="19" ry="16" fill="${c.dark}"/><path d="M24 30 Q30 35 36 30" stroke="${c.mark}" stroke-width="2" fill="none"/>` : ''}`
    + `<ellipse cx="32" cy="53" rx="25" ry="9" fill="${c.dark}"/><ellipse cx="32" cy="51" rx="18" ry="6" fill="${c.body}"/>`
    + `<g fill="${c.mark}"><ellipse cx="15" cy="54" rx="3" ry="2"/><ellipse cx="25" cy="58" rx="3" ry="2"/><ellipse cx="40" cy="58" rx="3" ry="2"/><ellipse cx="50" cy="53" rx="3" ry="2"/></g>`
    + `<path d="M38 50 Q46 36 35 26 Q28 20 30 16" fill="none" stroke="${c.dark}" stroke-width="12" stroke-linecap="round"/>`
    + `<path d="M38 50 Q46 36 35 26" fill="none" stroke="${c.belly}" stroke-width="4" stroke-linecap="round"/>`
    + `<ellipse cx="30" cy="16" rx="13" ry="10" fill="${c.dark}"/><ellipse cx="30" cy="20" rx="8" ry="4.5" fill="${c.body}"/>`
    + `<circle cx="24" cy="14" r="3.6" fill="${c.eye}"/><circle cx="36" cy="14" r="3.6" fill="${c.eye}"/><ellipse cx="24" cy="14" rx="1.1" ry="2.8" fill="#111"/><ellipse cx="36" cy="14" rx="1.1" ry="2.8" fill="#111"/>`
    + `<path d="M20 12.5 Q24 9.5 28 12.5 Z M32 12.5 Q36 9.5 40 12.5 Z" fill="${c.dark}"/>`
    + `<path d="M25 21 Q30 23.5 35 21" stroke="${c.mark}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`
    + `<path d="M30 24 V29 L28 31.5 M30 29 L32 31.5" stroke="#dc2626" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
}

export function person(o) {
  return (o.hairBack || '')
    + `<path d="M12 64 Q14 50 32 49 Q50 50 52 64 Z" fill="${o.robe}"/>` + (o.sash || '')
    + `<rect x="28" y="44" width="8" height="7" fill="${o.skin}"/>`
    + `<circle cx="16" cy="34" r="3.6" fill="${o.skin}"/><circle cx="48" cy="34" r="3.6" fill="${o.skin}"/>`
    + `<ellipse cx="32" cy="32" rx="15.5" ry="16.5" fill="${o.skin}"/>`
    + (o.beard || '') + (o.hair || '') + o.eyes + (o.brow || '')
    + `<ellipse cx="22" cy="38" rx="2.6" ry="1.6" fill="#f87171" opacity=".3"/><ellipse cx="42" cy="38" rx="2.6" ry="1.6" fill="#f87171" opacity=".3"/>`
    + (o.mouth ?? `<path d="M27.5 41 Q32 45 36.5 41" fill="none" stroke="#7f1d1d" stroke-width="2" stroke-linecap="round"/>`)
    + (o.front || '');
}

export const ART = {
  // ---- 叢林朋友 ----
  akela: () => beast({ fur: '#8a94a3', earIn: '#e9b8b8', ear: 'pointy', ruff: 1, muzzle: '#f1f5f9', eyes: EYES.normal(), brow: BROW.old, marks: `<path d="M32 16 L27.5 30 L32 35 L36.5 30 Z" fill="#cbd5e1"/>` }),
  raksha: () => beast({ fur: '#9c8577', earIn: '#f3c3b5', ear: 'pointy', ruff: 1, muzzle: '#f5ede6', eyes: EYES.happy(), marks: `<path d="M32 16 L28 30 L32 34 L36 30 Z" fill="#c9b5a8"/>` }),
  greywolf: () => beast({ fur: '#a7b1bd', earIn: '#f1c0c0', ear: 'pointy', ruff: 1, muzzle: '#f8fafc', eyes: EYES.normal() }),
  baloo: () => beast({ fur: '#8d6e63', earIn: '#5d4037', ear: 'round', muzzle: '#d7ccc8', mw: 13, mh: 10, eyes: EYES.happy(), nose: `<ellipse cx="32" cy="40" rx="5" ry="3.4" fill="#3e2723"/>`, front: `<path d="M24 17 Q28 12 32 16 Q36 12 40 17" fill="none" stroke="#6d4c41" stroke-width="2" stroke-linecap="round"/>` }),
  bagheera: () => beast({ fur: '#2b2d42', earIn: '#565a7a', ear: 'round', muzzle: '#3c3f5c', eyes: EYES.cat('#a3e635'), nose: `<path d="M28.5 39 Q32 37.5 35.5 39 Q34 42.5 32 42.5 Q30 42.5 28.5 39 Z" fill="#8b8fb0"/>`, mouth: MOUTH.smile('#9ca3c7'), marks: `<g fill="#1d1f31"><circle cx="22" cy="21" r="2.2"/><circle cx="42" cy="21" r="2.2"/><circle cx="15" cy="38" r="2"/><circle cx="49" cy="38" r="2"/><circle cx="32" cy="18" r="1.8"/></g>`, front: `<path d="M22 45 L12 43 M22 47 L13 48 M42 45 L52 43 M42 47 L51 48" stroke="#9ca3c7" stroke-width="1" stroke-linecap="round"/>` }),
  kaa: () => snake({ dark: '#4d7c0f', body: '#84cc16', belly: '#d9f99d', mark: '#365314', eye: '#fef08a' }),
  cobra: () => snake({ dark: '#cbd5e1', body: '#f1f5f9', belly: '#ffffff', mark: '#94a3b8', eye: '#f87171', hood: 1 }),
  hathi: () => `<ellipse cx="12" cy="32" rx="12" ry="16" fill="#9ca3af"/><ellipse cx="52" cy="32" rx="12" ry="16" fill="#9ca3af"/><ellipse cx="12" cy="32" rx="7.5" ry="11" fill="#f3c4c4" opacity=".55"/><ellipse cx="52" cy="32" rx="7.5" ry="11" fill="#f3c4c4" opacity=".55"/>`
    + `<ellipse cx="32" cy="30" rx="17" ry="18" fill="#b0b7c3"/>`
    + `<path d="M28 43 Q21 47 18 53 Q24 51 29.5 47 Z M36 43 Q43 47 46 53 Q40 51 34.5 47 Z" fill="#fffbeb" stroke="#d6d3d1" stroke-width=".8"/>`
    + `<path d="M27 37 Q25.5 52 30 58 Q34 62 37.5 57 Q34 56 34 50 Q35 44 37 37 Z" fill="#b0b7c3"/>`
    + `<path d="M29 45 h5 M29.5 49 h4.5 M30.5 53 h4" stroke="#8b93a1" stroke-width="1.2" stroke-linecap="round"/>`
    + EYES.normal(29) + BROW.old.replace(/27/g, '24').replace(/23(?=\s)/g, '20'),
  buffalo: () => `<path d="M18 22 Q3 21 4 7 Q10 16 22 16 Z" fill="#e7e5e4"/><path d="M46 22 Q61 21 60 7 Q54 16 42 16 Z" fill="#e7e5e4"/>`
    + `<ellipse cx="11" cy="31" rx="7" ry="4" fill="#3f3f46" transform="rotate(-20 11 31)"/><ellipse cx="53" cy="31" rx="7" ry="4" fill="#3f3f46" transform="rotate(20 53 31)"/>`
    + `<path d="M17 20 Q32 11 47 20 Q51 36 45 48 Q32 58 19 48 Q13 36 17 20 Z" fill="#3f3f46"/><path d="M25 18 Q32 11 39 18 Q32 23 25 18 Z" fill="#27272a"/>`
    + `<ellipse cx="32" cy="47" rx="11" ry="8" fill="#a8a29e"/><ellipse cx="28" cy="47" rx="1.8" ry="2.4" fill="#27272a"/><ellipse cx="36" cy="47" rx="1.8" ry="2.4" fill="#27272a"/>`
    + `<circle cx="24" cy="32" r="3.6" fill="#fff"/><circle cx="40" cy="32" r="3.6" fill="#fff"/><circle cx="24.6" cy="32.6" r="2" fill="#111"/><circle cx="40.6" cy="32.6" r="2" fill="#111"/>`,
  kite: () => mirror(`<path d="M30 34 Q14 22 2 30 Q12 34 16 42 Q24 38 30 42 Z" fill="#92400e"/>`) + `<path d="M30 34 Q14 22 2 30 Q12 34 16 42 Q24 38 30 42 Z" fill="#92400e"/>`
    + `<ellipse cx="32" cy="41" rx="12" ry="14" fill="#b45309"/><ellipse cx="32" cy="45" rx="7" ry="9" fill="#fde68a"/>`
    + `<circle cx="32" cy="22" r="12" fill="#78350f"/><ellipse cx="32" cy="25" rx="8" ry="6.5" fill="#d97706"/>`
    + `<circle cx="27" cy="20" r="2.8" fill="#fbbf24"/><circle cx="37" cy="20" r="2.8" fill="#fbbf24"/><circle cx="27.4" cy="20.4" r="1.4" fill="#111"/><circle cx="37.4" cy="20.4" r="1.4" fill="#111"/>`
    + `<path d="M29 25 Q32 22.5 35 25 Q33.5 31.5 30 30.5 Q31.5 27.5 29 25 Z" fill="#facc15"/>`,
  owl: () => `<path d="M14 22 L12 5 L25 15 Z M50 22 L52 5 L39 15 Z" fill="#8b5e34"/><ellipse cx="32" cy="38" rx="20" ry="22" fill="#8b5e34"/>`
    + `<path d="M12 36 Q7 50 18 57 Q16 46 18 38 Z" fill="#6b4423"/>` + mirror(`<path d="M12 36 Q7 50 18 57 Q16 46 18 38 Z" fill="#6b4423"/>`)
    + `<ellipse cx="32" cy="49" rx="11" ry="9" fill="#d6b88b"/><path d="M27 46 q2 2 4 0 M33 46 q2 2 4 0 M30 51 q2 2 4 0" stroke="#8b5e34" stroke-width="1.3" fill="none"/>`
    + `<circle cx="24" cy="30" r="9" fill="#f5e6c8"/><circle cx="40" cy="30" r="9" fill="#f5e6c8"/><circle cx="24" cy="30" r="5.5" fill="#fbbf24"/><circle cx="40" cy="30" r="5.5" fill="#fbbf24"/><circle cx="24" cy="30" r="3" fill="#111"/><circle cx="40" cy="30" r="3" fill="#111"/><circle cx="25.3" cy="28.6" r="1.1" fill="#fff"/><circle cx="41.3" cy="28.6" r="1.1" fill="#fff"/>`
    + `<path d="M29.5 35 L34.5 35 L32 41 Z" fill="#f59e0b"/><path d="M26 59 v3 M29 59 v3 M35 59 v3 M38 59 v3" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>`,
  messua: () => person({ skin: '#d9a066', robe: '#db2777', eyes: EYES.happy(33),
    hairBack: `<path d="M13 34 Q11 10 32 9 Q53 10 51 34 L53 57 Q32 61 11 57 Z" fill="#1f1a17"/>`,
    sash: `<path d="M22 50 L44 64 L36 64 L18 52 Z" fill="#fbbf24"/>`,
    hair: `<path d="M17 28 Q18 13 32 13 Q46 13 47 28 Q42 18 32 19 Q22 18 17 28 Z" fill="#1f1a17"/><circle cx="32" cy="23" r="1.5" fill="#dc2626"/>`,
    front: `<circle cx="16.5" cy="38.5" r="1.8" fill="#fbbf24"/><circle cx="47.5" cy="38.5" r="1.8" fill="#fbbf24"/>` }),
  elder: () => person({ skin: '#c68a5a', robe: '#f5f5f4', eyes: EYES.normal(31),
    beard: `<path d="M17 34 Q19 57 32 59 Q45 57 47 34 Q41 45 32 45 Q23 45 17 34 Z" fill="#e7e5e4"/><path d="M24 40.5 Q32 36.5 40 40.5 Q32 43 24 40.5 Z" fill="#d6d3d1"/>`,
    hair: `<path d="M14 25 Q14 7 32 7 Q50 7 50 25 Q32 19 14 25 Z" fill="#f59e0b"/><path d="M18 21 Q32 11 46 21" stroke="#d97706" stroke-width="2" fill="none"/><circle cx="32" cy="16" r="2.6" fill="#dc2626"/>`,
    brow: `<path d="M19 26 Q24 23 29 26 M35 26 Q40 23 45 26" stroke="#e7e5e4" stroke-width="2.4" fill="none" stroke-linecap="round"/>`, mouth: '' }),
  sorcerer: () => person({ skin: '#c68a5a', robe: '#6d28d9', eyes: EYES.normal(31),
    beard: `<path d="M20 38 Q22 60 32 62 Q42 60 44 38 Q38 46 32 46 Q26 46 20 38 Z" fill="#475569"/>`,
    hair: `<path d="M13 26 L32 0 L51 26 Q32 21 13 26 Z" fill="#4c1d95"/><circle cx="26" cy="15" r="1.6" fill="#fde047"/><circle cx="36" cy="9" r="1.3" fill="#fde047"/><circle cx="38" cy="19" r="1.6" fill="#fde047"/>`,
    brow: BROW.angry.replace(/25/g, '24').replace(/29\.5/g, '28.5'), mouth: `<path d="M27.5 43 Q32 40.5 36.5 43" fill="none" stroke="#7f1d1d" stroke-width="2" stroke-linecap="round"/>` }),
  rainbow: () => ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'].map((c, i) => { const r = 27 - i * 4; return `<path d="M${32 - r} 50 A${r} ${r} 0 0 1 ${32 + r} 50" stroke="${c}" stroke-width="4.2" fill="none"/>`; }).join('')
    + `<g fill="#fff"><circle cx="8" cy="51" r="6.5"/><circle cx="15" cy="53" r="5.5"/><circle cx="56" cy="51" r="6.5"/><circle cx="49" cy="53" r="5.5"/></g>`,
  treasure: () => `<rect x="10" y="30" width="44" height="24" rx="3" fill="#92400e"/><path d="M10 30 Q10 16 32 16 Q54 16 54 30 Z" fill="#b45309"/><rect x="10" y="28" width="44" height="4" fill="#fbbf24"/><rect x="29" y="16" width="6" height="38" fill="#fbbf24"/><rect x="27.5" y="32" width="9" height="9" rx="2" fill="#fde68a" stroke="#92400e"/><circle cx="20" cy="23" r="2.6" fill="#22d3ee"/><circle cx="44" cy="23" r="2.6" fill="#f472b6"/><path d="M52 6 l1.6 4.2 4.2 1.6 -4.2 1.6 -1.6 4.2 -1.6 -4.2 -4.2 -1.6 4.2 -1.6 Z" fill="#fef08a"/><path d="M10 8 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1 Z" fill="#fef08a"/>`,

  // ---- 敵人 ----
  tiger: () => beast({ fur: '#f08c2b', earIn: '#fff7ed', ear: 'round', ruff: 1, muzzle: '#fff7ed', mw: 14, mh: 10, eyes: EYES.cat('#facc15'), brow: BROW.angry, mouth: MOUTH.fangs(),
    marks: `<g stroke="${ink}" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M32 16 V22 M26 17 L28 23 M38 17 L36 23"/><path d="M11 30 L18 32 M10 36 L17 36.5 M53 30 L46 32 M54 36 L47 36.5"/></g>` }),
  monkey: () => beast({ fur: '#7b4a2c', ear: 'none', muzzle: '#f0c9a0', mw: 10, mh: 8, eyes: EYES.normal(31), brow: BROW.angry, mouth: MOUTH.grin(),
    behind: `<circle cx="9" cy="36" r="7.5" fill="#7b4a2c"/><circle cx="55" cy="36" r="7.5" fill="#7b4a2c"/><circle cx="9" cy="36" r="4" fill="#f0c9a0"/><circle cx="55" cy="36" r="4" fill="#f0c9a0"/>`,
    marks: `<path d="M32 23 C22 17 13 27 18 38 C21 48 27 53 32 53 C37 53 43 48 46 38 C51 27 42 17 32 23 Z" fill="#f0c9a0"/>`,
    nose: `<circle cx="30" cy="41" r="1.2" fill="${ink}"/><circle cx="34" cy="41" r="1.2" fill="${ink}"/>`,
    front: `<path d="M25 17 Q29 8 32 15 Q35 8 39 17" fill="#7b4a2c"/>` }),
  dhole: () => beast({ fur: '#c2512b', earIn: '#7f1d1d', ear: 'pointy', ruff: 1, muzzle: '#f6d5b8', eyes: EYES.cat('#fbbf24'), brow: BROW.angry, mouth: MOUTH.growl() }),
  jackal: () => beast({ fur: '#c9a26b', earIn: '#8a6a3f', ear: 'pointy', muzzle: '#f5e6c8', mw: 10, mh: 10, my: 45, eyes: EYES.normal(), brow: BROW.angry, mouth: MOUTH.fangs() }),
  boar: () => beast({ fur: '#5d4037', earIn: '#a1887f', ear: 'pointy', muzzle: '#e8a598', my: 45, mw: 11, mh: 8, eyes: EYES.normal(31), brow: BROW.angry,
    nose: `<ellipse cx="28.5" cy="45" rx="1.8" ry="2.4" fill="#7f1d1d"/><ellipse cx="35.5" cy="45" rx="1.8" ry="2.4" fill="#7f1d1d"/>`,
    mouth: `<path d="M22 50 Q18.5 44.5 21 40 Q23 45.5 25.5 48.5 Z M42 50 Q45.5 44.5 43 40 Q41 45.5 38.5 48.5 Z" fill="#fffbeb" stroke="${ink}" stroke-width=".8"/>`,
    front: `<path d="M24 17 L27 10 L30 15 L32 7 L34 15 L37 10 L40 17 Z" fill="#3e2723"/>` }),
  croc: () => `<circle cx="21" cy="22" r="8" fill="#4d7c0f"/><circle cx="43" cy="22" r="8" fill="#4d7c0f"/>`
    + `<path d="M8 41 Q8 26 21 24 L43 24 Q56 26 56 41 Q56 53 32 55 Q8 53 8 41 Z" fill="#65a30d"/>`
    + `<g fill="#4d7c0f"><circle cx="18" cy="32" r="2"/><circle cx="26" cy="29" r="1.6"/><circle cx="38" cy="29" r="1.6"/><circle cx="46" cy="32" r="2"/></g>`
    + EYES.cat('#facc15', 21).replace(/cx="24"/g, 'cx="21"').replace(/cx="40"/g, 'cx="43"').replace(/cx="25\.4"/g, 'cx="22.4"').replace(/cx="41\.4"/g, 'cx="44.4"')
    + `<path d="M13 15 L26 19 M51 15 L38 19" stroke="#1a2e05" stroke-width="2.6" stroke-linecap="round"/>`
    + `<circle cx="28" cy="36" r="1.6" fill="#1a2e05"/><circle cx="36" cy="36" r="1.6" fill="#1a2e05"/>`
    + `<path d="M13 44 Q32 51 51 44" stroke="#1a2e05" stroke-width="2" fill="none"/>`
    + `<path d="M17 45.2 l2 3.4 l2 -2.8 Z M23.5 47 l2 3.4 l2 -2.8 Z M30 48 l2 3.4 l2 -3.2 Z M36.5 47.2 l2 3.4 l2 -3 Z M43 45.6 l2 3.2 l2 -3 Z" fill="#fff"/>`,
  bat: () => `<path d="M30 30 Q18 14 4 20 Q8 26 6 33 Q12 31 14 37 Q18 33 22 39 Q26 33 30 37 Z" fill="#4c1d95"/>` + mirror(`<path d="M30 30 Q18 14 4 20 Q8 26 6 33 Q12 31 14 37 Q18 33 22 39 Q26 33 30 37 Z" fill="#4c1d95"/>`)
    + `<path d="M24 27 L22 13 L30 22 Z M40 27 L42 13 L34 22 Z" fill="#6d28d9"/><ellipse cx="32" cy="34" rx="10" ry="12" fill="#6d28d9"/>`
    + `<circle cx="28" cy="31" r="2.8" fill="#fde047"/><circle cx="36" cy="31" r="2.8" fill="#fde047"/><circle cx="28" cy="31.4" r="1.3" fill="#111"/><circle cx="36" cy="31.4" r="1.3" fill="#111"/>`
    + `<path d="M24.5 26.5 L30 28.5 M39.5 26.5 L34 28.5" stroke="#2e1065" stroke-width="2" stroke-linecap="round"/><path d="M29 38 l1.2 3.2 l1.2 -3.2 Z M33.6 38 l1.2 3.2 l1.2 -3.2 Z" fill="#fff"/>`,
  wasp: () => `<ellipse cx="21" cy="21" rx="10" ry="6" fill="#e0f2fe" opacity=".9" transform="rotate(-25 21 21)"/><ellipse cx="43" cy="21" rx="10" ry="6" fill="#e0f2fe" opacity=".9" transform="rotate(25 43 21)"/>`
    + `<ellipse cx="32" cy="44" rx="11" ry="14" fill="#facc15"/><path d="M21.6 40 H42.4 M21.4 47 H42.6 M24 53.5 H40" stroke="${ink}" stroke-width="4"/><path d="M29.5 57 L32 63.5 L34.5 57 Z" fill="${ink}"/>`
    + `<circle cx="32" cy="24" r="10" fill="#facc15"/><path d="M28 15 Q24 7 19 8.5 M36 15 Q40 7 45 8.5" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    + `<circle cx="28" cy="24.5" r="2.4" fill="${ink}"/><circle cx="36" cy="24.5" r="2.4" fill="${ink}"/><path d="M24 19.5 L30 21.8 M40 19.5 L34 21.8" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/><path d="M29 29 Q32 27.5 35 29" stroke="${ink}" stroke-width="1.6" fill="none"/>`,
  scorpion: () => `<path d="M32 34 Q31 18 40 11 Q49 6 47 17" fill="none" stroke="#92400e" stroke-width="6" stroke-linecap="round"/><path d="M47 17 L42 15 L45.5 22 Z" fill="#7f1d1d"/>`
    + `<path d="M21 40 Q12 38 10 29 M43 40 Q52 38 54 29" stroke="#a16207" stroke-width="4" fill="none" stroke-linecap="round"/>`
    + `<path d="M10 29 Q3 23 9 18 Q11 24 15 25 Q12 27 10 29 Z" fill="#a16207"/>` + mirror(`<path d="M10 29 Q3 23 9 18 Q11 24 15 25 Q12 27 10 29 Z" fill="#a16207"/>`)
    + `<path d="M21 45 L11 51 M21 49 L13 57 M43 45 L53 51 M43 49 L51 57" stroke="#78350f" stroke-width="2.4" stroke-linecap="round"/>`
    + `<ellipse cx="32" cy="44" rx="12" ry="10" fill="#b45309"/><path d="M24 48 Q32 51 40 48" stroke="#92400e" stroke-width="1.5" fill="none"/>`
    + `<circle cx="28" cy="41" r="2.2" fill="${ink}"/><circle cx="36" cy="41" r="2.2" fill="${ink}"/><path d="M24.5 36.5 L30 38.6 M39.5 36.5 L34 38.6" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`,
  storm: () => `<path d="M12 26 Q32 34 52 26 Q48 34 32 36 Q18 34 12 26 Z" fill="#a5b4fc"/><path d="M18 36 Q32 42 46 36 Q42 44 32 45 Q22 44 18 36 Z" fill="#94a3b8"/><path d="M24 45 Q32 49 40 45 Q37 52 32 53 Q27 52 24 45 Z" fill="#a5b4fc"/><path d="M28 53 Q32 56 36 53 Q34 60 32 62 Q30 58 28 53 Z" fill="#94a3b8"/>`
    + `<path d="M6 21 Q8 9 20 11 Q26 3 36 7 Q48 3 52 13 Q60 14 58 23 Q50 29 32 28 Q12 29 6 21 Z" fill="#64748b"/>`
    + `<circle cx="25" cy="18" r="3" fill="#fff"/><circle cx="39" cy="18" r="3" fill="#fff"/><circle cx="25.5" cy="18.5" r="1.5" fill="#111"/><circle cx="39.5" cy="18.5" r="1.5" fill="#111"/>`
    + `<path d="M20 12.5 L29 15.5 M44 12.5 L35 15.5" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/><path d="M28 24 Q32 22 36 24" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round"/>`
    + `<path d="M54 30 L48 41 L53 41 L47 53 L59 37 L54 37 L59 30 Z" fill="#fde047"/>`,

  // ---- 地圖：地形 ----
  tree0: () => `<rect x="28" y="38" width="8" height="20" rx="3" fill="#7c4a24"/><circle cx="32" cy="26" r="18" fill="#2d6a4f"/><circle cx="19" cy="32" r="12" fill="#40916c"/><circle cx="45" cy="31" r="12" fill="#40916c"/><circle cx="27" cy="20" r="9" fill="#52b788"/><circle cx="41" cy="17" r="6" fill="#74c69d"/>`,
  tree1: () => `<path d="M30 61 Q27 42 34 27" stroke="#8b5a2b" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M34 27 Q20 15 5 23 Q20 21 34 27 Z M34 27 Q44 10 59 16 Q46 18 34 27 Z M34 27 Q30 8 17 6 Q28 15 34 27 Z M34 27 Q50 25 59 37 Q46 29 34 27 Z M34 27 Q20 29 11 41 Q22 31 34 27 Z" fill="#2d6a4f" stroke="#40916c" stroke-width="1.2"/><circle cx="33" cy="30" r="2.6" fill="#7c4a24"/><circle cx="37" cy="29" r="2.4" fill="#7c4a24"/>`,
  tree2: () => `<path d="M32 60 Q12 50 8 28 Q22 36 32 60 Z" fill="#2d6a4f"/><path d="M32 60 Q52 50 56 28 Q42 36 32 60 Z" fill="#2d6a4f"/><path d="M32 60 Q20 34 32 8 Q44 34 32 60 Z" fill="#40916c"/><path d="M32 58 V14" stroke="#74c69d" stroke-width="1.5"/><circle cx="47" cy="22" r="3" fill="#f472b6"/><circle cx="47" cy="22" r="1.2" fill="#fde047"/>`,
  tuft: () => `<path d="M12 50 l2 -7 l2 7 M16 50 l3 -9 l2 9 M46 22 l2 -6 l2 6 M50 22 l2 -4 l1 4" stroke="#74c69d" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  flowers: () => ART.tuft() + `<g fill="#fff"><circle cx="20" cy="26" r="2.6"/><circle cx="25" cy="26" r="2.6"/><circle cx="22.5" cy="22" r="2.6"/><circle cx="22.5" cy="30" r="2.6"/></g><circle cx="22.5" cy="26" r="2.2" fill="#fbbf24"/><g fill="#f9a8d4"><circle cx="40" cy="42" r="2.4"/><circle cx="45" cy="42" r="2.4"/><circle cx="42.5" cy="38.5" r="2.4"/><circle cx="42.5" cy="45.5" r="2.4"/></g><circle cx="42.5" cy="42" r="2" fill="#f59e0b"/>`,
  water: () => `<rect width="64" height="64" fill="#7dd3fc"/><path d="M4 20 q6 -5 12 0 t12 0 t12 0 t12 0 M-2 40 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0" stroke="#e0f2fe" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="46" cy="52" r="6.5" fill="#4ade80"/><path d="M46 52 L52 49" stroke="#7dd3fc" stroke-width="2"/>`,
  rock: () => `<ellipse cx="32" cy="40" rx="21" ry="13" fill="#9ca3af"/><ellipse cx="25" cy="34" rx="10" ry="4.5" fill="#d1d5db"/><ellipse cx="51" cy="53" rx="6" ry="4" fill="#a8a29e"/><path d="M20 44 q6 3 12 0" stroke="#6b7280" stroke-width="1.5" fill="none"/>`,
  fog: () => `<g fill="#fff" opacity=".16"><circle cx="20" cy="38" r="11"/><circle cx="32" cy="30" r="13"/><circle cx="45" cy="38" r="11"/><rect x="18" y="38" width="28" height="11" rx="5"/></g>`,

  // ---- 地圖：阻礙 ----
  log: () => `<rect x="4" y="27" width="52" height="20" rx="10" fill="#8b5a2b"/><path d="M12 32 H34 M16 42 H44" stroke="#6b4423" stroke-width="2" stroke-linecap="round"/><ellipse cx="54" cy="37" rx="7" ry="10" fill="#d4a373"/><ellipse cx="54" cy="37" rx="4" ry="6" fill="none" stroke="#a47148" stroke-width="1.5"/><circle cx="54" cy="37" r="1.5" fill="#a47148"/><path d="M19 27 Q16 16 23 11 Q23 20 21 27 Z" fill="#52b788"/><path d="M38 27 v-4" stroke="#fef3c7" stroke-width="2.6"/><path d="M33.5 23.5 Q38 16 42.5 23.5 Z" fill="#ef4444"/><circle cx="37" cy="21" r="1" fill="#fff"/><circle cx="40" cy="22" r=".8" fill="#fff"/>`,
  thorns: () => `<g fill="none" stroke="#365314" stroke-width="3.5" stroke-linecap="round"><path d="M8 56 Q18 20 34 40 Q46 56 56 18"/><path d="M5 30 Q26 50 40 22 Q48 10 59 44"/><path d="M14 12 Q30 30 22 59"/></g><path d="M17 31 l-5 -2 l3 4 Z M28 37 l2 -5 l2 5 Z M47 29 l5 -1 l-3 4 Z M51 44 l4 3 l-5 1 Z M23 22 l-4 -4 l5 1 Z M35 47 l4 2 l-4 2 Z" fill="#365314"/><circle cx="34" cy="40" r="3" fill="#be123c"/><circle cx="40" cy="22" r="3" fill="#be123c"/><circle cx="20" cy="47" r="2.6" fill="#be123c"/>`,
  signpost: () => `<g fill="#fff" opacity=".75"><ellipse cx="14" cy="55" rx="13" ry="5"/><ellipse cx="50" cy="57" rx="13" ry="5"/></g><rect x="29.5" y="16" width="5" height="44" rx="2" fill="#7c4a24"/><path d="M13 17 H44 L50 22.5 L44 28 H13 Z" fill="#d4a373" stroke="#7c4a24" stroke-width="1.5"/><path d="M51 32 H21 L15 37.5 L21 43 H51 Z" fill="#c08552" stroke="#7c4a24" stroke-width="1.5"/><path d="M26 22.5 h12 M27 37.5 h16" stroke="#7c4a24" stroke-width="2" stroke-dasharray="3 2"/><circle cx="56" cy="10" r="5" fill="#fff" opacity=".85"/><text x="56" y="13.5" font-size="9" font-weight="900" text-anchor="middle" fill="#7c4a24">?</text>`,
  rapids: () => `<rect x="0" y="8" width="64" height="48" rx="8" fill="#38bdf8"/><path d="M5 20 l8 4 l-8 4 M20 15 l8 4 l-8 4 M34 21 l8 4 l-8 4 M48 16 l8 4 l-8 4 M9 38 l8 4 l-8 4 M25 42 l8 4 l-8 4 M42 38 l8 4 l-8 4" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="45" cy="31" rx="7.5" ry="4.5" fill="#78716c"/><ellipse cx="43" cy="29.5" rx="3.5" ry="1.5" fill="#a8a29e"/>`,
  campfire: () => `<path d="M13 55 L51 45 M13 45 L51 55" stroke="#7c4a24" stroke-width="7" stroke-linecap="round"/><g class="flicker"><path d="M32 11 Q47 30 43 42 Q39 51 32 51 Q25 51 21 42 Q17 30 32 11 Z" fill="#f97316"/><path d="M32 24 Q41 36 38.5 43 Q35.5 49 32 49 Q28.5 49 25.5 43 Q23 36 32 24 Z" fill="#facc15"/></g><circle cx="19" cy="17" r="1.6" fill="#fdba74"/><circle cx="47" cy="13" r="1.3" fill="#fdba74"/><circle cx="44" cy="24" r="1" fill="#fdba74"/>`,
  yellowbook: () => `<rect x="14" y="9" width="36" height="47" rx="4" fill="#facc15" stroke="#a16207" stroke-width="2"/><rect x="14" y="9" width="7" height="47" rx="3" fill="#eab308"/><rect x="25" y="16" width="20" height="9" rx="2" fill="#fff"/><path d="M28 20.5 h14" stroke="#a16207" stroke-width="1.6"/><g fill="#dc2626" opacity=".85"><circle cx="35" cy="41" r="5.2"/><circle cx="28.5" cy="34" r="2.3"/><circle cx="33" cy="31.4" r="2.3"/><circle cx="38" cy="31.4" r="2.3"/><circle cx="42" cy="34.4" r="2.3"/></g>`,
  rope: () => `<ellipse cx="32" cy="34" rx="22" ry="16" fill="none" stroke="#c08552" stroke-width="6"/><ellipse cx="32" cy="34" rx="13" ry="9" fill="none" stroke="#d4a373" stroke-width="5"/><path d="M47 22 Q58 12 54 6" stroke="#c08552" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="50" cy="20" r="4.5" fill="#a47148"/>`,
  aidkit: () => `<rect x="14" y="14" width="36" height="8" rx="3" fill="#94a3b8"/><rect x="8" y="20" width="48" height="34" rx="6" fill="#fff" stroke="#ef4444" stroke-width="3"/><path d="M32 27 V47 M22 37 H42" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/>`,
  map: () => `<path d="M8 14 L24 9 L40 14 L56 9 V50 L40 55 L24 50 L8 55 Z" fill="#fef3c7" stroke="#a16207" stroke-width="2"/><path d="M24 9 V50 M40 14 V55" stroke="#d6b88b" stroke-width="1.5"/><path d="M13 45 Q22 36 29 40 T44 26" stroke="#dc2626" stroke-width="2.2" fill="none" stroke-dasharray="3 3"/><path d="M45 20 l6 6 M51 20 l-6 6" stroke="#dc2626" stroke-width="2.6" stroke-linecap="round"/><circle cx="15" cy="22" r="4" fill="#86efac"/>`,
  tent: () => `<path d="M32 12 L56 54 H8 Z" fill="#16a34a"/><path d="M32 12 L40 54 H24 Z" fill="#14532d"/><path d="M32 12 V4" stroke="#7c4a24" stroke-width="2"/><path d="M32 4 L42 7 L32 10 Z" fill="#facc15"/><path d="M4 54 H60" stroke="#7c4a24" stroke-width="3" stroke-linecap="round"/>`,

  // ---- 這一版新增 ----
  book: () => `<path d="M6 16 Q20 10 32 18 Q44 10 58 16 V52 Q44 46 32 54 Q20 46 6 52 Z" fill="#fef3c7" stroke="#92400e" stroke-width="2"/><path d="M32 18 V54" stroke="#92400e" stroke-width="2"/><path d="M12 24 Q20 21 27 25 M12 31 Q20 28 27 32 M12 38 Q20 35 27 39 M37 25 Q44 21 52 24 M37 32 Q44 28 52 31 M37 39 Q44 35 52 38" stroke="#d6b88b" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M47 4 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" fill="#fbbf24"/>`,
  flag: () => `<rect x="10" y="6" width="3.2" height="54" rx="1.5" fill="#78716c"/><circle cx="11.6" cy="6" r="3" fill="#fbbf24"/><path d="M13 10 H55 V38 H13 Z" fill="#dc2626"/><path d="M13 10 H34 V24 H13 Z" fill="#1d4ed8"/><circle cx="23.5" cy="17" r="4.4" fill="#fff"/><path d="M4 60 H22" stroke="#78716c" stroke-width="3" stroke-linecap="round"/>`,

  // ---- 寶物 ----
  honey: () => `<path d="M18 26 Q13 51 22 57 H42 Q51 51 46 26 Z" fill="#d97706"/><rect x="16" y="20" width="32" height="8" rx="3" fill="#92400e"/><path d="M13 22 Q32 9 51 22 Q32 17 13 22 Z" fill="#fef3c7"/><path d="M20 28 v7 a2.2 2.2 0 0 0 4.4 0 v-7 Z" fill="#fbbf24"/><rect x="24" y="36" width="16" height="11" rx="2" fill="#fef3c7"/><text x="32" y="45" font-size="8.5" text-anchor="middle" font-weight="900" fill="#92400e">蜜</text>`,
  gift: () => `<rect x="12" y="28" width="40" height="28" rx="3" fill="#ef4444"/><rect x="9" y="20" width="46" height="10" rx="3" fill="#f87171"/><rect x="29" y="20" width="6" height="36" fill="#fde047"/><path d="M32 20 Q20 5 17 15 Q19 22 32 20 Z M32 20 Q44 5 47 15 Q45 22 32 20 Z" fill="#fde047"/><path d="M52 8 l1.4 3.6 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4 Z" fill="#fef08a"/>`,
  clover: () => `<g fill="#22c55e"><circle cx="25" cy="21" r="8.5"/><circle cx="39" cy="21" r="8.5"/><circle cx="25" cy="35" r="8.5"/><circle cx="39" cy="35" r="8.5"/></g><g fill="#4ade80"><circle cx="23" cy="19" r="3"/><circle cx="37" cy="19" r="3"/></g><circle cx="32" cy="28" r="4" fill="#16a34a"/><path d="M32 32 Q35 46 28 58" stroke="#15803d" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M52 44 l1.4 3.6 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4 Z" fill="#fef08a"/>`
};

// emoji → 美術（同一個 emoji 依說話者名字分辨角色）
export const ICON_ART = {
  '🐯': 'tiger', '🐻': 'baloo', '🐆': 'bagheera', '🐒': 'monkey', '🦅': 'kite', '🐘': 'hathi', '👩': 'messua',
  '🧙': 'sorcerer', '⚖️': 'elder', '🐃': 'buffalo', '💎': 'treasure', '🐝': 'wasp', '🐕': 'dhole', '🦊': 'jackal',
  '🐗': 'boar', '🐊': 'croc', '🦇': 'bat', '🦂': 'scorpion', '🌪️': 'storm', '🪵': 'log', '🌵': 'thorns',
  '🧭': 'signpost', '🌊': 'rapids', '🔥': 'campfire', '🦉': 'owl', '📘': 'yellowbook', '📒': 'yellowbook',
  '🪢': 'rope', '🩹': 'aidkit', '🗺️': 'map', '🏕️': 'tent', '🍯': 'honey', '🎁': 'gift', '🍀': 'clover', '🌙': 'akela'
};
export const NAME_ART = [
  [/毛克利/, 'mowgli'], [/阿克拉/, 'akela'], [/拉克莎|狼媽媽/, 'raksha'], [/狼爸爸|灰兄弟|灰狼|溫托拉/, 'greywolf'],
  [/伯魯/, 'baloo'], [/巴希拉/, 'bagheera'], [/白眼鏡蛇/, 'cobra'], [/卡阿/, 'kaa'], [/哈蒂|哈帝/, 'hathi'],
  [/邪漢|老虎|叛變派/, 'tiger'], [/塔巴基|豺狼/, 'jackal'], [/猴/, 'monkey'], [/飛鳶|智兒/, 'kite'],
  [/梅蘇亞|美修娃/, 'messua'], [/巴爾德歐|獵人|長老/, 'elder'], [/巫師/, 'sorcerer'], [/水牛|拉瑪/, 'buffalo'],
  [/紅狗/, 'dhole'], [/黃蜂/, 'wasp'], [/秘寶/, 'treasure'], [/最後的考驗|升團線/, 'storm']
];
export function artKey(icon, name = '') {
  if (icon === 'ME') return 'mowgli';
  for (const [re, k] of NAME_ART) if (re.test(name)) return k;
  if (/旁白/.test(name)) return 'narrator';
  return ICON_ART[icon] || null;
}
export function art(icon, name, cls) {
  const k = artKey(icon, name);
  if (k === 'mowgli') return mowgliSVG(avatar, cls);
  if (k === 'narrator') return svgWrap(ART.book() + `<text x="50" y="60" font-size="15" text-anchor="middle">${escapeHtml(icon)}</text>`, cls);
  if (k && ART[k]) return svgWrap(ART[k](), cls);
  return `<span class="${cls} inline-flex items-center justify-center text-4xl leading-none">${escapeHtml(icon)}</span>`;
}
export const artInner = (icon, name) => { const k = artKey(icon, name); return k === 'mowgli' ? mowgliInner() : k === 'narrator' ? ART.book() : (k && ART[k] ? ART[k]() : ''); };

// 場景插畫：天空（依時段）＋山丘＋樹＋角色
export const SKY = { day: ['#7dd3fc', '#e0f2fe'], dusk: ['#fb923c', '#fde68a'], night: ['#1e3a8a', '#4f46e5'], dawn: ['#f9a8d4', '#fef3c7'] };
live.artUid = 0;
export function sceneArt(time, chars, cls = 'w-full h-auto rounded-xl') {
  const [top, bottom] = SKY[time] || SKY.day;
  const id = `sky${++live.artUid}`;
  const night = time === 'night';
  let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>`
    + `<rect width="320" height="130" fill="url(#${id})"/>`;
  s += night
    ? `<circle cx="272" cy="28" r="13" fill="#fef9c3"/><circle cx="278" cy="23" r="12" fill="${top}"/><g fill="#fef9c3"><circle cx="40" cy="20" r="1.4"/><circle cx="90" cy="34" r="1"/><circle cx="150" cy="14" r="1.3"/><circle cx="210" cy="30" r="1"/><circle cx="240" cy="12" r="1.2"/><circle cx="300" cy="50" r="1"/></g>`
    : `<circle cx="272" cy="30" r="15" fill="${time === 'dusk' ? '#f97316' : '#fde047'}" opacity=".95"/><g fill="#fff" opacity=".8"><ellipse cx="70" cy="26" rx="18" ry="6"/><ellipse cx="84" cy="22" rx="12" ry="6"/><ellipse cx="190" cy="18" rx="14" ry="4.5"/></g>`;
  s += `<path d="M0 88 Q60 58 120 84 T240 78 T320 72 V130 H0 Z" fill="${night ? '#1e40af' : '#74c69d'}" opacity=".75"/>`
    + `<path d="M0 104 Q80 84 160 99 T320 96 V130 H0 Z" fill="${night ? '#14532d' : '#40916c'}"/>`
    + nest(ART.tree1(), -10, 34, 74, 74) + nest(ART.tree0(), 264, 38, 70, 70)
    + `<rect y="114" width="320" height="16" fill="${night ? '#052e16' : '#2d6a4f'}"/>`;
  const slots = chars.length === 1 ? [[118, 22, 86]] : chars.length === 2 ? [[70, 44, 66], [168, 18, 92]] : [[44, 48, 60], [104, 40, 66], [172, 40, 66], [234, 48, 60]];
  chars.forEach((c, i) => { const [x, y, w] = slots[i] || slots[slots.length - 1]; s += `<ellipse cx="${x + w / 2}" cy="${y + w - 2}" rx="${w * 0.36}" ry="5" fill="#000" opacity=".18"/>` + nest(c, x, y, w, w); });
  if (chars.vs) s += `<text x="150" y="82" font-size="22" font-weight="900" text-anchor="middle" fill="#fde047" stroke="${ink}" stroke-width="1.2">VS</text>`;
  return svgWrap(s, cls, '0 0 320 130');
}


export const TOPIC_ART = [
  [/繩|結/, 'rope'], [/急救|傷|燙|流血|醫|中暑|蜂/, 'aidkit'], [/方位|地圖|羅盤|指北|迷路|路線/, 'map'],
  [/帳篷|露營|營地|無痕/, 'tent'], [/火|瓦斯/, 'campfire'], [/游泳|溺|溪|水域|潛水/, 'rapids'], [/國旗|國歌|升降旗/, 'flag'],
  [/技能章|榮譽帶|小黃本|進程|獸章|級/, 'yellowbook'], [/猴/, 'monkey'], [/動物|寵物|飼養/, 'baloo'], [/觀察|金氏|自然|生態|特有種|動植物/, 'owl']
];
// 先看「標籤」：分類／進程類題目用小黃本；再找主題關鍵字（先標籤、後題目）
export function topicArt(text, cls, tag = '') {
  let key = null;
  if (/類技能章|類 \(|進程|獸章|榮譽帶|小黃本/.test(tag)) key = 'yellowbook';
  const topical = TOPIC_ART.filter(([, k]) => k !== 'yellowbook');
  if (!key) { const h = topical.find(([re]) => re.test(tag)); if (h) key = h[1]; }
  if (!key) { const h = topical.find(([re]) => re.test(text || '')); if (h) key = h[1]; }
  if (!key && /技能章|級/.test(`${tag}${text}`)) key = 'yellowbook';
  return svgWrap(ART[key || 'akela'](), cls);
}
// 給 canvas 用的插畫圖片（迷宮裡的任務角色、寶物）
export const ART_IMG = {};
export function artImage(icon, name) {
  const k = artKey(icon, name);
  if (!k) return null;
  if (ART_IMG[k]) return ART_IMG[k];
  const inner = k === 'mowgli' ? mowgliInner() : k === 'narrator' ? ART.book() : (ART[k] ? ART[k]() : '');
  if (!inner) return null;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">${inner}</svg>`);
  ART_IMG[k] = img;
  return img;
}
export const imgReady = (img) => img && img.complete && img.naturalWidth > 0;

// 原本的 function 宣告在一般 script 會變成全域，inline 事件才找得到。
Object.assign(window, {
  mowgliSVG,
  beast,
  snake,
  person,
  artKey,
  art,
  sceneArt,
  topicArt,
  artImage,
});
