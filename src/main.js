// ========== 轨道跑酷 · 抖音小游戏版游戏本体 ==========
// 由 index.html 的游戏 JS 剥离而来；仅替换壳层（UI/音频/输入/入口），
// 游戏数值、物理与关卡逻辑保持原样未动。
'use strict';
const THREE = require('../libs/three.min.js');
const ui = require('./ui.js');
const gallery = require('./gallery.js');
const audio = require('./audio.js');

        // ========== 游戏设置总览（所有可调整参数）==========
        const GAME_CONFIG = {
            // ========== 玩家设置 ==========
            player: {
                sphereRadius: 0.5,           // 玩家球体半径
                trackWidth: 1.8,             // 轨道宽度
                trackGap: 0.15,              // 轨道间距
                groundY: 0.5,                // 地面Y位置（等于sphereRadius）
                jumpForce: 8,                // 跳跃力度
                gravity: 25,                 // 重力加速度
                maxFallSpeed: 8,             // 最大下落速度
                maxBaseSpeed: 40,            // 最大基础速度
                speedGrowthRate: 0.5,        // 速度增长速率（每秒）
                speedRecoveryRate: 10,       // 速度恢复速率（每秒）
                trackSwitchSpeed: 10,        // 地面轨道切换速度（线性插值系数）
                airwayVerticalSpeed: 2.5,    // 气流跑道垂直移动速度（格/秒）
                airwaySwitchSpeed: 8,        // 气流跑道横向切换速度
                jumpHeight: 1.5,             // 跳跃目标高度
                jumpVelocityMultiplier: 6,   // 跳跃速度乘数
                baseSpeed: 20,               // 初始基础速度（等于segmentLength）
                boostAmount: 5,              // 加速增加的速度
                boostDuration: 5,            // 加速持续时间（秒）
                invulnerableDuration: 1.5,   // 开局无敌时间（秒）
                collisionSpeedPenalty: 0.6,  // 碰撞后速度保留比例（0.6=保留40%）
                collisionDamage: 1           // 碰撞伤害（生命值）
            },
            
            // ========== 子弹系统 ==========
            bullet: {
                speed: 65,                   // 子弹速度（格/秒）
                radius: 0.15,                // 子弹半径
                shootCooldown: 0.21,         // 射击冷却时间（秒）
                range: 150,                  // 子弹射击范围（格）
                color: 0xffff00,             // 子弹颜色（黄色）
                emissiveIntensity: 2         // 发光强度
            },
            
            // ========== 浮空障碍物墙（气流跑道）==========
            airwayWall: {
                interval: 180,               // 生成间隔（格）
                width: 10,                   // 总宽度（格）
                height: 4.5,                 // 总高度（格）
                depth: 1,                    // 厚度（格）
                blockWidth: 2,               // 单个小障碍物宽度（格）
                blockHeight: 1.5,            // 单个小障碍物高度（格）
                coinReward: 10,              // 每击毁一个小障碍物奖励金币
                invulnerableTime: 0.5,       // 碰撞后无敌时间（秒）
                color: 0xff4444,            // 障碍物颜色
                emissiveColor: 0xff2222,     // 发光颜色
                emissiveIntensity: 0.5       // 发光强度
            },
            
            // ========== 金币障碍物（气流跑道）==========
            goldObstacle: {
                health: 3,                   // 血量
                intervalMin: 200,            // 最小生成间隔（格）
                intervalMax: 300,            // 最大生成间隔（格）
                size: 2,                     // 尺寸（格）
                initialOffset: 100,          // 初始偏移（格）
                bulletRewardMin: 120,        // 子弹击毁最小奖励（积分）
                bulletRewardMax: 200,        // 子弹击毁最大奖励（积分）
                playerRewardMin: 60,         // 玩家碰撞击毁最小奖励（积分）
                playerRewardMax: 100,        // 玩家碰撞击毁最大奖励（积分）
                flyingCoinCount: 5,          // 击毁时飞出金币数量
                color: 0xffd700,            // 障碍物颜色
                emissiveColor: 0xffaa00,     // 发光颜色
                emissiveIntensity: 0.8       // 发光强度
            },
            
            // ========== 八面体障碍物（气流跑道）==========
            octoberObstacle: {
                health: 2,                   // 血量
                size: 2,                     // 尺寸（格）
                floatRange: 1.5,             // 上下浮动范围（格）
                floatSpeed: 1.0,             // 浮动速度（周期/秒）
                intervalMin: 150,            // 最小生成间隔（格）
                intervalMax: 250,            // 最大生成间隔（格）
                initialOffset: 80,           // 初始偏移（格）
                reward: 80,                  // 击毁奖励（积分）
                color: 0x0088ff,             // 障碍物颜色（蓝色）
                emissiveColor: 0x0044aa,     // 发光颜色
                emissiveIntensity: 0.6       // 发光强度
            },
            
            // ========== 普通球形障碍物（气流跑道）==========
            sphereObstacle: {
                health: 1,                   // 血量
                size: 1.5,                   // 半径（格）
                intervalMin: 80,             // 最小生成间隔（格）
                intervalMax: 120,            // 最大生成间隔（格）
                initialOffset: 60,           // 初始偏移（格）
                reward: 30,                  // 击毁奖励（积分）
                color: 0x888888,             // 障碍物颜色（灰色）
                emissiveColor: 0x444444,     // 发光颜色
                emissiveIntensity: 0.3       // 发光强度
            },
            
            // ========== 气流系统（地面）==========
            airflow: {
                interval: 69,                // 刷新间隔（格）
                height: 8,                   // 托举高度（格）
                force: 50,                   // 向上推力
                particles: 30,               // 粒子数量
                length: 7.5,                 // 长度（格）
                offsetBase: 20,              // 在障碍物前方的基准偏移距离
                maxUpwardSpeed: 10,          // 最大上升速度
                color: 0x00ffff              // 气流颜色
            },
            
            // ========== 大型气流系统（地面）==========
            largeAirflow: {
                interval: 24,                // 刷新间隔（轨道数）
                height: 40,                  // 托举高度（格）
                force: 130,                  // 向上推力
                particles: 60,               // 粒子数量
                length: 15,                  // 长度（格）
                offset: 10,                  // 在障碍物前方的偏移距离
                maxUpwardSpeed: 30,          // 最大上升速度
                color: 0x00aaff              // 气流颜色
            },
            
            // ========== 气流跑道系统 ==========
            airway: {
                height: 18,                  // 跑道高度（格）
                width: 3,                    // 跑道宽度（格）
                count: 3,                    // 跑道数量
                yMargin: 2.0,                // Y坐标容差（上下活动范围）
                trackSpacing: 4,             // 气流跑道间距
                segmentLength: 20,           // 每段跑道长度
                visibleSegments: 15,         // 每条跑道可见段数
                particleCount: 10,           // 跑道粒子数量
                color: 0x00ffff              // 跑道颜色
            },
            
            // ========== 向下气流系统（气流跑道）==========
            downwardAirflow: {
                intervalMin: 600,            // 最小间隔（格）
                intervalMax: 1000,           // 最大间隔（格）
                height: 18,                  // 高度（与气流跑道一致）
                force: 80,                   // 向下推力
                particles: 40,               // 粒子数量
                length: 10,                  // 长度（格）
                color: 0xff4444              // 气流颜色（红色）
            },
            
            // ========== 地面障碍物 ==========
            groundObstacle: {
                interval: 23,                // 生成间隔（格）
                tallChance: 0.3,             // 生成大型障碍物的概率
                normalSize: 1.5,             // 普通障碍物尺寸
                normalHeight: 1.0,           // 普通障碍物高度
                tallHeight: 2.2,             // 大型障碍物高度
                tallLength: 7.5,             // 大型障碍物长度
                tallWidth: 1.5,              // 大型障碍物宽度
                coinsOnTallMin: 2,           // 大型障碍物上金币最小数量
                coinsOnTallMax: 4            // 大型障碍物上金币最大数量
            },
            
            // ========== 金币系统（地面）==========
            coin: {
                groupCount: 5,               // 每组金币数量
                interval: 35,                // 生成间隔（格）
                value: 10,                   // 每个金币价值（积分）
                radius: 0.3,                 // 金币半径
                thickness: 0.08,             // 金币厚度
                height: 0.8,                 // 悬空高度
                rotationSpeed: 3,            // 旋转速度（每秒）
                color: 0xffd700,             // 金币颜色
                emissiveColor: 0xffaa00,     // 发光颜色
                emissiveIntensity: 0.5       // 发光强度
            },
            
            // ========== 加速补给 ==========
            boost: {
                interval: 150,               // 生成间隔（格）
                collisionRadius: 0.6         // 碰撞判定半径
            },
            
            // ========== 气流跑道加速风环 ==========
            airwayWindRing: {
                interval: 300,              // 生成间隔（格）
                speedBoost: 8,              // 加速量（格/秒）
                duration: 5,                // 持续时间（秒）
                height: 18                  // 高度（与气流跑道一致）
            },
            
            // ========== 轨道系统 ==========
            track: {
                segmentLength: 20,           // 每段轨道长度
                blockLength: 2.5,            // 区块长度
                pillarInterval: 50,          // 柱子间隔
                visibleSegments: 8,          // 可见轨道段数
                wallHeight: 0.2,             // 轨道墙高度
                edgeThickness: 0.05          // 轨道边缘厚度
            },
            
            // ========== 粒子特效系统 ==========
            particles: {
                explosionCount: 50,          // 爆炸粒子数量
                explosionSpeedMin: 3,        // 爆炸粒子最小速度
                explosionSpeedMax: 8,        // 爆炸粒子最大速度
                explosionDecay: 3,           // 爆炸衰减速率
                coinParticleCount: 20,       // 金币粒子数量
                coinParticleSpeedMin: 2,     // 金币粒子最小速度
                coinParticleSpeedMax: 5,     // 金币粒子最大速度
                coinParticleDecay: 2,        // 金币粒子衰减速率
                coinGlowDecay: 2,            // 金币发光粒子衰减速率
                coinGlowSpawnChance: 0.3     // 金币发光粒子生成概率
            },
            
            // ========== 游戏状态系统 ==========
            game: {
                maxHealth: 5,                // 最大生命值
                scorePerDistance: 2,         // 每多少格获得1积分
                scorePerCoin: 15,            // 每个金币获得积分
                obstacleDestroyScore: 50,    // 地面障碍物击毁积分
                tallObstacleCoinScore: 15    // 大型障碍物上金币积分
            },
            
            // ========== 碰撞判定系统 ==========
            collision: {
                tolerance: 0.15,             // Y轴碰撞容差
                sphereCollisionScale: 0.8,   // 玩家球体碰撞判定缩放（小于1更宽松）
                coinCollisionRadius: 0.35,   // 金币碰撞半径
                boostCollisionRadius: 0.6    // 加速补给碰撞半径
            }
        };

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0a0a1a);
        scene.fog = new THREE.Fog(0x0a0a1a, 30, 250);

        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.set(0, 3, 6);

        const renderer = new THREE.WebGLRenderer({ canvas: window.__mainCanvas, antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        const ambientLight = new THREE.AmbientLight(0x333366, 0.5);
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
        directionalLight.position.set(5, 10, 5);
        scene.add(directionalLight);

        const playerLight = new THREE.PointLight(0x00ffff, 1.5, 20);
        playerLight.position.set(0, 2, 0);
        scene.add(playerLight);

        const sphereRadius = GAME_CONFIG.player.sphereRadius;
        const trackWidth = GAME_CONFIG.player.trackWidth;
        const trackGap = GAME_CONFIG.player.trackGap;
        const totalTrackWidth = trackWidth * 3 + trackGap * 2;
        const groundY = GAME_CONFIG.player.groundY;

        const trackPositions = [
            -totalTrackWidth / 2 + trackWidth / 2,
            0,
            totalTrackWidth / 2 - trackWidth / 2
        ];

        // ========== 子弹系统 ==========
        const BULLET_SPEED = GAME_CONFIG.bullet.speed;
        const BULLET_RADIUS = GAME_CONFIG.bullet.radius;
        const SHOOT_COOLDOWN = GAME_CONFIG.bullet.shootCooldown;
        const BULLET_RANGE = GAME_CONFIG.bullet.range;
        const bullets = [];
        const bulletMaterial = new THREE.MeshStandardMaterial({
            color: 0xffff00,
            emissive: 0xffff00,
            emissiveIntensity: 2
        });

        // ========== 浮空障碍物墙系统 ==========
        const AIRWAY_WALL_INTERVAL = GAME_CONFIG.airwayWall.interval;
        const AIRWAY_WALL_WIDTH = GAME_CONFIG.airwayWall.width;
        const AIRWAY_WALL_HEIGHT = GAME_CONFIG.airwayWall.height;
        const AIRWAY_WALL_DEPTH = GAME_CONFIG.airwayWall.depth;
        const AIRWAY_WALL_BLOCK_WIDTH = GAME_CONFIG.airwayWall.blockWidth;
        const AIRWAY_WALL_BLOCK_HEIGHT = GAME_CONFIG.airwayWall.blockHeight;
        const AIRWAY_WALL_INVULNERABLE_TIME = GAME_CONFIG.airwayWall.invulnerableTime;
        const AIRWAY_WALL_COIN_REWARD = GAME_CONFIG.airwayWall.coinReward;
        const airwayWalls = [];
        let nextAirwayWallDistance = 0;
        const airwayWallMaterial = new THREE.MeshStandardMaterial({
            color: 0xff4444,
            emissive: 0xff2222,
            emissiveIntensity: 0.5
        });

        // ========== 空中金币障碍物系统 ==========
        const GOLD_OBSTACLE_HEALTH = GAME_CONFIG.goldObstacle.health;
        const GOLD_OBSTACLE_INTERVAL_MIN = GAME_CONFIG.goldObstacle.intervalMin;
        const GOLD_OBSTACLE_INTERVAL_MAX = GAME_CONFIG.goldObstacle.intervalMax;
        const GOLD_OBSTACLE_SIZE = GAME_CONFIG.goldObstacle.size;
        const goldObstacles = [];
        let nextGoldObstacleDistance = GAME_CONFIG.goldObstacle.initialOffset;
        const goldObstacleMaterial = new THREE.MeshStandardMaterial({
            color: 0xffd700,
            emissive: 0xffaa00,
            emissiveIntensity: 0.8,
            metalness: 0.9,
            roughness: 0.2
        });

        // ========== 八面体障碍物系统 ==========
        const OCTOBER_OBSTACLE_SIZE = GAME_CONFIG.octoberObstacle.size;
        const OCTOBER_OBSTACLE_HEALTH = GAME_CONFIG.octoberObstacle.health;
        const OCTOBER_OBSTACLE_FLOAT_RANGE = GAME_CONFIG.octoberObstacle.floatRange;
        const OCTOBER_OBSTACLE_FLOAT_SPEED = GAME_CONFIG.octoberObstacle.floatSpeed;
        const OCTOBER_OBSTACLE_INTERVAL_MIN = GAME_CONFIG.octoberObstacle.intervalMin;
        const OCTOBER_OBSTACLE_INTERVAL_MAX = GAME_CONFIG.octoberObstacle.intervalMax;
        const octoberObstacles = [];
        let nextOctoberObstacleDistance = GAME_CONFIG.octoberObstacle.initialOffset;
        const octoberObstacleMaterial = new THREE.MeshStandardMaterial({
            color: 0x0088ff,
            emissive: 0x0044aa,
            emissiveIntensity: 0.6,
            metalness: 0.9,
            roughness: 0.2
        });

        // ========== 普通球形障碍物系统（气流跑道）==========
        const SPHERE_OBSTACLE_SIZE = GAME_CONFIG.sphereObstacle.size;
        const SPHERE_OBSTACLE_INTERVAL_MIN = GAME_CONFIG.sphereObstacle.intervalMin;
        const SPHERE_OBSTACLE_INTERVAL_MAX = GAME_CONFIG.sphereObstacle.intervalMax;
        const sphereObstacles = [];
        let nextSphereObstacleDistance = GAME_CONFIG.sphereObstacle.initialOffset;
        const sphereObstacleMaterial = new THREE.MeshStandardMaterial({
            color: 0x888888,
            emissive: 0x444444,
            emissiveIntensity: 0.3,
            metalness: 0.9,
            roughness: 0.3
        });

        const playerSphere = new THREE.Mesh(
            new THREE.SphereGeometry(sphereRadius, 32, 32),
            new THREE.MeshStandardMaterial({
                color: 0x2266ff,
                metalness: 0.9,
                roughness: 0.1,
                emissive: 0x0044ff,
                emissiveIntensity: 0.5
            })
        );
        playerSphere.position.set(trackPositions[1], groundY, 0); // 精确对齐到中轨道
        scene.add(playerSphere);

        const playerGlow = new THREE.Mesh(
            new THREE.SphereGeometry(sphereRadius * 1.1, 32, 32),
            new THREE.MeshBasicMaterial({
                color: 0x00aaff,
                transparent: true,
                opacity: 0.2
            })
        );
        playerSphere.add(playerGlow);

        const segmentLength = GAME_CONFIG.track.segmentLength;
        const pillarInterval = GAME_CONFIG.track.pillarInterval;
        const obstacleInterval = GAME_CONFIG.groundObstacle.interval;
        const visibleSegments = GAME_CONFIG.track.visibleSegments;
        const trackSegments = [];
        const BLOCK_LENGTH = GAME_CONFIG.track.blockLength;
        
        // ========== 气流系统 ==========
        const AIRFLOW_INTERVAL = GAME_CONFIG.airflow.interval;
        const AIRFLOW_HEIGHT = GAME_CONFIG.airflow.height;
        const AIRFLOW_FORCE = GAME_CONFIG.airflow.force;
        const AIRFLOW_PARTICLES = GAME_CONFIG.airflow.particles;
        const AIRFLOW_LENGTH = GAME_CONFIG.airflow.length;
        const AIRFLOW_OFFSET_BASE = GAME_CONFIG.airflow.offsetBase;
        
        // ========== 大型气流系统 ==========
        const LARGE_AIRFLOW_INTERVAL = GAME_CONFIG.largeAirflow.interval;
        const LARGE_AIRFLOW_HEIGHT = GAME_CONFIG.largeAirflow.height;
        const LARGE_AIRFLOW_FORCE = GAME_CONFIG.largeAirflow.force;
        const LARGE_AIRFLOW_PARTICLES = GAME_CONFIG.largeAirflow.particles;
        const LARGE_AIRFLOW_LENGTH = GAME_CONFIG.largeAirflow.length;
        const LARGE_AIRFLOW_OFFSET = GAME_CONFIG.largeAirflow.offset;
        
        // ========== 气流跑道系统 ==========
        const AIRWAY_HEIGHT = GAME_CONFIG.airway.height;
        const AIRWAY_WIDTH = GAME_CONFIG.airway.width;
        const AIRWAY_COUNT = GAME_CONFIG.airway.count;
        const AIRWAY_Y_MARGIN = GAME_CONFIG.airway.yMargin;
        const AIRWAY_SWITCH_SPEED = GAME_CONFIG.player.airwaySwitchSpeed;
        
        // ========== 重力系统 ==========
const MAX_FALL_SPEED = GAME_CONFIG.player.maxFallSpeed;
const gravity = GAME_CONFIG.player.gravity;

// ========== 向下气流系统 ==========
const DOWNWARD_AIRFLOW_MIN_INTERVAL = GAME_CONFIG.downwardAirflow.intervalMin;
const DOWNWARD_AIRFLOW_MAX_INTERVAL = GAME_CONFIG.downwardAirflow.intervalMax;
const DOWNWARD_AIRFLOW_HEIGHT = GAME_CONFIG.downwardAirflow.height;
const DOWNWARD_AIRFLOW_FORCE = GAME_CONFIG.downwardAirflow.force;
const DOWNWARD_AIRFLOW_PARTICLES = GAME_CONFIG.downwardAirflow.particles;
const DOWNWARD_AIRFLOW_LENGTH = GAME_CONFIG.downwardAirflow.length;
const downwardAirflows = [];
let nextDownwardAirflowDistance = 0;

        const pillarMaterial = new THREE.MeshStandardMaterial({
            color: 0x6666ff,
            emissive: 0x3333ff,
            emissiveIntensity: 0.5
        });

        const trackMaterial = new THREE.MeshStandardMaterial({
            color: 0x222244,
            metalness: 0.5,
            roughness: 0.5
        });

        const edgeMaterial = new THREE.MeshStandardMaterial({
            color: 0x00ffff,
            emissive: 0x00ffff,
            emissiveIntensity: 0.5
        });

        const dividerMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });

        const wallMaterial = new THREE.MeshStandardMaterial({
            color: 0x4444aa,
            metalness: 0.7,
            roughness: 0.3,
            emissive: 0x2222aa,
            emissiveIntensity: 0.3
        });

        const obstacleMaterial = new THREE.MeshStandardMaterial({
            color: 0xff6600,
            metalness: 0.8,
            roughness: 0.2,
            emissive: 0xaa3300,
            emissiveIntensity: 0.6
        });

        function createTrackSegment() {
            const group = new THREE.Group();
            group.userData.blocks = []; // 存储所有区块，用于大坑系统

            const numBlocks = Math.floor(segmentLength / BLOCK_LENGTH); // 每段轨道的区块数量

            for (let i = 0; i < 3; i++) {
                const xOffset = (i - 1) * (trackWidth + trackGap);
                
                // 为每个轨道创建多个区块
                for (let j = 0; j < numBlocks; j++) {
                    const trackGeometry = new THREE.BoxGeometry(trackWidth, 0.2, BLOCK_LENGTH);
                    const track = new THREE.Mesh(trackGeometry, trackMaterial);
                    const zOffset = (j - numBlocks / 2 + 0.5) * BLOCK_LENGTH;
                    track.position.set(xOffset, -0.1, zOffset);
                    track.userData.trackIndex = i;
                    track.userData.blockIndex = j;
                    track.userData.isBlock = true;
                    group.add(track);
                    group.userData.blocks.push(track);

                    // 为每个区块添加边缘
                    const leftEdge = new THREE.Mesh(
                        new THREE.BoxGeometry(0.05, 0.25, BLOCK_LENGTH),
                        edgeMaterial
                    );
                    leftEdge.position.set(xOffset - trackWidth / 2, 0.025, zOffset);
                    group.add(leftEdge);

                    const rightEdge = new THREE.Mesh(
                        new THREE.BoxGeometry(0.05, 0.25, BLOCK_LENGTH),
                        edgeMaterial
                    );
                    rightEdge.position.set(xOffset + trackWidth / 2, 0.025, zOffset);
                    group.add(rightEdge);
                }
            }

            const divider1 = new THREE.Mesh(
                new THREE.BoxGeometry(0.08, 0.05, segmentLength),
                dividerMaterial
            );
            divider1.position.set(-trackWidth / 2 - trackGap / 2, 0.01, 0);
            group.add(divider1);

            const divider2 = new THREE.Mesh(
                new THREE.BoxGeometry(0.08, 0.05, segmentLength),
                dividerMaterial
            );
            divider2.position.set(trackWidth / 2 + trackGap / 2, 0.01, 0);
            group.add(divider2);

            const wallHeight = 0.2;

            const leftWall = new THREE.Mesh(
                new THREE.BoxGeometry(0.2, wallHeight, segmentLength),
                wallMaterial
            );
            leftWall.position.set(-totalTrackWidth / 2 - 0.1, wallHeight / 2, 0);
            group.add(leftWall);

            const rightWall = new THREE.Mesh(
                new THREE.BoxGeometry(0.2, wallHeight, segmentLength),
                wallMaterial
            );
            rightWall.position.set(totalTrackWidth / 2 + 0.1, wallHeight / 2, 0);
            group.add(rightWall);

            return group;
        }

        function createPillarGroup() {
            const group = new THREE.Group();

            const leftPillar = new THREE.Mesh(
                new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8),
                pillarMaterial
            );
            leftPillar.position.set(-totalTrackWidth / 2 - 0.3, 1.25, 0);
            group.add(leftPillar);

            const rightPillar = new THREE.Mesh(
                new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8),
                pillarMaterial
            );
            rightPillar.position.set(totalTrackWidth / 2 + 0.3, 1.25, 0);
            group.add(rightPillar);

            const lightMaterial1 = new THREE.MeshBasicMaterial({ color: 0x00ffff });
            const lightMaterial2 = new THREE.MeshBasicMaterial({ color: 0xff00ff });

            const leftLight = new THREE.Mesh(
                new THREE.SphereGeometry(0.12, 16, 16),
                lightMaterial1
            );
            leftLight.position.set(-totalTrackWidth / 2 - 0.3, 2.55, 0);
            leftLight.userData.isCyan = true;
            group.add(leftLight);

            const rightLight = new THREE.Mesh(
                new THREE.SphereGeometry(0.12, 16, 16),
                lightMaterial2
            );
            rightLight.position.set(totalTrackWidth / 2 + 0.3, 2.55, 0);
            rightLight.userData.isCyan = false;
            group.add(rightLight);

            return group;
        }

        function createObstacle() {
            const obstacleSize = GAME_CONFIG.groundObstacle.normalSize;
            const obstacleHeight = GAME_CONFIG.groundObstacle.normalHeight;
            const obstacle = new THREE.Mesh(
                new THREE.BoxGeometry(obstacleSize, obstacleHeight, obstacleSize),
                obstacleMaterial
            );
            obstacle.position.y = obstacleHeight / 2;
            obstacle.userData.size = { x: obstacleSize, y: obstacleHeight, z: obstacleSize };
            obstacle.userData.type = 'normal';
            return obstacle;
        }

        // 大型障碍物材质
        const tallObstacleMaterial = new THREE.MeshStandardMaterial({
            color: 0x9933ff,
            metalness: 0.8,
            roughness: 0.2,
            emissive: 0x6611aa,
            emissiveIntensity: 0.6
        });

        function createTallObstacle() {
            const tallObstacleHeight = GAME_CONFIG.groundObstacle.tallHeight;
            const tallObstacleLength = GAME_CONFIG.groundObstacle.tallLength;
            const tallObstacleWidth = GAME_CONFIG.groundObstacle.tallWidth;
            const obstacle = new THREE.Group();
            
            const obstacleMesh = new THREE.Mesh(
                new THREE.BoxGeometry(tallObstacleWidth, tallObstacleHeight, tallObstacleLength),
                tallObstacleMaterial
            );
            obstacleMesh.position.y = tallObstacleHeight / 2;
            obstacle.add(obstacleMesh);
            
            // 在大型障碍物顶部添加金币
            const coinsOnObstacle = GAME_CONFIG.groundObstacle.coinsOnTallMin + 
                Math.floor(Math.random() * (GAME_CONFIG.groundObstacle.coinsOnTallMax - GAME_CONFIG.groundObstacle.coinsOnTallMin + 1));
            for (let i = 0; i < coinsOnObstacle; i++) {
                // 使用圆柱体几何体表示金币（更像硬币）
                const coinGeometry = new THREE.CylinderGeometry(0.35, 0.35, 0.1, 32);
                const coin = new THREE.Mesh(coinGeometry, coinMaterial);
                coin.rotation.z = Math.PI / 2; // 竖立放置
                coin.position.set(
                    (Math.random() - 0.5) * (tallObstacleWidth - 0.8), // 在障碍物宽度范围内随机位置
                    tallObstacleHeight + 0.4, // 在障碍物顶部上方
                    -tallObstacleLength / 2 + 1.5 + i * 2.5 // 在障碍物长度范围内分布
                );
                coin.userData.type = 'obstacle_coin';
                coin.userData.rotationAngle = 0; // 累积旋转角度
                obstacle.add(coin);
            }
            
            obstacle.userData.size = { x: tallObstacleWidth, y: tallObstacleHeight, z: tallObstacleLength };
            obstacle.userData.type = 'tall';
            return obstacle;
        }

        // ========== 金币系统 ==========
        // 金币材质（发光金色）
        const coinMaterial = new THREE.MeshStandardMaterial({
            color: 0xffd700,
            metalness: 1.0,
            roughness: 0.2,
            emissive: 0xffaa00,
            emissiveIntensity: 0.5
        });

        // 创建金币
        function createCoin() {
            const coinRadius = GAME_CONFIG.coin.radius;
            const coinThickness = GAME_CONFIG.coin.thickness;
            const coin = new THREE.Mesh(
                new THREE.CylinderGeometry(coinRadius, coinRadius, coinThickness, 32),
                coinMaterial
            );
            // 竖立放置
            coin.rotation.z = Math.PI / 2;
            coin.position.y = GAME_CONFIG.coin.height;
            coin.userData.type = 'coin';
            return coin;
        }

        // 创建金币组
        function createCoinGroup() {
            const group = new THREE.Group();
            group.userData.type = 'coinGroup';

            // 随机生成金币数量（1-3个，减少到原来的1/3）
            const coinCount = 1 + Math.floor(Math.random() * 3);

            // 随机选择轨道
            const trackIndex = Math.floor(Math.random() * 3);
            const baseX = trackPositions[trackIndex];

            // 在选定的轨道上生成金币
            for (let i = 0; i < coinCount; i++) {
                const coin = createCoin();
                coin.position.x = baseX + (Math.random() - 0.5) * 0.3; // 稍微偏离轨道中心
                coin.position.z = -i * 2; // 每个金币间隔2单位
                coin.userData.trackIndex = trackIndex;
                group.add(coin);
            }

            return group;
        }

        // ========== 加速补给系统 ==========
        // 加速补给材质（发光蓝绿色）
        const boostMaterial = new THREE.MeshStandardMaterial({
            color: 0x00ffff,
            metalness: 0.9,
            roughness: 0.1,
            emissive: 0x00ffaa,
            emissiveIntensity: 0.8
        });

        // 创建加速补给
        function createBoost() {
            const group = new THREE.Group();
            group.userData.type = 'boost';

            // 箭头形状主体
            const arrowShape = new THREE.Shape();
            arrowShape.moveTo(0, 0.5);
            arrowShape.lineTo(0.3, 0);
            arrowShape.lineTo(0.15, 0);
            arrowShape.lineTo(0.15, -0.4);
            arrowShape.lineTo(-0.15, -0.4);
            arrowShape.lineTo(-0.15, 0);
            arrowShape.lineTo(-0.3, 0);
            arrowShape.closePath();

            const extrudeSettings = {
                depth: 0.1,
                bevelEnabled: true,
                bevelThickness: 0.02,
                bevelSize: 0.02,
                bevelSegments: 3
            };

            const arrowGeometry = new THREE.ExtrudeGeometry(arrowShape, extrudeSettings);
            const arrow = new THREE.Mesh(arrowGeometry, boostMaterial);
            arrow.rotation.x = -Math.PI / 2;
            arrow.position.y = 0.3;
            group.add(arrow);

            // 添加发光环
            const ringGeometry = new THREE.RingGeometry(0.4, 0.5, 32);
            const ring = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({
                color: 0x00ffff,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.6
            }));
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.02;
            group.add(ring);

            return group;
        }

        // 创建加速补给组
        function createBoostGroup() {
            const group = new THREE.Group();
            group.userData.type = 'boostGroup';

            // 随机选择轨道
            const trackIndex = Math.floor(Math.random() * 3);
            const baseX = trackPositions[trackIndex];

            const boost = createBoost();
            boost.position.x = baseX;
            boost.userData.trackIndex = trackIndex;
            group.add(boost);

            return group;
        }

        // 创建气流跑道加速风环
        function createWindRing() {
            const group = new THREE.Group();
            group.userData.type = 'windRing';

            // 随机选择气流跑道
            const trackIndex = Math.floor(Math.random() * 3);
            const baseX = airwayTrackPositions[trackIndex];
            group.position.x = baseX;

            const ringRadius = AIRWAY_WIDTH / 2;

            const windRingGeometry = new THREE.RingGeometry(ringRadius * 0.8, ringRadius, 64);
            const windRingMaterial = new THREE.MeshBasicMaterial({
                color: 0xff8800,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.8
            });
            const windRing = new THREE.Mesh(windRingGeometry, windRingMaterial);
            group.add(windRing);

            const windRingGlowGeometry = new THREE.RingGeometry(ringRadius * 0.7, ringRadius * 1.1, 64);
            const windRingGlowMaterial = new THREE.MeshBasicMaterial({
                color: 0xffaa00,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.4
            });
            const windRingGlow = new THREE.Mesh(windRingGlowGeometry, windRingGlowMaterial);
            group.add(windRingGlow);

            const particleCount = 10;
            const particleGeometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const velocities = [];

            for (let i = 0; i < particleCount; i++) {
                const angle = (i / particleCount) * Math.PI * 2;
                const dist = ringRadius * 0.9;
                const height = (Math.random() - 0.5) * ringRadius * 0.5;
                positions[i * 3] = Math.cos(angle) * dist;
                positions[i * 3 + 1] = height;
                positions[i * 3 + 2] = Math.sin(angle) * dist;
                velocities.push({
                    angle: angle,
                    speed: 0.02 + Math.random() * 0.02,
                    radius: dist,
                    height: height,
                    heightSpeed: (Math.random() - 0.5) * 0.02
                });
            }

            particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            const particleMaterial = new THREE.PointsMaterial({
                color: 0xffcc00,
                size: 0.05,
                transparent: true,
                opacity: 0.9
            });
            const particles = new THREE.Points(particleGeometry, particleMaterial);
            group.add(particles);
            group.userData.particles = particles;
            group.userData.particleVelocities = velocities;
            group.userData.trackIndex = trackIndex;
            group.userData.ringRadius = ringRadius;

            return group;
        }

        const coinInterval = GAME_CONFIG.coin.interval;
        const boostInterval = GAME_CONFIG.boost.interval;
        const visibleCoins = Math.ceil(120 / coinInterval) + 2;
        const visibleBoosts = Math.ceil(120 / boostInterval) + 2;

        // 大坑警示标识材质（自发光）
        const warningMaterial = new THREE.MeshBasicMaterial({ color: 0xff3300 });
        const stripeMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });

        // 在轨道段上生成大坑
        function generatePit(segment) {
            if (!segment.userData.blocks || segment.userData.blocks.length === 0) {
                return;
            }

            // 随机选择要删除的轨道（1条为主，2条概率很低）
            const tracksToRemove = [];
            const rand = Math.random();
            let numTracks;
            if (rand < 0.85) {
                numTracks = 1; // 85%概率：1条轨道
            } else {
                numTracks = 2; // 15%概率：2条轨道
            }

            while (tracksToRemove.length < numTracks) {
                const trackIndex = Math.floor(Math.random() * 3);
                if (!tracksToRemove.includes(trackIndex)) {
                    tracksToRemove.push(trackIndex);
                }
            }

            // 删除选定轨道上的一个区块（随机选择中间位置的区块）
            const blocks = segment.userData.blocks;

            for (const trackIndex of tracksToRemove) {
                const trackBlocks = blocks.filter(b => b.userData.trackIndex === trackIndex);

                if (trackBlocks.length >= 1) {
                    // 随机选择一个中间位置的区块删除
                    const middleIndex = Math.floor(trackBlocks.length / 2);
                    const blockToRemove = trackBlocks[middleIndex];

                    // 记录大坑位置信息，用于放置警示标识（使用局部坐标）
                    const pitZ = blockToRemove.userData.startZ;
                    const pitX = (trackIndex - 1) * (trackWidth + trackGap);

                    segment.remove(blockToRemove);
                    blockToRemove.geometry.dispose();

                    // 更新区块数组
                    segment.userData.blocks = blocks.filter(b => b !== blockToRemove);

                    // 在大坑前方添加警示标识
                    const warningGroup = new THREE.Group();
                    warningGroup.userData.type = 'warning';

                    // 警示条纹（交替红黄条纹）
                    const stripeWidth = trackWidth * 0.8;
                    const stripeLength = 0.3;

                    for (let i = 0; i < 3; i++) {
                        const mat = i % 2 === 0 ? warningMaterial : stripeMaterial;
                        const stripe = new THREE.Mesh(
                            new THREE.BoxGeometry(stripeWidth, 0.02, stripeLength),
                            mat
                        );
                        stripe.position.set(0, 0.01, i * 0.4);
                        warningGroup.add(stripe);
                    }

                    // 警示箭头（指向大坑方向）
                    const arrowShape = new THREE.Shape();
                    arrowShape.moveTo(0, 0.3);
                    arrowShape.lineTo(0.2, 0);
                    arrowShape.lineTo(0.1, 0);
                    arrowShape.lineTo(0.1, -0.3);
                    arrowShape.lineTo(-0.1, -0.3);
                    arrowShape.lineTo(-0.1, 0);
                    arrowShape.lineTo(-0.2, 0);
                    arrowShape.closePath();

                    const arrowGeometry = new THREE.ShapeGeometry(arrowShape);
                    const arrow = new THREE.Mesh(
                        arrowGeometry,
                        new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide })
                    );
                    arrow.rotation.x = -Math.PI / 2;
                    arrow.position.set(0, 0.02, -0.6);
                    warningGroup.add(arrow);

                    warningGroup.position.set(pitX, 0, pitZ + BLOCK_LENGTH * 1.5);
                    segment.add(warningGroup);
                }
            }
        }

        // ========== 气流系统 ==========
        // 气流数组
        const airflows = [];
        
        // ========== 大型气流系统 ==========
        // 大型气流数组
        const largeAirflows = [];
        let largeAirflowCounter = 0; // 计数器
        
        // ========== 气流跑道系统 ==========
        // 三条气流跑道，每条跑道独立管理
        const airways = []; // [track0_segments, track1_segments, track2_segments]
        const AIRWAY_SEGMENT_LENGTH = GAME_CONFIG.airway.segmentLength;
        const AIRWAY_VISIBLE_SEGMENTS = GAME_CONFIG.airway.visibleSegments;
        
        // 气流跑道独立坐标（不套用地面轨道坐标）
        const AIRWAY_TRACK_SPACING = GAME_CONFIG.airway.trackSpacing;
        const airwayTrackPositions = [
            -AIRWAY_TRACK_SPACING, // 左跑道
            0,                      // 中跑道
            AIRWAY_TRACK_SPACING    // 右跑道
        ];
        
        // 创建气流跑道段
        function createAirwaySegment() {
            const group = new THREE.Group();
            group.userData.type = 'airway_segment';
            
            // 创建跑道边界线
            const lineMaterial = new THREE.LineBasicMaterial({ 
                color: 0x00ffff, 
                transparent: true, 
                opacity: 0.6 
            });
            
            // 左右边界线
            const leftLineGeom = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(-AIRWAY_WIDTH / 2, 0, -AIRWAY_SEGMENT_LENGTH / 2),
                new THREE.Vector3(-AIRWAY_WIDTH / 2, 0, AIRWAY_SEGMENT_LENGTH / 2)
            ]);
            const rightLineGeom = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(AIRWAY_WIDTH / 2, 0, -AIRWAY_SEGMENT_LENGTH / 2),
                new THREE.Vector3(AIRWAY_WIDTH / 2, 0, AIRWAY_SEGMENT_LENGTH / 2)
            ]);
            
            const leftLine = new THREE.Line(leftLineGeom, lineMaterial);
            const rightLine = new THREE.Line(rightLineGeom, lineMaterial);
            group.add(leftLine);
            group.add(rightLine);
            
            // 创建粒子效果
            const particleCount = GAME_CONFIG.airway.particleCount;
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const velocities = [];
            const baseHeights = []; // 存储每个粒子的基础高度
            
            for (let i = 0; i < particleCount; i++) {
                positions[i * 3] = (Math.random() - 0.5) * AIRWAY_WIDTH;
                // 粒子分散在跑道上下2格范围内
                const baseHeight = (Math.random() - 0.5) * 4; // -2 到 +2
                baseHeights.push(baseHeight);
                positions[i * 3 + 1] = baseHeight;
                positions[i * 3 + 2] = (Math.random() - 0.5) * AIRWAY_SEGMENT_LENGTH;
                
                velocities.push({
                    speed: 3 + Math.random() * 2, // 向前运动速度
                    phase: Math.random() * Math.PI * 2,
                    floatSpeed: 1 + Math.random() * 1.5, // 浮动速度
                    floatAmplitude: 1 + Math.random() * 1.5 // 浮动幅度
                });
            }
            
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            
            const material = new THREE.PointsMaterial({
                color: 0x00ffff,
                size: 0.3,
                transparent: true,
                opacity: 0.7,
                blending: THREE.AdditiveBlending
            });
            
            const particles = new THREE.Points(geometry, material);
            particles.frustumCulled = false;
            group.add(particles);
            group.userData.particles = particles;
            group.userData.velocities = velocities;
            group.userData.baseHeights = baseHeights;
            group.userData.time = 0;
            
            return group;
        }
        
        // 初始化气流跑道
        function initAirways() {
            // 清空气流跑道
            for (const trackSegments of airways) {
                for (const segment of trackSegments) {
                    scene.remove(segment);
                    segment.userData.particles.geometry.dispose();
                    segment.userData.particles.material.dispose();
                }
            }
            airways.length = 0;
            
            // 创建三条平行的气流跑道
            for (let track = 0; track < AIRWAY_COUNT; track++) {
                const trackSegments = [];
                const airwayX = airwayTrackPositions[track]; // 使用气流跑道独立坐标
                
                for (let i = 0; i < AIRWAY_VISIBLE_SEGMENTS; i++) {
                    const segment = createAirwaySegment();
                    segment.position.x = airwayX;
                    segment.position.y = AIRWAY_HEIGHT;
                    segment.position.z = -i * AIRWAY_SEGMENT_LENGTH - AIRWAY_SEGMENT_LENGTH;
                    scene.add(segment);
                    trackSegments.push(segment);
                }
                
                airways.push(trackSegments);
            }
        }
        
        // 更新气流跑道
        function updateAirways(deltaTime, moveDist) {
            // 更新所有跑道的所有段
            for (const trackSegments of airways) {
                for (const segment of trackSegments) {
                    segment.position.z += moveDist;
                    
                    // 更新粒子动画（相对于玩家向前运动）
                    segment.userData.time += deltaTime;
                    const positions = segment.userData.particles.geometry.attributes.position.array;
                    const velocities = segment.userData.velocities;
                    const particleCount = positions.length / 3;
                    
                    for (let i = 0; i < particleCount; i++) {
                        const i3 = i * 3;
                        
                        // 获取该粒子的基础高度和浮动参数
                        const baseHeight = segment.userData.baseHeights[i];
                        const velocity = velocities[i];
                        
                        // 多层正弦波叠加，产生自然的起伏效果
                        const floatOffset1 = Math.sin(segment.userData.time * velocity.floatSpeed + velocity.phase) * velocity.floatAmplitude;
                        const floatOffset2 = Math.sin(segment.userData.time * velocity.floatSpeed * 2 + velocity.phase * 1.5) * (velocity.floatAmplitude * 0.5);
                        const floatOffset3 = Math.sin(segment.userData.time * velocity.floatSpeed * 0.5 + velocity.phase * 0.5) * (velocity.floatAmplitude * 0.3);
                        
                        // 总高度 = 基础高度 + 多层浮动
                        positions[i3 + 1] = baseHeight + floatOffset1 + floatOffset2 + floatOffset3;
                        
                        // 限制高度范围在跑道上下2格内
                        if (positions[i3 + 1] > 2) positions[i3 + 1] = 2;
                        if (positions[i3 + 1] < -2) positions[i3 + 1] = -2;
                        
                        // 粒子相对于玩家向后运动（产生气流感），比玩家快10格/秒
                        const relativeSpeed = gameState.currentSpeed + 10;
                        positions[i3 + 2] -= relativeSpeed * deltaTime;
                        
                        // 当粒子到达段的后端时，循环回到前端
                        if (positions[i3 + 2] < -AIRWAY_SEGMENT_LENGTH / 2) {
                            positions[i3 + 2] = AIRWAY_SEGMENT_LENGTH / 2;
                        }
                    }
                    segment.userData.particles.geometry.attributes.position.needsUpdate = true;
                }
                
                // 回收超出范围的跑道段（每条跑道独立回收）
                const recycleThreshold = AIRWAY_SEGMENT_LENGTH;
                const firstSegment = trackSegments[0];
                
                if (firstSegment.position.z > recycleThreshold) {
                    const recycledSegment = trackSegments.shift();
                    const lastSegment = trackSegments[trackSegments.length - 1];
                    
                    // 将回收的段放到最后
                    recycledSegment.position.z = lastSegment.position.z - AIRWAY_SEGMENT_LENGTH;
                    trackSegments.push(recycledSegment);
                }
            }
        }
        
        // 检测玩家是否在气流跑道上
        function checkAirwayInteraction() {
            // 如果正在下降，跳过检测，避免重新被捕获回气流跑道
            if (gameState.isDescending) {
                return { onAirway: false };
            }
            
            const playerY = playerSphere.position.y;
            const playerX = playerSphere.position.x;
            const playerZ = playerSphere.position.z;
            
            // 检查玩家是否在气流跑道高度范围内
            if (playerY >= AIRWAY_HEIGHT - AIRWAY_Y_MARGIN && 
                playerY <= AIRWAY_HEIGHT + AIRWAY_Y_MARGIN + 2) {
                
                // 遍历所有跑道
                for (let trackIndex = 0; trackIndex < AIRWAY_COUNT; trackIndex++) {
                    const trackSegments = airways[trackIndex];
                    if (!trackSegments) continue;
                    
                    const airwayX = airwayTrackPositions[trackIndex]; // 使用气流跑道坐标
                    
                    // 遍历该跑道的所有段
                    for (const segment of trackSegments) {
                        const airwayZ = segment.position.z;
                        
                        // 检查X和Z范围
                        const dx = Math.abs(playerX - airwayX);
                        const dz = Math.abs(playerZ - airwayZ);
                        
                        if (dx < AIRWAY_WIDTH / 2 + sphereRadius && dz < AIRWAY_SEGMENT_LENGTH / 2 + 2) {
                            return { 
                                onAirway: true, 
                                trackIndex: trackIndex, 
                                x: airwayX
                            };
                        }
                    }
                }
            }
            
            return { onAirway: false };
        }
        
        // 根据玩家速度动态计算气流偏移量
        function getDynamicAirflowOffset() {
            // 基础偏移量 + 速度相关增量
            // 速度越快，需要更早看到气流
            const speedFactor = Math.max(0, gameState.currentSpeed - gameState.baseSpeed);
            const offsetIncrement = speedFactor * 3; // 每超过基础速度1格/秒，增加1.5单位偏移
            return AIRFLOW_OFFSET_BASE + offsetIncrement;
        }
        
        // 查找最近的紫色障碍物
        function findNearestTallObstacle(z) {
            let nearest = null;
            let minDistance = Infinity;
            
            for (const obstacle of obstacles) {
                if (obstacle.userData.type === 'tall') {
                    const distance = obstacle.position.z - z;
                    if (distance > 0 && distance < minDistance) {
                        minDistance = distance;
                        nearest = obstacle;
                    }
                }
            }
            
            return nearest;
        }
        
        // 在紫色障碍物前面生成气流
        function generateAirflowNearTallObstacle() {
            // 查找最近的紫色障碍物
            const nearestTall = findNearestTallObstacle(-150);
            
            if (nearestTall) {
                // 在紫色障碍物前面生成气流（使用动态偏移量）
                const airflowX = nearestTall.position.x;
                const dynamicOffset = getDynamicAirflowOffset();
                const airflowZ = nearestTall.position.z + BLOCK_LENGTH / 2 + dynamicOffset;
                
                // 检查该位置是否已有气流
                const exists = airflows.some(a => 
                    Math.abs(a.position.z - airflowZ) < 5 && 
                    a.position.x === airflowX
                );
                
                if (!exists) {
                    const airflow = createAirflow(airflowX, airflowZ);
                    return airflow;
                }
            }
            
            return null;
        }
        
        // 创建气流（粒子特效）
        function createAirflow(x, z) {
            const group = new THREE.Group();
            group.userData.type = 'airflow';
            group.userData.startZ = z;
            group.userData.length = AIRFLOW_LENGTH;
            group.userData.height = AIRFLOW_HEIGHT;
            
            // 设置气流组的世界位置
            group.position.set(x, 0, z);
            
            // 创建气流粒子（使用局部坐标）
            const particleCount = AIRFLOW_PARTICLES;
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const velocities = [];
            
            for (let i = 0; i < particleCount; i++) {
                // 粒子在气流区域内随机分布（使用局部坐标）
                positions[i * 3] = (Math.random() - 0.5) * 1.2; // X方向小范围（相对于气流中心）
                positions[i * 3 + 1] = Math.random() * AIRFLOW_HEIGHT; // Y方向从0到气流高度
                positions[i * 3 + 2] = (Math.random() - 0.5) * AIRFLOW_LENGTH; // Z方向在气流长度内（局部坐标）
                
                // 粒子向上运动的速度
                velocities.push({
                    x: (Math.random() - 0.5) * 0.5,
                    y: 2 + Math.random() * 2, // 向上速度
                    z: (Math.random() - 0.5) * 0.5
                });
            }
            
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            
            // 水蓝色材质
            const material = new THREE.PointsMaterial({
                color: 0x00ffff,
                size: 0.3,
                transparent: true,
                opacity: 0.8,
                blending: THREE.AdditiveBlending
            });
            
            const particles = new THREE.Points(geometry, material);
            particles.frustumCulled = false;
            group.add(particles);
            group.userData.particles = particles;
            group.userData.velocities = velocities;
            group.userData.time = 0;
            
            return group;
        }
        
        // 更新气流粒子特效
        function updateAirflowParticles(group, deltaTime) {
            group.userData.time += deltaTime;
            
            const positions = group.userData.particles.geometry.attributes.position.array;
            const velocities = group.userData.velocities;
            const particleCount = positions.length / 3;
            const length = group.userData.length;
            const height = group.userData.height;
            
            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                
                // 更新位置
                positions[i3] += velocities[i].x * deltaTime;
                positions[i3 + 1] += velocities[i].y * deltaTime;
                positions[i3 + 2] += velocities[i].z * deltaTime;
                
                // 如果粒子超出范围，重置到底部（使用局部坐标）
                if (positions[i3 + 1] > height || positions[i3 + 1] < 0) {
                    // 重置到随机底部位置（局部坐标，相对于气流组中心）
                    positions[i3] = (Math.random() - 0.5) * 1.2;
                    positions[i3 + 1] = 0;
                    positions[i3 + 2] = (Math.random() - 0.5) * length;
                }
                
                // X和Z方向的轻微漂移
                const drift = Math.sin(group.userData.time * 2 + i) * 0.1;
                positions[i3] += drift * deltaTime;
            }
            
            group.userData.particles.geometry.attributes.position.needsUpdate = true;
            
            // 闪烁效果
            group.userData.particles.material.opacity = 0.6 + Math.sin(group.userData.time * 5) * 0.3;
        }
        
        // 检测玩家是否在气流中
        function checkAirflowInteraction() {
            for (const airflow of airflows) {
                const airflowX = airflow.position.x;
                const airflowZ = airflow.position.z;
                const airflowLength = airflow.userData.length;
                const airflowHeight = airflow.userData.height;
                
                // 检查玩家是否在气流范围内
                const dx = Math.abs(playerSphere.position.x - airflowX);
                const dz = Math.abs(playerSphere.position.z - airflowZ);
                const dy = playerSphere.position.y;
                
                // X方向范围（气流宽度约1.2）
                // Z方向范围（气流长度）
                // Y方向范围（气流高度内）
                if (dx < 0.8 && dz < airflowLength / 2 && dy < airflowHeight && dy > 0) {
                    return {
                        inAirflow: true,
                        force: AIRFLOW_FORCE,
                        height: airflowHeight
                    };
                }
            }
            return { inAirflow: false };
        }
        
        // ========== 大型气流创建函数 ==========
        function createLargeAirflow(x, z) {
            const group = new THREE.Group();
            group.userData.type = 'large_airflow';
            group.userData.startZ = z;
            group.userData.length = LARGE_AIRFLOW_LENGTH;
            group.userData.height = LARGE_AIRFLOW_HEIGHT;
            
            // 设置气流组的世界位置
            group.position.set(x, 0, z);
            
            // 创建气流粒子（使用局部坐标）
            const particleCount = LARGE_AIRFLOW_PARTICLES;
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const velocities = [];
            
            for (let i = 0; i < particleCount; i++) {
                // 粒子在气流区域内随机分布（使用局部坐标）
                positions[i * 3] = (Math.random() - 0.5) * 2.5; // X方向稍宽
                positions[i * 3 + 1] = Math.random() * LARGE_AIRFLOW_HEIGHT; // Y方向从0到气流高度
                positions[i * 3 + 2] = (Math.random() - 0.5) * LARGE_AIRFLOW_LENGTH; // Z方向在气流长度内
                
                // 粒子向上运动的速度
                velocities.push({
                    x: (Math.random() - 0.5) * 0.8,
                    y: 4 + Math.random() * 3, // 更快的向上速度
                    z: (Math.random() - 0.5) * 0.8
                });
            }
            
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            
            // 蓝色材质（更亮的蓝色）
            const material = new THREE.PointsMaterial({
                color: 0x00aaff,
                size: 0.5,
                transparent: true,
                opacity: 0.9,
                blending: THREE.AdditiveBlending
            });
            
            const particles = new THREE.Points(geometry, material);
            particles.frustumCulled = false;
            group.add(particles);
            group.userData.particles = particles;
            group.userData.velocities = velocities;
            group.userData.time = 0;
            
            // 添加大的蓝色箭头标识
            const arrowGroup = new THREE.Group();
            const arrowCount = 5; // 多个箭头
            for (let i = 0; i < arrowCount; i++) {
                const arrowShape = new THREE.Shape();
                arrowShape.moveTo(0, 1.5);
                arrowShape.lineTo(0.8, 0);
                arrowShape.lineTo(0.3, 0);
                arrowShape.lineTo(0.3, -1);
                arrowShape.lineTo(-0.3, -1);
                arrowShape.lineTo(-0.3, 0);
                arrowShape.lineTo(-0.8, 0);
                arrowShape.closePath();
                
                const arrowGeometry = new THREE.ShapeGeometry(arrowShape);
                const arrowMaterial = new THREE.MeshBasicMaterial({
                    color: 0x00aaff,
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.9
                });
                const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial);
                arrow.rotation.x = -Math.PI / 2;
                arrow.position.set(0, 0.1 + i * 3, -LARGE_AIRFLOW_LENGTH / 2 + 3 + i * 3);
                arrow.scale.set(2, 2, 2); // 大箭头
                arrowGroup.add(arrow);
            }
            group.add(arrowGroup);
            group.userData.arrows = arrowGroup;
            
            return group;
        }
        
        // 更新大型气流粒子特效
        function updateLargeAirflowParticles(group, deltaTime) {
            group.userData.time += deltaTime;
            
            const positions = group.userData.particles.geometry.attributes.position.array;
            const velocities = group.userData.velocities;
            const particleCount = positions.length / 3;
            const length = group.userData.length;
            const height = group.userData.height;
            
            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                
                // 更新位置
                positions[i3] += velocities[i].x * deltaTime;
                positions[i3 + 1] += velocities[i].y * deltaTime;
                positions[i3 + 2] += velocities[i].z * deltaTime;
                
                // 如果粒子超出范围，重置到底部
                if (positions[i3 + 1] > height || positions[i3 + 1] < 0) {
                    positions[i3] = (Math.random() - 0.5) * 2.5;
                    positions[i3 + 1] = 0;
                    positions[i3 + 2] = (Math.random() - 0.5) * length;
                }
                
                // 轻微漂移
                const drift = Math.sin(group.userData.time * 2 + i) * 0.15;
                positions[i3] += drift * deltaTime;
            }
            
            group.userData.particles.geometry.attributes.position.needsUpdate = true;
            
            // 箭头动画
            if (group.userData.arrows) {
                for (let i = 0; i < group.userData.arrows.children.length; i++) {
                    const arrow = group.userData.arrows.children[i];
                    // 向上移动的动画
                    arrow.position.y = 0.1 + ((group.userData.time * 3 + i * 3) % LARGE_AIRFLOW_HEIGHT);
                    // 闪烁效果
                    arrow.material.opacity = 0.7 + Math.sin(group.userData.time * 5 + i) * 0.3;
                }
            }
            
            // 闪烁效果
            group.userData.particles.material.opacity = 0.7 + Math.sin(group.userData.time * 4) * 0.3;
        }
        
        // 检测玩家是否在大型气流中
        function checkLargeAirflowInteraction() {
            for (const airflow of largeAirflows) {
                const airflowX = airflow.position.x;
                const airflowZ = airflow.position.z;
                const airflowLength = airflow.userData.length;
                
                // 检查玩家是否在气流X和Z范围内
                const dx = Math.abs(playerSphere.position.x - airflowX);
                const dz = Math.abs(playerSphere.position.z - airflowZ);
                
                // 只要玩家在气流的X和Z范围内，就触发气流效果
                // 移除Y方向的限制，让玩家可以一直被推上去
                if (dx < 1.5 && dz < airflowLength / 2) {
                    return {
                        inAirflow: true,
                        force: LARGE_AIRFLOW_FORCE,
                        targetHeight: AIRWAY_HEIGHT // 目标高度是气流跑道高度
                    };
                }
            }
            return { inAirflow: false };
        }

