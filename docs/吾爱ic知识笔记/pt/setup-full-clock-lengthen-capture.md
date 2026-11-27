# Setup Slack 为负：`full_clock` 打开 Path，判断能否动 Clock Tree

> 日期：2026-09-13  
> 来源：学习问答整理 + 截图命令  
> 工具：Synopsys PrimeTime（`pt_shell`）  
> 阶段：STA / Clock ECO（setup）

相关：**做短 launch** 见 [方案 2：缩短 Launch Clock](./setup-shorten-launch-clock.md)；本篇补 **做长 capture** 与打开报告的脚本口径。

---

## 问题

Setup slack 为负时，在 PT 里如何打开整条 path（含完整时钟树），分析能否做短 / 做长 tree？  
若 capture 端 B 有 setup 问题，能否把到 B 的 capture path **做长**？要注意什么？

---

## 一句话

> Setup 违例先 `report_timing -to <endpoint> -path_type full_clock -nets` 落盘，再 `sh gvim … &` 看 **launch / capture 时钟树**。对 capture 端 B：可 **做长到 B 的 capture tree**（采得更晚 → required↑ → setup 松），但必须确认 **B 当下一拍 launch** 时，打到下一级的 setup 仍有余量。

---

## 1. 打开 Path 的脚本（setup slack &lt; 0）

本例 endpoint：`u_ca7caches_tlb_rams/u_tlb_bank10/A[6]`（reg2mem，setup 违例）。

![report_timing full_clock 写 rpt2](./images/pt-report-timing-full-clock-rpt2.png)

```tcl
pt_shell> report_timing -to u_ca7caches_tlb_rams/u_tlb_bank10/A[6] \
    -path_type full_clock -nets > rpt2

pt_shell> sh gvim rpt2 &
```

![sh gvim rpt2 后台打开](./images/pt-sh-gvim-rpt2.png)

| 部分 | 含义 |
|------|------|
| `-to …/A[6]` | 只报结束于该脚的 path |
| **`-path_type full_clock`** | 展开 **完整 launch / capture 时钟路径**（便于判断树能否做短/做长） |
| `-nets` | 路径上带出 net 名 |
| `> rpt2` | 报告落盘 |
| `sh gvim rpt2 &` | 在 pt_shell 里后台开 gvim 看报告（`&` 不堵终端） |

**用途：** 针对 **setup slack 为负** 的 path，打开报告后分析 **clock tree 是否值得 ECO（做短 launch / 做长 capture）**。

也可对照 hold：`report_timing -to xxx/D -delay_type min`（见 [pt-command](./pt-command.md)）。

---

## 2. 记号：A = Launch，B = Capture

```mermaid
flowchart LR
  subgraph clk [Clock]
    SRC[Clock root]
  end
  SRC --> LA[Launch clock path]
  SRC --> CA[Capture clock path]
  LA --> A["A · Launch FF"]
  A --> DATA[Data path]
  DATA --> B["B · Capture FF / Macro"]
  CA --> B
```

| 角色 | 含义 |
|------|------|
| **A** | Launch 寄存器（发数） |
| **B** | Capture 寄存器 / Memory 脚（收数） |
| Launch clock path | 时钟到 A 的 CP |
| Capture clock path | 时钟到 B 的 CLK/CP |
| Data path | A/Q → 组合 → B/D（或 Macro 数据脚） |

Setup 直觉：

```
Slack_setup ≈ (T_capture + T_period − T_setup − …) − (T_launch + T_cq + T_data)
```

| 想修 setup | 时钟侧常见手段 |
|------------|----------------|
| Arrival↓ | **做短 launch**（A 更早发）→ [方案 2](./setup-shorten-launch-clock.md) |
| Required↑ | **做长 capture**（B 更晚采）→ 本篇 §3 |

---

## 3. B 有 Setup 问题：可否做长 Capture Path？

### 结论（你的口径）

