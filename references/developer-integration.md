# 智云相册接入

## 制作与接入分工

- 制作人员沿用管理表的模板编号、名称、画幅、时长、最佳照片数、主标题模式和封面要求。视频工程交已检验的源码 ZIP，MP4 样片单独交付。固定封面交实际 JPG，视频抽帧交独立的 `cover-resolver.mjs` 和用程序提取的 JPG，并在同编号的「封面抽帧程序」字段中登记。评审状态、负责人、源文件和样片继续用管理表跟踪。 [制作交付](../modules/cover-frame-resolver/README.md#制作交付与飞书登记)
- 开发人员依据[注册表规则](../modules/work-metadata-cover/rules.md)将动态主标题来源统一映射为图片集名称。开发接入方部署制作方提交的程序和对应源码依赖，在同编号的注册项登记 `coverResolver` 路径。副标题和 JPG 生成由公共模块实现。已有 `coverSelector` 和固定 JPG 配置可继续使用。
- 表中的 `temp005` 最佳张数字段为 5，制作要求写的是最多选 10 张。沿用该模板已验收或待验收工程的实际选片输出，待制作方确认后再统一字段。具体画面、片头片尾和时序由各款原工程负责。仓库内置的两种底稿是可复用的模板架构。

## 定位程序接入

业务只传 `templateId` 和任务数据，由开发接入方维护注册表和受信任的本地程序。注册的 `coverResolver` 是运行在 Node.js 中的代码，部署时使用审核过的程序版本和它引用的源码。`registryPath` 与程序路径由接入服务控制，云盘端只传业务输入。

分别接收源码 ZIP、样片和封面文件。定位程序若依赖工程内的时间轴模块，将独立收到的 `cover-resolver.mjs` 放到同版本解压工程的 `cover/`，然后在该款注册项登记部署路径。以 `temp004` 为例，程序会从同一工程的 `src/` 加载共享时间轴与选片校验。使用该 MP4 对应的 `videoConfig` 或 `keyframes` 调用公共封面模块验收。 [统一程序接口](../modules/cover-frame-resolver/README.md#统一程序接口)

公共模块按 `templateId` 查注册表，调用 `resolveCoverFrame({video, selectedPhotos, videoConfig, keyframes})`，得到 `{frame}` 后统一执行 FFmpeg。固定帧程序和动态帧程序使用同一接口。处理已有 MP4 时，按[独立接入命令](../modules/work-metadata-cover/README.md#独立处理已有成片)传入该 MP4 的实际入选照片，以及定位程序所需的 `videoConfig` 或 `keyframes`。新程序登记示例见[统一程序接口](../modules/cover-frame-resolver/README.md#统一程序接口)。

## 组合执行

已有可运行工程时直接使用。缺少视频工程才走[制作与交付](production.md)。核对工程 `video-config.json` 的 `templateId` 与任务一致。使用已能执行的封面配置，包括已登记程序、固定 JPG 或有效的抽帧选择器。缺少可执行的封面定位时，查明需要补的节点或程序，并按需走[封面抽帧程序制作](../modules/cover-frame-resolver/README.md)。

以下任务以 9:16、16 秒的 `temp004` 工程为例。照片可用浏览器可访问的 URL 或相对工程 `public/` 的素材地址。路径以任务 JSON 所在目录解析。调用方负责云盘鉴权、输入地址准备和最终文件上传。

~~~json
{
  "project": "./generated/travel-grid",
  "templateId": "temp004",
  "generateWorkMetadata": true,
  "collectionName": "厦门之行",
  "photos": [
    {"source": "photos/1.jpg", "capturedAt": "2026-12-01"},
    {"source": "photos/2.jpg", "capturedAt": "2026-12-02"},
    {"source": "photos/3.jpg", "capturedAt": "2026-12-03"},
    {"source": "photos/4.jpg", "capturedAt": "2026-12-04"},
    {"source": "photos/5.jpg", "capturedAt": "2026-12-05"}
  ]
}
~~~

~~~powershell
node scripts/run-job.mjs ./job.json ./delivery/travel-grid
~~~

- 缺省或将 `generateWorkMetadata` 设为 `false` 时，输出 `video.mp4` 与 `video-check.json`。原有工程也可继续直接使用 `npm run render`。
- 启用后，组合入口确定一次有序选片，将选中的地址传给 Remotion，将同批照片的拍摄时间传入标题模块。渲染完成并核验后，再生成 `cover.jpg` 和 `work.json`。输入中可用 `registryPath` 指定自己的注册表，用 `browserExecutable` 指定本机 Chromium 浏览器。
- 组合入口向定位程序提供实际选片和渲染使用的工程配置。工程静态节点记录在 `video-config.json` 的 `keyframes`。由本次素材或时序计算的节点可作为任务 `keyframes` 提供，同名时使用工程已定义的节点。独立模式可接收外部工程计算出的实际选片和节点，参见[已有视频接入](../modules/work-metadata-cover/README.md#独立处理已有成片)。
- 完整验收时，查看 `video-check.json`、实际封面与 `work.json`。确认视频实测规格通过、封面对应目标画面、六个字段齐全且视频和封面路径可用，再给出验收结果。

## 最终结果

上传 MP4 和 JPG 后，将文件地址映射回六字段作品数据。组合入口的文件路径相对 `work.json`。标题交给展示端。

~~~json
{
  "templateName": "宫格照片",
  "templateId": "temp004",
  "mainTitle": "厦门之行",
  "subtitle": "2026年12月",
  "video": "video.mp4",
  "cover": "cover.jpg"
}
~~~
