# Data Transition 和 Clock Transition 是一个意思吗？指令怎么设置

> 日期：2026-08-20  
> 来源：学习问答整理

---

## 问题

1. **data transition** 和 **clock transition** 是一个意思吗？
2. 指令上要怎么设置这两个？

---

## 解答

### 先说结论

**物理量是同一个（slew，翻转时间），但作用对象、影响面、限值、设置命令都是分开的**——不是同一个东西。

#### 相同点

两者定义完全一样：信号边沿翻转所用的时间，按库定义的两个电压阈值点之间计量（如 10%–90% 或 30%–70% VDD）。区别不在"量"，在**挂在哪类网络上、影响谁**。

#### 区别

| | **Data transition** | **Clock transition** |
|---|---|---|
| **对象** | 数据路径上的 net（组合逻辑、数据信号） | 时钟网络上的 net（clock tree 里的线） |
| **影响** | 本级 + 下级 data path delay 变大 → 伤 setup/hold | 时钟路径每个 cell 的 delay、**insertion delay、skew、duty cycle**，还会牵出 **min_pulse_width** 检查 |
| **影响面** | 只影响经过它的那条路径 | 时钟是全局参考，一棵树的 slew 差会波及**它驱动的所有时序元件** |
| **限值** | 相对宽松 | 通常**更严**（库里 CK 类 cell 的 pin 上 max_transition 就更小） |
| **谁来保证** | place/route 阶段 opt 插 buffer、size up 修 | 主要靠 **CTS**（clock tree 的 buffer 选型与级数），post-CTS opt 再收尾 |

为什么 clock 限值天生更紧：**data slew 差只慢自己这条路，clock slew 差会歪整个时钟**。

---

### 指令设置

#### 1. DRV 上限：`set_max_transition` 分开设

这是 max_transition 违例检查的判据来源（SDC，DC/PT/Innovus/ICC2 通用）：

```tcl
set_max_transition 0.30 -clock_path [current_design]   # 时钟路径上的限值（更严）
set_max_transition 0.60 -data_path   [current_design]   # 数据路径上的限值
# 两个选项都不加时，该 limit 对 clock/data 路径同时生效
```

- 工具检查时取 **SDC limit 与库 limit（pin 上的 `max_transition` 属性）中更严的那个**
- 数值以自己项目/库的约定为准，上面只是示例量级

#### 2. 极易混淆：`set_clock_transition` ≠ `set_max_transition -clock_path`

```tcl
set_clock_transition 0.15 [get_clocks clk]   # ideal clock 阶段，给时序引擎的"假设 slew"
```

| | `set_max_transition -clock_path` | `set_clock_transition` |
|---|---|---|
| 性质 | **上限**（DRC 检查判据） | **假设值**（时序计算的输入） |
| 干什么 | 判违例：超过就报 max_tran violation | CTS 前时钟网络还是 ideal，工具拿这个值去算 timing |
| 什么时候失效/生效 | 一直生效 | `set_propagated_clock`（CTS 后）之后被真实 slew 取代 |

> 看到 report 里 clock 段的 slew 是个规整值，多半就是 `set_clock_transition` 设的假设值在起作用。

#### 3. 端口上的 transition

```tcl
set_input_transition 0.10 [get_ports data_in*]    # 数据输入端口的 slew
set_driving_cell -lib_cell BUFX2 [get_ports ...]   # 或者用驱动 cell 间接推出 slew
set_load 0.05 [all_outputs]                        # 输出负载，影响输出 transition
```

clock 端口同理也要给 `set_input_transition` 或 `set_driving_cell`，否则时钟源头的 slew 是默认值，出来的 delay 都不可信。

---

### 与 Placement DRV 检查的衔接

`timeDesign -drv` 报的 max_transition 违例，就是按 `-clock_path` / `-data_path` 两条 limit 分别检查的。Placement 阶段时钟树还没综合，clock 侧的违例大多要等 CTS 才真正收敛——**这个阶段重点盯 data 侧**。

见：[Placement 后的检查：Setup Timing 判据与 DRV 指标](../placement/placement-drv-max-tran-cap.md)

---

## 一句话

> **Data transition 和 clock transition 是同一个物理量（slew）在两类网络上的两套限值：data 差只慢自己这条路，clock 差会歪整个时钟（skew / duty / min pulse width），所以 clock 限得更严、靠 CTS 兜底。指令上用 `set_max_transition -clock_path` / `-data_path` 分开设上限，别和 ideal 阶段设假设值的 `set_clock_transition` 搞混。**

---

## 延伸阅读

| 文档 | 说明 |
|------|------|
| [Timing Constraint：Transition / Cap / Fanout 基础](../2026_07_10/timing-constraint-transition-cap-fanout.md) | 本篇的概念基础（上篇） |
| [Placement 后的检查：Setup Timing 判据与 DRV 指标](../placement/placement-drv-max-tran-cap.md) | max_tran/cap 违例的原因与修复 |
| [Placement 阶段：做什么、看什么](../placement/placement-timing-physical-checks.md) | placement 验收看 setup/DRV + congestion/density |
