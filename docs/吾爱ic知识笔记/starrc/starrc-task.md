# StarRC 任务：抽取互联线 R&C

> 日期：2026-09-13（2026-09-14 补充抽后检查）  
> 来源：学习整理  
> 阶段：Route / Chip Finish 之后 → 寄生提取 → PrimeTime

---

## 一句话

**StarRC** = 从版图几何抽出互连线的 **寄生电阻 R、电容 C**（及耦合等），输出 **SPEF**，供 PT 做 post-route STA。

```
版图（DEF + LEF + 工艺规则…）
        ↓
      StarRC
        ↓
   SPEF（RC parasitics）
        ↓
   PrimeTime：read_parasitics → STA
```

---

## 做什么

布线完成后，金属线不是理想导线。StarRC 按真实几何 + 工艺模型算每条 net 的：

| 量 | 作用 |
|----|------|
| **R** | 线阻 → wire delay |
| **C** | 线电容 / 耦合 → delay、load、SI |

---

## Input 文件

| 输入 | 作用 |
|------|------|
| **DEF** | 版图几何：cell 位置、金属线、via、特殊网等（抽取对象的主体） |
| **Tech LEF** | 工艺层、线宽/间距、via 规则等技术信息 |
| **Standard LEF** | 标准单元物理抽象（pin、obstruction 等） |
| **Memory LEF** | Memory / SRAM 宏的物理抽象 |
| **Sub-block LEF** | 子模块 / 子 block 的 LEF |
| **IP LEF** | 其它硬 IP 的 LEF |
| **Different corner nxtgrd** | 不同工艺角的 **nxtgrd**（StarRC 寄生规则卡，按 corner 选不同文件） |
| **Layer map** | 层映射：DEF/LEF 层名 ↔ 工艺 / nxtgrd 层对应关系 |

> LEF 族（tech / std / memory / sub-block / IP）合在一起，让 StarRC 知道 **每层金属、每个 pin/宏** 的物理边界，才能对 DEF 里的走线正确抽 RC。  
> **nxtgrd + layer map** 决定「按哪套工艺角、哪层规则」算 R/C。

示意：

```
DEF（几何）
  + Tech / Std / Memory / Sub-block / IP LEF（物理库）
  + nxtgrd（分 corner）
  + layer map（层对应）
        ↓
     StarRC 抽取
```

---

## Output 文件

| 输出 | 说明 |
|------|------|
| **SPEF** | Standard Parasitic Exchange Format，描述各 net 的 **RC 寄生** |

PT 侧典型用法：`read_parasitics xxx.spef`，再跑 setup/hold、DRV 等。

不同 corner 常对应不同 SPEF（如 BC / WC）：

| 抽取 | 常见输出 |
|------|----------|
| `make run_bc` | Best Case 角 SPEF |
| `make run_wc` | Worst Case 角 SPEF |

详见：[starrc-make-run-bc.md](./starrc-make-run-bc.md)

---

## 抽完后检查：`shorts.all` / `open.all` 要 clean

**抽取完 StarRC 后**，到**对应 corner** 的 **star 目录**下，确认：

| 文件 | 含义 | 期望 |
|------|------|------|
| **`shorts.all`** | 抽取过程中报出的 **short（短路）** 汇总 | **clean**（无 short / 文件为空或无有效违例） |
| **`open.all`** | 抽取过程中报出的 **open（断路）** 汇总 | **clean**（无 open / 文件为空或无有效违例） |

要点：

- 检查位置：`<starrc 工作区>/…/<对应 corner>/star/`（或项目里该角输出的 **star** 子目录）
- **每个跑过的 corner 都要查**（如 BC、WC 各看各自 star 目录），不要只查一个角
- 不 clean → 先排查版图连通 / 抽取输入（DEF、LEF、layer map 等），再决定是否进 PT；带 short/open 的寄生不可直接当签核结果用

示意：

```
make run_bc / make run_wc
        ↓
各 corner 产出 SPEF + star 目录报告
        ↓
★ 检查该角 star/：
      shorts.all  → 要 clean
      open.all    → 要 clean
        ↓
通过后再进 pt 读 SPEF
```

---

## 在流程中的位置

```
Innovus：Route / Chip Finish
        ↓
导出 DEF（及配套 LEF 路径已在脚本里配好）
        ↓
StarRC：读 DEF + LEFs + nxtgrd + layer map
        ↓
输出 SPEF
        ↓
★ 对应 corner 的 star/：shorts.all、open.all 要 clean
        ↓
进入 pt：pt_shell → restoreSession → STA
```

ECO / 改线 / Metal Fill 后需 **重抽 SPEF**，旧文件不能代表新版图；重抽后同样要再查 **shorts.all / open.all**。

---

## 一句话（可背）

> **StarRC 抽互联 R&C；输入是 DEF + 各类 LEF + 分角 nxtgrd + layer map；输出是给 PT 用的 SPEF；抽完要在对应 corner 的 star 目录确认 shorts.all、open.all 为 clean。**

---

## 相关笔记

- [starrc 下 `make run_bc` / `run_wc`](./starrc-make-run-bc.md)
- [21 - StarRC 入门](../../21-starrc-入门.md)
- [21 - STA 输入文件](../../21-sta-input-files-入门.md)
- [47 - RC Model](../../47-rc-model-入门.md)
