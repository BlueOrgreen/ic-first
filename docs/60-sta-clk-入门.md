# 60 - STA 与时钟 CLK 小白读懂

> 专题入门 · 约 25–35 分钟 · **STA 预备读** · 零基础友好  
> 读完本篇再读 [41 - STA Step 1](./41-sta-timing-paths-入门.md)、[39 - Setup/Hold](./39-setup-hold-入门.md)

[← SDC 入门](./15-sdc-入门.md) | [返回索引](./README.md) | [下一篇：特殊时序检查·多时钟 →](./61-特殊时序检查-多时钟-入门.md)

> 本文整理自学习问答：**静态时序分析（STA）是什么？时钟 CLK 到底是什么？**  
> 用流水线、班车等比喻讲清概念，并用 **100 MHz** 数值例子走通 `create_clock` → Setup Slack 全流程。

---

## 学习目标

- 用白话解释 **STA（静态时序分析）** 在干什么、和仿真的区别
- 分清 **CLK 的三层含义**：物理信号、逻辑节拍、SDC 时钟对象
- 理解 **Reg-to-Reg 路径** 上 Launch / Capture 与 Setup 检查的关系
- 能跟完 **100 MHz 数值例子**，从 `create_clock` 算到 Setup Slack
- 能回答新手常问的 4 个 CLK / STA 问题

---

## 1. 芯片在干什么？为什么需要 STA？

数字芯片里，大量逻辑靠 **触发器（FF，寄存器）** 工作：

> 每个时钟沿到来时，FF **采样** 输入数据，存下来，再传给下一级。

可以把它想成 **流水线工厂**：

```
时钟「滴」一声 → 工位 A 把产品交给工位 B
再「滴」一声   → 工位 B 再交给工位 C
……
```

**问题：** 产品（数据）从 A 传到 B 是要 **时间的**（要经过门电路、连线）。  
如果传得太慢，下一个时钟沿到了，数据还没到 → **采错数** → 芯片出错。

### 1.1 什么是 STA？

**Static Timing Analysis（静态时序分析）**：

- **不跑仿真**、不灌测试向量
- 用数学把每条「数据要走的路」的 **delay** 算出来
- 检查数据能否在 **规定时钟沿** 之前/之后满足时序

| | 仿真 | STA |
|--|------|-----|
| 干什么 | 给输入、看输出对不对 | 算 delay、看时间够不够 |
| 像什么 | 真的开工厂跑一天 | 用尺子量流水线长度，看能不能赶上节拍 |
| 典型工具 | VCS、Verilog testbench | PrimeTime、Tempus |

**STA 不验证功能对不对**（那是仿真/formal 的事），只验证 **快不快、来不来得及**。

---

## 2. CLK 到底是什么？（三层理解）

「CLK」在不同语境里指的东西略有不同，新手最容易混。分 **三层** 记：

### 2.1 物理层：CLK 是一根方波信号线

- 从芯片 **引脚** 进来，或内部 PLL/分频器 **产生**
- 电压在 **高 / 低** 之间周期性切换
- 就像 **节拍器**：「滴、滴、滴……」有固定间隔

```
CLK 波形（理想）：

高 ‾‾‾|___|‾‾‾|___|‾‾‾
       ↑   ↑   ↑
    上升沿 = 「开工铃」
    FF 通常在这时刻采样数据
```

**物理 CLK** = 真实电路里那根线上的 **电信号**。

---

### 2.2 逻辑层：CLK 是「什么时候该干活」的约定

全芯片（或某个时钟域里）的 FF 约定：

> **只在 CLK 的上升沿（或下降沿）采样数据。**

所以 CLK **不是数据**，而是 **指挥棒**：

| | CLK | 数据（data） |
|--|-----|--------------|
| 携带业务信息 | ❌ 否 | ✅ 是 |
| 作用 | 告诉 FF **何时采样/更新** | 被采样的内容 |

---

### 2.3 STA/SDC 层：CLK 是工具里的「时钟对象」

