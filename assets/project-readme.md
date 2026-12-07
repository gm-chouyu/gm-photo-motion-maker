# {{id}}

## 安装与运行

需要 Node.js 22.18 或更新版本、Chromium 和 PATH 中的 FFmpeg 及 FFprobe。照片由调用方在运行时提供。本地导入按文件名自然排序。数组顺序是照片展示和等距抽样的依据，地址可为浏览器可访问的 HTTP(S) URL 或相对于 `public/` 的路径。

```bash
npm ci
npm run input -- "path/to/photo-folder"
npm run produce -- props/upload.json out/work
npm run studio -- --props=props/upload.json
npm run render -- out/{{id}}.mp4 --props=props/upload.json
npm run typecheck
```

Windows PowerShell 可用 `npm.cmd`。用一个尚未存在的输出目录运行 `produce`，得到 `video.mp4`、`cover.jpg` 和 `video-check.json`。只预览视频时用 `studio` 或 `render`。生产任务可在输入 JSON 提供 `browserExecutable`，直接预览渲染可追加 `--browser-executable`。

## 技术交接

| 参数 | 当前值 |
| --- | --- |
| 模板编号 | `{{templateId}}` |
| 模板结构 | `{{family}}` |
| Composition | `PhotoMotion`，入口为 `src/index.tsx` |
| 画幅与帧率 | {{width}} × {{height}}，{{ratio}}，30 FPS |
| 成片时长 | {{durationInFrames}} 帧，约 {{durationSeconds}} 秒 |
| 照片输入 | 5–30 张，最佳 {{bestPhotoCount}} 张 |
| 输出 | H.264 MP4、JPG 封面 |

输入少于或等于最佳张数时按实际张数排版，超出时按输入顺序等距抽样并保留首尾。单图全屏时清晰前景居中显示完整原图，留边用同一张照片的模糊底层。

{{soundtrack}}

封面规则位于 `cover/cover.mjs`。开发接入可传 `photos` 数组，每项提供 `source` 和可用于作品信息的 `capturedAt`。自检报告中的 `selectedPhotoIndices` 对应本次实际入选的零基下标。鉴权、下载、任务提交和结果回传由调用服务处理。