> 若 **B 有 setup 问题**，可以把 **到 B 的 capture path 做长**（capture latency↑ → 采得更晚 → 本 path setup 变好）。  
> **但要考虑：B 作为 launch** 发到下一级时，下一级的 setup **压迫是否还有余量**。

### 为什么做长 capture 能救本 path

```
到 B 的 capture tree 做长
        ↓
T_capture ↑ → B 更晚被时钟打到
        ↓
Required Time ↑ → Slack_setup ↑（本 path A→B 变好）
```

```text
        Clock root
             │
     ┌───────┴───────┐
     │               │
  launch 树        capture 树
     │               │
     A ── data ──►   B
                     ↑
              做长这一段（本 path 利 setup）
```

### 必须先查的副作用：B 当下一级的 Launch

同一颗 B 的时钟变晚后：

| B 的角色 | 对本 path A→B | 对下一拍 B→C |
|----------|---------------|--------------|
| **Capture**（收 A 的数） | setup **变好** | — |
| **Launch**（发给 C） | — | B 更晚发数 → C 的 setup **变紧 / 可能违例** |

所以做长到 B 的树之前：

```tcl
# 看 B 发出去的关键 path（B 当 launch）是否还有 setup 余量
report_timing -from <B>/Q   -delay_type max   ;# 或 -from <B> 按库 pin
# 或直接盯下一级 endpoint
report_timing -through <B>/Q -delay_type max
```

| 检查结果 | 可否做长 capture→B |
|----------|-------------------|
| B→下一级 setup **余量够**（能吃掉你打算加长的 Δ） | **可以**做长 |
| B→下一级已经紧 / 违例 | **不能盲目做长**，改做短 launch、改 data，或只做有限 useful skew |

口诀：**松本拍 capture，别把下一拍 launch 逼死。**

---

## 4. 和「做短 Launch」对照

| 手段 | 动谁 | 本 path A→B | 主要副作用要查 |
|------|------|-------------|----------------|
| **做短 launch（A）** | 到 A 的树变短 | setup↑ | A 当 **capture** 的 path 是否还有 margin |
| **做长 capture（B）** | 到 B 的树变长 | setup↑ | B 当 **launch** 打到下一级是否还有 margin |

打开 `full_clock` 报告就是为了看清这两段树，再决定 ECO 方向。

---

## 5. 实操顺序（建议）

```
setup slack < 0
  → report_timing -to <B 侧 endpoint> -path_type full_clock -nets > rpt2
  → sh gvim rpt2 &
  → 看 launch / capture latency、级数
  → 若动 capture（做长到 B）：
        先查 B 当 launch 的下一级 setup 余量
  → 若动 launch（做短到 A）：
        先查 A 当 capture 的 /D 余量（见方案 2）
  → Clock ECO / 回 CTS → ecoRoute → 复查 setup+hold
```

---

## 面试速答

**Q：Setup 违例在 PT 怎么打开 path 看能不能动时钟树？**  
> `report_timing -to <endpoint> -path_type full_clock -nets > rpt`，再 `sh gvim rpt &`，看 launch/capture 完整时钟路径。

**Q：Capture 端 B 有 setup，能做长到 B 的树吗？**  
> 能，采得更晚利于本 path setup；但要确认 B 作为 launch 到下一级的 setup 还有余量，否则只是把违例推到下一拍。

---

## 相关文档

- [缩短 Launch Clock 修 Setup（方案 2）](./setup-shorten-launch-clock.md)
- [PT 命令实录 · NDR / insert_buffer / hold](./pt-command.md)
- [Memory Hold · Clock ECO 做短 capture](./memory-hold-dmsa-clock-eco-shorten.md)（hold 侧做短 capture，方向与 setup 做长相反）
- [Useful Skew 利 Setup](../setup_opt/useful-skew-setup.md)
- [Clock Buffer 与 insertion_delay](../setup_opt/clock-buffer-insertion-delay.md)
