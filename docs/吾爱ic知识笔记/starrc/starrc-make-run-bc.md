# 在 StarRC 目录下跑 `make run_bc` / `make run_wc`（RC 抽取）

> 日期：2026-08-11  
> 来源：学习问答整理  
> 阶段：Route / Chip Finish 之后 → 寄生提取 → PT

---

## 原话

> 在 starrc 文件（目录）下面跑 `make run_bc` 命令。  
> （补充）同样会跑 `make run_wc`。

---

## 解析一句话

**进入项目的 StarRC 工作目录，用 Makefile 目标启动寄生 RC 抽取（StarRC）**：

| 命令 | 常见含义（lab/项目约定） |
|------|--------------------------|
| **`make run_bc`** | 抽 **Best Case（BC）** 角寄生 → 对应 BC 的 SPEF |
| **`make run_wc`** | 抽 **Worst Case（WC）** 角寄生 → 对应 WC 的 SPEF |

把版图互连的 R/C 按不同工艺/抽取角写成 SPEF，供后面进入 **`pt` 目录** 用 PrimeTime 做签核 STA。

这里的「starrc 下面」一般指 **StarRC 流程所在目录**（Makefile / 配置 / 输入 DEF·网表等），不是随便一个源文件。

---

## `run_bc` 与 `run_wc` 对照

| | **`make run_bc`** | **`make run_wc`** |
|--|-------------------|-------------------|
| 缩写 | **B**est **C**ase | **W**orst **C**ase |
| 寄生倾向（口语） | 互连往往偏「快」侧（R/C 相对利于 delay 变小的抽取角，以规则卡为准） | 互连往往偏「慢」侧（利于 delay 变大的抽取角） |
| STA 里常见搭配 | 多与 **hold**、快角分析一起用（视 MMMC） | 多与 **setup**、慢角分析一起用（视 MMMC） |
| 输出 | 如 `*.bc.spef` / 项目命名的 BC SPEF | 如 `*.wc.spef` / 项目命名的 WC SPEF |

> 具体 corner 名、SPEF 文件名以该目录 **Makefile** 为准；两个目标都是「启动一次 StarRC 抽取」，只是 **抽取角/配置不同**。

签核通常 **BC、WC 都要抽**（再加其它 Cbest/Cworst 等，看项目），PT 按 scenario 分别 `read_parasitics`。

---

## 你在做什么

```
cd <项目>/…/starrc   （或 StarRC / extraction 工作目录）

make run_bc    →  BC 角 SPEF
make run_wc    →  WC 角 SPEF
        ↓
StarRC 读入版图/网表 + 对应角的工艺/抽取规则
        ↓
抽出互连寄生 R、C（及耦合等，视设置）
        ↓
各角 SPEF → PT 各 scenario：read_parasitics
```

| 片段 | 含义 |
|------|------|
| **StarRC 目录** | 跑 **Synopsys StarRC** 的工作区 |
| **`make`** | 按 Makefile 调工具，参数一致 |
| **`run_bc` / `run_wc`** | 两套抽取目标：**BC / WC** |

---

## RC 抽取（Extraction）在说什么

布线完成后，金属线不是理想导线。需要从 **真实几何**（DEF/GDS 等）算出每条 net 的：

| 量 | 作用 |
|----|------|
| **R** | 线阻 → 影响 wire delay |
| **C** | 线电容 / 耦合 → 影响 delay、load、SI |

写成 **SPEF** 等，给 **PrimeTime**：

- 算 **wire delay**、真实负载  
- 做 post-route **STA**（setup/hold）  
- 查电气规则时也会用到寄生（如 \(C_{total}\) 一类检查）

对应课件：**RC Extraction / StarRC → SPEF → PT**。

```
Route / Chip Finish 完成
        ↓
★ StarRC 目录：
      make run_bc   → BC SPEF
      make run_wc   → WC SPEF
        ↓
★ 产生 SPEF 后 → 进入 pt 文件夹
        ↓
pt_shell → restoreSession → report_annotated_parasitics
        ↓
（再）report_timing / ECO …
        ↓
（可选）Timing ECO 后再重抽 BC/WC
```

---

## 产生 SPEF 后：进入 `pt` 文件夹

SPEF 抽完不是结束，下一步到项目的 **PrimeTime 工作目录** 做签核 STA。

```bash
# StarRC 侧已生成 BC/WC SPEF 之后
cd <项目>/…/pt    # 或 primetime / PT 工作目录（以项目为准）
```

| 步骤 | 目录 | 做什么 |
|------|------|--------|
| 1 | **starrc** | `make run_bc` / `make run_wc` → 出 SPEF |
| 2 | **pt** | `pt_shell` → `restoreSession` → 查寄生 / STA |

---

## 在 `pt` 里：本 lab 操作顺序

### 1. 用 `pt_shell` 启动软件

```bash
cd <项目>/…/pt
pt_shell
```

**`pt_shell`** = 启动 **PrimeTime** 交互 Shell（进 PT 命令行环境）。

### 2. `restoreSession`（恢复已有会话）

进入 `pt_shell` 后，恢复之前保存好的 PT session（网表、SDC、lib、以及已读入的 SPEF 等已在 session 里配好时）：

```tcl
restoreSession
# 或带路径，以项目为准，例如：
# restoreSession xxx.session
```

