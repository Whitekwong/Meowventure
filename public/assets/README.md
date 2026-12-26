# 午后的橘猫 · 素材记录

所有资源随静态站点分发，无运行时外链。

好友挑战海报复用首页插画、猫咪头像图集和本地字体。二维码由 [qrcode](https://github.com/soldair/node-qrcode) 在浏览器生成，随包附带 [MIT 许可](qrcode-LICENSE.txt)，无需把邀请链接发给第三方。

| 文件 | 来源与授权 | 处理 |
| --- | --- | --- |
| backgrounds/roof.svg、props/hug.svg、props/guests.svg、src/entities/roof.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 雨夜天际线、青瓦、水塔、无人机、主人和五位访客。复用猫咪图集、阳台与结局配乐及原有音效 |
| backgrounds/clinic.svg、backgrounds/market.svg、props/street.svg、src/entities/street.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 医院、兔护士、钥匙、玩具、夜市、灯笼、烤鱼和奶茶车。复用花园小狗、猫咪与原有音效，配乐分别沿用厨房与便利店曲目 |
| backgrounds/suds.svg、props/suds.svg、src/entities/suds.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 洗衣店、泡泡、洗衣机、衣篮、风扇与洗涤剂，结算和写真复用同一套图集，配乐沿用阳台曲目 |
| backgrounds/home.webp、backgrounds/lounge.webp | Codex 使用 OpenAI 图像生成工具，按本项目美术规范为 Meowventure 原创生成，按适用的 OpenAI 服务条款使用 | 分别绘制首页与无角色的客厅，转为 WebP，保留 16∶9 构图 |
| characters/cat.svg、characters/cat-parts.svg、props/stool.svg、props/cabinet.svg、props/sofa.svg、首页及按钮内联 SVG | Codex 为本项目编写，随项目代码使用，无外部素材 | 猫猫图集由原橘猫造型扩绘英短金渐层、暹罗猫、布偶猫和加菲猫（异国短毛猫），每行依次为身体、尾巴、脚掌和首页头像，脚凳、矮柜和沙发按平台矩形绘制，图标和标题装饰在 index.html |
| props/lounge.svg、更新的 props/sofa.svg、内联按钮和结算图标 | Codex 为本项目绘制，随项目代码使用，无外部素材 | SVG 图集包含茶几、靠垫、扶手、书堆、餐车、机器人、杯子、鱼干、罐头、地毯与水洼。爪痕、灯光、旗子和警示标记使用 Phaser 绘制 |
| index.html 的档案夹和成就图标 | Codex 为本项目绘制，随项目代码使用 | 内联 SVG，档案夹和职业惯犯共用已有爪印，头像复用猫猫图集 |
| fonts/kuaile.woff | The ZCOOL KuaiLe Project Authors，来自 [@fontsource/zcool-kuaile 5.3.1](https://www.npmjs.com/package/@fontsource/zcool-kuaile/v/5.3.1)，[SIL OFL 1.1](fonts/ofl.txt) | 从简体中文常规字重用 fonttools 提取界面用字，保留 WOFF 格式。已补齐五种猫猫、起名提示及厨房、阳台、花园、便利店、结局及精简提示的字形，自定义名字使用系统字体。添加文案时需同步检查字形覆盖 |
| props/signs.svg、src/systems/feedback.ts | Codex 为本项目原创，随项目代码使用 | 用分帧插画替换安全旗、警示牌和挥爪临时图形。Web Audio 实时合成短音效，无采样 |
| backgrounds/kitchen.webp | Codex 使用 OpenAI 图像生成工具为本项目原创生成，按适用的 OpenAI 服务条款使用 | 无角色厨房场景，转为 WebP，水平镜像拼接 |
| props/kitchen.svg、src/entities/kitchen.ts | Codex 为本项目原创绘制，随项目代码使用 | 餐盘、点心盒、料理台、面粉袋、爪印、水槽与水龙头按帧取图。水柱、预警与面粉用 Phaser 绘制 |
| backgrounds/balcony.svg、props/balcony.svg、src/entities/balcony.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 全景背景含遮阳篷、屋顶、花草与栏杆。图集包含藤篮、花架、花盆、衣架、毛巾、袜子和已停用的提示箭头。吊绳、夹子和水池由 Phaser 绘制 |
| backgrounds/garden.svg、props/garden.svg、src/entities/garden.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 苹果树、花园小屋与栅栏组成全景背景。图集包含纸箱、黄狗身体与尾巴和腿、毛线球、树桩和野餐桌。Phaser 绘制跑道、视线与巡视状态图标 |
| backgrounds/parcel.svg、props/parcel.svg、src/entities/parcel.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 快递站晨光仓库、纸箱、扫描机、抓网与退件机关。复用现有猫咪、鱼干和花园场景音频 |
| props/dispatch.svg | Codex 为本项目编写的原创 SVG，随项目代码使用，无外部素材 | 街景、快递车、车轮和泡泡，供第六关通关短剧与「搭车去兜风」写真共用 |
| backgrounds/store.svg、props/store.svg、src/entities/store.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 月夜街景、冷柜、货架、收银机和玻璃门。用 Phaser 绘制感应灯、扫描光和小票。结尾复用客厅背景、当前猫猫和罐头图集，新增纸箱与猫碗 |
| src/config/music.ts、src/systems/music.ts | 本项目原创 Web Audio 合成配乐，配合 `audio/*.m4a` 双模式播放 | 负责调度、缓存、断点续播与暂停/静音控制；当浏览器无法解码静态音频或加载失败时自动回退至 Web Audio 多声部实时合成 |
| audio/home.m4a、audio/lounge.m4a、audio/kitchen.m4a、audio/balcony.m4a、audio/garden.m4a、audio/store.m4a、audio/ending.m4a | 用户使用 Google Flow Music（Lyria 4）为 Meowventure 原创生成，随本项目静态资源分发 | 分别对应《Sunlit Whiskers》（首页）、《Sunny Paws》（客厅）、《Kitchen Caper》（厨房）、《Sunlit Breeze》（阳台）、《Cardboard Paws》（花园）、《Midnight Corner Store》（便利店）与《Found at Home》（结局），均为纯器乐 M4A 格式 |
| backgrounds/christmas.svg、props/christmas.svg、src/entities/christmas.ts、首页圣诞袜 | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | SVG 雪夜小镇、礼盒、雪橇、铃铛与圣诞树。Phaser 绘制落雪和灯光。铃声由 Web Audio 合成，配乐复用 ending.m4a。使用上列同源字体补齐圣诞关卡字形 |
