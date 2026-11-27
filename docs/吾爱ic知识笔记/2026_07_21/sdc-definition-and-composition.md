# SDC 的定义与组成（对照 cortexa7core.sdc）

> 日期：2026-07-21  
> 来源：学习问答整理

---

## 问题

这张图是 SDC 的内容。讲讲 **SDC 的定义** 和 **组成**。

---

## 现象截图

![cortexa7core.sdc 片段](./images/cortexa7core-sdc.png)

| 项 | 内容 |
|----|------|
| 文件 | `cortexa7core.sdc` |
| 路径示例 | `.../cortexa7core/innovus/input/` |
| 用途 | 给 Innovus / 综合 / STA 的时序与环境约束 |

---

## 解答

### 1. SDC 是什么（定义）

**SDC（Synopsys Design Constraints）** = 用 **Tcl 语法** 写成的 **设计约束文件**（`.sdc`）。

它告诉 EDA 工具（综合、P&R、STA）：

- 时钟多快  
- 输入何时到达、输出何时要准备好  
- 外部驱动/负载多大  
- 哪些路径要查、哪些可以例外  
- 电气规则上限（如 max transition / fanout）  

一句话：

> **SDC = 给工具的「时序与环境合同」**——没有它，工具不知道怎样才算「够快、够稳」。

在流程中的位置：

```
RTL + SDC  → 综合（按约束优化）
网表 + SDC → STA / P&R（检查与优化 setup/hold）
P&R 后 + SDC → Signoff STA
```

本图文件是 **Cortex-A7 core** 进 Innovus 时用的输入 SDC。

---

### 2. SDC 的组成（按本图结构）

一份实用 SDC 通常由下面几块组成。对照截图从上到下：

```
① 版本与单位
② 设计规则（DRV 类）
③ 端口环境（driving cell / load）
④ 时钟定义（真实时钟 + 虚时钟）
⑤ 时序例外（multicycle / false path）
⑥ Tcl 辅助（周期百分比变量）
⑦ I/O delay（input/output delay）
⑧ （常还有）reset、输出 delay、clock uncertainty 等
```

---

#### ① 版本与单位

```tcl
set sdc_version 1.7
set_units -time ns -resistance kOhm -capacitance pF -voltage V -current mA
```

| 命令 | 作用 |
|------|------|
| `set sdc_version` | 声明 SDC 标准版本 |
| `set_units` | 统一时间、电阻、电容、电压、电流的单位 |

本图：时间用 **ns**，电容用 **pF**。后面 `0.3`、`0.02`、`$clock_period` 都按这套单位理解。

---

#### ② 设计规则约束（Design Rule / DRV）

```tcl
set_max_fanout 32 [current_design]
set_max_transition 0.3 [current_design]
```

| 命令 | 含义 |
|------|------|
| `set_max_fanout` | 单个输出最多驱动多少负载（本例 **32**） |
| `set_max_transition` | 信号翻转时间（slew）上限（本例 **0.3 ns**） |

对应 STA/P&R 报告里的 **max_fanout / max_tran** 类 DRV。  
`[current_design]` = 作用于当前整个设计。

---

#### ③ 端口环境（外部世界怎么接）

芯片外面还有驱动和负载，SDC 要建模：

```tcl
set_driving_cell -lib_cell CKBD4BWP40P140 ... [get_ports CLKIN]
set_driving_cell -lib_cell BUFFD4BWP40P140 ... [remove_from_collection [all_inputs] [get_ports CLKIN]]
set_load -pin_load 0.02 [all_outputs]
```

| 命令 | 含义 |
|------|------|
| `set_driving_cell` | 指定输入口外面的驱动 cell（影响 input transition） |
| `set_load` | 指定输出口外挂电容（本例输出 pin load **0.02 pF**） |

本图：

- 时钟口 `CLKIN` 用时钟 buffer 库单元驱动  
- 其它输入用普通 buffer  
- 所有输出统一加 0.02 pF 负载  

---

#### ④ 时钟定义（SDC 核心）

```tcl
set clock_period 1
create_clock [get_ports CLKIN] -period $clock_period -name CLKIN
create_clock -name VCLK -period $clock_period
```

| 项 | 含义 |
|----|------|
| `$clock_period 1` | 周期 **1 ns** → 频率 **1 GHz** |
| `create_clock ... CLKIN` | **真实时钟**：绑在端口 `CLKIN` 上 |
| `create_clock -name VCLK` | **虚时钟（Virtual Clock）**：不绑物理端口，专用于 I/O 相对外部时钟建模 |

没有 `create_clock`，后面的 setup/hold、I/O delay 都无法正确展开。

---

