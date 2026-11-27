# verifyConnectivity 中的 regular 和 special 分别指什么

> 日期：2026-08-27  
> 来源：学习问答整理

---

## 问题

Innovus 的 `verifyConnectivity` 里常带 `-type special` / `-type regular`（比如 powerplan 检查用 `verifyConnectivity -type special -net VDD`）——regular 和 special 分别指什么？

---

## 解答

**一句话：regular = 信号网络（普通布线），special = 电源地网络（PG，特殊布线）。**

这个两分法来自 Innovus / DEF 对网络的基本分类——DEF 里就是 `NETS` 与 `SPECIALNETS` 两个段。"特殊"不是指它不重要，而是指**布线规则和目标特殊**：线宽、孔、间距都不按信号那套最小规则来。

---

## 1. 两类网络对照

| | Regular（常规网络） | Special（特殊网络） |
|---|---|---|
| 是什么 | **信号网络**：逻辑功能连线 | **电源/地网络**（VDD/VSS 等；个别 analog、加宽 clock trunk 也会标成 special） |
| 谁来布 | 普通布线器（nanoRoute） | 特殊布线器（**sroute** / special route） |
| 线的形态 | 最小线宽、单个 via、默认布线规则 | 宽线（ring / stripe / followpin）、**via 阵列 / 堆叠孔**、非默认规则（NDR）、可跨 macro |
| 追求什么 | DRC 干净、最小成本连通 | **低电阻、承载电流**（IR drop / EM） |
| DEF 里的位置 | `NETS` 段 | `SPECIALNETS` 段 |

---

## 2. 在 verifyConnectivity 里怎么用

```tcl
verifyConnectivity -type special ...   # 只查 PG（special）网络连通性
verifyConnectivity -type regular ...   # 只查信号（regular）网络连通性
不写 -type                              # 两类都查
```

什么时候查哪类，对应流程阶段：

| 阶段 | 查什么 | 为什么 |
|------|--------|--------|
| **Powerplan 后**（信号还没布） | `-type special`（+ `-net VDD` / `-net VSS`） | 版图里只有 PG 金属，查 special 才不被海量未布信号网淹没 |
| **Route 后** | regular（或不写 type） | 这时才轮到信号 open / short / antenna |

---

## 3. 顺带：几个压制噪音的选项也和这个分类有关

| 选项 | 压掉什么 |
|------|----------|
| `-noUnroutedNet` | 未布线的网络（powerplan 阶段信号网全没布，全报就是噪音） |
| `-noAntenna` | 天线效应检查（只对 regular 信号布线有意义） |
| `-noSoftPGConnect` | **soft connection**：cell 的 PG pin 只在逻辑上属于 VDD/VSS，但没被实际金属（followpin / rail）焊上——物理上没实现。PG 检查里这个恰恰是要盯的，所以平时别随手加这个选项压数量 |

> 姊妹命令 `verify_PG_short` 专门盯 PG 短路，不走 regular/special 这个 type 维度。

---

## 相关笔记

- [verifyConnectivity special VDD（命令集合）](../../命令集合/verify-connectivity-special-vdd.md) —— `-type special -net VDD` 的逐项拆解
- [Powerplan 检查命令合集（命令集合）](../../命令集合/powerplan-commnad.md)
- [verify_PG_short（命令集合）](../../命令集合/verify-pg-short.md)
- [Powerplan：VDD Open 漏 globalNetConnect（排查记录）](../排查记录/powerplan-vdd-open-missed-globalnetconnect.md) —— verifyConnectivity 报 PG open 的实战排查
- [Powerplan：channel 中 VSS 大量 violation（踩坑记录）](../../踩坑记录/powerplan-channel-vss-via.md) —— 复查即用 `-net VSS` 口径
- [sroute（Special Route）](../2026_07_21/sroute-special-route.md) —— special 网络是谁、怎么布出来的
- [Follow Pin 为何接纵向 M8 而非横向 M9](../powerplan/follow-pin-m1-m8-m9.md) —— special 金属的层方向与供电路径
