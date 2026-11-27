# 制作与交付

## 批量生成

使用项目约定的 Node.js 22.18 或更新版本。准备 UTF-8 JSON 清单，每个 `id` 对应一个独立工程。下例只示意字段，实际使用时填入已确认的值。

```json
{
  "variants": [
    {
      "id": "travel-grid",
      "family": "grid-to-fullscreen",
      "bestPhotoCount": 12,
      "durationSeconds": 16,
      "audioFile": "./materials/travel/music.mp3"
    },
    {
      "id": "family-sequence",
      "family": "photo-sequence",
      "bestPhotoCount": 6,
      "durationSeconds": 10.5
    }
  ]
}
```

- `family` 明确选择底稿。`grid-to-fullscreen` 为宫格入场、停留和全屏三段，`photo-sequence` 为逐张全屏轮播。每款填写已确认的 `bestPhotoCount` 和 `durationSeconds`，时长按 30 FPS 取整，交付时以实际帧数为准。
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
2. 新工程从 `photo-sequence` 底稿起步，在 `src/composition.ts` 导出新的 `Visuals` 组件。外层 `PhotoMotion.tsx` 将共享规则处理过的 `images` 传给该组件。组件按 `images.length` 计算布局、分组和节奏，单图全屏用 `FullscreenPhoto.tsx`。总时长来自 `src/spec.ts`。若新结构有额外阶段或转场，按已确认的时长重新分配帧数，并验证最佳张数时每张都可见。
3. 已有 Remotion 工程可移植 `select-images.ts`、`FullscreenPhoto.tsx` 和对应的输入校验，接到现有 composition 内。批量制作同架构模板时，复用这份已验收的显示组件及其资源，各款填自己的确认值和素材。

## 模块复用

- 先复用共享选图和全屏组件，再判断哪些布局算法、动画效果、转场机制和视觉组件可用于其他模板。布局模块接收入选张数、画布和间距等参数，动画与转场接收当前帧、阶段起止帧及动效参数，视觉组件接收素材与样式参数。模板名称、素材路径和专属时间轴留在各款的配置或编排组件中。
- 将已验收且能独立配置的模块放入共享底稿，记录其输入、输出、默认参数、依赖和可直接复用的场景。把模块及其必要依赖接入相关模板的生成或渲染入口，避免在多款工程中重复复制逻辑。
- 在实际模板里检查 5 张、最佳张数、30 张、版式切换点和转场边界。涉及尺寸比例的视觉组件同时核对竖图、横图和窄图。共享模块变更后，通过现有入口验证受影响的模板。

## 交付目录

按 GridToFullscreen 的源码交接格式组织，每款一个目录。需要压缩时，以此目录为 ZIP 唯一顶层。

```text
<模板名>/
  .gitignore
  README.md
  package.json
  package-lock.json
  remotion.config.ts
  tsconfig.json
  scripts/
  src/
  public/
    audio/
```

- `public/` 只收运行必需且正式确认的资源。静音且无静态资源时可省略。保持入口、锁文件和资源相对路径可用。
- 在生成的 `README.md` 补齐该款输入输出约定、阶段及帧区间、主要动效和版式参数。仅记录已知的实测信息。
- 打包时按实际文件清单核对。排除 `public/uploads/`、预览使用的照片与音轨、`props/`、`out/`、测试文件、安装依赖、缓存、调试日志、批量清单和参考原型。以工作副本保存试用材料。

## 交付前核对

1. 核对最佳张数、总时长、选图、分帧和必要资源路径。按 5 张、最佳张数、30 张及实际版式边界核对布局逻辑。4／31 张应在输入校验时报错。30 张抽到 12 张时，一基序号应为 **1、4、6、9、12、14、17、19、22、25、27、30**。
2. 若需求包含预览或成片，再按需要查看阶段关键帧。含全屏阶段时核对 9:16、3:4、16:9、1:3 的留边方向和清晰前景。交付 MP4 时检查画幅、帧率、帧数、音轨及导出的备注字段。
