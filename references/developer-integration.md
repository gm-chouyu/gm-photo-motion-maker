# 智云相册接入

## 制作与接入分工

- 制作方交付源码 ZIP、实际 MP4 样片和 JPG 封面。每款在源码内维护封面规则，并用飞书模板管理表的「作品封面」与「作品封面抽帧规则」记录结果与验收依据。 [交付目录](production.md#交付目录)
- 开发方按 `templateId` 定位部署的模板工程，运行其统一入口，用真实入选照片和返回的两份媒体汇总作品。模板注册表维护身份及标题规则。应用鉴权、素材准备、接口接入、生产联调和结果上传由项目开发方负责。 [业务规则](../modules/work-metadata-cover/rules.md)
- `temp005` 的管理表「最佳照片数」记录为 5，旧制作要求文字曾写最多选 10 张。该款按实际选片输出计算标题，确认制作口径后同步工程配置。

## 调用模板工程

按模板编号部署解压后的工程，例如 `templates/temp004/`。安装工程锁定依赖，并确认 Node.js、Chromium、FFmpeg 和 FFprobe 可用。工程的 `video-config.json` 中 `templateId` 应与任务一致。

从对应工程目录一次调用。

```powershell
npm.cmd run produce -- ./job.json ./out/work-001
```

读取 `video.mp4`、`cover.jpg` 和 `video-check.json`。用报告里的 `selectedPhotoIndices` 从原始有序照片取出入选项，再按[独立接收成片](../modules/work-metadata-cover/README.md#独立接收成片)生成标题和六字段结果。工程中包含封面实现及依赖，生产侧维护同一份时间轴。 [输入和输出](production.md#统一生产入口)

## 组合执行

仓库级入口用于联验两个模块。默认按 `job.json` 所在目录下的 `templates/<templateId>/` 定位工程。现有任务可继续用 `project` 显式指定路径。照片路径相对工程 `public/`，也可传整个任务期间可访问的 URL。

```json
{
  "templateId": "temp004",
  "generateWorkMetadata": true,
  "collectionName": "厦门之行",
  "photos": [
    {"source": "photos/1.jpg", "capturedAt": "2026-12-01"},
    {"source": "photos/2.jpg", "capturedAt": "2026-12-02"},
    {"source": "photos/3.jpg", "capturedAt": "2026-12-03"},
    {"source": "photos/4.jpg", "capturedAt": "2026-12-04"},
    {"source": "photos/5.jpg", "capturedAt": "2026-12-05"}
  ]
}
```

```powershell
node scripts/run-job.mjs ./job.json ./delivery/travel-grid
```

组合入口调用工程内生产入口。`generateWorkMetadata: true` 增加 `work.json`，缺省或设为 `false` 时交付 MP4、JPG 与视频自检。指定受信任本地注册表可传 `registryPath`，指定 Chromium 可传 `browserExecutable`。这两个路径及 `project` 都由接入侧控制，相对任务 JSON 解析。验收查看视频自检、封面画面、六字段和实际媒体文件。

## 最终结果

组合结果里的媒体路径相对 `work.json`。独立汇总输出绝对路径。应用上传后将实际存储地址映射到作品数据。

```json
{
  "templateName": "宫格照片",
  "templateId": "temp004",
  "mainTitle": "厦门之行",
  "subtitle": "2026年12月",
  "video": "video.mp4",
  "cover": "cover.jpg"
}
```
