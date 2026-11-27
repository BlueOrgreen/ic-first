# Interactive ECO GUI：两点之间插 Buffer（长线）

> 工具：Cadence Innovus  
> 场景：线太长，在两点之间插入 buffer / repeater，改善 transition、fanout、天线等

---

## 适用场景

长 net 上驱动到负载距离过大时，在路径中间（或指定坐标）插入 **BUF/INV**，把线切开并加强驱动。

图示操作对应面板：

1. **Set Interactive ECO Mode**（先设模式）  
2. **Interactive ECO → Add Repeater**（选 net、cell、位置后 Apply）

---

## 图一：先设 Mode

![Set Interactive ECO Mode](./images/interactive-eco-mode-insert-buffer.png)

打开 Interactive ECO 后点 **Mode**，按图常见勾选：

| 选项 | 图中 | 说明 |
|------|------|------|
| **Ignore Don't Touch** | ✓ | 允许改 don't_touch 对象（慎用，按项目） |
| **Honor Don't Use** | ✓ | 不用 don't_use 库单元 |
| **Ignore Fixed Placed** | ✓ | 允许动 fixed 摆放（慎用） |
| **Ignore Fixed Net/Terminals** | ✓ | 允许改 fixed net/terminal（慎用） |
| **Inherit Net Attributes** | ✓ | 新 net 继承原属性 |
| **LEQ Check** | ✓ | 逻辑等价相关检查 |
| **Refine Place** | ✓ | Apply 后做增量合法化 |
| **Spread Inverter** | ✓ | 插 inv 时拉开 |
| **Update Timing** | ✗（可先不勾） | 需要时再开即时重算时序 |
| **Prefix Name** | **`ECO`** | 新实例名前缀，方便回溯 |

点 **OK / Apply** 回到主面板。

> 若项目要求严格保护 fixed / dont_touch，应改勾 **Honor** 而不是 Ignore。图中为课堂/演示勾法。

---

## 图二：Add Repeater 插 Buffer

![Add Repeater：选 net + Location](./images/interactive-eco-add-repeater-long-net.png)

### 操作步骤

1. 打开 **Interactive ECO**（ECO 菜单或等价入口）  
2. 选页签 **Add Repeater**  
3. **Net：** 填长线网名，或布局选中后点 **Get Selected**  
   - 图例：`dc_dirtyram_wdata[16]`  
4. **Terminals：** 选 **All Terminals**（整网考虑；也可 Listed 只卸部分 sink）  
5. **New Cell：** 下拉选库里的 **BUF**（或 INV，按负载/极性选）  
6. **Place Mode → Location**  
   - **First Buf/Inv** 填坐标，或用旁边拾取图标在版图两点之间点选  
   - 图例约：**X: 477.015，Y: 648.34**  
   - 也可用 **Relative distance wire cut to the sink (%)**，如 **0.5** = 约在到 sink 线长一半处切开  
7. 建议先 **Eval**，再 **Apply** 真正插入  
8. Apply 后必要时 **ecoRoute**，再查 timing / DRV / antenna  

### 关键字段对照

| 字段 | 作用 |
|------|------|
| **Net** | 要打断的长线 |
| **New Cell** | 插入的 buffer/inverter 型号 |
| **Location / First Buf** | 指定插在哪一点（两逻辑点之间的物理位置） |
| **Relative … 0.5** | 按到 sink 的相对线长比例定点 |
| **Offload By Location / Slack** | 卸负载导向的摆法（偏 fanout/timing） |
| **Apply / Eval** | 执行 / 先评估 |

---

## 流程一览

```
选中长 net（或 Get Selected）
        ↓
Interactive ECO → Mode（Prefix=ECO，按需 Honor/Ignore）
        ↓
Add Repeater：选 BUF + All Terminals
        ↓
Location 点在两点之间（或相对线长 50%）
        ↓
Eval → Apply → refinePlace（若 Mode 已勾）
        ↓
ecoRoute → 复查 timing / max_tran / antenna
```

---

## 和「解 Fanout」的差别

| | **长线两点间插 BUF** | **解 Fanout 插 BUF** |
|--|----------------------|----------------------|
| 目的 | 缩短有效线长、拉陡边沿 | 降低驱动扇出 |
| 位置侧重 | 两点之间 / 线长中点 | Offload 负载、By Location |
| 同一 GUI | 都是 **Add Repeater** | 同左 |

笔记对照：[Interactive ECO 解 Fanout](../吾爱ic知识笔记/2026_08_08/interactive-eco-fix-fanout.md)、[天线插 BUF](../吾爱ic知识笔记/2026_08_08/course.md)

---

## 一句话

> **Interactive ECO → Mode → Add Repeater：选长 net 与 BUF，用 Location 在两点之间定点（或相对线长 50%），Eval 后 Apply，再 ecoRoute 复查。**
