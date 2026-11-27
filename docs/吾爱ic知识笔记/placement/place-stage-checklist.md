# Place 阶段要注意什么

> 日期：2026-09-10  
> 来源：学习问答整理  
> 阶段：Placement / PreCTS

---

## 问题

Place 阶段要注意什么？

---

## 一句话

> Place 阶段把 std cell 摆进 core；**盯 setup / DRV + congestion / density**，时钟仍是 ideal，**不以版图 DRC、不以 hold 为主验收**。

---

## 前置要齐

Floorplan（macro/IO/halo）+ Powerplan（PG）已定；Place 主要动 **std cell**，别指望靠 place 大改 macro。

---

## 摆的时候要注意什么

| 类别 | 注意点 |
|------|--------|
| **PlaceMode** | scan 是否 ignore、`congEffort`、uniform density、legalize gap（详解见 [PlaceMode 四旋钮](./place-mode-detail.md)） |
| **Path group** | `reg2reg` 等优先级；IO 相关组可降权 |
| **物理约束** | row/site、blockage/halo、Region/Fence，别把热点塞爆 |
| **留余量** | density 别顶满，给 CTS buffer / route / ECO 留空 |
| **合法化** | `place_opt_design` 后可再 `checkPlace` / `refinePlace` |

核心命令：`place_opt_design`（粗摆+细化+timing/拥塞/DRV 优化）。

---

## 跑完必看（验收）

| 维度 | 看什么 | 经验 |
|------|--------|------|
| **Setup** | WNS / TNS / path group | PreCTS 常看 ideal clock；WNS 大致在 −100ps 内可商量 |
| **DRV** | max_tran / max_cap / max_fanout | 先 `optDesign -preCTS -drv` 再抠时序 |
| **Congestion** | overflow H/V、hotspot map | **overflow ≲ 1%** 多半还能收敛（如 28nm 口径） |
| **Density** | 总 density + density map | 避免大片红（过密）→ 后面难插 buf、易堵 |

**本阶段通常不主看：** 金属 DRC（Route/Calibre）、完整 hold（CTS 后）。

---

## 常见坑

| 坑 | 后果 |
|----|------|
| 只看 WNS、不理 overflow | Route 爆、detour 反噬 timing |
| 局部过密 / macro 夹缝塞满 | congestion hotspot、hold buf 难落 |
| DRV（尤其 fanout/tran）烂 | 假 setup、后面越修越绕 |
| Tie / floating 没查 | 常量脚、悬空输入漏网 |
| 余量太紧 | CTS 一插 clock buf，拥塞/setup 一起垮 |

---

## 实操顺序（简）

```
setPlaceMode / path group / OCV
        ↓
place_opt_design
        ↓
timeDesign -preCTS（setup + DRV）
reportCongestion / density
        ↓（需要）
optDesign -preCTS -drv → optDesign -preCTS
checkPlace → addTieHiLo → save placement
```

---

## 面试速答

**Q：Place 阶段要注意什么？**  
> 在 core 里按时序+物理约束摆 std cell。验收看 **setup、DRV、congestion、density**；overflow 尽量 ≤1%；不主看 DRC/hold。为 CTS/Route 留密度与通道余量。

---

## 相关文档

- [PlaceMode 详解：Scan / congEffort / Density / Gap](./place-mode-detail.md)（PlaceMode 深挖）
- [`place_opt_design` 做了哪些事情](./place-opt-design.md)
- [Placement：做什么、看什么](./placement-timing-physical-checks.md)
- [Placement 任务](./placement-task.md)
- [Placement 脚本](../../命令集合/placement-command.md)
- [`setPlaceMode`](../../命令集合/setplacemode.md)
- [Congestion：何时看](../../面试汇总/10-congestion-when-to-check.md)
