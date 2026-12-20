# 开发任务

0.8.0「我的犯罪生涯」已完成云端浏览器验收，下一项为 M11 真机与发布验收。每项完成后记录对应 PR 或提交及实际验证结果。关卡细节见 [GDD](GDD.md)。

## 首个云端任务

- [x] **M01 项目骨架**。保留现有文件，在根目录添加 Vite、TypeScript strict、Phaser 3、Vitest 和 npm 锁文件。制作带有原创橘猫图形和开始按钮的首页，进入有地面和脚凳的测试场景。提供 dev、typecheck、test、build 脚本。新增至少一条有效的关卡配置校验单测。全新安装后执行 npm ci、npm run typecheck、npm test、npm run build，记录结果。暂不开发完整关卡。
- [x] **M02 浏览器与 CI**。依赖 M01。增加 Playwright、test:e2e 和 PR 检查。用桌面点击和手机触控分别进入场景，保存两种截图，遇到资源加载或脚本错误时失败。提供静态预览构建说明。

## 首关可玩版本

- [x] **M03 移动与跳跃**。依赖 M02。实现双端操作、离台宽限和提前输入。连续跳过三级平台，测试按住方向同时跳跃、单指释放和切后台无粘键。
- [x] **M04 猫猫拳**。依赖 M03。杯子只响应近距离朝向正确的一次出拳。落空后 2 秒复位，命中只计一次，重开可再次触发。
- [x] **M05 猫饼**。依赖 M03。站立无法进入沙发底，变扁能通过。中途松开不顶穿沙发，离开后恢复，左右方向均验证。
- [x] **M06 客厅组合**。依赖 M04、M05。实现三屏关卡、5 条鱼干、地毯检查点和终点。验证直达路线、绕行收集和折返，掉落后鱼干不重复。
- [x] **M07 结算和回归**。依赖 M06。验证只拿罐头为一星、仅完成任一附加目标为二星、两项全满为三星。暂停不计时，重开清空本局，连续重试三次无重复监听。记录浏览器版本和两种尺寸截图。

## 后续版本

- [x] **M08 视听**。依赖 M07。按美术规范替换素材，首个用户手势后启动音频，加入静音和减弱动效选项。
- [x] **M09 关卡扩展**。依赖 M08。依次交付厨房、阳台、花园、便利店。每关独立 PR，附普通与三星两条验收路线。
  - [x] 厨房滑滑梯。普通和三星路线均通过桌面键盘与横屏触控模拟验收。
  - [x] 阳台晾猫日。普通和三星路线均通过桌面键盘与横屏触控模拟验收。
  - [x] 纸箱花园。普通和三星路线均通过桌面键盘与横屏触控模拟验收。
  - [x] 夜间便利店。普通、三星路线和故事结尾均通过桌面键盘与横屏触控模拟验收。
- [x] **M10 存档与选关**。依赖 M07。存档刷新后可恢复，二星记录不会覆盖三星。验证损坏数据和禁用存储。
- [ ] **M11 发布验收**。依赖 M09、M10。验证 iPhone Safari、Android Chrome、桌面浏览器的触摸、旋转、音频与刷新。记录预览地址、已知问题及上个可回退版本，提交发布决定供确认。

## 0.1 云端验收记录

