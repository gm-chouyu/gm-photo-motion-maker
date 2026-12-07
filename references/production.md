# 制作与交付

## 视频规格

统一为 MP4、H.264、30 FPS。先选输出比例，工程生成时同步记录比例和像素。旧清单省略比例时沿用 9:16。

| 输出比例 | 像素 | 当前模板管理表 |
| --- | --- | --- |
| 9:16 | 1080 × 1920 | 已使用 |
| 16:9 | 1920 × 1080 | 已使用 |
| 3:4 | 1080 × 1440 | 已使用 |
| 4:3 | 1440 × 1080 | 已定义的输出规格 |
| 1:1 | 1080 × 1080 | 表字段已提供选项 |

输入照片可混用原始画幅和像素。单图全屏时用清晰、居中的完整原图，较宽照片填充上下，较窄照片填充左右。其他布局按模板设计裁切或排版。

## 批量生成

使用项目约定的 Node.js 22.18 或更新版本。准备 UTF-8 JSON 清单，每个 `id` 对应一个独立工程。下例只示意字段，实际使用时填入已确认的值。

```json
{
  "variants": [
    {
      "id": "travel-grid",
      "templateId": "temp004",
      "family": "grid-to-fullscreen",
      "ratio": "9:16",
      "width": 1080,
      "height": 1920,
      "bestPhotoCount": 12,
      "durationSeconds": 16,
      "audioFile": "./materials/travel/music.mp3"
    },
    {
      "id": "family-sequence",
      "family": "photo-sequence",
      "ratio": "3:4",
      "bestPhotoCount": 6,
      "durationSeconds": 10.5
    }
  ]
}
```

- `family` 明确选择底稿。`grid-to-fullscreen` 为宫格入场、停留和全屏三段，`photo-sequence` 为逐张全屏轮播。每款填写已确认的 `bestPhotoCount` 和 `durationSeconds`，时长按 30 FPS 取整，交付时以实际帧数为准。
- `templateId` 是接入编号，省略时使用工程名 `id`。`width`、`height` 可由 `ratio` 自动填充。手填时两者必须与标准一致。生成的 `video-config.json` 同时记录比例和像素。
- `audioFile` 仅用于嵌入已确认的正式音轨，留空时生成静音模板。相对路径以清单目录为准，Windows 路径可写成 `C:/...`。成片音轨从第 0 帧播放，随成片结束裁切。
- 清单只填写模板参数和正式音轨。用户照片由运行环境传入，试用照片通过预览用工作副本导入。
- 输出目录下已有同名工程时，换一个输出位置或提供新 ID。生成器会在写入前检查全部清单条目。

```powershell
node "<Skill目录>/scripts/create-templates.mjs" "./variants.json" "./generated"
Set-Location "./generated/travel-grid"
npm.cmd ci
npm.cmd run typecheck
```

在 macOS 或 Linux 使用 `npm`。需要预览或导出时，按各款 `README.md` 的命令在工作副本执行。在副本可用 `npm run input -- <照片目录>` 或依序传入 5–30 个文件。云盘调用方传入 `{ "images": [...] }`，支持浏览器在整个任务期间可访问的 HTTP(S) 地址，也可用相对于 `public/` 的素材路径。目录导入按文件名自然排序，数组保留传入顺序。鉴权和结果回传由接入方处理。

## 复刻其他结构

1. 将参考拆成可验证的阶段和关键帧。为最低 5 张、最佳张数以及每个版式或分组切换点明确照片位置和分帧。
2. 新工程从 `photo-sequence` 底稿起步，在 `src/composition.ts` 导出新的 `Visuals` 组件。外层 `PhotoMotion.tsx` 将共享规则处理过的 `images` 传给该组件。组件按 `images.length` 和画布计算布局、分组和节奏，单图全屏用 `FullscreenPhoto.tsx`。时长与画布由 `video-config.json` 提供。新结构的阶段和转场按已确认的时长分配帧数，并验证最佳张数时每张都可见。
3. 已有 Remotion 工程可移植 `select-images.ts`、`FullscreenPhoto.tsx` 和对应的输入校验，接到现有 composition 内。批量制作同架构模板时，复用这份已验收的显示组件及其资源，各款填自己的确认值和素材。

## 模块复用

- 先复用共享选图和全屏组件，再判断哪些布局算法、动画效果、转场机制和视觉组件可用于其他模板。布局模块接收入选张数、画布和间距等参数，动画与转场接收当前帧、阶段起止帧及动效参数，视觉组件接收素材与样式参数。模板名称、素材路径和专属时间轴留在各款的配置或编排组件中。
- 将已验收且能独立配置的模块放入共享底稿，记录其输入、输出、默认参数、依赖和可直接复用的场景。把模块及其必要依赖接入相关模板的生成或渲染入口，避免在多款工程中重复复制逻辑。
- 在实际模板里检查 5 张、最佳张数、30 张、版式切换点和转场边界。涉及尺寸比例的视觉组件同时核对竖图、横图和窄图。共享模块变更后，通过现有入口验证受影响的模板。

## 统一生产入口

