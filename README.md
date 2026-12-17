# Meowventure

**猫猫大冒险 · 今晚吃罐头**

小橘猫闻到了罐头的味道。你可以踩着沙发一路跳到餐车上，也可以先把杯子推下去，看看扫地机器人会把它送到哪里。

计划开发一款面向手机横屏和桌面浏览器的 2D 横版闯关游戏。每关约 1～3 分钟。找到罐头就能过关，收齐鱼干和完成捣蛋任务各多得一颗星。

## 开发入口

先读 [任务清单](docs/TASKS.md)，按依赖顺序选一项。当前版本为 0.2 移动与跳跃练习。

点「开始冒险」，按住向右，依次跳上脚凳、矮柜和沙发。每登上一层会点亮一枚爪印。落地前可以稍早按下一次跳跃，长按不会连续起跳。点「重试」回到起点，左上角小屋返回首页。

| 输入 | 移动 | 跳跃 |
| --- | --- | --- |
| 桌面 | A / D 或 ← / → | 空格 |
| 手机横屏 | 左下角按住方向键 | 另一根手指点右下角跳跃键 |

手机横过来仍看到「请横屏游玩」时，点「手动横屏」，把手机顶部朝左即可试玩。点「恢复自动旋转」可退出手动模式。客厅在竖屏提示出现时暂停，横屏后点「继续游戏」。

- [游戏设计](docs/GDD.md) 包括操作、首关路线和四个后续关卡
- [技术架构](docs/ARCHITECTURE.md) 说明模块边界、输入和存档
- [美术规范](docs/ART_STYLE.md) 定义角色、交互提示和资源格式
- [版本计划](docs/ROADMAP.md) 列出各阶段的试玩目标
- [协作规则](AGENTS.md) 约定云端开发和验收流程

## 云端开发

在 Codex Cloud 的 Meowventure 环境中，从最新 main 创建任务分支。推荐使用 Node.js 22.12+ 的 22.x 或 24.x LTS 和 npm。在仓库根目录执行以下命令。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 按锁文件安装依赖 |
| `npm run dev` | 启动 Vite |
| `npm run typecheck` | 检查类型 |
| `npm test` | 单次运行 Vitest |
| `npm run build` | 输出静态站点到 dist/ |
| `npm run preview` | 启动已构建的静态站点 |
| `npm run test:e2e` | 自动启动 Vite 并运行 Chromium 桌面和触控模拟 |

## 静态构建与验收

1. 依次执行 `npm ci`、`npm run typecheck`、`npm test`、`npm run build`。构建时会校验关卡。新版玩法参数在 `src/config/` 中，素材及授权见[资源清单](public/assets/README.md)。
2. 用 `npm run preview` 预览 `dist/`，在终端显示的 HTTP 地址打开页面。托管时设置构建命令为 `npm run build`，输出目录为 `dist`。保留整个目录结构，可在带尾斜杠的子路径提供服务，无需后端或 CDN。
3. 首次自动验收先执行 `npx playwright install --with-deps chromium`。已有兼容的 Chromium 时也可用环境变量 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指向可执行文件。停止手动预览后再运行 `E2E_PREVIEW=1 npm run test:e2e`，测试服务独占 4173 端口。不设置 `E2E_PREVIEW` 时使用开发服务器，请先停止同项目的 Vite 开发实例。
4. 查看 `test-results/` 中桌面 1280×720 和手机横屏 844×390 的首页、地面和三级平台截图。PR 检查会运行静态版验收，并将截图与失败跟踪作为 `browser-results` 保存 7 天。手机采用 Chromium 模拟，真机 Safari 与 Android Chrome 待发布前验证。
