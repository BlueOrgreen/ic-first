# checkDesign -netlist 检查什么：多驱动与悬空端口

> 日期：2026-08-20  
> 来源：学习问答整理

---

## 问题

`checkDesign -netlist` 检查的典型问题——**多驱动（multi-driver）**、**悬空端口（dangling port）**——到底是什么、为什么严重、怎么修？

---

## 解答

这两个都是**网表连接性**问题。`init_design` 后第一件事就查它，因为网表是后面所有步骤的地基：连接错了，floorplan、placement、route 做得再好都是给一个错误的设计做优化。

**这类问题 P&R 工具修不了，必须回综合/前端改**——发现得越早越便宜。

---

## 1. 多驱动（multi-driver）

### 定义

一个 net 上挂了**不止一个 driver**。数字电路的默认规则：**一个 net 只许一个 driver**，N 个 load。

```
正确：    driver ────net────┬────┬────┬──→ load1/load2/load3

多驱动：  driverA ──┐
                       net ────→ loads     ← 两个源对顶
          driverB ──┘
```

### 为什么严重（三个层面全崩）

| 层面 | 后果 |
|------|------|
| **功能** | A 输出 1、B 输出 0 时 net 电平不可预测，逻辑行为随工艺/温度漂，仿真都仿不准 |
| **电气** | 两个 CMOS 输出对顶 = 一个 pull-up 一个 pull-down 同时导通 → **VDD→GSS 低阻直通路径**，大短路电流（contention current），发热、EM、可靠性问题，最坏烧芯片 |
| **时序** | STA 的传播模型假设单驱动——不知道用哪个 driver 的 cell delay/transition，**这条 net 及其下游所有 timing 全是未定义** |

### 哪来的

- **RTL 写错**：两个 `always` 块驱动同一信号、多处 `assign` 同一 net——综合原样传下来
- **三态总线没处理干净**：多个三态 driver 挂同一 net。这是**唯一的"有条件合法"场景**：靠 enable 互斥保证不同时驱动；现代流程通常在综合阶段就转成 mux，不给后端留三态
- **网表手改 / DFT 插入出错**：scan chain、test mux 改网表时接错
- **Power/Ground net**：天然多"driver"，但属于 global net 连接范畴，工具豁免，不算违例

### 怎么修

- 报出来的 net 名单 → 回网表追两个 driver 各是什么 → **回综合（或 RTL）修**
- 三态总线若确认 enable 互斥：`set_case_analysis` 锁定模式让其退出分析，或综合阶段转 mux
- Innovus 里没有"修"的命令——它只负责报

---

## 2. 悬空端口（dangling / floating）

### 定义

"悬空"分两层，`checkDesign -netlist` 两类都查：

```
① 顶层 port 悬空
   input port 进来了，但没接任何 cell（无 fanout）
   output port 要出去，但没有任何 driver（无源）

② instance pin 悬空
   某个 cell 的输入 pin 没接任何 net（浮空）
```

### 为什么严重

| 情况 | 后果 |
|------|------|
| **input port 无 fanout** | 信号进来就丢了——多半是综合/网表生成 bug，或 port 对接错 |
| **output port 无 driver** | STA 无法算 arrival time，输出端 timing 是空的，签核时会炸 |
| **cell 输入 pin 浮空** | CMOS 浮空栅极电平不定 → 功能随机翻转、**漏电剧增**；标准做法是接 tie-high/tie-low cell，不许裸悬空 |

### 哪来的

- SDC 和网表的 port 名单**对不上**（少 port、多 port、改名）
- 综合边界处理：`remove_unconnected_ports` 类优化删了没用的 port/连线，但 SDC/期望没同步
- 网表手改漏接
- 故意悬空的（不用的控制 pin）——**必须显式接 tie cell**，否则就是违例

### 怎么修

- 对照综合网表/RTL 补连接（回到源头）
- 确认是无用 pin → 接 tie-high/tie-low，或写明 `set_case_analysis` 常量
- SDC 问题 → 修 SDC

---

## 3. checkDesign -netlist 不只查这两样

"多驱动、悬空端口"是**最典型、最常被强调**的两类，完整报告里常见的还有：

| 检查项 | 含义 |
|--------|------|
| multi-driven nets | 多驱动 |
| no driver / no load 的 net、pin、port | 悬空（无源/无载） |
| pin 方向不匹配 | 该是 input 的接成了 output |
| unconnected pins | instance 引脚没接 |
| assign 直通语句 | 网表里 `assign a=b` 一类直连——P&R 不接受，要求实际 buffer 路径 |
| port 与 SDC 不一致 | constraint 引用的 port 在网表里不存在 |

---

## 一句话

> **多驱动 = 电气对顶 + STA 失效，悬空 = 信号丢失/浮空漏电**；两者都是网表级错误，P&R 修不了、必须回前端——所以 `init_design` 一完成立刻 `checkDesign -netlist`，把地基问题挡在最便宜的时刻。

---

## 相关笔记

- [芯片后端做什么事情](./backend-what-it-does.md)
- [import_design 阶段做什么](../import_design/index.md)
- [init_design 输入与输出](../floorplan/init-design-输入输出.md)
