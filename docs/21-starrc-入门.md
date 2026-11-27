# 21 - StarRC 入门（寄生参数提取）

> 专题入门 · 约 30–45 分钟 · 配合 20 - Signoff 入门 阅读

[返回索引](./README.md) | [下一篇：STA 输入文件 →](./21-sta-input-files-入门.md)

---

## 学习目标

- 理解 StarRC 是什么、在 Signoff 流程中的位置
- 知道 StarRC 的输入/输出（DEF/GDS → SPEF）
- 理解寄生 R/C 与 wire delay、output load 的关系
- 知道何时必须重跑 StarRC（fill、ECO、改线）
- 能区分 StarRC 与 P&R 内置提取、与 PrimeTime 的分工

---

## 1. 一句话定义

| 概念 | 一句话 |
|------|--------|
| **StarRC** | Synopsys 的**寄生参数提取**（Parasitic Extraction）工具 |
| **主要输出** | **SPEF**（Standard Parasitic Exchange Format） |
| **主要下游** | **PrimeTime**（Signoff STA） |

**类比：** 布线完成后，金属线不是「理想导线」。StarRC 把「版图上的线」翻译成「时序分析用的 R/C 数字」。

| 厂商 | 工具 |
|------|------|
| Synopsys | **StarRC** |
| Cadence | **Quantus** |

见 04 - 后端流程 §5。

---

## 2. StarRC 在流程中的位置

```
Route 完成（DEF / GDS 有真实走线）
        ↓
   StarRC 提取 RC
        ↓
     SPEF 文件
        ↓
   PrimeTime 读 SPEF + .lib + SDC + 网表
        ↓
   Post-route Signoff STA
```

完整 Signoff 见 20 - Signoff 入门。

---

## 3. 为什么需要 StarRC

### 3.1 Wire Delay 从哪来

Data Path 延迟 = **cell delay** + **wire delay**（见 [13 - Data Path 入门](./13-data-path-入门.md)）。

Wire delay 来自连线的 **R** 和 **C**：

- **R 大**（线长、线细）→ delay 大
- **C 大**（扇出、耦合、metal fill）→ delay 大、影响下一级 load

这些 R/C 只有布线完成后才知道，StarRC 负责**算出来**。

### 3.2 Pre-route vs Post-route

| 阶段 | 寄生来源 | 准确度 | 能否 Signoff |
|------|----------|--------|--------------|
| **Pre-route** | `.lib` pin cap + wire load model | 粗 | ❌ |
| **Post-route** | **StarRC → SPEF** | 准 | ✅ |

> Pre-route STA 用 wire load 估算；Post-route STA 用 **SPEF 里的 RC** —— 后者才是 signoff 依据。

见 [notes/01-lib-library-guide §6.3](./notes/01-lib-library-guide.md)。

---

## 4. 输入与输出

### 4.1 典型输入

| 输入 | 作用 |
|------|------|
| **DEF** | 单元位置、net 走线几何 |
| **LEF** | 单元 pin 位置、metal layer 信息 |
| **GDS / OASIS** | 详细版图（signoff 级提取常用） |
| **Tech / ITF 文件** | Foundry 工艺寄生模型（层间 R/C 规则） |
| **网表** | 逻辑连接，与 DEF 对应 |

Tech/ITF 由 **foundry** 提供，定义各 metal layer 的单位长度 R/C、耦合系数等。

### 4.2 典型输出

| 输出 | 说明 |
|------|------|
| **SPEF** | 标准格式，PrimeTime、ICC2 等均认 |
| **DSPF** | 另一种寄生网表格式 |
| **Binary DB** | Synopsys 内部格式，PT 读入更快 |

SPEF 里大致包含：

```
* 每条 net 的电阻段（R）
* 对地电容（Cg）
* 耦合电容（Cc，net 之间）
* 与逻辑 net 的对应关系
```

STA 读 SPEF 后详见 [21 - STA 输入文件入门](./21-sta-input-files-入门.md)。

---

## 5. 提取哪些寄生

| 类型 | 含义 | 影响 |
|------|------|------|
| **Resistance (R)** | 导线电阻 | Wire delay、IR drop |
| **Ground Capacitance (Cg)** | 对地电容 | Load 变大、delay 变大 |
| **Coupling Capacitance (Cc)** | 线间耦合电容 | Crosstalk、SI |

output load 计算（见 [18 - Cell Delay 入门](./18-cell-delay-slew-load-入门.md)）：

```
output load = Σ(下游 pin 电容) + SPEF 中的互连寄生
```

---

## 6. StarRC 与 PrimeTime 的分工

```
StarRC   →  算 RC（物理）
PrimeTime →  用 RC 算 delay / slack（时序）
```

| 工具 | 职责 |
|------|------|
| **StarRC** | Parasitic **Extraction** → SPEF |
| **PrimeTime** | Static **Timing Analysis** |

