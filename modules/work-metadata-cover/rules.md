# 作品信息与交付规则

## 标题

- 动态模式原样使用云盘图片集的 `collectionName`。空白、缺失或非字符串时使用模板名称。静态模式始终使用模板名称。标题作为作品展示字段交付。
- 副标题只读取实际参与成片的照片。全部同年同月输出 `YYYY年MM月`，同年跨月输出 `YYYY年`，跨年输出「那些年」。
- `capturedAt` 接受 `YYYY-MM-DD` 或包含时间的 ISO 日期字符串。按拍摄时间记录中的年月归类，保留来源的当地日历日期。缺失或无效时由云盘接入方确认后重试。

## 模板注册表

[template-registry.json](template-registry.json) 收录十个模板的身份和标题规则。生产端按 `templateId` 使用对应模板工程。

| 字段 | 维护和用途 |
| --- | --- |
| `templateId`、`templateName` | 模板管理人员确认并录入。编号与视频工程、接入任务和最终交付一致。 |
| `titleMode` | 制作表维护 `dynamic` 或 `static`。 |
| `titleSource` | 动态模式用 `collectionName`，静态模式省略。开发接入时映射云盘图片集名称。 |

封面规则与定位代码在各款工程的 `cover/` 维护。作品模块接收该工程生成的两份媒体并检查基本规格。 [封面与验收](../../references/cover-generation.md)

规则来源见[智云相册合作方案 §2.3](https://t1hf6ra1o3i.feishu.cn/wiki/JPZ4wcL0UiCsf5kGCuLcxJpXnQh#NcyZdG7yCoJAVCxDL2DcKEwrnZb)及[视频模板管理表](https://fcnu6x8ehdti.feishu.cn/wiki/CLk4wO3J4idIAdkq0mlcvViYneb?table=tblPVFH88A0hn2ki&view=vew1ONSxqh)。
