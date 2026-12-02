// ========== Canvas UI 层 ==========
// 立即模式 UI：把原版 DOM 覆盖层（加载/主菜单/暂停/结算/倒计时/HUD/飞行金币）全部重画到
// 离屏 2D canvas，再作为纹理叠加到 WebGL 画面之上（小游戏只有一个屏幕画布）。
// 视觉风格对齐原版 CSS：深色科技风、霓虹发光、主色 青#00ffff/绿#00ff88/金#ffd700/红#ff4444/黄#ffff00。
'use strict';
const THREE = require('../libs/three.min.js');

const ui = {};

// ---------- 调色板（取自原版 CSS） ----------
const C = {
    bg1: '#0a0a1a',
    bg2: '#1a1a3a',
    cyan: '#00ffff',
    green: '#00ff88',
    gold: '#ffd700',
    red: '#ff4444',
    yellow: '#ffff00',
    white: '#ffffff',
    btnBlue1: '#00aaff',
    btnBlue2: '#0066cc',
    btnOrange1: '#ff6600',
    btnOrange2: '#cc5500',
    btnPink1: '#ff0066',
    btnPink2: '#cc0055',
    btnAmber1: '#ffaa00',
    btnAmber2: '#cc6600',
    coinText: '#8B4513'
};
const FONT = '"Courier New", Courier, monospace';

const W = () => window.innerWidth;
const H = () => window.innerHeight;
const DPR = Math.min(window.devicePixelRatio || 1, 2);

// 离屏画布（第二次 tt.createCanvas() 返回离屏画布）
const uiCanvas = tt.createCanvas();
uiCanvas.width = Math.floor(W() * DPR);
uiCanvas.height = Math.floor(H() * DPR);
const ctx = uiCanvas.getContext('2d');
ctx.scale(DPR, DPR);

// ---------- 状态 ----------
let screen = 'loading';          // loading | menu | pause | gameover | countdown | gallery | null(游戏中)
let gameUIVisible = false;
let airwayMode = false;          // 气流跑道模式：显示上升/下降/射击按钮，隐藏跳跃按钮
let progress = 0;
let progressText = '加载中...';
let speedText = '速度: 1格/秒';
let distanceText = '距离: 0米';
let scoreText = '积分: 0';
let trackText = '当前轨道: 中';
let healthState = { current: 5, max: 5, invulnerable: 0 };
let gameoverStats = { score: 0, distance: 0, coins: 0 };
let countdownValue = 3;
let countdownStart = 0;
let toastMsg = '';
let toastStart = 0;
let settingsQuality = 'low';     // 设置界面画质高亮（main.js 初始化与切换时同步）
let buttonHandler = null;
let pressedId = null;
let galleryDrawer = null;        // 图鉴界面由 gallery.js 注入绘制函数
const hitAreas = [];             // 每帧重建的按钮命中区
const flyingCoins = [];
const spawnQueue = [];

