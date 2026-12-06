# 关键文件索引与维护指南

[返回项目入口](../README.md) · [Skill 入口](#skill-入口与任务路由) · [视频制作](#视频制作与配置) · [封面程序](#封面抽帧程序制作) · [作品信息](#作品信息生成) · [模板注册](#模板注册表与封面配置) · [开发接入](#开发接入与作品交付) · [测试验收](#测试与验收)

单款视频参数和视觉效果由该款工程维护。作品名称、主标题模式及封面配置由业务注册表维护，两处通过 `templateId` 关联。工程里的 `video-config.json` 和 `src/composition.ts` 是生成后的文件，请在该款工程中查找。 [生成清单与工程配置](production.md#批量生成) · [工程结构](production.md#交付目录)

模板制作人员维护单款工程和封面程序，产品管理人员确认制作规范与业务配置，开发人员负责登记部署和公共交付逻辑，Skill 维护人员负责入口与共享底稿。底稿会复制进新工程，已有工程需按影响范围同步。组合任务直接引用仓库的公共选片和视频规格，维护这两项时也要核对现有工程副本。 [模块复用](production.md#模块复用) · [制作与接入分工](developer-integration.md#制作与接入分工)

## Skill 入口与任务路由

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [SKILL.md](../SKILL.md#v020-使用入口) | 定义视频制作、制作端封面、作品接入及组合验收的入口和结束条件。 | 改触发语义、文档引用、用户确认时机或模块切换。 | 全 Skill 的任务路由。 | 模拟受影响的单模块与组合请求，核对进入哪个模块、交付什么、何时结束。 |

## 视频制作与配置

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [production.md](production.md#批量生成) | 提供生成清单和工程配置入口。清单以 `ratio`、`durationSeconds`、`bestPhotoCount` 等字段描述单款视频。 | 改某款的最佳照片数、画幅、时长、底稿或正式音轨。已有工程同步核对生成的 `video-config.json` 与相关节点。 | 单款。最佳照片数还可能影响该款排版、帧位及组合任务所用的拍摄日期。 | 按受影响的张数预览，核对选片和时间轴。重新渲染样片并做[成品自检](production.md#交付前核对)。 |
| [create-templates.mjs](../scripts/create-templates.mjs) | 校验清单，按 `family` 复制底稿，写入工程配置、`Visuals` 导出和工程 README。 | 改生成默认值、工程结构或底稿文件清单。 | 新生成的工程。 | 生成一份受影响的工程，核对目录、配置和渲染入口。 |
| [package-template.mjs](../scripts/package-template.mjs)、[template-files.mjs](../scripts/template-files.mjs) | 按工程依赖与已确认资源打包源码 ZIP，重新解压复检清单、字节与哈希。 | 改文件筛选、ZIP 打包、归档检验或体积报告。 | 视频源码交付。样片和封面文件独立交付。 | 用[自动打包命令](production.md#自动打包与复检)检查实际 ZIP，再用解压工程验证受影响的运行入口。 |
| [video-format.ts](../assets/remotion/src/video-format.ts)、[spec.ts](../assets/remotion/src/spec.ts) | 前者定义公共画幅、像素和帧率，后者校验工程配置并向渲染层提供参数。 | 改公共画幅映射、固定帧率或渲染参数读取。同步核对[视频规格说明](production.md#视频规格)、[分帧说明](cloud-drive-timing.md)和[工程 README 底稿](../assets/project-readme.md)。 | 采用公共规格的生成、渲染和成品校验。已有工程需同步相关配置。 | 核对清单和工程配置一致，按实际 MP4 验证画幅、像素、帧率、时长和关联节点。 |
| [select-images.ts](../assets/remotion/src/select-images.ts) | 定义公共输入张数校验和按最佳照片数等距抽样。 | 改通用输入范围或选片规则。改规则时同步核对 [Skill 共用规则](../SKILL.md#各款共用规则)。 | 本地导入、直接渲染、组合选片及使用公共张数约束的模块。 | 按改动核对边界、抽样顺序和首尾。验证成片与副标题采用同一批入选照片。 |
| [layout.ts](../assets/remotion/src/layout.ts) | 根据画布和入选张数计算宫格行列、卡位及居中。 | 改间距、卡位、密度或末行排布。 | 使用宫格布局的模板。单款视觉需求可在该款工程改。 | 查看受影响的张数和版式切换点。 |
| [animation.ts](../assets/remotion/src/animation.ts)、[grid-timing.ts](../assets/remotion/src/grid-timing.ts) | 前者实现宫格入场和全屏切换。后者给宫格渲染、生成的 `grid-stable` 和 `temp004` 定位程序提供阶段计算。 | 改动效、停留时机、阶段帧位或切换节奏。 | 宫格底稿及复用阶段计算的封面定位。 | 查入场、完整宫格、首个全屏的关键画面。重新抽帧核对封面。 |
| [PhotoGrid.tsx](../assets/remotion/src/PhotoGrid.tsx)、[PhotoSequence.tsx](../assets/remotion/src/PhotoSequence.tsx)、[FullscreenPhoto.tsx](../assets/remotion/src/FullscreenPhoto.tsx) | 分别实现宫格画面、纯全屏轮播、两种底稿共用的全屏显示与补边。 | 改卡片样式、全屏轮播或原比例展示。只改某款时使用该款工程内的视觉组件。 | 修改单款副本只影响该款，修改共享底稿影响采用它的工程。 | 用相关输入张数和照片比例预览，确认样式、裁切和节奏。 |
| [PhotoMotion.tsx](../assets/remotion/src/PhotoMotion.tsx) | 校验并选取运行时图片，挂载模板的 `Visuals` 和音轨。 | 改公共渲染输入或音轨挂载。 | 两种底稿共用的渲染外层。 | 从受影响的渲染入口输入实际素材，核对选片和音轨。 |

## 封面抽帧程序制作

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [封面程序说明](../modules/cover-frame-resolver/README.md#统一程序接口)、[preview-cover.mjs](../modules/cover-frame-resolver/scripts/preview-cover.mjs) | 定义 `resolveCoverFrame` 接口。预览脚本用给定程序和已有 MP4 抽取 JPG。 | 为该款工程编写或更新 `cover/cover-resolver.mjs`，或改制作端预览命令。 | 单款程序影响该款。预览命令变更影响制作端使用。 | 用[实际视频预览](../modules/cover-frame-resolver/README.md#使用实际视频预览)确认 JPG 和零基帧号。动态程序按改动复核不同入选张数或时长。 |
| [temp004 的 cover-resolver.mjs](../assets/remotion/cover/cover-resolver.mjs) | 读取实际 `grid-stable`，或复用宫格阶段计算定位完整宫格。 | 改 `temp004` 目标帧，或参考该实现编写其他模板的独立程序。 | 当前注册的 `temp004`。 | 用该款样片核对目标画面，并从注册表入口验证接入调用。 |

## 作品信息生成

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [rules.md](../modules/work-metadata-cover/rules.md#标题)、[generate-metadata.mjs](../modules/work-metadata-cover/scripts/generate-metadata.mjs) | 前者记录业务口径，后者按标题模式和图片集名称计算主标题。 | 改公共主标题来源或回退行为。某款在动、静态之间切换时，改其[注册项](../modules/work-metadata-cover/template-registry.json)。 | 公共逻辑影响使用该生成器的作品。单款模式只影响该款。 | 核对动态名称、静态名称和动态来源缺失时的回退。 |
| [rules.md](../modules/work-metadata-cover/rules.md#标题)、[generate-metadata.mjs](../modules/work-metadata-cover/scripts/generate-metadata.mjs) | 根据实际入选照片的 `capturedAt` 计算副标题。 | 改公共拍摄时间解析、年月归类或副标题文案。 | 使用公共副标题算法的作品。 | 用实际入选照片核对同年同月、同年跨月、跨年和无效拍摄日期。 |

## 模板注册表与封面配置

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [template-registry.json](../modules/work-metadata-cover/template-registry.json)、[注册字段规范](../modules/work-metadata-cover/rules.md#模板注册表) | 按 `templateId` 绑定名称、主标题模式、固定封面或视频抽帧配置。 | 新增模板、改某款业务配置或封面。用 `coverRule` 描述画面，用 `coverResolver` 或 `coverSelector` 指定实际定位。 | 对应注册项。已登记程序时由程序决定抽帧位置。 | 核对工程与任务编号一致，用实际 MP4 验证封面。新增编号时核对[注册项测试](../tests/work-metadata-cover.test.mjs)的预期列表。 |
| [registry.mjs](../modules/work-metadata-cover/scripts/registry.mjs) | 检查编号唯一性和字段组合，解析相对注册表目录的资源与程序路径。 | 改注册约束或配置加载。 | 所有使用对应注册表的作品任务。 | 按编号加载受影响的配置，核对路径和无效配置的报错。 |
| [generate-cover.mjs](../modules/work-metadata-cover/scripts/generate-cover.mjs) | 读取固定 JPG，或用已登记程序或旧配置的选择器定位帧位。提供公共抽帧和校验。 | 改封面程序调用、帧位检查或 JPG 校验。 | 制作预览、独立接入和组合任务共用。 | 按受影响的封面类型，验证 JPG 与画布尺寸及配置画面一致。 [封面与自检](../modules/work-metadata-cover/rules.md#封面与自检) |

## 开发接入与作品交付

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [assemble-output.mjs](../modules/work-metadata-cover/scripts/assemble-output.mjs) | 复核模板信息、标题与封面，汇总六字段。独立命令输出含绝对媒体路径的 JSON。 | 改作品交付字段或独立输出格式。同步核对[已有 MP4 接入](../modules/work-metadata-cover/README.md#独立处理已有成片)和[组合结果示例](developer-integration.md#最终结果)。 | 独立和组合交付均调用该汇总逻辑。 | 对照字段、标题与文件路径，确认下游可读取结果。 |
| [run-job.mjs](../scripts/run-job.mjs)、[开发接入说明](developer-integration.md#组合执行) | 编排选片、渲染和自检，按 `generateWorkMetadata` 启用作品流程。组合输出的媒体路径相对 `work.json`。 | 改任务参数、模块编排、组合交付文件或路径格式。 | 使用组合入口的任务。独立模块各自保有调用入口。 | 按受影响分支验收，核对纯视频与组合模式的文件清单以及实际媒体路径。 |

## 测试与验收

| 关键文件 | 核心作用 | 修改场景 | 影响范围 | 验证方式 |
| --- | --- | --- | --- | --- |
| [validate-output.mjs](../scripts/validate-output.mjs) | 用 FFprobe 核对 MP4 的画幅、像素、帧率、帧数、时长和编码。 | 检查成品或改视频规格验收。 | 视频自检和组合验收。 | 按[交付前核对](production.md#交付前核对)运行自检并检查实测规格。 |
| [work-metadata-cover.test.mjs](../tests/work-metadata-cover.test.mjs) | 覆盖标题规则、注册项、定位程序、JPG 和交付汇总。 | 验证业务规则、抽帧或交付接口的相关改动。 | 作品信息与封面模块。 | 在仓库根目录执行 `node --test --test-name-pattern "<用例名称>" tests/work-metadata-cover.test.mjs`，按改动选择用例。 |
| [package-template.test.mjs](../tests/package-template.test.mjs) | 验证正式视频资源保留、非交付文件排除和缺失依赖报错。 | 修改打包筛选或复检机制。 | 视频源码 ZIP。 | 在已安装模板依赖、归档工具可用时运行 `node --test tests/package-template.test.mjs`。 |
| [run-job.mjs](../scripts/run-job.mjs) | 提供视频、封面、作品交付的端到端入口。 | 验收完整链路。 | 选定模板的整条生成链路。 | 按[组合执行](developer-integration.md#组合执行)启用 `generateWorkMetadata: true`，核对 MP4、视频自检、封面 JPG 和六字段作品 JSON。 |
