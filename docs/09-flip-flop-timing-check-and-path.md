# 09 - 触发器、Timing Check 与时序路径

> 专题深入 · 配合 03 - RTL 综合与时序基础 阅读

[← Clock Skew 概念及影响](./52-clock-skew-入门.md) | [返回索引](./README.md) | [下一篇：面试题 →](./07-interview-questions.md)

---

## 问题

1. 触发器（Flip-Flop）、Timing Check（时序检查）和 Timing Path（时序路径）分别是什么？它们之间如何关联？
2. Launch Path、Capture Path、Data Path、Common Path 分别指什么？还有哪些 path 分类？
3. `T_clk`、`T_clk_launch`、`T_clk_capture` 分别代表什么？

---

## 一、触发器（Flip-Flop）

### 1.1 它是什么

触发器是**边沿敏感**的存储元件。在数字电路里，绝大多数「寄存器」综合后就是 D 触发器（DFF）：

```verilog
always @(posedge clk or negedge rst_n) begin
  if (!rst_n) q <= 1'b0;
  else        q <= d;
end
```

| 元件 | 敏感方式 | 后端态度 |
|------|----------|----------|
| **Latch（锁存器）** | 电平敏感，透明期间输出跟着输入变 | 时序难分析，综合一般要避免 |
| **Flip-Flop（触发器）** | 边沿敏感，只在时钟边沿采样一次 | 现代数字设计的标准元件 |

详见 01 - 数字逻辑基础 §2。

### 1.2 物理上在关心什么

每个 DFF 都有两个关键时间窗口：

```
        setup window          hold window
              ↓                    ↓
数据 D:  ──────╱‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾╲──────
时钟 CLK: ────────┐
                  ↑ 上升沿采样
```

| 参数 | 含义 | 违反后果 |
|------|------|----------|
| **Setup（建立时间）** | 时钟沿**之前**，D 必须稳定的最短时间 | 采到错误数据，频率上不去 |
| **Hold（保持时间）** | 时钟沿**之后**，D 还必须保持的最短时间 | 采到**旧**数据，功能错误 |

这两个值写在标准单元库的 `.lib` 里，STA 工具会拿来参与计算。详见 [notes/01-lib-library-guide](./notes/01-lib-library-guide.md) §4.3。

### 1.3 触发器在路径里的角色

一条典型时序路径里，触发器扮演两种角色：

- **Launch FF（发射端）**：时钟沿到来时，把 Q 推出去
- **Capture FF（捕获端）**：下一个时钟沿到来时，在 D 端采样

---

## 二、时序路径（Timing Path）

### 2.1 STA 在做什么

静态时序分析（STA）**不跑仿真**，而是枚举所有从起点到终点的延迟路径，检查能否在规定时钟周期内完成。

### 2.2 四种路径类型

| 类型 | 起点 → 终点 | 常见程度 | SDC 相关 |
|------|-------------|----------|----------|
| **Reg-to-Reg** | FF Q → 组合逻辑 → FF D | 最常见，后端主要优化对象 | `create_clock` |
| **Input-to-Reg** | 芯片输入 pin → FF D | 常见 | `set_input_delay` |
| **Reg-to-Output** | FF Q → 芯片输出 pin | 常见 | `set_output_delay` |
| **Input-to-Output** | 输入 → 纯组合 → 输出 | 少见 | `set_input_delay` + `set_output_delay` |

### 2.3 Reg-to-Reg 路径详解（最重要）

```
Launch FF                    Capture FF
┌─────────┐   组合逻辑      ┌─────────┐
│ CLK     │                 │ CLK     │
│    Q ───┼──→ AND → MUX ───┼──→ D    │
└─────────┘                 └─────────┘
     ↑                           ↑
  T_clk_launch              T_clk_capture
```

STA 沿这条路径累加延迟：

1. Launch FF 的 **CLK→Q delay**
2. 中间所有组合逻辑门的 delay
3. 连线 delay（post-route 来自 SPEF）
4. Capture FF 的 **D 端 setup / hold 要求**

同时还要考虑**时钟如何到达**两个 FF（详见 §2.4–2.5）：

