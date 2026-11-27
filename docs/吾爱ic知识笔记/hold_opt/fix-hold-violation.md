# 修复 Hold Violation 的方法

> 日期：2026-09-11  
> 来源：学习问答整理  
> 阶段：CTS / PostCTS / Route / ECO / PT

---

## 问题

修复 hold violation 的方法有哪些？

---

## 一句话

> Hold = 数据相对 capture **太早**。先分清是 **data 太短、skew 太大、Thold 大、约束假违例**，再选：垫 data delay、改时钟（做短 capture / 拖长 launch / useful skew）、摆 path、换慢单元；**大 hold 少硬插 buf**。经验顺序：**先 setup，再 DRV，hold 最后**。

---

## Hold 在修什么

```
大致要满足：
  T_launch + T_cq + T_data_min  ≥  T_capture + T_hold + …
违例：数据来太早，或 capture 相对太晚（skew 大），或 Thold 偏大
```

常见根因：

| 根因 | 直觉 |
|------|------|
| **Data 太短** | 级数少、cell 贴很近 |
| **Skew 大**（capture ≫ launch） | 时钟树不平衡；Memory 上常见 |
| **Thold 大** | 库要求严；skew 不大也会狂插 hold buf（见 [case](./case-memory-thold-large-shorten-clock.md)） |
| **快角 / 短路径** | 快 Vt、短 net |
| **约束** | 漏 false path / 异步未设 |

先看 WNS/TNS（hold）→ path group → 单条 `report_timing`，分清 skew vs data vs Thold，再动手。

---

## 修复方法（按手段）

### 1. Data path（最常用）

| 方法 | 做什么 |
|------|--------|
| **插 hold buffer** | 故意加 data delay（用小驱动 buf 白名单，如 `-holdFixingCells`） |
| **Downsize / 换 HVT** | 单元变慢 |
| **摆 path 拉开** | 拉长 net，不加 cell（适合浅 hold） |
| **加逻辑级数**（少用） | RTL/综合改，代价大 |

### 2. Clock 侧（治 skew / 抬余量，常更治本）

| 方法 | 做什么 |
|------|--------|
| **做短 capture 树** | Memory/FF 挂到更前的 clock inv → `T_capture`↓；**ECO 即可，不必回 CTS**（见 [case](./case-memory-thold-large-shorten-clock.md)） |
| **拖长 launch** | launch 晚一点发数（覆盖该 FF 扇出） |
| **Useful skew** | 故意让 capture 相对更早（利 hold） |
| **重 CTS / 收 skew** | 大 hold（如 >200ps）或多处问题优先，别硬堆 buf |
| **Clock ECO + ecoRoute** | 定点改挂接后增量布线落地 |

### 3. 约束 / 架构

| 方法 | 做什么 |
|------|--------|
| false path / 异步 | 假 hold 别硬修 |
| multicycle hold | 确认库与 SDC |
| 同步化 / 跨时钟策略 | 跨时钟超大 skew 时 |

### 4. 工具阶段常见动作

| 阶段 | 常见 |
|------|------|
| **PostCTS** | `optDesign -postCTS -hold`；限定 `-holdFixingCells` |
| **PostRoute / ECO** | 增量插 buf；DMSA `fix_eco_timing -type hold`（带 setup_margin）；Clock ECO + `ecoRoute` |
| **交互** | `setAnalysisMode -checkType hold` + `report_timing -to …` |

---

## 怎么选（实操）

```
report_timing（hold）
    ↓
skew 很大 / Memory latency 长？ → 时钟：做短 capture / ECO / 重 CTS
Thold 大、skew 不大？         → 仍可 Clock ECO 做短 capture（少狂插 buf）
data 极短、时钟还好？         → 浅：摆 path / downsize；中：插小 hold buf
> ~200ps 大 hold？            → 不让工具狂插，优先树/skew
修完                        → 必查 setup（尤其同 path）
```

| 手段 | 适合 | 风险 |
|------|------|------|
| 插 hold buf | 浅～中等 | 面积、拥塞、伤 setup |
| 摆 data path | 浅 hold | 可控性差、伤 setup |
| 做短 capture / clock ECO | skew 或 Thold 主导、Memory | 牵连其它 path setup/hold |
| Useful skew / 重 CTS | 系统性问题 | runtime、全局扰动 |

经验顺序（与 DMSA 一致）：**先 setup，再 DRV，hold 最后**（垫 delay 会吃 setup）。

---

## 面试速答

**Q：怎么修 hold violation？**  
> Hold：数据太早或 skew/Thold 太大。手段：data 上插 buf/downsize/摆远；clock 上做短 capture、拖长 launch、useful skew、重 CTS。大 hold 优先动时钟，少硬插 buf；单个 sink 可用 **Clock ECO 做短路径，不必回 CTS**。修完复查 setup。顺序一般 **setup → DRV → hold**。

---

## 相关文档

- [Case：Memory Hold Buf 多（Thold 大 / ECO 做短）](./case-memory-thold-large-shorten-clock.md)
- [CTS 后 memory hold buf / clock ECO](../../踩坑记录/cts-memory-holdbuf-clock-eco.md)
- [hold 与 optDesign](../2026_07_19/hold-wns-tns-optdesign.md)
- [hold buf 对 routing 的影响](../routing/hold-buf-impact-on-routing.md)
- [hold 模式 + report_timing](../postCTS-opt/setanalysismode-hold-report-timing.md)
- [修复 Setup Violation 的方法](../setup_opt/fix-setup-violation.md)
- [DMSA ECO](../eco/dmsa-eco-flow.md)
- [ecoRoute](../eco/ecoroute.md)
