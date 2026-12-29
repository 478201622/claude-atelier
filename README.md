# Claude Atelier · 书页与来信

[![Claude 娘，角色原案 ZipZipPipe，三维改编 夏茵之梦](assets/cover.jpg?v=27)](https://478201622.github.io/claude-atelier/)

**[打开三维演示](https://478201622.github.io/claude-atelier/)　·　[下载模型](https://github.com/478201622/claude-atelier/releases/tag/v27)　·　[署名与许可](LICENSE.md)**

[放映《第十四行》 · 27 秒配乐版](https://478201622.github.io/claude-atelier/?play=1)　·　[夕照站台](https://478201622.github.io/claude-atelier/?set=station&wide=1)　·　[雨夜书房](https://478201622.github.io/claude-atelier/?set=study&wide=1)　·　[月下灯庭](https://478201622.github.io/claude-atelier/?set=moon&wide=1)　·　[素色棚拍](https://478201622.github.io/claude-atelier/?set=studio)

**v27 · 发型与唇形**　刘海改为斜向交叠的薄发片，耳侧与后发沿同一走向收拢。闭唇时可看到暖色唇线、轻微的下唇弧度和两点细小的反光。选「素色棚拍 → 空手 · 神情 → 正面」，再切到侧脸和后发检查轮廓。

原创短片《第十四行》里，Claude 收到一首待校的诗。最后一行空着，寄信人想读一句她自己的话。短片用网页里的同一套模型和骨骼实时演出。点击画面可以暂停，拖动进度条看细节，按 Esc 回到放映前的机位。按 M 或点音符切换配乐。浏览器限制自动出声时，点「点击开声」即可从当前画面接入。切到其他标签页会暂停放映。

开场用几颗钢琴音带出拆信声。书房的拨弦跟着手指翻页，在空白的第十四行前停顿。灯庭里，改字的笔触接住节拍，弦乐在纸飞机离手时扬起。钢琴落下，留下回信与署名。

英文字幕下方配有中文译文，按 C 切换显示。信纸特写可以直接读到英文手迹。保存剧照时字幕自动隐藏。放映结束点「读全诗」，可对照《末班车》的原稿与回信。系统开启「减少动态效果」时，请手动点「放映《第十四行》」。

片中的《末班车》（*The Last Train*）和诗集第二篇《夜航十四行》（*Night Passage*）是为本作写的两首英文十四行诗，借用早期现代英语的语气，按 ABAB CDCD EFEF GG 押韵，逐行配有中文翻译。切到「诗集」翻至第二篇，点「读全诗」即可展读。展开时动作暂停，合上后接着原来的进度。

题名、信札和回信使用 [Tangerine](https://tosche.net/fonts/tangerine) 花体，诗行使用 EB Garamond 斜体。[两款字体与许可](LICENSE.md#字体) 随网页一起提供。

### 自己取景

- 选一张布景，人物和纸张的灯光随场景切换。也能单独换灯、切景深。选「宽幕」进入取景模式，拖动旋转、右键平移、滚轮缩放。
- 选「诗集」或「信封」，用「捏页」「抽信」等按钮停在手部特写。选「空手」可切换神情。网页从持信动作的 0.70 秒开始，初始速度 1×。面部平涂和手部平涂都为 50%。
- 布景灯光下「发束柔化」默认 75%，调到 0% 可查看更强的分束明暗。三幕短片和存图沿用当前值，棚拍灯光保留原材质。
- 「剧照」保存带布景的 PNG，「透明」保存透明背景的人物和道具。素色棚拍的「存图」也导出透明背景。长边最高 2880 像素。

布景由 Blender 分机位预渲染，人物、书信、灯光、景深、雨痕与花瓣由 WebGL 2 实时绘制。可绕人物取景，布景采用固定视角。灯庭远景改编自 [月读漫游](https://yachiyo.hk/roam/)，© 2026 redchenk，随附 [MIT 许可](assets/moon-LICENSE.txt)。

## 下载

| 文件 | 用途 |
| --- | --- |
| [Claude_Studio_v27.blend](https://github.com/478201622/claude-atelier/releases/download/v27/Claude_Studio_v27.blend) · 93.2 MB | 动作工程，分镜相机、书信道具与三个动作 |
| [Claude_Library_v27.glb](https://github.com/478201622/claude-atelier/releases/download/v27/Claude_Library_v27.glb) · 155.0 MB | 动作模型，内含翻书、拆信、垂手三段动画 |
| [Claude_Atelier_v27.blend](https://github.com/478201622/claude-atelier/releases/download/v27/Claude_Atelier_v27.blend) · 68.2 MB | 造型母版，编辑五官、材质、手型与骨架 |
| [Claude_Atelier_v27.glb](https://github.com/478201622/claude-atelier/releases/download/v27/Claude_Atelier_v27.glb) · 150.7 MB | 基础模型，绑定和形态键，可另配动作 |

[独立离线网页 v27](https://github.com/478201622/claude-atelier/releases/download/v27/Claude_Atelier_v27.html) 包含同版模型、三套布景和完整的配乐短片，下载后直接用浏览器打开。模型文件与 [SHA-256 校验值](https://github.com/478201622/claude-atelier/releases/download/v27/SHA256SUMS.txt) 位于 [Releases](https://github.com/478201622/claude-atelier/releases/tag/v27)。GitHub 自动生成的 Source code 压缩包包含在线查看器源码与网页用模型数据。

## 在 Blender 里查看

工程用 Blender 5.2.4 保存，贴图已内嵌。要看动作，请打开 **Claude_Studio_v27.blend**。默认停在第 543 帧。将时间轴移到第 1 帧后按空格播放，三段之间直接切镜。

| 帧段 · 30 fps | 内容 | 适合停帧的画面 |
| --- | --- | --- |
| 1–271 | 捧书、展开、翻页、合书 | 第 115 帧捏书角 |
| 272–542 | 挑开封舌、抽出信纸、展读、收回 | 第 366 帧抽信 |
| 543–813 | 放松垂手、呼吸、眨眼 | 第 543 帧站姿 |

要修改造型，请打开 **Claude_Atelier_v27.blend**。在 01 场景里选择「00  •  表情与手势」，在自定义属性里调整视线、表情和左右手。02 至 04 场景可检查全身和头部三视图。文本编辑器中保留了控制器说明、原案出处与许可。

GLB 使用 glTF 2.0，含 160 个关节。动作版提供三个独立的 9 秒片段，导入后可分别选择。GLB 保留几何、骨骼、表情和顶点色。网页与 Blender 的发丝、皮肤及唇部光照各有独立的材质实现，通用查看器中的反光会随渲染器变化。

## 在本地运行网页源码

在仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1`，然后打开 <http://127.0.0.1:8000/>。浏览器需支持 WebGL 2、ES 模块和 DecompressionStream。程序、着色器和模型数据均来自本站。交互无需登录。

## 署名

三维改编贡献采用 [CC BY-NC-SA 4.0](LICENSE.md)。请保留原案和改编者署名，附来源与许可链接，注明改动，非商业使用并以相同方式共享。[复制署名](https://478201622.github.io/claude-atelier/#credit)。这是使用 Blender 与 AI 辅助制作的独立同人作品，与 Anthropic 无隶属关系。

**English** · [Play the 27-second scored film](https://478201622.github.io/claude-atelier/?play=1) · [Interactive viewer](https://478201622.github.io/claude-atelier/) · [Editable Blender projects and GLB downloads](https://github.com/478201622/claude-atelier/releases/tag/v27). Non-commercial use only. [CC BY-NC-SA 4.0 for this project's licensable creative contributions](LICENSE.md#english).
