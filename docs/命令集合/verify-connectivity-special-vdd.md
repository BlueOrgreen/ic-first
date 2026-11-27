# `verifyConnectivity -type special … -net VDD`

> 工具：Cadence Innovus / Encounter  
> 来源：学习截图命令整理

---

## 命令

```tcl
verifyConnectivity -type special -noAntenna -noWeakConnect -noUnroutedNet \
  -error 1000 -warning 50 -net VDD
```

截图会话示例：

```text
innovus 220> verifyConnectivity -type special -noAntenna -noWeakConnect \
  -noUnroutedNet -error 1000 -warning 50 -net VDD
VERIFY CONNECTIVITY use new engine.
```

---

## 一句话

对 **special net（这里是电源网 VDD）** 做 **连通性检查**：看 Powerplan 打出来的物理供电路径是否真正连上，而不是查普通信号布线。

常用于：**做完 Powerplan 之后 verify「供上电」**。

---

## 逐项拆解

| 选项 | 含义 |
|------|------|
| `verifyConnectivity` | 检查设计里 net 的电气连通是否完整、有无开路等问题 |
| `-type special` | 只查 **special net**（电源/地等特殊网，Powerplan 创建的 PG） |
| `-noAntenna` | **不做** antenna（天线效应）检查 |
| `-noWeakConnect` | **不做** weak connect（弱连接，如连接过细/电阻偏大一类）检查 |
| `-noUnroutedNet` | **不报**「完全未布线的 net」类问题（本次聚焦已建 PG 的连通） |
| `-error 1000` | 最多报告 **1000** 条 error |
| `-warning 50` | 最多报告 **50** 条 warning |
| `-net VDD` | 只检查名为 **`VDD`** 的这一条电源网 |

工具提示 `VERIFY CONNECTIVITY use new engine.` = 使用新版连通性检查引擎（信息性输出）。

---

## 在流程里干什么

```
Powerplan：Ring / Stripe / Via / Rail / sroute …
        ↓
verifyConnectivity -type special -net VDD   ← 验 VDD 是否连通
（通常还要对 VSS 再跑一遍）
        ↓
通过后再进 Placement / 后续，或根据 error 修 PG
```

查的是：**Pad → Ring → Stripe → Via → Rail →（及已接上的）PG 相关连接** 在 **VDD** 上是否开路、悬空等（具体报项以工具报告为准）。

相关概念：[物理供电路径](../吾爱ic知识笔记/powerplan/physical-power-path.md)、[Net Floating](../吾爱ic知识笔记/powerplan/net-floating.md)、[Powerplan 要做哪些事情](../吾爱ic知识笔记/floorplan/powerplan-tasks.md)

---

## 为什么加一堆 `-no*`

Powerplan 刚做完时，往往只想先回答：

> **VDD 这条电源网连没连上？**

天线、弱连接、未布信号网等可以稍后或用别的检查做，所以用 `-noAntenna`、`-noWeakConnect`、`-noUnroutedNet` **收窄检查范围**，报告更干净、跑得更快。

---

## 常用变体

```tcl
# 查地网
verifyConnectivity -type special -noAntenna -noWeakConnect -noUnroutedNet \
  -error 1000 -warning 50 -net VSS

# 不限定单网时，可按项目手册查全部 special（选项以版本为准）
# verifyConnectivity -type special ...
```

多电源域时把 `-net` 换成 `VDD_CORE`、`VDD_IO` 等实际网名。

---

## 注意点

- `-type special` ≠ 信号 Detail Route 连通检查；信号网通常用默认/其它 type  
- 若 **尚未 sroute**、std cell 未完全进 row，部分「接到每个 cell」的问题可能还不完整，需结合阶段理解报告  
- `-error` / `-warning` 只是 **报告条数上限**，不是「允许 1000 个 error」  

---

## 面试一句话

> `verifyConnectivity -type special -net VDD` = 只对电源网 VDD 做 special 连通性检查，确认 Powerplan 物理供电路径是否接通；`-noAntenna` 等用来关掉本次不关心的检查项。

短路检查见：[verify_PG_short](./verify-pg-short.md)。
