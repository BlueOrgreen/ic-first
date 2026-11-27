# Pin 摆放实操命令实录（截图识别）：editPin

> 日期：2026-08-30  
> 来源：实操截图识别整理（picture-tcl）  
> 阶段：Floorplan（Pin 摆放）

---

## 说明

一张实操截图的命令 + 回显转录。这张图与同日 powerplan 那组不同：**带提示符与回显**，因此除命令外把回显也一并转录——「执行是否成功」正要从回显判读（见文末增补问答）。

---

## 图 1：editPin 全 pin 摆放（M6 / 右边界）

![editPin 摆放 pin 脚本](./images/pin-placement-editpin.png)

```tcl
editPin -fixOverlap 1 -unit MICRON -spreadDirection clockwise \
        -side Right -layer 6 -spreadType start -spacing 0.1 \
        -start 701.96 811.8 -pinDepth 0.5 -pin *
```

【回显】（照原图顺序）：

```text
To speed up, if you have to run multiple editPin commands then wrap all
editPin commands within 'setPinAssignMode -pinEditInBatch true' (then editPin
n commands) and 'setPinAssignMode -pinEditInBatch false'
Successfully spread [1498] pins.
editPin : finished  (cpu = 0:00:03.7, real = 0:00:03.0, mem = 2258.1M).
```

> **转录注记**
> - 命令行在 `-pinDepth` 中间被窗口宽度折断（原图 `…811.8  -p` 换行接 `inDepth 0.5…`，折断处为两个空格），已拼回一行。
> - 回显第一段是工具的**提速提示（tip）**，终端里折成三行，照原样保留；不是 warning / error。
> - 提示符行 `innovus 17> win`、`innovus 19> win`：也是命令行，用途未知（疑似自定义 alias / proc，比如开 GUI 窗口），照图转录，未计入上方代码块。
> - `-layer 6` 写的是数字（按本项目金属层计数即 M6）；`-start 701.96 811.8` 两坐标照图转录。

---

## 增补问答：执行成功了吗

> 原话：图 1 是我的摆放 pin 的脚本，图中执行成功了吗。

**成功了。** 三处证据都在回显里：

| 证据 | 说明 |
|------|------|
| `Successfully spread [1498] pins.` | **1498 个 pin 全部摆放完成**——数量不为 0 才是真摆上了（`[0]` 也不算成功） |
| `editPin : finished (cpu = …, real = …, mem = …)` | Innovus 命令**正常结束**的统计行；失败时不会有这行，而是 `ERROR (…)` |
| 提示符回到 `innovus 19>` | 工具未中断 / 未挂死，继续接收下一条命令 |

两点说明：

1. 中间那段 `To speed up…` 是提示不是报错：工具建议**连续跑多条 editPin** 时用 `setPinAssignMode -pinEditInBatch true` … `false` 包起来批量执行提速；单次执行可忽略。
2. CLI 报成功后，最好 GUI 上再看一眼 M6 右边界 pin 是否均匀铺开（截图里前后两条 `win` 应该就是开窗口看效果）。

判断 Innovus 执行成功的通用口诀：**看有没有 `Successfully …` / `: finished (cpu…)`，数量是否为预期值；`ERROR` 必须处理，`WARNING` 看内容再定。**

---

## 相关笔记

- [Powerplan 实操命令实录（截图识别）](./powerplan-commands.md) —— 同日 operation 姊妹篇
- [Floorplan 任务](../../floorplan/floorplan-tasks.md) —— 阶段总览，pin 摆放是其中一环
- [top cut pin 的 placement shape](../../floorplan/top-cut-pin-placement-shape.md) —— pin 几何形状相关
- [M1 pin 与 PG pin](../../floorplan/m1-pin-and-pg-pin.md) —— std cell / 宏单元 pin 层次区分
- [Pin Shapes 是什么](../../2026_08_08/pin-shapes.md) —— pin 金属几何与 LEF 落点
