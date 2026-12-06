# 封面抽帧程序制作

面向视频模板制作人员。新模板预览确认后可继续做封面，也可从已经完成的模板源码和 MP4 开始。制作人员描述并确认画面，Skill 完成时间轴分析、程序编写、抽帧和验证。采用固定封面时，沿用与视频画布同尺寸的 JPG 交付。

只要求生成或验证 JPG 时，直接复用与目标画面匹配的已有程序。需要新定位逻辑时，在临时目录试跑，交付 JPG 与实际帧位即可。明确要求可复用程序时，按下方流程将程序随源码交付。已有工程但找不到对应的预览时，先分析能确认的时间轴，再请制作人员提供样片。成品验收以对应 MP4 的实际画面为准。

## 制作流程

1. 读取实际预览 MP4、对应的模板源码、`video-config.json`、动画时间轴和可用的入选照片或任务记录。核对预览和工程版本一致。询问制作人员更希望展示哪个画面，例如「第一张照片稳定时」或「所有照片排好时」。已经给出清楚的目标时，直接按目标找画面。
2. 制作人员尚未选定时，从实际视频中找少量能体现模板特色的节点。用候选的固定帧程序或时间轴节点通过下方预览入口抽图，展示候选和它们的视觉区别，请制作人员选择。用画面描述沟通，帧位和输入 JSON 由 Skill 处理。
3. 在工作副本的 `cover/cover-resolver.mjs` 实现确认的画面。固定帧直接返回实际成片的零基帧位。随照片数、成片时长或其他时序参数变化的画面，复用渲染使用的时间轴函数或由渲染任务交接的节点。按最终 MP4 起点计数，固定片头带来的偏移也计入。以现有源码和样片为依据，保留原有视频实现。
4. 用新程序对实际 MP4 抽出 JPG，展示给制作人员，确认照片是否按预期可见、动画是否到达目标状态、构图是否适合封面。根据反馈调整并重新抽图。动态程序对不同实际入选张数和适用的时长变化做有针对性的验证。如果预览或实际参数尚不齐，说明还缺哪项素材或记录，由 Skill 将其转换为程序输入。

## 统一程序接口

```text
<模板工程>/
  video-config.json
  src/
  cover/
    cover-resolver.mjs
```

`cover-resolver.mjs` 导出命名函数 `resolveCoverFrame({video, selectedPhotos, videoConfig, keyframes})`，返回 `{frame: 整数}`，可以同步返回或返回 Promise。固定和动态帧使用同一接口。程序按输入确定性地返回帧位，FFmpeg 和 JPG 校验由公共模块负责。

| 输入 | 含义 |
| --- | --- |
| `video` | FFprobe 读取的实际 MP4 信息，含 `frameCount`、`fps`、`durationSeconds`、`width` 和 `height` |
| `selectedPhotos` | 本次实际参与合成的有序照片。按需要读取张数或渲染方保存的数据 |
| `videoConfig` | 本次渲染使用的 `video-config.json` 对象，含已有的 `bestPhotoCount`、`durationInFrames` 等配置 |
| `keyframes` | 渲染方交接的命名节点到实际零基帧号的映射 |

后三项按程序需要提供。有效帧位为 `0` 到 `video.frameCount - 1`。缺少程序所需的时序输入时，应指出需补齐的数据，避免输出猜测的帧位。仅供该定位程序使用的算法放在同一个文件中。若复用视频工程已有的运行源码，将独立收到的程序部署到同版本解压工程的 `cover/`，使其继续解析相对依赖。例如 `temp004` 通过 `../src/grid-timing.ts` 和 `../src/select-images.ts` 复用源码 ZIP 中已有的文件。定位程序可由 Node.js 22.18 或更新版本加载，运行时无需启动 Remotion 或浏览器。

已确认第一帧为封面的固定帧程序可以这样实现。

```js
export function resolveCoverFrame() {
  return {frame: 0};
}
```

动态示例是[宫格照片 temp004](../../assets/remotion/cover/cover-resolver.mjs)。它优先读取成片方交接的 `grid-stable` 节点，也能导入视频使用的 `getGridTiming` 计算「所有照片排好、还没有切到全屏」的第一帧。16 秒样片对应零基帧 90。开发接入方按部署位置在同编号的注册项登记相对路径，例如 `"coverResolver": "../../assets/remotion/cover/cover-resolver.mjs"`。

## 使用实际视频预览

Skill 为预览准备 `work-input.json`，传入对应程序需要的 `selectedPhotos`、`videoConfig` 或 `keyframes`。本地未登记的模板可省略编号。准备好输出目录，在 Skill 根目录运行以下命令。

```powershell
node modules/cover-frame-resolver/scripts/preview-cover.mjs ./template/cover/cover-resolver.mjs ./work-input.json ./sample.mp4 ./cover-preview.jpg
```

预览入口直接使用制作中的程序。它输出 JPG 和包含 `coverFrame` 的结果，方便 Skill 报告所选画面并展示该 JPG。重试时使用新文件名。制作人员通过自然语言提出需求并确认预览即可。

## 制作交付与飞书登记

| 交付内容 | 制作端提供 |
| --- | --- |
| 封面抽帧程序 | 单独的 `cover-resolver.mjs`，交接目标画面、运行输入和引用的时间轴版本 |
| 封面预览 | 公共模块从该样片实际提取的 JPG |

交付前用该程序和对应 MP4 实际抽取 JPG，核对画面、帧位和运行所需输入。只做封面预览时，仅交 JPG。若同时完成视频模板，源码 ZIP 和 MP4 样片也分别交付。程序的业务关联登记在注册表，视频配置保留渲染参数和已有时间轴数据。 [交付物表](../../references/production.md#交付目录)

在飞书模板管理表的同编号记录登记画面要求，把独立文件提交到「封面抽帧程序」字段。开发接入方维护 `template-registry.json`，部署程序和所需的同版本源码并传入本次成片的节点或工程配置。 [开发接入](../../references/developer-integration.md#定位程序接入)
