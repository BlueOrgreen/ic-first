# 09 - 有效建立/保持时间（XOR + 反相器 + DFF）

> 面试/笔试向 · 配合 [39 - Setup/Hold](../39-setup-hold-入门.md) 阅读

[← 面试汇总目录](./README.md) | [返回文档索引](../README.md)

---

## 题目

(1) [8分] 该电路的有效建立时间 \(T_{setup}\) 和保持时间 \(T_{hold}\) 是多少？

![电路：IN→XOR→DFF，CLK→反相器→CK](./images/effective-setup-hold-xor-inv.png)

**选项：**

| | 答案 |
|--|------|
| A | \(T_{setup}=4\,\text{ns},\ T_{hold}=1\,\text{ns}\) |
| B | \(T_{setup}=3\,\text{ns},\ T_{hold}=0\,\text{ns}\) |
| C | \(T_{setup}=3\,\text{ns},\ T_{hold}=1\,\text{ns}\) |
| D | \(T_{setup}=2\,\text{ns},\ T_{hold}=0\,\text{ns}\) |

**电路参数（图中）：**

| 元件 | 延时 / 参数 |
|------|-------------|
| XOR（IN 与 Q 异或 → D） | \(delay = 2\,\text{ns}\) |
| 反相器（CLK → FF 时钟脚） | \(delay = 1\,\text{ns}\) |
| DFF 固有 | \(T_{setup}=2\,\text{ns},\ T_{hold}=2\,\text{ns},\ T_{clk\to Q}=4\,\text{ns}\) |

---

## 答案

**选 C：\(T_{setup}=3\,\text{ns},\ T_{hold}=1\,\text{ns}\)。**

---

## 考查点

问的是从外部 **`IN`、`CLK`** 看进去的**有效**建立/保持时间，不是 FF 盒子里那组固有值。要把：

- 数据通路组合延时 \(T_{logic}\)
- 时钟通路延时 \(T_{clk}\)

一起算进去。

---

## 解答

### 路径延时

| 路径 | 延时 |
|------|------|
| IN → XOR → D | \(T_{logic}=2\,\text{ns}\) |
| CLK → 反相器 → FF 时钟脚 | \(T_{clk}=1\,\text{ns}\) |
| FF 固有 | \(T_{su}=2\,\text{ns},\ T_{h}=2\,\text{ns}\) |

（\(T_{clk\to Q}=4\,\text{ns}\) 主要用于 Q 反馈环；算**外部 IN** 的有效 setup/hold **不用它**。）

### 有效建立时间

\[
T_{setup,eff} = T_{su} + T_{logic} - T_{clk} = 2 + 2 - 1 = 3\,\text{ns}
\]

含义：相对**外部 CLK 沿**，`IN` 必须提前 **3 ns** 稳定。

直观：外部 CLK 在 \(t=0\) → FF 真正采样在 \(t=1\) → D 最晚 \(t=1-2=-1\) 要稳 → `IN` 最晚 \(t=-1-2=-3\) 要稳 → 相对外部时钟提前 3 ns。

### 有效保持时间

\[
T_{hold,eff} = T_{h} + T_{clk} - T_{logic} = 2 + 1 - 2 = 1\,\text{ns}
\]

含义：相对**外部 CLK 沿**，`IN` 至少再保持 **1 ns** 才能变。

直观：采样在 \(t=1\)，D 要保持到 \(t=1+2=3\)；若 `IN` 在 \(t=1\) 才变，经 XOR 在 \(t=3\) 到 D，刚好卡在保持窗结束 → \(T_{hold,eff}=1\,\text{ns}\)。

---

## 选项对照（易错点）

| 选项 | 评价 |
|------|------|
| A \(4,1\) | setup 多加了不该加的量 |
| B \(3,0\) | setup 对；hold 漏算时钟通路 \(+1\,\text{ns}\)（只做了 \(2-2=0\)） |
| **C \(3,1\)** | **正确** |
| D \(2,0\) | 当成 FF 固有 setup，忽略组合与时钟通路 |

---

## 一句话（面试口述）

> 有效 setup / hold 要把 **IN→D 组合延时** 和 **CLK→FF 时钟延时** 算进去：  
> \(T_{su,eff}=T_{su}+T_{pd}-T_{clk}=3\)，\(T_{h,eff}=T_{h}+T_{clk}-T_{pd}=1\) → **选 C**。

---

## 相关文档

- [39 - Setup/Hold 入门](../39-setup-hold-入门.md)
- [06 - Timing 分析与问题 Path](./06-timing-analysis-problematic-paths.md)
