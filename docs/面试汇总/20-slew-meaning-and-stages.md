# 20 - 芯片设计中的 slew 是什么？哪些阶段涉及 slew？

> 面试向 · 时序基础概念 · 配合 [18 - Cell Delay、Slew 与 Load](../18-cell-delay-slew-load-入门.md)、[16 - Insertion Delay vs Transition](./16-cts-insertion-delay-vs-transition.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：Place 阶段预留 Margin](./19-place-margin-how-to.md) | [返回文档索引](../README.md)

---

## 原始问题

> 芯片设计中的 slew 是什么意思？在哪些阶段会涉及到 slew？

---

## 一句话答案

**Slew（转换时间 / transition time）= 信号边沿从一个逻辑电平翻转到另一个电平所花的时间**，描述波形「边沿有多陡」。它和 output load 一起是 delay/power 查表的两个自变量；从库表征、综合、CTS、布线后 STA 到 SI / 功耗 / ECO，几乎每个环节都在**约束它、计算它、或修复它**。

---

## 定义与常见细节

| 细节 | 说明 |
|------|------|
| **术语** | SDC / STA 工具里叫 `transition`（`set_input_transition`、`max_transition`），Liberty 里叫 `slew`（`rise_transition` 表），两者基本同义 |
| **怎么量** | 不是量整个波形，而是量电压摆幅的一段：老工艺常用 **10%→90% Vdd**，先进工艺多用 **30%→70%**（中间段更线性、对噪声不敏感），由 `.lib` 头部 `slew_lower/upper_threshold_pct` 定义 |
| **rise/fall 分开** | PMOS/NMOS 驱动不对称，`rise_transition` 与 `fall_transition` 通常不等 |
| **传播性** | 本级 output slew → 下一级 input transition，**一级 slew 恶化会链式拖累整条路径** |

```
陡峭（slew 小）:     平缓（slew 大）:
    ╱‾‾               ╱‾‾‾‾‾‾
   ╱                 ╱
  ╱                 ╱
```

---

## 为什么要关心 slew

| 影响 | 机制 |
|------|------|
| **决定 delay** | NLDM 查表的两个轴就是 (input slew, output load)，slew 越大 cell delay 越大 |
| **决定功耗** | 短路功耗随 slew 增大急剧上升（两管同时半导通时间变长）；internal power 表同样是 slew × load 二维 |
| **噪声鲁棒性** | 边沿慢的 net 更容易被耦合干扰误翻转 |
| **时钟质量** | clock slew 大会劣化 duty cycle、min pulse width、skew / latency 精度 |

---

## 哪些阶段涉及 slew（按 flow 顺序）

| 阶段 | slew 的角色 | 典型命令 / 字段 |
|------|------------|----------------|
| **库表征** | SPICE 仿真扫 (slew × load) 网格，生成 `.lib` 的 delay / slew / power 表 | `input_net_transition`、阈值百分比 |
| **综合 (DC)** | 用约束定义输入边界 slew；`set_max_transition` 作为 DRC 约束让工具优化 | `set_input_transition`、`set_driving_cell`、`set_max_transition` |
| **布局后 (Post-Place)** | 用估算 RC 算 slew，指导优化 | — |
| **CTS** | **clock net 的 slew 要求比 data 更严**（一般小 2～3 倍），保证时钟沿干净；pre-CTS 用假设值，post-CTS 用真实传播 | `set_clock_transition` |
| **布线后 (Post-Route)** | SPEF 真实 RC 提取后，长线上的 **slew 退化（degradation）** 显现，常成为新违例来源 | SPEF back-annotation |
| **STA / Signoff (PT)** | slew 是每级 delay 计算的输入；`max_transition` 作为设计规则单独检查签核 | `report_constraint -all_violators` |
| **SI（串扰）分析** | aggressor 边沿越快，耦合到 victim 的噪声越大；crosstalk delta delay 与双方 slew 相关 | — |
| **功耗分析** | internal power 查表、短路功耗估算都吃 input slew | — |
| **ECO 修复** | 修 `max_transition` 违例的套路：**cell upsizing、插 buffer、拆高扇出 net** | `size_cell`、insert buffer |
| **门级仿真** | SDF 里的 cell / interconnect delay 本身就是按 slew 算出来再反标的 | SDF |

### 两个补充点

- **`set_clock_transition` vs 真实 slew**：CTS 之前时钟网络还不存在，SDC 用 `set_clock_transition` 给假设值；CTS 之后必须用真实传播的 slew，否则时钟路径时序会失真（对应 [12 - uncertainty](./12-clock-uncertainty-by-stage.md) 里 ideal → propagated 的台阶）。
- **slew 不是越小越好**：盲目压 slew 意味着加大驱动（面积、功耗、串扰激励都变差），工具是在 `max_transition` 约束下找平衡，而不是无限陡。

---

## 口述 30 秒版

> Slew 就是 transition time，信号边沿翻转所花的时间，描述边沿有多陡，一般量电压摆幅的 10% 到 90% 或 30% 到 70%。它和 output load 一起是 .lib 里 delay 查表的两个轴，所以 slew 大 delay 就大，而且 output slew 会传给下一级当 input transition，链式影响整条路径。涉及阶段：库表征时它是查表的一个轴；综合时用 set_input_transition 定边界、set_max_transition 做 DRC 约束；CTS 时 clock slew 要求比 data 严；布线后 SPEF 提取会出现 slew 退化；签核 PT 单独查 max_transition 违例；另外 SI 串扰、功耗分析、ECO 修 transition 违例也都围绕它。

---

## 评分口径

| 等级 | 表现 |
|------|------|
| **优秀** | 定义清楚（含阈值区间、rise/fall、传播性），能说出 slew 参与查表与链式传播，并系统列出综合 / CTS / 布线后 / Signoff / SI / 功耗 / ECO 多个阶段的作用，还知道 clock slew 比 data 严、slew 不是越小越好 |
| **合格** | 能给出正确定义，说出 slew 影响 cell delay、STA 里查表用它，能提到综合或 CTS 至少一两个阶段 |
| **不合格** | 只答「边沿陡峭程度」却说不清影响什么，或以为 slew 只在 STA 阶段才有，混淆 slew 与 delay / latency 概念 |

---

## 延伸阅读

- [18 - Cell Delay、Input Transition 与 Output Load 入门](../18-cell-delay-slew-load-入门.md) —— slew + load 查表、NLDM、链式传播
- [16 - Target Insertion Delay ≠ Max Transition](./16-cts-insertion-delay-vs-transition.md) —— latency 管「什么时候到」，transition 管「边沿长什么样」
- [12 - 不同阶段 clock uncertainty](./12-clock-uncertainty-by-stage.md) —— `set_clock_transition` 对应的 ideal → propagated 台阶
- [40 - 延迟计算模型入门](../40-delay-calculation-models-入门.md) —— NLDM / CCS 模型对比
- [48 - PVT 入门](../48-pvt-入门.md) —— 慢角下 slew 整体变慢
- [15 - Place/CTS/Route Timing 一致性](./15-place-cts-route-timing-consistency.md) —— 估计 RC → 提取 RC 对 slew 的影响
