# 14 - Launch Path 与 Capture Path 入门

> 专题入门 · 约 30–45 分钟 · 配合 [13 - Data Path 入门](./13-data-path-入门.md) 阅读

[← Data Path 入门](./13-data-path-入门.md) | [返回索引](./README.md) | [下一篇：Clock Skew 概念及影响 →](./52-clock-skew-入门.md)

---

## 学习目标

- 理解 Launch Path 和 Capture Path 是什么
- 能区分 Launch / Capture Path 与 Data Path
- 知道 `T_clk_launch`、`T_clk_capture` 的含义
- 理解 Clock Skew 与两条时钟路径的关系
- 知道 Setup / Hold 为何选用不同的 Capture 沿
- 理解 **CTS 为何主要优化 Launch / Capture Path，而非 Data Path**
- 能初步阅读 STA 报告中的 clock path 段

---

## 1. 一句话定义

| 概念 | 一句话 |
|------|--------|
| **Launch Path** | 时钟从源到 **Launch FF 的 CLK 引脚** 的路 |
| **Capture Path** | 时钟从源到 **Capture FF 的 CLK 引脚** 的路 |
| **Launch FF** | 在这条时序路径里 **发射数据** 的触发器 |
| **Capture FF** | 在这条时序路径里 **采样数据** 的触发器 |

**类比：**

- **Data Path** = 信从 A 送到 B 用了多久
- **Launch Path** = A 那边「闹钟」什么时候响
- **Capture Path** = B 那边「闹钟」什么时候响

Setup / Hold 能不能过，既看信送得快不快（Data Path），也看两边闹钟是否对齐（Launch / Capture Path）。

---

## 2. 三条路拼成一条完整时序路径

以最常见的 **Reg-to-Reg** 为例：

```
                         Launch Path
              时钟源 ──────────────────→ Launch FF 的 CLK
                                              │
                                         CLK→Q 触发
                                              │
Launch FF 的 Q ═══════ Data Path ═══════════→ Capture FF 的 D
                                              ↑
                         Capture Path        │ 在这里采样
              时钟源 ──────────────────→ Capture FF 的 CLK
```

STA 分析一条路径时，同时在算：

1. **Launch Path delay** — 时钟多久到达 Launch FF
2. **Data Path delay** — 数据从 Q 到 D 多久
3. **Capture Path delay** — 时钟多久到达 Capture FF

---

## 3. Launch Path 详解

### 3.1 它是什么？

**Launch Path = 时钟源 → buffer → buffer → … → Launch FF 的 CLK 引脚**

```
时钟源 (CLK_ROOT / PLL / IO pad)
    │
    ├── buffer ── buffer ── ... ──→ Launch FF 的 CLK
    │         Launch Clock Path
    │
    └── （其他分支去别的 FF）
```

### 3.2 它决定什么？

决定 **Launch FF 什么时候被时钟触发**，从而把 Q 推出去。

对应 STA 里的 **`T_clk_launch`**：

```
T_clk_launch = 时钟沿到达 Launch FF CLK 引脚的绝对时刻
```

这一刻之后，Launch FF 开始 **CLK→Q**，数据才从 Q 出发走 Data Path。

### 3.3 时间线

```
时间 →
              T_clk_launch
                   │
                   ↓
Launch FF CLK: ────┐
                   ↑ 上升沿
                   │
                   └──→ CLK→Q ──→ Data Path 开始
```

---

## 4. Capture Path 详解

### 4.1 它是什么？

**Capture Path = 时钟源 → buffer → buffer → … → Capture FF 的 CLK 引脚**

和 Launch Path 同源，但 **终点是另一颗 FF 的 CLK**。

```
时钟源 (CLK_ROOT)
    │
    ├── buffer ── buffer ── ... ──→ Capture FF 的 CLK
    │         Capture Clock Path
```

### 4.2 它决定什么？

决定 **Capture FF 什么时候在 D 端采样**。

对应 STA 里的 **`T_clk_capture`**：

```
T_clk_capture = 时钟沿到达 Capture FF CLK 引脚的绝对时刻
```

### 4.3 Setup 和 Hold 用的 Capture 沿不同（重要）

| 检查 | Capture 用哪一拍 | 典型关系（同源同频 Reg-to-Reg） |
|------|------------------|--------------------------------|
| **Setup** | **下一拍**的时钟沿 | `T_clk_capture ≈ T_clk_launch + T_period` |
| **Hold** | **同一拍**的时钟沿 | `T_clk_capture = T_clk_launch` |

STA 报告里看 **Path Type**：

- `max (setup)` → 查下一拍 capture 沿
- `min (hold)` → 查同一拍 capture 沿

---

## 5. 如何进入 Setup / Hold 公式？

### Setup