典型 Signoff flow：

```
1. StarRC：DEF/GDS + tech → SPEF
2. PrimeTime：网表 + SDC + .lib + SPEF → setup/hold 报告
```

---

## 7. StarRC vs P&R 内置提取

| | **P&R 内置（ICC2/Innovus）** | **StarRC / Quantus** |
|---|------------------------------|----------------------|
| **速度** | 快，迭代友好 | 较慢，更精细 |
| **精度** | implementation 够用 | **Foundry signoff 认可** |
| **用途** | P&R 中 timing-driven 迭代 | **Tape-out 前 final SPEF** |

P&R 里 post-route timing 是「快估」；**Signoff 通常仍用 StarRC 的 SPEF 再跑 PrimeTime**。

---

## 8. 什么时候必须重跑 StarRC

寄生和版图绑定，**版图一变，SPEF 就过期**：

| 事件 | 是否重提 |
|------|----------|
| **Detail Route 完成** | ✅ 第一次正式提取 |
| **ECO 改线** | ✅ 必须 |
| **Metal fill 插入** | ✅ fill 增电容，必须 |
| **CTS 大改** | ✅ 时钟 net 变了 |
| **仅换 cell、线不变** | 有时 incremental；大改要重提 |

典型闭环（[19 - DFM](./19-dfm-入门.md)、20 - Signoff）：

```
Route → DRC → Fill → StarRC → SPEF → PrimeTime → 违例 → ECO → 再跑
```

---

## 9. 和后端工程师的关系

| 你要知道的 | 原因 |
|------------|------|
| StarRC 产出 **SPEF** | Signoff STA 的关键输入 |
| Fill / ECO 后要 **重提** | 否则 STA 与真实版图不一致 |
| SPEF 影响 **wire delay 和 load** | 解释「route 后 timing 变了」 |
| StarRC + PrimeTime 是标准组合 | 面试、和 CAD 沟通 |

典型排查：

> ICC2 里 timing 过了，PrimeTime signoff 不过 → 查 SPEF 是否过期、corner 是否一致、提取设置是否与 foundry 要求一致。

---

## 10. 一张总图

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  P&R Route  │ ──→ │   StarRC    │ ──→ │  PrimeTime  │
│  DEF / GDS  │     │  提取 R/C   │     │  Signoff STA│
└─────────────┘     └──────┬──────┘     └─────────────┘
                           │
                        SPEF
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
         wire delay    coupling      IR/SI 分析
```

---

## 11. 面试速答

**Q：StarRC 是干什么的？**

> Synopsys 寄生提取工具。根据布线后 DEF/GDS 和 foundry tech，提取互连线 R/C，输出 SPEF 给 PrimeTime 做 post-route signoff STA。

**Q：为什么 Signoff 要用 StarRC 而不是 wire load？**

> Wire load 是 pre-route 估算，不含真实走线。Signoff 需要布线后真实 RC。

**Q：Metal fill 之后为什么要重跑 StarRC？**

> Fill 增加电容，改变 net 的 C 和 delay，必须用新 SPEF 再跑 STA。

---

## 12. 一句话总结

| 概念 | 一句话 |
|------|--------|
| **StarRC** | 版图 → SPEF（R/C 寄生） |
| **输出** | SPEF |
| **下游** | PrimeTime Signoff STA |
| **何时跑** | Post-route；fill/ECO 后必重跑 |

---

## 13. 自检清单

- [ ] 能解释 StarRC 的作用和输出格式（SPEF）
- [ ] 知道 StarRC 与 PrimeTime 的分工
- [ ] 能说明 Pre-route 与 Post-route 寄生的区别
- [ ] 知道 fill/ECO 后为什么要重跑 StarRC
- [ ] 能区分 StarRC 与 P&R 内置提取

---

## 14. 推荐学习顺序

```
18 Cell Delay / 13 Data Path（load、wire delay）
         ↓
20 Signoff 入门
         ↓
21 本篇（StarRC）  ← 你在这里
         ↓
21 STA 输入文件（SPEF 在 STA 里怎么用）
         ↓
22 STA 检查类型（Types of STA Checks）
```

---

## 15. 延伸阅读

| 资源 | 说明 |
|------|------|
| [47 - RC 模型入门](./47-rc-model-入门.md) | R、Cc、Cs 公式与 net delay 直觉 |
| [21 - STA 输入文件入门](./21-sta-input-files-入门.md) | STA 吃哪些文件（含 SPEF） |
| 20 - Signoff 入门 | Signoff 全貌 |
| [19 - DFM 入门](./19-dfm-入门.md) | fill 与重提取 |
| [12 - P&R 入门 §4.4](./12-pnr-入门.md#44-routing布线--连成真实电路) | Post-Route STA |
| [notes/01-lib-library-guide](./notes/01-lib-library-guide.md) | Pre/Post-route STA |
