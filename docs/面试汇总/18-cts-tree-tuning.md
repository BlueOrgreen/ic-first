# 18 - CTS 的 tree 怎么调

> 面试向 · 实操方法论题 · 配合 [16 - Target Insertion Delay ≠ Max Transition](./16-cts-insertion-delay-vs-transition.md)、[13 - postCTS path qualify](./13-postcts-path-qualify.md) 阅读

[← 面试汇总目录](./README.md) | [上一篇：Placement 留余量给 CTS/Route](./17-placement-margin-for-cts-route.md) | [返回文档索引](../README.md)

---

## 原始问题

> cts 的 tree 怎么调？

---

## 一句话答案

**调树不是手画树：用树报告（structure / latency / skew）定位"深、歪、慢"哪一个在作怪 → 动 target（skew / latency / transition）、buffer 列表、exception（float / stop / exclude pin）、useful skew 这几族旋钮 → 重跑或局部 ECO → 拿 postCTS timing 对表——症状不同旋钮不同，不盲调。**

---

## 一、先看报告，别盲调

| 想知道 | 命令 | 看什么 |
|--------|------|--------|
| 树整体长什么样 | `report_ccopt_clock_tree_structure` | 深度、长枝、buffer 级数 |
| 树多深 | `report_clock_timing -type latency` | 各 sink 的 insertion delay |
| 树多平 | `report_clock_timing -type skew` | skew group 内 skew |
| timing 后果 | `timeDesign -postCTS`（+ `-hold`） | setup / hold 是不是被树拖垮 |

---

## 二、手里的旋钮就这几类

| 类别 | 旋钮 | 管什么 |
|------|------|--------|
| **目标类** | target skew / target insertion delay（latency）/ max transition | 树要多平、多深、边沿多好——`set_ccopt_property` 一族设（属性名以版本手册为准） |
| **资源类** | clock buffer / inverter cell 列表 | 用哪几种 cell 建树：列表给得对，树深和 transition 才均衡 |
| **结构干预** | `set_clock_tree_exceptions`：float pin / stop pin / exclude pin | 手工改特定分支的语义 |
| **划分类** | skew group 的划分 | 谁和谁必须平衡——划分变了，平衡目标就变了 |
| **策略类** | useful skew 开关 | 允许工具故意做不平衡，用 skew 换 timing |

**float / stop / exclude 三兄弟**（macro 设计必用）：

- **stop pin**：树到这个点为止——**memory 内部自带时钟树**时，macro 的 CK pin 设 stop，外层树不往里建，latency 交还给内部树；
- **float pin**：告诉工具"这个 pin 底下还有一段我不知道的延迟，先按估计值摆着"——macro 原厂给了内部 latency 时用它对表；
- **exclude pin**：这个 sink 不参与平衡（比如不用它的 test pin）。

---

## 三、按症状开方

| 症状 | 根因 | 调法 |
|------|------|------|
| memory 周围 latency 大、skew 大、hold 崩 | sink 离根远，树被拉长 | 不重跑 CTS：看 latency 定位长枝 → clock ECO 跳级挂树把树做短；重跑的话缩 target latency / 换更强 buffer |
| insertion delay 和 placement 假设对不上 | preCTS 估计的 latency 与实际树深脱节 | 调 target insertion delay 对齐估计值 |
| transition 差（DRV 报 slew） | buffer 太弱 / 级数太疏 | 换 buffer 列表、收紧 max transition |
| 树太费（buffer 多、拥塞、功耗大） | 目标过严（skew 追太平） | 适度放松 target skew——树是拿功耗和面积换平衡的 |
| 个别 sink 掉队拖 skew | 离群负载 | 该分支加强 / exception 处理 |

---

## 四、复查闭环

调完 `ccopt_design`（或局部 ECO）→ `timeDesign -postCTS` 对比 WNS / TNS 和 hold → 树报告对比 latency / skew 分布 → 满意才进 route。**树的问题尽量在 CTS 内解决**，route 之后手里就只剩细粒度 ECO 了。

---

## 一句话版

> 调树 = 报告找症状 → target / buffer / exception / useful skew 旋钮 → 对表复查；症状不同，旋钮不同，不盲调。

---

## 相关笔记

- [16 - Target Insertion Delay ≠ Max Transition](./16-cts-insertion-delay-vs-transition.md) —— 调树前先分清的量
- [13 - postCTS path qualify](./13-postcts-path-qualify.md) —— 调完怎么判 path 真假问题
- [踩坑 · CTS 后 memory 周围 hold buf 插太多](../踩坑记录/cts-memory-holdbuf-clock-eco.md) —— 症状开方第一行的实战案例
- [report_ccopt_clock_tree_structure](../命令集合/report-ccopt-clock-tree-structure.md) / [report_clock_timing -type latency](../命令集合/report-clock-timing-latency.md)
- [CTS 概念串讲](../吾爱ic知识笔记/cts/basic.md) / [后端做 CTS 时会做哪些事情](../吾爱ic知识笔记/cts/cts-task.md)
