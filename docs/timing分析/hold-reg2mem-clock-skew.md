# Hold 报告分析：reg2mem 违例与 Clock Skew

> 日期：2026-09-02  
> 来源：学习问答 / timing report 截图整理  
> 类型：Hold（Path Type: min）

---

## 截图

![Hold path：reg2mem，slack −0.030](./images/hold-reg2mem-slack-skew.png)

---

## 报告概要

| 项 | 内容 |
|----|------|
| 类型 | **Hold**（`Path Type: min`） |
| Path Group | **reg2mem**（寄存器 → Memory） |
| Endpoint | `…/u_ddata_bank6`（memory），时钟 `CLKIN` |
| Launch | `…/slot_data_reg_0__31`（FF） |
| 公共时钟点 | `…/u_clkgate/Q`（之后 launch/capture 分叉） |
| Slack | **−0.030（VIOLATED）** |

---

## 时序数字怎么读

### Data Arrival（数据到达）

| 关键量 | 值 |
|------|-----|
| Launch clock network delay | **0.217** |
| 到 `D[31]` 累计 | **Arrival = 0.340** |

Launch 时钟先到 FF，再经 Q→逻辑→buffer→memory D；本路径 data path **偏短**（hold 易违例）。

### Data Required（数据要求）

| 关键量 | 值 |
|------|-----|
| Capture clock network delay | **0.265** |
| clock reconvergence pessimism | −0.011 |
| clock uncertainty | 0.050 |
| library hold time | 0.067 |
| **Required** | **≈ 0.370** |

### Slack

Hold 概念上：

```
Slack ≈ Arrival − Required
     ≈ 0.340 − 0.370 = −0.030
```

数据在 capture 采样后“站不稳”够久 → **hold 违例 0.030**。

---

## Clock Skew 指什么

**Clock skew（时钟偏斜）** = 同一时钟到达 **launch** 与 **capture** 的时间差。

```
Skew ≈ Capture 时钟到达时间 − Launch 时钟到达时间
```

| Skew | 含义 | 对 hold |
|------|------|---------|
| **> 0** | capture 更晚收到时钟 | Required 变大 → **更易 hold 违例** |
| **< 0** | capture 更早 | 通常对 hold 更有利 |

报告里主要看两边的 **`clock network delay (propagated)`**。

---

## 图中如何计算 Clock Skew

从本报告直接读：

| | clock network delay (propagated) |
|--|----------------------------------|
| **Launch** | **0.217** |
| **Capture** | **0.265** |

```
Skew = 0.265 − 0.217 = 0.048
```

即 capture 比 launch **晚约 0.048**。

注意：

- **CRPR / uncertainty / library hold** 进 **Required** 计算，不要和 skew 混成一个数  
- 若报告单独有 Skew 字段，通常接近上述差值  

本路径组合：

```
短 data path（Arrival 0.340）
  + Skew +0.048（capture 更晚，伤 hold）
  + hold 库时间 / uncertainty
        ↓
Slack −0.030
```

---

## 修法方向

1. **加大 data path delay**（插 buffer、换慢 cell）— reg2mem 常见  
2. **减小有害 skew**（平衡到 memory 的 capture 时钟 latency）  
3. 从 common pin（ICG `Q`）往后看两支时钟树为何差 **0.048**  

---

## 一句话

> **本图是 reg2mem 的 hold 违例（slack −0.030）；Skew = capture 与 launch 时钟网络延时之差 = 0.265−0.217 = 0.048，capture 更晚会加重 hold 压力。**

---

## 相关笔记

- [Clock Path 与 Data Path](../吾爱ic知识笔记/2026_08_04/clock-path-and-data-path.md)
- [面试：Timing 与问题 Path](../面试汇总/06-timing-analysis-problematic-paths.md)
- [Launch / Capture](../14-launch-capture-path-入门.md)
- [39 - Setup/Hold](../39-setup-hold-入门.md)
