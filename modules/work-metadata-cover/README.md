# 作品信息与封面生成

Photo Motion Maker v0.2.0 的可选模块。使用 Node.js 22.18 或更新版本。生成和验证封面需要系统 PATH 中的 FFmpeg、FFprobe。

## 独立处理已有成片

准备 `work-input.json`，由渲染方提供本次入选照片和定位所需的数据。以下示例使用已完成的 16 秒宫格视频和它已记录的 `grid-stable` 节点。也可在 `videoConfig` 中传入渲染该 MP4 时的 `video-config.json` 对象，由 `temp004` 程序计算帧位。实际调用传入全部参与合成的照片。各款程序的输入以制作交接为准。

~~~json
{
  "templateId": "temp004",
  "collectionName": "厦门之行",
  "selectedPhotos": [
    {"capturedAt": "2026-12-01T10:00:00+08:00"},
    {"capturedAt": "2026-12-02"}
  ],
  "keyframes": {"grid-stable": 90}
}
~~~

从仓库根目录运行。输出目录先建好，JPG 使用新文件名。

~~~powershell
$module = "./modules/work-metadata-cover/scripts"
node "$module/generate-metadata.mjs" ./work-input.json | Set-Content -Encoding utf8 ./metadata.json
node "$module/generate-cover.mjs" ./work-input.json ./video.mp4 ./cover.jpg
node "$module/assemble-output.mjs" ./work-input.json ./metadata.json ./video.mp4 ./cover.jpg
~~~

三条命令均可用最后一个位置参数传入部署方维护的本地注册表。公共模块按 `templateId` 加载配置，如已登记 `coverResolver`，调用该程序获取实际零基帧，再用 FFmpeg 抽帧。最后一条复核标题、编号、封面规格和内容，向标准输出写六字段交付 JSON。结合视频制作运行时使用[组合入口](../../references/developer-integration.md)。

模板配置及业务细则见[规则](rules.md)。自动化模块测试使用 `node --test tests/work-metadata-cover.test.mjs`。
