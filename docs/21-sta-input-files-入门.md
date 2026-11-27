# 21 - STA 输入文件入门

> 专题入门 · 约 30 分钟 · 配合 03 - 时序基础 与 20 - Signoff 入门 阅读

[← STA 输入文件](./21-sta-input-files-入门.md) | [返回索引](./README.md) | [下一篇：STA 检查类型 →](./22-sta-checks-入门.md)

---

## 学习目标

- 能列举 STA 的必需输入文件及各自作用
- 能区分 Pre-route 与 Post-route Signoff STA 的文件差异
- 理解 `.lib` 与 SPEF 各管哪部分 delay
- 知道 STA 一般不直接读哪些文件（GDS、LEF 等）
- 能口述 Signoff STA 的完整输入组合

---

## 1. 最小三件套

**任何 STA 都必须有：**

```
网表 + SDC + .lib  →  STA  →  Setup/Hold 报告
```

| 文件 | 格式 | STA 用它干什么 |
|------|------|----------------|
| **网表** | `.v` 或 Synopsys `.db` | 有哪些 cell、谁连谁（timing path 拓扑） |
| **SDC** | `.sdc` | 时钟周期、IO delay、false path 等约束 |
| **Liberty 库** | `.lib` 或 `.db` | 每个 cell 的 delay、setup/hold、slew 查表 |

缺任何一个，STA 跑不完整：

| 缺失 | 后果 |
|------|------|
| 没网表 | 不知道路径 |
| 没 SDC | 不知道时钟多快、该查哪些路径 |
| 没 `.lib` | 不知道每个门有多快 |

---

## 2. Signoff 还要 SPEF

**Post-route Signoff STA 必须加寄生文件**（通常来自 [StarRC](./21-starrc-入门.md)）：

```
网表 + SDC + .lib + SPEF  →  Signoff STA
```

| 文件 | 谁产生 | STA 用它干什么 |
|------|--------|----------------|
| **SPEF** | StarRC / Quantus | 每条 net 的 **R/C** → **wire delay** 和真实 load |

```
Pre-route STA：  .lib + wire load 估算
Post-route STA： .lib + SPEF 真实 RC  ← Signoff
```

**Signoff 公式：**

```
Post-route Signoff STA = 网表 + SDC + .lib（正确 corner）+ SPEF
```

---

## 3. 完整文件对照表

| 文件 | Pre-route | Post-route Signoff | 提供什么 |
|------|-----------|-------------------|----------|
| **网表 `.v` / `.db`** | ✅ 必须 | ✅ 必须 | 逻辑连接、实例名 |
| **SDC `.sdc`** | ✅ 必须 | ✅ 必须 | 时钟、IO delay、例外路径 |
| **`.lib` / `.db`** | ✅ 必须 | ✅ 必须 | Cell delay、FF setup/hold |
| **SPEF `.spef`** | ❌ 通常无 | ✅ **必须** | 连线 R/C、wire delay |
| **SDF `.sdf`** | 可选 | 一般**不作** signoff 输入 | 已算好的 delay（多用于仿真） |

---

## 4. 各文件在 STA 里管什么

### 4.1 网表（Netlist）

综合后的门级网表，STA 靠它枚举 timing path：

```
Launch FF → 组合逻辑 → Capture FF
Input-to-Reg / Reg-to-Output 等
```

详见 [09 - 时序路径深入](./09-flip-flop-timing-check-and-path.md)、[13 - Data Path 入门](./13-data-path-入门.md)。

---

### 4.2 SDC（约束）

```tcl
create_clock -name clk -period 10 [get_ports clk]
set_input_delay 2 -clock clk [all_inputs]
set_output_delay 2 -clock clk [all_outputs]
set_false_path -from [get_ports rst_n]
```

STA 靠 SDC 知道：

- 时钟周期（setup/hold 的 deadline）
- IO 路径外部延迟
- 哪些 path 不查

详见 [15 - SDC 入门](./15-sdc-入门.md)。

---

### 4.3 `.lib`（单元时序模型）

| 内容 | STA 用途 |
|------|----------|
| `cell_rise` / `cell_fall` | **Cell delay** |
| `setup` / `hold` | FF 时序约束 |
| pin `capacitance` | 算 output load 的一部分 |

还要选对 **corner** 的库：

| 检查 | 常用 corner |
|------|-------------|
| **Setup** | Slow corner（ss + 低 Vdd + 高温） |
| **Hold** | Fast corner（ff + 高 Vdd + 低温） |

详见 [18 - Cell Delay 入门](./18-cell-delay-slew-load-入门.md)、[11 - Cell Delay 专题](./11-cell-delay-and-input-transition.md)、[notes/01-lib-library-guide §5](./notes/01-lib-library-guide.md)。

---

### 4.4 SPEF（寄生）

```
output load = pin 电容 + SPEF 中的互连寄生
wire delay  = 由 SPEF 中 R、C 算出
```

Fill、ECO、改线后 **SPEF 过期 → 必须重提 → 再跑 STA**。

详见 [21 - StarRC 入门](./21-starrc-入门.md)。

---

### 4.5 `.lib` vs SPEF 各管什么 delay

| 来源 | 管的 delay |
|------|------------|
| **`.lib`** | **Cell delay**、FF setup/hold |
| **SPEF** | **Wire delay**、连线带来的 load/coupling |

