# Routing 后：memory 之间 channel 布线出问题——hold buf 塞满 channel，对 D/Z pin 设 don't touch

> 日期：2026-08-28  
> 来源：实操踩坑记录  
> 阶段：Route（channel congestion / hold 修复放置）

---

## 问题

做完 Routing 后发现：设计中**两个 memory 之间的 channel，routing 存在问题**。

分析发现：**插在 channel 里的 hold buf 比较多**——hold 修复的 buffer 全被塞进了这条 channel，把本就狭窄的 channel 布线资源吃光。

---

## 现象与根因

| 层级 | 内容 |
|------|------|
| 表象 | 两个 memory 之间 channel 的布线出问题（routing 违例 / congestion） |
| 直接原因 | **插在 channel 里的 hold buf 比较多**，buf 本身 + 各自绕线挤满 channel |
| 深层根因（补充理解） | hold buffer 修的是落在 memory 数据脚上的短路径，优化器倾向**插在 sink 附近**；memory 之间的 channel 恰好是 sink 身边的空地 → hold buf 扎堆落进 channel |

---

## 解决：对 memory 的 D pin / Z pin 设 don't touch

**做法：对 memory 的 `D` pin 和 `Z` pin 设置 don't touch**——优化器不许动这两个 pin 所连的 net → hold buffer 插不进 channel → hold（buf）不放在 channel 里。

| 步骤 | 动作 | 目的 |
|------|------|------|
| ① 定位 | Routing 后查 channel 区域违例（Violation Browser），确认 channel 里 hold buf 密集 | 分清是「资源被吃」还是「本身不够」 |
| ② 设 dont_touch | 对 memory 的 `D` pin（数据入）与 `Z` pin（输出）设 don't touch（典型写法 `setAttribute … -dont_touch true`；pin / net 对象的语法以所用工具版本为准） | 把 sink 周边的 net 保护起来，hold 修复无从下脚 |
| ③ 重跑优化 / 布线 | hold 修复换地方：不在 channel 里插 buf | channel 资源腾出来，布线恢复 |
| ④ 复查 | ① channel routing 好转；② **hold 必须复查** | dont_touch 挡住的只是「在这里插 buf」这条修法，hold 的账没消，得确认它从别的出口修掉了（上游垫 / clock 侧） |

---

## 机理（补充理解）

```
修前：  reg ──…──┬─[hold buf]─┬─► memory/D        channel 里：
                 │  hold buf  │                    hold buf × N + 各自绕线
                 └────────────┘                    → 布线资源被吃光

修后：  reg ──[hold buf 在上游/别处]──────► memory/D   D/Z pin 设 dont_touch
                                                    → channel 里插不进 buf
```

- **为什么 hold buf 爱进 channel**：hold 修的是 reg2mem 短路径，buffer 插在靠近 sink 的 net 上最直接；memory 间 channel = sink 旁的空地，于是全落这；
- **dont_touch 起的作用**：给优化器划「不许动」区——这片 pin/net 上的 cell / 连线不被增删，hold 修复只能换路；
- 与时钟树的 `set_clock_tree_exceptions -dont_touch_pin` 是**同族手法**：一个护时钟结构不被插 buf，一个护 memory 数据脚周边不被塞 hold buf。

---

## 经验总结

| 要点 | 内容 |
|------|------|
| 现象 | 两个 memory 之间 channel 布线出问题 |
| 根因 | **hold buf 扎堆插进 channel**（sink 旁空地成了 hold 修复的落脚点） |
| 修复 | 对 memory **D / Z pin 设 don't touch**，把 hold buf 挡出 channel |
| 复查 | channel 布线好转的同时，**hold 要找新出口**——若仍违例，上游垫延迟或走 clock ECO |

一句话：

> **channel 布线出问题，先看里面被塞了什么——hold buf 扎堆就把 memory D/Z pin 设 dont_touch 挡出去；但 dont_touch 只是「堵」，hold 的账还在，复查时给它找新出口。**

---

## 相关笔记

- [memory 周围 hold buf 插太多 → clock ECO 做短树](./cts-memory-holdbuf-clock-eco.md) —— 同样「hold buf 扎堆」的另一解法：把树做短让 hold 自愈（姊妹篇）
- [Routing DRC 按数量分级处理](../吾爱ic知识笔记/routing/routing-drc-count-strategy.md) —— 「违例集中在 channel」属于局部档
- [hold buf 插多了会影响 routing 吗](../吾爱ic知识笔记/routing/hold-buf-impact-on-routing.md) —— 本坑的共性机理篇：hold buf 多 → 吃布线资源 → congestion/DRC
- [Powerplan：channel 中 VSS 大量 violation](./powerplan-channel-vss-via.md) —— 同为 memory 间 channel 的坑（PG 打孔被挡）
- [PostCTS 脚本（命令集合）](../命令集合/postcts-command.md) —— hold 修复策略（`-holdFixingCells` / `-holdSlackFixingThreshold`）的来处
- [`ecoRoute` 做什么](../吾爱ic知识笔记/2026_08_08/ecoRoute-what-and-why-after-violation.md) —— 改完后增量重布、复查 DRC 的闭环
