# 开发任务

第一幕为原五关。第二幕五关已接入，第十关「屋顶上的猫」收尾。下一项为 M23 第二幕收藏。小屋仍待 M14 家具兑换与摆放，M11 仍为发布验收编号。玩法与奖励见[版本计划](ROADMAP.md)，现有关卡见[游戏设计](GDD.md)。每项完成后记录对应 PR 或提交及实际验证结果。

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

### 0.8 我的犯罪生涯

- [x] **M10 存档与冒险地图**。依赖 M07、M09。先迁移普通冒险存档，再把现有选关入口接入五关地图。
  - [x] 读取 `meowventure.save.v1`，保留解锁进度、各关最高星数和独立最快用时。新结算分别记录是否曾集齐鱼干、是否曾完成捣蛋。旧二星缺少明细时只标「待补录」，旧三星保留两项完成状态。验证损坏数据、禁用存储及写入失败时仍能在本页继续。
  - [x] 桌面和手机横屏可查看五关、总星数、各关纪录、未解锁条件和重玩线索。验证快速开局、按顺序解锁、从地图重玩和结算返回，保留好友邀请及续赛入口。
  - [x] 依次完成仅全收集、仅捣蛋、同局两项、再一次更快的二星。每次刷新后最高星依次为 2、2、3、3，最快用时独立更新。好友挑战不得改写以上进度。
- [x] **M12 犯罪档案馆**。依赖 M10。普通冒险首次完成某关捣蛋并通关时收藏该局结算卡。验证空位线索、回关入口、重复通关不覆盖首张卡、换猫改名后旧卡不变。旧三星保留成就依据，缺失卡片可重玩补录。
- [x] **M13 六个隐藏成就**。依赖 M12。按[版本计划](ROADMAP.md)验证每项达成与未达成的边界，覆盖暂停、回安全点、重试、重复结算和刷新。核对花园踩水与被狗发现的区别。好友挑战不新增卡片、计数或成就。

### 0.9 猫猫的家

- [x] **M14-A 鱼干与回家短剧**。五关普通冒险按本局收集数入账一次，展示回家短剧、鱼干入罐、点星和盖章。验证提前跳过、自动结束、重试、减弱动效、挑战隔离与旧存档。
- [x] **M15-A 纪念品解锁**。五关首次三星解锁对应纪念品，集齐 15 星解锁黄金小鱼干项圈。旧三星直接计入，重复通关不重复解锁。
- [ ] **M14 家具兑换与摆放**。依赖 M14-A。支持兑换、摆放、收起家具。验证余额不足、重复点击、重试与挑战不会误扣或重复发放，刷新后余额和布局一致，关卡星数不变。
- [ ] **M15 纪念品摆放与互动**。依赖 M14、M15-A。按奖励表逐一验证五关三星和总计 15 星，覆盖旧存档补发与重复通关。切换猫猫后能看到同一套摆设，猫咪能与家具互动，拍落的物品可复位。可从家里直接返回冒险。

### 1.0 发布候选

- [ ] **M11 发布验收**。依赖 M09、M10、M12–M15。用 iPhone Safari、Android Chrome 和桌面浏览器验证连续跳跃、落地反馈、多指按放、旋转、切后台、音量和刷新恢复。复测旧存档升级、五关通关、档案、小屋、好友挑战与续赛。记录设备、性能、预览地址、已知问题及可回退版本，提交发布决定供确认。

### 1.1 捣蛋升级

- [ ] **M16 客厅互动**。依赖 M11。实现花瓶、机器人与纸箱的连锁反应和猫咪动作。验证触发、暂停、重试复位、减弱动效，以及原有接杯时机和挑战用时规则。
- [ ] **M17 隐藏探索**。依赖 M16。在客厅验证秘密房间可发现、可折返，支路不阻挡原普通与三星路线。记录首次试玩者如何找到入口，再决定其余四关的扩展顺序。

### 1.2 第二幕 · 猫猫出逃记

