# OCV、AOCV、POCV：概念与区别

> 日期：2026-07-23  
> 来源：学习问答整理（对照个人笔记 + [49 - OCV 入门](../../49-ocv-入门.md)）

---

## 问题

讲解 **OCV、AOCV、POCV** 的概念以及区别。

---

## 解答概要

三者都在解决 **同一块芯片内部** 晶体管快慢不一致（**On-Chip Variation**），让 STA 不那么乐观；差别在于 **悲观量怎么建模**：

| | **OCV** | **AOCV**（Cadence 常称 SBOCV） | **POCV**（Synopsys 常称 SOCV） |
|--|---------|--------------------------------|--------------------------------|
| 全称 | On-Chip Variation | Advanced / Stage-Based OCV | Parametric / Statistical OCV |
| 模型 | **全局统一 derate** | 按 **path depth / distance** 查表 derate | **统计分布**（μ、σ），按概率留裕量 |
| 悲观度 | 最高（粗放） | 中等（更贴路径） | 相对更精确、通常更少多余悲观 |
| 典型用法 | `set_timing_derate` | 读 AOCV/SBOCV table | Liberty LVF / POCV 参数 + 统计 STA |

演进口诀：**OCV 一刀切 → AOCV 看深度和距离 → POCV 用正态分布算。**

---

## 1. 为什么需要这类东西（共同背景）

**PVT** 管的是芯片之间、环境之间的角；  
**OCV 家族** 管的是 **同一 die 上** 不同位置、不同实例的快慢差。

若不建模：STA 只用标称 delay → **过于乐观** → 硅上 setup/hold 可能翻车。

公共路径上的重复悲观，用 **CPPR/CRPR** 去掉一部分（三种方法都会配合使用）。

---

## 2. OCV（传统 On-Chip Variation）

### 概念

在 timing path 上对 cell/net delay 乘 **统一的 derate**，人为往「更难满足」的方向偏，覆盖片内 variation。

### Setup 示例（笔记口径）

| 路径段 | Derate 示例 | 效果 |
|--------|-------------|------|
| Launch clock / Data | **1.1** | delay ×1.1，变慢 → 数据更晚 |
| Capture clock | **0.9** | delay ×0.9，变快 → 捕获更早 |

→ Setup 更难过，分析更悲观。Hold 则方向相反。

对 **common path**，用 **CPPR** 去掉两边同时加悲观造成的重复惩罚。

### 实现方式（常见）

1. 用主 PVT 库对应的微小差异 / derate 策略  
2. STA 里 `set_timing_derate` 设全局系数  

### 特点

- 简单、好落地  
- **悲观偏大**（短路径、长路径同一套系数）

---

## 3. AOCV（Advanced OCV / SBOCV）

### 概念

在传统 OCV 上，不再「全芯片一个 derate」，而是根据路径特征取 **更细的 derate 表**：

| 表维度 | 含义 |
|--------|------|
| **Path depth（逻辑深度/级数）** | 路径上 cell 级数不同，variation 统计特性不同 |
| **Path distance（物理跨距）** | 路径在版图上跨得多远，相关/不相关分量不同 |

Cadence 侧常叫 **SBOCV（Stage-Based OCV）**，与 AOCV 同一类思路。

### 相对 OCV

- 仍是 **derate 倍数** 思路，但 **按阶段/深度/距离查表**  
- 仿真标定更细 → 一般比全局 OCV **少一些无谓悲观**  

---

## 4. POCV（Parametric / Statistical OCV，又称 SOCV）

### 概念

把每个 cell（等）的 delay 看成 **随机变量**，常用 **正态分布**：

- **μ（均值）**：最可能出现的 delay（约标称）  
- **σ（标准差）**：离散程度  
- 工程上常按覆盖概率取 **μ ± n·σ**（笔记提到约 **99.7%** 对应 ±3σ 量级，具体以项目签核为准）

不再只靠一个固定 1.1/0.9，而是用 **统计裕量** 做 STA。

### 参数从哪来（笔记口径）

| 来源 | 做法（概念） |
|------|----------------|
| `.lib` 提供 **sigma** | 用库内 variation 数据参与计算（如 LVF） |
| `read_aocvm` 等读入 POCV 参数（含系数） | 用参数文件里的模型算 σ/裕量 |

（具体公式因工具与 foundry 文件而异，签核以当前 PDK/流程文档为准。）

### 相对 AOCV

- 从「查 derate 表」进到「**概率/统计**」  
- 先进节点 Signoff 更常用；实现与库数据要求更高  

---

## 5. 三者对比（面试用）

| 维度 | OCV | AOCV / SBOCV | POCV / SOCV |
|------|-----|--------------|-------------|
| **建模粒度** | 全局一套 | 按 depth / distance | 逐实例统计 σ |
| **数学形式** | 乘固定 derate | 查表 derate | μ、σ 分布 |
| **悲观度** | 偏大 | 居中 | 通常更合理 |
| **复杂度** | 低 | 中 | 高 |
| **典型命令/数据** | `set_timing_derate` | AOCV table | LVF / POCV 参数 |

```
工艺变细、签核更严
        ↓
OCV（全局 derate）
        ↓
AOCV（深度 + 距离）
        ↓
POCV（统计 μ/σ）
```

---


## 6. 面试一句话

> OCV 用统一 derate 覆盖片内偏差，简单但偏悲观；AOCV 按路径深度和物理距离查表细化 derate；POCV 把 delay 建成正态分布用 σ 做统计时序。演进是从粗放倍数 → 路径相关表 → 统计模型。

---


## 吾爱IC文档

## 一、OCV介绍（on chip variation）

同一块芯片上的晶体管会有变快或者变慢的现象，因此产生了OCV的概念。

OCV在path上设置统一的derate，悲观度较高。derate数值是指对launch、capture、data line的cell或者net上添加一个比理想情况更为悲观的倍数，比如针对setup，launch的derate统一设置为1.1，表示delay时间增加值原来的1.1倍，capture的derate统一设置为0.9，表示delay时间变为原来的0.9倍。从而使设计能够覆盖实际生产过程中产生的variation。针对common path，利用cppr将悲观量移除。

实现方式：

1.  运用于主PVT库对应的微小差异PVT库
    
2.  set\_timing\_derate命令设置全局derate值
    

## 二、AOCV(c家管他叫SBOCV，stage based ocv，一个东西)

在传统OCV上引入了对路径长度和整个路径在物理上所跨越的距离的考虑。在实际设计中，通过对一条line中cell在不同的逻辑深度时的仿真，以及基于前后级在物理中不同距离来得到一个更精确的derate值来进行时序分析，而不是OCV传统的粗放式的统一的derate。

AOCV derate table：

(1)path depth：基于cell在整条时序路径中所处的深度或者级数来考虑derate

(2)path distance：基于路径中cell或net跨越的物理距离来给出相应的derate

## 三、POCV

POCV，又称SOCV(Statistical On Chip Variation)，如下图所示，POCV将delay模拟成一个正态分布。每个cell的delay最高概率出现在 u周围。整体落在区间内的概率为99.7%。

## 延伸阅读

- [49 - OCV 设计原理入门](../../49-ocv-入门.md)（系统版，含图与 CPPR）
- [50 - CRPR 概念解析](../../50-crpr-入门.md)
- [48 - PVT 入门](../../48-pvt-入门.md)
- [面试汇总 · Timing 分析](../../面试汇总/06-timing-analysis-problematic-paths.md)
