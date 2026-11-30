# 轨道跑酷 · 抖音小游戏版

由纯前端 Three.js H5 跑酷游戏（`/workspace/track-game/index.html` + `obstacle-gallery.html`）移植而来的抖音小游戏项目。游戏数值、物理、关卡逻辑与原版完全一致，仅替换了壳层（渲染入口 / UI / 音频 / 输入）。

## 目录结构

```
track-game-douyin/
├── game.json               # 小游戏配置（竖屏 portrait）
├── game.js                 # 入口：adapter → three → 游戏本体
├── project.config.json     # 抖音开发者工具工程配置（appid 留空，打开时填自己的/测试号）
├── libs/
│   ├── three.min.js        # Three.js r128 本地构建（与原版同一文件）
│   └── adapter.js          # 自写精简适配层（window/document/触摸/主画布）
├── src/
│   ├── main.js             # 游戏本体（剥离自 index.html，仅替换壳层）
│   ├── ui.js               # canvas 立即模式 UI（界面/HUD/按钮/飞行金币/倒计时）
│   ├── audio.js            # tt.createInnerAudioContext 音效（5 个原版音效）
│   ├── gallery.js          # 障碍物图鉴场景（3D 复用源页面构建代码）
│   └── gallery-data.js     # 图鉴 12 个条目的名称/描述/3D 数据表
├── sounds/                 # 5 个 wav 音效（pickupCoin/jump/explosion/laserShoot/pickupBoost）
└── dev-preview/
    └── test.html           # 浏览器预览（window.tt mock），无需抖音开发者工具即可调试
```

## 用抖音开发者工具打开

1. 打开「抖音开发者工具」→ 新建/导入小游戏项目 → 选择 `track-game-douyin` 目录。
2. AppID 一栏填你的小游戏 AppID；没有的话选择「测试模式/试用 AppID」即可（`project.config.json` 里 appid 留空）。
3. 工具会以 `game.json` + `game.js` 识别为小游戏工程，直接点「预览/编译」即可运行。
4. 真机预览：点工具栏「预览」生成二维码，用抖音 App 扫码。

## 用 TRAE「抖音开发者工具」插件预览

TRAE 里装了「一键部署/抖音开发者工具」相关插件时：对 `track-game-douyin` 目录执行插件的预览/部署动作，会自动拉起抖音开发者工具打开该工程；若插件要求指定工程路径，选本目录即可。

## 不装工具先在浏览器里看

```bash
cd track-game-douyin
python3 -m http.server 8123
# 浏览器打开 http://localhost:8123/dev-preview/test.html
```

`dev-preview/test.html` 内置 `window.tt` mock（375×667 手机画布、真实 WebGL 主画布、鼠标映射触摸、InnerAudioContext stub）。鼠标点击=触摸，键盘可用（A/D 切轨、空格跳/射、P 暂停）。

## 操作方式（与原版一致）

- 左右滑动屏幕 / A·D·←·→：切换轨道（气流跑道上同理切换跑道）
- 右下角跳跃按钮 / 空格：跳跃；进入气流跑道后变为 上升/下降/射击 按钮（按住连续生效）
- 右上角橙色按钮 / P：暂停
- 主菜单：开始游戏 / 障碍物图鉴 / 全屏模式（小游戏本身即全屏，点击会提示）

## 移植说明（壳层改动清单）

| 原版 H5 | 抖音小游戏版 |
| --- | --- |
| DOM 覆盖层 UI | `src/ui.js` canvas 立即模式 UI，经 `CanvasTexture` 全屏面片叠加到 WebGL 画面 |
| `new AudioContext` + fetch wav + decodeAudioData | `tt.createInnerAudioContext()`，src 直指包内 `sounds/*.wav`，加载失败静默 |
| `document.addEventListener('touch*')` | `tt.onTouchStart/Move/End`（adapter 统一归一化事件对象） |
| 键盘事件 | 逻辑保留，仅检测到 `tt.onKeyDown` 时注册（真机无键盘自动跳过） |
| 跳跃/射击/气流/暂停 DOM 按钮 | `ui.js` 圆形按钮（按下高亮、命中判定），回调接原函数语义 |
| `createFlyingCoins` DOM div | canvas 金币粒子（0.8s ease-out 飞向积分区，50ms 间隔生成） |
| `getElementById('canvas')` | `tt.createCanvas()` 主画布（adapter 首次调用获得屏幕画布） |
| 音频节流/heartbeat | 不需要（InnerAudioContext 由系统管理） |

图鉴页移植为同一 renderer 内的独立场景：底部半透明信息面板（名称/标签/血量/奖励/位置/描述），顶部 3D 展示区支持拖动旋转视角、快速横滑或「上一个/下一个」按钮切换，`返回主菜单` 回到菜单。

## 常见报错对照

| 报错 | 原因 / 处理 |
| --- | --- |
| `未找到 tt 全局对象`（adapter.js 抛出） | 没有以小游戏工程方式打开（缺 game.json），或 game.js 未被加载；确认导入的是 `track-game-douyin` 根目录 |
| `appid` 相关提示 | 在 project.config.json 填入你的小游戏 AppID，或使用工具的测试号 |
| 真机无声 | wav 音效个别机型解码异常时 onError 已静默，不影响游戏；可尝试转 mp3 后改 `audio.js` 里的 src 后缀 |
| CanvasTexture 相关警告 | 属 three.js 对非 2 次幂纹理的常规提示（UI 覆盖层用 ClampToEdge + LinearFilter，不影响显示） |
| 浏览器预览黑屏 | 确认通过 `http.server` 访问而非 file://（同步 XHR 加载模块需要 http） |

## 已知平台差异

- 真机字体与 devtools 可能略有差异（Courier New 在部分安卓机回退为系统等宽字体）。
- 「全屏模式」按钮保留但小游戏始终全屏；「联机大厅」按钮与原版一致保持隐藏。
- 原版底部「按 P 暂停」提示在小游戏里省略（无键盘，右上角已有暂停按钮）。
