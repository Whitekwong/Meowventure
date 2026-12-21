# 好友挑战 V3 · 试玩与同步

普通 `npm run build` 保持静态部署。战绩海报、二维码、交锋统计、V1/V2/V3 邀请解析和手动回邀都能使用。只有开启构建开关后，新发出的邀请才会自动回传。沿用 Cloudflare Pages 和同源 Pages Functions（Workers 运行时），不需要注册游戏账号。

## 本地验收

在仓库根目录运行，使用项目锁定的 Wrangler 和本机 Chromium。下列命令只操作本地数据。首次运行先执行 `npm ci` 和 `npx playwright install chromium`。

```powershell
npm run db:local
$env:VITE_CHALLENGE_SYNC = '1'
npm run build -- --outDir .wrangler/preview
Remove-Item Env:VITE_CHALLENGE_SYNC
$env:E2E_SYNC = '1'
npm run test:e2e -- --workers=2 --trace off --grep 'V3 自动同步'
Remove-Item Env:E2E_SYNC
```

- 手动试玩用 `npm run preview:sync`，打开 [本地游戏](http://127.0.0.1:8788/)。本地 D1 数据位于 `.wrangler/state`。`wrangler.local.jsonc` 仅供本地初始化，示例 ID 与 `preview:sync` 使用同一个本地库。
- 在普通窗口以奶糖完赛，打开分享面板，等到出现 7 天提示。用隐私窗口以布丁打开链接并完赛。原窗口刷新进入「新战报」，应看到两只猫的单场结果与累计胜负平。此时再打开布丁的回邀，场数保持不变。
- 分享面板可下载 900×1200 PNG。测试用 pngjs、jsQR 反解导出文件，比对分享框原链接。检查匿名图片时应看不到用户头像和猫名。微信真机试扫需要两台设备都能访问的环境。
- 仅回传成绩时，回传包和回邀都不含身份。接口暂时不可用时仍然结算，保留待发记录。恢复网络后重新进入首页可补传。

## 为独立预览环境开启

1. 核对配额和预览隔离，在独立的预览 D1 数据库执行 [建表脚本](../migrations/0001_challenges.sql)。在 Pages 项目的 **Preview** 环境添加名为 `DB` 的 D1 绑定。不要与生产库共用。参见 [Cloudflare Pages 的 D1 绑定](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases)。
2. 预览构建设置 `VITE_CHALLENGE_SYNC=1`，使用 `npm run build` 和输出目录 `dist`。重新构建并确保仓库根目录的 `functions/` 一并部署。`public/_routes.json` 仅让 `/api/challenges` 进入函数。未绑定时接口返回 503，普通游戏仍可运行。
3. 双方用同一个预览地址走完上面的流程。验证微信长按识别、系统分享、窄屏横屏、断网恢复和后台切回。正式开放前核对请求量、D1 读写、滥用防护和过期清理。仅关闭客户端时移除构建开关再构建。要同时停止服务端收发，移除对应环境的 D1 绑定。

## 数据和限制

- 新邀请使用 128 位随机编号，链接自带目标成绩。开通回传时只登记编号和模式。浏览器生成的 256 位随机凭据保存在 `meowventure.sync.v3`，只随同源请求头发送，D1 存其摘要。换浏览器、清除存储或更换预览域名无法恢复该收件箱。
- 接受挑战前显示回传说明。只有明确进入带回传提示的挑战，才会在最终完赛时自动提交。原始冒险存档、未完赛和分关中间进度都不上传。历史页「再战」按本地练习处理，可在完赛后手动分享。
- `POST /api/challenges` 支持 `open`、`reply` 和 `inbox`。每个身份最多同时保有 100 个有效邀请，一个邀请最多收 50 份结果。仅本机最近 50 份已分享成绩能匹配回邀，超出范围不补记。收件人按服务器序号每批读取 50 份。每个邀请和应战成绩编号组合只写一次。
- 邀请自登记起有效 7 天。到期后停止读取和提交，后续登记会分批删除过期邀请与关联结果。过期不影响本机历史和离线挑战。暂时的网络失败会保留到下次进入首页或恢复连接，容量已满等拒绝记录可改用手动回邀。
- 链接可转发，成绩由客户端提供。校验只覆盖格式、模式、身份字段和数值边界，不提供成绩鉴真或实名身份。游戏没有全球榜、支付或奖励。
