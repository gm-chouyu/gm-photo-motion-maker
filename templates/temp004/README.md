# GridToFullscreen

## 安装与运行

模板预览和渲染需要 Node.js 22.18 或更新版本、Chromium，以及调用方提供的 5–30 张图片。项目自带必需音轨 `public/audio/GridToFullscreen.mp3`，渲染时自动合成。

```bash
npm ci
npm run input -- "path/to/photo-folder"
npm run studio -- --props=props/upload.json
npm run render -- out/grid-to-fullscreen.mp4 --props=props/upload.json
npm run produce -- props/upload.json out/production
npm run typecheck
```

本地导入按文件名自然排序。也可以直接把自己的 JSON 路径传给 `--props`。JSON 包含 `images` 数组，元素为可访问的 HTTP(S) 图片地址或相对于 `public/` 的路径。

Windows PowerShell 可用 `npm.cmd`。如果浏览器下载失败，渲染命令可加 `'--browser-executable=C:/Program Files/Google/Chrome/Application/chrome.exe'` 以使用本机 Chrome。

## 技术交接


### 渲染方式与运行环境

Grid to Fullscreen 是一个 Remotion Composition，代码 ID 为 `PhotoGrid16`，入口为 `src/index.tsx`。React 组件根据当前帧和图片参数生成画面。Chromium 渲染帧，Remotion 调用 FFmpeg 编码 H.264 并合成音频。Studio 用于预览，项目的 `npm run render` 是已经验证的导出入口。

