# Interactive ECO：加 Cell 解 Fanout

> Innovus 里用 **Interactive ECO → Add Repeater** 在高扇出 net 上插 buffer，把负载拆开，修 **max_fanout / max_tran**。

![Interactive ECO — Add Repeater](./images/interactive-eco-add-repeater.png)

![Set Interactive ECO Mode](./images/interactive-eco-mode-settings.png)

---

## 要解决什么

| 问题 | 表现 |
|------|------|
| **Fanout 过大** | 一个驱动带太多 sink → DRV：`max_fanout` |
| 连带影响 | 总负载大 → **transition 钝** → 伤 setup / max_tran |

**解法：** 在 net 上插入 **Repeater（buffer，如 `BUFX8`）**，把一部分 sink **offload** 到新 buffer 后面，降低原驱动扇出。

---

## 操作步骤（按图）

### 1. 打开 Interactive ECO

菜单进 **ECO → Interactive ECO**（或等价入口），弹出 **Interactive ECO** 面板。

### 2. 设置 Mode（图2）

先确认 **Set Interactive ECO Mode** 里常见勾选项：

| 选项 | 建议 | 含义 |
|------|------|------|
| **Honor Don't Touch / Don't Use** | 勾 | 不碰 don't_touch / don't_use |
| **Honor Fixed Status / Fixed Net Status** | 勾 | 不随意动 fixed cell/net |
| **Inherit Net Attributes** | 勾 | 新 net 继承原 net 属性 |
| **LEQ Check** | 勾 | 逻辑等价检查相关 |
| **Spread Inverter** | 视流程 | 插 inv 时是否拉开 |
| **Prefix Name** | 如 `ECO` | 新实例名加前缀，方便回溯 |
| **Refine Place / Update Timing** | 可先不勾 | Apply 后再 refine / 重算时序 |

### 3. 选 **Add Repeater** 页签

同面板还有：`Add Instance`、`Change Cell`、`Del Repeater`、`Display Buffer Tree`。  
解 fanout 用 **Add Repeater**。

### 4. 指定要拆的 Net

| 字段 | 图中示例 | 做法 |
|------|----------|------|
| **Net:** | `DTMF_INST/tdsp_data_out[2]` | 手填，或布局里选中 net 后点 **Get Selected** |
| **Terminals** | **All Terminals** | 考虑该 net 上全部 sink（也可按需只选部分） |

可先用 **Display Buffer Tree** 看当前扇出树，再决定插在哪。

### 5. 选新 Cell（驱动强度）

| 字段 | 图中示例 |
|------|----------|
| **New Cell** | **`BUFX8`** |

扇出/线长越大，驱动通常选更大；过大会浪费面积、增加局部拥塞。

### 6. 放置 / Offload 方式

图中两套相关设置：

**A. Relative distance wire cut to the sink (%)**

- 勾选，设为 **`0.5`** → 大致在到 sink 的线长 **50%** 处切开并插 repeater（中点附近）。

**B. Offload → By Location**

- 选 **By Location**，填坐标（图中约 **X: 756.264, Y: 660.526**），或用十字准星在版图上点位置。
- 也可选 **By Slack (ns)**：按时序 slack 决定卸哪些负载（偏 timing 导向）。

> **解 fanout 的核心：** Offload = 把部分 sink 从原驱动挪到新 buffer 后面，原 driver 的扇出数下降。

### 7. 评估再 Apply

| 按钮 | 作用 |
|------|------|
| **Eval / Eval All** | 先估改动影响，不立刻写入 |
| **Add to WhatIf List** | 先放 What-If 列表对比 |
| **Apply** | 真正插入 cell、改网表连接 |

Apply 后建议：

1. `refinePlace` / legalize（若 Mode 未自动 refine）  
2. 需要时 `ecoRoute`  
3. 再跑 timing / 看 fanout、max_tran 是否下去  

状态栏若有 **Sel: 1 Timing Analyzed**，说明已对选中对象做过时序分析，便于 Eval。

---

## 流程一览

```
选中高扇出 net（如 tdsp_data_out[2]）
        ↓
Interactive ECO → Mode（Prefix=ECO，Honor fixed/dont_touch…）
        ↓
Add Repeater：选 BUFX8 + All Terminals
        ↓
定位置：相对线长 50% 和/或 By Location 点坐标
        ↓
Eval → Apply
        ↓
legalize / ecoRoute → 复查 fanout、tran、setup/hold
```

---

## 和自动 opt 的区别

| | Interactive ECO 手插 | `optDesign` 等自动修 |
|--|----------------------|----------------------|
| 控制 | 你指定 net、cell、坐标 | 工具批量决定 |
| 场景 | 少数关键 net、lab 演示、精细 ECO | 大面积收敛 DRV |
| 风险 | 插错位置要自己 Del Repeater | 改动面大，需看报告 |

---

## 一句话

> **Interactive ECO → Add Repeater：选高扇出 net → 选 buffer（如 BUFX8）→ 按线长比例或坐标 Offload → Eval/Apply，把部分 sink 卸到新 cell 上以解 fanout。**
