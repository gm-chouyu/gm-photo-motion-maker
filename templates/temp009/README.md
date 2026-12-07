# temp009 · ins 风照片墙

20 秒竖屏 Remotion 模板。前 3 秒，照片卡快速划过并连续减速，首张停在正中。后 17 秒按入选张数均分，每张到位后明显放大、慢慢回弹，再滑到下一张。

## 输入与选图

- 输入 **5–30 张**照片（`images` prop：HTTP(S) URL 或相对 `public/` 的路径）。
  导入与渲染入口均校验范围，4 张 / 31 张直接报错。
- 最佳 **7 张**：输入 5–7 张时全部使用。输入 8–30 张时等距抽取 7 张，零基下标为
  `Math.round(i * (m - 1) / 6)`，其中 `m` 为输入张数。首尾照片均入选，保留输入顺序，片头与主段使用同一组照片。
  输入 30 张时，入选序号为 1、6、11、16、20、25、30（从 1 起算）。
- 照片在相框窗口内 **1:1** 展示：`src/use-square-crop.ts` 以 96px 梯度能量 + 中心先验
  在长边滑动正方形窗口，`objectFit: cover` + `objectPosition` 保留主体裁切。

## 输出规格

- 1080 × 1920（9:16）、30 FPS、**600 帧 = 20 秒**、H.264 + AAC。
- 背景：`public/bg/background.png`（上传蓝色背景，cover 铺满）+ 两层极淡的光晕渐变。
- 相框：`public/frames/ins-frame.png`，由上传素材 v2 `透明社交照片框2.png`（1060×1324，
  header 带手写体标题）预处理而来：擦除 footer 烘焙数字（图标保留不动）、
  竖向微拉伸 1060/1028 使透明窗口恰为 1:1（原生宽度已足够，渲染 620 宽为 downsampling）。
  窗口顶边 165px、边长 1060px（实测）。
- 互动数字：点赞 / 评论 / 转发图标后为**随机四位数**（1000–9999），
  mulberry32 种子 `Math.imul(index + 1, 0x9E3779B1) >>> 0`，同一张照片全程稳定。
  数字与三个图标共用一条水平中心线（实测图标中心均值 y=1250.17 / 1324 = 0.94423，
  拉伸比在分子分母抵消），字号 ≈27.7px，保证图标与数字严格水平对齐。
- BGM 使用 `peach-cobbler-static.mp3` 的开头 20 秒，保留原速，18–20 秒淡出。模板内路径为 `public/audio/soundtrack.mp3`。

## 时间轴（帧，m 为选入张数）

卡片列表为照片的 3 份副本；滚动位置 `s`（浮点下标）增大 = 内容下移
（新卡从顶部进入、旧卡从底部退出）。卡片 i 顶边 `y = 960 - CARD_H/2 + (i - s) * PITCH`。

- **0–89（片头 3 秒）**：用一条三次贝塞尔曲线连续减速。高速时周边卡片略小、略淡，随着滚动放缓恢复；第 90 帧第一张居中。
- **90–599（主段 17 秒）**：每张分到 `510 / m` 帧。7 张时每张约 2.43 秒，5 张时每张 3.4 秒，包含居中和移动时间。7 张时，回弹结束后约静停 0.40 秒，再用约 0.63 秒滑向下一张。末张居中收尾。
- **弹性放大**：居中后约 0.33 秒达到 1.62 倍，接近画布宽度。上下相邻卡片同步缩至 54%，各向外退 60 像素。三张卡片一起慢慢复原，中心卡片轻回弹后再滚动，总计约 1.40 秒。
- **封面**：抽取首张卡片居中且达到最大尺寸的零基第 **100 帧**（3.33 秒）。封面定位和动效共用 `src/timing.ts`。

## 版式参数（src/ins.ts）

- 卡片宽 620（= 画布宽 × 0.574，与参考样片一致）、高 ≈798.5；窗口 620×620、顶边 ≈96.5。
- 卡间距 170 → PITCH ≈968.5；卡片水平居中。
- 数字落位（相对卡片比例）：left 0.09906 / 0.29057 / 0.49434，top 0.94423（图标中心线），
  字号 ≈27.7px，色 `#37373d`（实测自素材v2 footer）。

## 运行

```bash
npm ci
npm run input -- <照片目录或5–30个文件>   # 生成 props/upload.json
npm run studio -- --props=props/upload.json
npm run render -- --props=props/upload.json
npm run produce -- props/upload.json out/production
npm run typecheck
```

渲染入口为 `src/index.tsx`，保留 Composition ID `Ins15`。画幅和时长由 `video-config.json` 提供。
`src/PhotoMotion.tsx` 负责输入校验、选片和音轨，`src/InsShow.tsx` 负责信息流动效，`src/InsCard.tsx` 负责相框和裁切。

生产命令生成 `video.mp4`、`cover.jpg` 和 `video-check.json`。要用已有成片预览封面，在工程目录执行 `npm run cover:preview -- props/upload.json sample.mp4 cover-preview.jpg`。
