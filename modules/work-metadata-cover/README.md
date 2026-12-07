# 作品信息与交付

本模块按模板编号读取[业务注册表](template-registry.json)，用实际入选照片生成标题，并接收模板工程产出的 MP4 和 JPG。需要 Node.js 22.18 或更新版本，媒体校验使用 PATH 中的 FFprobe。

## 独立接收成片

从工程的 `video-check.json` 读取 `selectedPhotoIndices`，按零基下标从原任务照片中取出实际入选项，填入 `work-input.json` 的 `selectedPhotos`。每项提供 `capturedAt`。同时传入 `templateId` 和可选的 `collectionName`。使用该次任务的 `video.mp4` 与 `cover.jpg`。

从仓库根目录执行。

```powershell
$module = "./modules/work-metadata-cover/scripts"
node "$module/generate-metadata.mjs" ./work-input.json | Set-Content -Encoding utf8 ./metadata.json
node "$module/assemble-output.mjs" ./work-input.json ./metadata.json ./video.mp4 ./cover.jpg
```

两条命令均可用最后一个位置参数指定部署方使用的注册表。汇总命令校验标题、MP4 及与画布同尺寸的 JPG，向标准输出写六字段 JSON。封面画面和对应帧位由模板工程生产和验收。标题细则见[业务规则](rules.md)，组合任务见[开发接入](../../references/developer-integration.md#组合执行)。

定向测试使用 `node --test tests/work-metadata-cover.test.mjs`。
