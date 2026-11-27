# 25 - Setup / Hold 检查用哪些 Corner

> 面试向 · 配合 [48 - PVT](../48-pvt-入门.md)、[温度反转](./14-temperature-inversion.md)、Route 脚本里的 analysis view

[← 面试汇总目录](./README.md) | [上一篇：CTS 前约束 / Shielding / 串扰](./24-cts-pre-constraints-shielding-crosstalk.md) | [下一篇：项目中的 DRC 问题](./26-project-drc-issues.md) | [返回文档索引](../README.md)

---

## 题目 / 常问题法

1. **Setup 和 Hold 检查的 corner 有哪些？**
2. **为什么 Setup 查慢角、Hold 查快角？**
3. **cmax / cmin、SS / FF、RCmax / RCmin 怎么对应？**

一句话答案（可背）：

> **Setup 查 delay 最大的慢角**（常 SS + 低压 + 高温 + 慢 RC / cmax）；**Hold 查 delay 最小的快角**（常 FF + 高压 + 低温 + 快 RC / cmin）。怕的是来不及 vs 冲太早。

---

## 考查点

- Setup ↔ max delay；Hold ↔ min delay
- Corner = **P + V + T + RC/.lib** 的组合，不是只说一个 SS
- 项目里常见 `set_analysis_view -setup {…cmax} -hold {…cmin}`
- 温度反转等例外以 Signoff corner list 为准

---

## 解答 1：按检查类型

| 检查 | 怕什么 | 常用 corner 直觉 |
|------|--------|------------------|
| **Setup** | 数据太慢、来不及 | **慢角**：SS + 低压 + 高温（或项目 worst setup） |
| **Hold** | 数据太快、冲太早 | **快角**：FF + 高压 + 低温（或 best hold） |

Innovus / 训练营脚本示例：

```tcl
set_analysis_view -setup {cortexa7core_view_cmax} -hold {cortexa7core_view_cmin}
```

| View | 典型用途 |
|------|----------|
| **cmax** | Setup（max delay / 慢） |
| **cmin** | Hold（min delay / 快） |

---

## 解答 2：Corner 由几部分组成

| 维度 | Setup 倾向 | Hold 倾向 |
|------|------------|-----------|
| **Process** | SS（慢） | FF（快） |
| **Voltage** | 低 Vdd | 高 Vdd |
| **Temperature** | 常高温（慢；注意温度反转） | 常低温（快） |
| **RC / 抽取** | **RCmax / Cmax**（线也偏慢） | **RCmin / Cmin**（线也偏快） |
| **.lib** | slow / `ss_…` | fast / `ff_…` |

口诀：**Setup = cell 慢 + net 慢；Hold = cell 快 + net 快。**

---

## 解答 3：常见命名对照

| 说法 | 大致对应 |
|------|----------|
| WC / BC（worst / best） | Setup → WC；Hold → BC |
| SS / FF / TT | 工艺角；TT 多早期参考，签核仍以 SS/FF 等为准 |
| cmax / cmin | 分析 view：慢 / 快 |
| RCmax / RCmin | 互连寄生最差 / 最好 |

跨时钟、多 mode（功能 / 测试）还有多套 **mode × corner** 的 analysis view，以项目 **MMMC / Signoff corner list** 为准。

STA 侧常见写法概念：

```tcl
# Setup：慢角库 + max OC
set_operating_conditions -max ss_wc -max_library slow.lib

# Hold：快角库 + min OC
set_operating_conditions -min ff_bc -min_library fast.lib
```

（具体库名、OC 名以 Foundry / 项目为准。）

---

## 面试口述模板（约 20 秒）

> Setup 在 delay 最大的角查，一般是慢工艺、低压、高温再加慢 RC，也就是 cmax/SS 一类；Hold 在 delay 最小的角查，快工艺、高压、低温加快 RC，也就是 cmin/FF。因为 Setup 怕来不及，Hold 怕冲太早。签核以项目 corner list 为准。

---

## 相关文档

- [48 - PVT 入门](../48-pvt-入门.md)
- [14 - 温度反转效应](./14-temperature-inversion.md)
- [Route 脚本 · analysis view](../吾爱ic知识笔记/routing/routing-task.md)
- [修复 Setup Violation](../吾爱ic知识笔记/setup_opt/fix-setup-violation.md)
- [修复 Hold Violation](../吾爱ic知识笔记/hold_opt/fix-hold-violation.md)
