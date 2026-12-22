# 汽水放晴 · 今泉影狼

**4K 动态壁纸 · 20 秒循环 · WebGL 2 · 无声**

盛夏的檐下，风先吹动纸笺，再掀起发梢。影狼托着脸，悄悄吸了一口蜜瓜汽水。

[下载 V10](https://github.com/balacccpbule-ux/kagerou-summer-soda/releases/tag/v10.0.1) · [底图制作全流程](art/README.md) · [十景和衣装试稿](art/studies/README.md) · [动画实现与验证](docs/animation.md) · [4K 底图](Web/summer.png)

![汽水放晴全景](docs/cover.png)

## 直接使用

| 想做什么 | 下载哪个文件 |
| --- | --- |
| 导入 Wallpaper Engine | [壁纸工程 ZIP](https://github.com/balacccpbule-ux/kagerou-summer-soda/releases/download/v10.0.1/Kagerou_Summer_Soda_4K.zip)，解压后用编辑器打开 project.json |
| 在浏览器里调风力、看细节 | [离线试映台](https://github.com/balacccpbule-ux/kagerou-summer-soda/releases/download/v10.0.1/Summer-Soda-Studio.html)，下载后用支持 WebGL 2 的浏览器打开 |
| 播放无界面循环视频 | [固定机位](https://github.com/balacccpbule-ux/kagerou-summer-soda/releases/download/v10.0.0/Summer-Soda-4K60-Fixed.mp4) 或 [水平微移](https://github.com/balacccpbule-ux/kagerou-summer-soda/releases/download/v10.0.0/Summer-Soda-4K60-Drift.mp4)，两版均为 3840 × 2160，60 fps |

喜欢固定视角时，把「镜头微移」调到 0。试映台支持暂停、时间拖动、原画对照与自定义导出。打开壁纸无需联网或运行生图模型。

## 从选图到修图

| 04 号底稿 | Image 2 近景 | Banana3 修订稿 |
| --- | --- | --- |
| ![本地起稿](art/01-comfy/sketch.png) | ![檐下近景](art/02-illustration/selection.png) | ![修订稿](art/06-banana3/banana3.png) |

[十景和十版衣装](art/studies/README.md)收录了本地底稿、工作流、精绘词、扩图和未采用的服装方案。[下载完整源码](https://github.com/balacccpbule-ux/kagerou-summer-soda/archive/refs/tags/v10.0.1.zip)解压后，双击 `art/compare.html` 可以拖动分界线比较不同版本。只想安装壁纸时，下载上表中的工程 ZIP 即可。

## 从源码构建

使用 Node.js 20 或更新版本，在仓库根目录运行以下命令。基础构建和校验只用到 Node 内置模块。

```sh
npm test
node tools/verify.cjs --v10
```

构建会从两个 PNG 生成本地纹理脚本，输出 `试映与调节.html`、`汽水放晴 4K-单文件壁纸.html` 和 `Kagerou_Summer_Soda_4K/`。最后一条命令逐项校验 V10.0.1 的文件哈希，修改画面或代码后无需继续匹配旧版本。仓库里的发布模板没有绑定现有创意工坊条目。

开发时可以在构建后打开 [Web/index.html](Web/index.html)。空格暂停，M 切换镜头，双击全屏。浏览器自动化检查和视频导出所需的额外依赖见[开发说明](docs/animation.md)。

![发梢在独立的庭院前摆动](docs/hair.gif)

## 素材说明

今泉影狼出自 ZUN / 上海爱丽丝幻乐团《东方辉针城》。本作是非官方同人创作。本地使用 Animagine XL 4.0 Opt 起稿，由 Image 2 精绘。作者回传的改进图均使用 **Banana3** 修图。局部精修通过蒙版合成，动画使用分层、发束约束和 WebGL 实时合成。生成流程保留了能够核实的输入、提示词、中间图和蒙版。模型权重和第三方原作立绘不随仓库分发。
