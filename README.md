# Meowventure

**猫猫大冒险 · 今晚吃罐头**

小橘猫闻到了罐头的味道。你可以踩着沙发一路跳到餐车上，也可以先把杯子推下去，看看扫地机器人会把它送到哪里。

计划开发一款面向手机横屏和桌面浏览器的 2D 横版闯关游戏。每关约 1～3 分钟。找到罐头就能过关，收齐鱼干和完成捣蛋任务各多得一颗星。

## 开发入口

先读 [任务清单](docs/TASKS.md)，按依赖顺序选一项。当前基线是项目文档，尚无可运行版本。首个开发任务为 M01。

- [游戏设计](docs/GDD.md) 包括操作、首关路线和四个后续关卡
- [技术架构](docs/ARCHITECTURE.md) 说明模块边界、输入和存档
- [美术规范](docs/ART_STYLE.md) 定义角色、交互提示和资源格式
- [版本计划](docs/ROADMAP.md) 列出各阶段的试玩目标
- [协作规则](AGENTS.md) 约定云端开发和验收流程

## 云端开发

在 Codex Cloud 的 Meowventure 环境中，从最新 main 创建任务分支。首次搭建使用 Node.js 22.12+ 和 npm，提交 package-lock.json。完成 M01 后，以下命令应在仓库根目录可用。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 按锁文件安装依赖 |
| `npm run dev` | 启动 Vite |
| `npm run typecheck` | 检查类型 |
| `npm test` | 单次运行 Vitest |
| `npm run build` | 输出静态站点到 dist/ |

M02 将增加 `npm run test:e2e`。计划通过 Cloudflare Pages 部署分支预览，生产分支为 main。移动端浏览器模拟测试之外，发布前还需用 iPhone Safari 真机验证多点触控。
