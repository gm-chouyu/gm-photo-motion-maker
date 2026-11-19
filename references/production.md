# 制作与验收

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
      "photoFolder": "./materials/travel/photos",
      "audioFile": "./materials/travel/music.mp3"
    },
    {
      "id": "family-sequence",
      "family": "photo-sequence",
      "bestPhotoCount": 6,
      "durationSeconds": 10.5,
      "photoFolder": "./materials/family/photos"
    }
  ]
}
```

- `family` 明确选择底稿。`grid-to-fullscreen` 为宫格入场、停留和全屏三段，`photo-sequence` 为逐张全屏轮播。每款填写已确认的 `bestPhotoCount` 和 `durationSeconds`，时长按 30 FPS 取整，交付时以实际帧数为准。
- `photoFolder` 和 `images` 任选其一，暂时没有照片时两项都可省略。导入时需提供 5–30 张。目录按文件名自然排序，数组按原顺序读取，可混用本地路径和渲染期间可访问的 HTTP(S) URL。相对路径以清单目录为准，Windows 路径可写成 `C:/...`。
- `audioFile` 为可选的本地音轨，留空时生成静音模板。提供音轨时从第 0 帧播放，随成片结束裁切。目录照片或本地图片会复制到对应工程的 `public/uploads`，同时生成 `props/upload.json`。
- 输出目录下已有同名工程时，换一个输出位置或提供新 ID。生成器会在写入前检查全部清单条目。

```powershell
node "<Skill目录>/scripts/create-templates.mjs" "./variants.json" "./generated"
Set-Location "./generated/travel-grid"
npm.cmd ci
npm.cmd run typecheck
npm.cmd run studio -- --props=props/upload.json
npm.cmd run render -- out/preview.mp4 --props=props/upload.json
```

在 macOS 或 Linux 使用 `npm`。渲染需 Chromium。若 Remotion 无法取得浏览器，可用 `--browser-executable` 指向已有的 Chrome。更换素材可执行 `npm run input -- <照片目录>` 或依序传入 5–30 个文件，也可直接传入 `{ "images": [...] }` props 文件，路径以该工程的 `public/` 为基准。交付带素材的模板工程时，在归档中保留对应的 props 和本地图片。

## 复刻其他结构

1. 将参考拆成可验证的阶段和关键帧。为最低 5 张、最佳张数以及每个版式或分组切换点明确照片位置和分帧。
2. 新工程从 `photo-sequence` 底稿起步，在 `src/composition.ts` 导出新的 `Visuals` 组件。外层 `PhotoMotion.tsx` 将共享规则处理过的 `images` 传给该组件。组件按 `images.length` 计算布局、分组和节奏，单图全屏用 `FullscreenPhoto.tsx`。总时长来自 `src/spec.ts`。若新结构有额外阶段或转场，按已确认的时长重新分配帧数，并验证最佳张数时每张都可见。
3. 已有 Remotion 工程可移植 `select-images.ts`、`FullscreenPhoto.tsx` 和对应的输入校验，接到现有 composition 内。批量制作同架构模板时，复用这份已验收的显示组件及其资源，各款填自己的确认值和素材。

## 验收

1. 对每款模板核对最佳张数、总时长和素材映射，运行 `npm run typecheck`。验证 5 张、最佳张数、30 张及跨版式边界的布局。4／31 张应在输入校验时报错。30 张抽到 12 张时，一基序号应为 **1、4、6、9、12、14、17、19、22、25、27、30**。
2. 对比参考和成片的阶段关键帧。少图检查对齐和空位处理。含全屏阶段时，用边缘可辨识的 9:16、3:4、16:9、1:3 图检查铺满、居中留边、原图边缘保留，以及模糊底层随当前图切换。
3. 若输出 MP4，用 `ffprobe` 核对画幅、帧率、帧数、实际时长和音轨。以源码的确认值为准，预览用素材和正式素材分别标清。
