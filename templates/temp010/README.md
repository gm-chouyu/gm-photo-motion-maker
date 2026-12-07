# 归档岁月

## 安装与运行

需要 Node.js 22.18 或更新版本，预览与输出使用 Chromium。照片由调用方在运行时提供，源码包不包含试用照片。

```bash
npm ci
npm run input -- "path/to/photo-folder"
npm run studio -- --props=props/upload.json
npm run render -- out/archived-years.mp4 --props=props/upload.json
npm run produce -- props/upload.json out/production
npm run typecheck
```

Windows PowerShell 可用 `npm.cmd`。本地导入按文件名自然排序，也可通过 `--props` 传入 `{ "images": [...] }` JSON。数组顺序是照片展示和等距抽样的依据；照片地址可为浏览器可访问的 HTTP(S) URL 或相对于 `public/` 的路径。需要指定已有 Chrome 时，可在渲染命令追加 `--browser-executable`。

## 输入与画面规则

- 输入 5–30 张，最佳 11 张。少于 5 张时补图，超过 30 张时先缩到范围内。
- 不超过 11 张时全部使用；超过 11 张时按 `Math.round(i * (m - 1) / 10)` 等距抽样，保留首尾及相对顺序。
- 每张照片先在一个 9:16 舞台内等比铺满并居中裁切，不拉伸变形，再应用到相框照片窗口。已经是 9:16 的照片不额外改变比例，横图和其他竖图会裁掉溢出部分。
- 照片在各自卡位内缓慢推近。首张用 8 帧缓动完成透视入场，其余照片直接切镜；透明相框逐字书写，每张照片重新开始。

## 时序与资源

| 参数 | 当前值 |
| --- | --- |
| Composition | `PhotoMotion`，入口为 `src/index.tsx` |
| 画幅与帧率 | 1080 × 1920，9:16，30 FPS |
| 成片总时长 | 750 帧，25 秒 |
| 固定片头 | 第 0–89 帧，共 90 帧 / 3 秒 |
| 照片区 | 第 90–749 帧，共 660 帧 / 22 秒 |
| 最佳 11 张 | 每张 60 帧 / 2 秒；首张从第 90 帧开始，第二张从第 150 帧开始，末张从第 690 帧开始 |
| 最少 5 张 | 每张 132 帧 / 4.4 秒 |
| 其他张数 | 660 帧按实际张数均分，余数帧从前向后各加 1 帧 |
| 输出 | MP4，H.264 + AAC |

首张相框保留 60 帧完整书写，后续相框在 45 帧内写完，余下时间展示完整文字。最佳 11 张时，后续照片写完后各停 15 帧。正式资源包括 `public/video/intro.mp4`、透明 VP9 `public/video/frame.webm`、`public/images/` 中的背景与相框末帧，以及 `public/audio/soundtrack.mp3`。BGM 从第 0 帧播放并随成片裁切，不混入片头或相框视频自带的音轨。

主要可编辑代码为 `src/ArchivedYears.tsx`。`video-config.json` 配置最佳张数、总帧数、音轨和封面节点，`src/PhotoMotion.tsx` 负责输入校验、共享选图与运行时照片解析。云盘对接可传入相同的 `{ images }`；鉴权、下载、任务提交和结果回传由调用服务处理。

统一生产入口输出 MP4、JPG 封面和规格自检报告。封面取信纸刚抽出、向外飞起的第 58 帧（零基，约 1.93 秒）。