#### ⑤ 时序例外（Timing Exceptions）

```tcl
set_multicycle_path -setup 2 -from [get_ports DFTSE] ...
set_multicycle_path -hold  1 ...
set_false_path -from [get_ports DFTSE]
```

| 命令 | 含义 |
|------|------|
| `set_multicycle_path` | 允许多拍完成（本例 setup 乘 2、hold 乘 1） |
| `set_false_path` | 声明假路径，STA **不查** 这条时序 |

本图对象多为 **DFT** 相关口（`DFTSE`、`DFTRSTDISABLE`、`DFTRAMHOLD`）：测试/控制类信号常放宽或多周期，甚至 false path。

注意：false path / multicycle 用错会漏查真实违例，属于高风险约束。

---

#### ⑥ Tcl 脚本辅助（不算「约束类型」，但是组成一部分）

```tcl
for {set i 0} {$i < 100} {incr i 5} {
  set cycle$i [expr $i * $clock_period / 100.0]
}
```

作用：生成 `$cycle00`、`$cycle05`、…、`$cycle95` 等变量，表示周期的百分比。

例：`$clock_period = 1` 时，`$cycle20 = 0.2 ns`（20% 周期）。

后面写 I/O delay 时直接引用，避免手算、方便改频率。

---

#### ⑦ I/O Delay（相对时钟的端口时序）

```tcl
set_input_delay -clock VCLK $cycle20 [get_ports DFTSE]
set_input_delay -clock VCLK $cycle60 [get_ports DFTRSTDISABLE]
# 下文通常还有 reset、output_delay 等
```

| 命令 | 含义 |
|------|------|
| `set_input_delay` | 输入数据相对某时钟 **已经走了多久** 才到达芯片口 |
| `set_output_delay`（本图后文常见） | 输出相对时钟还要留多少时间给片外逻辑 |

本图：DFT 口相对虚时钟 **VCLK**，用 `$cycle20` / `$cycle60` 等百分比设输入延迟。

截图底部注释 `# Reset Signals` 表示后面还有复位相关约束段。

---

### 3. 组成总表（记忆用）

| 组成块 | 典型命令 | 回答的问题 |
|--------|----------|------------|
| 版本/单位 | `set sdc_version`、`set_units` | 用什么单位读数 |
| 设计规则 | `set_max_transition`、`set_max_fanout`、`set_max_capacitance` | 电气上限多大 |
| 端口环境 | `set_driving_cell`、`set_load` | 片外怎么驱动、挂多大负载 |
| 时钟 | `create_clock`、`create_generated_clock` | 班车多久一班、从哪发车 |
| 时序例外 | `set_false_path`、`set_multicycle_path` | 哪些路径免查/多拍 |
| I/O 时序 | `set_input_delay`、`set_output_delay` | 进站/出站还要留多少时间 |
| 其它常见 | `set_clock_uncertainty`、`set_clock_latency`、`set_disable_timing` | 裕量、延迟、禁用检查 |

入门常记的 **4 个核心问题**（见 [15 - SDC 入门](../../15-sdc-入门.md)）：

1. 时钟多快？  
2. 输入何时到？  
3. 输出何时要好？  
4. 哪些路径例外？  

---

### 4. 对照本图的一句话复述

> `cortexa7core.sdc` 先定单位与 max fanout/transition，再建模输入驱动与输出负载，定义 1 ns 的 `CLKIN` 与虚时钟 `VCLK`，对 DFT 口设 multicycle/false path，并用周期百分比变量写 `set_input_delay`——完整覆盖「环境 + 规则 + 时钟 + 例外 + I/O」几大组成。

---

### 5. 面试速答

**Q：什么是 SDC？**  
> Synopsys Design Constraints，Tcl 格式的设计约束文件，规定时钟、I/O delay、例外和 DRV 等，供综合/P&R/STA 使用。

**Q：SDC 主要由哪些部分组成？**  
> 单位与版本、设计规则、端口环境、时钟定义、时序例外、I/O delay（常再加 uncertainty/latency 等）。

---

## 延伸阅读

- [15 - SDC 入门](../../15-sdc-入门.md)
- [60 - STA 与时钟 CLK](../../60-sta-clk-入门.md)
- [Transition / Cap / Fanout](../2026_07_10/timing-constraint-transition-cap-fanout.md)
- [本目录相关 · timeDesign](../2026_07_19/timedesign-prects.md)
- [排查记录 · get_clocks / uncertainty](../排查记录/innovus-get-clocks-ck-gclkt.md)
- [面试汇总 · SDC 周期 vs PT / 面积](../../面试汇总/05-sdc-period-pt-area.md)
