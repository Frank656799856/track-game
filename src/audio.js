// ========== 音效模块（抖音小游戏版） ==========
// 用 tt.createInnerAudioContext() 替代原 Web Audio API（fetch + decodeAudioData）。
// 音效源直接指向包内文件；保留原 5 个音效名与 playSound(name, volume) 音量语义。
'use strict';

const SOUND_NAMES = ['pickupCoin', 'jump', 'explosion', 'laserShoot', 'pickupBoost'];

const audio = {
    contexts: {},   // name -> InnerAudioContext
    failed: {}      // name -> 加载失败标记（静默，对齐原版行为）
};

// 加载音效（游戏启动时调用；保持与原 loadSounds() 相同的调用形态）
function loadSounds() {
    return new Promise((resolve) => {
        for (const name of SOUND_NAMES) {
            try {
                const ctx = tt.createInnerAudioContext();
                ctx.src = 'sounds/' + name + '.wav';
                ctx.loop = false;
                ctx.autoplay = false;
                ctx.onError(() => {
                    // 加载失败静默（对齐原版 console.warn 后置 null 的行为）
                    audio.failed[name] = true;
                    console.warn('音效 ' + name + ' 加载失败');
                });
                audio.contexts[name] = ctx;
            } catch (e) {
                audio.failed[name] = true;
                console.warn('音效 ' + name + ' 创建失败:', e && e.message);
            }
        }
        resolve();
    });
}

// 播放音效（带失败检查；stop+play 实现快速重触发，对齐原 BufferSource.start 语义）
function playSound(name, volume = 0.5) {
    const ctx = audio.contexts[name];
    if (!ctx || audio.failed[name]) {
        return; // 音效未加载或加载失败，静默返回
    }
    try {
        ctx.stop();
        ctx.volume = volume;
        ctx.play();
    } catch (e) {
        console.warn('播放音效 ' + name + ' 失败:', e && e.message);
    }
}

module.exports = { loadSounds, playSound };