// ---------- 基础绘制助手 ----------
function setGlow(color, blur) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
}
function clearGlow() {
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
}
function drawText(text, x, y, opt) {
    opt = opt || {};
    // 字号取整：部分运行时 canvas 对小数 px 字号解析不稳定
    const size = Math.round(opt.size || 14);
    ctx.save();
    ctx.font = (opt.weight || '') + ' ' + size + 'px ' + FONT;
    ctx.textAlign = opt.align || 'left';
    ctx.textBaseline = opt.baseline || 'middle';
    ctx.globalAlpha = opt.alpha === undefined ? 1 : opt.alpha;
    if (opt.glow) setGlow(opt.glow, opt.glowBlur === undefined ? 10 : opt.glowBlur);
    ctx.fillStyle = opt.color || C.white;
    ctx.fillText(text, x, y);
    ctx.restore();
}
function roundRectPath(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}
// 标准菜单按钮（200x60 圆角30 蓝色渐变，原版 .menu-button）
function menuButton(id, label, centerX, y, enabled) {
    const w = Math.min(200, W() - 40);
    const h = 60;
    registerButton({
        id, label,
        x: centerX - w / 2, y, w, h, r: 30,
        grad: [C.btnBlue1, C.btnBlue2],
        glowColor: 'rgba(0, 170, 255, 0.5)',
        size: 20, weight: 'bold', disabled: enabled === false
    });
}
// 按钮：渐变 + 发光 + 文字；按下时对齐原版 :active 缩放 0.95
function registerButton(def) {
    hitAreas.push(def);
    const pressed = pressedId === def.id;
    ctx.save();
    const scale = pressed ? 0.95 : 1;
    const cx = def.x + def.w / 2;
    const cy = def.y + def.h / 2;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    setGlow(def.glowColor || 'rgba(0, 170, 255, 0.5)', 15);
    const grad = ctx.createLinearGradient(def.x, def.y, def.x + def.w, def.y + def.h);
    grad.addColorStop(0, def.grad ? def.grad[0] : C.btnBlue1);
    grad.addColorStop(1, def.grad ? def.grad[1] : C.btnBlue2);
    ctx.fillStyle = grad;
    ctx.globalAlpha = def.disabled ? 0.35 : 1;
    if (def.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(cx, cy, def.w / 2, 0, Math.PI * 2);
        ctx.fill();
    } else {
        roundRectPath(def.x, def.y, def.w, def.h, def.r === undefined ? 10 : def.r);
        ctx.fill();
    }
    clearGlow();
    ctx.globalAlpha = def.disabled ? 0.35 : 1;
    if (def.arrow === 'up' || def.arrow === 'jump') drawTriangle(cx, cy - (def.label ? 6 : 0), 12, 'up');
    if (def.arrow === 'down') drawTriangle(cx, cy - 6, 12, 'down');
    if (def.cross) drawCrosshair(cx, cy - 6, 12);
    if (def.pauseIcon) drawPauseIcon(cx, cy);
    if (def.label) {
        drawText(def.label, cx, def.y + def.h / 2 + (def.arrow || def.cross ? 22 : 0),
            { size: def.size || 14, color: def.textColor || C.white, weight: def.weight || 'bold', align: 'center' });
    }
    ctx.restore();
}
function drawTriangle(cx, cy, size, dir) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    if (dir === 'up') {
        ctx.moveTo(cx, cy - size * 0.8);
        ctx.lineTo(cx + size * 0.7, cy + size * 0.2);
        ctx.lineTo(cx - size * 0.7, cy + size * 0.2);
    } else {
        ctx.moveTo(cx, cy + size * 0.8);
        ctx.lineTo(cx + size * 0.7, cy - size * 0.2);
        ctx.lineTo(cx - size * 0.7, cy - size * 0.2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}
function drawCrosshair(cx, cy, r) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillRect(cx - r, cy - 1.5, r * 2, 3);
    ctx.fillRect(cx - 1.5, cy - r, 3, r * 2);
    ctx.restore();
}
function drawPauseIcon(cx, cy) {
    ctx.save();
    ctx.fillStyle = C.white;
    roundRectPath(cx - 7, cy - 8, 4, 16, 2);
    ctx.fill();
    roundRectPath(cx + 3, cy - 8, 4, 16, 2);
    ctx.fill();
    ctx.restore();
}
// 红色心形（canvas 路径绘制，不依赖系统 emoji 字体）
function drawHeart(cx, cy, s, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s / 16, s / 16);
    ctx.beginPath();
    ctx.moveTo(8, 14);
    ctx.bezierCurveTo(8, 14, 0, 9, 0, 4.5);
    ctx.bezierCurveTo(0, 1.5, 2, 0, 4, 0);
    ctx.bezierCurveTo(6, 0, 7.5, 1, 8, 2.5);
    ctx.bezierCurveTo(8.5, 1, 10, 0, 12, 0);
    ctx.bezierCurveTo(14, 0, 16, 1.5, 16, 4.5);
    ctx.bezierCurveTo(16, 9, 8, 14, 8, 14);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
}