```
Arrival  = T_clk_launch + CLK→Q + Data Path delay
Required = T_clk_capture + T_period - setup
Slack    = Required - Arrival
```

**直觉：** Launch 沿触发数据出发 → 数据必须在 **下一拍 Capture 沿之前** 到达 D，并留 setup 余量。

### Hold

```
Arrival  = T_clk_launch + CLK→Q + Data Path delay
Required = T_clk_capture + hold
Slack    = Arrival - Required
```

**直觉：** 同一拍 Launch 沿触发后，新数据不能 **太快** 到达 D，否则会在 hold 窗口内采错。

---

## 6. Clock Skew —— 两条时钟路径的「时间差」

**Skew（偏斜）** = 同一时钟到不同 FF 的到达时间差。

对 **同一拍** 的沿（Hold 场景）：

```
Skew ≈ Capture Path delay - Launch Path delay
     = T_clk_capture - T_clk_launch
```

| Skew 情况 | 含义 | 对 Setup | 对 Hold |
|-----------|------|----------|---------|
| **正 skew** | Capture 时钟 **晚到** | ✅ 有利（多时间） | ❌ 不利 |
| **负 skew** | Capture 时钟 **早到** | ❌ 不利 | ✅ 相对有利 |

```
Launch CLK:  ────┐              Capture CLK:  ────────┐
                 ↑                                    ↑
              先到                                 晚到
              → 正 skew：Capture 多等了，Setup 更宽松
```

**CTS（时钟树综合）的核心目标之一：** 让各 FF 的 Launch / Capture Path 尽量一致，**skew 可控**。CTS 为何只管时钟路、不管 Data Path，详见 §11。

---

## 7. Common Path（公共路径）—— 进阶预告

Launch Path 和 Capture Path 从时钟源出发，**前面一段往往是同一条路**：

```
时钟源
  │
  ├── Common Path（公共段，到某个 buffer 为止）
  │       │
  │       ├─→ Launch 独有段 ──→ Launch FF CLK
  │       └─→ Capture 独有段 ──→ Capture FF CLK
```

**Common Path** = 两条时钟路径 **重叠的前缀**。