- **Clock Skew**：同一时钟到不同 FF 的时间差；CTS 的核心目标之一就是控制 skew
- **Clock Uncertainty**：jitter + skew 预算（SDC 里 `set_clock_uncertainty`）

### 2.4 Launch Path、Capture Path 与 Data Path

上一节里的 Launch FF / Capture FF 是**触发器角色**；STA 报告里的 Launch Path / Capture Path 通常指**时钟路径**（Clock Path）。先把两层概念分开：

| 说法 | 指什么 |
|------|--------|
| **Launch FF / Capture FF** | 数据路径两端的触发器（角色） |
| **Launch Path / Capture Path** | 时钟从源到这两个 FF 的 CLK 引脚各自走的路径 |
| **Data Path** | Launch 的 Q（或输入 pin）→ 组合逻辑 → Capture 的 D（或输出 pin） |

STA 算一条 Reg-to-Reg 路径时，实际上在拼 **两条时钟路径 + 一条数据路径**。

#### Launch Path（发射时钟路径）

**定义：** 从**时钟源**（PLL、IO pad、时钟根节点）到 **Launch FF 的 CLK 引脚**的整条时钟网络。

```
时钟源 (CLK_ROOT)
    │
    ├── buffer ── buffer ── ... ──→ Launch FF 的 CLK
    │         Launch Clock Path
    │
    └── （可能还有别的分支去别的 FF）
```

**作用：** 决定 Launch FF **什么时候**在时钟沿把 Q 推出去。公式里体现为 `T_clk_launch`。

Launch 时钟沿到来 → FF 内部 CLK→Q 开始 → 数据从 Q 出发走 Data Path。

#### Capture Path（捕获时钟路径）

**定义：** 从**同一个时钟源**到 **Capture FF 的 CLK 引脚**的时钟网络。

```
时钟源 (CLK_ROOT)
    │
    ├── buffer ── buffer ── ... ──→ Capture FF 的 CLK
    │         Capture Clock Path
```

**作用：** 决定 Capture FF **什么时候**在下一个时钟沿采样 D。公式里体现为 `T_clk_capture`。

#### Data Path（数据路径）

**定义：** 数据信号走的路，**不经过时钟树**。

```
Launch FF Q  ──→  组合逻辑  ──→  连线  ──→  Capture FF D
                  （Data Path）
```

对 Reg-to-Reg：

```
Arrival Time = T_clk_launch + CLK→Q + Data Path delay
```

IO 路径里，Data Path 起点/终点会变：

| 路径类型 | Data Path |
|----------|-----------|
| Reg-to-Reg | FF Q → … → FF D |
| Input-to-Reg | Input pin → … → FF D |
| Reg-to-Output | FF Q → … → Output pin |
| Input-to-Output | Input pin → … → Output pin |

#### 三条路径如何拼成 Setup / Hold

```
                    Launch Path
时钟源 ──────────────────────────→ Launch FF CLK
                                      │
                              CLK→Q + Data Path
                                      │
                                      └──────────────→ Capture FF D
                    Capture Path
时钟源 ──────────────────────────→ Capture FF CLK
```

**Setup：**

```
Arrival  = T_clk_launch + CLK→Q + Data Path
Required = T_clk_capture + T_period - setup
Slack (setup) = Required - Arrival
```

**Hold：**

```
Arrival  = T_clk_launch + CLK→Q + Data Path
Required = T_clk_capture + hold
Slack (hold) = Arrival - Required
```

**Clock Skew 从哪来（简化，同源同周期）：**

```
Skew ≈ Capture Path delay - Launch Path delay
     = T_clk_capture - T_clk_launch
```

| Skew 情况 | 对 Setup | 对 Hold |
|-----------|----------|---------|
| Capture 比 Launch **晚到**（正 skew） | 有利 | 不利 |
| Capture **早到**（负 skew） | 不利 | 相对有利 |

CTS 的目标之一，就是让各 FF 的 Launch / Capture Path 尽量一致，skew 可控。

#### T_clk、T_clk_launch、T_clk_capture

文档公式里的 `T_clk_launch`、`T_clk_capture` 不是 `.lib` 里的 cell delay，而是 STA 在时间轴上标出的两个**时钟事件时刻**。

**`T_clk` 是什么？**

