# `place_opt_design` 做了哪些事情

> 日期：2026-09-08  
> 来源：学习问答整理  
> 阶段：Placement

---

## 问题

`place_opt_design` 这个脚本做了哪些事情？

---

## 一句话

> `place_opt_design` 是 Innovus 的 **Placement + Opt 一体命令**：把 std cell 摆进 core，并边摆边做 timing / congestion / DRV / area / power 等优化（理想时钟下的 preCTS 优化）。  
> 它不是整份 Tcl 脚本名，而是 `04_placeopt.tcl` 里真正干活的那一步；前面的 `setPlaceMode` / path group / OCV 是给它的输入。

---

## 内部大致在干什么

```
粗摆（coarse / global place）
        ↓
细化 + 合法化（refine / legalize 到 row/site）
        ↓
优化循环（可多次迭代）
  · timing：缩短关键路径、sizing / 插 buffer
  · congestion：结合 eGR，拉开热点、改善可布性
  · DRV：max_tran / max_cap / max_fanout 等
  · area / power：在约束内控制面积与功耗（视 mode）
        ↓
结束 → 常打出 optDesign Final Summary
```

| 事情 | 说明 |
|------|------|
| **摆 std cell** | 把可移动标准单元落到 core 的 row/site |
| **合法化** | 对齐 site、消重叠（内部一般已做；之后仍可再 `checkPlace`） |
| **Timing 优化** | setup 向：靠近关键逻辑、换驱动、插 buffer 等 |
| **Congestion 感知** | 用 early global route 估拥塞，努力降 overflow |
| **DRV 修复** | 修 transition / cap / fanout 等设计规则违例 |
| **面积 / 功耗** | 在 opt mode 允许范围内兼顾 |

课件说法：一个命令 ≈ coarse + refine placement，再加 timing / congestion / DRV / area / power 优化。

---

## 和前后步骤的分工

| 步骤 | 谁做 | 干什么 |
|------|------|--------|
| `setPlaceMode` / `setOptMode` / path group | **你写的脚本** | 告诉它怎么摆、优先修哪组 path |
| **`place_opt_design`** | **工具** | 真正摆 + 优化 |
| `addTieHiLo` / `timeDesign -preCTS` | 脚本后续 | Tie、出报告验收 |
| `optDesign -preCTS`（脚本里常注释） | 可选再 opt | place_opt 后再抠一轮 |

`place_opt_design` **不做**：Floorplan/Macro、Powerplan、CTS、真实金属 Route。时钟仍是 **ideal clock** 视角。

---

## 跑完通常看什么

`optDesign Final Summary` / 后续 `timeDesign -preCTS`：

- Setup：**WNS / TNS / Violating Paths**（常按 path group）
- **DRV**（tran / cap / fanout…）
- **Density**、**Routing Overflow**（H/V）

---

## 面试速答

**Q：`place_opt_design` 做了什么？**  
> Placement 阶段核心：自动摆 std cell，并做 timing、拥塞、DRV、面积功耗等优化；受 `setPlaceMode`/`setOptMode`/path group 控制；之后再 Tie、`timeDesign -preCTS` 验收。

---

## 相关文档

- [Placement 任务](./placement-task.md)
- [Place 阶段要注意什么](./place-stage-checklist.md)
- [Placement 脚本 `04_placeopt.tcl`](../../命令集合/placement-command.md)
- [`setPlaceMode`](../../命令集合/setplacemode.md)
- [40 天路线图 · place_opt_design](../40-day-innovus-backend-roadmap.md)
- [Placement 看 Timing / Physical](./placement-timing-physical-checks.md)
