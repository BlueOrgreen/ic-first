# 63 - Time Borrowing（时间借用）入门

> 专题入门 · 约 30–40 分钟 · 配合 [39 - Setup/Hold](./39-setup-hold-入门.md)、[45 - 基本逻辑单元](./45-basic-logic-cells-入门.md) 阅读

[← 特殊时序检查·多时钟入门](./61-特殊时序检查-多时钟-入门.md) | [返回索引](./README.md) | [下一篇：Data To Data Check →](./64-data-to-data-check-入门.md)

> 课件来源：Coachip · Introduction to Static Timing Analysis · **Time Borrowing / Cycle Stealing**  
> 本文整理自 Time Borrowing 课件幻灯片，结合 Latch 行为与 STA 检查重写。

---

## 学习目标

- 理解 **Latch** 的 **Opening Edge** 与 **Closing Edge**，能根据 **LH/LN** 判断极性
- 能用**自己的话**解释 **Time Borrowing**（也叫 **Cycle Stealing**）
- 区分 **DFF 流水线** 与 **Latch 流水线** 的时序弹性
- 知道 STA 工具如何对 Latch 路径做 **borrow / repay** 检查
- 明白为何 ASIC 主流用 DFF，但 Latch 在特定场景仍有价值

---

## 1. 一句话总览

**Time Borrowing（时间借用）** 是利用 Latch **电平敏感、透明传输** 的特性：组合逻辑可以 **跨名义时钟周期边界** 继续传播数据，只要在接收端 Latch 的 **Closing Edge（关闭沿）** 之前稳定即可。

| 别名 | 含义 |
|------|------|
| **Time Borrowing** | 从相邻周期「借」时间 |
| **Cycle Stealing** | 从下一周期「偷」时间 |

**人话：** DFF 像「只在整点打卡」；Latch 像「关门前的透明窗口」——窗口关上前，数据还能再跑一会儿。

---

## 2. 课件图：Latch 与 Closing Edge

![Time Borrowing：Latch 符号、Clk/D/Q 波形与 Closing Edge](./assets/time-borrowing-latch-slide.png)

幻灯片右侧包含两部分：

| 部分 | 内容 |
|------|------|
| **Latch 符号** | `D`（数据）、`Clk`（时钟）、`Q`（输出） |
| **时序波形** | `Clk`、`D`、`Q` 三行；红圈标出 **Closing Edge** |

幻灯片左侧文字要点：

1. Time Borrowing / Cycle Stealing **发生在 Latch 上**。
2. **Opening Edge**：时钟某一沿使 Latch **透明**，`Q` 跟随 `D`。
3. **Closing Edge**：时钟另一沿 **关闭** Latch，此后 `D` 的变化不再传到 `Q`。

红圈处正是 Time Borrowing 的关键：**Closing Edge 到来前的最后一刻**，`Q` 仍跟踪 `D`；沿上锁存后，`D` 再变也不影响 `Q`。

---

## 3. Latch 基础：透明期与两沿

### 3.1 电平敏感 vs 边沿敏感

| | **Latch（锁存器）** | **DFF（触发器）** |
|--|---------------------|-------------------|
| 敏感方式 | **电平敏感** | **边沿敏感** |
| 透明期 | 有（使能/时钟有效期间 `Q=D`） | 无 |
| 采样时刻 | **Closing Edge** | Launch/Capture **边沿** |
| ASIC 主流 | 特定场景 | ✅ 主流 |

