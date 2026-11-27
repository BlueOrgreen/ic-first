# ecoRoute 做什么？为什么每次解决完 violation 都要再敲？

> 日期：2026-08-10  
> 来源：学习问答整理  
> 阶段：Route / ECO / Chip Finish（修 DRC 后）

---

## 原话

> ecoRoute 做了什么，为什么每次解决完 violation 都要输入这个指令？

---

## 一句话

**`ecoRoute` = 增量布线（ECO Route）**：只对 ECO/改动影响到的 net **局部重布金属和 via**，尽量不动芯片上其它已布好的线。  
修完 violation 后再敲，是因为 **摆放/连线变了，金属必须跟着更新**，否则 open / 新 DRC 还会回来。

---

## ecoRoute 做什么

| 点 | 说明 |
|----|------|
| 何时用 | 插了 buffer、改了连线、PT ECO、`ecoDesign`、手改/Interactive ECO 之后 |
| 干什么 | 按新连接补金属/via，修因改动产生的 open、局部 DRC |
| 和全芯片 Route 区别 | **不全盘重布**；只碰受影响区域，省时间、少扰动 |

### 典型顺序

```
改 netlist / 插 cell / Interactive ECO / 手改连线
        ↓
refinePlace / legalize（新 cell 合法落位）
        ↓
ecoRoute（受影响 net 增量绕线）
        ↓
再查 DRC / timing / antenna
```

> **`ecoRoute` = ECO 后的「小范围重布线」，把改动真正落到金属上。**

---

## 为什么每解决完 violation 都要再敲一次

**修违例 ≠ 布线已经更新完。**

| 你做了什么 | 版图上实际发生的事 |
|------------|-------------------|
| 插 BUF、改连线、挪 cell、删/改一段线 | **逻辑/摆放变了**；原金属可能变成 open、short、间距违例，或根本没接到新 pin |
| 只在 Violation Browser 里「解决」表象 | 往往只是局部手改或 Search & Repair 清了一处 |
| **不跑 `ecoRoute`** | 受影响 net 可能仍缺合法绕线 → 下一次 `verify_drc` 又冒出新/残留违例 |

所以课件流程是：

```
改完 → ecoRoute → 再 verify_drc（或再看 Violation Browser）
```

每次改完都再跑，是因为 **每次改动都会破坏/改变那一片的布线**，必须增量重布才能把连接和 DRC 重新闭合。

---

## 什么时候可以少敲

| 情况 | 是否还要 ecoRoute |
|------|-------------------|
| Interactive ECO / 手改 / 插 cell 之后 | **要**，习惯上必跑再 verify |
| 已跑全局 Search & Repair / `route_opt`，且确认相关 net 已合法连通 | 有时可以少敲，仍建议再 verify 确认 |
| 只看报告、没改物理 | 不必 |

---

## 和相关命令的关系（速查）

| 命令 / 动作 | 角色 |
|-------------|------|
| `ecoDesign` / Interactive ECO | 改逻辑或插/换 cell |
| `refinePlace` / legalize | 新 cell 合法落位 |
| **`ecoRoute`** | 受影响 net **增量绕线** |
| Search & Repair | Route 后自动局部清 DRC |
| `verify_drc` | 验收几何是否干净 |

---

## 相关文档

- [Interactive ECO：加 Cell 解 Fanout](./interactive-eco-fix-fanout.md)
- [Violation Browser：NanoRoute / Verify / checkPlace DRC](./violation-browser-drc-types.md)
- [Violation Browser 看 DRC：优先看 Short](./violation-browser-priority-short.md)
- [Course 笔记 · 2026-08-08](./course.md)（Timing ECO / Func ECO 流程）
