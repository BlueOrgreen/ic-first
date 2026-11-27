# PrimeTime 任务：签核 STA 要什么、怎么查

> 日期：2026-09-14  
> 来源：学习整理  
> 阶段：StarRC 出 SPEF 之后 → PT Signoff  
> 更新：2026-09-22 · 补「跑 PT 需要哪些 input 文件」详解

---

## 一句话

**PT** 算 path delay，需要 **cell delay（PVT）+ net delay（SPEF）+ SDC**；脚本侧核心输入是 **netlist + SPEF**（再配 library / SDC 等）。做完要先在 **rpt** 确认反标与 `check_timing`，再看 setup / hold / DRV / noise / double switching / crosstalk。

```
netlist + .lib(PVT) + SPEF(RC) + SDC
        ↓
      PrimeTime
        ↓
   delay / slack / DRV / SI 报告
```

---

## 跑 PT 需要哪些 input 文件

### 一图总览：输入从哪来

```
DEF/GDS ──→ StarRC ──→ SPEF ──┐
                               ├──→ PrimeTime ──→ setup/hold/DRV 报告
网表 + SDC + .lib(PVT) ────────┘
```

### 核心四件套

| 文件 | 谁产生 | PT 拿它算什么 | 缺了会怎样 |
|------|--------|--------------|-----------|
| **网表** `.v` / `.db` | 综合或 P&R 导出 | 逻辑拓扑：有哪些 cell、谁连谁（枚举 timing path） | 不知道路径 |
| **SDC** | 前端/后端约束 | 时钟周期、IO delay、uncertainty、false path 等例外 | 不知道查多快、查哪些 |
| **.lib**（多套 PVT） | 库厂 / foundry | cell delay、FF setup/hold、slew 查表 | 不知道每个门多快 |
| **SPEF** | StarRC 提取 | net 的 R/C → **wire delay** + 真实 load | 线延迟全靠估，**不能 signoff** |

对应到 delay 的三个来源：

| 量 | 来源 | 作用 |
|----|------|------|
| **Cell delay** | Library（**PVT**：Process / Voltage / Temperature） | 单元本身延迟 |
| **Net delay** | StarRC 抽的 **SPEF**（RC） | 互连线延迟 |
| **约束** | **SDC** | 周期、IO、uncertainty、false path 等 |

记忆口径：**cell delay 靠 .lib，net delay 靠 SPEF，规则靠 SDC，路径靠 netlist**。

```
Arrival = T_clk_launch + CLK→Q + Σ(cell delay) + Σ(wire delay)
                                   ↑ .lib           ↑ SPEF
```

### 对应 pt_shell 实际命令

```tcl
# 1. 库
set link_path "* ss_v085c_125c.db IO_ss.db RAM_ss.db"   ;# 每个 corner 一套
# 2. 网表
read_verilog top_pnr.v          ;# 或 read_db（.db 网表更快）
link_design                     ;# 把 cell 实例链接到库
# 3. 约束
read_sdc top.sdc                ;# 或 source xxx.sdc
# 4. 寄生（signoff）
read_parasitics top.sspef       ;# 或 read_spef；merged/compressed 常用 sspef
```

### 多角（MMMC）时输入怎么膨胀

**SPEF 也分角**：StarRC 抽 **cmax**（大电容，伤 setup）与 **cmin**（小电容，伤 hold）两套。

| 场景 | .lib 套数 | SPEF 套数 |
|------|-----------|-----------|
| 只查 setup | ss 慢角 1 套 | cmax 1 套 |
| setup + hold | ss + ff 2 套 | cmax + cmin 2 套 |
| 多模式多角 | N × M 组合（library set × constraint mode） | 对应配 |

组合关系见下节 MMMC。

### 容易踩的坑

| 坑 | 说明 |
|----|------|
| **macro/IO 库漏读** | .lib 不只标准单元：memory、IO、PAD 每种都要有对应 corner 的库，否则 `link_design` 报 unresolved |
| **SPEF 与网表不匹配** | ECO/fill 后没重抽 → 反标报错（所以 rpt 里先看反标 0 error、pin-to-pin nets = 0，见下文） |
| **SDC 版本不对** | 用了实现阶段的 SDC，uncertainty / exception 与签核口径不一致（签核要换正式值，见 [面试 · uncertainty](../../面试汇总/12-clock-uncertainty-by-stage.md)） |
| **SDF 当输入** | SDF 是算好的 delay，给**仿真反标**用，signoff STA 不吃 |
| **GDS/LEF/DEF 喂 PT** | PT 不读版图；这些是 StarRC/Innovus 的输入，PT 只要它们提取出的 SPEF |

