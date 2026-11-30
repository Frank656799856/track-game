// ========== 障碍物图鉴场景 ==========
// 由 obstacle-gallery.html 移植：同一 renderer 内的独立场景 + canvas 信息面板。
// 桌面 DOM 面板 → 竖屏下画到底部半透明面板区域；3D 部分复用源页面构建代码（见 gallery-data.js）。
'use strict';
const THREE = require('../libs/three.min.js');
const ui = require('./ui.js');

const createGalleryItems = require('./gallery-data.js');

const items = createGalleryItems(THREE);

// 竖屏布局下让模型显示在屏幕上半部（原版为横屏左右分栏）
const GALLERY_LOOK_Y = -0.8;

const gallery = {};

let scene = null;
let camera = null;
let currentObstacle = null;
let currentIndex = 0;
let active = false;

let mouseDown = false;
let mouseX = 0;
let mouseY = 0;
let rotateX = 0;
let rotateY = 0;
let swipeStartX = null;
let swipeStartY = null;
let swipeStartTime = 0;

function init() {
    if (scene) return;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 3, 8);
    camera.lookAt(0, GALLERY_LOOK_Y, 0);

    scene.add(new THREE.AmbientLight(0x333366, 0.6));

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(5, 10, 5);
    scene.add(directionalLight);

    const pointLight = new THREE.PointLight(0x00ffff, 1.5, 20);
    pointLight.position.set(0, 5, 3);
    scene.add(pointLight);

    const gridHelper = new THREE.GridHelper(20, 20, 0x333366, 0x222244);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // 信息面板绘制（经 ui.js 的 drawer 钩子，按钮命中区同步进 UI 层）
    ui.setGalleryDrawer(drawPanel);
}

function disposeCurrent() {
    if (currentObstacle) {
        scene.remove(currentObstacle);
        currentObstacle.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
        currentObstacle = null;
    }
}

function loadObstacle(index) {
    disposeCurrent();
    const item = items[index];
    currentObstacle = item.create();
    scene.add(currentObstacle);
}

// ---------- 对外接口 ----------
gallery.enter = function () {
    init();
    active = true;
    currentIndex = 0;
    loadObstacle(0);
    ui.showScreen('gallery');
};

gallery.exit = function () {
    active = false;
    ui.hideScreen('gallery');
};

gallery.isActive = function () { return active; };
gallery.itemCount = function () { return items.length; };

gallery.prevObstacle = function () {
    if (currentIndex > 0) {
        currentIndex--;
        loadObstacle(currentIndex);
    }
};

gallery.nextObstacle = function () {
    if (currentIndex < items.length - 1) {
        currentIndex++;
        loadObstacle(currentIndex);
    }
};

// 每帧渲染（由 main.js 的 animate 调用）
gallery.renderFrame = function (renderer) {
    if (!scene) return;
    const time = Date.now() * 0.001;
    if (currentObstacle) {
        currentObstacle.rotation.y += 0.005;
        const item = items[currentIndex];
        if (item.animate) item.animate(currentObstacle, time);
    }
    renderer.render(scene, camera);
};

// ---------- 触摸（拖动旋转视角，复刻原鼠标逻辑；快速横滑切换条目） ----------
gallery.onTouchStart = function (e, hitUi) {
    if (hitUi) { mouseDown = false; swipeStartX = null; return; }
    const t = e.touches[0];
    mouseDown = true;
    mouseX = t.clientX;
    mouseY = t.clientY;
    swipeStartX = t.clientX;
    swipeStartY = t.clientY;
    swipeStartTime = Date.now();
};

gallery.onTouchMove = function (e) {
    if (!mouseDown) return;
    const t = e.touches[0];
    const deltaX = t.clientX - mouseX;
    const deltaY = t.clientY - mouseY;

    rotateY += deltaX * 0.01;
    rotateX += deltaY * 0.01;
    rotateX = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, rotateX));

    const radius = 8;
    camera.position.x = Math.sin(rotateY) * Math.cos(rotateX) * radius;
    camera.position.y = Math.sin(rotateX) * radius + 2;
    camera.position.z = Math.cos(rotateY) * Math.cos(rotateX) * radius;
    camera.lookAt(0, GALLERY_LOOK_Y, 0);

    mouseX = t.clientX;
    mouseY = t.clientY;
};

gallery.onTouchEnd = function (e) {
    mouseDown = false;
    // 快速横滑切换障碍物（与拖动旋转区分：短时长、横向位移大、纵向位移小）
    if (swipeStartX !== null && e.changedTouches[0]) {
        const dx = e.changedTouches[0].clientX - swipeStartX;
        const dy = (e.changedTouches[0].clientY || 0) - (swipeStartY || 0);
        const dt = Date.now() - swipeStartTime;
        if (Math.abs(dx) > 60 && Math.abs(dy) < 50 && dt < 400) {
            if (dx < 0) gallery.nextObstacle();
            else gallery.prevObstacle();
        }
    }
    swipeStartX = null;
    swipeStartY = null;
};

// ---------- 信息面板绘制（原 DOM 面板 → canvas） ----------
const C = {
    cyan: '#00d9ff',
    white: '#ffffff',
    grey: '#888888',
    greyDark: '#666666',
    desc: '#cccccc',
    gold: '#ffd700',
    green: '#00ff88',
    amber: '#ffaa00',
    red: '#ff4444'
};
const FONT = '"Courier New", Courier, monospace';