`T_clk` 本身不是单独一个固定数值，而是**命名习惯**：

- `T` = Time（时间）
- `clk` = 与**时钟沿到达**有关

后面加 `_launch` / `_capture`，表示这个时刻落在哪颗 FF 的 CLK 上。

**`T_clk_launch` 是什么？**

**Launch 触发器 CLK 引脚上，有效时钟沿到达的绝对时刻。**

```
时钟源 ── Launch Path ──→ Launch FF 的 CLK
                              ↑
                         T_clk_launch
                    （CLK 上升沿打到 Launch FF 的时刻）
```

- 从时钟源经 Launch Path（buffer、连线）累加得到
- STA 报告里常对应 **launch clock path delay**
- 这一刻 Launch FF 被触发，开始 CLK→Q，数据从 Q 出发

举例：若以某次 launch 沿为时间原点，Launch Path 延迟 0.3ns，则 `T_clk_launch = 0.3ns`。

**`T_clk_capture` 是什么？**

**Capture 触发器 CLK 引脚上，用于本次检查的那次有效时钟沿到达的绝对时刻。**

```
时钟源 ── Capture Path ──→ Capture FF 的 CLK
                              ↑
                         T_clk_capture
                    （CLK 上升沿打到 Capture FF 的时刻）
```

Setup 与 Hold 选用的 capture 沿不同：

| 检查 | Capture 沿 | 典型关系（同源同频 Reg-to-Reg） |
|------|------------|--------------------------------|
| **Setup** | **下一拍**的时钟沿 | `T_clk_capture ≈ T_clk_launch + T_period` |
| **Hold** | **同一拍**的时钟沿 | `T_clk_capture = T_clk_launch` |

工具会按 Path Type（max/min）自动选沿；读报告时看 `max (setup)` 或 `min (hold)` 即可。

**两个参数如何嵌入公式：**

| 检查 | 公式（核心部分） |
|------|------------------|
| **Setup** | `Arrival = T_clk_launch + CLK→Q + Data Path` |
| | `Required = T_clk_capture + T_period - setup` |
| **Hold** | `Arrival = T_clk_launch + CLK→Q + Data Path` |
| | `Required = T_clk_capture + hold` |

直观理解：

- `T_clk_launch` → Launch FF **何时发射**数据
- `T_clk_capture` → Capture FF **何时采样**数据
- Data Path → 数据从 Q 到 D 走了多久
- setup / hold → Capture FF D 端还要满足的窗口

**Setup 单周期 Reg-to-Reg 时间线：**

```
时间 →
0        T_clk_launch              T_clk_capture (= launch + T_period)
│              │                            │
│    Launch CLK↑                            Capture CLK↑
│              ├── CLK→Q ── Data Path ──────┤
│              │                            │
│         数据出发                    必须在这之前到达 D
│                                    （还要留 setup 余量）
```

**与 Clock Skew 的关系：**

对**同一次**时钟沿，两颗 FF 的到达时刻差为局部 skew：

```
局部 Skew = Capture Path delay - Launch Path delay
```

- **Hold** 检查同一拍沿：`T_clk_capture - T_clk_launch` 就是这颗 capture 相对 launch 的 skew
- **Setup** 检查的是下一拍沿，两沿间隔 = `T_period + 局部 Skew`

| Skew 情况 | 对 Setup | 对 Hold |
|-----------|----------|---------|
| Capture 比 Launch **晚到**（正 skew） | 有利 | 不利 |
| Capture **早到**（负 skew） | 不利 | 相对有利 |

| 符号 | 一句话 |
|------|--------|
| **`T_clk`** | 命名前缀：与时钟沿到达时刻相关 |
| **`T_clk_launch`** | 时钟沿到达 Launch FF CLK 的时刻 |
| **`T_clk_capture`** | 时钟沿到达 Capture FF CLK 的时刻（setup 多为下一拍，hold 多为同一拍） |

### 2.5 Common Path 与 CPPR

Launch Path 和 Capture Path 从时钟源出发，**前面一段往往是同一条路**：

```
时钟源
  │
  ├── Common Path（公共段，例如到某个 buffer）
  │       │
  │       ├─→ Launch 独有段 ──→ Launch FF CLK
  │       └─→ Capture 独有段 ──→ Capture FF CLK
```

