# 作品信息与封面规则

## 标题

- 动态模式原样使用云盘图片集的 `collectionName`。空白、缺失或非字符串时使用模板名称；静态模式始终使用模板名称。标题作为作品展示字段交付。
- 副标题只读取实际参与成片的照片。全部同年同月输出 `YYYY年MM月`，同年跨月输出 `YYYY年`，跨年输出「那些年」。
- `capturedAt` 接受 `YYYY-MM-DD` 或包含时间的 ISO 日期字符串。按拍摄时间记录中的年月归类，保留来源的当地日历日期。缺失或无效时返回需要补齐的数据，云盘接入方确认后重试。

## 模板注册表

[template-registry.json](template-registry.json) 收录模板管理表的十个编号、名称、标题模式与封面规则。标题与封面以外的配置由视频工程和制作表维护。

| 字段 | 维护和用途 |
| --- | --- |
| `templateId`、`templateName` | 模板管理人员确认并录入。编号与视频工程、接入任务和最终交付一致。 |
| `titleMode` | 制作表维护 `dynamic` 或 `static`。 |
| `titleSource` | 动态模式用 `collectionName`，静态模式省略。开发接入时映射云盘图片集名称。 |
| `coverMode` | 制作人员确认 `fixed` 或 `video_frame`。 |
| `coverAsset` | 固定封面的 JPEG 文件路径，相对注册表目录解析。制作人员提交符合视频画布尺寸的 JPG。 |
| `coverRule` | 视频抽帧的自然语言画面要求，供制作验收。 |
| `coverResolver` | 视频抽帧定位程序路径，相对注册表目录解析，文件名为 `cover-resolver.mjs`。由开发接入方登记和部署。 |
| `coverSelector` | 兼容原有配置。`{"frame":0}` 表示成片第一帧，`{"keyframe":"grid-stable"}` 由视频工程或成片任务提供实际索引。与 `coverResolver` 同时配置时，公共模块调用定位程序。 |

## 封面与自检

- 成片完成后，以 FFprobe 读取最终视频的尺寸和帧数。固定封面保留提供的 JPEG 内容，要求与视频画布同尺寸。
- 视频抽帧以成片第一帧为零基索引 0。定位程序由注册表选定，接收 FFprobe 的视频信息、本次入选照片、工程配置和已有节点，返回 `{frame}`。公共模块核验帧位后按实际呈现顺序提取单张 JPG。关键帧含固定片头偏移。缺少所需输入或帧位越界时中止封面阶段。程序契约见[统一接口](../cover-frame-resolver/README.md#统一程序接口)。
- 交付自检核对 JPEG 格式、画布尺寸，以及内容是否与固定文件或选定帧生成的 JPG 一致。制作验收还需看图，核对已登记的语义节点确实落在目标画面。
- `temp004` 已登记定位程序，可复用工程时间轴计算完整宫格帧，旧成片仍可传入 `grid-stable`。`temp002`、`temp006` 沿用帧 0。其余七款沿用已有命名节点，由对应成片任务提供具体帧号。

规则来源见[智云相册合作方案 §2.3](https://t1hf6ra1o3i.feishu.cn/wiki/JPZ4wcL0UiCsf5kGCuLcxJpXnQh#NcyZdG7yCoJAVCxDL2DcKEwrnZb)及[视频模板管理表](https://fcnu6x8ehdti.feishu.cn/wiki/CLk4wO3J4idIAdkq0mlcvViYneb?table=tblPVFH88A0hn2ki&view=vew1ONSxqh)。
