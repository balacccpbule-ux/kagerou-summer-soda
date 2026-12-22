# 青绿盛夏 · 构图和衣装修订

[制作流程](../README.md) · [返回壁纸主页](../../README.md) · [下载完整源码](https://github.com/balacccpbule-ux/kagerou-summer-soda/archive/refs/tags/v10.0.1.zip)

解压后打开 [art/compare.html](../compare.html)，可离线对照原图与修订稿。场景和衣装各自从 01 编号。只有**场景 04 的近景**进入了后续局修。衣装 04 是另一次尝试。

## 青绿盛夏十景

用本地底稿确定色调，再向 Image 2 提供底稿、画风样本、全身立绘与对话立绘。每个场景保留了正负提示词、种子、采样参数与实际生成结果。下表「选图」指各场景保留下来的静态图。

| 场景 | 本地底稿 | 选图 | 工作流与提示词 |
| --- | --- | --- | --- |
| 01 青柠树下 | ![青柠树下底稿](scenes/01/sketch.png) | ![青柠树下选图](scenes/01/selection.png) | [ComfyUI](scenes/01/workflow.json) · [API](scenes/01/api.json) · [精绘词](scenes/01/prompt.txt) |
| 02 溪水刚刚好 | ![溪水刚刚好底稿](scenes/02/sketch.png) | ![溪水刚刚好选图](scenes/02/selection.png) | [ComfyUI](scenes/02/workflow.json) · [API](scenes/02/api.json) · [精绘词](scenes/02/prompt.txt) |
| 03 绿荫荡到海边 | ![绿荫荡到海边底稿](scenes/03/sketch.png) | ![绿荫荡到海边选图](scenes/03/selection.png) | [ComfyUI](scenes/03/workflow.json) · [API](scenes/03/api.json) · [精绘词](scenes/03/prompt.txt) |
| 04 汽水放晴 | ![汽水放晴底稿](../01-comfy/sketch.png) | ![汽水放晴选图](../02-illustration/selection.png) | [ComfyUI](../01-comfy/workflow.json) · [API](../01-comfy/api.json) · [精绘词](../02-illustration/prompt.txt) |
| 05 荷风过桥 | ![荷风过桥底稿](scenes/05/sketch.png) | ![荷风过桥选图](scenes/05/selection.png) | [ComfyUI](scenes/05/workflow.json) · [API](scenes/05/api.json) · [精绘词](scenes/05/prompt.txt) |
| 06 驶向盛夏 | ![驶向盛夏底稿](scenes/06/sketch.png) | ![驶向盛夏选图](scenes/06/selection.png) | [ComfyUI](scenes/06/workflow.json) · [API](scenes/06/api.json) · [精绘词](scenes/06/prompt.txt) |
| 07 玻璃温室里的访客 | ![玻璃温室里的访客底稿](scenes/07/sketch.png) | ![玻璃温室里的访客选图](scenes/07/selection.png) | [ComfyUI](scenes/07/workflow.json) · [API](scenes/07/api.json) · [精绘词](scenes/07/prompt.txt) |
| 08 雨停时的单车 | ![雨停时的单车底稿](scenes/08/sketch.png) | ![雨停时的单车选图](scenes/08/selection.png) | [ComfyUI](scenes/08/workflow.json) · [API](scenes/08/api.json) · [精绘词](scenes/08/prompt.txt) |
| 09 一片西瓜的时间 | ![一片西瓜的时间底稿](scenes/09/sketch.png) | ![一片西瓜的时间选图](scenes/09/selection.png) | [ComfyUI](scenes/09/workflow.json) · [API](scenes/09/api.json) · [精绘词](scenes/09/prompt.txt) |
| 10 晚风有光 | ![晚风有光底稿](scenes/10/sketch.png) | ![晚风有光选图](scenes/10/selection.png) | [ComfyUI](scenes/10/workflow.json) · [API](scenes/10/api.json) · [精绘词](scenes/10/prompt.txt) |

在仓库根目录运行 `node tools/sketch.mjs --scene 01` 查看计划，将编号换成 01 至 10 的任一值。加上 `--run` 会向本机 ComfyUI 提交对应的一张底稿。省略编号时默认 04。用 `npm run art:check` 检查十份底稿内嵌的执行记录及两种工作流，无需启动模型。

### 留白与裁切

- 01 青柠树下　[初版](scenes/01/first.png) · [扩图词](scenes/01/reframe.txt) · [扩图稿](scenes/01/reframed.png) · [腰部修订词](scenes/01/waist.txt) · [修订结果](scenes/01/selection.png)
- 02 溪水刚刚好　[初版](scenes/02/first.png) · [扩图词](scenes/02/reframe.txt) · [扩图结果](scenes/02/selection.png)
- 03 绿荫荡到海边　[初版](scenes/03/first.png) · [扩图词](scenes/03/reframe.txt) · [扩图结果](scenes/03/selection.png)
- 04 汽水放晴　[初版](../02-illustration/selection.png) · [扩图词](scenes/04/reframe.txt) · [未选用的远景](scenes/04/wide.png)。扩大视野后左边的留白过多，回到原近景。
- 07 玻璃温室里的访客　[初版](scenes/07/first.png) · [扩图词](scenes/07/reframe.txt) · [扩图结果](scenes/07/selection.png)
- 09 一片西瓜的时间　[初版](scenes/09/first.png) · [扩图词](scenes/09/reframe.txt) · [扩图结果](scenes/09/selection.png)


<a id="wardrobe"></a>

## 汽水放晴 · 十版衣装

Image 2 的衣装试稿都保留在这里。01 从[场景 04 的近景](../02-illustration/selection.png)出发，加入原作对话立绘作为衣装参考。02 至 10 都以衣装 01 和同一立绘为输入。09 另有[调整胸扣前的版本](wardrobe/09/before.png)，它是第二步的唯一输入。

| 试稿 | 提示词 | 试稿 | 提示词 |
| --- | --- | --- | --- |
| ![弧边短肩](wardrobe/01/result.png) | [01 弧边短肩](wardrobe/01/prompt.txt) | ![薄褶收拢](wardrobe/02/result.png) | [02 薄褶收拢](wardrobe/02/prompt.txt) |
| ![柔软翻领](wardrobe/03/result.png) | [03 柔软翻领](wardrobe/03/prompt.txt) | ![贴肩圆弧](wardrobe/04/result.png) | [04 贴肩圆弧](wardrobe/04/prompt.txt) |
| ![自然垂坠](wardrobe/05/result.png) | [05 自然垂坠](wardrobe/05/prompt.txt) | ![短尾小扣](wardrobe/06/result.png) | [06 短尾小扣](wardrobe/06/prompt.txt) |
| ![袖口内收](wardrobe/07/result.png) | [07 袖口内收](wardrobe/07/prompt.txt) | ![松袖细褶](wardrobe/08/result.png) | [08 松袖细褶](wardrobe/08/prompt.txt) |
| ![原作轮廓](wardrobe/09/result.png) | [09 原作轮廓](wardrobe/09/prompt.txt) | ![素面轻布](wardrobe/10/result.png) | [10 素面轻布](wardrobe/10/prompt.txt) |

十版都改变了原图的观感。后续从[近景原图](../02-illustration/selection.png)重新开始，按[五处批注](../03-repair/markup.png)缩小修改范围，进入 [Banana3 修图与局部合成](../README.md)。

本目录仅收录与《汽水放晴》选稿相关的图像和技术资料。第三方参考图请自行准备，核对时可使用[文件摘要](../references/inputs.json)。