function tagColor(tagClass) {
    if (tagClass === 'airway') return { bg: 'rgba(0, 217, 255, 0.2)', fg: C.cyan };
    return { bg: 'rgba(136, 136, 136, 0.3)', fg: '#aaaaaa' }; // ground / 默认
}
function healthColor(healthClass) {
    if (healthClass === 'health-high') return C.green;
    if (healthClass === 'health-medium') return C.amber;
    if (healthClass === 'health-low') return C.red;
    return C.white;
}

function wrapText(c, text, maxWidth) {
    const lines = [];
    let line = '';
    for (const ch of text) {
        if (c.measureText(line + ch).width > maxWidth && line) {
            lines.push(line);
            line = ch;
        } else {
            line += ch;
        }
    }
    if (line) lines.push(line);
    return lines;
}

function drawPanel(c, W, H, api) {
    const item = items[currentIndex];
    const panelTop = Math.floor(H * 0.42);

    // ---- 顶部标题 ----
    c.save();
    c.font = 'bold 26px ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = 'rgba(0, 217, 255, 0.45)';
    c.shadowBlur = 6;
    c.fillStyle = C.white;
    c.fillText('障碍物图鉴', W / 2, 30);
    c.restore();
    c.save();
    c.font = '13px ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = C.grey;
    c.fillText('了解每种障碍物的特性和应对方法', W / 2, 56);
    c.restore();

    // ---- 信息面板背景 ----
    c.fillStyle = 'rgba(20, 20, 40, 0.9)';
    c.fillRect(0, panelTop, W, H - panelTop);
    c.fillStyle = 'rgba(0, 217, 255, 0.3)';
    c.fillRect(0, panelTop, W, 1);

    // ---- 索引 ----
    c.save();
    c.font = '13px ' + FONT;
    c.textAlign = 'center';
    c.fillStyle = C.greyDark;
    c.fillText((currentIndex + 1) + ' / ' + items.length, W / 2, panelTop + 18);
    c.restore();

    // ---- 上一个 / 下一个 ----
    const navY = panelTop + 32;
    const navW = W / 2 - 24;
    api.button({
        id: 'galleryPrev', label: '上一个',
        x: 16, y: navY, w: navW, h: 42, r: 10,
        grad: ['rgba(0, 217, 255, 0.25)', 'rgba(0, 217, 255, 0.15)'],
        glowColor: 'rgba(0, 217, 255, 0.3)',
        textColor: C.cyan, size: 15,
        disabled: currentIndex === 0
    });
    api.button({
        id: 'galleryNext', label: '下一个',
        x: W - 16 - navW, y: navY, w: navW, h: 42, r: 10,
        grad: ['rgba(0, 217, 255, 0.25)', 'rgba(0, 217, 255, 0.15)'],
        glowColor: 'rgba(0, 217, 255, 0.3)',
        textColor: C.cyan, size: 15,
        disabled: currentIndex === items.length - 1
    });

    // ---- 卡片 ----
    let y = navY + 42 + 18;
    c.textBaseline = 'middle';
    c.save();
    c.font = 'bold 20px ' + FONT;
    c.textAlign = 'left';
    c.fillStyle = C.white;
    c.fillText(item.name, 20, y);
    c.restore();
    y += 20;
    c.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    c.beginPath();
    c.moveTo(20, y);
    c.lineTo(W - 20, y);
    c.stroke();
    y += 12;

    // 标签
    const tc = tagColor(item.tagClass);
    c.font = '12px ' + FONT;
    const tagW = c.measureText(item.tag).width + 24;
    c.fillStyle = tc.bg;
    roundRect(c, 20, y, tagW, 22, 11);
    c.fill();
    c.fillStyle = tc.fg;
    c.fillText(item.tag, 20 + tagW / 2, y + 11);
    y += 34;

    // 信息行
    const rows = [
        { label: '血量', value: String(item.health), color: healthColor(item.healthClass) },
        { label: '击毁奖励', value: item.reward, color: C.gold },
        { label: '出现位置', value: item.location, color: C.white }
    ];
    for (const row of rows) {
        c.font = '13px ' + FONT;
        c.fillStyle = C.grey;
        c.fillText(row.label, 20, y + 9);
        c.textAlign = 'right';
        c.fillStyle = row.color;
        c.fillText(row.value, W - 20, y + 9);
        c.textAlign = 'left';
        c.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        c.beginPath();
        c.moveTo(20, y + 26);
        c.lineTo(W - 20, y + 26);
        c.stroke();
        y += 32;
    }
    y += 6;

    // 描述
    c.font = '13px ' + FONT;
    const lines = wrapText(c, item.description, W - 40);
    c.fillStyle = C.desc;
    for (const line of lines) {
        c.fillText(line, 20, y + 8);
        y += 20;
    }

    // ---- 返回主菜单 ----
    const backW = 170;
    api.button({
        id: 'galleryBack', label: '返回主菜单',
        x: (W - backW) / 2, y: H - 64, w: backW, h: 44, r: 22,
        grad: ['rgba(255, 255, 255, 0.12)', 'rgba(255, 255, 255, 0.08)'],
        glowColor: 'rgba(255, 255, 255, 0.2)',
        textColor: C.white, size: 15
    });

    // ---- 操作提示 ----
    c.font = '11px ' + FONT;
    c.fillStyle = 'rgba(255, 255, 255, 0.5)';
    c.textAlign = 'left';
    c.fillText('拖动旋转视角', 14, H - 16);
}

function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
}

init();

module.exports = gallery;
