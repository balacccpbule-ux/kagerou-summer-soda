# V10 动画工程与复验

[首页](../README.md) · [底图流程](../art/README.md) · [WebGL 源码](../Web/breeze.js)

![离线试映台](controls.jpg)

## 从静图到风动发束

画面由两张图合成。主画布是 3840 × 2160 的人物整图，空镜是原来 1672 × 941 的庭院补景。多数定位点沿用 1672 × 941 的逻辑坐标，渲染时映射到 4K。修改脸部位置、吸管或桌沿会影响多个锚点。

1. **分离人物和庭院。** 从 `buildLayers`、`strandMatte`、`finishStrands` 找到人物和细发遮罩。先看单独庭院，再看完整画面。发束从前景移开时，露出的背景必须与静态的石阶和竹帘对齐。
2. **给长发加约束。** `fiberSpecs` 定义不同宽度、响应和滞后的引导线。27 条引导线各有 20 个关节。`bendRods` 更新姿势，`bindRods` 与 `projectSkin` 处理网格绑定和长度校正。另外有 11 根独立细发。头发在庭院前、衣袖和桌面后。袖口及桌板挡住的区域根据可见边缘延续，极端风力下可能看到纹理变化。
3. **同步表情和动作。** `lids`、`eyelid`、`face`、`earPose` 和 `performanceKeys` 控制眼睑、视线、耳朵、呼吸和饮用节奏。头部转动时保留托腮和吸管接触点，握杯手指只做微动。
4. **环境独立运动。** `chime`、`brook`、`soda`、`drawGrove` 与 `windLeaves` 分别控制风铃、水面、气泡、庭院与枫叶。镜头只做平面微移，可以关闭。效果共用 20 秒时间轴。

## 发束调整前后

![左侧为旧版，右侧为 V10](hair-comparison.png)

[下载 20 秒并排对比视频](https://github.com/balacccpbule-ux/kagerou-summer-soda/releases/download/v10.0.1/Hair-V9-V10.mp4)。左侧 V9 的长发共用三组位移，发梢靠近桌沿时容易提前停住。右侧 V10 把长发放到袖口和桌板后，先延续被遮挡的发束，再让每束独立弯曲。可以沿着桌沿观察发梢，再看同一时刻石阶的边缘。

在下方开发依赖安装完成后运行 `npm run hair:review`。输出位于 `制作记录/检查/`。

- [edges.cjs](../制作记录/edges.cjs) 在原画上标出左右分界及桌沿坐标。
- [slices.cjs](../制作记录/slices.cjs) 显示被遮挡的左右发片，方便判断哪里需要延长。
- [views.cjs](../制作记录/views.cjs) 固定镜头并将风力调到 130%，对照左右发束、发梢和耳侧的几个时刻。

## 编译与调参

`npm run build` 生成 Web/v2.js 和 Web/garden.js、两个单文件 HTML 和 Wallpaper Engine 工程。手动调整时修改 PNG、Web/breeze.js、[发布属性](../制作记录/manifest.json)或[调节面板](../制作记录/studio.html)，重新构建即可。不要在已提交的工坊工程中直接覆盖 project.json。

运行 `npm test` 检查工作流、素材封装和发束运动。`node tools/verify.cjs --v10` 在未改动的 V10.0.1 检查[基准哈希](v10-sha256.json)。PNG、内嵌脚本及 HTML 的换行和末尾字节影响哈希，建议保留 .gitattributes。

需要运行浏览器检查时，在 Windows 准备支持 WebGL 2 的 Edge，执行以下命令。

```sh
npm ci --ignore-scripts
npm run test:browser
```

- [运动轨迹](rig-check.json) 按每秒 60 帧取满一轮，默认风力下发束投影总长最大相对偏差约 0.73%，最大风力下约 0.85%。局部线段的偏差分别可达约 3.61% 和 4.22%，并非逐像素刚性。
- [背景隔离](hair-check.json) 关闭其他动作，在 112% 和 130% 两档风力下，每档取 40 个时刻。石阶、竹帘、门和树四个取样区的最大差均为零。卷发、发梢和右侧发束都有可测变化。
- [宿主接口检查](host-check.json) 通过本地浏览器模拟属性、比例、暂停恢复、帧率限制和无 WebGL 时的静图回退。这些是一次测试记录，实际桌面帧率取决于 GPU 负载和宿主设置。

## 导出视频

保留了 V10 的固定相机和微移相机两条输出。录制需要 FFmpeg 和支持 h264_nvenc 的显卡，命令运行前应已完成上面的开发依赖安装。脚本使用临时的本机回环连接传递画帧，默认跳过已存在的同名 MP4。

```sh
npm run render -- fixed
npm run render -- drift
```

[成片检查](video-check.json) 记录了两版的总帧数、相邻帧变化和接缝。每个视频 1,200 帧，首尾相邻时刻间隔为 1/60 秒。`npm run cover` 可按当前工程重新生成动态封面，需先运行 build。重新构建时系统会恢复仓库内归档的封面。

公开的[逐帧检查脚本](../制作记录/check.cjs)可以用 `npm run video:check` 核对本地导出的两部视频。使用发行页的原文件名时，把两个 MP4 放在同一目录，再运行 `npm run video:check -- 路径`。在 Windows 上先构建并安装开发依赖，准备好 Edge、FFmpeg 与 FFprobe。脚本核对 1,200 帧的时间戳，计算相邻帧和循环接缝的灰度差，再检查浏览器中的镜头与背景隔离。
