// 小隊天賦與技能章樹。
// =========================================================================
// 2B. 天賦系統（決定技能章走向）與 5 級幼童軍完整進程檢核表（共 28 項）
// =========================================================================
export const TALENTS = {
  service: {
    id: 'service', icon: '🤝', name: '服務天賦', trackName: '服務類技能樹',
    perkDesc: '急救與蜂蜜回血 +12、初始多 1 罐蜂蜜',
    badges: [
      { id: 'svc-1', tier: 1, col: 1, req: [], icon: '🗺️', name: '嚮導技能章', desc: '熟悉社區路線、公所郵局與擔任嚮導', boostLabel: '探索視野 +45・定向導引 +2秒', effect: { visionBonus: 45, compassSec: 2 } },
      { id: 'svc-2', tier: 2, col: 0, req: ['svc-1'], icon: '♻️', name: '環保技能章', desc: '理解環保意義、資源回收與廢物創作', boostLabel: '點亮路標回血 +10・幸運草 +10', effect: { signpostHeal: 10, cloverHeal: 10 } },
      { id: 'svc-3', tier: 2, col: 2, req: ['svc-1'], icon: '🚦', name: '交通安全技能章', desc: '認識 10 種以上交通標誌與路隊安全', boostLabel: '自由移速 +8%・智慧防禦 +3', effect: { moveSpeedPct: 0.08, def: 3 } },
      { id: 'svc-4', tier: 3, col: 0, req: ['svc-2'], icon: '🌱', name: '種植技能章', desc: '親手播種、除草除蟲與移植花草', boostLabel: '蜂蜜回血 +15・急救包 +10', effect: { honeyHeal: 15, healBonus: 10 } },
      { id: 'svc-5', tier: 3, col: 1, req: ['svc-2', 'svc-3'], icon: '🎭', name: '表演技能章', desc: '參與各類團隊與才藝表演 2 項以上', boostLabel: '狼群大招 +20%・答錯減傷 5 點', effect: { skillMult: 0.20, quizShield: 5 } },
      { id: 'svc-6', tier: 3, col: 2, req: ['svc-3'], icon: '🐾', name: '飼養技能章', desc: '認識動物特徵並細心照料小動物', boostLabel: '最大 HP +20・戰鬥防禦回血 +6', effect: { maxHp: 20, defHeal: 6 } },
      { id: 'svc-7', tier: 4, col: 0, req: ['svc-4', 'svc-5'], icon: '🛠️', name: '勞作技能章', desc: '參與自造體驗並修護簡易日用品', boostLabel: '繩結束縛 +12 傷・結繩判定放寬', effect: { ropeDmg: 12, knotForgive: 10 } },
      { id: 'svc-8', tier: 4, col: 2, req: ['svc-5', 'svc-6'], icon: '💛', name: '義工技能章', desc: '參加淨灘淨山、社區與圖書館服務', boostLabel: '技能冷卻 -12%・經驗磁鐵 +45', effect: { cdRedPct: 0.12, xpMagnet: 45 } }
    ]
  },
  fitness: {
    id: 'fitness', icon: '🏃', name: '體能天賦', trackName: '健身類技能樹',
    perkDesc: '自由移動與路標遠征移速 +14%、最大 HP +20',
    badges: [
      { id: 'fit-1', tier: 1, col: 1, req: [], icon: '💪', name: '體適能運動技能章', desc: '立定跳遠、仰臥起坐與跑走達標', boostLabel: '最大 HP +25・勇氣攻擊 +3', effect: { maxHp: 25, atk: 3 } },
      { id: 'fit-2', tier: 2, col: 0, req: ['fit-1'], icon: '⚽', name: '球類運動技能章', desc: '會打兩種以上球類並懂計分方式', boostLabel: '火把射速 +12%・火把傷害 +4', effect: { atkRatePct: 0.12, starfireDmg: 4 } },
      { id: 'fit-3', tier: 2, col: 2, req: ['fit-1'], icon: '🎒', name: '旅行技能章', desc: '口頭報告行程並記錄鄉土自然生態', boostLabel: '探索移速 +10%・定向導引 +2秒', effect: { moveSpeedPct: 0.10, compassSec: 2 } },
      { id: 'fit-4', tier: 3, col: 0, req: ['fit-2'], icon: '🪀', name: '民俗體育運動技能章', desc: '踩高蹺、打陀螺或滾鐵環挑戰', boostLabel: '暴擊率 +15%・結繩判定放寬', effect: { critChance: 0.15, knotForgive: 8 } },
      { id: 'fit-5', tier: 3, col: 1, req: ['fit-2', 'fit-3'], icon: '🏊', name: '游泳技能章', desc: '熟悉水上自救常識並能潛水 10 秒', boostLabel: '智慧防禦 +5・受擊無敵 +0.35秒', effect: { def: 5, invulnBonus: 0.35 } },
      { id: 'fit-6', tier: 3, col: 2, req: ['fit-3'], icon: '🚲', name: '自行車技能章', desc: '正確騎乘、調椅墊、打氣與上油保養', boostLabel: '路標遠征移速 +12%・探索移速 +5%', effect: { beaconSpeedPct: 0.12, moveSpeedPct: 0.05 } },
      { id: 'fit-7', tier: 4, col: 0, req: ['fit-4'], icon: '🎲', name: '休閒活動技能章', desc: '能主持 5 種遊戲並帶領唱跳 3 首歌', boostLabel: '狼群大招 +25%・金氏觀察 +1.5秒', effect: { skillMult: 0.25, kimTimeBonus: 1500 } },
      { id: 'fit-8', tier: 4, col: 1, req: ['fit-5'], icon: '💃', name: '舞蹈技能章', desc: '學會 6 種基本舞步並完整跳完 2 支舞', boostLabel: '技能冷卻 -15%・繩結定身 +1.0秒', effect: { cdRedPct: 0.15, ropeFreeze: 1.0 } },
      { id: 'fit-9', tier: 4, col: 2, req: ['fit-6'], icon: '🤸', name: '體操技能章', desc: '領導健身操並完成單槓或墊上運動', boostLabel: '最大 HP +30・火把射程 +55', effect: { maxHp: 30, starfireRange: 55 } }
    ]
  },
  craft: {
    id: 'craft', icon: '🎨', name: '巧手天賦', trackName: '技巧類技能樹',
    perkDesc: '戰鬥與火把傷害 +5、所有主動技能冷卻 -15%',
    badges: [
      { id: 'crf-1', tier: 1, col: 1, req: [], icon: '🖌️', name: '繪畫技能章', desc: '能素描寫生並創作 3 幅以上連環漫畫', boostLabel: '火把傷害 +6・金氏觀察 +1.5秒', effect: { starfireDmg: 6, kimTimeBonus: 1500 } },
      { id: 'crf-2', tier: 2, col: 0, req: ['crf-1'], icon: '🎵', name: '音樂技能章', desc: '讀五線譜、演奏樂器並辨識 5 種音色', boostLabel: '技能冷卻 -10%・狼群大招 +15%', effect: { cdRedPct: 0.10, skillMult: 0.15 } },
      { id: 'crf-3', tier: 2, col: 2, req: ['crf-1'], icon: '🏗️', name: '模型技能章', desc: '親手製作兩種以上手工藝與動物房屋模型', boostLabel: '繩結束縛 +14 傷・智慧防禦 +4', effect: { ropeDmg: 14, def: 4 } },
      { id: 'crf-4', tier: 3, col: 0, req: ['crf-2'], icon: '🦜', name: '口技技能章', desc: '維妙維肖模仿 5 種以上動物叫聲', boostLabel: '繩結定身 +1.2秒・敵傷減免 3 點', effect: { ropeFreeze: 1.2, enemyDmgRed: 3 } },
      { id: 'crf-5', tier: 3, col: 1, req: ['crf-2', 'crf-3'], icon: '✍️', name: '書法技能章', desc: '說出「永」字八法並以毛筆臨帖', boostLabel: '暴擊率 +18%・火把射速 +10%', effect: { critChance: 0.18, atkRatePct: 0.10 } },
      { id: 'crf-6', tier: 3, col: 2, req: ['crf-3'], icon: '🎤', name: '歌詠技能章', desc: '正確發聲並唱出幼童軍與一般歌曲各 5 首', boostLabel: '急救與蜂蜜 +12・點亮路標 +8 HP', effect: { healBonus: 12, honeyHeal: 12, signpostHeal: 8 } },
      { id: 'crf-7', tier: 4, col: 0, req: ['crf-4'], icon: '🪙', name: '收集技能章', desc: '收集同類物品 50 種以上並整理介紹', boostLabel: '經驗磁鐵 +65・秘寶箱額外 +2 攻防', effect: { xpMagnet: 65, lootBonus: 2 } },
      { id: 'crf-8', tier: 4, col: 1, req: ['crf-5'], icon: '💻', name: '資訊技能章', desc: '善用數位工具查地圖天氣與整理資料', boostLabel: '探索視野 +60・定向導引 +3秒', effect: { visionBonus: 60, compassSec: 3 } },
      { id: 'crf-9', tier: 4, col: 2, req: ['crf-6'], icon: '🗣️', name: '語文技能章', desc: '3 分鐘即席演講、母語說故事與外語交談', boostLabel: '勇氣攻擊 +8・狼群大招 +25%', effect: { atk: 8, skillMult: 0.25 } }
    ]
  }
};

export const ALL_BADGES = Object.values(TALENTS).flatMap(t => t.badges.map(b => ({ ...b, talentId: t.id })));
