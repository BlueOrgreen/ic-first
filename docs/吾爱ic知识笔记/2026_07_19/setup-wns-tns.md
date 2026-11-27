# Setup 报告里的 WNS 和 TNS 是什么意思

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

讲一讲图中 Setup 的 WNS 和 TNS 分别代表什么意思。

---

## 现象截图

![Innovus Setup 时序汇总：WNS / TNS / Violating Paths](./images/setup-wns-tns.png)

| 项 | 内容 |
|----|------|
| Setup view | `dtmf_view_setup` |
| **WNS (all)** | **0.109 ns** |
| **WNS (reg2reg)** | **2.608 ns** |
| **WNS (default)** | **0.109 ns** |
| **TNS** | 全部 **0.000** |
| Violating Paths | **0** |
| All Paths | 228（reg2reg 219 + default 9） |

---

## 解答

这是 Innovus **Setup** 时序汇总表里的两项核心指标。

---

## 1. Slack 先是什么

每条时序路径都有一个 **Slack（裕量）**：

```
Setup Slack = 要求到达时间（RT） − 实际数据到达时间（AT）
```

| Slack | 含义 |
|-------|------|
| **> 0** | 还有余量，setup **通过** |
| **= 0** | 刚好卡在边界 |
| **< 0** | 违例，数据来晚了，setup **失败** |

---

## 2. WNS — Worst Negative Slack

**全称：** Worst Negative Slack（最差负裕量）  
**实际含义：** 当前这组路径里 **最差的那条路径的 Slack**（最紧、最危险的一条）。

| 情况 | 报告里的 WNS |
|------|----------------|
| 有违例 | 最负的那个 slack（如 **-0.25**） |
| **没有违例**（本图） | 往往报 **最小的正 slack**（仍叫 WNS，名字有历史惯性） |

本图 Setup：

| 分组 | WNS | 含义 |
|------|-----|------|
| **all** | **0.109 ns** | 全部路径里最紧的一条还有 **0.109 ns** 裕量 |
| **reg2reg** | **2.608 ns** | 寄存器到寄存器路径很宽松 |
| **default** | **0.109 ns** | 默认组（多为 IO 相关）最紧，和 all 一致 |

所以：**WNS 看的是「最差一条有多差/多紧」**——一票否决感。

---

## 3. TNS — Total Negative Slack

**全称：** Total Negative Slack（负裕量总和）  
**含义：** 把所有 **违例路径（slack < 0）** 的负 slack **加总**。

| 情况 | TNS |
|------|-----|
| 无违例 | **0.000**（本图） |
| 有违例 | 如 -0.1 + -0.2 + -0.05 = **-0.35** |

注意：

- **只累加负数**，正 slack 不计入 TNS  
- TNS 反映 **违例的总体严重程度**（条数多、每条差得多 → TNS 更负）

本图 TNS 全是 **0.000**，且 Violating Paths = **0**，说明 **Setup 全部过关**。

---

## 4. WNS vs TNS 怎么一起看

| | WNS | TNS |
|--|-----|-----|
| 看什么 | **最差一条** | **所有违例的总和** |
| 像什么 | 最深的那个坑 | 所有坑的深度加起来 |
| 修 timing 时 | 先盯 WNS（最差 path） | TNS 下降说明整体在好转 |

例子：

- WNS = -0.5，TNS = -0.5 → 可能只有 1 条大违例  
- WNS = -0.1，TNS = -50 → 很多小违例，工作量大  

---

## 5. 对照本图的结论

```
Setup views: dtmf_view_setup
WNS(all) = 0.109 ns > 0
TNS      = 0.000
Violating Paths = 0
```

→ **当前 Setup 已收敛**：没有负 slack；最紧路径还剩约 **109 ps** 裕量；瓶颈在 **default** 组（9 条），不是 reg2reg（219 条都很宽裕）。

---

## 6. 面试一句话

> **WNS** = 最差路径的 slack（有违例时是最负值；无违例时常是最小正裕量）。  
> **TNS** = 所有负 slack 之和；无违例时为 0。Setup 看这两项判断时序是否过关、问题有多严重。

---

## 延伸阅读

- [本目录 · timeDesign -preCTS](./timedesign-prects.md)
- [39 - Setup 与 Hold 入门](../../39-setup-hold-入门.md)
- [41 - STA Timing Paths 入门](../../41-sta-timing-paths-入门.md)
- [面试汇总 · 项目经历指标（WNS/TNS）](../../面试汇总/01-后端项目经历指标.md)
