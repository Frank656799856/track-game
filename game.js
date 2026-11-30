// ========== 轨道跑酷 · 抖音小游戏入口 ==========
// 加载顺序：适配层 → Three.js → 游戏本体（内部再挂载 UI/音频/图鉴模块）
require('./libs/adapter.js');
require('./libs/three.min.js');
require('./src/main.js');
