# 技术架构

目标为纯静态站点。Vite 构建 TypeScript 和 Phaser 3，Arcade Physics 负责碰撞。第一版使用矩形碰撞体切换实现猫饼，避免软体模拟影响跳跃手感。以下目录和命令为开发计划。

## 模块边界

| 路径 | 职责 |
| --- | --- |
| src/main.ts | 创建游戏实例，配置缩放与物理 |
| src/scenes/ | 加载、首页、关卡、结算，负责创建和销毁场景资源 |
| src/entities/ | 猫、杯子、机器人等对象的动画和碰撞体 |
| src/systems/ | 输入合并、机关事件、得分、存档 |
| src/levels/ | 每关布局数据和唯一对象 ID |
| src/config/ | 移动、跳跃、冷却、声音等可调参数 |
| public/assets/ | 按角色、背景、道具、UI、音频分目录 |
| tests/ | 纯逻辑单测与浏览器用例 |

## 场景与状态

加载完成进入首页，选择关卡后创建一次新的 RunState。关卡读取 LevelDefinition，生成平台、收集物、触发器与终点。暂停在当前场景内处理。结算先锁定 finished，再保存一次并显示成绩。重开销毁旧场景的输入、计时器和碰撞监听。

- LevelDefinition 包含 id、worldBounds、spawn、platforms、checkpoints、fish、props、prankId、goal。构建前检查 ID 唯一、位置在边界内、出生点可站立。
- RunState 包含 checkpoint、collectedIds、prankDone、elapsedMs、finished。鱼干用 Set 去重。得分函数只读状态和关卡鱼干总数，返回 1～3 星。
- 存档键 meowventure.save.v1。每关记录 bestStars 与 bestTimeMs。解析失败、版本不兼容或浏览器禁用存储时回退内存，不阻断游戏。

## 操作与画面

逻辑画布 1280×720，等比适配并居中。摄像机跟随角色，限制在关卡边界内。HUD 固定于可视区，触控避开安全区。竖屏提示旋转并暂停。背景失焦时清空输入，返回后手动继续。

每帧合并键盘与各 pointerId 的动作。左右同时按下时停止水平移动。跳跃和出拳仅响应按下边沿。释放或取消单个触点不清除其他触点。猫饼切换保持脚底坐标，恢复前检查站立矩形是否与实体重叠。

初始调参建议为水平速度 300 px/s、重力 1600 px/s²、起跳速度 640 px/s、离台宽限 90 ms、提前输入 120 ms。理论跳高约 128 px，同高最远约 240 px。首关必经台阶高度先控制在 90 px 内，结合实际高差试玩校准水平间距。

## 测试与交付

Vitest 覆盖收集去重、得分、存档降级和状态切换。Playwright 启动 Vite，等待游戏就绪，使用真实键盘及触摸事件操作，检查页面错误、角色位置变化和结算状态。不要只断言 canvas 存在。模拟视口为 1280×720 和 844×390。

计划在 PR 上执行 npm ci、类型检查、单测、构建和 Chromium 冒烟测试。静态托管构建命令为 npm run build，产物为 dist/。先验证预览地址中的资源、刷新和移动端输入，再决定是否合并。