**Common Path** = 两条时钟路径重叠的部分。

为什么重要：

- 做 OCV 时，公共段上的悲观 margin 可能被**重复加**（launch 和 capture 各算一次）
- **CPPR** 会减掉这部分重复悲观，让 slack 更接近真实

面试常问：为什么 signoff 有时 CPPR on 比 off 好收敛——就是因为公共时钟路径的悲观被去掉了。Setup/Hold 完整算例见 [50 - CRPR 概念解析入门](./50-crpr-入门.md)；OCV 全貌见 [49 - OCV 设计原理](./49-ocv-入门.md)、[notes/01-lib-library-guide](./notes/01-lib-library-guide.md) §5（OCV / CPPR）。

### 2.6 时序路径分类大全

#### 按「走的是什么信号」

| 类型 | 内容 |
|------|------|
| **Clock Path** | 时钟源 → FF CLK（Launch / Capture / Common） |
| **Data Path** | Q / Input → 组合逻辑 → D / Output |

#### 按「数据路径端点」（§2.2 四种经典）

| 类型 | Launch 端 | Capture 端 |
|------|-----------|------------|
| Reg-to-Reg | FF | FF |
| Input-to-Reg | Input port | FF |
| Reg-to-Output | FF | Output port |
| Input-to-Output | Input port | Output port |

#### 按「检查类型」（Max / Min Path）

| Path Type | 检查 | 关心 |
|-----------|------|------|
| **Max Path** | Setup | 路径**最慢**能不能赶上 |
| **Min Path** | Hold | 路径**最快**会不会太早到 |

同一条逻辑路径，setup 看 max delay corner，hold 看 min delay corner。

#### 按「要不要检查」（约束类 path）

| 类型 | 含义 | SDC 示例 |
|------|------|----------|
| **False Path** | 不做时序检查 | `set_false_path`（异步复位等） |
| **Multi-cycle Path** | 允许多周期才采样 | `set_multicycle_path` |
| **Generated Clock Path** | 分频/门控产生的时钟 | `create_generated_clock` |

#### 其他专项 path（signoff 会遇到）

| 类型 | 说明 |
|------|------|
| **Gated Clock Path** | 时钟门控使能/关闭的时序检查 |
| **Async Reset Path** | recovery / removal（复位释放与时钟沿） |
| **CDC Path** | 跨时钟域，通常不靠普通 setup/hold，要同步器 + 约束 |
| **Path Group** | 按时钟/域分组报告，不是物理 path，是报告组织方式 |

#### STA 报告里怎么对应

典型 Reg-to-Reg setup 报告片段：

```
Startpoint: reg_a (FF)          ← Launch FF（数据起点）
Endpoint:   reg_b (FF)          ← Capture FF（数据终点）

# 数据段
Cell Delay:  ... (CLK→Q + 组合逻辑)
Net Delay:   ... (连线)

# 时钟段（有的报告会单独列）
Launch clock path delay: ...
Capture clock path delay: ...
Common path pessimism:   ... (若开 CPPR)

Path Type: max (setup)
Slack: ...
```

- **Startpoint / Endpoint** → 数据路径两端
- **Launch / Capture clock path delay** → 两条时钟路径
- 有时不单独写「Launch Path」字样，但 skew、uncertainty 都隐含时钟路径信息

#### 路径总图

```
                         ┌── Launch Path ──→ Launch FF CLK
                         │
              时钟源 ────┤
                         │
                         └── Capture Path ─→ Capture FF CLK
                                    │
                    ┌───────────────┴───────────────┐
                    │      Common Path（重叠段）     │
                    └───────────────────────────────┘

Launch FF Q ══════════ Data Path ══════════► Capture FF D
              (组合逻辑 + 连线)
```

| 名词 | 一句话 |
|------|--------|
| **Launch Path** | 时钟到 Launch FF CLK 的路 |
| **Capture Path** | 时钟到 Capture FF CLK 的路 |
| **`T_clk_launch`** | 时钟沿到达 Launch FF CLK 的绝对时刻 |
| **`T_clk_capture`** | 时钟沿到达 Capture FF CLK 的绝对时刻 |
| **Data Path** | Launch → Capture 的数据路（含 CLK→Q） |
| **Common Path** | Launch / Capture 时钟路径的公共前缀 |
| **Max / Min Path** | Setup 查最慢 / Hold 查最快 |
| **False / Multi-cycle Path** | 不查或放宽检查的约束路径 |