- [x] **M18 快递大逃亡**。按试玩优先顺序独立于客厅改造推进。交付第二幕地图和故事入口、七屏仓库、抓网与蹬墙、扫描门、上下层、连锁退件、猫薄荷仓、两处安全点和金爪。键盘、触控分别跑通普通与三星路线，验证独立纪录、失焦、重试、原结局、15 星奖励与五关赛。
- [x] **M18 正式关卡与通关动画**。保留原通关记录，播放快递车短剧，三星盖退件章。验证停表、跳过、自动结束、减弱动效、鱼干入账、重玩与解锁「搭车去兜风」写真。
- [ ] **M18 真机与时长校准**。观察首次玩家无攻略通关，记录时长和卡点。用 iPhone Safari、Android Chrome 复核抓网、松手下滑、蹬墙和连跳，按 3～4 分钟首玩目标调整。
- [x] **M19 泡泡洗衣店**。验证泡泡升降与破裂、湿滑惯性、风力和猫饼的组合，三种洗涤剂触发泡沫连锁，普通路线无需捣蛋。连踩五泡可得金爪。
- [x] **M20 宠物医院惊魂**。验证叼放、道具复位与巡视状态，通风管、引狗和呼叫铃均能拿钥匙。开三笼再响铃获得「越狱总指挥」，未被护士发现得金爪。
- [x] **M21 夜市大作战**。三层路线能互换，屋顶可直接离开。烤鱼、狗、西瓜、推车触发追逐，失败只重跑本段。验证首次逃脱条件和暂停。
- [x] **M22 屋顶上的猫**。验证风雨、攀爬和无人机搜索、追踪、拦截。普通路线可回家，反光板可引开无人机。验证全幕结算、赔偿单结局与减弱动效。
- [ ] **M23 第二幕收藏**。逐关核对金爪与秘密房间，接入小屋后为旧存档补发奖励。验证跨局不拼星、通缉等级、首次档案和主动分享通缉令。
- [ ] **M24 第二幕好友挑战**。使用独立赛程标识，验证第六至十关单关邀请、连续赛、暂停续赛和回邀。旧链接仍比第一至五关，挑战不增加冒险成绩、鱼干和收藏。

## 第八关与第九关 · 本地验收

