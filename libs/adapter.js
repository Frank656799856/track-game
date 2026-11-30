// ========== 抖音小游戏 浏览器 API 精简适配层 ==========
// 提供游戏代码依赖的 window/document/self 全局对象、主画布与触摸事件路由。
// 只兜游戏与 three.js r128 实际用到的浏览器 API，不引第三方 adapter。
/* global tt */
(function () {
    'use strict';
    if (typeof tt === 'undefined') {
        throw new Error('adapter.js 必须在抖音小游戏环境中加载（未找到 tt 全局对象）');
    }

    const sysInfo = tt.getSystemInfoSync() || {};
    const windowWidth = sysInfo.windowWidth || 375;
    const windowHeight = sysInfo.windowHeight || 667;
    const dpr = sysInfo.devicePixelRatio || 1;

    // 主画布：第一次 tt.createCanvas() 返回屏幕画布，之后调用返回离屏画布
    const mainCanvas = tt.createCanvas();
    mainCanvas.width = Math.floor(windowWidth * dpr);
    mainCanvas.height = Math.floor(windowHeight * dpr);
    if (!mainCanvas.style) mainCanvas.style = {}; // three.js setSize 会写 canvas.style.width/height
    if (typeof mainCanvas.addEventListener !== 'function') mainCanvas.addEventListener = function () {};
    if (typeof mainCanvas.removeEventListener !== 'function') mainCanvas.removeEventListener = function () {};

    const g = typeof globalThis !== 'undefined' ? globalThis : this;

    // 安全定义全局属性（浏览器里 window.innerWidth 等是只读访问器，直接赋值会抛 TypeError）
    function defGlobal(key, value) {
        try {
            Object.defineProperty(g, key, { value: value, writable: true, configurable: true });
        } catch (e) {
            try { g[key] = value; } catch (e2) { /* 忽略 */ }
        }
    }

    // window/self 指向全局对象
    defGlobal('window', g);
    defGlobal('self', g);
    defGlobal('innerWidth', windowWidth);
    defGlobal('innerHeight', windowHeight);
    defGlobal('devicePixelRatio', dpr);

    // 浏览器 API 兜底空实现（防 three.js / 残留代码引用报错）
    defGlobal('addEventListener', function () {});
    defGlobal('removeEventListener', function () {});

    // 音频走 audio.js（tt.createInnerAudioContext），显式禁用 Web Audio 引用
    defGlobal('AudioContext', undefined);
    defGlobal('webkitAudioContext', undefined);

    if (typeof performance === 'undefined' || !performance.now) {
        defGlobal('performance', { now: function () { return Date.now(); } });
    }
    if (typeof requestAnimationFrame !== 'function') {
        defGlobal('requestAnimationFrame', function (cb) {
            return setTimeout(function () { cb(Date.now()); }, 1000 / 60);
        });
    }
    if (typeof Image === 'undefined' && typeof tt.createImage === 'function') {
        defGlobal('Image', tt.createImage);
    }

    // document 兜底：three.js 内部（createElementNS 等）可能引用；游戏业务代码已不再调用 getElementById
    function fakeElement(tag) {
        return {
            tagName: String(tag || 'div').toUpperCase(),
            style: {},
            children: [],
            textContent: '',
            innerHTML: '',
            setAttribute: function () {},
            getAttribute: function () { return null; },
            appendChild: function () {},
            removeChild: function () {},
            remove: function () {},
            addEventListener: function () {},
            removeEventListener: function () {},
            classList: { add: function () {}, remove: function () {}, contains: function () { return false; } }
        };
    }
    defGlobal('document', {
        createElement: function (tag) {
            if (String(tag).toLowerCase() === 'canvas') return tt.createCanvas();
            return fakeElement(tag);
        },
        createElementNS: function (ns, tag) { return g.document.createElement(tag); },
        getElementById: function () { return null; },
        addEventListener: function () {},
        removeEventListener: function () {},
        documentElement: fakeElement('html'),
        body: fakeElement('body'),
        fullscreenElement: null,
        exitFullscreen: function () {}
    });

    // 触摸事件路由：映射为 {touches:[{clientX,clientY}], changedTouches:[...]} 后派发给游戏层
    function normalize(e) {
        const src = e || {};
        const map = function (list) {
            return (list || []).map(function (t) {
                return { identifier: t.identifier, clientX: t.clientX, clientY: t.clientY };
            });
        };
        const changed = (src.changedTouches && src.changedTouches.length) ? src.changedTouches : src.touches;
        return {
            touches: map(src.touches),
            changedTouches: map(changed),
            timeStamp: src.timeStamp || 0
        };
    }
    const touchHandlers = { start: [], move: [], end: [] };
    function dispatch(kind, e) {
        const ev = normalize(e);
        for (let i = 0; i < touchHandlers[kind].length; i++) {
            try { touchHandlers[kind][i](ev); } catch (err) { console.error('[adapter] touch handler error:', err); }
        }
    }
    defGlobal('__touchHandlers', touchHandlers);
    defGlobal('__dispatchTouch', dispatch);
    if (tt.onTouchStart) tt.onTouchStart(function (e) { dispatch('start', e); });
    if (tt.onTouchMove) tt.onTouchMove(function (e) { dispatch('move', e); });
    if (tt.onTouchEnd) tt.onTouchEnd(function (e) { dispatch('end', e); });
    if (tt.onTouchCancel) tt.onTouchCancel(function (e) { dispatch('end', e); });

    // 暴露主画布与系统信息给游戏层
    defGlobal('__mainCanvas', mainCanvas);
    defGlobal('__sysInfo', sysInfo);
})();