---

## 三、Timing Check（时序检查）

Timing Check 是 STA 对每条路径做的**不等式验证**。

### 3.1 Setup Check（最大延迟 / Max Path）

问的是：**数据能在下一个时钟沿之前到达吗？**

```
Arrival Time  = T_clk_launch + CLK→Q + 组合逻辑 + 连线
Required Time = T_clk_capture + T_period - setup

Slack (setup) = Required Time - Arrival Time
```

- **Slack > 0** ✅ 满足时序
- **Slack < 0** ❌ Setup 违例，这条路径跑不到目标频率

在 **Slow Corner**（慢工艺、低电压、高温）最难满足——单元最慢，路径延迟最大。

### 3.2 Hold Check（最小延迟 / Min Path）

问的是：**数据会不会太快到达，在 hold 窗口内被错误采样？**

```
Arrival Time  = T_clk_launch + CLK→Q + 组合逻辑 + 连线
Required Time = T_clk_capture + hold

Slack (hold) = Arrival Time - Required Time
```

注意：Hold 的 Slack 公式与 Setup **方向相反**。

- 违反 Hold → **与频率无关**，即使降频也救不了
- 在 **Fast Corner**（快工艺、高电压、低温）最难满足

### 3.3 其他检查

| 检查 | 场景 |
|------|------|
| **Recovery** | 异步复位**释放**到下一个时钟沿 |
| **Removal** | 异步复位**有效**与时钟沿的关系 |
| **Clock Gating Check** | 门控时钟使能/关闭时序 |
| **Min Pulse Width** | 时钟/数据脉宽不能太窄 |
| **Max Transition / Max Cap** | 边沿 slew、负载上限 |

异步复位常用 `set_false_path` 跳过普通 setup/hold，但 recovery/removal 仍要检查。

完整 Types of STA Checks 见 [22 - STA 检查类型入门](./22-sta-checks-入门.md)。

### 3.4 STA 报告怎么读

```
Startpoint: reg_a (rising edge-triggered flip-flop)   ← Launch FF
Endpoint:   reg_b (rising edge-triggered flip-flop)   ← Capture FF
Path Group: clk
Path Type:  max (setup) 或 min (hold)

Launch clock path delay: ...    ← Launch Path（§2.4）
Capture clock path delay: ...   ← Capture Path（§2.4）

Slack = Required Time - Arrival Time
```

时钟路径与数据路径的拆分详见 §2.4–2.6。

---

## 四、串起来：一张时间图

假设时钟周期 10ns，Setup = 0.5ns，Hold = 0.2ns：

**Setup check（满足时序）：**

```
时间轴:
│  Launch CLK ↑          Capture CLK ↑
│  t=0                   t=10ns
│  │                     │
│  ├── CLK→Q: 0.3ns ─────┤
│  ├── 组合逻辑: 8.5ns ───┤
│  ├── 连线: 0.5ns ───────┤
│  │                     │
│  Arrival = 9.3ns       Required = 10 - 0.5 = 9.5ns
│  Slack = 9.5 - 9.3 = +0.2ns ✅
```

**Setup check（违例）：**

若组合逻辑变为 9.0ns：

```
Arrival = 9.8ns, Required = 9.5ns
Slack = -0.3ns ❌ Setup 违例
```

---

## 五、修违例的常见手段

| 违例 | 常见手段 |
|------|----------|
| **Setup** | 降频率、插 pipeline（改 RTL）、减组合层级、换快单元、优化布局布线 |
| **Hold** | 插 delay buffer、调整 CTS 减小 skew、后端 ECO |

详见 04 - 后端流程与签核 §2.6。

---

## 六、和 SDC 的关系

SDC（Synopsys Design Constraints）是时序的「合同」——告诉 STA 工具：

