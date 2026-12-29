# Claude Atelier · 书页与来信

[![Claude 娘，角色原案 ZipZipPipe，三维改编 夏茵之梦](assets/cover.jpg?v=32)](https://478201622.github.io/claude-atelier/)

**[打开三维演示](https://478201622.github.io/claude-atelier/)　·　[下载模型](https://github.com/478201622/claude-atelier/releases/tag/v32)　·　[署名与许可](LICENSE.md)**

[放映《第十四行》 · 27 秒配乐版](https://478201622.github.io/claude-atelier/?play=1)　·　[夕照站台](https://478201622.github.io/claude-atelier/?set=station&wide=1)　·　[雨夜书房](https://478201622.github.io/claude-atelier/?set=study&wide=1)　·　[月下灯庭](https://478201622.github.io/claude-atelier/?set=moon&wide=1)　·　[素色棚拍](https://478201622.github.io/claude-atelier/?set=studio)

**V32 · 长发侧影**　[直接看侧面半身](https://478201622.github.io/claude-atelier/motion.html?view=profile)　·　[后发](https://478201622.github.io/claude-atelier/motion.html?view=back)　·　[走跑和招手](https://478201622.github.io/claude-atelier/motion.html)

后发在肩背处更薄，发尾顺着裙面回落。手指、肩部披肩和衣料也有细调。书信演出与动作室共用这版人物。

### 动作室

- 「查看细节」有 15 个定姿机位。拖动旋转，右键平移，滚轮缩放，R 复位。
- 按 1 到 5 切换[散步](https://478201622.github.io/claude-atelier/motion.html?take=walk)、[协调跑](https://478201622.github.io/claude-atelier/motion.html?take=run)、[冲刺](https://478201622.github.io/claude-atelier/motion.html?take=sprint)、[回头招手](https://478201622.github.io/claude-atelier/motion.html?take=06-wave)和[小跑挥手](https://478201622.github.io/claude-atelier/motion.html?take=run-hello)。空格暂停或继续，左右方向键逐帧查看。
- 选择「手腕」「后发」「靴底」可跟随动作观察。点「显示落点」可看前掌、后跟的支撑变化。
- 这五段动作基于 [Ajian Motion 6.3.1](https://github.com/Ajian-Motion/ajian-motion/tree/v6.3.1/examples) 的示例重新适配，原始动作数据的 [MIT 许可](assets/Ajian-Motion-LICENSE.txt) 随包提供。

### 书页与来信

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
| [Claude_Atelier_v32.blend](https://github.com/478201622/claude-atelier/releases/download/v32/Claude_Atelier_v32.blend) · 146.1 MB | 可编辑 Blender 工程，含五段动作、材质与绑定 |
| [Claude_Atelier_v32.glb](https://github.com/478201622/claude-atelier/releases/download/v32/Claude_Atelier_v32.glb) · 174.9 MB | glTF 2.0 模型，含贴图、160 个关节与五段动作 |
| [Claude_Atelier_v32.html](https://github.com/478201622/claude-atelier/releases/download/v32/Claude_Atelier_v32.html) · 64.1 MB | 离线书页与来信，含布景、翻书、拆信和配乐短片 |
| [Claude_Motion_v32.html](https://github.com/478201622/claude-atelier/releases/download/v32/Claude_Motion_v32.html) · 57.3 MB | 离线动作室，含定姿、走跑与招手 |

两个离线网页均可直接打开。若要在两页之间跳转，请把它们放在同一文件夹并保留原文件名。[完整发布](https://github.com/478201622/claude-atelier/releases/tag/v32) 附有 [SHA-256 校验值](https://github.com/478201622/claude-atelier/releases/download/v32/SHA256SUMS.txt)。

## 在 Blender 里查看

工程用 Blender 5.2.4 保存，贴图已内嵌。默认停在回头招手第 121 帧。在动作编辑器切换动作及角色槽，在相机列表选择 10、11、12 可分别查看披肩、发梢和侧面半身。工程内的文本编辑器保留了操作说明与署名。

本版工程和 GLB 的五段动作以 60 fps 制作。网页中的书信和诗集互动由实时程序驱动。若需要此前翻书、拆信和垂手的分镜工程或带道具的 GLB，可下载 [V27 书信归档](https://github.com/478201622/claude-atelier/releases/tag/v27)。网页和 Blender 的发丝、皮肤及唇部采用各自的材质实现，通用查看器中的反光会随渲染器变化。

## 在本地运行网页源码

在仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1`，然后打开 <http://127.0.0.1:8000/>。浏览器需支持 WebGL 2、ES 模块和 DecompressionStream。程序、着色器和模型数据均来自本站。交互无需登录。

## 署名

三维改编贡献采用 [CC BY-NC-SA 4.0](LICENSE.md)。请保留原案和改编者署名，附来源与许可链接，注明改动，非商业使用并以相同方式共享。[复制署名](https://478201622.github.io/claude-atelier/#credit)。这是使用 Blender 与 AI 辅助制作的独立同人作品，与 Anthropic 无隶属关系。

**English** · [Play the 27-second scored film](https://478201622.github.io/claude-atelier/?play=1) · [Interactive viewer](https://478201622.github.io/claude-atelier/) · [Motion studio](https://478201622.github.io/claude-atelier/motion.html) · [Editable Blender project and GLB downloads](https://github.com/478201622/claude-atelier/releases/tag/v32). Non-commercial use only. [CC BY-NC-SA 4.0 for this project's licensable creative contributions](LICENSE.md#english).