PrimeTime、DC **不会自己猜** 你的时钟多快。  
你要在 **SDC** 里写清楚，例如：

```tcl
create_clock -name clk -period 10 [get_ports clk]
```

| 你声明的内容 | 含义 |
|--------------|------|
| `[get_ports clk]` | 时钟从 **clk 这个 port** 进来（时钟源） |
| `-period 10` | 每 **10 ns** 一个周期（= **100 MHz**） |
| `-name clk` | 工具里这个时钟叫 `clk` |

**SDC 里的 CLK** = 给工具的 **「理想时刻表」**——周期、边沿时刻、时钟源。  
实际芯片上 CLK 到每个 FF 还有 **时钟树 delay、skew**，STA 会在时刻表基础上再算真实到达时间。

详见 [15 - SDC 入门 §5](./15-sdc-入门.md#5-问题-1班车多久一班create_clock)。

---

### 2.4 不止一个 CLK：主时钟 vs 派生时钟（Figure 8-22）

芯片里常有 **多个时钟频率**。课件 **Figure 8-22** 是最简模型：

```
CLKP（主时钟，从 port 进来）
  │
  ├──→ 直接驱动 CPU 等高-speed 逻辑
  │
  └──→ [ Div 4 freq ] ──→ 慢速外设时钟（频率 = CLKP ÷ 4）
```

| 类型 | 例子 | SDC | 周期（若 CLKP=10ns） |
|------|------|-----|----------------------|
| **Primary Clock** | CLKP | `create_clock` | **10 ns** |
| **Generated Clock** | Div4 输出 | `create_generated_clock -divide_by 4` | **40 ns** |

**人话：**

- **CLKP** = 主班车，每 10 分钟一班
- **Div 4** = 某区域把时刻表 **放慢 4 倍**，每 40 分钟一班
- STA 必须 **两个时刻表都声明**，否则分频域 FF 的 Setup 会按错的周期去查

```tcl
create_clock -name CLKP -period 10 [get_ports CLKP]

create_generated_clock -name CLK_DIV4 \
  -source [get_ports CLKP] -divide_by 4 \
  [get_pins div4_inst/clk_out]
```

完整图解见 [15 - SDC §15.1](./15-sdc-入门.md#151-课件图主时钟-clkp-与-4-分频figure-8-22)；**快→慢跨域 Setup 为何 Setup4 最严格** 见 [61 - 特殊时序检查·多时钟 §4 Figure 8-26](./61-特殊时序检查-多时钟-入门.md#4-课件图快时钟域--慢时钟域figure-8-26)；门级分频见 [58 - 时钟分频读图](./58-clock-divider-circuit-入门.md)。

---

## 3. 班车比喻（全文就记这个）

想象芯片是一家 **物流中转站**（来自 [15 - SDC](./15-sdc-入门.md)）：

```
外面货车 → 进站卸货 → 站内分拣 → 装车出站 → 外面收货
```

| 现实 | 芯片里 |
|------|--------|
| **班车时刻表** | SDC 里 `create_clock -period 10` |
| **班车到站** | 时钟上升沿 |
| **货物** | FF 之间传递的数据 |
| **规则** | 货物必须在 **下一班出发前** 到位 → **Setup** |
| **STA** | 量每段路多长，看来不来得及 |

---

## 4. STA 在查什么？

### 4.1 拆成 timing path

STA 先把设计拆成一条条 **时序路径**。最常见的是 **Reg-to-Reg**（寄存器到寄存器）：

```
Launch FF（发射）              Capture FF（捕获）
    Q ──→ [组合逻辑 + 连线] ──→ D
    ↑                              ↑
 CLK 沿①                       CLK 沿②（下一个周期）
```

四种路径类型见 [41 - STA Step 1](./41-sta-timing-paths-入门.md)。

### 4.2 Setup 与 Hold（一句话）

| 检查 | 人话 | 怕什么 |
|------|------|--------|
| **Setup** | 下一个沿之前，数据到了吗？ | 传 **太慢**，赶不上 |
| **Hold** | 这个沿之后，旧数据还稳定吗？ | 传 **太快**，被下一拍冲掉 |

**CLK 的 period** 直接决定 Setup 的「时间预算」：频率越高，预算越紧。

---

## 5. 从 `create_clock` 到 Setup Slack（总流程）

```mermaid
flowchart TB
    subgraph PHY["① 物理层"]
        WAVE["芯片上 CLK 方波<br/>port clk 引脚"]
    end

    subgraph SDC["② 你写 SDC"]
        CC["create_clock -period 10<br/>[get_ports clk]"]
    end

    subgraph STA["③ STA 工具"]
        PATH["拆 Reg-to-Reg timing path"]
        CLKPATH["算 Launch/Capture 时钟到达时间"]
        DATAPATH["算数据路径 delay<br/>.lib + SPEF"]
        CHECK["Setup: Required − Arrival = Slack"]
    end

    WAVE --> CC
    CC --> PATH
    PATH --> CLKPATH
    PATH --> DATAPATH
    CLKPATH --> CHECK
    DATAPATH --> CHECK
    CHECK --> R{Slack ≥ 0?}
    R -->|是| OK["时序满足 ✅"]
    R -->|否| NG["Setup 违例 ❌<br/>需优化 / 降频"]
```

**逐步说明：**

| 步骤 | 做什么 |
|------|--------|
| **①** | 芯片上有一根 CLK 线，周期性翻转 |
| **②** | SDC 告诉工具：周期 10 ns、从哪个 port 来 |
| **③a** | STA 沿时钟树算 Launch FF、Capture FF 的 **时钟沿时刻** |
| **③b** | STA 沿数据路径累加 **cell delay + wire delay** |
| **③c** | 比较「数据何时到」vs「沿②前必须到」→ **Setup Slack** |

---

## 6. 数值例子：100 MHz 走通 Setup Slack

下面用一个 **极简 Reg-to-Reg 路径**，手算一遍直觉（真实 PT 报告更细，但逻辑相同）。

### 6.1 SDC：定义 100 MHz 时钟

```tcl
create_clock -name clk -period 10 [get_ports clk]
```

| 参数 | 值 |
|------|-----|
| 频率 | **100 MHz** |
| 周期 T | **10 ns** |
| 含义 | 每 10 ns 来一个上升沿 |

---

### 6.2 电路与路径

```
         clk
          │
    ┌─────┴─────┐
    │           │
  REG_A       REG_B
    Q ──U1──U2──→ D
```

- **Launch**：REG_A 在 **t = 0 ns** 的上升沿发出数据（简化：时钟 skew = 0）
- **Capture**：REG_B 在 **t = 10 ns** 的下一个上升沿采样

---

### 6.3 累加数据路径 delay（Arrival Time）

| 段落 | delay | 累计到达 REG_B.D |
|------|-------|------------------|
| REG_A CLK→Q | 0.30 ns | 0.30 ns |
| 单元 U1 | 1.20 ns | 1.50 ns |
| 连线 | 0.50 ns | 2.00 ns |
| 单元 U2 | 1.80 ns | 3.80 ns |
| **Arrival Time** | | **3.80 ns** |

> 真实 STA 从 `.lib` 查 cell delay、从 SPEF 算 wire delay，见 [18 - Cell Delay](./18-cell-delay-slew-load-入门.md)、[21 - STA 输入文件](./21-sta-input-files-入门.md)。

**含义：** Launch 沿（0 ns）之后 **3.80 ns**，数据到达 REG_B 的 D 端。

---

### 6.4 算 Required Time（Capture 沿前必须到位）

Capture FF 的 setup 要求来自 `.lib`（假设 **T_setup = 0.20 ns**）：

```
Required Time = Capture 时钟沿时刻 − T_setup
              = 10.00 ns − 0.20 ns
              = 9.80 ns
```

**含义：** 数据必须在 **9.80 ns 之前** 稳定，REG_B 才能正确采样。

---

### 6.5 Setup Slack

```
Setup Slack = Required Time − Arrival Time
            = 9.80 ns − 3.80 ns
            = +6.00 ns  ✅
```

| Slack | 含义 |
|-------|------|
| **+6.00 ns** | 还早 6 ns 到位，**时序满足**，100 MHz 跑得动 |
| **0 ns** | 刚好踩线 |
| **负值** | **Setup 违例**，这条路径跑不到 100 MHz |

---

### 6.6 波形直觉（同一例子）

```
clk        ‾|___|___|___
            0   5  10  15  (ns)

REG_A.Q         ╱‾‾‾‾‾‾‾‾‾‾
               ╱
Launch@0 ─────╱

REG_B.D            ╱‾‾‾‾‾‾
                  ╱
Arrival@3.8 ─────╱
                  ↑
            必须在 9.8 之前稳定 ──→ Slack = 9.8 − 3.8 = +6.0 ns

Capture@10 ────────────────────↑
                          采样沿
```

---

### 6.7 如果 Slack 变负会怎样？

假设 SS 慢角下 U2 delay 从 1.8 ns 变成 **4.5 ns**（PVT 变慢）：

```
Arrival = 0.3 + 1.2 + 0.5 + 4.5 = 6.5 ns
Slack   = 9.8 − 6.5 = +3.3 ns   （仍满足，但余量变小）
```

若总数据 path 再长到 **10.0 ns**：

```
Slack = 9.8 − 10.0 = −0.2 ns  ❌ Setup 违例
```

**这就是为什么慢角（SS + 高温 + 低电压）要签核 Setup**——delay 变大，同样的 10 ns 周期更容易违例。见 [48 - PVT §6](./48-pvt-入门.md#6-为什么-delay-最大时sta-要查-setup深入)。

---

### 6.8 频率与 Slack 的关系

同一数据 path delay ≈ 6.5 ns 时：

| 目标频率 | period | Required（T_setup=0.2） | Slack |
|----------|--------|-------------------------|-------|
| 100 MHz | 10 ns | 9.8 ns | 9.8−6.5 = **+3.3 ns** ✅ |
| 125 MHz | 8 ns | 7.8 ns | 7.8−6.5 = **+1.3 ns** ✅ |
| 150 MHz | 6.67 ns | 6.47 ns | 6.47−6.5 = **−0.03 ns** ❌ |

**Setup 决定最高频率 Fmax**——周期再缩短，Slack 变负。详见 [39 - Setup/Hold §9](./39-setup-hold-入门.md#9-最高工作频率面试常考)。

---

## 7. CLK 在 STA 全流程中的位置（ASCII 总图）

```
┌─────────────────────────────────────────────────────────────┐
│  物理：clk port 上方波进芯片                                  │
└───────────────────────────┬─────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  SDC：create_clock -period 10 [get_ports clk]               │
│       → 定义周期、边沿、时钟源                                 │
└───────────────────────────┬─────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  STA 输入：网表 + SDC + .lib +（Signoff 时）SPEF             │
└───────────────────────────┬─────────────────────────────────┘
                            ↓
         ┌──────────────────┴──────────────────┐
         ↓                                      ↓
  时钟路径 delay                          数据路径 delay
  (Launch/Capture CLK)                    (CLK→Q + 组合逻辑 + 线)
         ↓                                      ↓
         └──────────────────┬──────────────────┘
                            ↓
              Setup Slack = Required − Arrival
                            ↓
                    WNS / TNS 报告
```

**CLK 既是节拍器，也是 deadline 的基准线。** 没有 `create_clock`，Reg-to-Reg 路径 **完全没法查**。

---

## 8. 新手常问 4 题

**Q1：CLK 和数据有什么区别？**

> CLK 是 **节拍**，数据是 **被节拍采样的内容**。CLK 一般不参与逻辑运算，只控制 FF 何时更新。

**Q2：一个芯片只有一个 CLK 吗？**

> 不一定。常有 **主时钟 CLKP**（`create_clock`）和 **内部分频/PLL 派生时钟**（`create_generated_clock`）。例如 CLKP ÷4 后 period 变 4 倍，挂在分频域的 FF 用 **更长的 Setup 预算**。不同 CLK 域之间的路径是 **CDC**，需同步器，不能当普通 Reg-to-Reg 查。见 [15 - SDC §15.1](./15-sdc-入门.md#151-课件图主时钟-clkp-与-4-分频figure-8-22)。

**Q3：Verilog 里的 `input clk` 和 SDC 里的时钟是一回事吗？**

> 相关但不等同。Verilog 的 `clk` 是 **端口名**；`create_clock` 是在这个 port 上 **附加时序语义**（周期、波形）。综合/STA 读网表 + SDC，光有 port 不够。

**Q4：仿真通过了，还要 STA 吗？**

> 要。仿真通常只覆盖你写的测试向量；STA **穷举所有 timing path** 在所有 corner 下是否满足。仿真不替代 Signoff STA。

---

## 9. STA vs 仿真 vs SDC 分工

| 角色 | 一句话 |
|------|--------|
| **RTL / 网表** | 电路长什么样 |
| **SDC** | 时钟多快、IO 延迟、哪些路径不查（**考试大纲**） |
| **STA** | 按 SDC 量 delay，判 Setup/Hold（**改卷**） |
| **仿真** | 给输入看输出功能对不对（**实跑业务**） |

---

## 10. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **STA** | 不跑仿真，算每条 path 的 delay，看 **来不来得及** 跟上时钟沿 |
| **CLK（物理）** | 芯片上的 **周期性方波**，FF 在沿上采样 |
| **CLK（SDC）** | `create_clock` 定义的 **时刻表**（周期、源、波形） |
| **Setup Slack** | Capture 沿前的 deadline − 数据到达时间；**≥ 0 才满足** |
| **关系** | CLK 定 **节拍**；STA 查数据能不能 **跟上节拍** |

---

## 11. 自检清单

- [ ] 能区分 STA 与仿真的用途
- [ ] 能说出 CLK 的三层：物理信号 / 逻辑节拍 / SDC 对象
- [ ] 能画出 Reg-to-Reg 路径上 Launch 沿与 Capture 沿
- [ ] 能解释 Arrival、Required、Setup Slack 的含义
- [ ] 能跟完 §6 的 100 MHz 数值例子
- [ ] 知道为什么慢角 PVT 下 Setup 更紧

---

## 12. 推荐学习顺序

```
15 SDC（create_clock 怎么写）
         ↓
60 本篇（STA + CLK 是什么）  ← 你在这里
         ↓
61 特殊时序检查·多时钟（Figure 8-26）
         ↓
41 STA Step 1（四种 timing path）
         ↓
13 Data Path → 14 Launch/Capture → 39 Setup/Hold
         ↓
18 Cell Delay → 21 STA 输入文件 → 22 STA 检查类型
```

---

## 13. 延伸阅读

| 文档 | 内容 |
|------|------|
| [15 - SDC 入门](./15-sdc-入门.md) | 班车比喻、`create_clock` 四要素、Figure 7-2/7-3/7-4 |
| [61 - 特殊时序检查·多时钟](./61-特殊时序检查-多时钟-入门.md) | Figure 8-26 快→慢 Setup4、多时钟 STA |
| [41 - STA Step 1](./41-sta-timing-paths-入门.md) | 四种 timing path |
| [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) | Slack 公式、Launch/Latch 沿 |
| [14 - Launch/Capture Path](./14-launch-capture-path-入门.md) | 时钟树、skew |
| [21 - STA 输入文件](./21-sta-input-files-入门.md) | 网表 + SDC + .lib + SPEF |
| [48 - PVT §6](./48-pvt-入门.md#6-为什么-delay-最大时sta-要查-setup深入) | 慢角与 Setup 签核 |
| [09 - 触发器与时序路径](./09-flip-flop-timing-check-and-path.md) | Timing Check、读 PT 报告 |

---

*文档版本：v1.0 · STA/CLK 小白问答 + 100 MHz Setup Slack 走读*