做 OCV 悲观分析时，公共段可能被 **重复加 margin**。**CPPR**（Clock Path Pessimism Removal）会去掉这部分重复悲观。入门知道有 Common Path 即可，细节见 [09 - 时序路径深入 §2.5](./09-flip-flop-timing-check-and-path.md#25-common-path-与-cppr)。

---

## 8. 和 Data Path 的对比（别混）

| | Launch / Capture Path | Data Path |
|---|----------------------|-----------|
| **走什么** | 时钟 CLK | 数据（Q、D） |
| **经过什么** | 时钟树 buffer | 组合门 + 普通连线 |
| **决定什么** | FF 何时触发 / 采样 | 数据何时到达 D |
| **后端谁管** | **CTS** | **Placement + Routing** |
| **STA 关键词** | launch/capture clock delay、skew | startpoint、endpoint、net delay |

常见混淆：

- ❌ Launch Path 不是 Launch FF 的 Q 到 D 的路
- ✅ Launch Path 是 **时钟到 Launch FF CLK** 的路

详见 [13 - Data Path 入门](./13-data-path-入门.md)。

---

## 9. STA 报告里怎么认？

```
Startpoint: reg_a (flip-flop)          ← Launch FF（数据起点）
Endpoint:   reg_b (flip-flop)          ← Capture FF（数据终点）

Launch clock path delay: 0.30 ns       ← Launch Path 总延迟
Capture clock path delay: 0.35 ns      ← Capture Path 总延迟
Clock skew: 0.05 ns                    ← 常由两者差得出（简化理解）

Point                          Incr    Path
...
reg_a/CLK                      ...     ← Launch Path 终点
reg_a/Q                        ...     ← Data Path 开始
...
reg_b/D                        ...     ← Data Path 终点
reg_b/CLK                      ...     ← Capture Path 终点

Path Type: max (setup)
Slack: ...
```

**读报告顺序建议：**

1. 看 Startpoint / Endpoint（Data Path 两端）
2. 看 Launch / Capture clock path delay（两条时钟路）
3. 看中间 cell/net delay（Data Path）
4. 看 Slack 正负

---

## 10. 和后端的关系

| 后端工作 | 对 Launch / Capture Path 的影响 |
|----------|--------------------------------|
| **CTS** | 直接建时钟树，决定两条 path 的 delay 和 skew |
| **Placement** | FF 位置影响时钟树分支长度 |
| **Hold 违例** | 常和 skew 有关 → 调 CTS 或插 data buffer |
| **Setup 违例** | 更多来自 Data Path，但负 skew 也会雪上加霜 |

修 Hold 常见手段：**插 delay buffer（加长 Data Path）** 或 **调整 CTS 减小 skew** —— Launch / Capture Path 和 Data Path 要 **一起看**。

CTS 专题见 [24 - CTS 入门](./24-cts-入门.md)。详见下一节 §11。

---

## 11. 为什么 CTS 主要优化 Launch / Capture Path，而非 Data Path？

这句话的核心是：**P&R 各阶段分工不同**——CTS 只管「时钟网」，Data Path 由 Placement + Routing（以及后续 opt/ECO）来管。

### 11.1 三条路，三套工具

| 路径 | 走什么 | 后端谁主要管 |
|------|--------|--------------|
| **Launch / Capture Path** | 时钟 CLK | **CTS** |
| **Data Path** | 数据 Q → 组合逻辑 → D | **Placement + Routing** |

CTS 全称 **Clock Tree Synthesis（时钟树综合）**——从名字就能看出，它只负责**建时钟树**，不碰数据信号线。

### 11.2 CTS 实际在做什么

CTS 发生在 Placement 之后、Routing 之前（详见 04 - 后端流程 §2.4）：

```
时钟源 (CLK_ROOT)
    │
    ├── buffer ── buffer ──┬──→ FF_1 CLK
    │                      ├──→ FF_2 CLK
    │         时钟树        ├──→ FF_3 CLK
    │                      └──→ ... 成千上万个 FF
```

CTS 工具会：

1. **在时钟网络上插 buffer**，把高扇出的时钟源扩成树状结构
2. **平衡各分支延迟**，让同一时钟沿尽量同时到达所有 FF 的 CLK
3. 控制 **skew**、**latency**、**slew**
4. 兼顾时钟网络的**功耗**（时钟功耗可占 30%+）

操作对象是 **clock net** 上的 cell 和连线，不是 `reg_a/Q → reg_b/D` 那条数据路。

### 11.3 为什么时钟路要单独用 CTS 优化？

**① 时钟是「一对多」的全局广播**

- 一个 `clk` 要驱动**成千上万个** FF，扇出极大
- 必须从根节点逐级插 buffer，不能靠普通信号布线凑合
- 所有 FF 的 Launch / Capture Path 都挂在这棵树上

**② 同步设计强依赖低 skew**

Setup/Hold 公式里直接出现 `T_clk_launch` 和 `T_clk_capture`：

```
Skew ≈ T_clk_capture - T_clk_launch   （同一拍沿，Hold 场景）
```

skew 过大 → Setup 或 Hold 容易违例，需要**全局统筹**整棵时钟树。

**③ 时钟布线有特殊要求**

- 常用专用 metal layer、shielding
- 对 transition、slew 有严格要求（影响 FF 的 setup/hold）
- 规则与普通 data net 不同，需要专门阶段处理

**④ Data Path 是「点对点」，没法用一棵时钟树统一管**

每条 Data Path 不同：

```
reg_a/Q → MUX → ADD → reg_b/D     （路径 A，延迟 8ns）
reg_c/Q → AND → reg_d/D           （路径 B，延迟 2ns）
input → DEC → reg_e/D             （路径 C，延迟 5ns）
```

- 路径数量巨大，每条组合逻辑、连线长度都不一样
- **没有「一棵 Data Tree」这种东西**
- 只能在 Placement（摆 cell）和 Routing（走线）时**逐条路径**优化

**结论：** 时钟全局共享、结构统一 → 适合 CTS 统一建树；数据局部差异、路径各异 → 适合 Placement/Route 分别优化。

### 11.4 用 §1 的类比再理解一遍

| | 类比 | 后端阶段 |
|---|------|----------|
| **Data Path** | 信从 A 送到 B 要多久 | Placement + Routing |
| **Launch / Capture Path** | A、B 两边的「闹钟」何时响 | **CTS** |

CTS = **把所有闹钟调对齐**（skew 小、到达时间可控）。它**不管**信送得快不快——那是 Data Path 的事。

### 11.5 Setup / Hold 违例时，谁管哪条路？

| 违例类型 | 主要原因 | 常见修复 |
|----------|----------|----------|
| **Setup** | Data Path **太长** | 换快单元、减逻辑层级、插 pipeline、优化布局布线 |
| **Hold** | Data Path **太短**，或 **skew 太大** | 插 data buffer（加长 Data Path）**或** 调 CTS 减 skew |

CTS **直接动手改的是时钟网络**（Launch / Capture Path）；Data Path 的修靠 Placement、Routing、post-route opt、ECO（在数据网上 upsize、插 buffer）。

### 11.6 P&R 分工图

```
P&R 流程
    │
    ├── Placement ──────→ 影响 Data Path（cell 摆哪、连线预估多长）
    │                     也影响 Launch/Capture Path（FF 离时钟根多远）
    │
    ├── CTS ────────────→ 只建/优化时钟树
    │                     直接决定 Launch / Capture Path delay 和 skew
    │                     ❌ 不插数据网上的 buffer
    │                     ❌ 不改组合逻辑
    │
    ├── Routing ─────────→ 主要完成 Data Path 的实际走线
    │
    └── Post-route Opt / ECO
                          → Setup：常改 Data Path
                          → Hold：可能改 Data Path 或调时钟 skew
```

### 11.7 常见误解

| 误解 | 正解 |
|------|------|
| CTS 能缩短组合逻辑延迟 | ❌ 组合逻辑在 Data Path 上，CTS 碰不到 |
| CTS 给数据路径插 buffer 修 setup | ❌ 那是 post-route opt / ECO 在 **data net** 上做的事 |
| skew 和 Data Path 无关 | ❌ skew 通过 `T_clk_launch` / `T_clk_capture` 影响时序，但要和 Data Path **一起看** |
| CTS 之后时序一定好 | ❌ CTS 主要解决时钟侧；Data Path 要等 Route 完才知道真实 wire delay |

### 11.8 一句话

| | Launch / Capture Path | Data Path |
|---|----------------------|-----------|
| **CTS 管吗？** | ✅ **直接管** | ❌ **不管** |
| **谁管 Data Path？** | — | Placement + Routing + opt/ECO |
| **为什么？** | 时钟全局广播、要统一平衡 | 数据路径成千上万、各不相同 |

两者共同决定最终 slack，但**分工不同**。

---

## 12. 完整 Setup 时间线

```
时间 →
0        T_clk_launch              T_clk_capture (= launch + T_period + skew)
│              │                            │
│    Launch CLK↑                            Capture CLK↑
│              │                            │
│              ├── CLK→Q ── Data Path ──────┤
│              │                            │
│         数据出发                    必须在这之前到达 D
│                                    （还要留 setup 余量）
```

---

## 13. 一张总图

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
              (CLK→Q + 组合逻辑 + 连线)
```

---

## 14. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **Launch Path** | 时钟到 Launch FF 的路，决定数据何时出发 |
| **Capture Path** | 时钟到 Capture FF 的路，决定数据何时被采样 |
| **`T_clk_launch`** | 时钟沿到达 Launch FF CLK 的时刻 |
| **`T_clk_capture`** | 时钟沿到达 Capture FF CLK 的时刻 |
| **Skew** | 两条时钟路径的到达时间差，CTS 要控制它 |
| **CTS** | 建时钟树，直接优化 Launch / Capture Path，不碰 Data Path |
| **Setup** | Launch 沿 + Data Path 能否赶上 **下一拍** Capture 沿 |
| **Hold** | 同一拍 Launch 沿后，Data Path 是否到得 **太快** |

---

## 15. 自检清单

- [ ] 能解释 Launch Path 和 Capture Path 各是什么
- [ ] 能区分 Launch / Capture Path 与 Data Path
- [ ] 能解释 `T_clk_launch`、`T_clk_capture` 的含义
- [ ] 能说明 Setup 和 Hold 为何选用不同的 Capture 沿
- [ ] 能解释 Clock Skew 与两条时钟路径 delay 差的关系
- [ ] 能说明 CTS 为何主要优化 Launch / Capture Path，而非 Data Path
- [ ] 能区分 Setup 违例（多来自 Data Path）与 Hold 违例（常与 skew 有关）的修复手段
- [ ] 能在 STA 报告中找到 launch/capture clock path delay

---

## 16. 推荐学习顺序

```
03 时序基础（setup/hold、clock skew）
         ↓
13 Data Path 入门（数据路径）
         ↓
14 本篇（Launch / Capture Path）  ← 你在这里
         ↓
09 时序路径深入（Common Path、CPPR、完整公式）
         ↓
12 P&R 入门（CTS 如何建时钟树）
```

---

## 17. 延伸阅读

| 资源 | 说明 |
|------|------|
| [13 - Data Path 入门](./13-data-path-入门.md) | 数据路径（本篇姊妹篇） |
| [52 - Clock Skew 概念及影响入门](./52-clock-skew-入门.md) | 正负 skew、Setup/Hold 波形与公式（本篇 §6 配套深入） |
| [09 - 触发器、Timing Check 与时序路径](./09-flip-flop-timing-check-and-path.md) | Launch/Capture/Common Path 完整版 |
| 03 - RTL 综合与时序基础 | setup/hold、clock skew 入门 |
| [39 - Setup 与 Hold 入门](./39-setup-hold-入门.md) | Ts/Th 公式推导、Launch/Latch Edge |
| [12 - P&R 入门](./12-pnr-入门.md) | CTS 与时钟树 |
| [24 - CTS 入门](./24-cts-入门.md) | Root/Sink、skew、CTS 专题（本篇 §11 配套） |
| [07 - 面试基础题](./07-interview-questions.md) | 时序相关面试题 |