### 面试 30 秒版

> PT 签核 STA 四类输入：**netlist**（路径拓扑）、**SDC**（约束合同）、**.lib**（按 corner 选，管 cell delay）、**SPEF**（StarRC 提取，管 wire delay）；多模式下按 library set + RC corner + constraint mode 组成 analysis view。跑完先确认反标 0 error 和 check_timing 干净，再看 setup/hold/DRV。GDS/LEF 不进 PT，SDF 是给仿真的、不是给 STA 的。

---

## MMMC 关系（delay corner / analysis view）

```
library set（PVT） + RC corner  =  delay corner
delay corner + constraint mode（SDC）  =  analysis view
```

| 概念 | 组成 | 含义 |
|------|------|------|
| **Library set** | 一套 .lib（对应某 PVT） | 定 cell delay 角 |
| **RC corner** | 某套 SPEF / 抽取角（如 BC、WC） | 定 net delay 角 |
| **Delay corner** | library set + RC corner | 「这一套」单元+互连 delay |
| **Constraint mode** | 一套 SDC | 功能/模式约束 |
| **Analysis view** | delay corner + constraint mode | PT 实际分析的一个 scenario / view |

签核按各 **analysis view** 分别看 setup / hold 等。

---

## 做完 PT：在 `rpt` 目录检查什么

顺序建议：

```
1. 反标（annotation）
2. check_timing.report
3. setup / hold / DRV
4. noise / double switching / crosstalk
```

### 1. 反标（必须先过）

| 检查项 | 期望 |
|--------|------|
| **Error** | **0 error** |
| **Pin to pin nets** | **为 0**（未反标到 pin-to-pin 的 net 数为 0） |

反标不过 → SPEF / netlist 对应关系有问题，后面 slack 不可信。

### 2. `check_timing.report`

看约束完整性：缺 clock、未约束 IO、loop、无输入驱动等（以报告项为准）。有明显问题先清约束，再盯 violation。

### 3. 时序与电气

| 项 | 看什么 |
|----|--------|
| **Setup** | max delay / 建立时间 |
| **Hold** | min delay / 保持时间 |
| **DRV** | **max transition**、**max capacitance** 等 |
| **Noise** | 噪声对电平的影响 |
| **Double switching** | 多次翻转（见下） |
| **Crosstalk** | 耦合导致的 delta delay / glitch |

---

## SI 相关：noise / crosstalk / double switching

### Noise（必须修）

- **Noise 会影响电平**，进而影响 **逻辑功能**
- 结论：**必须修**，不能当「只差一点 timing」放过

### Crosstalk

- 来自互连线的 **耦合电容**
- 后果常见两类：
  - **Delta delay**：受害线 delay 被推大/推小 → 影响 setup/hold
  - **Glitch**：耦合毛刺 → 可能误触发 / 与 noise 相关

### Double switching

- 常出现在 **clock** 上
- 一般用 **clock inv** 做时钟缓冲时，**通常不会导致**这类问题（lab/项目口径）

---

## 在流程中的位置

```
StarRC：SPEF + shorts.all / open.all clean
        ↓
PT：netlist + SPEF + lib(PVT) + SDC
        ↓
rpt：反标 0 error、Pin to pin nets = 0
        ↓
check_timing.report
        ↓
setup / hold / DRV（max tran / max cap）
        ↓
noise（必须修）/ double switching / crosstalk
```

---

## 一句话（可背）

> **PT = cell delay(PVT) + net delay(SPEF) + SDC；library set + RC corner = delay corner，再加 constraint mode = analysis view。rpt 先过反标与 check_timing，再看 setup/hold/DRV/noise/double switching/crosstalk；noise 影响逻辑必须修。**

---

## 相关笔记

- [PT 命令与 NDR 排查](./pt-command.md)
- [DMSA 修什么](./dmsa-what-it-fixes.md)
- [缩短 Launch Clock 修 Setup](./setup-shorten-launch-clock.md)
- [Setup · full_clock 与做长 Capture](./setup-full-clock-lengthen-capture.md)
- [Memory Hold · DMSA 后 Clock ECO](./memory-hold-dmsa-clock-eco-shorten.md)
- [StarRC 任务（SPEF 来源）](../starrc/starrc-task.md)
- [21 - STA 输入文件（主线系统版）](../../21-sta-input-files-入门.md)
- [面试 · 不同阶段 clock uncertainty](../../面试汇总/12-clock-uncertainty-by-stage.md)
