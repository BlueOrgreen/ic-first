# Routing 后 DRC 爆出 5 万多条——大多是假的：PG 逻辑连接没做；真违例只有 2 条 via1 间距

> 日期：2026-08-28  
> 来源：实操踩坑记录  
> 阶段：Route（DRC 检查 / ECO 修复）

---

## 问题

做完 Routing 后检查 DRC，出现 **50000 多个** DRC violation。

---

## 排查：数量级先判真假

| 步骤 | 判断 | 依据 |
|------|------|------|
| ① 数量异常巨大 | **先怀疑是"假"的** | 真实几何违例要挤爆到 5 万条，布线器不至于烂成这样；数量离谱先查**检查口径**，不是查版图 |
| ② 第一嫌疑：PG 逻辑连接 | **globalNetConnect 没做** | PG 没做逻辑绑定 → 每个 cell 的 PG pin / rail 在工具眼里都"没连上" → 海量违例 |
| ③ 补做后复查 | 假违例消失 | 真正的几何违例只剩 **2 条**：两个 via1 靠太近 |

对照 [Routing DRC 按数量分级处理](../吾爱ic知识笔记/routing/routing-drc-count-strategy.md)：5 万条落在"成千上万"档，但这一档的**前置动作是先判真假**——本例就是"假"的代表。

---

## 真违例的修复：挪 std cell + ecoRoute

| 项 | 内容 |
|------|------|
| 现象 | 2 个 **via1 靠太近**（via 间距小于最小间距规则） |
| 修复 | **挪动旁边的 std cell** → **ecoRoute** 增量重布 → 复查 |
| 为什么有效（补充理解） | via 落点跟随 pin 位置与走线通道；把 cell 挪开一点，pin 和通道错开，router 重新落 via 时自然拉开间距 |

```
挪 std cell（pin / 走线通道错开，注意 legalize 落位）
   ↓
ecoRoute（受影响 net 增量重布，via 重新落位）
   ↓
verify_drc 复查 → 收敛
```

---

## 机理（补充理解）：为什么"假 DRC"能伪装成 5 万条

- DRC 报告爆量 ≠ 有 5 万个真实的几何错误。**逻辑连接**（`globalNetConnect` 把 VDD/VSS 绑到 PG net 与 pin）没做时，verify 类检查按"未连接"口径报违例——每个 std cell 的 PG pin 都中招，量级直接上万；
- 这与 [排查记录 · VDD open 漏做 globalNetConnect](../吾爱ic知识笔记/排查记录/powerplan-vdd-open-missed-globalnetconnect.md) **同根因**：一个在 powerplan 阶段被 `verifyConnectivity` 抓到，一个拖到 route 后被 DRC 报告放大成 5 万条；
- 教训：**"数量级判断"要双向用**——几条是局部问题手工修；几万条不是"回 floorplan"就是"查口径"。先花十分钟判真假，再决定动不动大手术。

---

## 经验总结

| 要点 | 内容 |
|------|------|
| 现象 | Routing 后 DRC 报 5 万+ |
| 第一步 | **先判真假**：数量离谱 → 查检查口径，不查版图 |
| 根因 | **PG 逻辑连接没做（globalNetConnect）** → 假违例万级 |
| 真违例 | 2 条 via1 间距 → **挪 std cell + ecoRoute** 修复 |
| 复查 | 补做 globalNetConnect 后，DRC 数量应断崖式下降到真实值 |

一句话：

> **DRC 报几万条，先别慌着回 floorplan——十有八九是假的：查 PG 逻辑连接（globalNetConnect）做了没；假的处理完，剩下几条真的手工 ECO 就能收掉。**

---

## 相关笔记

- [Routing DRC 按数量分级处理](../吾爱ic知识笔记/routing/routing-drc-count-strategy.md) —— 分级表与"先判真假"前置步
- [排查记录 · VDD open：漏做 globalNetConnect](../吾爱ic知识笔记/排查记录/powerplan-vdd-open-missed-globalnetconnect.md) —— 同根因姊妹篇（powerplan 阶段版本）
- [verifyConnectivity 的 regular 与 special](../吾爱ic知识笔记/2026_08_20/verify-connectivity-regular-vs-special.md) —— PG（special）网络连接性检查口径
- [Powerplan 命令（命令集合）](../命令集合/powerplan-commnad.md) —— `globalNetConnect` 相关命令
- [`ecoRoute` 做什么](../吾爱ic知识笔记/2026_08_08/ecoRoute-what-and-why-after-violation.md) —— 挪 cell 后必跑的增量重布
- [Routing 后：channel 里 hold buf 塞太多](./routing-channel-holdbuf-dont-touch.md) —— 本目录另一次 route 后踩坑