// ---------- 界面绘制 ----------
function drawLoading(time) {
    // 背景（原版 #loading-screen 渐变）
    const g = ctx.createLinearGradient(0, 0, W(), H());
    g.addColorStop(0, C.bg1);
    g.addColorStop(1, C.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W(), H());
    // 标题（pulse 动画）
    const pulse = 0.85 + 0.15 * Math.sin((time || 0) / 1000 * Math.PI);
    drawText('轨道跑酷', W() / 2, H() * 0.32,
        { size: Math.min(48, W() * 0.128), color: C.cyan, glow: C.cyan, glowBlur: 20, align: 'center', alpha: pulse });
    // 进度条（300x8 圆角4）
    const bw = Math.min(300, W() - 40);
    const bx = (W() - bw) / 2;
    const by = H() * 0.52;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    roundRectPath(bx, by, bw, 8, 4);
    ctx.fill();
    if (progress > 0) {
        const barGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        barGrad.addColorStop(0, C.cyan);
        barGrad.addColorStop(1, C.green);
        ctx.fillStyle = barGrad;
        setGlow(C.cyan, 10);
        roundRectPath(bx, by, Math.max(bw * progress / 100, 8), 8, 4);
        ctx.fill();
        clearGlow();
    }
    drawText(progressText, W() / 2, by + 30, { size: 16, color: C.white, alpha: 0.7, align: 'center' });
}

function drawMenu() {
    ctx.fillStyle = 'rgba(10, 10, 26, 0.95)';
    ctx.fillRect(0, 0, W(), H());
    drawText('轨道跑酷', W() / 2, H() * 0.22,
        { size: Math.min(64, Math.round(W() * 0.17)), color: C.cyan, glow: C.cyan, glowBlur: 30, align: 'center' });
    drawText('极限挑战 · 无限可能', W() / 2, H() * 0.22 + Math.min(64, Math.round(W() * 0.17)) + 10,
        { size: 18, color: C.green, alpha: 0.8, align: 'center' });
    const centerX = W() / 2;
    let y = H() * 0.40;
    // 联机大厅按钮保留隐藏（与原版 display:none 一致），不参与绘制与命中
    menuButton('start', '开始游戏', centerX, y); y += 70;
    menuButton('gallery', '障碍物图鉴', centerX, y); y += 70;
    menuButton('fullscreen', '全屏模式', centerX, y); y += 70;
    menuButton('settings', '游戏设置', centerX, y);
    // 操作说明（触屏语义）
    const hintY = Math.min(y + 110, H() - 80);
    drawText('左右滑动 切换轨道', W() / 2, hintY, { size: 12, color: C.white, alpha: 0.6, align: 'center' });
    drawText('点按按钮 跳跃 / 射击', W() / 2, hintY + 24, { size: 12, color: C.white, alpha: 0.6, align: 'center' });
    drawText('右上角按钮 暂停游戏', W() / 2, hintY + 48, { size: 12, color: C.white, alpha: 0.6, align: 'center' });
}

function drawPause() {
    ctx.fillStyle = 'rgba(10, 10, 26, 0.85)';
    ctx.fillRect(0, 0, W(), H());
    drawText('游戏暂停', W() / 2, H() * 0.26,
        { size: Math.min(56, Math.round(W() * 0.15)), color: C.yellow, glow: C.yellow, glowBlur: 20, align: 'center' });
    const centerX = W() / 2;
    let y = H() * 0.38;
    menuButton('resume', '继续游戏', centerX, y); y += 70;
    menuButton('settings', '游戏设置', centerX, y); y += 70;
    menuButton('quit', '返回主菜单', centerX, y);
}