视频迭代继续用工程内的 `npm run studio` 或 `npm run render`。预览通过后，引导制作人员选择代表画面，并按[工程内封面生成](cover-generation.md)完成配置。已有工程可用[适配命令](cover-generation.md#适配已有模板)补齐生产入口，继续复用已有源码、时间轴和样片。

正式生产在模板工程目录执行。需要已安装的锁定依赖、Chromium，以及 PATH 中的 FFmpeg 和 FFprobe。

```powershell
npm.cmd ci
npm.cmd run input -- ./photos
npm.cmd run produce -- ./props/upload.json ./out/work-001
```

云盘任务也可用 `job.json` 传入有序的 `photos` 数组，每项含 `source`，需要作品标题时同时提供 `capturedAt`。仍支持本地导入产生的 `images` 数组。照片地址沿用相对 `public/` 的路径或浏览器可访问的 URL。指定 Chrome 时可在输入 JSON 提供 `browserExecutable`。

使用尚未存在的输出目录。工程使用同一份入选照片和实际时间轴，输出 `video.mp4`、`cover.jpg` 与 `video-check.json`。报告保存实测规格、封面帧位（固定 JPG 为 `null`）和 `selectedPhotoIndices`。作品接入使用下标对应的照片。 [接入说明](developer-integration.md)

## 交付目录

| 交付文件 | 内容 |
| --- | --- |
| 模板源码 ZIP | 完整的 MP4 与 JPG 生产工程，包含封面选帧逻辑和正式依赖 |
| MP4 样片 | 实际生成的视频，供评审 |
| JPG 封面 | 同一次生产得到的封面，供评审 |

每款工程为源码 ZIP 的唯一顶层。以 GridToFullscreen 的结构为例。

```text
<模板名>/
  .gitignore
  README.md
  package.json
  package-lock.json
  video-config.json
  remotion.config.ts
  tsconfig.json
  scripts/
  src/
  cover/
    cover.mjs
  public/
    audio/
```

- 包含运行入口、源码、封面模块、配置、依赖和锁文件、必要脚本及 README。正式片头、片尾、音轨、字体、固定封面和图形按实际运行引用随工程交付，保留相对路径。无静态渲染资源时可省略 `public/`。
- 样片 MP4 和生成的 JPG 单独交付。上传测试照片、预览、渲染输出、缓存、日志和已安装依赖在工作副本管理。
- 在生成的 `README.md` 补齐该款输入输出约定、阶段及帧区间、主要动效和版式参数。仅记录已知的实测信息。

## 自动打包与复检

由 Skill 在仓库根目录调用打包脚本。复用工程安装的 TypeScript 和系统归档工具，支持 `bsdtar`（如 Windows 自带的 `tar.exe`）或 `zip` 与 `unzip`。

```powershell
node scripts/package-template.mjs ./generated/travel-grid ./delivery/travel-grid.zip
```

脚本从工程入口和运行脚本追踪本地依赖，收集音轨配置、`staticFile()` 字面路径、相对 `new URL()` 及 CSS 本地引用。运行时拼出的正式资源由 Skill 从源码和使用场景确认，再以工程相对路径附在命令末尾。以下示例为动态访问的正式片头和字体补充路径。

```powershell
node scripts/package-template.mjs ./generated/travel-grid ./delivery/travel-grid.zip public/intro/opening.mp4 public/fonts/title.woff2
```

脚本先检查生产和封面入口、视频配置、锁文件及可解析的运行依赖，筛除测试素材、成片和已经生成的封面 JPG。它从临时区打包，重新解压 ZIP，按真实清单核对唯一顶层、文件大小和 SHA-256，通过后产出 ZIP。遇到缺失依赖、错误分类或清单不符，Skill 应定位具体路径，调整资源引用或工作副本，再用新 ZIP 名重新打包复检。

报告记录 ZIP 名称和实际字节数（`archiveBytes`）、入包清单、复检结果、最大入包和排除项、动态资源引用位置。打包前体积以 `scannedProjectBytes` 为准，跳过的依赖、Git 目录及链接列在 `skipped`。检查大文件时结合引用和用途区分正式运行素材与渲染成品。反馈 ZIP 大小、完整性、排除项、大文件的实际用途及最终通过情况。

## 交付前核对

1. 核对最佳张数、总时长、选图、分帧和必要资源路径。按 5 张、最佳张数、30 张及实际版式边界核对布局逻辑。4／31 张应在输入校验时报错。30 张抽到 12 张时，一基序号应为 **1、4、6、9、12、14、17、19、22、25、27、30**。
2. 对最终 MP4 运行以下命令。由 FFprobe 读取实际画幅、像素、时长、帧率、帧数和编码，并与工程配置核对。张数来自真实任务输入。报告同时提供工程和视频路径。组合命令会自动产出 `video-check.json`。
3. 同时查看阶段关键帧。含全屏阶段时用 9:16、3:4、16:9、1:3 等输入核对留边方向、原图完整性和前景清晰度。按交付要求核对音轨及 MP4 备注字段，并按[封面验收](cover-generation.md#封面验收和管理表)确认目标画面。
4. 在独立目录解压源码 ZIP，使用该工程自己的入口和必要依赖生成 MP4 与 JPG。报告实际运行结果和 ZIP 检查状态。

~~~powershell
node scripts/validate-output.mjs ./generated/travel-grid/video-config.json ./generated/travel-grid/out/travel-grid.mp4 12
~~~
