# 06 - Timing 怎么分析，什么样的 Path 有问题

> 面试向 · 资深后端工程师视角 · 配合 [39 - Setup/Hold](../39-setup-hold-入门.md)、[41 - Timing Paths](../41-sta-timing-paths-入门.md)、[吾爱 · Setup WNS/TNS](../吾爱ic知识笔记/2026_07_19/setup-wns-tns.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：SDC 周期 vs PT](./05-sdc-period-pt-area.md) | [下一篇：Timing Report Latency/CTS →](./07-timing-report-latency-cts.md) | [返回文档索引](../README.md)

---

## 原始问题

> Timing 怎么分析？什么样的 path 你认为有问题？

---

## 面试官出这题在考什么

不是让你背 Slack 公式，而是看你有没有 **后端时序闭环思维**：

| 考查点 | 期望听出的能力 |
|--------|----------------|
| **分析节奏** | 先全局指标，再分组，再下钻单条 path |
| **分清检查类型** | Setup / Hold / DRV / I/O，阶段不同侧重点不同 |
| **会判「真问题」** | 能区分真实违例、约束问题、伪路径、可接受风险 |
| **能挂到物理** | path 差不只是「慢」，常对应摆放远、拥塞、时钟 skew、DRV |

资深工程师答法：**先说怎么看报告，再说哪类 path 要盯、哪类要先质疑约束。**

---

## 一、Timing 怎么分析（推荐工作流）

### 1. 先定「在哪个阶段、查什么」

| 阶段 | 优先看 | 说明 |
|------|--------|------|
| **Placement / preCTS** | Setup、DRV | 时钟树未定，Hold 图景不完整 |
| **postCTS** | Setup + Hold + DRV | skew/latency 已 inter 入 |
| **postRoute / Signoff（PT）** | Setup/Hold + SI + 多 corner | 最终验收，SPEF 更真实 |

口诀：**先 setup 把频率站住，CTS 后补 hold；全程盯 DRV，别只看 WNS。**

### 2. 自上而下三层

```
① 全局：WNS / TNS / Violating path 数（分 setup / hold）
        ↓
② 分组：reg2reg / in2reg / reg2out / in2out、按 clock、按 path group
        ↓
③ 单条：挑 worst / 代表性 path → report_timing 拆 Launch/Capture、cell/net delay
```

| 指标 | 怎么读 |
|------|--------|
| **WNS** | 最差那条有多差（深度） |
| **TNS** | 所有负 slack 之和（广度，修起来有多累） |
| **Violating #** | 多少条在违例 |

只有 WNS 很负、TNS 很小 → 可能几条尖峰 path；TNS 很大 → 系统性偏慢，要改约束/结构/Floorplan，不是只 ECO 几条。

### 3. 打开一条 path 时看什么

资深习惯按报告顺序扫：

1. **Path 类型**：setup 还是 hold？哪个 clock？哪个 path group？  
2. **Slack**：负多少；required time vs arrival time  
3. **Launch / Capture clock path**：latency、skew、uncertainty 是否合理  
4. **Data path**：级数（logic depth）、大 cell delay 落在哪、长 net 在哪  
5. **DRV 关联**：max_tran / max_cap 是否把 delay 打肿  
6. **约束是否可信**：是否该 false path / multicycle、IO delay 是否过紧、是否跨时钟未约束好  

工具侧常见：`timeDesign` / `report_timing`（Innovus）、`report_timing` / `report_constraint`（PT）。

### 4. 分析时必问的三个问题

| 问题 | 目的 |
|------|------|
| **是真路径吗？** | 功能上会不会走、约束有没有漏/错 |
| **是实现问题还是约束问题？** | 改网表/摆放 vs 改 SDC |
| **修它的杠杆在哪？** | upsizing、插 buffer、挪 cell、改 floorplan、松 IO、加 pipeline |

---

## 二、什么样的 Path 我认为「有问题」

下面按资深后端的优先级说——**不是所有负 slack 都同等紧急**。

### A. 明确要修的（真问题）

| 类型 | 为什么算有问题 |
|------|----------------|
| **reg2reg setup 大负、且 TNS 大** | 核内主频路径，Signoff 必过；常是逻辑深、摆得散、拥塞绕远 |
| **同频域内反复出现的同类 worst** | 说明结构/布局系统性问题，不是偶发 |
| **postCTS / Signoff 的 hold 违例** | 短路径过快，硅上会稳态出错；必须修 |
| **伴随严重 DRV 的 setup 差 path** | slew/cap 爆了，delay 不可信，先修 DRV 再谈时序 |
| **时钟相关异常 path** | 过大 skew、错误 generated clock、clock net 未当时钟建树 |
| **接口 path（in2reg / reg2out）在约定 budget 下长期 fail** | 影响 chip 集成；要和前端/系统对齐 delay 再修 |

### B. 要先怀疑、别埋头硬修的