项目锁定 Remotion 和 `@remotion/cli` **4.0.544**、React 和 React DOM **19.2.0**、TypeScript **5.9.3**。安装要求 Node.js **22.18.0 或更新版本**，已在 Windows、Node.js **24.19.0** 和本机 Chrome 下验证。交接源码包包含 `package-lock.json` 和默认音轨，依赖通过 `npm ci` 在目标环境安装。若部署到 Linux 或容器，渲染节点需具备 Chromium 和相应系统依赖。[Remotion 容器部署文档](https://www.remotion.dev/docs/docker)

| 参数 | 当前值 |
| --- | --- |
| 视频画幅 | 1080 × 1920 px，9:16 |
| 帧率与时长 | 30 FPS，480 帧，16.00 秒，帧编号 0–479 |
| 输出 | MP4，H.264 视频，单一音轨 |
| 默认音轨 | `public/audio/GridToFullscreen.mp3`，`Html5Audio` 从第 0 帧播放，随视频结束裁切 |
| 编码实测 | 带音乐的 5 张版为 H.264 `yuvj420p`、AAC 双声道 48 kHz，总大小约 2.94 MB。码率与像素格式沿用当前渲染器的默认值，成片大小随素材变化 |
| 导出备注 | `remotion.config.ts` 在 FFmpeg 命令中移除 Remotion 默认的 `comment`，成片验收时检查容器备注、字幕轨和章节 |

### 图片输入与选图

模板的运行时输入为 `{ images: string[] }`，需要 5–30 个非空图片地址。可传入渲染浏览器可访问的 HTTP(S) 地址，也可以传 `public/` 内的相对路径。数组顺序就是宫格的阅读顺序与全屏顺序。

- 输入 5–12 张时全部使用。输入 13–30 张时，设输入数为 `m`，取 `Math.round(i * (m - 1) / 11)` 对应的图片，`i` 为 0–11。首尾均入选。
- 30 张时，以第 1 张起算，选择第 **1、4、6、9、12、14、17、19、22、25、27、30** 张。

### 版式与动画参数

| 上屏张数 | 列 × 行 | 单格宽 × 高 |
| --- | --- | --- |
| 5–6 | 2 × 3 | 456 × 474 px |
| 7–9 | 3 × 3 | 约 294.67 × 474 px |
| 10–12 | 3 × 4 | 约 294.67 × 370 px |

宫格居中，总宽 940 px，两侧各留 70 px，横纵间距均为 28 px。末行照片不足时居中。底色为 `#fff`，图片圆角 26 px，阴影为 `0 6px 18px rgba(33,23,17,0.12)`。宫格图片使用 `object-fit: cover` 居中裁切。

| 帧区间 | 时间 | 画面与计算规则 |
| --- | --- | --- |
| 0–89 | 0.00–3.00 秒前 | 设上屏数为 `n`，第 `i` 张从 `round(i * 74 / (n - 1))` 帧开始，`i` 从 0 起算。每张入场 16 帧，按同一条缓动曲线淡入，上浮 18 px |
| 90–119 | 3.00–4.00 秒前 | 最后一张在第 90 帧完全归位，完整宫格静止 30 帧 |
| 120–137 | 4.00–4.60 秒前 | 首图从宫格卡位缓动展开，裁切连续过渡到完整原图。其余卡片按与首图的距离错开，逐渐缩小并淡出 |
| 138–479 | 4.60–16.00 秒前 | 第一张完成展开。全屏段保持原分帧，照片下标为 `floor((frame - 120) * n / 360)`，后续照片在各自切换帧直接换图 |

入场进度 `p` 为 `(当前帧 - 开始帧) / 16`，限制在 0–1。不透明度为 `p² × (3 - 2p)`，纵向位移为 `18 × (1 - 不透明度)` px。12 张版全屏每张 30 帧，5 张版每张 72 帧。5 张版的第 5 张从第 408 帧（13.60 秒）开始。

全屏前景使用 `object-fit: contain` 保留完整图片。背景是同一张图，以 `cover` 铺满白底，再放大至 114%、模糊 42 px、以 65% 不透明度叠加。比画布宽的图在上下露出底层，比画布窄的图在左右露出。9:16 图片的前景铺满画面。

### 云盘 API 接入待对齐

当前工程提供模板、Studio 预览和本地渲染命令。云盘的鉴权、下载、任务提交、成片上传和结果返回由外层服务对接，尚待联调。采用服务端 Remotion API 时，将同一份 `{ images }` 作为 `inputProps` 传给 `selectComposition()` 和 `renderMedia()`，并在 `renderMedia()` 显式传入去除视频备注的 FFmpeg 参数处理。[Remotion 传参文档](https://www.remotion.dev/docs/passing-props) · [服务端渲染文档](https://www.remotion.dev/docs/renderer/render-media)

联调时先确认三项接口信息：

1. **输入图片**　云盘提供下载 URL、文件 ID 还是二进制。临时 URL 需在整次渲染期间可用。需要鉴权下载的文件由后端先取回，再提供渲染浏览器可访问的地址。
2. **任务与结果**　确定同步等待还是提交任务后用任务 ID 查询或接收回调。并明确上传接口、返回文件 ID 或下载地址，以及失败响应格式。
3. **运行环境与验收**　确认服务端操作系统、Chromium 可用性、文件大小限制、超时和并发。使用 5、12、30 张各跑一次，其中 5 张版用横图验证模糊留边。用 `ffprobe` 核对 1080 × 1920、30 FPS、480 帧、16 秒、音轨和备注字段，再检查第 90、119、120 帧的实际画面。

### 上线前核对

- **渲染与授权**　模板可在自己的服务器运行 Chromium 和 FFmpeg。云盘 API 凭据用于取图和回传。若部署方适用 Remotion for Automators 公司授权，需在服务端配置 Remotion License Key 并上报渲染用量。按实际部署方和协作方式判断免费资格，开发样例和正式运行分别核对。[Remotion 授权 FAQ](https://www.remotion.dev/docs/license/faq) · [用量上报条款](https://www.remotion.dev/docs/terms)
- **素材和默认值**　生产入口要求请求提供 5–30 张图，取图地址采用云盘许可的域名或服务端暂存路径。渲染入口的默认图片数组为空，每次请求需提供图片。默认 MP3 是模板的必需素材，随包提供，交付前根据实际用途确认音轨的使用范围。
- **运行验证**　现有结果基于 Windows 本地渲染。目标服务环境需要验证可用浏览器、图片下载时效、渲染并发、临时磁盘与清理策略。小体积源码包的大小与部署环境中的浏览器、运行依赖和缓存占用分别核算。

统一生产入口输出 MP4、JPG 封面和规格自检报告。封面使用所有入选照片完整归位的首帧，即第 90 帧（零基，3.00 秒）。输入少于 12 张时展示全部，超出时展示等距选出的 12 张。