// 设置界面（场景氛围 + 画质档）：仅星空可选，云海/黄昏敬请期待置灰禁用
function drawSettings() {
    ctx.fillStyle = 'rgba(10, 10, 26, 0.92)';
    ctx.fillRect(0, 0, W(), H());
    drawText('游戏设置', W() / 2, H() * 0.14,
        { size: Math.min(42, Math.round(W() * 0.11)), color: C.cyan, glow: C.cyan, glowBlur: 20, align: 'center' });
    const centerX = W() / 2;
    const bw = Math.min(110, (W() - 40 - 24) / 3), bh = 48, gap = 12;
    // 场景氛围行：星空（当前）+ 云海/黄昏（敬请期待）
    drawText('场景氛围', centerX, H() * 0.26, { size: 15, color: C.green, alpha: 0.9, align: 'center' });
    const scenes = [
        { id: 'sceneStar',  label: '星空', sub: '',        active: true,  disabled: false },
        { id: 'sceneCloud', label: '云海', sub: '敬请期待', active: false, disabled: true },
        { id: 'sceneDusk',  label: '黄昏', sub: '敬请期待', active: false, disabled: true }
    ];
    const totalW = scenes.length * bw + (scenes.length - 1) * gap;
    let bx = centerX - totalW / 2;
    const sceneY = H() * 0.30;
    for (const s of scenes) {
        registerButton({
            id: s.id, x: bx, y: sceneY, w: bw, h: bh, r: 24,
            label: s.sub ? (s.label + '·' + s.sub) : s.label,
            size: s.sub ? 12 : 16, disabled: s.disabled,
            textColor: s.active ? C.gold : C.white,
            grad: s.active ? [C.btnBlue1, C.btnBlue2] : undefined,
            glowColor: s.active ? 'rgba(255, 215, 0, 0.45)' : undefined
        });
        // 当前场景金色描边高亮
        if (s.active) {
            ctx.save();
            setGlow(C.gold, 8);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2;
            roundRectPath(bx, sceneY, bw, bh, 24);
            ctx.stroke();
            ctx.restore();
        }
        bx += bw + gap;
    }
    // 画质行：高/中/低（手机建议低档省电）
    const qLabelY = sceneY + bh + 36;
    drawText('画质（手机建议低档省电）', centerX, qLabelY, { size: 15, color: C.green, alpha: 0.9, align: 'center' });
    const qualities = [
        { id: 'qHigh',   label: '高', tier: 'high' },
        { id: 'qMedium', label: '中', tier: 'medium' },
        { id: 'qLow',    label: '低', tier: 'low' }
    ];
    const qY = qLabelY + 18;
    let qx = centerX - totalW / 2;
    for (const q of qualities) {
        const active = settingsQuality === q.tier;
        registerButton({
            id: q.id, x: qx, y: qY, w: bw, h: bh, r: 24,
            label: q.label, size: 16,
            textColor: active ? C.gold : C.white,
            glowColor: active ? 'rgba(255, 215, 0, 0.45)' : undefined
        });
        if (active) {
            ctx.save();
            setGlow(C.gold, 8);
            ctx.strokeStyle = C.gold;
            ctx.lineWidth = 2;
            roundRectPath(qx, qY, bw, bh, 24);
            ctx.stroke();
            ctx.restore();
        }
        qx += bw + gap;
    }
    menuButton('settingsBack', '返 回', centerX, qY + bh + 34);
}

function drawGameover() {
    ctx.fillStyle = 'rgba(10, 10, 26, 0.9)';
    ctx.fillRect(0, 0, W(), H());
    drawText('游戏结束', W() / 2, H() * 0.20,
        { size: Math.min(64, Math.round(W() * 0.17)), color: C.red, glow: C.red, glowBlur: 30, align: 'center' });
    drawText('积分: ' + gameoverStats.score, W() / 2, H() * 0.34,
        { size: 28, color: C.gold, glow: C.gold, glowBlur: 15, align: 'center' });
    drawText('距离: ' + gameoverStats.distance + '米', W() / 2, H() * 0.34 + 40,
        { size: 28, color: C.white, glow: C.cyan, glowBlur: 10, align: 'center' });
    drawText('金币: ' + gameoverStats.coins, W() / 2, H() * 0.34 + 80,
        { size: 28, color: C.white, glow: C.cyan, glowBlur: 10, align: 'center' });
    const centerX = W() / 2;
    let y = H() * 0.56;
    menuButton('restart', '重新开始', centerX, y); y += 70;
    menuButton('menu', '返回主菜单', centerX, y);
}