| 类型 | 资深怎么处理 |
|------|----------------|
| **明显应是 false path / 异步却当同步查** | 先确认约束，再决定是否修实现 |
| **multicycle 漏设导致「假 setup 违例」** | 补约束，而不是疯狂插 buffer |
| **跨时钟、CDC 路径用单周期硬查** | 走 CDC 方法论，不是普通 setup ECO |
| **preCTS 的 hold 很差** | 记录，优先等 CTS；不要在 preCTS 把 hold 修到「完美」当成绩 |
| **IO path 因 pad delay / board delay 假设离谱** | 先对齐接口假设 |

### C. 我相对「不优先当问题」或可接受的

| 情况 | 说明 |
|------|------|
| **极少量、极小负 slack，且在项目允许 margin / 即将进下一阶段会变** | 例如 preCTS 差一点，Route 后还要重抽 RC——要判断，不能一刀切忽略 |
| **非签核 corner、非签核 mode 的噪音** | 以项目签核矩阵为准 |
| **已除外的测试/扫描路径（若项目允许）** | 按 DFT 约束处理 |

> 资深原则：**签核路径上的负 slack = 问题；约束错误造成的负 slack = 先修约束；阶段不适用的指标 = 别用错力气。**

---

## 三、我怎么从「一条 path」判断根因（面试加分）

看到 setup fail 时，快速归因：

```
Data path 太长？     → 逻辑级数 / 是否缺 pipeline
Cell delay 主导？    → 弱驱动、DRV、VT 选错
Net delay 主导？     → 摆太远、绕线绕远、拥塞
Clock skew 伤 setup？→ CTS 质量、不平衡负载
约束过紧？           → period、IO delay、uncertainty
```

Hold fail 时：

```
Data path 太短？     → 同级近距离、过多低 VT
Capture 相对 Launch 偏快？ → skew
该插 delay buffer / 降驱动？
```

物理侧联动（Placement 语境）：setup 差 + congestion/density 差 → 往往不是单条 path 的事，要回到摆放与通道。见：[Placement 看 Timing/Physical](../吾爱ic知识笔记/placement/placement-timing-physical-checks.md)

---

## 四、参考答案（口述 1 分钟版）

> 我分析 timing 是自上而下：先看 setup/hold 的 WNS、TNS 和违例数，再按 reg2reg、IO、clock 分组，最后打开 worst path 看 launch/capture、data path 里 cell/net 谁主导，并核对 DRV 和约束是否合理。  
>  
> 我认为真正有问题的，首先是签核相关的 **reg2reg setup 大面积违例**、**postCTS/Signoff 的 hold**、以及 **带严重 DRV 的路径**；接口 path 在约定 budget 下 fail 也要当问题。  
>  
> 同时我会先排除假问题：漏 false path/multicycle、CDC 误查、preCTS 过早死磕 hold、IO 假设不合理。  
>  
> 修之前先分清是 **约束问题还是实现问题**，再选 upsizing、buffer、挪位、改 floorplan 或改 SDC。

---

## 五、面试官评分口径

| 等级 | 表现 |
|------|------|
| **优秀** | 有分析层次；能分 setup/hold/DRV/阶段；能区分真假问题；能挂到物理与约束 |
| **合格** | 知道看 WNS/TNS 和 report_timing，能说出 setup 负、hold 负要修 |
| **不合格** | 只说「slack 为负就有问题」；不分阶段；不会质疑约束；把所有 path 一视同仁硬修 |

---

## 六、常见追问

**追问 1：** WNS 很好但 TNS 很差说明什么？  
> 最差不深，但违例面大 → 系统偏慢或大面积拥塞/约束紧，需要批量优化或结构手段。

**追问 2：** Placement 阶段 hold 很多，你慌不慌？  
> 会看，但不会当最终结论；时钟未定，优先 setup+DRV+拥塞/密度，CTS 后再收敛 hold。

**追问 3：** 一条 path setup 差，你第一步看报告哪一段？  
> 先确认 path group/clock/检查类型，再看 data path 是 cell 还是 net 主导，同时扫 DRV 和 clock skew。

**追问 4：** 什么 path 你会要求前端改 RTL？  
> 逻辑深度在目标频率下物理上不现实、或接口协议/周期定义本身有问题，而不是还能靠插 buffer 救的。

---

## 延伸阅读

- [39 - Setup 与 Hold 入门](../39-setup-hold-入门.md)
- [41 - STA Timing Paths 入门](../41-sta-timing-paths-入门.md)
- [15 - SDC 入门](../15-sdc-入门.md)
- [吾爱 · Setup WNS/TNS](../吾爱ic知识笔记/2026_07_19/setup-wns-tns.md)
- [吾爱 · Placement 看 Timing/Physical](../吾爱ic知识笔记/placement/placement-timing-physical-checks.md)
- [05 - SDC 周期 vs PT meet](./05-sdc-period-pt-area.md)
- [01 - 后端项目经历指标 · WNS/TNS](./01-后端项目经历指标.md)
- [07 - 面试基础题](../07-interview-questions.md)
