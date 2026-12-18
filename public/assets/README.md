# 午后的橘猫 · 素材记录

所有资源随静态站点分发，无运行时外链。

| 文件 | 来源与授权 | 处理 |
| --- | --- | --- |
| backgrounds/home.webp、backgrounds/lounge.webp | Codex 使用 OpenAI 图像生成工具，按本项目美术规范为 Meowventure 原创生成，按适用的 OpenAI 服务条款使用 | 分别绘制首页与无角色的客厅，转为 WebP，保留 16∶9 构图 |
| characters/cat.svg、characters/cat-parts.svg、props/stool.svg、props/cabinet.svg、props/sofa.svg、首页及按钮内联 SVG | Codex 为本项目编写，随项目代码使用，无外部素材 | 猫猫图集由原橘猫造型扩绘英短蓝猫、暹罗猫、布偶猫和加菲猫（异国短毛猫），每行依次为身体、尾巴、脚掌和首页头像，脚凳、矮柜和沙发按平台矩形绘制，图标和标题装饰在 index.html |
| props/lounge.svg、更新的 props/sofa.svg、内联按钮和结算图标 | Codex 为本项目绘制，随项目代码使用，无外部素材 | SVG 图集包含茶几、靠垫、扶手、书堆、餐车、机器人、杯子、鱼干、罐头、地毯与水洼。爪痕、灯光、旗子和警示标记使用 Phaser 绘制 |
| fonts/kuaile.woff | The ZCOOL KuaiLe Project Authors，来自 [@fontsource/zcool-kuaile 5.3.1](https://www.npmjs.com/package/@fontsource/zcool-kuaile/v/5.3.1)，[SIL OFL 1.1](fonts/ofl.txt) | 从简体中文常规字重用 fonttools 提取界面用字，保留 WOFF 格式。已补齐五种猫猫、起名提示及厨房、阳台、花园、便利店和结局的字形，自定义名字使用系统字体。添加文案时需同步检查字形覆盖 |
| props/signs.svg、src/systems/feedback.ts | Codex 为本项目原创，随项目代码使用 | 用分帧插画替换安全旗、警示牌和挥爪临时图形。Web Audio 实时合成短音效，无采样 |
| backgrounds/kitchen.webp | Codex 使用 OpenAI 图像生成工具为本项目原创生成，按适用的 OpenAI 服务条款使用 | 无角色厨房场景，转为 WebP，水平镜像拼接 |
| props/kitchen.svg、src/entities/kitchen.ts | Codex 为本项目原创绘制，随项目代码使用 | 餐盘、点心盒、料理台、面粉袋、爪印、水槽与水龙头按帧取图。水柱、预警与面粉用 Phaser 绘制 |
| backgrounds/balcony.svg、props/balcony.svg、src/entities/balcony.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 全景背景含遮阳篷、屋顶、花草与栏杆。图集包含藤篮、花架、花盆、衣架、毛巾、袜子和提示箭头。吊绳、夹子和水池由 Phaser 绘制 |
| backgrounds/garden.svg、props/garden.svg、src/entities/garden.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 苹果树、花园小屋与栅栏组成全景背景。图集包含纸箱、黄狗身体与尾巴和腿、毛线球、树桩和野餐桌。Phaser 绘制跑道、视线与倒计时 |
| backgrounds/store.svg、props/store.svg、src/entities/store.ts | Codex 为本项目原创绘制，随项目代码使用，无外部素材 | 月夜街景、冷柜、货架、收银机和玻璃门。用 Phaser 绘制感应灯、扫描光和小票。结尾复用客厅背景、当前猫猫和罐头图集，新增纸箱与猫碗 |
| src/config/music.ts、src/systems/music.ts | 本项目原创 Web Audio 合成配乐，并预留静态音频文件（Flow Music 生成）优先播放与降级机制 | 包含首页、五关和猫碗结局共七首纯器乐循环曲目，未配置音频文件或加载失败时自动回退至 Web Audio 多声部实时合成 |