- M01（`1ad95ae`）在 Node.js 24.22.3、npm 11.19.1 下执行 `npm ci`、`npm run typecheck`、`npm test`、`npm run build`，均成功。9 条关卡校验用例通过。Vite 提示含 Phaser 的 JS 分块约 1.20 MB，gzip 后约 320 KB。
- M02（`103fa37`）用云端 Chromium 156.0.8078.79 执行 `E2E_PREVIEW=1 npm run test:e2e`，静态构建 4/4 通过。桌面 1280×720、触控模拟 844×390 各输出首页、地面、脚凳三张截图。覆盖切换落点、取消按压、重新进入、刷新、失焦或旋转后手动继续，未发现脚本、资源或控制台错误。未测试真机。复现步骤见 [README](../README.md#静态构建与验收)。

## 0.2 云端验收记录

- M03（`22f0ddc`）使用 Node.js 24.22.3 和 Chromium 156.0.8078.79。执行 `npm ci`、`npm run typecheck`、`npm test`、`npm run build` 和 `E2E_PREVIEW=1 npm run test:e2e`。19/19 条单测、8/8 条静态预览浏览器用例通过。Vite 仍提示含 Phaser 的分块较大，gzip 后约 322 KB。
- 桌面 1280×720 和手机横屏模拟 844×390 均按住向右，依次跳上脚凳、矮柜和沙发。覆盖单指释放、触点取消、提前输入、离台宽限、重试、竖屏暂停、失焦与模拟后台清空。另在云端 Chromium 切换标签页验证了暂停和恢复后原地跳。正常流程无脚本、资源或控制台错误。真机多指与切后台仍待验证。
- [PR #3](https://github.com/Whitekwong/Meowventure/pull/3) 的 [GitHub Actions 检查](https://github.com/Whitekwong/Meowventure/actions/runs/50004457901) 已通过。真机复测时，请使用 PR 的 Cloudflare Pages 预览，按住向右，另一指分三次轻点跳跃。中途切出浏览器再返回，点「继续游戏」后先不碰方向键，确认橘猫原地停留，再向左折返并重试。

## 0.5 客厅云端验收记录

- M04–M07（`9a57083`）在 Node.js 24.22.3、npm 11.19.1 和 Chromium 156.0.8078.79 下执行 `npm ci`、`npm run typecheck`、`npm test`、`npm run build`、`E2E_PREVIEW=1 npm run test:e2e`，使用系统 Chromium。34/34 条单测与 14/14 条浏览器用例通过。全新目录按锁文件离线安装后构建产物一致。Vite 提示含 Phaser 的 JS 文件较大，gzip 后约 326 KB。
- M04 验证距离、方向、单次按压、落空两秒复位、命中锁定及重开。M05 验证左右双向穿越、低顶下松手、离开自动站立，猫饼不能跳跃和出拳。
- M06 直达终点和折返均通过。取齐五条鱼干、让机器人接杯、踩水回地毯后重新经过茶几，收集与捣蛋状态保持。另用键盘从脚凳走下钻入沙发底，拍杯落空后再次命中，从右边小凳跳回茶几。
- M07 桌面 1280×720 与横屏触控模拟 844×390 均实测一星和三星。二星分别覆盖桌面只捣蛋、手机只全收集。验证暂停冻结计时、失焦与旋转清空输入、连续三次重试和刷新保留纪录。脚本、控制台和资源检查无错误。测试截图在 `test-results/` 各用例目录的 `floor.png`、`pillow.png`、`flat.png`、`table.png`、`dinner.png` 和各星级结算图中。
- 试玩步骤见 [README](../README.md)。自动路线熟悉起跳点，直达约 12 秒，含折返和一次踩水的三星约 32 秒。新玩家的 60～90 秒目标时长和真机操作仍待实测。

## 选猫与起名验收记录

- `06ede58` 在 Node.js 24.22.3、npm 11.19.1 和 Chromium 156.0.8078.79 下按锁文件安装依赖，执行 `npm run typecheck`、`npm test`、`npm run build` 和 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e`。40/40 条单测和 16/16 条浏览器用例通过。控制台、脚本和资源检查无错误。Vite 提示含 Phaser 的分块较大，gzip 后约 326 KB。
- 在桌面 1280×720 和手机横屏模拟 844×390 给不同猫猫起名，切换头像后刷新，进入关卡、重试并返回首页，确认保留各自名字。清空后使用默认称呼。用布偶猫「小汤圆」完成二星路线并确认结算和纪录。截图见测试产物中的 `cats.png`、`siamese.png`、`british.png` 和 `two-stars.png`。
- 另在 568×320 模拟浏览器中禁用存储，用方向键选猫，模拟拼音组合输入「小笼包」，进入客厅后返回，确认本页仍保留名字。真机软键盘和触摸待验证。

- `fdf9e14` 增加第五只猫，首次进入默认选中加菲猫。执行 `npm run typecheck`、`npm test`、`npm run build` 和 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e`。41/41 条单测、16/16 条浏览器用例通过，无脚本、控制台和资源错误。桌面 1280×720 和横屏模拟 844×390 的 `home.png`、`floor.png` 可核对默认头像与角色。另在 568×320 模拟触控逐个切换五只猫，验证加菲猫起名后刷新和进入客厅、旧橘猫存档保留、损坏存档回退。未测试真机。

## 0.6.1 厨房云端验收记录

- M08（`71bc7e0`）替换安全旗、警示牌与挥爪插画。Chromium 验证开始操作前没有音符，开始后发声，静音后跳跃不触发音符，解除静音后恢复。验证系统减弱动效偏好及暂停菜单切换。未实测真机扬声器。
- M09 厨房（`877f52a`，测试修订 `1e83fda`）在 Node.js 24.22.3、npm 11.19.1 和系统 Chromium 156.0.8078.79 下执行 `npm ci --no-audit`、`npm run typecheck`、`npm test`、`npm run build` 和 `E2E_PREVIEW=1 npm run test:e2e -- --workers=2`。38/38 条单测及 20/20 条静态预览浏览器用例通过。Vite 提示含 Phaser 的分块较大（gzip 约 328 KB）。无页面脚本、控制台或资源错误。
- 已验证从客厅结算进入厨房、旧存档解锁、两关纪录互不覆盖、单指松开、按住方向同时跳跃、失焦、旋转、暂停和重试。桌面 1280×720、触控模拟 844×390 均验证落水、随餐盘移动、暂停冻结、面粉印爪和被水流冲回地毯后保留收集与捣蛋结果。
- [试玩步骤](../README.md#试玩第二关--厨房滑滑梯)。普通路线两端均为 4/5 鱼干、未捣蛋、一星，约 16 秒。三星路线两端均为 5/5 鱼干、面粉小画家、三星，含一次冲水回档约 28 秒。自动路线已知起跳点。真机和新玩家体验待验证。
- 截图位于 `test-results/` 各厨房用例中的 `plates.png`、`flour.png`、`stamp.png`、`warning.png`、`stream.png`、`kitchen-one.png` 和 `kitchen-three.png`。首次测试因截图延迟错过水流和高处鱼干，调整输入与截图顺序后完整复跑通过。

## 0.6.2 阳台云端验收记录

- [PR #7](https://github.com/Whitekwong/Meowventure/pull/7) 整合选猫与厨房（`72280e7`），新增阳台（`a920a61`）。[试玩第三关](https://codex-balcony-level-three.paws-and-chaos.pages.dev/?level=3) 可直接显示第三关按钮。普通与三星路线见 [README](../README.md#试玩第三关--阳台晾猫日)。
- Node.js 24.22.3、npm 11.19.1、Chromium 156.0.8078.79。使用工作区 npm 缓存执行 `npm ci --no-audit`，再运行 `npm run typecheck`、`npm test` 和 `npm run build`。类型检查和构建成功，50/50 条单测通过。Vite 仍提示 Phaser 所在分块偏大，gzip 后约 332 KB。
- 初测发现两架分开时提示起跳过晚。调整为同时判断衣架高度差和移动方向。执行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2`，全量 25/26 通过，阳台 4/4 通过。厨房触控三星用例松开方向时餐盘移过鱼干，修正测试为松开后再次检查对齐（`9af6d33`）。
- 修正后复跑手动横屏、厨房三星和阳台全部路线（追加 `--grep "面粉爪印|手动横屏|阳台晾猫日"`），8/8 通过。未发现脚本、资源加载或控制台错误。
- 桌面 1280×720、模拟触控 844×390 均从厨房进入阳台，另用试玩入口完成一星和三星。验证暂停、同时移动和跳跃、松开方向、反向出拳、踩水回地毯保留四条鱼干和三只袜子、重开清空。另用 320×568 模拟手动横屏，检查解锁全部关卡时按钮不重叠、切换布偶猫、改名、失焦和重试。
- 阳台截图见测试产物中的 `balcony.png`、`lifts.png`、`socks.png`、`pot.png`、`window.png`、`balcony-one.png` 和 `balcony-three.png`。Cloudflare 报告部署成功。运行环境代理拒绝连接预览域名，未直接验证外网页面，未测试真机。

## 0.6.3 花园云端验收记录

- M09 第四关（`f604162`）增加四只纸箱、两段巡视、毛线球追逐、地毯和野餐桌。阳台通关可进入花园，单独试玩用 `?level=4`。普通和三星路线见 [README](../README.md#试玩第四关--纸箱花园)。
- Node.js 24.22.3、npm 11.19.1 和 Chromium 156.0.8078.79。使用工作区 npm 缓存运行 `npm ci --no-audit`、`npm run typecheck`、`npm test` 和 `npm run build`。类型检查、54/54 条单测和静态构建通过。Vite 提示含 Phaser 的分块较大，gzip 后约 335 KB。
- 初测时触控松手容易越过毛线球旁的安全区，已将安全距离从 60 px 增至 120 px。修正自动路线中超出可达范围的树桩起跳点，并在初始截图后等待新的睡眠信号。
- 另用 320×568 触屏模拟手动横屏。全部关卡解锁时按钮不重叠。选择布偶猫、改名、重试、恢复旋转、横屏继续和退出再进均通过。未验证真机。
- 最终执行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off`。静态预览 32/32 通过，未发现页面脚本、控制台或资源错误。桌面 1280×720 和触控模拟 844×390 都从阳台结算进入花园，也从试玩入口独立完成一星和三星。验证被发现回起点、躲藏中失焦再继续、追球时暂停、踩水回地毯保留四条鱼干和爪印、重试清空和分关存档。
- 截图保存在 `test-results/` 各花园用例目录的 `garden.png`、`box.png`、`yarn.png`、`chase.png`、`garden-one.png` 和 `garden-three.png`。

## 0.7.0 便利店云端验收记录

- M09 第五关（`c75f049`）加入货架、低通道、感应门、收银机和故事结尾。单独试玩用 `?level=5`。普通和三星路线见 [README](../README.md#试玩第五关--夜间便利店)。
- Node.js 24.22.3、npm 11.19.1、Chromium 156.0.8078.79。使用工作区缓存运行 `npm ci --no-audit`，执行 `npm run typecheck`、`npm test` 和 `npm run build`。类型检查、59/59 条单测和静态构建通过。Vite 提示含 Phaser 的分块较大，gzip 后约 337 KB。
- 执行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off --grep 夜间便利店` 验证普通和三星路线，4/4 通过。调整小屏选关布局后以 `--grep 五关解锁` 验证 320×568 手动横屏选关和按钮互不遮挡，2/2 通过。
- 桌面 1280×720、横屏触控模拟 844×390 均在货架下松开猫饼，出通道后恢复站立，在感应门前变扁再站起开门。普通路线 4/5 鱼干、一星，使用减弱动效。三星路线 5/5 鱼干、尾巴收银员，扫描中失焦暂停，恢复后拿到小票，踩水回地毯保留进度。验证结尾、查看成绩、重开清空与独立存档。未发现脚本、控制台或资源错误。真机体验待验证。
- 截图保存在 `test-results/` 各便利店用例下的 `store.png`、`door.png`、`register.png`、`receipt.png`、`ending.png`、`store-one.png`、`store-three.png` 和 `all-levels.png`。
- [PR #9](https://github.com/Whitekwong/Meowventure/pull/9) 的[第五关试玩](https://codex-store-level-five.paws-and-chaos.pages.dev/?level=5)由 Cloudflare Pages 部署。代理对该域名返回 CONNECT 403，外网页面未直接验证。
- 去掉上述命令的 `--grep` 后运行五关回归，37/38 通过。第五关 6/6 通过，花园普通路线在两端均成功进入便利店。花园触控三星回档后跑到树桩的 1240 px 长路超过单次 5 秒等待。在第四条鱼干处增加进度检查，验证折返不重复计数。未更改游戏逻辑。重新执行 `npm run typecheck` 和追加 `--grep 拍球追一圈三星` 的回归命令，类型检查及桌面和触控两项复测均通过。

## 0.7.1 P0 小细节与猫猫犯罪记录验收记录

- 合并最新 `main`（`910ac87`，含场景配乐、触屏防误放大与渐进难度提示）后，在 Node.js 24.19.0、npm 11.17.0 与本地 Playwright Chromium 159.0.8154.6 下执行 `npm run typecheck`、`npm test`（12 个文件共 81/81 条单测通过）、`npm run build`（主分块约 1,265.66 kB，gzip 后约 344.21 kB），以及 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=... npm run test:e2e -- --workers=2 --trace off`（全量 44/44 条静态预览浏览器用例通过，桌面 1280×720 与手机横屏 844×390/320×568 均通过，零脚本/控制台/资源错误）。
- 覆盖「猫猫犯罪记录」结算档案（真实损失、血压、失误数、心情、案情备注与分级印章）、静止 6 秒舔毛及任意输入打断、落水回档落地尴尬张望（仅视觉翻转不改逻辑朝向）、每条鱼干视觉微胖（不改变碰撞与跳高）及失误 3/5 次右上角背景层围观猫（排除主角防撞脸）。截图见 `test-results/` 对应目录中的 `groom.png`、`embarrassed.png`、`visitors.png`、`one-star.png` 和 `three-stars.png`。真机体感与扬声器仍待验证。

## 好友挑战第一版

- 五关均支持按本局星数和用时发起链接挑战、接受邀请、比较成绩、重试和回邀。挑战不写入普通冒险成绩。试玩步骤见 [README](../README.md#好友挑战)。
- Node.js 24.22.3、Chromium 156.0.8078.79。执行 `npm ci --no-audit`、`npm run typecheck`、`npm test` 和 `npm run build`。100/100 条单测通过，类型检查和构建成功，Vite 仍提示 Phaser 所在分块较大。
- 首轮执行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off --grep 好友挑战`，桌面 1280×720 与横屏触控模拟 844×390 共 4/4 通过，检查了无效邀请、第五关直达、重试、对比、回邀、手动复制和存档隔离。截图见测试产物中对应目录的 `invite.png`、`duel.png` 和 `share.png`。真机和原生分享面板待验证。

## 好友挑战 V2

- 在第一版（PR #15）基础上增加首页挑战中心、五关连续挑战、逐关与全程对比、历史与胜率、头像昵称及匿名分享、中途续赛和历史再战。操作见 [README](../README.md#好友挑战-v2)。
- 执行 `npm run typecheck`、`npm test`、`npm run build`，109/109 条单测、类型检查和构建通过。Vite 仍提示主分块偏大。
- 执行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off` 并按用例名分组验证。首测发现共享弹层内部仍被隐藏、手动横屏同时展示续赛和历史时按钮溢出。修正后桌面及横屏触控模拟均已复测分享与小屏翻页。五关赛验证第一关到第二关的计时与刷新续赛，另用前四关成绩夹具从第五关起点实玩至完赛，检查对比、分享、历史和复仇。截图见 `cup-invite.png`、`cup-stage.png`、`cup-result.png`、`cup-history.png`、`cup-share.png`、`center-small.png`。系统分享使用模拟接口，未验证真机。
- [PR #16](https://github.com/Whitekwong/Meowventure/pull/16) 的 `c5a8020` 在 GitHub Actions 通过。本地 Chromium 156.0.8078.79 全量首跑 53/54，手机续赛刷新打断首页音乐请求，触发 `home.m4a net::ERR_ABORTED`。测试改为等待音乐资源完成再跳转，保留请求失败检查。复跑类型检查与追加 `--grep '跨刷新续赛|五关全能赛完赛|挑战中心'` 的测试，6/6 通过。
- 另用临时 Playwright 脚本串联五关普通路线，从好友邀请连续玩至第五关，全程不注入存档。桌面 5 星、01:31.767、2 次失误，回邀包含五关成绩，历史记为一场一胜，普通存档为空。

## 0.8.0 我的犯罪生涯 · M10

- `2c4f508` 在 Node.js 24.22.3、npm 11.19.1 和 Chromium 156.0.8078.79 上使用工作区缓存执行 `npm ci --no-audit` 和离线重装、`npm run typecheck`、`npm test`、`npm run build`。114/114 条单测通过，类型检查和构建成功。Vite 仍提示 Phaser 主分块较大，gzip 后约 350 KB。
- `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off` 首轮 63/64。手机模拟客厅三星路线停在杯子右侧，等待亮灯超时。相同构建追加 `--project mobile --grep '双向钻沙发'` 单独复跑 1/1 通过。未发现脚本、控制台或资源错误。
- 首页打开档案，通关客厅后刷新，确认二星纪录和厨房入口仍在。损坏存档逐关恢复，禁用存储时仍能通关并进入厨房，刷新后清空临时成绩。单测覆盖二星不覆盖三星、读失败和版本不兼容时保护原档、写入恢复后跨关补存。
- 桌面 1280×720 和模拟横屏 844×390 均输出 `career.png`。320×568 手动横屏输出 `career-rotated.png`，确认五关和返回按钮均可见。未验证 iPhone Safari 或 Android Chrome 真机。