详见 [45 - 基本逻辑单元 §4](./45-basic-logic-cells-入门.md#4-时序逻辑单元详解)、01 - 数字逻辑 §2。

### 3.2 Opening Edge 与 Closing Edge（定义）

| 术语 | 英文 | 判断标准 |
|------|------|----------|
| **开启沿** | Opening Edge | Latch **刚变透明** 的时钟跳变，`Q` 开始跟随 `D` |
| **关闭沿** | Closing Edge | Latch **刚变不透明** 的时钟跳变，锁存当前 `D`；之后 `D` 不再影响 `Q` |
| **透明期** | Transparent Phase | Opening 之后、Closing 之前，`Q` 与 `D` 组合连通 |

> **注意：** 不是「上升沿一定是 Opening」——**取决于 Latch 是高使能还是低使能**（见 §3.3）。

### 3.3 LH / LN 对照：极性决定哪条沿

标准单元命名（见 [54 - 单元命名 §4.1](./54-standard-cell-naming-入门.md#41-锁存器latch)）：

| Prefix | 使能极性 | 透明条件 | Opening Edge | Closing Edge | STA 有效采样 |
|--------|----------|----------|--------------|--------------|--------------|
| **LH** | High enable | `EN/Clk = 1` | **上升沿**（0→1） | **下降沿**（1→0） | 下降沿 |
| **LN** | Low enable | `EN/Clk = 0` | **下降沿**（1→0） | **上升沿**（0→1） | 上升沿 |

**LH（高电平透明）——课件图即此类：**

```
Clk:  ___|‾‾‾‾‾‾‾‾|___|‾‾‾‾‾‾‾‾|___
         ↑ Opening    ↑ Closing
       上升沿        下降沿
       （变透明）    （锁存并关闭）
```

```
        ┌──── 透明期（Q 跟随 D）────┐
D  ─────┤                            ├─────
        └────────────────────────────┘
Clk ‾‾‾‾‾|________________________|‾‾‾‾‾
       Opening              Closing
```

**LN（低电平透明）——极性相反：**

```
Clk:  ‾‾‾|___|‾‾‾|___|‾‾‾
        ↑ Closing  ↑ Opening
      上升沿      下降沿
    （锁存关闭）  （变透明）
```

```
        ┌──── 透明期（Q 跟随 D）────┐
D  ─────┤                            ├─────
        └────────────────────────────┘
Clk _____|‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾|_____
       Closing              Opening
```

### 3.4 如何判断：口诀与工程确认

**三步口诀：**

```
1. 先问：什么电平下 Latch 透明？
   - 高电平透明（LH）→ Opening = 0→1，Closing = 1→0
   - 低电平透明（LN）→ Opening = 1→0，Closing = 0→1

2. 透明期 = Opening 之后、Closing 之前

3. STA 的有效采样时刻 = Closing Edge（Time Borrowing 的边界）
```

**波形自测：** 在透明期内改变 `D`，`Q` 应跟着变；过了 Closing Edge 再改 `D`，`Q` 不变——那个沿就是 Closing Edge。

**工程里不要只靠猜，用以下方式确认：**

| 方法 | 怎么做 |
|------|--------|
| **看单元名** | `DLH` / `LH` → 高使能；`DLN` / `LN` → 低使能 |
| **看 datasheet / .lib** | 查 `timing_type`（如 `setup_rising` / `hold_falling`），对应 closing edge 极性 |
| **看网表 pin** | `G`（gate/enable）与 `CK` 的连接关系 |
| **看 STA 报告** | Launch/Capture 会标 `rising` / `falling`，以及 `level-sensitive` |
| **看仿真** | 透明期 `Q` 跟 `D`；关闭后 `D` 变而 `Q` 不变 |

课件图中 `Clk` 高电平期间 `Q` 跟 `D`、下降沿锁存 → **高使能 Latch（LH）**：Opening = 上升沿，Closing = 下降沿（红圈处）。

### 3.5 与 DFF 的边界（避免混淆）

| | **Latch** | **DFF** |
|--|-----------|---------|
| 敏感方式 | **电平**（一段电平内都透明） | **边沿**（只在跳变瞬间采样） |
| Opening/Closing | 成对出现，中间是透明期 | 通常只说一个 **active edge** |
| STA 采样点 | **Closing Edge** | Launch/Capture **边沿** |
| Time Borrowing | ✅ 有（透明期可跨周期借用） | ❌ 无 |

DFF 没有「透明期」，因此也没有 Time Borrowing 那种跨周期借用。

### 3.6 波形解读（对应课件图）

```
Clk:  ‾‾‾|___|‾‾‾|___|‾‾‾
              ↑ Closing Edge（红圈）
D:    ______|‾‾‾‾‾‾|____
Q:    ______|‾‾‾‾‾‾|____   ← 透明期内 Q 跟随 D
```

- Closing Edge **之前**：`Q` 仍跟踪 `D`。
- Closing Edge **瞬间**：锁存 `D` 的当前值到 `Q`。
- Closing Edge **之后**：`D` 变化不再影响 `Q`。

---

## 4. Time Borrowing 是什么？

### 4.1 与 DFF 流水线的对比

**DFF 流水线（边沿触发）：**

```
Cycle N              Cycle N+1
├────────────────────┤
Launch 沿 ─────────── Capture 沿
数据须在一个完整 Tc 内到达
```

**Latch 流水线（电平敏感）：**

```
Cycle N              Cycle N+1
├────透明期────┤├────透明期────┤
Launch 关闭沿 ───── Capture 关闭沿
     ↑                    ↑
     └── 可借用 Δt 时间 ──┘
```

- **DFF**：在 **单个边沿** 采样，Setup 窗口固定在一个周期内。
- **Latch**：在 **Closing Edge** 采样；透明期末段可 **借用相邻周期** 的时间。

### 4.2 借用与归还（Borrow / Repay）

Latch 流水线通常 **成对** 出现：发射端 Latch + 接收端 Latch。

```
Launch Latch          组合逻辑           Capture Latch
  关闭沿 ─────────────────────────────── 关闭沿
         │←── 名义周期 Tc ──→│
         │                    │
         └── 实际可多用 Δt ───┘  （Time Borrowing）
```

| 概念 | 含义 |
|------|------|
| **Borrow（借）** | 发射端关闭后，数据仍可在透明期内传播，**晚于名义边界** 到达 |
| **Repay（还）** | 下一级路径 **可用时间变少**，须在 Capture 的 Closing Edge 前赶到 |
| **借用量 Δt** | 受透明期宽度、上下游 Latch 相位、时钟占空比限制 |

**直觉：** 这一级「多用了」Δt，下一级就要「少 Δt」——总预算仍守恒，只是 **在周期边界上重新分配**。

### 4.3 数值例子（示意）

设时钟周期 `Tc = 10 ns`，Latch 高电平透明 `5 ns`：

```
名义要求：组合逻辑 delay ≤ 10 ns（DFF 思维）

Latch 路径：
  - Launch 在 0 ns 关闭，数据从 0 ns 起可传播
  - Capture 在 10 ns 关闭
  - 若 Launch 与 Capture 同相，透明期末段可延伸到 10 ns 前
  - 组合逻辑实际可有 10 ns + 部分透明期 ≈ 最多借到 ~5 ns（取决于拓扑）
```

具体借用量由 **STA 的 latch time borrowing 分析** 计算，不能凭感觉心算——工具会枚举 launch/capture 的 closing edge 配对。

---

## 5. STA 如何检查 Latch 路径？

### 5.1 与 Setup/Hold 的关系

[39 - Setup/Hold](./39-setup-hold-入门.md) 中的 **Latch Edge** 在 DFF 路径里指 **采样沿**。对 Latch 路径：

| 检查 | DFF 路径 | Latch 路径 |
|------|----------|------------|
| Setup | 数据在 **capture 边沿前** 稳定 | 数据在 **capture closing edge 前** 稳定 |
| Hold | 边沿后保持 | **closing edge 后** 保持 |
| 时间弹性 | 无 | 有（borrow/repay） |

Setup Slack 直觉（Latch 路径，简化）：

```
Required = T_capture_closing − T_setup_latch
Arrival  = T_launch_closing + T_clk→Q + T_data
Slack    = Required − Arrival
```

工具会在 **max** 角（慢 corner）检查能否在 closing edge 前到达；**min** 角检查 hold。

### 5.2 与 Multi-cycle Path 的区别

| | **Time Borrowing** | **Multi-cycle Path** |
|--|-------------------|----------------------|
| 机制 | Latch 透明期天然产生 | SDC `set_multicycle_path` 显式放宽 |
| 适用 | Latch-based 设计 | 主要为 DFF 路径 |
| 约束 | 借还要还，总量守恒 | 声明 N 周期才采样 |
| 详见 | 本篇 | [22 - STA 检查 §8](./22-sta-checks-入门.md) |

二者都「放宽」了名义单周期限制，但 **物理机制不同**：前者来自 Latch 结构，后者来自 **时序约束声明**。

### 5.3 PrimeTime / STA 报告中的线索

Latch 路径在报告中可能出现：

- Path 经过 **latch** 单元（如 `DLH`、`DLL` 等，见 [54 - 单元命名 LH/LN](./54-standard-cell-naming-入门.md#41-锁存器latch)）
- **Time borrowing** 或 **borrowed time** 字段
- Launch/Capture 为 **level-sensitive** 而非 **rising/falling edge**

---

## 6. 典型 Latch 流水线结构

### 6.1 两级 Latch（Master-Slave 直觉）

```
        ┌─ L1（透明）─┐   组合逻辑   ┌─ L2（透明）─┐
Clk ────┤             ├──────────────┤             ├──→
        └─────────────┘              └─────────────┘
```

常见做法：Launch Latch 与 Capture Latch **相位交错**（一个高透明、一个低透明），避免组合逻辑与两级透明期重叠造成竞争。

### 6.2 为何能缓解关键路径？

```
DFF 设计：关键路径 delay 必须 < Tc
Latch 设计：关键路径 delay 可 ≈ Tc + 透明期的一部分
```

长组合逻辑可 **分摊** 到相邻周期的透明窗口，有利于 **提高 Fmax** 或 **减少 pipeline 级数**——这是 Intel 等高性能设计历史上使用 Latch 的原因之一。

---

## 7. 工程利弊

### 7.1 优点

| 优点 | 说明 |
|------|------|
| **时序弹性** | 跨周期分摊组合 delay |
| **潜在更高频率** | 同等逻辑深度下有时优于纯 DFF |
| **面积/功耗** | Latch 单元有时比 DFF 更紧凑（工艺相关） |

### 7.2 代价与风险

| 代价 | 说明 |
|------|------|
| **STA 复杂** | 需 latch borrowing 分析，工具配置更多 |
| **Hold 敏感** | 透明期带来额外 min-delay 风险 |
| **DFT 困难** | 扫描链、ATPG 覆盖率更难，见 [10 - DFT](./10-dft-入门.md)、[07 - 面试题 Q2](./07-interview-questions.md) |
| **综合警告** | RTL 意外推断的 Latch **不是** 刻意设计的 borrowing 流水线 |

> **区分两件事：**  
> - **刻意设计的 Latch 流水线** → Time Borrowing 是特性  
> - **RTL 不完整 `if` 推断的 Latch** → 综合警告，通常要修 RTL

---

## 8. 概念关系图

```mermaid
flowchart TB
    subgraph latch [Latch 行为]
        OE[Opening Edge] --> TP[透明期 Q=D]
        TP --> CE[Closing Edge 锁存]
    end

    subgraph tb [Time Borrowing]
        DP[组合逻辑延迟] --> Q{Closing Edge 前稳定?}
        Q -->|是| OK[借用成功 Slack≥0]
        Q -->|否| VIOL[Setup 违例]
    end

    CE --> Q
```

---

## 9. 与已学知识的衔接

| 文档 | 关联 |
|------|------|
| [45 - 基本逻辑单元 §4.1](./45-basic-logic-cells-入门.md#41-latch--锁存器电平敏感) | D Latch 透明/保持行为 |
| [39 - Setup/Hold](./39-setup-hold-入门.md) | Launch/Latch Edge、Slack 公式 |
| [14 - Launch/Capture Path](./14-launch-capture-path-入门.md) | 时钟路径与 skew |
| [22 - STA 检查类型](./22-sta-checks-入门.md) | Setup/Hold、Multi-cycle、特殊检查 |
| [61 - 多时钟特殊检查](./61-特殊时序检查-多时钟-入门.md) | 另一类「特殊 STA」 |
| [07 - 面试题 Q2](./07-interview-questions.md) | Latch vs FF、后端为何避免意外 Latch |

---

## 10. 面试速答

**Q：Time Borrowing 是什么？**

> 利用 Latch 透明期，让组合逻辑在名义周期边界之后仍能传播数据，只要在接收端 Latch 的 Closing Edge 前稳定。也叫 Cycle Stealing。

**Q：Opening Edge 和 Closing Edge 分别是什么？怎么判断？**

> Opening Edge 使 Latch 透明，Q 跟随 D；Closing Edge 关闭 Latch 并锁存 D。先确定高使能（LH）还是低使能（LN）：LH 则 Opening=上升沿、Closing=下降沿；LN 则相反。不确定时查单元名、.lib 或 STA 报告。

**Q：LH 和 LN 的 Opening/Closing 有何不同？**

> LH 高电平透明：Opening=上升沿，Closing=下降沿。LN 低电平透明：Opening=下降沿，Closing=上升沿。STA 的有效采样时刻都是 Closing Edge。

**Q：Time Borrowing 和 Multi-cycle Path 有何不同？**

> Time Borrowing 是 Latch 电平敏感带来的物理特性，借还要还；Multi-cycle 是 SDC 声明 N 周期才采样，主要用于 DFF 路径。

**Q：为什么 ASIC 主流用 DFF 而不是 Latch？**

> DFF 边沿触发，STA/DFT/综合工具链成熟；意外 Latch 难收敛。Latch 多用于刻意设计的流水线或特定低功耗场景。

**Q：Closing Edge 在时序图里为什么被红圈标出？**

> 那是 **有效采样时刻**——Time Borrowing 的边界：此前 Q 仍跟 D，此后锁存不变。

---

## 11. 自检清单

- [ ] 能解释 Opening Edge、Closing Edge、透明期
- [ ] 能根据 LH/LN 判断 Opening/Closing 是上升沿还是下降沿
- [ ] 知道工程上如何用单元名、.lib、STA 报告确认极性
- [ ] 能用一句话说明 Time Borrowing / Cycle Stealing
- [ ] 能对比 DFF 与 Latch 路径的时序弹性
- [ ] 知道 borrow 与 repay 的守恒关系
- [ ] 能区分「刻意 Latch 流水线」与「RTL 意外推断 Latch」
- [ ] 知道 Time Borrowing 与 Multi-cycle Path 的区别

---

## 12. 延伸阅读

| 文档 | 内容 |
|------|------|
| [39 - Setup/Hold 入门](./39-setup-hold-入门.md) | Launch/Latch Edge、Slack 推导 |
| [45 - 基本逻辑单元](./45-basic-logic-cells-入门.md) | Latch vs DFF 对比表 |
| [54 - 标准单元命名 §4.1](./54-standard-cell-naming-入门.md#41-锁存器latch) | LH/LN 前缀与使能极性 |
| [22 - STA 检查类型](./22-sta-checks-入门.md) | Setup/Hold、Multi-cycle、特殊检查全景 |
| [61 - 特殊时序检查·多时钟](./61-特殊时序检查-多时钟-入门.md) | 另一类特殊 STA |
| [09 - 触发器与时序路径](./09-flip-flop-timing-check-and-path.md) | Timing Check 深入 |
| [07 - 面试基础题](./07-interview-questions.md) | Latch 相关面试题 |

---

## 参考来源

- Coachip · Introduction to Static Timing Analysis · Slide 12 - Time Borrowing
- 《Static Timing Analysis for Nanometer Designs: A Practical Approach》· Latch-Based Design / Time Borrowing 相关章节
