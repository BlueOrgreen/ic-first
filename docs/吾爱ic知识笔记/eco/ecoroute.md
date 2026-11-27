# ecoRoute 是什么、做了什么

> 日期：2026-09-06  
> 来源：学习问答整理  
> 阶段：ECO / Route（改完网表或版图之后）  
> 工具：Cadence Innovus（亦常见 `route_eco` 同类说法）

同主题更早一篇（含「为何修完 violation 还要再敲」）：  
[2026_08_08 · ecoRoute 做什么？](../2026_08_08/ecoRoute-what-and-why-after-violation.md)

---

## 一句话

**`ecoRoute` = 增量布线（ECO Route）**：只对 ECO/改动影响到的 net **局部重布金属和 via**，尽量不动芯片上其它已布好的线。  
逻辑/摆放改完了，金属还要跟着更新——`ecoRoute` 就是把 ECO **真正落到布线上**。

---

## 做了什么

| 点 | 说明 |
|----|------|
| **何时用** | 插 buffer、改连线、source PT `write_changes`、`ecoDesign`、Interactive ECO、手改之后 |
| **干什么** | 按**新连接**补/改金属与 via；清因改动产生的 open、局部 DRC |
| **和全芯片 Route** | **不全盘重布**；只碰受影响区域 → 省时间、少扰动已签好的线 |

### 典型顺序

```
改网表 / 插 cell / 手改连线（或 source change_*.tcl）
        ↓
refinePlace / legalize（新 cell 合法落位）
        ↓
ecoRoute（受影响 net 增量绕线）
        ↓
再查 DRC / timing / antenna
```

和 DMSA 落地的关系见：[DMSA 与 ECO 四步](./dmsa-eco-flow.md)

```
PT DMSA：fix_eco_* → write_changes → change_*.tcl
        ↓
Innovus：source ECO → refinePlace → ecoRoute
        ↓
再抽 SPEF → 回 PT 验证
```

---

## 为什么改完还要敲

**修违例 / 改 netlist ≠ 布线已经更新完。**

| 你做了什么 | 版图上实际 |
|------------|------------|
| 插 BUF、换 cell、改连线 | 逻辑变了；旧金属可能 open、短接、或根本没接到新 pin |
| **不跑 `ecoRoute`** | 受影响 net 可能仍缺合法绕线 → 再 `verify_drc` 又冒违例 |

所以习惯是：**改完 → ecoRoute → 再 verify**。

---

## 和相关命令

| 命令 / 动作 | 角色 |
|-------------|------|
| `ecoDesign` / Interactive ECO / `source change_*.tcl` | 改逻辑或插/换 cell |
| `refinePlace` / legalize | 新 cell 合法落位 |
| **`ecoRoute`** | 受影响 net **增量绕线** |
| Search & Repair / `route_opt` | Route 后局部清 DRC（场景不同） |
| `verify_drc` | 验收几何 |

---

## 面试速答

**Q：ecoRoute 是什么？**  
> ECO 后的增量布线，只重布受影响 net 的金属/via。

**Q：和 detail route 区别？**  
> 全芯片 Route 铺全新信号线；ecoRoute 只修 ECO 动过的那一小片。

---

## 相关笔记

- [DMSA 与 ECO：`run_dmsa.tcl`](./dmsa-eco-flow.md)
- [ecoRoute 详解（含为何每次修完要敲）](../2026_08_08/ecoRoute-what-and-why-after-violation.md)
- [Interactive ECO 解 Fanout](../2026_08_08/interactive-eco-fix-fanout.md)
- [Course：Timing ECO / ecoRoute](../2026_08_08/course.md)
- [Placement：`refinePlace` / `checkPlace`](../../命令集合/placement-command.md)