```
Arrival Time = T_clk_launch + CLK→Q + Σ(cell delay) + Σ(wire delay)
                                      ↑ .lib            ↑ SPEF
```

---

## 5. STA 一般不直接吃的文件

| 文件 | 关系 |
|------|------|
| **DEF / GDS** | 给 **StarRC** 提取用；PrimeTime 读 **SPEF**，不直接读 GDS |
| **LEF** | P&R、提取用；STA 通常不直接读 |
| **RTL** | 综合前用；STA 跑**门级网表** |
| **SAIF/VCD** | **功耗分析**用，不是标准 STA 必需 |

数据流：

```
DEF/GDS → StarRC → SPEF ──┐
                          ├──→ PrimeTime (STA)
网表 + SDC + .lib ────────┘
```

---

## 6. Signoff 额外配置（常在脚本里，非单独文件）

| 配置 | 作用 |
|------|------|
| **Multi-corner** | ss / ff / tt 等多套 `.lib` + **Operating Conditions**（见 [48 篇 §7](./48-pvt-入门.md#7-operating-conditions-与-sta-分析)） |
| **OCV / AOCV / POCV** | 工艺偏差 margin |
| **CPPR** | 时钟路径悲观移除 |
| **SI / Crosstalk** | 耦合延迟（先进节点） |

Signoff 必须在 foundry 规定策略下配置，见 [notes/01-lib-library-guide §5](./notes/01-lib-library-guide.md)。

---

## 7. Pre-route vs Post-route 对照

```
┌─────────────────────────────────────────────────────────┐
│  Pre-route STA（综合 / P&R 迭代中）                      │
│  网表 + SDC + .lib + wire load model                     │
│  → 快，指导优化，❌ 不能 signoff                          │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  Post-route Signoff STA                                  │
│  网表 + SDC + .lib（正确 corner）+ SPEF                   │
│  + OCV/POCV 等 foundry 要求                              │
│  → ✅ tape-out 时序依据                                   │
└─────────────────────────────────────────────────────────┘
```

---

## 8. `.lib` vs SDF vs SPEF（别混）

| | `.lib` | SPEF | SDF |
|---|--------|------|-----|
| **性质** | 单元**模板**（任意 slew/load） | 连线**寄生** | 实例**已算好的 delay** |
| **STA 角色** | ✅ 输入 | ✅ Signoff 输入 | ❌ 一般不作 signoff 输入 |
| **主要用途** | 综合、STA 计算 | Post-route STA | 仿真 back-annotation |

见 [11 - Cell Delay §7](./11-cell-delay-and-input-transition.md#7-和其他delay-概念的区别)。

---

## 9. 在 Signoff 流程中的位置

```
Route → StarRC → SPEF
                    │
网表 + SDC + .lib ──┼──→ PrimeTime STA
                    │
              setup/hold 报告
                    │
         与其他 Signoff（DRC/LVS/DFM…）一起 tape-out
```

见 20 - Signoff 入门。

---

## 10. 面试速答

**Q：STA 需要哪些文件？**

> 最少：**网表 + SDC + .lib**。Signoff 还要 **SPEF**。SDF 一般不是 signoff STA 的输入。

**Q：为什么 Signoff 必须 SPEF？**

> `.lib` 只有 cell 延迟；连线 delay 要靠布线后提取的 R/C。

**Q：Pre-route 和 Post-route STA 文件有何不同？**

> Pre-route 无 SPEF，用 wire load 估算；Post-route Signoff 必须 SPEF + 正确 corner/OCV。

---

## 11. 一句话总结

| 文件 | 一句话 |
|------|--------|
| **网表** | 路径拓扑 |
| **SDC** | 时序规则/合同 |
| **`.lib`** | 门有多快 |
| **SPEF** | 线有多慢（signoff 关键） |

---

## 12. 自检清单

- [ ] 能说出 STA 最小三件套：网表、SDC、.lib
- [ ] 能说明 Signoff 为什么必须 SPEF
- [ ] 能区分 `.lib` 与 SPEF 各管哪部分 delay
- [ ] 知道 STA 不直接读 GDS/LEF
- [ ] 能区分 Pre-route 与 Post-route STA 的输入差异
- [ ] 知道 SDF 一般不是 signoff STA 的输入

---

## 13. 推荐学习顺序

```
03 时序基础 + 15 SDC
         ↓
18 Cell Delay（.lib 查表）
         ↓
13 Data Path（wire delay）
         ↓
20 Signoff 入门
         ↓
21 StarRC 入门（SPEF 从哪来）
         ↓
21 本篇（STA 输入文件）
         ↓
22 STA 检查类型（Types of STA Checks）
```

---

## 14. 延伸阅读

| 资源 | 说明 |
|------|------|
| [21 - StarRC 入门](./21-starrc-入门.md) | SPEF 如何产生 |
| [15 - SDC 入门](./15-sdc-入门.md) | SDC 详解 |
| 20 - Signoff 入门 | Signoff 全貌 |
| 04 - 后端流程 §3 | 文件格式总览 |
| [31 - 后端关键文件与工具入门](./31-backend-file-formats-入门.md) | LEF/DEF/SDC/lib/STA/QRC 全景（本篇姊妹篇） |
| [notes/01-lib-library-guide §6](./notes/01-lib-library-guide.md) | .lib 在 STA 中的用法 |
