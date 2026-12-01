// 跨檔案共用的可變狀態。
// 原本是同一支 script 的 let；拆成模組後改放在這個物件上，各檔才能讀寫同一份。
export const live = {};