// 倒计时大数字（对齐原版 countdownPulse：0.5→1.2→1 缩放，透明度 0→1）
function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
function drawCountdown(time) {
    ctx.fillStyle = 'rgba(10, 10, 26, 0.7)';
    ctx.fillRect(0, 0, W(), H());
    const t = Math.max(0, Math.min(1, ((time || 0) - countdownStart) / 1000));
    let scale, alpha;
    if (t < 0.5) {
        const k = easeInOut(t / 0.5);
        scale = 0.5 + 0.7 * k;
        alpha = k;
    } else {
        const k = easeInOut((t - 0.5) / 0.5);
        scale = 1.2 - 0.2 * k;
        alpha = 1;
    }
    const size = Math.min(120, W() * 0.32) * scale;
    drawText(String(countdownValue), W() / 2, H() * 0.45,
        { size, color: C.cyan, glow: C.cyan, glowBlur: 30, align: 'center', alpha });
}

// HUD（对齐原版移动端 CSS 布局：left 10px；speed 10 / distance 35 / score 60 / health 85 / track 110）
function drawHUD() {
    const left = 10;
    const ySpeed = 10, yDist = 35, yScore = 60, yHealth = 85, yTrack = 110;
    // 速度行较长（含加速/减速状态），超出可用宽度时逐步缩小字号
    let speedSize = 14;
    const avail = W() - 70; // 右上角留出暂停按钮
    ctx.font = speedSize + 'px ' + FONT;
    while (speedSize > 9 && ctx.measureText(speedText).width > avail) {
        speedSize--;
        ctx.font = speedSize + 'px ' + FONT;
    }
    drawText(speedText, left, ySpeed, { size: speedSize, color: C.cyan, glow: C.cyan, glowBlur: 3 });
    drawText(distanceText, left, yDist, { size: 14, color: C.green, glow: C.green, glowBlur: 3 });
    drawText(scoreText, left, yScore, { size: 14, color: C.gold, glow: C.gold, glowBlur: 3 });
    // 生命行：文字 + 小红心（canvas 心形替代 ❤️ emoji）
    const heartSize = 14;
    ctx.font = '16px ' + FONT;
    const prefix = '生命: ';
    drawText(prefix, left, yHealth, { size: 16, color: C.red, glow: C.red, glowBlur: 3 });
    const prefixWidth = ctx.measureText(prefix).width;
    const alive = Math.max(0, healthState.current);
    for (let i = 0; i < healthState.max; i++) {
        const hx = left + prefixWidth + 4 + i * (heartSize + 4) + heartSize / 2;
        const aliveHeart = i < alive;
        if (aliveHeart) setGlow(C.red, 3);
        drawHeart(hx, yHealth - heartSize / 2 + 1, heartSize, aliveHeart ? C.red : '#1f1f2e');
        clearGlow();
    }
    let hx2 = left + prefixWidth + 4 + healthState.max * (heartSize + 4);
    if (healthState.invulnerable > 0) {
        drawText(' [无敌: ' + healthState.invulnerable.toFixed(1) + '秒]', hx2, yHealth,
            { size: 14, color: C.red, glow: C.red, glowBlur: 3 });
    }
    drawText(trackText, left, yTrack, { size: 14, color: C.yellow, glow: C.yellow, glowBlur: 3 });
    // 游戏内按钮
    const small = W() <= 480;
    const btnSize = small ? 70 : 90;
    const margin = small ? 20 : 30;
    if (airwayMode) {
        // 气流跑道：上升/下降（右下角，纵向排列）+ 射击（左下角）
        const upY = H() - margin - btnSize * 2 - 10;
        registerButton({ id: 'airwayUp', label: '上升', arrow: 'up', shape: 'circle', x: W() - margin - btnSize, y: upY, w: btnSize, h: btnSize, grad: [C.btnOrange1, C.btnOrange2], glowColor: 'rgba(255, 102, 0, 0.5)', size: 14 });
        registerButton({ id: 'airwayDown', label: '下降', arrow: 'down', shape: 'circle', x: W() - margin - btnSize, y: H() - margin - btnSize, w: btnSize, h: btnSize, grad: [C.btnOrange1, C.btnOrange2], glowColor: 'rgba(255, 102, 0, 0.5)', size: 14 });
        registerButton({ id: 'shoot', label: '射击', cross: true, shape: 'circle', x: margin, y: H() - margin - btnSize, w: btnSize, h: btnSize, grad: [C.btnPink1, C.btnPink2], glowColor: 'rgba(255, 0, 102, 0.5)', size: 14 });
    } else {
        // 地面：跳跃按钮（右下角）
        registerButton({ id: 'jump', label: '跳跃', arrow: 'jump', shape: 'circle', x: W() - margin - btnSize, y: H() - margin - btnSize, w: btnSize, h: btnSize, grad: [C.btnBlue1, C.btnBlue2], glowColor: 'rgba(0, 170, 255, 0.5)', size: small ? 12 : 14 });
    }
    // 暂停按钮（右上角 50x50 橙色圆）
    registerButton({ id: 'pause', pauseIcon: true, shape: 'circle', x: W() - 20 - 50, y: 20, w: 50, h: 50, grad: [C.btnAmber1, C.btnAmber2], glowColor: 'rgba(255, 170, 0, 0.5)' });
}