| 作用 | 说明 |
|------|------|
| **restoreSession** | 把已保存的 PT 设计状态一次性装回来，免去从头 `read_verilog` / `read_sdc` / `read_parasitics` |
| 前提 | 该 session 是在 SPEF 等输入就绪后（或脚本里已含寄生）保存的；若 SPEF 刚更新，可能需按脚本重读寄生或重建 session |

### 3. `report_annotated_parasitics`（查寄生是否挂上）

```tcl
report_annotated_parasitics
```

| 作用 | 说明 |
|------|------|
| **report_annotated_parasitics** | 报告当前设计里 **已标注（annotated）的寄生** 情况：多少 net 有 RC、覆盖率、有无未挂上等 |
| 目的 | 确认 StarRC 出的 SPEF **已被 PT 正确读入/关联**，再去做 `report_timing` 才有意义 |

### 流程串起来

```
starrc: make run_bc / make run_wc  →  SPEF
        ↓
cd pt
        ↓
pt_shell                           →  启动 PT
        ↓
restoreSession                     →  恢复设计会话（含寄生等）
        ↓
report_annotated_parasitics        →  确认寄生已 annotate
        ↓
（再）report_timing / 分析违例 / ECO …
        ↓
（可选）拿违例终点回到 Innovus：report_timing -to …/D -net
```

注意：

- **先进 starrc 出 SPEF，再进 pt**  
- BC / WC 与 session、SPEF 对应关系以项目脚本为准，不要混角  
- `report_annotated_parasitics` 若显示大量未 annotate，先查 SPEF 路径、`read_parasitics`、session 是否过期  

---

## PT 发现 setup violation 后：回 Innovus 报同一条 path 的 timing

签核在 **PT** 里查到某条 path **setup 违例**后，常回到 **Innovus**，对 **同一终点 pin** 再 `report_timing`，对照实现侧 delay / net，方便改线、插 buffer、ECO。

![Innovus：report_timing -to …/D -net](./images/innovus-report-timing-to-endpoint.png)

### 图中指令

```tcl
report_timing \
  -to u_cortexa7noram/u_ca7dpu/u_dpu_ldst/u_agu_u_entry0_utlb_entry_reg_51_/D \
  -net
```

（完整参数还可见：`-not_fall_through -not_rise_through -not_through -nworst` 等，按需要加。）

| 部分 | 含义 |
|------|------|
| **`report_timing`** | 在 **Innovus** 里报时序路径 |
| **`-to …/D`** | 终点设为违例寄存器的 **D 脚**（与 PT 里 setup 受害终点对齐） |
| **`-net`** | 报告里带上 **net delay**，方便看哪段线拖慢 setup |

### 在干什么（场景）

```
PT：某 path setup violation（看清 start/end、slack）
        ↓
记下终点 instance/pin（例：…_reg_51_/D）
        ↓
回到 Innovus（已 restore 对应设计）
        ↓
report_timing -to <该 D pin> -net
        ↓
对照 cell/net delay，在实现侧定位、修改
```

| | **PrimeTime** | **Innovus `report_timing -to … -net`** |
|--|---------------|----------------------------------------|
| 角色 | 签核 STA，定性违例 | 实现工具内复看同一终点路径 |
| 目的 | 确认 setup 不过、差多少 | 结合版图/net 决定怎么改 |

> 不是「只报一条 net 名字」，而是以 **endpoint pin** 为 `-to`，查出到该脚的 timing path，并用 `-net` 展开线网延时。

---

## 和 Innovus 内置抽 RC 的关系

| | P&R 内 `extractRC` 等 | **StarRC（`make run_bc` / `run_wc`）** |
|--|----------------------|----------------------------------------|
| 用途 | 实现阶段估计、opt | **签核级**寄生，给 PT |
| 输出 | 工具内部 / 粗 SPEF | 项目约定的 **BC/WC** signoff SPEF |
| 何时 | Route 中/后优化 | Chip Finish 后、进 PT 前（及 ECO 后重抽） |

---

## 操作注意

1. **先确认版图已收敛到要签核的状态**（Route/DRC/Chip Finish 等按流程做完）  
2. `cd` 到 **StarRC 工作目录**  
3. 按需执行：  
   ```bash
   make run_bc
   make run_wc
   ```  
4. 跑完检查是否生成预期的 **BC / WC SPEF**（及 log 有无 error）  
5. **`cd` 进入 `pt` 文件夹**  
6. **`pt_shell`** → **`restoreSession`** → **`report_annotated_parasitics`**（确认寄生已挂上）  
7. PT 查 setup violation → 记下终点 → **回 Innovus** `report_timing -to …/D -net` 对照  
8. 各角 SPEF 不要混用；**ECO / 改线后重抽** `run_bc`/`run_wc`，再回 `pt` 重分析  

---

## 一句话

> **starrc 出 SPEF → pt：`pt_shell` / `restoreSession` / `report_annotated_parasitics`；PT 上 setup 违例后，回 Innovus 对同一终点 `report_timing -to …/D -net` 对照实现侧 timing。**

---

## 相关笔记

- [21 - StarRC 入门](../../21-starrc-入门.md)
- [Course · RC Extraction](../2026_08_08/course.md)
- [21 - STA 输入文件](../../21-sta-input-files-入门.md)
- [47 - RC Model](../../47-rc-model-入门.md)
- [MMMC](../2026_07_26/multi_mode_multi_corner.md)
- [Innovus vs PT：Uncertainty 保证一致性](./innovus-vs-pt-uncertainty-consistency.md)