```tcl
# 时钟周期
create_clock -name clk -period 10 [get_ports clk]

# 时钟不确定性（jitter + skew 预算）
set_clock_uncertainty 0.2 [get_clocks clk]

# IO 路径外部延迟
set_input_delay 2 -clock clk [all_inputs]
set_output_delay 2 -clock clk [all_outputs]

# 不做时序检查的路径（如异步复位）
set_false_path -from [get_ports rst_n]
```

原则：

- 约束要**真实**：太松浪费 PPA，太紧无法收敛
- 所有时钟必须 `create_clock`
- 异步信号要正确约束（false path 或 CDC 处理）
- 漏约束 → 虚假满足，芯片上却失败

---

## 七、概念关系总览

```
                    SDC 约束
                       │
                       ▼
    ┌──────────────────────────────────────┐
    │           STA 静态时序分析            │
    │  枚举 Timing Path → 做 Timing Check   │
    └──────────────────────────────────────┘
                       │
         ┌─────────────┼─────────────────────┐
         ▼             ▼                     ▼
   Launch Path   Data Path            Capture Path
   (时钟路径)    (CLK→Q+组合+连线)        (时钟路径)
         │             │                     │
         └──────── Launch/Capture FF ────────┘
                    setup / hold 窗口
```

| 概念 | 一句话 |
|------|--------|
| **触发器** | 边沿采样，有 setup/hold 窗口，是时序路径的端点 |
| **Launch / Capture Path** | 时钟源到 Launch / Capture FF CLK 的时钟网络 |
| **`T_clk_launch` / `T_clk_capture`** | 时钟沿到达 Launch / Capture FF CLK 的绝对时刻 |
| **Data Path** | 数据从 Launch 到 Capture 的路（含 CLK→Q） |
| **Common Path** | Launch / Capture 时钟路径的重叠前缀；CPPR 与此相关 |
| **Timing Path** | 时钟路径 + 数据路径的整体；Reg-to-Reg 最常见 |
| **Setup Check** | 数据能不能在时钟沿前稳定到达 → 决定最高频率 |
| **Hold Check** | 数据会不会太快到达 → 与频率无关，更难修 |
| **Slack** | 正 = 满足，负 = 违例 |

---

## 八、自检清单

- [ ] 能区分 Latch 和 Flip-Flop，知道综合为什么要避免 Latch
- [ ] 能解释 setup 和 hold 的物理含义及违反后果
- [ ] 能说出四种 Timing Path 类型，并知道 Reg-to-Reg 为何最重要
- [ ] 能解释 `T_clk_launch`、`T_clk_capture` 的含义及在 setup/hold 公式中的作用
- [ ] 能区分 Launch FF / Capture FF（角色）与 Launch Path / Capture Path（时钟路径）
- [ ] 能解释 Data Path、Common Path 分别是什么
- [ ] 能说明 Clock Skew 与 Launch / Capture Path 延迟差的关系
- [ ] 知道 CPPR 为什么能改善 slack（公共时钟路径悲观移除）
- [ ] 能读懂 STA 报告中的 startpoint、endpoint、launch/capture clock delay、slack
- [ ] 能区分 setup 和 hold 的 Slack 公式方向
- [ ] 知道 setup 在 slow corner、hold 在 fast corner 最难满足的原因
- [ ] 能列举 False Path、Multi-cycle Path 等约束类 path 的用途
- [ ] 能列举修 setup / hold 违例的常见手段

---

## 九、延伸阅读

| 资源 | 说明 |
|------|------|
| [13 - Data Path 入门（数据路径）](./13-data-path-入门.md) | Data Path 通俗入门版 |
| [14 - Launch/Capture Path 入门](./14-launch-capture-path-入门.md) | 时钟路径通俗入门版，本篇 §2.4 的精简前置 |
| 03 - RTL 综合与时序基础 | 综合、SDC、STA、CDC 系统入门 |
| [11 - Cell Delay 与 Input Transition](./11-cell-delay-and-input-transition.md) | cell delay、slew 查表与链式传播 |
| [notes/01-lib-library-guide](./notes/01-lib-library-guide.md) | `.lib` 中 setup/hold 表、corner 选择 |
| [07 - 面试基础题](./07-interview-questions.md) | Q4–Q5、Q9、Q15 等相关面试题 |