// 飞行金币（canvas 粒子，0.8s ease-out 飞向积分区，50ms 间隔生成）
function drawFlyingCoins(now) {
    for (let i = spawnQueue.length - 1; i >= 0; i--) {
        if (spawnQueue[i].start <= now) {
            flyingCoins.push(spawnQueue[i]);
            spawnQueue.splice(i, 1);
        }
    }
    const targetX = 100; // 积分显示区域（与原版 createFlyingCoins 的目标一致）
    const targetY = 95;
    for (let i = flyingCoins.length - 1; i >= 0; i--) {
        const c = flyingCoins[i];
        const t = (now - c.start) / 800;
        if (t >= 1) { flyingCoins.splice(i, 1); continue; }
        if (t < 0) continue;
        const ease = 1 - Math.pow(1 - t, 3);
        const x = c.x0 + (targetX + c.txDelta - c.x0) * ease;
        const y = c.y0 + (targetY + c.tyDelta - c.y0) * ease;
        let scale, alpha;
        if (t < 0.5) {
            const k = t / 0.5;
            scale = 1 + 0.2 * k;
            alpha = 1 - 0.2 * k;
        } else {
            const k = (t - 0.5) / 0.5;
            scale = 1.2 - 0.7 * k;
            alpha = 0.8 - 0.8 * k;
        }
        const r = 10 * scale;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        setGlow(C.gold, 10);
        const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
        grad.addColorStop(0, '#ffd700');
        grad.addColorStop(0.5, '#ffaa00');
        grad.addColorStop(1, '#ffd700');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        clearGlow();
        drawText('$', x, y + 0.5, { size: 12, color: C.coinText, weight: 'bold', align: 'center' });
        ctx.restore();
    }
}

function drawToast(now) {
    if (!toastMsg) return;
    const elapsed = now - toastStart;
    if (elapsed > 1500) { toastMsg = ''; return; }
    const alpha = elapsed > 1200 ? 1 - (elapsed - 1200) / 300 : 1;
    drawText(toastMsg, W() / 2, H() * 0.12, { size: 15, color: C.white, align: 'center', alpha: alpha * 0.9 });
}

// ---------- 每帧绘制入口 ----------
function draw(time) {
    ctx.clearRect(0, 0, W(), H());
    hitAreas.length = 0;
    switch (screen) {
        case 'loading': drawLoading(time); break;
        case 'menu': drawMenu(); break;
        case 'pause': drawPause(); break;
        case 'settings': drawSettings(); break;
        case 'gameover': drawGameover(); break;
        case 'countdown': drawCountdown(time); break;
        case 'gallery': if (galleryDrawer) galleryDrawer(ctx, W(), H(), galleryApi); break;
        default: break;
    }
    if (gameUIVisible && screen === null) drawHUD();
    drawFlyingCoins(time);
    drawToast(time);
}

