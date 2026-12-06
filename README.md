# 照片动效模板制作

**Photo Motion Maker v0.2.0** 将参考视频、视觉设计或现有工程转化为可独立运行的 Remotion 照片动效模板，内置宫格转全屏及纯全屏轮播底稿。

## 开始使用

将完整的 `gm-photo-motion-maker` 文件夹放到 `~/.agents/skills/`，在 Codex 对话中调用 `$gm-photo-motion-maker`。提供参考和正式素材，确认画幅、最佳照片数及成片时长。已有模板或 MP4 时，可按需求直接制作封面程序、生成作品信息或完整验收。 [Skill 入口与任务路由](SKILL.md#v020-使用入口)

## 文档导航

| 文档 | 内容 |
| --- | --- |
| [关键文件索引与维护指南](references/maintenance.md) | 查要改哪个文件、影响哪款模板以及如何验证。 |
| [视频制作规范](references/production.md) | 准备生成清单、制作预览、渲染并交付样片。 |
| [封面抽帧程序制作说明](modules/cover-frame-resolver/README.md) | 为已有模板选画面、编写定位程序并验证封面。 |
| [作品信息与封面生成](modules/work-metadata-cover/README.md) | 用已有 MP4 生成作品信息和封面。 |
| [开发接入说明](references/developer-integration.md) | 部署定位程序、组合生成和完整验收。 |
| [版本更新记录](CHANGELOG.md) | 查看各版本的变化。 |
