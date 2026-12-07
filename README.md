# 照片动效模板制作

**Photo Motion Maker v0.3.0** 将参考视频、视觉设计或现有工程转化为可独立运行的 Remotion 照片动效模板。模板一次调用生成 MP4 和 JPG，开发侧可用成片和封面汇总作品信息。

## 开始使用

将完整的 `gm-photo-motion-maker` 文件夹放到 `~/.agents/skills/`，在 Codex 对话中调用 `$gm-photo-motion-maker`。提供参考、素材或已有工程，确认画幅、最佳照片数、时长和封面。生产时在模板工程运行 `npm run produce -- job.json out/作品目录`。 [Skill 入口](SKILL.md#v020-使用入口) · [生产方式](references/production.md#统一生产入口)

## 文档导航

| 文档 | 内容 |
| --- | --- |
| [关键文件索引与维护指南](references/maintenance.md) | 查要改哪个文件、影响哪款模板以及如何验证。 |
| [视频制作规范](references/production.md) | 准备生成清单、制作预览、渲染并交付样片。 |
| [工程内封面生成](references/cover-generation.md) | 选择画面、补齐旧工程并验收封面。 |
| [作品信息与交付](modules/work-metadata-cover/README.md) | 用模板生成的 MP4 和 JPG 汇总六字段。 |
| [开发接入说明](references/developer-integration.md) | 定位模板工程、组合执行和完整验收。 |
| [版本更新记录](CHANGELOG.md) | 查看各版本的变化。 |
