# Case：Hold 大 → DMSA 插 Buf 堵 Memory → 做短 Capture 树（回 CTS / Clock ECO）

> 日期：2026-09-13  
> 来源：学习实操整理（钉钉文档 · clock eco）  
> 阶段：Signoff / DMSA ECO → CTS 或 Clock ECO  
> 设计：`cortexa7core`（Memory：`u_ca7caches_tlb_rams/u_ddata_bank6`）

---

## 问题 / 现象

1. **Hold violation 比较大**  
2. 先用 **DMSA** 插 hold buffer 修 hold  
3. 插完后发现 **Memory 附近绕线变差**（channel 被 buf 吃满 → congestion / 布线困难）  
4. 改策略：少硬插 buf，改为把该 Memory 的 **capture clock tree 做短**

---

## 一句话

> 大 hold 别只靠 DMSA 狂插 buf（尤其 Memory 旁）；优先 **做短 capture 树**——可 **回 CTS**，也可在当前数据上做 **Clock ECO**（disconnect 旧枝 + connect 到更前级 inv）。

---

## 演进路径

```
Hold 大
  → ① DMSA 插 buf
  → Memory 附近绕线恶化（buf 扎堆）
  → ② 做短 Memory clock tree
        ├─ 第一版：返回 CTS 阶段做短
        └─ 第二版：当前数据上 Clock ECO 做短（不必回 CTS）
```

| 阶段 | 做法 | 结果 / 代价 |
|------|------|-------------|
| DMSA 插 buf | `fix_eco_timing -type hold` 一类 | hold 可能好转，但 **Memory 旁绕线变差** |
| 回 CTS 做短 | 重长/收短到该 sink 的树 | 治本、扰动大 |
| **Clock ECO 做短** | 改挂接：摘掉深枝、挂到更前级 inv | **定点**、可留在当前库上做 |

与踩坑同机理：做短 capture → `T_capture`↓ → hold 余量↑ → 少插 hold buf。见 [踩坑 · memory hold buf / clock ECO](../../踩坑记录/cts-memory-holdbuf-clock-eco.md)、[hold_opt · Thold case](../hold_opt/case-memory-thold-large-shorten-clock.md)。

---

## 做短方式：Clock ECO（钉钉文档 · clock eco）

目标 Memory 时钟脚：

`u_ca7caches_tlb_rams/u_ddata_bank6/CLK`

### 步骤 1：Disconnect（从旧枝摘下）

把 Memory `CLK` 与旧时钟网 **`CTS_20`** 断开。

| 项 | 内容 |
|----|------|
| 对象 | `u_ca7caches_tlb_rams/u_ddata_bank6/CLK` **&** `u_ca7caches_tlb_rams/CTS_20` |
| 动作 | **disconnect** |
| 脚本位置 | `/home_new/top_data/scripts/utility.tcl`（口述对应 **attachTerm** 相关接口，**以该 tcl 内实际 proc 名为准**） |

### 步骤 2：Connect（挂到更前级 inv）

把同一 `CLK` 接到更前的时钟 inverter 输出，从而 **树变短**：

| 项 | 内容 |
|----|------|
| From → To | `u_ddata_bank6/CLK` → `u_ca7caches_tlb_rams/CTS_cfo_inv_01992/Z` |
| 动作 | **connect** |
| 脚本位置 | 同上 `utility.tcl`（口述对应 **detackTerm** / 常见拼写 **detachTerm**，**以实际 proc 名为准**） |

示意：

```
修前：  … → CTS_20 ──────────────► u_ddata_bank6/CLK   （枝深，latency 大）

修后：  … → CTS_cfo_inv_01992/Z ─► u_ddata_bank6/CLK   （挂前级，树短）
              （已与 CTS_20 disconnect）
```

### 操作注意

1. 先 **disconnect** 旧连接，再 **connect** 新驱动，避免双驱动 / floating。  
2. 改完：`refinePlace`（如需）→ **`ecoRoute`** 落地 clock net → 复查该 Memory 相关 **hold + setup**（reg2mem / mem2reg）。  
3. 目标 inv（本例 `CTS_cfo_inv_01992`）需由 `report_clock_timing -to …/CLK -type latency -verbose` 等选定，确认做短量够、且不伤其它 sink。

---

## 两种「做短」怎么选

| | 回 CTS | 当前数据 Clock ECO |
|--|--------|-------------------|
| 时机 | 愿意重跑时钟段 | 已进 ECO / 签核附近，不想回 CTS |
| 范围 | 可顺带收多处 | **单点** Memory（本例 `u_ddata_bank6`） |
| 手段 | 重长树 / insertion / balance | `utility.tcl` disconnect + connect |
| 本项目 | **第一版** | **第二版**（推荐在数据已定后） |

---

## 面试口述（约 30 秒）

> Hold 很大时先走 DMSA 插 buf，但 Memory 旁边插多了绕线立刻变差。后来改成做短 Memory 的 capture 树：一版是回 CTS，二版是在当前库上 Clock ECO——先把 `u_ddata_bank6/CLK` 从 `CTS_20` disconnect，再 connect 到更前的 `CTS_cfo_inv_01992/Z`，脚本在 `utility.tcl`。树短了 hold 好转，也不用在 channel 里堆那么多 hold buf。

---

## 相关文档

- [踩坑：memory 旁 hold buf / clock ECO](../../踩坑记录/cts-memory-holdbuf-clock-eco.md)
- [hold_opt：Thold 大 · ECO 做短不必回 CTS](../hold_opt/case-memory-thold-large-shorten-clock.md)
- [修 Hold 方法总览](../hold_opt/fix-hold-violation.md)
- [DMSA ECO 流程](../eco/dmsa-eco-flow.md)
- [PT 命令 · report_timing hold / insert_buffer](./pt-command.md)
- [ecoRoute](../eco/ecoroute.md)
