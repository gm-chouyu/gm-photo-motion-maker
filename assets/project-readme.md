# {{id}}

## 安装与运行

需要 Node.js 22.18 或更新版本，预览与输出使用 Chromium。照片由调用方在运行时提供。本地导入按文件名自然排序，也可通过 `--props` 传入包含 `{ "images": [...] }` 的 JSON 文件。数组顺序是照片展示和等距抽样的依据。照片地址可为浏览器可访问的 HTTP(S) URL 或相对于 `public/` 的路径。

```bash
npm ci
npm run input -- "path/to/photo-folder"
npm run studio -- --props=props/upload.json
npm run render -- out/{{id}}.mp4 --props=props/upload.json
npm run typecheck
```

Windows PowerShell 可用 `npm.cmd`。需要指定已有的 Chrome 时，可在渲染命令追加 `--browser-executable`。

## 技术交接

| 参数 | 当前值 |
| --- | --- |
| 模板编号 | `{{templateId}}` |
| 模板结构 | `{{family}}` |
| Composition | `PhotoMotion`，入口为 `src/index.tsx` |
| 画幅与帧率 | {{width}} × {{height}}，{{ratio}}，30 FPS |
| 成片时长 | {{durationInFrames}} 帧，约 {{durationSeconds}} 秒 |
| 照片输入 | 5–30 张，最佳 {{bestPhotoCount}} 张 |
| 输出 | MP4，H.264 |

输入少于或等于最佳张数时按实际张数排版，超出时按输入顺序等距抽样并保留首尾。单图全屏时清晰前景居中显示完整原图，留边用同一张照片的模糊底层。

{{soundtrack}}

云盘对接可向 Remotion 传入相同的 `{ images }`。鉴权、下载、任务提交和结果回传由调用服务处理。
