# 工程内封面生成

模板制作人员确认目标画面，Skill 负责分析时间轴、实现和验证定位。封面规则随模板工程维护，由生产入口和制作预览共用。

## 选择和预览

视频预览确定后，询问用户希望展示第一张照片、完整排列还是某个动画画面。目标未定时，从实际样片抽出适合对比的候选画面，请用户选择。每款在 `cover/cover.mjs` 配置最终选择。在工程目录可直接用已有视频试出封面。

```powershell
npm.cmd run cover:preview -- job.json sample.mp4 cover-preview.jpg
```

用实际成片对应的输入和工程配置运行预览，随后运行[统一生产入口](production.md#统一生产入口)一并验收。

## 工程内封面规则

每款 `cover/cover.mjs` 导出一个 `cover` 对象，可选以下形式之一。

**固定零基帧。** 以最终 MP4 首帧为零基帧 0，包含片头偏移。

```js
export const cover = {coverMode: 'video_frame', coverSelector: {frame: 0}};
```

**动态抽帧。** 保留原有 `resolveCoverFrame` 契约，接收 `{video, selectedPhotos, videoConfig, keyframes}`，返回 `{frame}` 或对应的 Promise。实际入选照片按渲染顺序传递，`video` 来自实测成片。可导入本款时间轴函数，也可用 `coverSelector: {keyframe: '节点名'}` 读取已经提供的实际零基帧。稳定节点可放在工程配置，任务动态节点放在输入的 `keyframes`，同名时工程值优先。宫格底稿通过共享的 `getGridTiming` 直接计算完整宫格首帧。 [宫格参考款](grid-to-fullscreen.md)

```js
import {resolveCoverFrame} from './cover-resolver.mjs';

export const cover = {coverMode: 'video_frame', resolveCoverFrame};
```

**固定封面。** 正式 JPG 由工程相对路径引用，画布尺寸与成片一致。

```js
export const cover = {coverMode: 'fixed', coverAsset: new URL('./assets/poster.jpg', import.meta.url)};
```

[工程内封面工具](../assets/remotion/scripts/generate-cover.mjs)统一校验帧位、执行 FFmpeg 抽帧或读取固定 JPG，并核对输出格式和尺寸。制作验收需目视确认画面内容。运行时引用的定位程序、时间轴和固定 JPG 会进入源码 ZIP。

## 适配已有模板

从 Skill 根目录运行以下命令，为符合现有工程结构的模板补齐生产脚本和封面入口。

```powershell
node scripts/setup-production.mjs ./已有模板目录
```

适配会保留 `src/`、已有 `video-config.json`、依赖锁文件和封面模块。旧工程若缺工程配置，依据实际代码及样片填写已有配置字段，将配置路径追加到命令末尾。生产沿用 `package.json` 的 `remotion render <入口> <Composition ID>`，输入统一提供 `images`。已收到旧定位文件时，可先放到工程 `cover/cover-resolver.mjs` 供适配识别。具备共享时间轴的宫格底稿使用完整宫格首帧，其余底稿提供成片首帧作为起点。自定义模板按用户确认的画面完成该款规则，再用现有样片复核。

以下是旧注册表移出的画面要求。用它们核对已有工程的业务意图，实际帧位由对应工程提供。

| 模板 | 旧画面要求 | 对照节点 |
| --- | --- | --- |
| temp001、temp007 | 第一张照片稳定时 | `first-photo-stable` |
| temp002、temp006 | 第一帧 | 零基帧 0 |
| temp003 | 所有照片完成环绕排列时 | `ring-complete` |
| temp004 | 完整宫格 | 16 秒参考款零基帧 90，由共享时间轴计算 |
| temp005 | 所有照片完成展示时 | `all-photos-shown` |
| temp008 | 第一张照片滑块切到正中间时 | `first-slider-centered` |
| temp009 | 第一张照片在中间放到最大时 | `first-photo-largest` |
| temp010 | 信封刚打开时 | `envelope-open` |

## 封面验收和管理表

按模板规则核对画面、零基帧位、JPG 画幅和清晰度。动态封面用不同入选张数验证，时长或实际节点会变化时也验证相应输入。制作方交付源码 ZIP、MP4 样片和 JPG 封面，在飞书模板管理表用「作品封面」记录结果，用「作品封面抽帧规则」记录业务要求和验收依据。封面程序随源码 ZIP 交付。
