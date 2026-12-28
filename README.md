# Claude Atelier · 书页与来信

[![Claude 娘，角色原案 ZipZipPipe，三维改编 夏茵之梦](assets/cover.jpg)](https://478201622.github.io/claude-atelier/)

角色原案 [ZipZipPipe](https://www.bilibili.com/opus/1233069202138464289)　·　3D 改编、绑定与动作 [夏茵之梦](https://github.com/478201622)

**[打开三维演示](https://478201622.github.io/claude-atelier/)　·　[下载模型](https://github.com/478201622/claude-atelier/releases/tag/v21)　·　[署名与许可](LICENSE.md)**

旋转人物，换一盏灯，翻开诗集或拆一封信。选「捏页」「抽信」可以停在手部特写，拖动时间轴逐帧查看。选「空手」可切换表情和视角。用「存图」可保存透明背景的 PNG。

## 下载

| 文件 | 用途 |
| --- | --- |
| [Claude_Studio_v21.blend](https://github.com/478201622/claude-atelier/releases/download/v21/Claude_Studio_v21.blend) · 93.2 MB | 动作工程，分镜相机、书信道具与三个动作 |
| [Claude_Library_v21.glb](https://github.com/478201622/claude-atelier/releases/download/v21/Claude_Library_v21.glb) · 155.0 MB | 动作模型，内含翻书、拆信、垂手三段动画 |
| [Claude_Atelier_v21.blend](https://github.com/478201622/claude-atelier/releases/download/v21/Claude_Atelier_v21.blend) · 68.3 MB | 造型母版，编辑五官、材质、手型与骨架 |
| [Claude_Atelier_v21.glb](https://github.com/478201622/claude-atelier/releases/download/v21/Claude_Atelier_v21.glb) · 150.7 MB | 基础模型，绑定和形态键，可另配动作 |

[独立离线网页](https://github.com/478201622/claude-atelier/releases/download/v21/Claude_Atelier_v21.html) 可在支持 WebGL 2 的现代浏览器中直接打开。模型和离线网页放在 [Releases](https://github.com/478201622/claude-atelier/releases/tag/v21)。GitHub 自动生成的 Source code 压缩包包含在线查看器源码与网页用模型数据。

## 在 Blender 里查看

工程用 Blender 5.2.4 保存，贴图已内嵌。要看动作，请打开 **Claude_Studio_v21.blend**。默认停在第 543 帧。将时间轴移到第 1 帧后按空格播放，三段之间直接切镜。

| 帧段 · 30 fps | 内容 | 适合停帧的画面 |
| --- | --- | --- |
| 1–271 | 捧书、展开、翻页、合书 | 第 115 帧捏书角 |
| 272–542 | 挑开封舌、抽出信纸、展读、收回 | 第 366 帧抽信 |
| 543–813 | 放松垂手、呼吸、眨眼 | 第 543 帧站姿 |

要修改造型，请打开 **Claude_Atelier_v21.blend**。在 01 场景里选择「00  •  表情与手势」，在自定义属性里调整视线、表情和左右手。02 至 04 场景可检查全身和头部三视图。文本编辑器中保留了控制器说明、原案出处与许可。

GLB 使用 glTF 2.0，含 160 个关节。动作版提供三个独立的 9 秒片段，导入后可分别选择。网页里的人脸和手部使用自定义着色，其他查看器的光照与材质效果可能有差异。

## 在本地运行网页源码

在仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1`，然后打开 <http://127.0.0.1:8000/>。浏览器需支持 WebGL 2、ES 模块和 DecompressionStream。程序、着色器和模型数据均来自本站。交互无需登录。

## 署名

《Claude Atelier》v21 ｜ 角色原案 ZipZipPipe https://www.bilibili.com/opus/1233069202138464289 ｜ 3D 改编、绑定与动作 夏茵之梦 https://github.com/478201622/claude-atelier ｜ 仅限非商业。三维改编贡献采用 CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/

可非商业使用、修改与分享。公开改编成果请注明改动、保留原案与三维改编者署名并以相同方式共享。许可范围见 [LICENSE.md](LICENSE.md)。这是使用 Blender 与 AI 辅助制作的独立同人作品，与 Anthropic 无隶属关系。

**English** · [Interactive viewer](https://478201622.github.io/claude-atelier/) · [Editable Blender projects and GLB downloads](https://github.com/478201622/claude-atelier/releases/tag/v21). Original character by ZipZipPipe. 3D adaptation, rig and animation by 夏茵之梦. Non-commercial use only. [CC BY-NC-SA 4.0 for this project's licensable creative contributions](LICENSE.md#english).