- 功能提交 `2e7c08a`，依赖第七关 [PR #29](https://github.com/Whitekwong/Meowventure/pull/29) 的 `f7278d3`。见[医院路线](../README.md#第八关--宠物医院惊魂)和[夜市路线](../README.md#第九关--夜市大作战)。两关分别使用 `?level=8`、`?level=9` 直接试玩。
- Node.js 24.22.3、npm 11.19.1。默认 npm 缓存不可写，改用工作区缓存执行 `npm ci --no-audit --no-fund`。执行 `npm run typecheck`、`npm test -- --maxWorkers=2`（151/151）、`npm run build` 通过。Vite 仍提示 Phaser 所在主包较大，gzip 约 381 KB。
- Chromium 156.0.8078.79，桌面 1280×720、触控模拟 844×390，使用 `E2E_PREVIEW=1` 与本机 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`。运行 `npm run test:e2e -- --workers=2 --trace off --grep '第二幕 · 解锁|宠物医院惊魂|夜市大作战|医院呼叫铃'`。首轮发现猫饼长距离移动等待超时和小屏首行裁切，拆分行进检查，压缩地图资料区。复测 320×568 手动横屏的解锁、地图、首页按钮和两关入口。
- 最终构建并行首轮 10/12 通过。夜市触控普通路线在第一道水沟落水，三星路线在暂停恢复后等待到达第一只木箱超时。相同构建执行 `npm run test:e2e -- --workers=1 --project mobile --trace off --grep '夜市大作战'`，两条均通过。并行运行仍有时序波动。未报告脚本、控制台或资源错误。
- 双端分别完成一星和三星，验证三种取钥匙路线、护士发现与回档、开笼、两枚金爪、普通屋顶撤离、追逐中失焦暂停、拍倒木箱、被追上两次只重跑巷口、重试清空、结算及写真。
- 关卡截图包括 `clinic-vent.png`、`clinic-escape.png`、`market-chain.png` 与 `market-chase.png`。未测试手机真机、首次玩家难度或全量浏览器回归。

## 第七关 · 泡泡洗衣店本地验收

- 功能提交 `ec3e5f4`，基于第六关 [PR #28](https://github.com/Whitekwong/Meowventure/pull/28)。[试玩路线](../README.md#第七关--泡泡洗衣店)支持 `?level=7`。执行 `npm run typecheck`、`npm test -- --maxWorkers=2`（143/143）、`npm run build` 通过。Vite 仍提示 Phaser 主分块较大，gzip 约 376 KB。
- Chromium 静态预览使用 `E2E_PREVIEW=1`、本机 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`。首轮普通路线提前松开方向键，停在罐头前。修正后运行 `npm run test:e2e -- --workers=2 --trace off --grep "第二幕|泡泡洗衣店|快递大逃亡|猫猫写真馆 ·"`，14/14 通过。补充右侧毛巾折返后，最终构建按 `--grep "泡泡洗衣店|第二幕"` 复测 6/6 通过。默认端口被上一轮预览占用，两轮均用临时 `--config` 改端口，测试后停止本次 Vite 进程。
- 桌面 1280×720、模拟触控 844×390 均完成普通一星和全收集三星，验证五泡金爪、泡泡破裂、湿地回档、逆风猫饼、抓浴巾、三香混合中失焦、重试、结算和刷新解锁。320×568 验证七关手动横屏按钮不重叠。截图见测试产物 `suds.png`、`dryer.png`、`spin.png`、`float.png`、`suds-result.png`、`suds-photo.png`、`seven-rotated.png`。未发现脚本、控制台或资源错误。未验证真机、首次玩家时长或本地全量浏览器回归。

## 第二幕首关本地验收

- [PR #28](https://github.com/Whitekwong/Meowventure/pull/28) 正式关卡验收。执行 `npm run typecheck`、`npm test -- --maxWorkers=2`（137/137）、`npm run build` 通过。构建仍有 Phaser 主分块体积提示。首次联测发现隐藏计数栏取值、触控释放顺序和第五关加载超时问题。修正测试读取和松手时机后，静态预览执行 `npm run test:e2e -- tests/e2e/lounge.spec.ts --workers=2 --trace off --grep "快递大逃亡|第二幕|猫猫写真馆 ·|感应门和普通结局|扫描猫尾、回档和三星"`，14/14 通过。覆盖桌面 1280×720、模拟触控 844×390 和手动横屏选关，核对通关截图 `parcel-ride.png`、写真 `parcel-photo.png` 及刷新后的余额。无脚本、控制台或资源错误。未做真机或全量浏览器回归。

- 实现提交 `4455c09`。Windows、Node.js 24.19.0、npm 11.17.0、Chromium 159.0.8154.6。执行 `npm run typecheck`、`npm test`（137/137）、`npm run build` 通过。Vite 仍提示含 Phaser 的主分块偏大，gzip 约 371 kB。
- 静态预览设置 `E2E_PREVIEW=1` 和 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`。默认端口被已跑完的测试服务占用，改用本地临时 Playwright 配置切换端口，测试结束后停止本次启动的 Vite 服务。运行 `npm run test:e2e -- --workers=3 --fully-parallel --trace off` 的全量用例，首轮 82/84，手机便利店收银机扫描未命中，旧链接跳转中断首页音频请求。
- 随后补测 320×568 手动横屏，修复旋转按钮挡住第六关。把第一块地毯前移到水池前，测试主动落水回档。发现触控重跳偶尔错过蓝标箱，加宽两只移动箱的落脚区。最终构建按 `--workers=2 --trace off --grep "第二幕|快递大逃亡|扫描猫尾|无效链接可退出"` 复测 10/10 通过，包含首轮失败的两条用例。脚本、控制台和资源检查无错误，未在最后调整后重跑全部用例。
- 桌面 1280×720 和模拟横屏 844×390 验证上层直达、双向攀爬、退货连锁中失焦暂停、猫薄荷仓、蹬墙、两处回档、重试、刷新分幕计星和旧结局衔接。截图见测试产物 `dispatch.png`、`returns.png`、`mint.png`、`dock.png`、`parcel-result.png` 和 `act-two.png`。模拟触控三星路线用时约 59 秒，已知起跳点。未测真机或首次玩家用时。[第六关路线](../README.md#第六关--快递大逃亡)。
- 第六关普通路线在模拟触控下复现了两种落水情况，分别是跳起后没越过吊箱和松手过晚跑出装货台。吊箱每走完一个物理步才检查是否反向，按当前配置每周期为 176 步。测试提前松开方向键并确认仍在装货台上，按关卡配置和物理帧率等待吊箱接近低点，再同时触按向右和跳跃。保留原落箱断言与超时。
- 修复后在静态预览下用 `--project=mobile --grep "扫描回档与普通路线" --workers=1 --trace on --repeat-each=3` 连续复测 3/3 通过，无脚本、控制台或资源错误。此次未重跑其他浏览器用例，未测真机。

## 0.9 回家短剧本地验收

- 功能分支 `feat/homecoming-results`。在 Windows、Node.js 24.19.0、npm 11.17.0 下执行 `npm ci`、`npm run typecheck`、`npm test` 和 `npm run build`。18 个测试文件、129 条单测通过。含 Phaser 的主包约 1.30 MB，gzip 后约 359 KB，仍有分块体积提示。
- 使用 `E2E_PREVIEW=1` 和 `npm run test:e2e -- --workers=2 --trace off` 的静态预览方式，在 Chromium 桌面 1280×720、触控模拟 844×390 检查五关。首轮 66 条中 62 条通过。厨房普通路线已开启减弱动效，调整为验证直接出成绩。第五关手机操作改为松开方向键再点「看看成绩」。分批复测后四条均通过。复测使用独立端口，最终第五关普通、三星和全能赛共 6/6 通过。
- 客厅跳过后核对余额和档案，厨房三星、阳台、花园可自动切换到成绩卡。便利店模拟旧存档补齐 15 星，重试再刷新后余额为 5，纪念品为 6/6。截图文件包括 `ride.png`、`homecoming.png`、`ending.png` 和 `three-stars.png`。未覆盖真机和云端同步。

- 同步圣诞隐藏关（#24）后，类型检查、132 条单测及构建通过。桌面和手机横屏复测圣诞一星、三星共 4/4 通过。便利店旧存档用例等入口加载后再刷新，避免提前中止素材请求，双端三星复测 2/2 通过。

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

## 0.8.0 我的犯罪生涯 · M10 存档与选关阶段验收

- `2c4f508` 在 Node.js 24.22.3、npm 11.19.1 和 Chromium 156.0.8078.79 上使用工作区缓存执行 `npm ci --no-audit` 和离线重装、`npm run typecheck`、`npm test`、`npm run build`。114/114 条单测通过，类型检查和构建成功。Vite 仍提示 Phaser 主分块较大，gzip 后约 350 KB。
- `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off` 首轮 63/64。手机模拟客厅三星路线停在杯子右侧，等待亮灯超时。相同构建追加 `--project mobile --grep '双向钻沙发'` 单独复跑 1/1 通过。未发现脚本、控制台或资源错误。
- 首页打开档案，通关客厅后刷新，确认二星纪录和厨房入口仍在。损坏存档逐关恢复，禁用存储时仍能通关并进入厨房，刷新后清空临时成绩。单测覆盖二星不覆盖三星、读失败和版本不兼容时保护原档、写入恢复后跨关补存。
- 桌面 1280×720 和模拟横屏 844×390 均输出 `career.png`。320×568 手动横屏输出 `career-rotated.png`，确认五关和返回按钮均可见。未验证 iPhone Safari 或 Android Chrome 真机。

## 0.8 我的犯罪生涯 · 目标明细、犯罪档案馆和隐藏成就

- 功能提交 `88d3068`。Node.js 24.22.3、Chromium 156.0.8078.79。执行 `npm run typecheck`、`npm test`、`npm run build`，122/122 条单测通过，类型和静态构建通过。Vite 提示 Phaser 主分块较大，gzip 约 353 KB。
- 单测在重新加载存档后核对二星、二星、三星、二星的单局顺序，确认最高星为 2、2、3、3。覆盖首张卡与猫咪身份、旧二星和三星、坏卡片、写入恢复、六个成就的边界、重复结算和挑战隔离。
- 本机执行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off --grep '小屏手动|犯罪档案馆|双向钻沙发|纸箱花园 · 拍球|我的犯罪生涯|接受邀请'`，14/14 通过。客厅三星后刷新并换猫查看旧卡，重玩使用当前猫。花园暂停后继续，踩水回安全点，结算获得「监控死角」。核对邀请、损坏和禁用存储、补录入口与隐藏线索。
- 桌面 1280×720、触控模拟 844×390 输出 `archive.png`、`first-card.png`、`medals.png`，320×568 手动横屏输出 `medals-rotated.png`。调整地图宽度后复跑小屏、档案馆和客厅三星路线，6/6 通过。全量浏览器回归见 PR 检查，未验证真机。

## 好友挑战 V3 · 阶段验收

- 功能提交 `36e5b64`。单关与五关成绩可生成带二维码的 900×1200 海报，支持匿名、保存和系统分享。挑战中心按双方猫种和昵称补算并保存交锋。默认提供静态版，自动回传使用可选的 Pages Functions 和 D1。见[试玩说明](../README.md#好友挑战-v3)及[同步联调](CHALLENGE-SYNC.md)。
- 本机 Node.js 24.19.0、npm 11.17.0。执行 `npm ci --no-audit --no-fund` 后新增二维码库、扫码测试依赖与本地 Wrangler。运行 `npm run typecheck`、`npm test`、`npm run build`，126/126 条单测通过。覆盖 V2 迁移、超过 50 场的累计、跨关拒绝、过期、重复提交与收件权限。Vite 提示 Phaser 所在主分块较大，海报独立分块 gzip 约 10 KB。
- Playwright 默认浏览器未安装，改用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指定本机 Chromium。执行 `E2E_PREVIEW=1 npm run test:e2e -- --workers=2 --trace off`，静态预览 66/66 通过。最终构建追加 `--grep '好友挑战|挑战中心|五关全能赛'` 复测 10/10 通过。桌面和手机横屏分别下载具名、匿名海报并解码核对原链接。另检查小屏翻页、五关续赛、输入失焦和重试、冒险存档隔离。
- `npm run db:local` 建表，开启 `VITE_CHALLENGE_SYNC=1` 构建后执行 `E2E_SYNC=1 npm run test:e2e -- --workers=2 --trace off --grep 'V3 自动同步'`。连续刷新测试曾在第一次用户手势前等待首页音乐，移除这处无关等待后 4/4 通过。两套浏览器存储实玩客厅，验证重新收件、未读保留、手动回邀去重、匿名回传和接口失败后刷新补发。产物有 `invite-poster.png`、`share-v3.png`、`history-v3.png`。未连接远程 D1，未验证微信真机和原生文件分享。

## 圣诞彩蛋 · 平安夜响叮当

- `261e113` 加入全年可玩的隐藏关。入口和两条路线见 [README](../README.md)。不改变 M14 排期、五关赛程和存档。桌面键盘和模拟横屏触控均覆盖一星、三星、失焦恢复、落水保留鱼干和铃铛、重玩清空、返回首页和进入客厅。
- Node.js 24.22.3、Chromium 156.0.8078.79。执行 `npm ci --no-audit`、`npm run typecheck`、`npm test`（125/125）和 `npm run build`。构建成功，Vite 提示主分块较大，gzip 后约 355 KB。
- 静态预览运行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off --grep '圣诞袜|按住方向连续|五关解锁|切换猫猫|好友挑战 · 无效|五关全能赛|犯罪档案馆|首次操作后才发声'`。首轮 18/20。小屏检查仍预期 11 个按钮，截图显示音量按钮遮住圣诞袜。窄屏把袜子移到标题左侧，核对 12 个按钮尺寸及间距，并新增手动横屏进关检查。
- 调整后重新构建，将筛选改为 `--grep '圣诞袜|五关解锁'`，6/6 通过，无脚本、控制台和资源错误。截图在 `test-results/` 对应目录下，桌面 1280×720 和模拟横屏 844×390 有 `stocking.png`、`christmas.png`、`lit-tree.png` 和 `christmas-score.png`，320×568 手动横屏有 `all-levels.png` 和 `christmas-rotated.png`。未跑全量浏览器回归，未验证手机真机和扬声器。

## 猫猫写真馆 · 画面图鉴

- `3500fa3` 在首页添加「猫猫写真馆」。收录封面、五关、圣诞和结局共八幅定格写真。封面固定，其余七幅可以切换五种主角。结局读取普通冒险第五关成绩，旧档可直接解锁。换猫和下载均不写入存档，玩法与 M14 排期不变。见 [操作说明](../README.md#猫猫写真馆)。
- Node.js 24.22.3、Chromium 156.0.8078.79。运行 `npm ci --no-audit --no-fund`、`npm run typecheck`、`npm test`（132/132）和 `npm run build`，全部成功。Vite 提示主分块较大，gzip 后约 362 KB。
- `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off --grep '猫猫写真馆|五关解锁|按住方向连续|切换猫猫|好友挑战 · 无效|犯罪档案馆|竖屏首次'` 通过 16/16。验证五种猫的客厅缩略图各异、封面保持不变、翻页跳过未解锁结局、清屏恢复、下载文件与大图像素一致、冒险身份与存档隔离。回归按住方向同时跳跃、松开、失焦、重试、选关、好友邀请和档案馆。无脚本、控制台和资源错误。
- 桌面 1280×720、触控模拟 844×390 截图见写真馆用例的 `gallery-home.png`、`album.png`、`viewer.png`、`clean.png` 和 `gallery.png`，320×568 手动横屏见 `gallery-rotated.png`。本地未跑全量浏览器回归，未验证真机和内置浏览器下载。

## 我的抓拍 · 实时与暂停拍照

- `5300b22` 为五关、圣诞关和好友挑战加入 P 键及相机按钮，暂停时可清屏、收藏和直接下载。首页「猫猫写真馆」分成「场景图鉴」与「我的抓拍」。后者按页显示本机照片，可确认删除。详见 [试玩说明](../README.md#猫猫写真馆)。
- 执行 `npm run typecheck`、`npm test`（132/132）、`npm run build`，均通过。Vite 提示主分块较大，gzip 后约 364 KB。沿用原有锁文件，未新增依赖。
- 执行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off --grep '我的抓拍|猫猫写真馆|五关解锁|按住方向连续|首次操作后才发声|好友挑战 · 无效|独立音量'`，20/20 通过。验证挑战中按住方向同时抓拍、松开、失焦与重试、暂停冻结、清屏、刷新后的 PNG 与原帧逐像素一致、取消和确认删除、禁用存储时临时收藏、连拍九张立刻返回首页与删除末页最后一张。无浏览器脚本、控制台和资源错误。
- 截图见桌面与模拟触屏测试产物的 `camera.png`、`paused-photo.png`、`paused-clean.png`、`snapshots.png`、`shot-rotated.png` 和 `snapshots-full.png`。本地未跑全量浏览器用例，未验证手机真机、微信内置浏览器或设备存储空间耗尽。

## 写真馆 · 逐关解锁与可选游戏界面

- `29b5315` 让图鉴按普通冒险逐关解锁，旧成绩有效。第五关另解锁结局，隐藏关独立记录。新抓拍支持在暂停和回看时选择是否保留游戏界面。个人照片不受通关进度限制。
- 执行 `npm run typecheck`、`npm test`（132/132）、`npm run build`，全部通过。Vite 提示主分块较大，gzip 后约 365 KB。第一轮 8 项浏览器测试中，手动横屏手机模拟禁用存储用例在等待临时收藏时超时。改用离屏画布编码并保留兼容路径，修正导出图中「重试」文字过窄的问题。
- 最终执行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off --grep '猫猫写真馆|我的抓拍|圣诞袜隐藏关 · 跳过雪橇一星|连续三次重试|按住方向连续'`，16/16 通过。覆盖客厅与圣诞实玩通关、稀疏旧档、锁定跳过、暂停与相册导出像素核对、禁用存储、连拍、按住移动和同时抓拍、失焦和重试。无脚本、控制台和资源错误。
- 桌面 1280×720 和触屏模拟 844×390 产物见 `locked.png`、`album.png`、`hud-preview.png`、`hud-export.png`，另有 320×568 手动横屏 `shot-rotated.png`。未跑本地全量浏览器测试，未验证真机。

## 第十关 · 屋顶上的猫 · 本地验收

- 功能提交 `00f5c71`，接续 [PR #30](https://github.com/Whitekwong/Meowventure/pull/30) 的 `fcc2257`。从夜市结算进入，或用 `?level=10` [直接试玩](../README.md#第十关--屋顶上的猫)。构建时校验关卡配置。
- 执行 `npm ci --no-audit --no-fund`、`npm run typecheck`、`npm test -- --maxWorkers=2` 和 `npm run build`。类型检查、155/155 单测和构建通过，Vite 提示主分块较大，gzip 约 386 kB。
- 首轮发现手动横屏按钮重叠、连续爬塔时拦截过紧、失焦后测试重复释放触点。调整布局、追逐参数和触控脚本后，地图及屋顶 6/6 通过。增加赔偿单无障碍说明、整幕数据断言和瓦片缓存后，在 Chromium 156.0.8078.79 执行 `E2E_PREVIEW=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --workers=2 --trace off --grep '屋顶上的猫|第二幕 · 解锁|猫猫写真馆 ·|夜市大作战'`，14/14 通过，无脚本、控制台或资源错误。
- 覆盖桌面键盘 1280×720、触控模拟 844×390、320×568 手动横屏选关。普通路线故意被拦截，重跑拿一星，核对静态结局。三星路线预置前四关账单，验证五家合计、金爪、两面反光板、12 条鱼干、失焦恢复、停表、纸箱彩蛋、重开和写真。截图见测试产物 `roof-search.png`、`roof-decoy.png`、`bill.png`、`box.png`、`roof-result.png`、`roof-photo.png`。未做手机真机、全量浏览器回归和首次玩家时长校准。