// WebGL 覆盖层合成：UI canvas → CanvasTexture → 全屏透明面片
let inited = false;
let uiTexture = null;
let uiScene = null;
let uiCamera = null;
ui.renderFrame = function (renderer, time) {
    if (!inited) {
        uiTexture = new THREE.CanvasTexture(uiCanvas);
        uiTexture.minFilter = THREE.LinearFilter;
        uiTexture.magFilter = THREE.LinearFilter;
        uiScene = new THREE.Scene();
        uiCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
        // canvas 像素本身是预乘 alpha 的，用 One/OneMinusSrcAlpha 自定义混合正确合成
        const mat = new THREE.MeshBasicMaterial({
            map: uiTexture,
            transparent: true,
            depthTest: false,
            depthWrite: false,
            blending: THREE.CustomBlending,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
        mesh.frustumCulled = false;
        uiScene.add(mesh);
        inited = true;
    }
    draw(time === undefined ? Date.now() : time);
    uiTexture.needsUpdate = true;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(uiScene, uiCamera);
    renderer.autoClear = true;
};

// ---------- 对游戏层暴露的接口（对齐原 DOM 操作语义） ----------
ui.showScreen = function (name) { screen = name; };
ui.hideScreen = function (name) { if (screen === name) screen = null; };
ui.currentScreen = function () { return screen; };

ui.showGameUI = function () { gameUIVisible = true; airwayMode = false; };
ui.hideGameUI = function () { gameUIVisible = false; airwayMode = false; };
// 气流跑道模式切换（对应原版 jump/shoot/airway 按钮的 display 切换）
ui.setAirwayMode = function (on) { airwayMode = !!on; };

ui.setProgress = function (p) { progress = p; };
ui.setProgressText = function (t) { progressText = t; };
ui.setSpeedText = function (t) { speedText = t; };
ui.setDistanceText = function (t) { distanceText = t; };
ui.setScoreText = function (t) { scoreText = t; };
ui.setTrackText = function (t) { trackText = t; };
ui.setHealth = function (current, max, invulnerable) {
    healthState.current = current;
    healthState.max = max;
    healthState.invulnerable = invulnerable || 0;
};
ui.setGameoverStats = function (score, distance, coins) {
    gameoverStats.score = score;
    gameoverStats.distance = distance;
    gameoverStats.coins = coins;
};

ui.showCountdown = function (n) {
    screen = 'countdown';
    countdownValue = n;
    countdownStart = Date.now();
};
ui.setCountdown = function (n) {
    countdownValue = n;
    countdownStart = Date.now();
};
ui.hideCountdown = function () { if (screen === 'countdown') screen = null; };
ui.isCountdownVisible = function () { return screen === 'countdown'; };

ui.spawnFlyingCoins = function (screenX, screenY, count) {
    const now = Date.now();
    for (let i = 0; i < count; i++) {
        // 每枚金币错开 50ms 生成；终点带随机偏移（对齐原版实现）
        spawnQueue.push({
            x0: screenX + (Math.random() - 0.5) * 30,
            y0: screenY + (Math.random() - 0.5) * 30,
            txDelta: Math.random() * 20,
            tyDelta: Math.random() * 10,
            start: now + i * 50
        });
    }
};

ui.toast = function (msg) {
    toastMsg = msg;
    toastStart = Date.now();
};

// 设置界面画质高亮同步（main.js 初始化/切换画质时调用）
ui.setSettingsQuality = function (q) { settingsQuality = q; };

ui.setButtonHandler = function (fn) { buttonHandler = fn; };
ui.setGalleryDrawer = function (fn) { galleryDrawer = fn; };

// 图鉴界面绘制时用到的按钮注册 API（gallery.js 经 galleryApi 调用）
const galleryApi = {
    button: function (def) { registerButton(def); }
};

// ---------- 触摸命中判定 ----------
// 返回 true 表示本次触摸被 UI 按钮消费（游戏层不再处理）
ui.handleTouchStart = function (e) {
    const t = e.touches && e.touches[0];
    if (!t) return false;
    const x = t.clientX;
    const y = t.clientY;
    for (let i = hitAreas.length - 1; i >= 0; i--) {
        const b = hitAreas[i];
        if (b.disabled) continue;
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
            pressedId = b.id;
            if (buttonHandler) buttonHandler(b.id, 'down');
            return true;
        }
    }
    return false;
};
ui.handleTouchEnd = function () {
    if (pressedId === null) return false;
    const id = pressedId;
    pressedId = null;
    if (buttonHandler) buttonHandler(id, 'up');
    return true;
};

module.exports = ui;
