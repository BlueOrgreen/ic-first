# SEDFF 代表什么意思

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

SEDFF 代表什么意思？

---

## 解答

**SEDFF**（库里也常写成 **SEDF**）= **Scan Enabled D Flip-Flop**  
→ **带 Scan 功能的、带 Enable（时钟使能）的 D 触发器**。

---

## 1. 名字怎么拆

| 字母 | 含义 |
|------|------|
| **S** | **Scan**（扫描测试） |
| **E** | **Enabled**（有使能端，可控制是否在时钟沿采样） |
| **DFF / DF** | **D Flip-Flop**（D 触发器） |

标准单元命名表（见 [54 - 标准单元命名](../../54-standard-cell-naming-入门.md)）：

| Prefix | 说明 |
|--------|------|
| **SDF** | Scan D Flip-Flop（普通扫描触发器） |
| **SEDF** | Scan **Enabled** D Flip-Flop |
| **SEDFK** | Scan Enabled D FF + set/reset |

有的库写成 `SEDFF`（两个 F），有的写成 `SEDF`，指的是同一类单元。

---

## 2. 和相近单元比

| 单元 | 特点 |
|------|------|
| **DFF / DF** | 普通功能触发器 |
| **EDF** | 有 Enable，**无** Scan |
| **SDF / SDFF** | 有 Scan（SI/SE/SO），**无** Enable |
| **SEDFF / SEDF** | **既有 Scan，又有 Enable** |

SEDFF 比普通 Scan DFF 多一个 **enable 控制**：enable 无效时，即使有时钟沿也不更新数据；测试时仍可通过 Scan 链移位。

---

## 3. 面试一句话

> **SEDFF = Scan + Enabled + D Flip-Flop**：可进扫描链测试，又带时钟使能的 D 触发器。

---

## 延伸阅读

- [54 - 标准单元命名规则入门](../../54-standard-cell-naming-入门.md)
- [本目录相关 · Scan Chain](../2026_07_16/scan-chain.md)
- [10 - DFT 入门](../../10-dft-入门.md)
