# CTS：用 clock inverter 长树、与 buffer / LVT 的区别

> 日期：2026-09-15  
> 来源：学习问答整理  
> 阶段：CTS / CCOpt

---

## 问题

1. 用什么来做 clock tree？  
2. 用 clock buffer 和 clock inverter 有什么区别？长 tree 用 LVT 的原因是什么？  
3. 「更快」指的是哪一方面？是不是 cell delay 更小？

---

## 一句话

> **CTS 用时钟专用 buf/inv（你们常说用 clock inv）在 Innovus CCOpt 里长树；长树多用 LVT，因为单元 cell delay 更小、边沿更好，从而压 latency / skew / max_tran——不是把线 RC 变小。**

---

## 1. 用什么做 clock tree

| 用什么 | 说明 |
|--------|------|
| **工具** | Innovus：**CTS / CCOpt**（如 `ccopt_design`） |
| **单元** | **Clock buffer / clock inverter**，从 root 逐级到各 sink 的 clock pin |
| **你们口径** | 常说从时钟起点 **长一棵 clock inverter tree**；skew / latency 越小越好 |
| **走线** | 常配 **NDR**（加宽 / 加间距） |

```tcl
# 示意：白名单限定可用时钟单元（库名以项目为准）
set_ccopt_property buffer_cells {…}
set_ccopt_property inverter_cells {…}
```

> 不是用普通 data buffer 随便搭；应用 **时钟专用** cell。

---

## 2. Clock buffer vs clock inverter

| | **Clock buffer** | **Clock inverter** |
|--|------------------|-------------------|
| **极性** | 同相（不反相） | 每级 **反相** |
| **级数 / 极性** | 任意级，sink 与 root 同相好控 | 到 FF 的 **总反相次数要合适**（常见偶数级，或由工具统一管极性） |
| **驱动 / 面积** | 常是两级 inv 组成 → 同驱动往往 **更大、稍慢** | 单级，同驱动常 **更小、更快** |
| **SI（lab 口径）** | 某些场景更易扯上 **double switching** | **一般用 clock inv 长树，通常不易引出 double switching** |

两者都能长树；笔记口径更常：**用 clock inv 长 tree**。

相关：[PT 任务 · double switching](../pt/pt-task.md)

---

## 3. 长 tree 为什么用 LVT

时钟树：**扇出大、路径长、对 edge / latency / skew 极敏感**。

| 用 LVT | 原因 |
|--------|------|
| **更快** | 同样负载下 **cell delay 更小** → 更容易压 **network latency**、平衡 **skew** |
| **边沿更陡** | transition 更好 → 减轻 clock **max_tran**，sink 触发更干净 |
| **代价** | leakage / 动态功耗更高 → 时钟网上常优先性能 |

也可用 **LVT vs RVT** 各长一棵对比差异（todo 口径）。Data path 再按 PPA 混用 RVT/HVT，与 clock 树策略分开看。

---

## 4. 「更快」具体指什么

**主要就是 cell delay 更小**（同样负载、同样 slew 下，LVT 通常短于 RVT/HVT）。

| 方面 | 含义 |
|------|------|
| **Cell delay ↓** | 每一级 clock inv/buf 穿越更短 → 整条 **network latency** 更好压 |
| **Transition 更好** | 边沿更陡 → 下一级 input slew 更好，连带 delay 有利，也不易爆 max_tran |
| **不是** | 不是时钟频率本身变高；也不是 **net delay**（线 RC）变小——LVT 改的是 **单元**，不是 SPEF |

可背：

> **LVT「快」= 单元更快（cell delay / 边沿），帮你把树的 latency、skew、tran 做好；不是把线阻电容变小。**


长tree目标是：latency越小越好、skew越小越好、transition越小越好

---

## 相关笔记

- [后端做 CTS 时会做哪些事情](./cts-task.md)
- [CTS 概念：Clock Domain / Skew / Useful Skew](./basic.md)
- [NDR 与时钟树](../2026_07_13/ndr-in-cts.md)
- [Clock Buffer 与 insertion_delay](../setup_opt/clock-buffer-insertion-delay.md)
- [PT：double switching 与 clock inv](../pt/pt-task.md)
