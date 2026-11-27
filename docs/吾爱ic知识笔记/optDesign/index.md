# optDesign：WNS 与 TNS

> 日期：2026-08-19  
> 来源：学习问答整理

---

## 问题

WNS、TNS 分别是什么？

---

## 解答

| | 全称 | 定义 | 表征 |
|--|------|------|------|
| **WNS** | Worst Negative Slack | **最差的 slack 值** | 芯片的**最差性能** |
| **TNS** | Total Negative Slack | **所有负的 slack 值之和** | 芯片的**性能范围**（违例总量） |

- **WNS 是"一票否决"**：最差那条路径有多紧，决定芯片能不能跑——一条路径违例，频率就上不去
- **TNS 是"工作量"**：违例条数 × 每条差多少的累加，反映整体离收敛有多远（正 slack 不计入；无违例时 TNS = 0）

两者一起看：

- WNS = -0.5、TNS = -0.5 → 可能只有 **1 条大违例**，修一条就收敛
- WNS = -0.1、TNS = -50 → **小违例一大堆**，工作量大

---

## 在 optDesign / 时序检查里怎么用

placement 之后检查 setup 就是看这两个数：

- **\|WNS\| ≤ 50ps**：预估口径下的小尾巴，先不管，等 PT 阶段修
- **超出 50ps**：`optDesign -incr` 增量优化，收敛过程中盯 **WNS 变好 + TNS 变小**

---

## 相关笔记

- [Setup 报告里的 WNS 和 TNS（详解）](../2026_07_19/setup-wns-tns.md) —— slack 定义、Innovus 报告解读
- [Placement 后的检查：Setup Timing 判据与 DRV 指标](../placement/placement-drv-max-tran-cap.md)