// ========== 向下气流系统 ==========
        // 创建向下气流（粒子特效 + 向下箭头标识）
        function createDownwardAirflow(x, z, trackIndex) {
            const group = new THREE.Group();
            group.userData.type = 'downward_airflow';
            group.userData.startZ = z;
            group.userData.length = DOWNWARD_AIRFLOW_LENGTH;
            group.userData.height = DOWNWARD_AIRFLOW_HEIGHT;
            group.userData.trackIndex = trackIndex;
            
            // 设置气流组的世界位置
            group.position.set(x, DOWNWARD_AIRFLOW_HEIGHT, z);
            
            // 创建向下气流粒子（使用局部坐标）
            const particleCount = DOWNWARD_AIRFLOW_PARTICLES;
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const velocities = [];
            
            for (let i = 0; i < particleCount; i++) {
                // 粒子在气流区域内随机分布（使用局部坐标）
                positions[i * 3] = (Math.random() - 0.5) * 2; // X方向范围
                positions[i * 3 + 1] = Math.random() * 8; // Y方向从0到8（向下流动）
                positions[i * 3 + 2] = (Math.random() - 0.5) * DOWNWARD_AIRFLOW_LENGTH; // Z方向在气流长度内
                
                // 粒子向下运动的速度
                velocities.push({
                    x: (Math.random() - 0.5) * 0.5,
                    y: -3 - Math.random() * 3, // 向下速度
                    z: (Math.random() - 0.5) * 0.5
                });
            }
            
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            
            // 红色材质（与向上气流区分）
            const material = new THREE.PointsMaterial({
                color: 0xff4444,
                size: 0.4,
                transparent: true,
                opacity: 0.9,
                blending: THREE.AdditiveBlending
            });
            
            const particles = new THREE.Points(geometry, material);
            particles.frustumCulled = false;
            group.add(particles);
            group.userData.particles = particles;
            group.userData.velocities = velocities;
            group.userData.time = 0;
            
            // 添加向下的箭头标识
            const arrowGroup = new THREE.Group();
            const arrowCount = 4;
            for (let i = 0; i < arrowCount; i++) {
                const arrowShape = new THREE.Shape();
                arrowShape.moveTo(0, -1.5);
                arrowShape.lineTo(0.8, 0);
                arrowShape.lineTo(0.3, 0);
                arrowShape.lineTo(0.3, 1);
                arrowShape.lineTo(-0.3, 1);
                arrowShape.lineTo(-0.3, 0);
                arrowShape.lineTo(-0.8, 0);
                arrowShape.closePath();
                
                const arrowGeometry = new THREE.ShapeGeometry(arrowShape);
                const arrowMaterial = new THREE.MeshBasicMaterial({
                    color: 0xff4444,
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.9
                });
                const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial);
                arrow.rotation.x = -Math.PI / 2;
                arrow.position.set(0, 0.5 + i * 2, -DOWNWARD_AIRFLOW_LENGTH / 2 + 2 + i * 2);
                arrow.scale.set(1.5, 1.5, 1.5);
                arrowGroup.add(arrow);
            }
            group.add(arrowGroup);
            group.userData.arrows = arrowGroup;
            
            return group;
        }

        // 更新向下气流粒子特效
        function updateDownwardAirflowParticles(group, deltaTime) {
            group.userData.time += deltaTime;
            
            const positions = group.userData.particles.geometry.attributes.position.array;
            const velocities = group.userData.velocities;
            const particleCount = positions.length / 3;
            const length = group.userData.length;
            
            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                
                // 更新位置
                positions[i3] += velocities[i].x * deltaTime;
                positions[i3 + 1] += velocities[i].y * deltaTime;
                positions[i3 + 2] += velocities[i].z * deltaTime;
                
                // 如果粒子超出范围（向下），重置到顶部
                if (positions[i3 + 1] < 0 || positions[i3 + 1] > 8) {
                    positions[i3] = (Math.random() - 0.5) * 2;
                    positions[i3 + 1] = 8;
                    positions[i3 + 2] = (Math.random() - 0.5) * length;
                }
                
                // 轻微漂移
                const drift = Math.sin(group.userData.time * 2 + i) * 0.1;
                positions[i3] += drift * deltaTime;
            }
            
            group.userData.particles.geometry.attributes.position.needsUpdate = true;
            
            // 箭头动画
            if (group.userData.arrows) {
                for (let i = 0; i < group.userData.arrows.children.length; i++) {
                    const arrow = group.userData.arrows.children[i];
                    // 向下移动的动画（从8向下移动到0，然后重置）
                    arrow.position.y = 8 - ((group.userData.time * 3 + i * 2) % 8);
                    // 闪烁效果
                    arrow.material.opacity = 0.7 + Math.sin(group.userData.time * 5 + i) * 0.3;
                }
            }
            
            // 闪烁效果
            group.userData.particles.material.opacity = 0.7 + Math.sin(group.userData.time * 4) * 0.3;
        }

        // 创建子弹
        function createBullet(x, y, z) {
            const bullet = new THREE.Mesh(
                new THREE.SphereGeometry(BULLET_RADIUS, 16, 16),
                bulletMaterial
            );
            bullet.position.set(x, y, z);
            bullet.userData.type = 'bullet';
            bullet.userData.startZ = z; // 记录初始Z位置，用于计算飞行距离
            scene.add(bullet);
            return bullet;
        }

        // 创建浮空障碍物墙（多个小障碍物拼接）
        function createAirwayWall(z) {
            const wallGroup = new THREE.Group();
            wallGroup.userData.type = 'airway_wall';
            
            const blockWidth = AIRWAY_WALL_BLOCK_WIDTH;
            const blockHeight = AIRWAY_WALL_BLOCK_HEIGHT;
            const blockDepth = AIRWAY_WALL_DEPTH;
            
            const blocksX = Math.floor(AIRWAY_WALL_WIDTH / blockWidth); // 5列
            const blocksY = Math.floor(AIRWAY_WALL_HEIGHT / blockHeight); // 3行
            
            wallGroup.userData.blocks = [];
            
            for (let x = 0; x < blocksX; x++) {
                for (let y = 0; y < blocksY; y++) {
                    const blockGeometry = new THREE.BoxGeometry(blockWidth, blockHeight, blockDepth);
                    const block = new THREE.Mesh(blockGeometry, airwayWallMaterial);
                    
                    const posX = (x - blocksX / 2) * blockWidth + blockWidth / 2;
                    const posY = y * blockHeight + blockHeight / 2;
                    
                    block.position.set(posX, posY, 0);
                    block.userData.block = true;
                    block.userData.destroyed = false;
                    block.userData.position = new THREE.Vector3(posX, posY, 0);
                    
                    wallGroup.add(block);
                    wallGroup.userData.blocks.push(block);
                }
            }
            
            wallGroup.position.z = z;
            wallGroup.position.y = AIRWAY_HEIGHT + sphereRadius - AIRWAY_WALL_HEIGHT / 2;
            wallGroup.userData.size = new THREE.Vector3(AIRWAY_WALL_WIDTH, AIRWAY_WALL_HEIGHT, AIRWAY_WALL_DEPTH);
            wallGroup.userData.destroyed = false;
            
            scene.add(wallGroup);
            return wallGroup;
        }

        // 创建空中金币障碍物（需要打3下，带血条）
        function createGoldObstacle(z) {
            const group = new THREE.Group();
            group.userData.type = 'gold_obstacle';
            
            // 创建金币障碍物主体（圆柱体）
            const geometry = new THREE.CylinderGeometry(GOLD_OBSTACLE_SIZE / 2, GOLD_OBSTACLE_SIZE / 2, GOLD_OBSTACLE_SIZE, 32);
            const mesh = new THREE.Mesh(geometry, goldObstacleMaterial);
            mesh.position.y = GOLD_OBSTACLE_SIZE / 2;
            group.add(mesh);
            
            // 随机选择一条轨道
            const trackIndex = Math.floor(Math.random() * AIRWAY_COUNT);
            const trackX = airwayTrackPositions[trackIndex];
            
            // 在玩家活动范围内随机生成Y位置
            const minY = AIRWAY_HEIGHT + sphereRadius - AIRWAY_Y_MARGIN + GOLD_OBSTACLE_SIZE / 2;
            const maxY = AIRWAY_HEIGHT + sphereRadius + AIRWAY_Y_MARGIN - GOLD_OBSTACLE_SIZE / 2;
            const randomY = minY + Math.random() * (maxY - minY);
            
            group.position.set(trackX, randomY, z);
            group.userData.health = GOLD_OBSTACLE_HEALTH;
            group.userData.maxHealth = GOLD_OBSTACLE_HEALTH;
            group.userData.destroyed = false;
            group.userData.size = new THREE.Vector3(GOLD_OBSTACLE_SIZE, GOLD_OBSTACLE_SIZE, GOLD_OBSTACLE_SIZE);
            
            // 创建血条容器
            const healthBarGroup = new THREE.Group();
            
            // 血条背景
            const bgGeometry = new THREE.BoxGeometry(3, 0.3, 0.1);
            const bgMaterial = new THREE.MeshBasicMaterial({ color: 0x333333 });
            const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
            bgMesh.position.y = GOLD_OBSTACLE_SIZE + 0.5;
            healthBarGroup.add(bgMesh);
            
            // 血条
            const barGeometry = new THREE.BoxGeometry(3, 0.2, 0.15);
            const barMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
            const barMesh = new THREE.Mesh(barGeometry, barMaterial);
            barMesh.position.y = GOLD_OBSTACLE_SIZE + 0.5;
            barMesh.name = 'healthBar';
            healthBarGroup.add(barMesh);
            
            healthBarGroup.visible = false; // 初始隐藏血条（满血时不显示）
            group.add(healthBarGroup);
            
            scene.add(group);
            return group;
        }

        // 创建八面体障碍物（蓝色金属材质，上下浮动，血量2）
        function createOctoberObstacle(z) {
            const group = new THREE.Group();
            
            // 创建八面体几何体
            const geometry = new THREE.OctahedronGeometry(OCTOBER_OBSTACLE_SIZE / 2);
            const mesh = new THREE.Mesh(geometry, octoberObstacleMaterial);
            mesh.position.y = OCTOBER_OBSTACLE_SIZE / 2;
            group.add(mesh);
            
            // 随机选择一条轨道
            const trackIndex = Math.floor(Math.random() * AIRWAY_COUNT);
            const trackX = airwayTrackPositions[trackIndex];
            
            // 基础Y位置（在玩家活动范围内）
            const minY = AIRWAY_HEIGHT + sphereRadius - AIRWAY_Y_MARGIN + OCTOBER_OBSTACLE_SIZE / 2;
            const maxY = AIRWAY_HEIGHT + sphereRadius + AIRWAY_Y_MARGIN - OCTOBER_OBSTACLE_SIZE / 2;
            const baseY = minY + Math.random() * (maxY - minY);
            
            group.position.set(trackX, baseY, z);
            
            // 存储用户数据
            group.userData = {
                health: OCTOBER_OBSTACLE_HEALTH,
                maxHealth: OCTOBER_OBSTACLE_HEALTH,
                destroyed: false,
                baseY: baseY,
                floatOffset: Math.random() * Math.PI * 2, // 随机起始相位
                size: new THREE.Vector3(OCTOBER_OBSTACLE_SIZE, OCTOBER_OBSTACLE_SIZE, OCTOBER_OBSTACLE_SIZE),
                points: GAME_CONFIG.octoberObstacle.reward
            };
            
            // 添加血条
            const healthBarGroup = new THREE.Group();
            
            // 血条背景
            const bgGeometry = new THREE.BoxGeometry(3, 0.3, 0.1);
            const bgMaterial = new THREE.MeshBasicMaterial({ color: 0x333333 });
            const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
            bgMesh.position.y = OCTOBER_OBSTACLE_SIZE + 0.5;
            healthBarGroup.add(bgMesh);
            
            // 血条
            const barGeometry = new THREE.BoxGeometry(3, 0.2, 0.15);
            const barMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
            const barMesh = new THREE.Mesh(barGeometry, barMaterial);
            barMesh.position.y = OCTOBER_OBSTACLE_SIZE + 0.5;
            barMesh.name = 'healthBar';
            healthBarGroup.add(barMesh);
            
            healthBarGroup.visible = false;
            group.add(healthBarGroup);
            
            scene.add(group);
            return group;
        }

        // 更新八面体障碍物血条显示
        function updateOctoberObstacleHealthBar(obstacle) {
            const healthBarGroup = obstacle.children.find(c => c instanceof THREE.Group && c.children.some(child => child.name === 'healthBar'));
            if (!healthBarGroup) return;
            
            const healthBar = healthBarGroup.children.find(c => c.name === 'healthBar');
            if (!healthBar) return;
            
            const healthPercent = obstacle.userData.health / obstacle.userData.maxHealth;
            
            if (healthPercent < 1) {
                healthBarGroup.visible = true;
                healthBar.scale.x = healthPercent;
                healthBar.position.x = (1 - healthPercent) * -1.5;
                
                // 根据血量改变颜色
                if (healthPercent > 0.6) {
                    healthBar.material.color.setHex(0x00ff00);
                } else if (healthPercent > 0.3) {
                    healthBar.material.color.setHex(0xffff00);
                } else {
                    healthBar.material.color.setHex(0xff0000);
                }
            } else {
                healthBarGroup.visible = false;
            }
        }

        // 创建普通球形障碍物（灰色金属，血量1，无特殊效果）
        function createSphereObstacle(z) {
            const geometry = new THREE.SphereGeometry(SPHERE_OBSTACLE_SIZE, 32, 32);
            const mesh = new THREE.Mesh(geometry, sphereObstacleMaterial);
            
            // 随机选择一条轨道
            const trackIndex = Math.floor(Math.random() * AIRWAY_COUNT);
            const trackX = airwayTrackPositions[trackIndex];
            
            // 随机Y位置（在玩家活动范围内）
            const minY = AIRWAY_HEIGHT + sphereRadius - AIRWAY_Y_MARGIN + SPHERE_OBSTACLE_SIZE;
            const maxY = AIRWAY_HEIGHT + sphereRadius + AIRWAY_Y_MARGIN - SPHERE_OBSTACLE_SIZE;
            const randomY = minY + Math.random() * (maxY - minY);
            
            mesh.position.set(trackX, randomY, z);
            
            // 存储用户数据
            mesh.userData = {
                health: GAME_CONFIG.sphereObstacle.health,
                destroyed: false,
                size: new THREE.Vector3(SPHERE_OBSTACLE_SIZE * 2, SPHERE_OBSTACLE_SIZE * 2, SPHERE_OBSTACLE_SIZE * 2),
                points: GAME_CONFIG.sphereObstacle.reward
            };
            
            scene.add(mesh);
            return mesh;
        }

        // 更新金币障碍物血条显示
        function updateGoldObstacleHealthBar(obstacle) {
            const healthBarGroup = obstacle.children.find(c => c instanceof THREE.Group && c.children.some(child => child.name === 'healthBar'));
            if (!healthBarGroup) return;
            
            const healthBar = healthBarGroup.children.find(c => c.name === 'healthBar');
            if (!healthBar) return;
            
            const healthPercent = obstacle.userData.health / obstacle.userData.maxHealth;
            
            if (healthPercent < 1) {
                healthBarGroup.visible = true;
                healthBar.scale.x = healthPercent;
                healthBar.position.x = (1 - healthPercent) * -1.5;
                
                // 根据血量改变颜色
                if (healthPercent > 0.6) {
                    healthBar.material.color.setHex(0x00ff00);
                } else if (healthPercent > 0.3) {
                    healthBar.material.color.setHex(0xffff00);
                } else {
                    healthBar.material.color.setHex(0xff0000);
                }
            } else {
                healthBarGroup.visible = false;
            }
        }

        // 检测玩家是否在向下气流中
        function checkDownwardAirflowInteraction() {
            for (const airflow of downwardAirflows) {
                const airflowX = airflow.position.x;
                const airflowZ = airflow.position.z;
                const airflowLength = airflow.userData.length;
                
                // 检查玩家是否在气流X和Z范围内
                const dx = Math.abs(playerSphere.position.x - airflowX);
                const dz = Math.abs(playerSphere.position.z - airflowZ);
                
                // 需要玩家在气流跑道高度范围内
                const dy = Math.abs(playerSphere.position.y - DOWNWARD_AIRFLOW_HEIGHT);
                
                if (dx < 1.2 && dz < airflowLength / 2 && dy < 2) {
                    return {
                        inAirflow: true,
                        force: DOWNWARD_AIRFLOW_FORCE,
                        trackIndex: airflow.userData.trackIndex
                    };
                }
            }
            return { inAirflow: false };
        }

        const explosions = [];

        function createExplosion(x, y, z) {
            const particleCount = GAME_CONFIG.particles.explosionCount;
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const velocities = new Float32Array(particleCount * 3);
            const colors = new Float32Array(particleCount * 3);
            const sizes = new Float32Array(particleCount);

            const color1 = new THREE.Color(0xff4400);
            const color2 = new THREE.Color(0xffff00);
            const color3 = new THREE.Color(0xff0000);

            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                positions[i3] = x;
                positions[i3 + 1] = y;
                positions[i3 + 2] = z;

                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const speed = GAME_CONFIG.particles.explosionSpeedMin + Math.random() * (GAME_CONFIG.particles.explosionSpeedMax - GAME_CONFIG.particles.explosionSpeedMin);

                velocities[i3] = speed * Math.sin(phi) * Math.cos(theta);
                velocities[i3 + 1] = speed * Math.cos(phi);
                velocities[i3 + 2] = speed * Math.sin(phi) * Math.sin(theta);

                const mix = Math.random();
                if (mix < 0.4) {
                    color1.toArray(colors, i3);
                } else if (mix < 0.7) {
                    color2.toArray(colors, i3);
                } else {
                    color3.toArray(colors, i3);
                }

                sizes[i] = 0.08 + Math.random() * 0.12;
            }

            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

            const material = new THREE.PointsMaterial({
                size: 0.15,
                vertexColors: true,
                transparent: true,
                opacity: 1.0
            });

            const explosion = new THREE.Points(geometry, material);
            explosion.frustumCulled = false;
            explosion.userData.velocities = velocities;
            explosion.userData.sizes = sizes;
            explosion.userData.life = 1.0;
            scene.add(explosion);
            explosions.push(explosion);
        }

        // 金币粒子特效
        const coinParticles = [];

        function createCoinParticle(x, y, z) {
            const particleCount = GAME_CONFIG.particles.coinParticleCount;
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(particleCount * 3);
            const velocities = new Float32Array(particleCount * 3);
            const colors = new Float32Array(particleCount * 3);

            const goldColor = new THREE.Color(0xffd700);
            const yellowColor = new THREE.Color(0xffff00);

            for (let i = 0; i < particleCount; i++) {
                const i3 = i * 3;
                positions[i3] = x;
                positions[i3 + 1] = y;
                positions[i3 + 2] = z;

                const angle = Math.random() * Math.PI * 2;
                const speed = GAME_CONFIG.particles.coinParticleSpeedMin + Math.random() * (GAME_CONFIG.particles.coinParticleSpeedMax - GAME_CONFIG.particles.coinParticleSpeedMin);
                velocities[i3] = Math.cos(angle) * speed;
                velocities[i3 + 1] = 1 + Math.random() * 2; // 向上飞
                velocities[i3 + 2] = Math.sin(angle) * speed;

                const mixRatio = Math.random();
                colors[i3] = goldColor.r * mixRatio + yellowColor.r * (1 - mixRatio);
                colors[i3 + 1] = goldColor.g * mixRatio + yellowColor.g * (1 - mixRatio);
                colors[i3 + 2] = goldColor.b * mixRatio + yellowColor.b * (1 - mixRatio);
            }

            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

            const material = new THREE.PointsMaterial({
                size: 0.1,
                vertexColors: true,
                transparent: true,
                opacity: 1.0
            });

            const particle = new THREE.Points(geometry, material);
            particle.userData.velocities = velocities;
            particle.userData.life = 1.0;
            scene.add(particle);
            coinParticles.push(particle);
        }

        // 金币持续发光粒子（未碰撞时）
        const coinGlowParticles = [];

        function updateCoinGlow() {
            for (let i = coinGroups.length - 1; i >= 0; i--) {
                const coinGroup = coinGroups[i];
                for (let j = 0; j < coinGroup.children.length; j++) {
                    const coin = coinGroup.children[j];
                    const worldX = coinGroup.position.x + coin.position.x;
                    const worldY = coin.position.y;
                    const worldZ = coinGroup.position.z + coin.position.z;

                    // 随机生成发光粒子
                    if (Math.random() < GAME_CONFIG.particles.coinGlowSpawnChance) {
                        createCoinGlowParticle(worldX, worldY, worldZ);
                    }
                }
            }
        }

        function createCoinGlowParticle(x, y, z) {
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(3);
            positions[0] = x + (Math.random() - 0.5) * 0.2;
            positions[1] = y + (Math.random() - 0.5) * 0.1;
            positions[2] = z + (Math.random() - 0.5) * 0.2;
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

            const material = new THREE.PointsMaterial({
                size: 0.05,
                color: GAME_CONFIG.coin.color,
                transparent: true,
                opacity: 0.8
            });

            const particle = new THREE.Points(geometry, material);
            particle.userData.life = 0.5;
            scene.add(particle);
            coinGlowParticles.push(particle);
        }

        let globalSegmentCounter = 0;

        for (let i = 0; i < visibleSegments; i++) {
            globalSegmentCounter++;
            const segment = createTrackSegment();
            segment.position.z = -i * segmentLength;
            segment.userData.globalIndex = globalSegmentCounter; // 记录全局编号
            segment.userData.hasPit = false; // 标记是否已生成大坑
            trackSegments.push(segment);
            scene.add(segment);

            // 大坑系统已关闭
            // 每12段轨道生成一个大坑
            // if (globalSegmentCounter % 12 === 0 && !segment.userData.hasPit) {
            //     generatePit(segment);
            //     segment.userData.hasPit = true;
            // }
        }

        const visiblePillars = Math.ceil(120 / pillarInterval) + 2;
        const pillarGroups = [];

        for (let i = 0; i < visiblePillars; i++) {
            const pillarGroup = createPillarGroup();
            pillarGroup.position.z = -i * pillarInterval;
            pillarGroup.userData.index = i;
            pillarGroups.push(pillarGroup);
            scene.add(pillarGroup);
        }

        const visibleObstacles = Math.ceil(120 / obstacleInterval) + 2;
        const obstacles = [];

        // 初始化障碍物时随机生成位置和类型
        for (let i = 0; i < visibleObstacles; i++) {
            const isTall = Math.random() < 0.3; // 30%概率生成大型障碍物
            const obstacle = isTall ? createTallObstacle() : createObstacle();
            obstacle.position.z = -i * obstacleInterval;
            obstacle.position.x = trackPositions[Math.floor(Math.random() * 3)]; // 随机位置
            obstacles.push(obstacle);
            scene.add(obstacle);
        }

        // 初始化金币
        const coinGroups = [];
        for (let i = 0; i < visibleCoins; i++) {
            const coinGroup = createCoinGroup();
            coinGroup.position.z = -i * coinInterval;
            coinGroups.push(coinGroup);
            scene.add(coinGroup);
        }

        // 初始化加速补给
        const boostGroups = [];
        for (let i = 0; i < visibleBoosts; i++) {
            const boostGroup = createBoostGroup();
            boostGroup.position.z = -i * boostInterval;
            boostGroups.push(boostGroup);
            scene.add(boostGroup);
        }

        // 初始化气流跑道加速风环
        const windRingInterval = GAME_CONFIG.airwayWindRing.interval;
        const windRingHeight = GAME_CONFIG.airwayWindRing.height;
        const windRingGroups = [];
        const visibleWindRings = Math.ceil(200 / windRingInterval) + 2;
        for (let i = 0; i < visibleWindRings; i++) {
            const windRing = createWindRing();
            windRing.position.z = -i * windRingInterval;
            windRing.position.y = windRingHeight;
            windRingGroups.push(windRing);
            scene.add(windRing);
        }

        // ========== 星空优化：银河带天穹 + 闪烁星壳（体积云雾同源噪声，零贴图） ==========
        // 与主分支同源的 GLSL 噪声共享库；银河/星云/星闪全部在着色器内完成
        const SCENE_GLSL_NOISE = `
            float sceneHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
            float sceneVnoise(vec2 p){
                vec2 i = floor(p), f = fract(p);
                f = f * f * (3.0 - 2.0 * f);
                return mix(mix(sceneHash(i), sceneHash(i + vec2(1.0, 0.0)), f.x),
                           mix(sceneHash(i + vec2(0.0, 1.0)), sceneHash(i + vec2(1.0, 1.0)), f.x), f.y);
            }
            float sceneFbm(vec2 p){
                float v = 0.0, a = 0.5;
                for (int i = 0; i < 4; i++) { v += a * sceneVnoise(p); p = p * 2.13 + vec2(11.3, 7.9); a *= 0.5; }
                return v;
            }
        `;
        // QUALITY — 画质档位表：pixelScale 乘在 min(dpr,2) 上；stars 为星壳取用数量前缀
        // 抖音端均为手机：默认低档省电防发热（可在设置中调高）
        const SCENE_QUALITY = {
            high:   { pixelScale: 1.0,  stars: 900 },
            medium: { pixelScale: 0.72, stars: 560 },
            low:    { pixelScale: 0.5,  stars: 300 }
        };
        // PALETTE — 星空色板（深空蓝黑 + 银河带 + 紫青星云，保持原冷色霓虹基调）
        const SCENE_PALETTES = {
            starfield: {
                skyTop: 0x04040f, skyMid: 0x0a0a1e, fog: 0x0a0a1a,
                milkyTint: 0x9db4e8, nebula1: 0x4a3a8c, nebula2: 0x1c6a96
            }
        };
        // 场景存档（tt 存储适配；云海/黄昏未上线，仅星空可选）
        function sceneStorageGet(k) { try { return tt.getStorageSync(k); } catch (e) { return null; } }
        function sceneStorageSet(k, v) { try { tt.setStorageSync(k, v); } catch (e) {} }

        // ---------- 天穹：三段式渐变星空 shader（银河带 + 星云色斑） ----------
        // 地平线色=雾色（uHorizon）：背景与远景同雾，远景无缝
        function buildSkyDome(pal) {
            const mat = new THREE.ShaderMaterial({
                uniforms: {
                    uTop: { value: new THREE.Color(pal.skyTop) },
                    uMid: { value: new THREE.Color(pal.skyMid) },
                    uHorizon: { value: new THREE.Color(pal.fog) },
                    uTime: { value: 0 },
                    uMilkyTint: { value: new THREE.Color(pal.milkyTint) },
                    uNebula1: { value: new THREE.Color(pal.nebula1) },
                    uNebula2: { value: new THREE.Color(pal.nebula2) }
                },
                side: THREE.BackSide, depthWrite: false, fog: false,
                vertexShader: `
                    varying vec3 vDir;
                    void main() {
                        vDir = position;
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `,
                fragmentShader: SCENE_GLSL_NOISE + `
                    varying vec3 vDir;
                    uniform vec3 uTop, uMid, uHorizon;
                    uniform vec3 uMilkyTint, uNebula1, uNebula2;
                    uniform float uTime;
                    void main() {
                        vec3 d = normalize(vDir);
                        float h = clamp(d.y, -0.2, 1.0);
                        // 三段式大气渐变：地平线(=雾色) → 中层 → 天顶
                        vec3 col = mix(uMid, uTop, smoothstep(0.15, 0.8, h));
                        col = mix(uHorizon, col, smoothstep(-0.03, 0.28, h));
                        // 银河带：斜跨天穹的大圆亮带 + fbm 云絮 + 尘埃暗带（缓慢漂移）
                        vec3 bandN = normalize(vec3(0.42, 0.86, 0.25));
                        vec3 bandU = normalize(cross(bandN, vec3(0.0, 0.0, 1.0)));
                        vec3 bandV = cross(bandN, bandU);
                        float band = exp(-pow(dot(d, bandN) * 3.4, 2.0));
                        float wisp = sceneFbm(vec2(dot(d, bandU), dot(d, bandV)) * 5.0 + vec2(uTime * 0.004, 0.0));
                        float dust = sceneFbm(vec2(dot(d, bandU), dot(d, bandV)) * 11.0 + 4.7);
                        vec3 mw = uMilkyTint * band * (0.30 + 0.85 * wisp) * (1.0 - 0.6 * smoothstep(0.42, 0.75, dust));
                        col += mw * 0.5;
                        // 星云色斑：两团高斯亮斑 × fbm 噪声纹理（紫/青）
                        vec3 n1d = normalize(vec3(-0.55, 0.42, -0.65));
                        vec3 n2d = normalize(vec3(0.62, 0.34, 0.42));
                        float g1 = exp(-pow(distance(d, n1d) * 3.2, 2.0));
                        float g2 = exp(-pow(distance(d, n2d) * 3.6, 2.0));
                        col += uNebula1 * g1 * (0.35 + 0.9 * sceneFbm(d.xy * 4.0 + d.z * 2.0)) * 0.55;
                        col += uNebula2 * g2 * (0.35 + 0.9 * sceneFbm(d.xy * 4.0 + d.z * 2.0 + 9.1)) * 0.5;
                        gl_FragColor = vec4(col, 1.0);
                    }
                `
            });
            const dome = new THREE.Mesh(new THREE.SphereGeometry(820, 32, 20), mat);
            dome.renderOrder = -100;
            dome.frustumCulled = false;
            return dome;
        }

        // 种子随机（星壳数据可复现，各画质档取前缀不重排）
        function sceneMulberry32(a) {
            return function () {
                a |= 0; a = a + 0x6D2B79F5 | 0;
                let t = Math.imul(a ^ a >>> 15, 1 | a);
                t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
                return ((t ^ t >>> 14) >>> 0) / 4294967296;
            };
        }

        // ---------- STARS — 星壳数据：一次生成高档数据，各档取前缀（同流裁剪不重排） ----------
        const STAR_MAX = SCENE_QUALITY.high.stars;
        function buildStarShellData(count) {
            const rng = sceneMulberry32(20260601);
            const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
            const size = new Float32Array(count), phase = new Float32Array(count);
            const tints = [new THREE.Color(0xffffff), new THREE.Color(0xbfd4ff), new THREE.Color(0xffe8c0)]; // 白/蓝白/暖金
            for (let i = 0; i < count; i++) {
                let x, y, z, len;
                do { x = rng() * 2 - 1; y = rng() * 2 - 1; z = rng() * 2 - 1; len = Math.sqrt(x * x + y * y + z * z); } while (len < 0.0001);
                x /= len; y /= len; z /= len;
                if (y < -0.06) y = -y; // 地平线以下镜像到天上
                if (z > 0) z = -z;     // 集中在玩家前方半球
                const r = 470 + rng() * 280;
                pos[i * 3] = x * r; pos[i * 3 + 1] = y * r; pos[i * 3 + 2] = z * r;
                const u = rng();
                const c = tints[u < 0.7 ? 0 : (u < 0.88 ? 1 : 2)];
                col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
                size[i] = rng() < 0.08 ? 2.6 + rng() * 1.8 : 1.1 + rng() * 1.3;
                phase[i] = rng();
            }
            return { pos: pos, col: col, size: size, phase: phase };
        }
        function applyStarShell(starsObj, data, count) {
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(data.pos.slice(0, count * 3), 3));
            geo.setAttribute('aColor', new THREE.BufferAttribute(data.col.slice(0, count * 3), 3));
            geo.setAttribute('aSize', new THREE.BufferAttribute(data.size.slice(0, count), 1));
            geo.setAttribute('aPhase', new THREE.BufferAttribute(data.phase.slice(0, count), 1));
            if (starsObj.geometry) starsObj.geometry.dispose();
            starsObj.geometry = geo;
        }
        // 逐星相位错开闪烁 + 柔和圆点（AdditiveBlending 发光感）
        function buildStarMaterial() {
            return new THREE.ShaderMaterial({
                uniforms: {
                    uTime: { value: 0 },
                    uPR: { value: renderer.getPixelRatio() },
                    uTwinkle: { value: 1 }
                },
                transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
                vertexShader: `
                    attribute vec3 aColor;
                    attribute float aSize;
                    attribute float aPhase;
                    uniform float uTime, uPR, uTwinkle;
                    varying vec3 vColor; varying float vTw;
                    void main() {
                        vColor = aColor;
                        // 逐星相位错开的闪烁（低档可置 uTwinkle=0 静止）
                        vTw = 1.0 - uTwinkle * (0.5 - 0.5 * sin(uTime * (1.2 + aPhase * 2.4) + aPhase * 40.0));
                        vec4 mv = modelViewMatrix * vec4(position, 1.0);
                        gl_PointSize = aSize * uPR * (0.8 + 0.4 * vTw);
                        gl_Position = projectionMatrix * mv;
                    }
                `,
                fragmentShader: `
                    varying vec3 vColor; varying float vTw;
                    void main() {
                        vec2 pc = gl_PointCoord * 2.0 - 1.0;
                        float d = length(pc);
                        float a = smoothstep(1.0, 0.15, d);
                        a *= a;
                        gl_FragColor = vec4(vColor * (0.75 + 0.45 * vTw), a);
                    }
                `
            });
        }

        // 星壳：星点对象升级为闪烁 shader 材质 + 按画质档铺点（保留原 0.3 倍视差漂移）
        const starfieldDome = buildSkyDome(SCENE_PALETTES.starfield);
        scene.add(starfieldDome);
        const starShellData = buildStarShellData(STAR_MAX);
        const stars = new THREE.Points(new THREE.BufferGeometry(), buildStarMaterial());
        scene.add(stars);

        // ---------- SCENE FX 主控（抖音精简版：仅星空可选，云海/黄昏敬请期待） ----------
        const SCENE_FX = {
            quality: null,
            storageGet: sceneStorageGet,
            storageSet: sceneStorageSet,
            dome: starfieldDome
        };
        SCENE_FX.applyPixelRatio = function () {
            const base = Math.min(window.devicePixelRatio || 1, 2);
            renderer.setPixelRatio(base * SCENE_QUALITY[SCENE_FX.quality].pixelScale);
            if (stars.material.uniforms) stars.material.uniforms.uPR.value = renderer.getPixelRatio();
        };
        SCENE_FX.setQuality = function (tier) {
            try {
                if (!SCENE_QUALITY[tier]) tier = 'low';
                SCENE_FX.quality = tier;
                sceneStorageSet('tg_quality', tier);
                SCENE_FX.applyPixelRatio();
                // 星壳按档位取前缀（同流裁剪不重排）
                applyStarShell(stars, starShellData, SCENE_QUALITY[tier].stars);
            } catch (err) { console.warn('画质切换失败:', err); }
        };
        // 初始化：手机端默认低档省电；读档回落
        {
            const saved = sceneStorageGet('tg_quality');
            SCENE_FX.quality = SCENE_QUALITY[saved] ? saved : 'low';
            SCENE_FX.setQuality(SCENE_FX.quality);
            ui.setSettingsQuality(SCENE_FX.quality);
        }

        const gameState = {
            // 速度系统
            baseSpeed: GAME_CONFIG.player.baseSpeed,      // 基础速度（会持续增长）
            currentSpeed: GAME_CONFIG.player.baseSpeed,   // 当前速度（碰撞后会降低，然后恢复）
            speedRecoveryRate: GAME_CONFIG.player.speedRecoveryRate,  // 速度恢复速率
            speedGrowthRate: GAME_CONFIG.player.speedGrowthRate,      // 基础速度每秒增长率
            maxBaseSpeed: GAME_CONFIG.player.maxBaseSpeed,            // 最大基础速度（达到后不再增长）
            boostAmount: GAME_CONFIG.player.boostAmount,             // 加速增加的速度
            boostDuration: GAME_CONFIG.player.boostDuration,         // 加速持续时间（秒）
            boostTime: 0,                // 当前加速剩余时间
            airwayBoostAmount: GAME_CONFIG.airwayWindRing.speedBoost, // 气流风环加速量
            airwayBoostDuration: GAME_CONFIG.airwayWindRing.duration, // 气流风环持续时间
            airwayBoostTime: 0,          // 当前气流风环加速剩余时间
            
            // 积分系统
            score: 0,                    // 玩家积分
            distanceForScore: 0,         // 用于计算积分的距离
            coinsCollected: 0,           // 收集的金币数量
            
            // 生命系统
            maxHealth: GAME_CONFIG.game.maxHealth,          // 最大生命值
            health: GAME_CONFIG.game.maxHealth,             // 当前生命值
            
            currentTrack: 1,
            targetX: trackPositions[1], // 精确使用中轨道位置
            currentX: trackPositions[1], // 精确使用中轨道位置
            velocityX: 0,
            distance: 0,
            velocityY: 0,
            isJumping: false,
            targetJumpHeight: GAME_CONFIG.player.jumpHeight,
            onObstacle: false,
            onObstacleHeight: 0,
            
            // 弹性效果
            bounceDeform: {
                active: false,
                direction: new THREE.Vector3(0, 0, 0),
                magnitude: 0,
                time: 0,
                duration: 0.3
            },
            // 游戏状态管理
            isPlaying: false,      // 是否正在游戏
            isPaused: false,       // 是否暂停
            isLoading: true,        // 是否在加载
            isGameOver: false,      // 是否游戏结束
            invulnerableTime: 0,    // 无敌时间（秒）
            
            // 气流跑道系统
            onAirway: false,       // 是否在气流跑道上
            airwayTrack: 1,        // 当前所在的气流跑道（0, 1, 2）
            airwayTargetX: 0,      // 气流跑道切换目标X坐标
            
            // 瞄准系统
            aimedTarget: null,     // 当前瞄准的目标
            airwayCurrentX: 0,     // 气流跑道切换当前X坐标
            isDescending: false,   // 是否正在从气流跑道下降
            airwayVerticalVelocity: 0, // 气流跑道垂直移动速度
            airwayY: AIRWAY_HEIGHT + sphereRadius, // 气流跑道上的Y位置
            shootCooldown: 0,       // 射击冷却时间
            keysPressed: {}         // 按键状态跟踪
        };

        // 音效系统（改用 audio.js：tt.createInnerAudioContext 替代 Web Audio）
        const playSound = audio.playSound;
        const loadSounds = audio.loadSounds;

        // 创建飞行金币动画（从障碍物位置飞向积分显示）
        function createFlyingCoins(x, y, z, count) {
            // 将3D坐标转换为屏幕2D坐标
            const vector = new THREE.Vector3(x, y, z);
            vector.project(camera);
            
            // 计算屏幕位置（相对于视口）
            const screenX = (vector.x * 0.5 + 0.5) * window.innerWidth;
            const screenY = (-vector.y * 0.5 + 0.5) * window.innerHeight;

            // 金币粒子交给 ui.js 的 canvas 动画（目标位置/间隔在 ui.js 内保持原语义）
            ui.spawnFlyingCoins(screenX, screenY, count);
        }

        // 加载进度模拟
        function simulateLoading() {
            let progress = 0;
            const loadingInterval = setInterval(() => {
                progress += Math.random() * 15;
                if (progress >= 100) {
                    progress = 100;
                    clearInterval(loadingInterval);
                    ui.setProgress(progress);
                    ui.setProgressText('加载完成！');
                    
                    // 延迟显示主菜单
                    setTimeout(() => {
                        ui.showScreen('menu');
                        gameState.isLoading = false;
                    }, 500);
                } else {
                    ui.setProgress(progress);
                    ui.setProgressText('加载中... ' + Math.floor(progress) + '%');
                }
            }, 200);
        }

        // 显示游戏界面
        function showGameUI() {
            ui.showGameUI(); // HUD + 跳跃按钮 + 暂停按钮（地面模式）
        }

        // 隐藏游戏界面
        function hideGameUI() {
            ui.hideGameUI();
        }

        // 结束游戏
        function endGame() {
            gameState.isPlaying = false;
            gameState.isGameOver = true;
            
            // 显示结束界面并统计数据
            ui.setGameoverStats(gameState.score, Math.floor(gameState.distance), gameState.coinsCollected);
            ui.showScreen('gameover');
        }

        // 开始游戏（带倒计时）
        function startGame() {
            ui.hideScreen('menu');
            ui.hideScreen('pause');
            ui.hideScreen('gameover');

            // 重置游戏状态
            gameState.distance = 0;
            gameState.baseSpeed = GAME_CONFIG.player.baseSpeed;      // 重置基础速度
            gameState.currentSpeed = GAME_CONFIG.player.baseSpeed;   // 重置当前速度
            gameState.boostTime = 0;                  // 重置加速时间
            gameState.airwayBoostTime = 0;            // 重置气流风环加速时间
            gameState.score = 0;                       // 重置积分
            gameState.distanceForScore = 0;            // 重置积分计算距离
            gameState.coinsCollected = 0;              // 重置金币计数
            gameState.health = GAME_CONFIG.game.maxHealth;    // 重置生命值
            gameState.currentTrack = 1;
            gameState.targetX = trackPositions[1];
            gameState.currentX = trackPositions[1];
            gameState.velocityX = 0;
            gameState.velocityY = 0;
            gameState.isJumping = false;
            gameState.bounceDeform.active = false;
            gameState.aimedTarget = null;
            playerSphere.position.set(trackPositions[1], groundY, 0);
            playerSphere.scale.set(1, 1, 1);
            gameState.invulnerableTime = GAME_CONFIG.player.invulnerableDuration; // 开局无敌时间
            ui.setTrackText('当前轨道: 中');

            // 重置所有元素位置
            // 重置轨道段位置
            for (let i = 0; i < trackSegments.length; i++) {
                trackSegments[i].position.z = -i * segmentLength;
            }

            // 重置柱子位置
            for (let i = 0; i < pillarGroups.length; i++) {
                pillarGroups[i].position.z = -i * pillarInterval;
                pillarGroups[i].userData.index = i;
            }

            // 重置障碍物位置
            for (let i = 0; i < obstacles.length; i++) {
                obstacles[i].position.z = -i * obstacleInterval;
            }
            
            // 清空子弹数组
            for (const bullet of bullets) {
                scene.remove(bullet);
            }
            bullets.length = 0;
            gameState.shootCooldown = 0;
            
            // 重置气流
            for (let i = 0; i < airflows.length; i++) {
                scene.remove(airflows[i]);
                airflows[i].userData.particles.geometry.dispose();
                airflows[i].userData.particles.material.dispose();
            }
            airflows.length = 0;
            
            // 重置大型气流
            for (let i = 0; i < largeAirflows.length; i++) {
                scene.remove(largeAirflows[i]);
                largeAirflows[i].userData.particles.geometry.dispose();
                largeAirflows[i].userData.particles.material.dispose();
            }
            largeAirflows.length = 0;
            largeAirflowCounter = 0;
            
            // 重置向下气流
            for (let i = 0; i < downwardAirflows.length; i++) {
                scene.remove(downwardAirflows[i]);
                downwardAirflows[i].userData.particles.geometry.dispose();
                downwardAirflows[i].userData.particles.material.dispose();
            }
            downwardAirflows.length = 0;
            nextDownwardAirflowDistance = 0;
            gameState.isDescending = false;
            
            // 清空浮空障碍物墙
            for (const wall of airwayWalls) {
                scene.remove(wall);
                const blocks = wall.userData.blocks || [];
                for (const block of blocks) {
                    block.geometry.dispose();
                }
            }
            airwayWalls.length = 0;
            nextAirwayWallDistance = 0;
            
            // 清空金币障碍物
            for (const goldObs of goldObstacles) {
                scene.remove(goldObs);
                goldObs.traverse((child) => {
                    if (child instanceof THREE.Mesh) {
                        child.geometry.dispose();
                    }
                });
            }
            goldObstacles.length = 0;
            nextGoldObstacleDistance = 100;
            
            // 清空八面体障碍物
            for (const obs of octoberObstacles) {
                scene.remove(obs);
                obs.traverse((child) => {
                    if (child instanceof THREE.Mesh) {
                        child.geometry.dispose();
                    }
                });
            }
            octoberObstacles.length = 0;
            nextOctoberObstacleDistance = 80;
            
            // 清空普通球形障碍物
            for (const obs of sphereObstacles) {
                scene.remove(obs);
                obs.geometry.dispose();
            }
            sphereObstacles.length = 0;
            nextSphereObstacleDistance = 60;
            
            // 重新初始化气流
            const visibleAirflows = Math.ceil(150 / AIRFLOW_INTERVAL) + 2;
            for (let i = 0; i < visibleAirflows; i++) {
                const airflowZ = -i * AIRFLOW_INTERVAL;
                const airflowX = trackPositions[Math.floor(Math.random() * 3)];
                const airflow = createAirflow(airflowX, airflowZ);
                airflows.push(airflow);
                scene.add(airflow);
            }
            
            // 初始化气流跑道
            initAirways();
            gameState.onAirway = false;
            gameState.airwayTrack = 1;
            gameState.airwayTargetX = airwayTrackPositions[1];
            gameState.airwayCurrentX = airwayTrackPositions[1];

            // 重置金币位置
            for (let i = 0; i < coinGroups.length; i++) {
                // 先移除旧的金币组，重新创建新的
                scene.remove(coinGroups[i]);
            }
            coinGroups.length = 0;
            for (let i = 0; i < visibleCoins; i++) {
                const coinGroup = createCoinGroup();
                coinGroup.position.z = -i * coinInterval;
                coinGroups.push(coinGroup);
                scene.add(coinGroup);
            }

            // 重置加速补给位置
            for (let i = 0; i < boostGroups.length; i++) {
                scene.remove(boostGroups[i]);
            }
            boostGroups.length = 0;
            for (let i = 0; i < visibleBoosts; i++) {
                const boostGroup = createBoostGroup();
                boostGroup.position.z = -i * boostInterval;
                boostGroups.push(boostGroup);
                scene.add(boostGroup);
            }

            // 重置星空背景位置
            stars.position.z = 0;

            // 设置游戏状态：开始游戏但立即暂停
            gameState.isPlaying = true;
            gameState.isPaused = true;

            // 显示倒计时
            ui.showCountdown(3);

            // 开始倒计时
            let countdown = 3;
            const countdownInterval = setInterval(() => {
                countdown--;

                if (countdown > 0) {
                    // 重置缩放动画（ui.js 内对齐原 countdownPulse）
                    ui.setCountdown(countdown);
                } else {
                    // 倒计时结束
                    clearInterval(countdownInterval);
                    ui.hideCountdown();

                    // 继续游戏
                    gameState.isPaused = false;
                    showGameUI();
                }
            }, 1000);
        }

        // 暂停游戏
        function pauseGame() {
            if (gameState.isPlaying && !gameState.isPaused) {
                gameState.isPaused = true;
                ui.showScreen('pause');
            }
        }

        // 继续游戏
        function resumeGame() {
            if (gameState.isPlaying && gameState.isPaused) {
                gameState.isPaused = false;
                ui.hideScreen('pause');
            }
        }

        // 返回主菜单
        function returnToMenu() {
            gameState.isPlaying = false;
            gameState.isPaused = false;
            ui.hideScreen('pause');
            hideGameUI();
            ui.showScreen('menu');
        }

        // 前往联机大厅（小游戏内未开放；按钮已隐藏，仅保留入口语义）
        function goToMultiplayer() {
            ui.toast('联机功能暂未开放');
        }

        // 前往障碍物图鉴（同一 renderer 内的独立场景）
        function goToGallery() {
            gallery.enter();
        }

        // 全屏切换（小游戏本身即为全屏显示）
        function toggleFullscreen() {
            ui.toast('小游戏已是全屏模式');
        }

        // UI 按钮事件（由 ui.js 派发：phase 'down' 按下 / 'up' 抬起）
        // 界面按钮对齐原版 click（抬起触发）；跳跃/射击/气流按钮对齐原版 touchstart/touchend（按下触发）。
        ui.setButtonHandler((id, phase) => {
            switch (id) {
                case 'start':
                case 'restart':
                    if (phase === 'up') startGame();
                    break;
                case 'multiplayer':
                    if (phase === 'up') goToMultiplayer();
                    break;
                case 'gallery':
                    if (phase === 'up') goToGallery();
                    break;
                case 'fullscreen':
                    if (phase === 'up') toggleFullscreen();
                    break;
                case 'resume':
                    if (phase === 'up') resumeGame();
                    break;
                case 'quit':
                case 'menu':
                    if (phase === 'up') returnToMenu();
                    break;
                case 'galleryBack':
                    // 图鉴只能从主菜单进入，返回时回到主菜单
                    if (phase === 'up') {
                        gallery.exit();
                        ui.showScreen('menu');
                    }
                    break;
                case 'galleryPrev':
                    if (phase === 'up') gallery.prevObstacle();
                    break;
                case 'galleryNext':
                    if (phase === 'up') gallery.nextObstacle();
                    break;
                case 'settings':
                    if (phase === 'up') ui.showScreen('settings');
                    break;
                case 'settingsBack':
                    // 设置返回：游戏中（暂停态）回暂停界面，否则回主菜单
                    if (phase === 'up') {
                        if (gameState.isPlaying && gameState.isPaused) ui.showScreen('pause');
                        else ui.showScreen('menu');
                    }
                    break;
                case 'sceneStar':
                    // 仅星空可选（云海/黄昏敬请期待）
                    if (phase === 'up') { sceneStorageSet('tg_scene', 'starfield'); ui.toast('星空场景已选用'); }
                    break;
                case 'sceneCloud':
                case 'sceneDusk':
                    // 敬请期待场景：按钮为禁用态，此处兜底提示
                    if (phase === 'up') ui.toast('新场景敬请期待');
                    break;
                case 'qHigh':
                case 'qMedium':
                case 'qLow':
                    if (phase === 'up') {
                        const tier = id === 'qHigh' ? 'high' : (id === 'qMedium' ? 'medium' : 'low');
                        SCENE_FX.setQuality(tier);
                        ui.setSettingsQuality(tier);
                    }
                    break;
                case 'pause':
                    // 只有在游戏进行中且不在倒计时期间才能暂停/继续
                    if (phase === 'up' && gameState.isPlaying && !ui.isCountdownVisible()) {
                        if (gameState.isPaused) {
                            resumeGame();
                        } else {
                            pauseGame();
                        }
                    }
                    break;
                case 'jump':
                    // 只有在游戏进行中且不在倒计时期间才能跳跃；在气流跑道上时不能跳跃
                    if (phase === 'down' && gameState.isPlaying && !gameState.isPaused && !ui.isCountdownVisible() && !gameState.onAirway) {
                        if (!gameState.isJumping) {
                            gameState.isJumping = true;
                            gameState.velocityY = gameState.targetJumpHeight * GAME_CONFIG.player.jumpVelocityMultiplier;
                            playSound('jump', 0.5); // 播放跳跃音效
                        }
                    }
                    break;
                case 'shoot':
                    // 射击按钮（触摸按住持续射击）
                    if (phase === 'down') startShootAuto();
                    else stopShootAuto();
                    break;
                case 'airwayUp':
                    // 气流跑道上升按钮（触摸按住持续上升）
                    if (phase === 'down') {
                        if (gameState.isPlaying && !gameState.isPaused && gameState.onAirway) {
                            gameState.keysPressed['arrowup'] = true;
                        }
                    } else {
                        gameState.keysPressed['arrowup'] = false;
                    }
                    break;
                case 'airwayDown':
                    // 气流跑道下降按钮（触摸按住持续下降）
                    if (phase === 'down') {
                        if (gameState.isPlaying && !gameState.isPaused && gameState.onAirway) {
                            gameState.keysPressed['arrowdown'] = true;
                        }
                    } else {
                        gameState.keysPressed['arrowdown'] = false;
                    }
                    break;
            }
        });

        // 键盘事件（逻辑保留；仅在检测到键盘能力时注册——真机无键盘自动跳过，桌面调试走 tt.onKeyDown）
        function onKeyDown(e) {
            switch(e.key.toLowerCase()) {
                case 'p':
                    // 只有在游戏进行中且不在倒计时期间才能暂停/继续
                    if (gameState.isPlaying && !ui.isCountdownVisible()) {
                        if (gameState.isPaused) {
                            resumeGame();
                        } else {
                            pauseGame();
                        }
                    }
                    break;
                case 'f':
                    toggleFullscreen();
                    break;
                case 'a':
                case 'arrowleft':
                    if (gameState.isPlaying && !gameState.isPaused) {
                        if (gameState.onAirway) {
                            // 在气流跑道上时切换气流跑道
                            if (gameState.airwayTrack > 0) {
                                gameState.airwayTrack--;
                                gameState.airwayTargetX = airwayTrackPositions[gameState.airwayTrack];
                            }
                        } else {
                            // 在地面上时切换轨道
                            if (gameState.currentTrack > 0) {
                                gameState.currentTrack--;
                                gameState.targetX = trackPositions[gameState.currentTrack];
                                ui.setTrackText(`当前轨道: ${trackNames[gameState.currentTrack]}`);
                            }
                        }
                    }
                    break;
                case 'd':
                case 'arrowright':
                    if (gameState.isPlaying && !gameState.isPaused) {
                        if (gameState.onAirway) {
                            // 在气流跑道上时切换气流跑道
                            if (gameState.airwayTrack < 2) {
                                gameState.airwayTrack++;
                                gameState.airwayTargetX = airwayTrackPositions[gameState.airwayTrack];
                            }
                        } else {
                            // 在地面上时切换轨道
                            if (gameState.currentTrack < 2) {
                                gameState.currentTrack++;
                                gameState.targetX = trackPositions[gameState.currentTrack];
                                ui.setTrackText(`当前轨道: ${trackNames[gameState.currentTrack]}`);
                            }
                        }
                    }
                    break;
                case ' ':
                    if (gameState.isPlaying && !gameState.isPaused) {
                        e.preventDefault();
                        if (gameState.onAirway) {
                            // 在气流跑道上时发射子弹
                            if (gameState.shootCooldown <= 0) {
                                const bullet = createBullet(
                                    playerSphere.position.x,
                                    playerSphere.position.y,
                                    playerSphere.position.z + sphereRadius
                                );
                                bullets.push(bullet);
                                gameState.shootCooldown = SHOOT_COOLDOWN;
                                playSound('laserShoot', 0.5); // 播放射击音效
                            }
                        } else {
                            // 在地面上时跳跃
                            if (!gameState.isJumping) {
                                gameState.isJumping = true;
                                gameState.velocityY = gameState.targetJumpHeight * GAME_CONFIG.player.jumpVelocityMultiplier;
                                playSound('jump', 0.5); // 播放跳跃音效
                                triggerBounce(new THREE.Vector3(0, 1, 0), 0.3);
                            }
                        }
                    }
                    break;
                case 'arrowup':
                    if (gameState.isPlaying && !gameState.isPaused) {
                        if (gameState.onAirway) {
                            e.preventDefault();
                            gameState.keysPressed['arrowup'] = true;
                        }
                    }
                    break;
                case 'arrowdown':
                    if (gameState.isPlaying && !gameState.isPaused) {
                        if (gameState.onAirway) {
                            e.preventDefault();
                            gameState.keysPressed['arrowdown'] = true;
                        }
                    }
                    break;
            }
        }

        function onKeyUp(e) {
            switch(e.key.toLowerCase()) {
                case 'arrowup':
                    gameState.keysPressed['arrowup'] = false;
                    break;
                case 'arrowdown':
                    gameState.keysPressed['arrowdown'] = false;
                    break;
            }
        }

        if (typeof tt !== 'undefined' && typeof tt.onKeyDown === 'function') {
            tt.onKeyDown((res) => onKeyDown({ key: res.key || res.code || '', preventDefault() {} }));
            if (typeof tt.onKeyUp === 'function') {
                tt.onKeyUp((res) => onKeyUp({ key: res.key || res.code || '' }));
            }
        }

        // 发射子弹函数
        function shootBullet() {
            if (gameState.shootCooldown <= 0) {
                const bullet = createBullet(
                    playerSphere.position.x,
                    playerSphere.position.y,
                    playerSphere.position.z + sphereRadius
                );
                bullets.push(bullet);
                gameState.shootCooldown = SHOOT_COOLDOWN;
                playSound('laserShoot', 0.5); // 播放射击音效
            }
        }

        // 射击按钮按住持续射击（原 shootButton touchstart/touchend 语义移入 ui 按钮派发）
        let shootInterval = null;
        function startShootAuto() {
            if (!(gameState.isPlaying && !gameState.isPaused && gameState.onAirway)) return;
            shootBullet();
            stopShootAuto();
            shootInterval = setInterval(() => {
                if (gameState.isPlaying && !gameState.isPaused && gameState.onAirway) {
                    shootBullet();
                } else {
                    stopShootAuto();
                }
            }, SHOOT_COOLDOWN * 1000);
        }
        function stopShootAuto() {
            if (shootInterval) {
                clearInterval(shootInterval);
                shootInterval = null;
            }
        }

        // 触摸事件路由：先给 UI（按钮命中），再给图鉴，最后是游戏滑动切轨（对齐原 document touchstart/touchend 逻辑）
        let touchStartX = 0;
        tt.onTouchStart((e) => {
            if (ui.handleTouchStart(e)) return;
            touchStartX = e.touches[0].clientX;
            if (gallery.isActive()) gallery.onTouchStart(e, false);
        });
        tt.onTouchMove((e) => {
            if (gallery.isActive()) gallery.onTouchMove(e);
        });
        tt.onTouchEnd((e) => {
            if (ui.handleTouchEnd(e)) return;
            if (gallery.isActive()) {
                gallery.onTouchEnd(e);
                return;
            }

            // 只有在游戏进行中且不在倒计时期间才能切换轨道
            if (!gameState.isPlaying || gameState.isPaused || ui.isCountdownVisible()) return;

            const touchEndX = e.changedTouches[0].clientX;
            const diffX = touchEndX - touchStartX;

            if (Math.abs(diffX) > 50) {
                if (gameState.onAirway) {
                    // 在气流跑道上时切换气流跑道
                    if (diffX > 0 && gameState.airwayTrack < 2) {
                        gameState.airwayTrack++;
                        gameState.airwayTargetX = airwayTrackPositions[gameState.airwayTrack];
                    } else if (diffX < 0 && gameState.airwayTrack > 0) {
                        gameState.airwayTrack--;
                        gameState.airwayTargetX = airwayTrackPositions[gameState.airwayTrack];
                    }
                } else {
                    // 在地面上时切换轨道
                    if (diffX > 0 && gameState.currentTrack < 2) {
                        gameState.currentTrack++;
                        gameState.targetX = trackPositions[gameState.currentTrack];
                        ui.setTrackText(`当前轨道: ${trackNames[gameState.currentTrack]}`);
                    } else if (diffX < 0 && gameState.currentTrack > 0) {
                        gameState.currentTrack--;
                        gameState.targetX = trackPositions[gameState.currentTrack];
                        ui.setTrackText(`当前轨道: ${trackNames[gameState.currentTrack]}`);
                    }
                }
            }
        });

        const trackNames = ['左', '中', '右'];
        let lastTime = performance.now();

        // 小游戏分辨率固定；如运行时提供 onWindowResize 则兜底
        if (typeof tt.onWindowResize === 'function') {
            tt.onWindowResize(() => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            });
        }

        // 障碍物交互检测结果
        // type: 'top' - 可以站在上面, 'wall' - 撞墙, 'none' - 无交互
        function checkObstacleInteraction(obstacle) {
            const obsWorldPos = new THREE.Vector3();
            obstacle.getWorldPosition(obsWorldPos);
            const obsSize = obstacle.userData.size || { x: GAME_CONFIG.groundObstacle.normalSize, y: GAME_CONFIG.groundObstacle.normalHeight, z: GAME_CONFIG.groundObstacle.normalSize };

            // XZ方向判定范围（放宽，避免穿透）
            const dx = Math.abs(playerSphere.position.x - obsWorldPos.x);
            const dz = Math.abs(playerSphere.position.z - obsWorldPos.z);
            const xRange = obsSize.x / 2 + sphereRadius * GAME_CONFIG.collision.sphereCollisionScale;
            const zRange = obsSize.z / 2 + sphereRadius * GAME_CONFIG.collision.sphereCollisionScale;

            // 不在水平范围内
            if (dx >= xRange || dz >= zRange) {
                return { type: 'none' };
            }

            // 在水平范围内，根据Y位置判断交互类型
            const sphereBottom = playerSphere.position.y - sphereRadius;
            const obsTop = obsSize.y;
            const tolerance = GAME_CONFIG.collision.tolerance;

            if (sphereBottom >= obsTop - tolerance) {
                // 球在障碍物上方（或接近顶部）→ 可以站在上面
                return { type: 'top', height: obsTop + sphereRadius };
            } else {
                // 球在障碍物侧面/前方 → 撞墙
                return { type: 'wall' };
            }
        }

        function triggerBounce(direction, magnitude = 0.3) {
            gameState.bounceDeform.active = true;
            gameState.bounceDeform.direction.copy(direction).normalize();
            gameState.bounceDeform.magnitude = magnitude;
            gameState.bounceDeform.time = 0;
        }

        function checkAim() {
            if (!gameState.onAirway) {
                if (gameState.aimedTarget) {
                    removeAimBorder(gameState.aimedTarget);
                    gameState.aimedTarget = null;
                }
                return;
            }

            const playerPos = playerSphere.position;
            const aimLine = new THREE.Vector3(0, 0, -1);
            
            let closestTarget = null;
            let closestDistance = Infinity;

            for (const wall of airwayWalls) {
                if (wall.userData.destroyed) continue;
                
                const blocks = wall.userData.blocks || [];
                for (const block of blocks) {
                    if (block.userData.destroyed) continue;
                    
                    const blockWorldPos = new THREE.Vector3();
                    block.getWorldPosition(blockWorldPos);
                    
                    const dx = Math.abs(blockWorldPos.x - playerPos.x);
                    const dz = blockWorldPos.z - playerPos.z;
                    
                    if (dz > 0 && dz < BULLET_RANGE) {
                        const tolerance = 1.5;
                        if (dx < tolerance) {
                            const distance = dz;
                            if (distance < closestDistance) {
                                closestDistance = distance;
                                closestTarget = block;
                            }
                        }
                    }
                }
            }

            for (const goldObs of goldObstacles) {
                if (goldObs.userData.health <= 0) continue;
                
                const goldPos = goldObs.position;
                const dx = Math.abs(goldPos.x - playerPos.x);
                const dz = goldPos.z - playerPos.z;
                
                if (dz > 0 && dz < BULLET_RANGE) {
                    const tolerance = 1;
                    if (dx < tolerance) {
                        const distance = dz;
                        if (distance < closestDistance) {
                            closestDistance = distance;
                            closestTarget = goldObs.children[0];
                        }
                    }
                }
            }

            for (const octoberObs of octoberObstacles) {
                if (octoberObs.userData.health <= 0) continue;
                
                const octoberPos = octoberObs.position;
                const dx = Math.abs(octoberPos.x - playerPos.x);
                const dz = octoberPos.z - playerPos.z;
                
                if (dz > 0 && dz < BULLET_RANGE) {
                    const tolerance = 1;
                    if (dx < tolerance) {
                        const distance = dz;
                        if (distance < closestDistance) {
                            closestDistance = distance;
                            closestTarget = octoberObs.children[0];
                        }
                    }
                }
            }

            for (const sphereObs of sphereObstacles) {
                const spherePos = sphereObs.position;
                const dx = Math.abs(spherePos.x - playerPos.x);
                const dz = spherePos.z - playerPos.z;
                
                if (dz > 0 && dz < BULLET_RANGE) {
                    const tolerance = 1;
                    if (dx < tolerance) {
                        const distance = dz;
                        if (distance < closestDistance) {
                            closestDistance = distance;
                            closestTarget = sphereObs;
                        }
                    }
                }
            }

            if (gameState.aimedTarget !== closestTarget) {
                if (gameState.aimedTarget) {
                    removeAimBorder(gameState.aimedTarget);
                }
                gameState.aimedTarget = closestTarget;
                if (closestTarget) {
                    addAimBorder(closestTarget);
                }
            }
        }

        function addAimBorder(object) {
            if (object.userData.aimBorder) return;
            
            const box = new THREE.Box3().setFromObject(object);
            const size = new THREE.Vector3();
            box.getSize(size);
            
            const edges = new THREE.EdgesGeometry(object.geometry);
            const borderMaterial = new THREE.LineBasicMaterial({ 
                color: 0x00ff00,
                linewidth: 2
            });
            const border = new THREE.LineSegments(edges, borderMaterial);
            
            object.add(border);
            object.userData.aimBorder = border;
        }

        function removeAimBorder(object) {
            if (object.userData.aimBorder) {
                object.remove(object.userData.aimBorder);
                object.userData.aimBorder.geometry.dispose();
                object.userData.aimBorder.material.dispose();
                object.userData.aimBorder = null;
            }
        }

        function updateGame(currentTime) {
                // 如果没有在玩游戏或者暂停了，不更新游戏逻辑
                if (!gameState.isPlaying || gameState.isPaused) {
                    lastTime = currentTime; // 更新时间，避免恢复时出现大跳跃
                    return;
                }

                const deltaTime = (currentTime - lastTime) / 1000;
                lastTime = currentTime;

                checkAim();

            // 基础速度每秒增长（不超过最大基础速度）
            if (gameState.baseSpeed < gameState.maxBaseSpeed) {
                gameState.baseSpeed += gameState.speedGrowthRate * deltaTime;
                if (gameState.baseSpeed > gameState.maxBaseSpeed) {
                    gameState.baseSpeed = gameState.maxBaseSpeed;
                }
            }

            // 当前速度平滑恢复到基础速度
            if (gameState.currentSpeed < gameState.baseSpeed) {
                gameState.currentSpeed += gameState.speedRecoveryRate * deltaTime;
                if (gameState.currentSpeed > gameState.baseSpeed) {
                    gameState.currentSpeed = gameState.baseSpeed;
                }
            }

            // 计算实际移动速度（基础速度 + 加速 + 气流风环加速）
            const boostAdd = gameState.boostTime > 0 ? gameState.boostAmount : 0;
            const airwayBoostAdd = gameState.airwayBoostTime > 0 ? gameState.airwayBoostAmount : 0;
            const actualSpeed = gameState.currentSpeed + boostAdd + airwayBoostAdd;
            const moveDistance = actualSpeed * deltaTime;
            gameState.distance += moveDistance;
            
            // 更新无敌时间
            if (gameState.invulnerableTime > 0) {
                gameState.invulnerableTime -= deltaTime;
            }

            playerSphere.rotation.x += moveDistance / sphereRadius;

            // 平滑轨道切换（线性插值）
            const lerpSpeed = GAME_CONFIG.player.trackSwitchSpeed;
            const currentDistance = gameState.targetX - gameState.currentX;
            
            gameState.currentX += currentDistance * lerpSpeed * deltaTime;
            
            // 当接近目标时直接设置，避免微小抖动
            if (Math.abs(currentDistance) < 0.001) {
                gameState.currentX = gameState.targetX;
            }

            playerSphere.position.x = gameState.currentX;

            // ========== 气流检测 ==========
            const airflowInteraction = checkAirflowInteraction();
            const largeAirflowInteraction = checkLargeAirflowInteraction();
            const airwayInteraction = checkAirwayInteraction();

            // ========== 气流跑道处理 ==========
            // 如果玩家进入气流跑道高度范围，自动锁定
            if (airwayInteraction.onAirway && !gameState.onAirway) {
                gameState.onAirway = true;
                gameState.airwayTrack = airwayInteraction.trackIndex;
                gameState.airwayTargetX = airwayInteraction.x;
                gameState.airwayCurrentX = airwayInteraction.x;
                gameState.isJumping = false;
                gameState.velocityY = 0;
                // 初始化垂直位置和速度
                gameState.airwayY = AIRWAY_HEIGHT + sphereRadius;
                gameState.airwayVerticalVelocity = 0;
                ui.setTrackText('气流跑道: ' + (gameState.airwayTrack + 1));

                // 隐藏跳跃按钮，显示气流控制按钮和射击按钮
                ui.setAirwayMode(true);
            }
            
            // 如果玩家离开气流跑道高度范围
            if (!airwayInteraction.onAirway && gameState.onAirway) {
                gameState.onAirway = false;
                ui.setTrackText('当前轨道: ' + (gameState.currentTrack === 0 ? '左' : gameState.currentTrack === 1 ? '中' : '右'));

                // 隐藏气流控制按钮和射击按钮，显示跳跃按钮
                ui.setAirwayMode(false);
            }
            
            // 在气流跑道上时
            if (gameState.onAirway) {
                // 平滑切换跑道
                if (Math.abs(gameState.airwayTargetX - gameState.airwayCurrentX) > 0.01) {
                    gameState.airwayCurrentX += (gameState.airwayTargetX - gameState.airwayCurrentX) * AIRWAY_SWITCH_SPEED * deltaTime;
                } else {
                    gameState.airwayCurrentX = gameState.airwayTargetX;
                }
                playerSphere.position.x = gameState.airwayCurrentX;
                gameState.currentX = gameState.airwayCurrentX;
                
                // 气流跑道垂直移动逻辑（匀速运动）
                const AIRWAY_SPEED = GAME_CONFIG.player.airwayVerticalSpeed;
                
                if (gameState.keysPressed['arrowup']) {
                    gameState.airwayY += AIRWAY_SPEED * deltaTime;
                } else if (gameState.keysPressed['arrowdown']) {
                    gameState.airwayY -= AIRWAY_SPEED * deltaTime;
                }
                
                // 限制Y位置在气流跑道高度±2范围内
                const minY = AIRWAY_HEIGHT + sphereRadius - AIRWAY_Y_MARGIN;
                const maxY = AIRWAY_HEIGHT + sphereRadius + AIRWAY_Y_MARGIN;
                gameState.airwayY = Math.max(minY, Math.min(maxY, gameState.airwayY));
                
                // 应用Y位置到玩家
                playerSphere.position.y = gameState.airwayY;
                
                gameState.velocityY = 0;
                gameState.isJumping = false;
                
                // 检测向下气流碰撞
                const downwardAirflowInteraction = checkDownwardAirflowInteraction();
                if (downwardAirflowInteraction.inAirflow) {
                    // 触发下降
                    gameState.isDescending = true;
                    gameState.onAirway = false;
                    gameState.isJumping = true;
                    // 设置向下的初速度
                    gameState.velocityY = -DOWNWARD_AIRFLOW_FORCE * 0.5;
                    
                    // 将玩家X坐标对齐到对应的地面轨道
                    const targetGroundX = trackPositions[downwardAirflowInteraction.trackIndex];
                    gameState.currentX = targetGroundX;
                    playerSphere.position.x = targetGroundX;
                    
                    ui.setTrackText('当前轨道: ' + (downwardAirflowInteraction.trackIndex === 0 ? '左' : downwardAirflowInteraction.trackIndex === 1 ? '中' : '右'));

                    // 隐藏气流控制按钮和射击按钮，显示跳跃按钮
                    ui.setAirwayMode(false);
                }
            } else {
                // ========== 物理更新：应用重力和气流 ==========
                // 如果在气流中，即使在地面上也要应用向上的力
                // 优先检测大型气流
                if (largeAirflowInteraction && largeAirflowInteraction.inAirflow) {
                    // 大型气流：将玩家推到气流跑道高度
                    const targetY = AIRWAY_HEIGHT + sphereRadius;
                    
                    // 如果还没到达目标高度，继续向上推
                    if (playerSphere.position.y < targetY) {
                        gameState.velocityY += LARGE_AIRFLOW_FORCE * deltaTime;
                        // 增大最大上升速度，确保能到达18格高度
                        if (gameState.velocityY > 30) {
                            gameState.velocityY = 30;
                        }
                        playerSphere.position.y += gameState.velocityY * deltaTime;
                        
                        // 限制最大高度不超过目标
                        if (playerSphere.position.y > targetY) {
                            playerSphere.position.y = targetY;
                            gameState.velocityY = 0;
                        }
                    }
                    
                    gameState.isJumping = true;
                } else if (airflowInteraction && airflowInteraction.inAirflow) {
                    gameState.velocityY += AIRFLOW_FORCE * deltaTime;
                    // 限制最大上升速度
                    if (gameState.velocityY > 10) {
                        gameState.velocityY = 10;
                    }
                    // 在气流中时应用向上推力直到离开气流
                    playerSphere.position.y += gameState.velocityY * deltaTime;
                    // 如果气流将玩家推离地面，进入跳跃状态
                    if (playerSphere.position.y > groundY) {
                        gameState.isJumping = true;
                    }
                } else if (gameState.isJumping || gameState.velocityY !== 0 || playerSphere.position.y > groundY) {
                    // 不在气流中时，应用重力
                    gameState.velocityY -= gravity * deltaTime;
                    // 限制最大下落速度，超过后匀速下落
                    if (gameState.velocityY < -MAX_FALL_SPEED) {
                        gameState.velocityY = -MAX_FALL_SPEED;
                    }
                    playerSphere.position.y += gameState.velocityY * deltaTime;
                }
            }

            // ========== 障碍物交互检测 ==========
            let highestSurface = groundY;
            let onObstacle = false;

            for (let i = obstacles.length - 1; i >= 0; i--) {
                obstacles[i].position.z += moveDistance;

                // 同步移动气流
                if (obstacles[i].userData.type === 'tall' && i < airflows.length) {
                    // 气流跟随对应的大型障碍物
                }

                const interaction = checkObstacleInteraction(obstacles[i]);

                if (interaction.type === 'wall') {
                    // 撞墙 → 爆炸
                    const obsPos = obstacles[i].position;
                    createExplosion(obsPos.x, obsPos.y, obsPos.z);
                    scene.remove(obstacles[i]);
                    obstacles.splice(i, 1);
                    
                    // 速度损失（保留40%）
                    gameState.currentSpeed *= GAME_CONFIG.player.collisionSpeedPenalty;
                    
                    // 碰撞弹性效果
                    const collisionDirection = new THREE.Vector3(
                        playerSphere.position.x - obsPos.x,
                        playerSphere.position.y - obsPos.y,
                        playerSphere.position.z - obsPos.z
                    );
                    triggerBounce(collisionDirection, 0.4);
                    
                    // 播放爆炸音效（每次碰撞都播放）
                    playSound('explosion', 0.6);
                    
                    // 只有不在无敌时间内才减少生命值
                    if (gameState.invulnerableTime <= 0) {
                        // 减少生命值
                        gameState.health--;
                        
                        // 检查游戏是否结束
                        if (gameState.health <= 0) {
                            endGame();
                        }
                    }
                } else if (interaction.type === 'top') {
                    // 可以站在上面，记录最高表面
                    if (interaction.height > highestSurface) {
                        highestSurface = interaction.height;
                        onObstacle = true;
                    }
                }
                
                // 检测障碍物上的金币碰撞
                for (let j = obstacles[i].children.length - 1; j >= 0; j--) {
                    const child = obstacles[i].children[j];
                    if (child.userData && child.userData.type === 'obstacle_coin') {
                        // 获取金币的世界坐标
                        const coinWorldPos = new THREE.Vector3();
                        child.getWorldPosition(coinWorldPos);
                        
                        // 检测玩家与金币的距离
                        const dx = playerSphere.position.x - coinWorldPos.x;
                        const dy = playerSphere.position.y - coinWorldPos.y;
                        const dz = playerSphere.position.z - coinWorldPos.z;
                        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
                        
                        // 如果玩家碰到金币
                        if (distance < sphereRadius + GAME_CONFIG.collision.coinCollisionRadius) {
                            createCoinParticle(coinWorldPos.x, coinWorldPos.y, coinWorldPos.z);
                            obstacles[i].remove(child);
                            child.geometry.dispose();
                            child.material.dispose();
                            gameState.score += GAME_CONFIG.game.tallObstacleCoinScore;
                            gameState.coinsCollected++;
                            playSound('pickupCoin', 0.7); // 播放收集金币音效
                        } else {
                            // 金币旋转动画 - 累积Y轴旋转
                            child.userData.rotationAngle += deltaTime * 3;
                            child.rotation.z = Math.PI / 2 + child.userData.rotationAngle;
                        }
                    }
                }
            }

            // ========== 大坑检测 ==========
            let isOnPit = false;
            for (let i = 0; i < trackSegments.length; i++) {
                const segment = trackSegments[i];
                const segmentZ = segment.position.z;

                if (playerSphere.position.z >= segmentZ - segmentLength / 2 &&
                    playerSphere.position.z <= segmentZ + segmentLength / 2) {

                    const currentTrackIndex = gameState.currentTrack;
                    const blocks = segment.userData.blocks;
                    const numBlocks = Math.floor(segmentLength / BLOCK_LENGTH);
                    const relativeZ = playerSphere.position.z - segmentZ;
                    const blockIndex = Math.floor((relativeZ + segmentLength / 2) / BLOCK_LENGTH);

                    // 检查区块是否存在（如果区块被删除，就是大坑）
                    const blockExists = blocks.some(block =>
                        block.userData.trackIndex === currentTrackIndex &&
                        block.userData.blockIndex === blockIndex
                    );

                    if (!blockExists) {
                        isOnPit = true;
                    }
                }
            }

            // ========== 落地检测 ==========
            if (!isOnPit && playerSphere.position.y <= highestSurface) {
                // 不在大坑上，正常落地
                if (gameState.isJumping || gameState.velocityY < 0) {
                    triggerBounce(new THREE.Vector3(0, -1, 0), 0.2);
                }
                playerSphere.position.y = highestSurface;
                gameState.velocityY = 0;
                gameState.isJumping = false;
                // 落地后重置下降标志位
                gameState.isDescending = false;
            } else if (isOnPit && playerSphere.position.y <= groundY) {
                // 在大坑上，继续掉落
                gameState.isJumping = true;
            }

            // 更新状态
            gameState.onObstacle = onObstacle;
            gameState.onObstacleHeight = onObstacle ? highestSurface : 0;

            // ========== 积分系统 ==========
            // 每走一定距离获得1积分
            gameState.distanceForScore += moveDistance;
            if (gameState.distanceForScore >= GAME_CONFIG.game.scorePerDistance) {
                gameState.score += Math.floor(gameState.distanceForScore / GAME_CONFIG.game.scorePerDistance);
                gameState.distanceForScore %= GAME_CONFIG.game.scorePerDistance;
            }

            // ========== 加速系统 ==========
            // 更新加速时间
            if (gameState.boostTime > 0) {
                gameState.boostTime -= deltaTime;
                if (gameState.boostTime < 0) {
                    gameState.boostTime = 0;
                }
            }
            // 更新气流风环加速时间
            if (gameState.airwayBoostTime > 0) {
                gameState.airwayBoostTime -= deltaTime;
                if (gameState.airwayBoostTime < 0) {
                    gameState.airwayBoostTime = 0;
                }
            }

            // ========== 金币碰撞检测 ==========
            for (let i = coinGroups.length - 1; i >= 0; i--) {
                const coinGroup = coinGroups[i];
                const groupZ = coinGroup.position.z;

                // 检查金币组是否在玩家附近
                if (Math.abs(groupZ) < 3) {
                    // 检查每个金币
                    for (let j = coinGroup.children.length - 1; j >= 0; j--) {
                        const coin = coinGroup.children[j];

                        // 计算金币的世界坐标
                        const worldX = coinGroup.position.x + coin.position.x;
                        const worldZ = groupZ + coin.position.z;
                        const worldY = coin.position.y;

                        // 碰撞检测（考虑Y轴高度）
                        const dx = playerSphere.position.x - worldX;
                        const dy = playerSphere.position.y - worldY;
                        const dz = playerSphere.position.z - worldZ;
                        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

                        if (distance < sphereRadius + GAME_CONFIG.collision.coinCollisionRadius) {
                            // 收集金币 - 创建粒子特效
                            createCoinParticle(worldX, worldY, worldZ);

                            // 移除金币并释放资源
                            coinGroup.remove(coin);
                            coin.geometry.dispose();
                            coin.material.dispose();
                            gameState.score += GAME_CONFIG.game.scorePerCoin;
                            gameState.coinsCollected++; // 增加金币计数
                            playSound('pickupCoin', 0.7); // 播放收集金币音效
                        }
                    }

                    // 如果金币组为空，移除整个组
                    if (coinGroup.children.length === 0) {
                        scene.remove(coinGroup);
                        coinGroups.splice(i, 1);
                    }
                }
            }

            // ========== 加速补给碰撞检测 ==========
            for (let i = boostGroups.length - 1; i >= 0; i--) {
                const boostGroup = boostGroups[i];
                const groupZ = boostGroup.position.z;

                // 检查加速补给是否在玩家附近
                if (Math.abs(groupZ) < 2) {
                    // 如果玩家在气流跑道上，跳过加速补给碰撞检测
                    if (gameState.onAirway) {
                        continue;
                    }
                    
                    // 获取加速补给的世界坐标
                    const worldX = boostGroup.position.x + boostGroup.children[0].position.x;
                    const worldZ = groupZ + boostGroup.children[0].position.z;

                    // 碰撞检测
                    const dx = playerSphere.position.x - worldX;
                    const dz = playerSphere.position.z - worldZ;
                    const distance = Math.sqrt(dx * dx + dz * dz);

                    if (distance < sphereRadius + GAME_CONFIG.collision.boostCollisionRadius) {
                        // 收集加速补给
                        scene.remove(boostGroup);
                        boostGroups.splice(i, 1);
                        gameState.boostTime = gameState.boostDuration;
                        playSound('pickupBoost', 0.5); // 播放加速补给拾取音效
                    }
                }
            }

            // ========== 气流跑道加速风环碰撞检测 ==========
            for (let i = windRingGroups.length - 1; i >= 0; i--) {
                const windRing = windRingGroups[i];
                const groupZ = windRing.position.z;

                if (Math.abs(groupZ) < 2) {
                    // 如果玩家不在气流跑道上，跳过风环碰撞检测
                    if (!gameState.onAirway) {
                        continue;
                    }

                    const worldX = windRing.position.x;
                    const worldZ = groupZ;
                    const worldY = windRing.position.y;

                    const dx = playerSphere.position.x - worldX;
                    const dy = playerSphere.position.y - worldY;
                    const dz = playerSphere.position.z - worldZ;
                    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
                    const ringRadius = windRing.userData.ringRadius || GAME_CONFIG.airway.width / 2;

                    if (distance < ringRadius) {
                        // 碰到风环，获得加速
                        scene.remove(windRing);
                        windRingGroups.splice(i, 1);
                        gameState.airwayBoostTime = gameState.airwayBoostDuration;
                    }
                }
            }

            // ========== 轨道移动 ==========
            for (let i = 0; i < trackSegments.length; i++) {
                trackSegments[i].position.z += moveDistance;
            }

            const recycleThreshold = segmentLength;
            if (trackSegments.length > 0 && trackSegments[0].position.z > recycleThreshold) {
                const frontSegment = trackSegments.shift();
                const lastSegment = trackSegments[trackSegments.length - 1];
                frontSegment.position.z = lastSegment.position.z - segmentLength;
                trackSegments.push(frontSegment);

                // 更新全局编号并决定是否生成大坑
                globalSegmentCounter++;
                frontSegment.userData.globalIndex = globalSegmentCounter;

                // 清除旧的警示标识
                const warnings = frontSegment.children.filter(child => child.userData.type === 'warning');
                warnings.forEach(warning => {
                    frontSegment.remove(warning);
                });

                // 重新生成区块（如果之前有大坑）
                if (!frontSegment.userData.blocks || frontSegment.userData.blocks.length === 0) {
                    // 重新创建区块
                    const numBlocks = Math.floor(segmentLength / BLOCK_LENGTH);
                    const blockMaterial = new THREE.MeshStandardMaterial({
                        color: 0x2a2a2a,
                        metalness: 0.3,
                        roughness: 0.8
                    });

                    frontSegment.userData.blocks = [];

                    for (let t = 0; t < 3; t++) {
                        for (let b = 0; b < numBlocks; b++) {
                            const block = new THREE.Mesh(
                                new THREE.BoxGeometry(trackWidth, 0.1, BLOCK_LENGTH),
                                blockMaterial
                            );
                            const blockX = (t - 1) * (trackWidth + trackGap);
                            const blockZ = -segmentLength / 2 + b * BLOCK_LENGTH + BLOCK_LENGTH / 2;
                            block.position.set(blockX, 0.05, blockZ);
                            block.userData.trackIndex = t;
                            block.userData.blockIndex = b;
                            block.userData.startZ = blockZ;
                            frontSegment.add(block);
                            frontSegment.userData.blocks.push(block);
                        }
                    }
                }

                // 重置大坑标记（重新生成的轨道段）
                frontSegment.userData.hasPit = false;

                // 大坑系统已关闭
                // 每12段轨道生成一个大坑
                // if (globalSegmentCounter % 12 === 0 && !frontSegment.userData.hasPit) {
                //     generatePit(frontSegment);
                //     frontSegment.userData.hasPit = true;
                // }
            }

            // ========== 柱子移动 ==========
            for (let i = 0; i < pillarGroups.length; i++) {
                pillarGroups[i].position.z += moveDistance;
            }

            const firstPillarZ = pillarGroups[0].position.z;
            if (firstPillarZ > pillarInterval) {
                const lastPillar = pillarGroups[pillarGroups.length - 1];
                const newZ = lastPillar.position.z - pillarInterval;

                pillarGroups[0].position.z = newZ;

                const removed = pillarGroups.shift();
                pillarGroups.push(removed);

                const newIndex = Math.round(newZ / pillarInterval);
                removed.userData.index = newIndex;

                const cyanLight = removed.children[2];
                const magentaLight = removed.children[3];
                if (newIndex % 2 === 0) {
                    cyanLight.material.color.setHex(0x00ffff);
                    magentaLight.material.color.setHex(0xff00ff);
                } else {
                    cyanLight.material.color.setHex(0xff00ff);
                    magentaLight.material.color.setHex(0x00ffff);
                }
            }

            if (obstacles.length > 0) {
                const firstObstacleZ = obstacles[0].position.z;
                if (firstObstacleZ > obstacleInterval) {
                    const lastObstacle = obstacles[obstacles.length - 1];
                    const newZ = lastObstacle.position.z - obstacleInterval;

                    // 随机决定障碍物类型
                    const isTall = Math.random() < 0.3; // 30%概率生成大型障碍物
                    
                    // 移除旧障碍物
                    const oldObstacle = obstacles[0];
                    scene.remove(oldObstacle);
                    obstacles.shift();
                    
                    // 创建新障碍物
                    const obstacle = isTall ? createTallObstacle() : createObstacle();
                    obstacle.position.z = newZ;
                    obstacle.position.x = trackPositions[Math.floor(Math.random() * 3)];
                    obstacles.push(obstacle);
                    scene.add(obstacle);
                }
            }
            
            // ========== 气流独立刷新 ==========
            // 检查是否需要刷新气流（基于间隔）
            const shouldRefreshAirflow = airflows.length === 0 || 
                (airflows.length > 0 && airflows[airflows.length - 1].position.z > -100);
            
            // 如果没有气流，初始化气流
            if (airflows.length === 0) {
                // 为每个紫色障碍物生成气流（使用动态偏移量）
                for (const obstacle of obstacles) {
                    if (obstacle.userData.type === 'tall') {
                        const airflowX = obstacle.position.x;
                        const dynamicOffset = getDynamicAirflowOffset();
                        const airflowZ = obstacle.position.z + BLOCK_LENGTH / 2 + dynamicOffset;
                        const airflow = createAirflow(airflowX, airflowZ);
                        airflows.push(airflow);
                        scene.add(airflow);
                    }
                }
            }
            
            // 移动所有气流
            for (let i = airflows.length - 1; i >= 0; i--) {
                const airflow = airflows[i];
                airflow.position.z += moveDistance;
                
                // 更新气流粒子特效
                updateAirflowParticles(airflow, deltaTime);
                
                // 移除超出范围的气流
                if (airflow.position.z > 20) {
                    scene.remove(airflow);
                    airflow.userData.particles.geometry.dispose();
                    airflow.userData.particles.material.dispose();
                    airflows.splice(i, 1);
                }
            }
            
            // 如果气流数量少于紫色障碍物，生成新气流
            const tallObstacleCount = obstacles.filter(o => o.userData.type === 'tall').length;
            if (airflows.length < tallObstacleCount) {
                const newAirflow = generateAirflowNearTallObstacle();
                if (newAirflow) {
                    airflows.push(newAirflow);
                    scene.add(newAirflow);
                }
            }
            
            // ========== 大型气流刷新 ==========
            // 更新大型气流计数器
            largeAirflowCounter += Math.abs(moveDistance);
            
            // 如果没有大型气流，初始化
            if (largeAirflows.length === 0 && largeAirflowCounter >= LARGE_AIRFLOW_INTERVAL * segmentLength - 150) {
                // 在随机轨道生成大型气流
                const airflowX = trackPositions[Math.floor(Math.random() * 3)];
                const airflowZ = -150;
                const largeAirflow = createLargeAirflow(airflowX, airflowZ);
                largeAirflows.push(largeAirflow);
                scene.add(largeAirflow);
                largeAirflowCounter = 0;
            }
            
            // 移动所有大型气流
            for (let i = largeAirflows.length - 1; i >= 0; i--) {
                const airflow = largeAirflows[i];
                airflow.position.z += moveDistance;
                
                // 更新大型气流粒子特效
                updateLargeAirflowParticles(airflow, deltaTime);
                
                // 移除超出范围的大型气流
                if (airflow.position.z > 30) {
                    scene.remove(airflow);
                    airflow.userData.particles.geometry.dispose();
                    airflow.userData.particles.material.dispose();
                    if (airflow.userData.arrows) {
                        for (const arrow of airflow.userData.arrows.children) {
                            arrow.geometry.dispose();
                            arrow.material.dispose();
                        }
                    }
                    largeAirflows.splice(i, 1);
                }
            }
            
            // 如果最末大型气流已移出视野，生成新大型气流
            if (largeAirflows.length > 0) {
                const lastAirflow = largeAirflows[largeAirflows.length - 1];
                if (lastAirflow.position.z > -100) {
                    const airflowX = trackPositions[Math.floor(Math.random() * 3)];
                    const airflowZ = lastAirflow.position.z - LARGE_AIRFLOW_INTERVAL * segmentLength;
                    const newAirflow = createLargeAirflow(airflowX, airflowZ);
                    largeAirflows.push(newAirflow);
                    scene.add(newAirflow);
                }
            }
            
            // ========== 子弹系统更新 ==========
            // 更新射击冷却时间
            if (gameState.shootCooldown > 0) {
                gameState.shootCooldown -= deltaTime;
            }
            
            // 更新子弹位置和碰撞检测
            for (let i = bullets.length - 1; i >= 0; i--) {
                const bullet = bullets[i];
                
                // 子弹向前移动（-Z方向）
                bullet.position.z -= BULLET_SPEED * deltaTime;
                
                // 检测子弹与障碍物的碰撞
                let hit = false;
                for (const obsGroup of obstacles) {
                    const obsWorldPos = obsGroup.position;
                    const obsSize = obsGroup.userData.size || new THREE.Vector3(1, 1, 1);
                    
                    const dx = Math.abs(bullet.position.x - obsWorldPos.x);
                    const dz = Math.abs(bullet.position.z - obsWorldPos.z);
                    const dy = Math.abs(bullet.position.y - obsWorldPos.y);
                    
                    const xRange = obsSize.x / 2 + BULLET_RADIUS;
                    const zRange = obsSize.z / 2 + BULLET_RADIUS;
                    const yRange = obsSize.y / 2 + BULLET_RADIUS;
                    
                    if (dx < xRange && dz < zRange && dy < yRange) {
                        hit = true;
                        // 创建爆炸效果
                        createExplosion(obsWorldPos.x, obsWorldPos.y + obsSize.y / 2, obsWorldPos.z);
                        // 播放爆炸音效
                        playSound('explosion', 0.3);
                        // 移除障碍物
                        scene.remove(obsGroup);
                        obstacles.splice(obstacles.indexOf(obsGroup), 1);
                        // 增加分数
                        gameState.score += GAME_CONFIG.game.obstacleDestroyScore;
                        break;
                    }
                }
                
                // 检测子弹与浮空障碍物墙的碰撞（每个小障碍物单独判定）
                if (!hit) {
                    for (const wall of airwayWalls) {
                        if (wall.userData.destroyed) continue;
                        
                        const blocks = wall.userData.blocks || [];
                        for (let k = blocks.length - 1; k >= 0; k--) {
                            const block = blocks[k];
                            if (block.userData.destroyed) continue;
                            
                            const blockWorldPos = new THREE.Vector3();
                            block.getWorldPosition(blockWorldPos);
                            
                            const blockSize = block.geometry.parameters;
                            
                            const dx = Math.abs(bullet.position.x - blockWorldPos.x);
                            const dz = Math.abs(bullet.position.z - blockWorldPos.z);
                            const dy = Math.abs(bullet.position.y - blockWorldPos.y);
                            
                            const xRange = blockSize.width / 2 + BULLET_RADIUS;
                            const zRange = blockSize.depth / 2 + BULLET_RADIUS;
                            const yRange = blockSize.height / 2 + BULLET_RADIUS;
                            
                            if (dx < xRange && dz < zRange && dy < yRange) {
                            hit = true;
                            block.userData.destroyed = true;
                            // 创建爆炸效果
                            createExplosion(blockWorldPos.x, blockWorldPos.y, blockWorldPos.z);
                            // 播放爆炸音效
                            playSound('explosion', 0.3);
                            // 移除小障碍物（从父级group移除）
                            if (block.parent) {
                                block.parent.remove(block);
                            }
                            block.geometry.dispose();
                            blocks.splice(k, 1);
                            // 增加金币
                            gameState.coinsCollected += GAME_CONFIG.airwayWall.coinReward;
                            break;
                        }
                        }
                        if (hit) break;
                    }
                }
                
                // 检测子弹与金币障碍物的碰撞
                if (!hit) {
                    for (let j = goldObstacles.length - 1; j >= 0; j--) {
                        const goldObs = goldObstacles[j];
                        if (goldObs.userData.destroyed) continue;
                        
                        const goldPos = goldObs.position;
                        const goldSize = goldObs.userData.size;
                        
                        const dx = Math.abs(bullet.position.x - goldPos.x);
                        const dz = Math.abs(bullet.position.z - goldPos.z);
                        const dy = Math.abs(bullet.position.y - (goldPos.y + goldSize.y / 2));
                        
                        const xRange = goldSize.x / 2 + BULLET_RADIUS;
                        const zRange = goldSize.z / 2 + BULLET_RADIUS;
                        const yRange = goldSize.y / 2 + BULLET_RADIUS;
                        
                        if (dx < xRange && dz < zRange && dy < yRange) {
                            hit = true;
                            goldObs.userData.health--;
                            // 创建爆炸效果
                            createExplosion(bullet.position.x, bullet.position.y, bullet.position.z);
                            // 播放爆炸音效
                            playSound('explosion', 0.3);
                            // 更新血条显示
                            updateGoldObstacleHealthBar(goldObs);
                            
                            if (goldObs.userData.health <= 0) {
                                // 障碍物被摧毁
                                goldObs.userData.destroyed = true;
                                createExplosion(goldPos.x, goldPos.y + goldSize.y / 2, goldPos.z);
                                // 播放爆金币音效
                                playSound('pickupCoin', 0.8);
                                // 创建飞行金币动画
                                createFlyingCoins(goldPos.x, goldPos.y + goldSize.y / 2, goldPos.z, GAME_CONFIG.goldObstacle.flyingCoinCount);
                                // 随机奖励积分（子弹击毁）
                                const reward = Math.floor(Math.random() * (GAME_CONFIG.goldObstacle.bulletRewardMax - GAME_CONFIG.goldObstacle.bulletRewardMin + 1)) + GAME_CONFIG.goldObstacle.bulletRewardMin;
                                gameState.score += reward;
                                // 移除障碍物
                                scene.remove(goldObs);
                                // 清理所有网格资源（包括血条）
                                goldObs.traverse((child) => {
                                    if (child instanceof THREE.Mesh) {
                                        child.geometry.dispose();
                                    }
                                });
                                goldObstacles.splice(j, 1);
                            }
                            break;
                        }
                    }
                    
                    // 子弹与八面体障碍物碰撞检测
                    for (let j = octoberObstacles.length - 1; j >= 0; j--) {
                        const octoberObs = octoberObstacles[j];
                        if (octoberObs.userData.destroyed) continue;
                        
                        const octoberPos = octoberObs.position;
                        const octoberSize = octoberObs.userData.size;
                        
                        const dx = Math.abs(bullet.position.x - octoberPos.x);
                        const dz = Math.abs(bullet.position.z - octoberPos.z);
                        const dy = Math.abs(bullet.position.y - (octoberPos.y + octoberSize.y / 2));
                        
                        const xRange = octoberSize.x / 2 + BULLET_RADIUS;
                        const zRange = octoberSize.z / 2 + BULLET_RADIUS;
                        const yRange = octoberSize.y / 2 + BULLET_RADIUS;
                        
                        if (dx < xRange && dz < zRange && dy < yRange) {
                            hit = true;
                            octoberObs.userData.health--;
                            createExplosion(bullet.position.x, bullet.position.y, bullet.position.z);
                            playSound('explosion', 0.3);
                            updateOctoberObstacleHealthBar(octoberObs);
                            
                            if (octoberObs.userData.health <= 0) {
                                // 障碍物被摧毁
                                octoberObs.userData.destroyed = true;
                                createExplosion(octoberPos.x, octoberPos.y + octoberSize.y / 2, octoberPos.z);
                                playSound('explosion', 0.8);
                                gameState.score += octoberObs.userData.points;
                                scene.remove(octoberObs);
                                octoberObs.traverse((child) => {
                                    if (child instanceof THREE.Mesh) {
                                        child.geometry.dispose();
                                    }
                                });
                                octoberObstacles.splice(j, 1);
                            }
                            break;
                        }
                    }
                    
                    // 子弹与普通球形障碍物碰撞检测
                    for (let j = sphereObstacles.length - 1; j >= 0; j--) {
                        const sphereObs = sphereObstacles[j];
                        if (sphereObs.userData.destroyed) continue;
                        
                        const spherePos = sphereObs.position;
                        const sphereSize = sphereObs.userData.size;
                        
                        const dx = Math.abs(bullet.position.x - spherePos.x);
                        const dz = Math.abs(bullet.position.z - spherePos.z);
                        const dy = Math.abs(bullet.position.y - spherePos.y);
                        
                        const xRange = sphereSize.x / 2 + BULLET_RADIUS;
                        const zRange = sphereSize.z / 2 + BULLET_RADIUS;
                        const yRange = sphereSize.y / 2 + BULLET_RADIUS;
                        
                        if (dx < xRange && dz < zRange && dy < yRange) {
                            hit = true;
                            // 障碍物被摧毁（血量1，一击即碎）
                            sphereObs.userData.destroyed = true;
                            createExplosion(bullet.position.x, bullet.position.y, bullet.position.z);
                            playSound('explosion', 0.3);
                            createExplosion(spherePos.x, spherePos.y, spherePos.z);
                            playSound('explosion', 0.8);
                            gameState.score += sphereObs.userData.points;
                            scene.remove(sphereObs);
                            sphereObs.geometry.dispose();
                            sphereObstacles.splice(j, 1);
                            break;
                        }
                    }
                }
                
                // 如果子弹超出屏幕范围、击中障碍物或超出射击范围，移除子弹
                const bulletDistance = Math.abs(bullet.userData.startZ - bullet.position.z);
                if (hit || bullet.position.z < -200 || bulletDistance > BULLET_RANGE) {
                    scene.remove(bullet);
                    bullets.splice(i, 1);
                }
            }
            
            // ========== 更新气流跑道 ==========
            updateAirways(deltaTime, moveDistance);
            
            // ========== 向下气流生成与更新 ==========
            // 检查是否需要生成新的向下气流（基于distance间隔600-1000格）
            const dist = Math.floor(gameState.distance);
            
            if (dist >= nextDownwardAirflowDistance) {
                // 在随机一条气流跑道上生成向下气流
                const trackIndex = Math.floor(Math.random() * AIRWAY_COUNT);
                const airflowX = airwayTrackPositions[trackIndex];
                const airflowZ = -200; // 在远处生成
                
                const downwardAirflow = createDownwardAirflow(airflowX, airflowZ, trackIndex);
                downwardAirflows.push(downwardAirflow);
                scene.add(downwardAirflow);
                
                // 预计算下一次生成的距离
                const randomInterval = DOWNWARD_AIRFLOW_MIN_INTERVAL + 
                    Math.random() * (DOWNWARD_AIRFLOW_MAX_INTERVAL - DOWNWARD_AIRFLOW_MIN_INTERVAL);
                nextDownwardAirflowDistance = dist + randomInterval;
            }
            
            // 移动所有向下气流
            for (let i = downwardAirflows.length - 1; i >= 0; i--) {
                const airflow = downwardAirflows[i];
                airflow.position.z += moveDistance;
                
                // 更新向下气流粒子特效
                updateDownwardAirflowParticles(airflow, deltaTime);
                
                // 移除超出范围的向下气流
                if (airflow.position.z > 30) {
                    scene.remove(airflow);
                    airflow.userData.particles.geometry.dispose();
                    airflow.userData.particles.material.dispose();
                    if (airflow.userData.arrows) {
                        for (const arrow of airflow.userData.arrows.children) {
                            arrow.geometry.dispose();
                            arrow.material.dispose();
                        }
                    }
                    downwardAirflows.splice(i, 1);
                }
            }
            
            // ========== 浮空障碍物墙生成与移动 ==========
            // 只在气流跑道上时生成浮空障碍物墙
            if (gameState.onAirway) {
                if (dist >= nextAirwayWallDistance) {
                    // 生成浮空障碍物墙
                    const airwayWall = createAirwayWall(-200);
                    airwayWalls.push(airwayWall);
                    
                    // 预计算下一次生成的距离
                    nextAirwayWallDistance = dist + AIRWAY_WALL_INTERVAL;
                }
                
                // 移动所有浮空障碍物墙
                for (let i = airwayWalls.length - 1; i >= 0; i--) {
                    const wall = airwayWalls[i];
                    wall.position.z += moveDistance;
                    
                    // 移除超出范围或已完全摧毁的浮空障碍物墙
                    const blocks = wall.userData.blocks || [];
                    const hasUndestroyedBlocks = blocks.some(b => !b.userData.destroyed);
                    
                    if (wall.position.z > 30 || !hasUndestroyedBlocks) {
                        scene.remove(wall);
                        for (const block of blocks) {
                            block.geometry.dispose();
                        }
                        airwayWalls.splice(i, 1);
                    }
                }
                
                // 检测玩家与浮空障碍物墙的碰撞（每个小障碍物单独判定）
                for (const wall of airwayWalls) {
                    const blocks = wall.userData.blocks || [];
                    for (const block of blocks) {
                        if (block.userData.destroyed) continue;
                        
                        const blockWorldPos = new THREE.Vector3();
                        block.getWorldPosition(blockWorldPos);
                        
                        const blockSize = block.geometry.parameters;
                        
                        const dx = Math.abs(playerSphere.position.x - blockWorldPos.x);
                        const dz = Math.abs(playerSphere.position.z - blockWorldPos.z);
                        const dy = Math.abs(playerSphere.position.y - blockWorldPos.y);
                        
                        const xRange = blockSize.width / 2 + sphereRadius;
                        const zRange = blockSize.depth / 2 + sphereRadius;
                        const yRange = blockSize.height / 2 + sphereRadius;
                        
                        if (dx < xRange && dz < zRange && dy < yRange) {
                            // 玩家撞墙受伤，进入0.5秒无敌时间
                            if (gameState.invulnerableTime <= 0) {
                                gameState.health--;
                                gameState.invulnerableTime = AIRWAY_WALL_INVULNERABLE_TIME;
                                playSound('explosion', 0.5);
                                
                                if (gameState.health <= 0) {
                                    endGame();
                                }
                            }
                            break;
                        }
                    }
                }
            // ========== 金币障碍物生成与移动 ==========
                // 生成金币障碍物
                if (dist >= nextGoldObstacleDistance) {
                    const goldObs = createGoldObstacle(-200);
                    goldObstacles.push(goldObs);
                    
                    const randomInterval = GOLD_OBSTACLE_INTERVAL_MIN + 
                        Math.random() * (GOLD_OBSTACLE_INTERVAL_MAX - GOLD_OBSTACLE_INTERVAL_MIN);
                    nextGoldObstacleDistance = dist + randomInterval;
                }
                
                // 移动所有金币障碍物
                for (let i = goldObstacles.length - 1; i >= 0; i--) {
                    const goldObs = goldObstacles[i];
                    goldObs.position.z += moveDistance;
                    
                    // 移除超出范围的金币障碍物
                    if (goldObs.position.z > 30 || goldObs.userData.destroyed) {
                        if (!goldObs.userData.destroyed) {
                            scene.remove(goldObs);
                            goldObs.traverse((child) => {
                                if (child instanceof THREE.Mesh) {
                                    child.geometry.dispose();
                                }
                            });
                        }
                        goldObstacles.splice(i, 1);
                    }
                }
                
                // 检测玩家与金币障碍物的碰撞
                for (const goldObs of goldObstacles) {
                    if (goldObs.userData.destroyed) continue;
                    
                    const goldPos = goldObs.position;
                    const goldSize = goldObs.userData.size;
                    
                    const dx = Math.abs(playerSphere.position.x - goldPos.x);
                    const dz = Math.abs(playerSphere.position.z - goldPos.z);
                    const dy = Math.abs(playerSphere.position.y - (goldPos.y + goldSize.y / 2));
                    
                    const xRange = goldSize.x / 2 + sphereRadius;
                    const zRange = goldSize.z / 2 + sphereRadius;
                    const yRange = goldSize.y / 2 + sphereRadius;
                    
                    if (dx < xRange && dz < zRange && dy < yRange) {
                        // 玩家碰撞受伤，进入无敌时间
                        if (gameState.invulnerableTime <= 0) {
                            gameState.health--;
                            gameState.invulnerableTime = AIRWAY_WALL_INVULNERABLE_TIME;
                            playSound('explosion', 0.5);
                            
                            if (gameState.health <= 0) {
                                endGame();
                            }
                        }
                        // 速度损失60%（保留40%）
                        gameState.currentSpeed *= 0.6;
                        
                        // 玩家碰撞也减少障碍物血量
                        goldObs.userData.health--;
                        createExplosion(playerSphere.position.x, playerSphere.position.y, playerSphere.position.z);
                        playSound('explosion', 0.3);
                        updateGoldObstacleHealthBar(goldObs);
                        
                        if (goldObs.userData.health <= 0) {
                            // 障碍物被玩家碰撞摧毁
                            goldObs.userData.destroyed = true;
                            createExplosion(goldPos.x, goldPos.y + goldSize.y / 2, goldPos.z);
                            playSound('pickupCoin', 0.8);
                            // 创建飞行金币动画
                            createFlyingCoins(goldPos.x, goldPos.y + goldSize.y / 2, goldPos.z, GAME_CONFIG.goldObstacle.flyingCoinCount);
                            // 随机奖励积分（玩家碰撞击毁，获得部分积分）
                            const reward = Math.floor(Math.random() * (GAME_CONFIG.goldObstacle.playerRewardMax - GAME_CONFIG.goldObstacle.playerRewardMin + 1)) + GAME_CONFIG.goldObstacle.playerRewardMin;
                            gameState.score += reward;
                            scene.remove(goldObs);
                            goldObs.traverse((child) => {
                                if (child instanceof THREE.Mesh) {
                                    child.geometry.dispose();
                                }
                            });
                        }
                        break;
                    }
                }
                
                // ========== 八面体障碍物生成与移动 ==========
                // 生成八面体障碍物
                if (dist >= nextOctoberObstacleDistance) {
                    const octoberObs = createOctoberObstacle(-200);
                    octoberObstacles.push(octoberObs);
                    
                    const randomInterval = OCTOBER_OBSTACLE_INTERVAL_MIN + 
                        Math.random() * (OCTOBER_OBSTACLE_INTERVAL_MAX - OCTOBER_OBSTACLE_INTERVAL_MIN);
                    nextOctoberObstacleDistance = dist + randomInterval;
                }
                
                // 移动并更新所有八面体障碍物（含上下浮动）
                for (let i = octoberObstacles.length - 1; i >= 0; i--) {
                    const octoberObs = octoberObstacles[i];
                    octoberObs.position.z += moveDistance;
                    
                    // 更新上下浮动
                    const time = Date.now() * 0.001;
                    const floatY = Math.sin(time * OCTOBER_OBSTACLE_FLOAT_SPEED + octoberObs.userData.floatOffset) * OCTOBER_OBSTACLE_FLOAT_RANGE;
                    octoberObs.position.y = octoberObs.userData.baseY + floatY;
                    
                    // 移除超出范围的八面体障碍物
                    if (octoberObs.position.z > 30 || octoberObs.userData.destroyed) {
                        if (!octoberObs.userData.destroyed) {
                            scene.remove(octoberObs);
                            octoberObs.traverse((child) => {
                                if (child instanceof THREE.Mesh) {
                                    child.geometry.dispose();
                                }
                            });
                        }
                        octoberObstacles.splice(i, 1);
                    }
                }
                
                // 检测玩家与八面体障碍物的碰撞
                for (const octoberObs of octoberObstacles) {
                    if (octoberObs.userData.destroyed) continue;
                    
                    const octoberPos = octoberObs.position;
                    const octoberSize = octoberObs.userData.size;
                    
                    const dx = Math.abs(playerSphere.position.x - octoberPos.x);
                    const dz = Math.abs(playerSphere.position.z - octoberPos.z);
                    const dy = Math.abs(playerSphere.position.y - (octoberPos.y + octoberSize.y / 2));
                    
                    const xRange = octoberSize.x / 2 + sphereRadius;
                    const zRange = octoberSize.z / 2 + sphereRadius;
                    const yRange = octoberSize.y / 2 + sphereRadius;
                    
                    if (dx < xRange && dz < zRange && dy < yRange) {
                        // 玩家碰撞受伤，进入无敌时间
                        if (gameState.invulnerableTime <= 0) {
                            gameState.health--;
                            gameState.invulnerableTime = AIRWAY_WALL_INVULNERABLE_TIME;
                            createExplosion(playerSphere.position.x, playerSphere.position.y, playerSphere.position.z);
                            playSound('explosion', 0.5);
                            // 速度衰减
                            gameState.currentSpeed *= 0.4;
                        }
                        
                        // 障碍物减少血量
                        octoberObs.userData.health--;
                        updateOctoberObstacleHealthBar(octoberObs);
                        
                        if (octoberObs.userData.health <= 0) {
                            // 障碍物被玩家碰撞摧毁
                            octoberObs.userData.destroyed = true;
                            createExplosion(octoberPos.x, octoberPos.y + octoberSize.y / 2, octoberPos.z);
                            playSound('explosion', 0.8);
                            gameState.score += octoberObs.userData.points;
                            scene.remove(octoberObs);
                            octoberObs.traverse((child) => {
                                if (child instanceof THREE.Mesh) {
                                    child.geometry.dispose();
                                }
                            });
                        }
                        break;
                    }
                }
                
                // ========== 普通球形障碍物生成与移动 ==========
                // 生成球形障碍物
                if (dist >= nextSphereObstacleDistance) {
                    const sphereObs = createSphereObstacle(-200);
                    sphereObstacles.push(sphereObs);
                    
                    const randomInterval = SPHERE_OBSTACLE_INTERVAL_MIN + 
                        Math.random() * (SPHERE_OBSTACLE_INTERVAL_MAX - SPHERE_OBSTACLE_INTERVAL_MIN);
                    nextSphereObstacleDistance = dist + randomInterval;
                }
                
                // 移动所有球形障碍物
                for (let i = sphereObstacles.length - 1; i >= 0; i--) {
                    const sphereObs = sphereObstacles[i];
                    sphereObs.position.z += moveDistance;
                    
                    // 移除超出范围的球形障碍物
                    if (sphereObs.position.z > 30 || sphereObs.userData.destroyed) {
                        if (!sphereObs.userData.destroyed) {
                            scene.remove(sphereObs);
                            sphereObs.geometry.dispose();
                        }
                        sphereObstacles.splice(i, 1);
                    }
                }
                
                // 检测玩家与球形障碍物的碰撞
                for (const sphereObs of sphereObstacles) {
                    if (sphereObs.userData.destroyed) continue;
                    
                    const spherePos = sphereObs.position;
                    const sphereSize = sphereObs.userData.size;
                    
                    const dx = Math.abs(playerSphere.position.x - spherePos.x);
                    const dz = Math.abs(playerSphere.position.z - spherePos.z);
                    const dy = Math.abs(playerSphere.position.y - spherePos.y);
                    
                    const xRange = sphereSize.x / 2 + sphereRadius;
                    const zRange = sphereSize.z / 2 + sphereRadius;
                    const yRange = sphereSize.y / 2 + sphereRadius;
                    
                    if (dx < xRange && dz < zRange && dy < yRange) {
                        // 玩家碰撞受伤，进入无敌时间
                        if (gameState.invulnerableTime <= 0) {
                            gameState.health--;
                            gameState.invulnerableTime = AIRWAY_WALL_INVULNERABLE_TIME;
                            createExplosion(playerSphere.position.x, playerSphere.position.y, playerSphere.position.z);
                            playSound('explosion', 0.5);
                            gameState.currentSpeed *= 0.4;
                        }
                        
                        // 障碍物被摧毁
                        sphereObs.userData.destroyed = true;
                        createExplosion(spherePos.x, spherePos.y, spherePos.z);
                        playSound('explosion', 0.8);
                        gameState.score += sphereObs.userData.points;
                        scene.remove(sphereObs);
                        sphereObs.geometry.dispose();
                        break;
                    }
                }
            } else {
                // 玩家离开气流跑道时，清空所有浮空障碍物墙
                for (const wall of airwayWalls) {
                    scene.remove(wall);
                    const blocks = wall.userData.blocks || [];
                    for (const block of blocks) {
                        block.geometry.dispose();
                    }
                }
                airwayWalls.length = 0;
                nextAirwayWallDistance = 0;
                
                // 清空所有金币障碍物
                for (const goldObs of goldObstacles) {
                    scene.remove(goldObs);
                    goldObs.traverse((child) => {
                        if (child instanceof THREE.Mesh) {
                            child.geometry.dispose();
                        }
                    });
                }
                goldObstacles.length = 0;
                nextGoldObstacleDistance = 100;
                
                // 清空所有八面体障碍物
                for (const octoberObs of octoberObstacles) {
                    scene.remove(octoberObs);
                    octoberObs.traverse((child) => {
                        if (child instanceof THREE.Mesh) {
                            child.geometry.dispose();
                        }
                    });
                }
                octoberObstacles.length = 0;
                nextOctoberObstacleDistance = 80;
                
                // 清空所有普通球形障碍物
                for (const sphereObs of sphereObstacles) {
                    scene.remove(sphereObs);
                    sphereObs.geometry.dispose();
                }
                sphereObstacles.length = 0;
                nextSphereObstacleDistance = 60;
            }

            while (obstacles.length < visibleObstacles) {
                const lastObstacle = obstacles.length > 0 ? obstacles[obstacles.length - 1] : null;
                const newZ = lastObstacle ? lastObstacle.position.z - obstacleInterval : -obstacleInterval;

                // 随机决定障碍物类型
                const isTall = Math.random() < 0.3; // 30%概率生成大型障碍物
                const obstacle = isTall ? createTallObstacle() : createObstacle();
                obstacle.position.z = newZ;
                obstacle.position.x = trackPositions[Math.floor(Math.random() * 3)];
                obstacles.push(obstacle);
                scene.add(obstacle);
            }

            // ========== 金币移动 ==========
            for (let i = 0; i < coinGroups.length; i++) {
                coinGroups[i].position.z += moveDistance;

                // 金币旋转动画
                for (let j = 0; j < coinGroups[i].children.length; j++) {
                    coinGroups[i].children[j].rotation.y += deltaTime * GAME_CONFIG.coin.rotationSpeed;
                }
            }

            const firstCoinZ = coinGroups[0].position.z;
            if (firstCoinZ > coinInterval) {
                const lastCoin = coinGroups[coinGroups.length - 1];
                const newZ = lastCoin.position.z - coinInterval;

                // 移除旧金币组
                scene.remove(coinGroups[0]);
                coinGroups.shift();

                // 创建新金币组
                const newCoinGroup = createCoinGroup();
                newCoinGroup.position.z = newZ;
                coinGroups.push(newCoinGroup);
                scene.add(newCoinGroup);
            }

            while (coinGroups.length < visibleCoins) {
                const lastCoin = coinGroups.length > 0 ? coinGroups[coinGroups.length - 1] : null;
                const newZ = lastCoin ? lastCoin.position.z - coinInterval : -coinInterval;

                const newCoinGroup = createCoinGroup();
                newCoinGroup.position.z = newZ;
                coinGroups.push(newCoinGroup);
                scene.add(newCoinGroup);
            }

            // ========== 加速补给移动 ==========
            for (let i = 0; i < boostGroups.length; i++) {
                boostGroups[i].position.z += moveDistance;

                // 加速补给旋转动画
                for (let j = 0; j < boostGroups[i].children.length; j++) {
                    boostGroups[i].children[j].rotation.y += deltaTime * 2;
                }
            }

            const firstBoostZ = boostGroups[0].position.z;
            if (firstBoostZ > boostInterval) {
                const lastBoost = boostGroups[boostGroups.length - 1];
                const newZ = lastBoost.position.z - boostInterval;

                // 移除旧加速补给
                scene.remove(boostGroups[0]);
                boostGroups.shift();

                // 创建新加速补给
                const newBoostGroup = createBoostGroup();
                newBoostGroup.position.z = newZ;
                boostGroups.push(newBoostGroup);
                scene.add(newBoostGroup);
            }

            // ========== 气流跑道加速风环移动 ==========
            for (let i = 0; i < windRingGroups.length; i++) {
                windRingGroups[i].position.z += moveDistance;

                // 粒子旋转动画（绕风环中心旋转，带高度变化）
                const particles = windRingGroups[i].userData.particles;
                if (particles) {
                    const positions = particles.geometry.attributes.position.array;
                    const velocities = windRingGroups[i].userData.particleVelocities;
                    for (let j = 0; j < velocities.length; j++) {
                        velocities[j].angle += velocities[j].speed;
                        positions[j * 3] = Math.cos(velocities[j].angle) * velocities[j].radius;
                        positions[j * 3 + 1] += velocities[j].heightSpeed;
                        if (Math.abs(positions[j * 3 + 1]) > velocities[j].radius * 0.5) {
                            velocities[j].heightSpeed *= -1;
                        }
                        positions[j * 3 + 2] = Math.sin(velocities[j].angle) * velocities[j].radius;
                    }
                    particles.geometry.attributes.position.needsUpdate = true;
                }
            }

            const firstWindRingZ = windRingGroups[0] ? windRingGroups[0].position.z : 0;
            if (firstWindRingZ > windRingInterval) {
                const lastWindRing = windRingGroups[windRingGroups.length - 1];
                const newZ = lastWindRing.position.z - windRingInterval;

                scene.remove(windRingGroups[0]);
                windRingGroups.shift();

                const newWindRing = createWindRing();
                newWindRing.position.z = newZ;
                newWindRing.position.y = windRingHeight;
                windRingGroups.push(newWindRing);
                scene.add(newWindRing);
            }

            while (windRingGroups.length < visibleWindRings) {
                const lastWindRing = windRingGroups.length > 0 ? windRingGroups[windRingGroups.length - 1] : null;
                const newZ = lastWindRing ? lastWindRing.position.z - windRingInterval : -windRingInterval;

                const newWindRing = createWindRing();
                newWindRing.position.z = newZ;
                newWindRing.position.y = windRingHeight;
                windRingGroups.push(newWindRing);
                scene.add(newWindRing);
            }

            while (boostGroups.length < visibleBoosts) {
                const lastBoost = boostGroups.length > 0 ? boostGroups[boostGroups.length - 1] : null;
                const newZ = lastBoost ? lastBoost.position.z - boostInterval : -boostInterval;

                const newBoostGroup = createBoostGroup();
                newBoostGroup.position.z = newZ;
                boostGroups.push(newBoostGroup);
                scene.add(newBoostGroup);
            }

            for (let i = explosions.length - 1; i >= 0; i--) {
                const explosion = explosions[i];
                explosion.userData.life -= deltaTime * GAME_CONFIG.particles.explosionDecay;

                if (explosion.userData.life <= 0) {
                    scene.remove(explosion);
                    explosion.geometry.dispose();
                    explosion.material.dispose();
                    explosions.splice(i, 1);
                    continue;
                }

                explosion.material.opacity = explosion.userData.life;

                const positions = explosion.geometry.attributes.position.array;
                const velocities = explosion.userData.velocities;

                for (let j = 0; j < positions.length / 3; j++) {
                    const j3 = j * 3;
                    positions[j3] += velocities[j3] * deltaTime;
                    positions[j3 + 1] += velocities[j3 + 1] * deltaTime;
                    positions[j3 + 2] += velocities[j3 + 2] * deltaTime;
                    velocities[j3 + 1] -= gravity * deltaTime * 0.5;
                }

                explosion.geometry.attributes.position.needsUpdate = true;
            }

            // 更新金币碰撞粒子特效
            for (let i = coinParticles.length - 1; i >= 0; i--) {
                const particle = coinParticles[i];
                particle.userData.life -= deltaTime * GAME_CONFIG.particles.coinParticleDecay;

                if (particle.userData.life <= 0) {
                    scene.remove(particle);
                    particle.geometry.dispose();
                    particle.material.dispose();
                    coinParticles.splice(i, 1);
                    continue;
                }

                particle.material.opacity = particle.userData.life;

                const positions = particle.geometry.attributes.position.array;
                const velocities = particle.userData.velocities;

                for (let j = 0; j < positions.length / 3; j++) {
                    const j3 = j * 3;
                    positions[j3] += velocities[j3] * deltaTime;
                    positions[j3 + 1] += velocities[j3 + 1] * deltaTime;
                    positions[j3 + 2] += velocities[j3 + 2] * deltaTime;
                    velocities[j3 + 1] -= gravity * deltaTime * 0.3;
                }

                particle.geometry.attributes.position.needsUpdate = true;
            }

            // 更新金币发光粒子（未碰撞时）
            updateCoinGlow();

            // 移除过期的发光粒子
            for (let i = coinGlowParticles.length - 1; i >= 0; i--) {
                const particle = coinGlowParticles[i];
                particle.userData.life -= deltaTime * GAME_CONFIG.particles.coinGlowDecay;

                if (particle.userData.life <= 0) {
                    scene.remove(particle);
                    particle.geometry.dispose();
                    particle.material.dispose();
                    coinGlowParticles.splice(i, 1);
                    continue;
                }

                particle.material.opacity = particle.userData.life;
            }

            stars.position.z += moveDistance * 0.3;
            if (stars.position.z > 50) {
                stars.position.z = -50;
            }

            playerLight.position.x = gameState.currentX;
            playerLight.position.z = playerSphere.position.z - 2;
            playerLight.position.y = playerSphere.position.y + 1;

            // 更新弹性效果
            if (gameState.bounceDeform.active) {
                gameState.bounceDeform.time += deltaTime;
                const progress = gameState.bounceDeform.time / gameState.bounceDeform.duration;
                
                if (progress >= 1) {
                    gameState.bounceDeform.active = false;
                    playerSphere.scale.set(1, 1, 1);
                } else {
                    const deform = Math.sin(progress * Math.PI) * gameState.bounceDeform.magnitude;
                    const dir = gameState.bounceDeform.direction;
                    
                    const sx = 1 + deform * (1 - Math.abs(dir.x) * 0.5);
                    const sy = 1 + deform * (1 - Math.abs(dir.y) * 0.5);
                    const sz = 1 + deform * (1 - Math.abs(dir.z) * 0.5);
                    
                    playerSphere.scale.set(sx, sy, sz);
                }
            }

            camera.position.x = gameState.currentX;
            // 摄像机跟随玩家高度
            camera.position.y = playerSphere.position.y + 3 + Math.sin(currentTime * 0.002) * 0.1;
            camera.lookAt(gameState.currentX, playerSphere.position.y + 0.5, -15);

            // 显示加速状态
            let speedText = `速度: ${gameState.currentSpeed.toFixed(1)}格/秒 (基础: ${gameState.baseSpeed.toFixed(1)})`;
            if (gameState.boostTime > 0) {
                speedText += ` [加速: ${gameState.boostTime.toFixed(1)}秒]`;
            }
            if (gameState.airwayBoostTime > 0) {
                speedText += ` [风环加速: ${gameState.airwayBoostTime.toFixed(1)}秒]`;
            }
            // HUD 数据经 ui.js 绘制（保持原更新时机与文本语义）
            ui.setSpeedText(speedText);
            ui.setDistanceText(`距离: ${Math.floor(gameState.distance)}米`);
            ui.setScoreText(`积分: ${gameState.score}`);

            // 更新生命值显示（确保生命值不为负数）；红心由 ui.js 用 canvas 绘制替代 emoji
            const displayHealth = Math.max(0, gameState.health);
            ui.setHealth(displayHealth, gameState.maxHealth, gameState.invulnerableTime);
        }

        function animate(currentTime) {
            requestAnimationFrame(animate);

            // 场景动效时间推进（星闪/银河云絮全部在着色器内完成）
            const sceneTime = currentTime / 1000;
            if (starfieldDome.material.uniforms) starfieldDome.material.uniforms.uTime.value = sceneTime;
            if (stars.material.uniforms) stars.material.uniforms.uTime.value = sceneTime;

            updateGame(currentTime);

            // 图鉴状态渲染图鉴场景，否则渲染游戏场景；最后叠加 canvas UI 覆盖层
            // 注意：不传 rAF 时间戳（与 Date.now() 时基不同），UI 层内部统一用 Date.now()
            if (gallery.isActive()) {
                gallery.renderFrame(renderer);
            } else {
                renderer.render(scene, camera);
            }
            ui.renderFrame(renderer);
        }

        // 初始化游戏
        async function initGame() {
            hideGameUI();
            // 音效加载和进度条动画并行执行，不阻塞
            loadSounds().catch(console.error);
            // 立即开始进度条动画
            simulateLoading();
            // 启动游戏循环
            requestAnimationFrame(animate);
        }

        // 启动游戏
        initGame();
