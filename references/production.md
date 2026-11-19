# 制作与验收

## 批量生成

使用项目约定的 Node.js 22.18 或更新版本。准备 UTF-8 JSON 清单，每个 `id` 对应一个独立工程。下例只示意字段，实际使用时填入已确认的值。

```json
{
  "variants": [
    {
      "id": "travel-grid",
      "bestPhotoCount": 12,
      "durationSeconds": 16,
      "photoFolder": "./materials/travel/photos",
      "audioFile": "./materials/travel/music.mp3"
    },
    {
      "id": "family-grid",
      "bestPhotoCount": 6,
      "durationSeconds": 10.5,
      "images": ["./materials/family/cover.jpg", "./materials/family/group.jpg"]
    }
  ]
}
```

- `photoFolder` 和 `images` 任选其一，暂时没有照片时两项都可省略。目录按文件名自然排序，数组按原顺序读取，可混用本地路径和渲染期间可访问的 HTTP(S) URL。相对路径以清单目录为准，Windows 路径可写成 `C:/...`。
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

在 macOS 或 Linux 使用 `npm`。渲染需 Chromium。若 Remotion 无法取得浏览器，可用 `--browser-executable` 指向已有的 Chrome。更换素材可执行 `npm run input -- <照片目录>` 或依序传入单张或多张文件，也可直接传入真实的 `{ "images": [...] }` props 文件，路径以该工程的 `public/` 为基准。交付带素材的模板工程时，在归档中保留对应的 props 和本地图片。

## 版式与时序

- 参考宫格为白底、宽 940 px、左右各留 70 px、间距 28 px、圆角 26 px。5–6 张为两列，7–9 张为三列三行，10–12 张为三列四行。1–4 张时按实有数量收拢布局，超过 12 张的最佳张数逐步增加列数且保持网格在画布内。
- 参考成片 480 帧时，0–89 帧为入场，90–119 帧为完整宫格，120–479 帧为全屏。其他时长默认使用 3/16 和 4/16 的总帧位置作为完整宫格和全屏起点，并在极短时长下调整分配。总帧数至少为 `K + 2`，保证入场和宫格停留各占至少一帧，每张入选照片都能进入全屏。
- 全屏段共 `T` 帧，入选 `n` 张。段内第 `f` 帧显示第 `Math.floor(f * n / T)` 张，零基计数，单图时覆盖整个全屏阶段。

## 验收

1. 对每款模板核对最佳张数、总时长和素材映射，运行 `npm run typecheck`。检查可接受范围内的最少张数、最佳张数和超量输入。参考样件的 30 张抽到 12 张时，一基序号应为 **1、4、6、9、12、14、17、19、22、25、27、30**。
2. 查看完整宫格帧、首个全屏帧和切换帧。少图排版检查整格及末行的对齐。用边缘可辨识的 9:16、3:4、16:9、1:3 图检查铺满、居中留边、原图边缘保留，以及模糊底层随当前图切换。
3. 若输出 MP4，用 `ffprobe` 核对画幅、帧率、帧数、实际时长和音轨。以源码的确认值为准，预览用素材和正式素材分别标清。
