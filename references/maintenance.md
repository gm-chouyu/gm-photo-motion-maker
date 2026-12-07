# 关键文件索引与维护指南

[项目入口](../README.md) · [制作与交付](production.md) · [工程内封面](cover-generation.md) · [开发接入](developer-integration.md)

模板制作方维护单款画面、时间轴和封面。产品管理人员确认业务规则，开发人员按 `templateId` 部署工程并维护注册表及交付接口。共享底稿会复制到生成工程，既有工程按需适配或同步。

## 入口与视频制作

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [SKILL.md](../SKILL.md#v020-使用入口) | 定义制作、作品汇总与组合验收的入口和完成条件。 | 改自然语言路由、制作引导和交付要求。 | 全 Skill。 | 按改动模拟对应请求。 |
| [create-templates.mjs](../scripts/create-templates.mjs)、[setup-production.mjs](../scripts/setup-production.mjs) | 生成单款工程，为新旧工程补齐生产脚本与封面入口。 | 改底稿结构、生成参数或旧工程适配。 | 新生成或执行适配的工程。 | 核对视觉源码和配置保持预期，实际运行 `produce`。 |
| [生成清单](production.md#批量生成)、[视频规格](../assets/remotion/src/video-format.ts)、[选片规则](../assets/remotion/src/select-images.ts) | 单款用工程配置维护画幅、时长和最佳照片数，底稿维护公共像素、帧率和抽样。 | 改单款参数或公共规则。 | 单款工程或采用公共规则的工程。 | 验证不同张数、画幅、时长和实际入选下标。 |
| [layout.ts](../assets/remotion/src/layout.ts)、[animation.ts](../assets/remotion/src/animation.ts)、[grid-timing.ts](../assets/remotion/src/grid-timing.ts) | 计算宫格、入场、停留和转场。 | 改宫格布局或时间轴。 | 使用共用逻辑的工程及其动态封面。 | 查看入场、完整宫格、全屏切换和封面。 |
| [PhotoGrid.tsx](../assets/remotion/src/PhotoGrid.tsx)、[PhotoSequence.tsx](../assets/remotion/src/PhotoSequence.tsx)、[FullscreenPhoto.tsx](../assets/remotion/src/FullscreenPhoto.tsx) | 实现两种底稿和清晰前景、模糊补边。 | 改视觉效果。 | 对应底稿或该款工程。 | 按涉及的张数、比例和视觉阶段预览。 |

## 工程生产与封面

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [produce.mjs](../assets/remotion/scripts/produce.mjs)、[validate-video.mjs](../assets/remotion/scripts/validate-video.mjs) | 在工程内选片、渲染、出封面和实测视频规格。 | 改生产输入输出、选片数据交接或自检。 | 使用该生产底稿的工程。 | 从解压工程一次生成 MP4 和 JPG。 |
| [封面契约](cover-generation.md#工程内封面规则)、[宫格封面模块](../assets/remotion/cover/cover.mjs)、[宫格定位](../assets/remotion/cover/cover-resolver.mjs) | 在单款工程的 `cover/` 维护固定帧、动态帧或正式 JPG。 | 改封面目标、资源或定位逻辑。 | 该款封面。共享时间轴改动涉及其调用方。 | 用相关张数和规格的样片验证实际封面画面。 |
| [generate-cover.mjs](../assets/remotion/scripts/generate-cover.mjs)、[media.mjs](../assets/remotion/scripts/media.mjs) | 共用帧位校验、FFmpeg 抽帧及 FFprobe 探测。 | 改底层封面生成或媒体校验。 | 探测及封面工具的调用方。 | 验证固定帧、动态帧、固定 JPG 及无效输入。 |
| [package-template.mjs](../scripts/package-template.mjs)、[template-files.mjs](../scripts/template-files.mjs) | 按运行依赖筛选源码及正式资源，并从实际 ZIP 复检清单和哈希。 | 改归档筛选、校验或报告。 | 视频与封面一体化源码交付。 | 核对封面源码和固定资源入包，成品、测试和依赖目录被排除。 |

## 作品信息与验收

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [注册表](../modules/work-metadata-cover/template-registry.json)、[业务规则](../modules/work-metadata-cover/rules.md) | 按编号维护模板名称和标题模式。 | 新增模板或调整业务标题配置。 | 对应注册项或公共规则。 | 核对工程与任务编号，运行相关注册和标题用例。 |
| [generate-metadata.mjs](../modules/work-metadata-cover/scripts/generate-metadata.mjs)、[assemble-output.mjs](../modules/work-metadata-cover/scripts/assemble-output.mjs) | 计算主副标题，接收 MP4、JPG，汇总六字段。 | 改标题规则、媒体输入检查或输出格式。 | 独立和组合接入。 | 按实际入选照片和两份媒体核对六字段。 |
| [run-job.mjs](../scripts/run-job.mjs) | 调用部署工程的生产入口，并可附加作品汇总。 | 改组合执行和工程定位。 | 组合验收。 | 按[组合执行](developer-integration.md#组合执行)核对媒体、标题、封面和路径。 |
| [打包测试](../tests/package-template.test.mjs)、[作品与封面测试](../tests/work-metadata-cover.test.mjs) | 验证 ZIP 依赖、封面模式、注册表和六字段。 | 修改打包、定位或汇总时选相关用例。 | 对应脚本。 | 运行相关 Node 测试，并从实际工程或 ZIP 检查生产。 |
