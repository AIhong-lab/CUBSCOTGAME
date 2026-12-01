// 四張水彩插畫。原本嵌在 HTML 裡的 base64，改成獨立 JPEG。
export const IMG = {
  wolf: 'assets/img/wolf.jpg',
  tiger: 'assets/img/tiger.jpg',
  hero: 'assets/img/hero.jpg',
  campfire: 'assets/img/campfire.jpg',
};

document.querySelectorAll('img[data-img]').forEach(el => { el.src = IMG[el.dataset.img]; });
