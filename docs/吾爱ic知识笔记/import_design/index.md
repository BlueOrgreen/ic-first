
## import desgin阶段要做的事情（做什么）

设计导入、网表检查、设计规模查看


## import design 的三项检查：checkDesign 三连

```tcl
checkDesign -netlist
checkDesign -timingLibrary
checkDesign -physicalLibrary
```

> 原文写作 `checkDesign netlist`，Innovus 实际语法是 `checkDesign -netlist`（`-类别` 形式）。训练营惯例放在 `init_design` 之前跑——此时查的就是 `init_verilog` / `init_lef_file` / `init_mmmc_file` 设定的那套输入；`init_design` 之后也随时可以再跑复查。嫌分开跑麻烦可以 `checkDesign -all` 一把全查。

### 各查什么：一一对应 import 的三类输入

| 命令 | 检查对象 | 典型违例 |
|------|----------|----------|
| `checkDesign -netlist` | 网表连接性（.v） | multi-driver、无 driver / 无 load（悬空）、unconnected pin、pin 方向接反、`assign` 直通语句 |
| `checkDesign -timingLibrary` | 时序库（.lib，走 MMMC） | 网表用到的 cell 在 .lib 里缺时序数据、多本库单位不一致（time / cap / voltage）、缺 operating condition、查表范围（LU table）覆盖不足 |
| `checkDesign -physicalLibrary` | 物理库（LEF） | 网表用到的 cell 缺 LEF 抽象（放不了）、缺 site 定义、tech LEF 缺金属层 / via 定义、macro 的 LEF 不全 |

```
import_design 的输入                  检查
──────────────────────────────────────────────
netlist（.v）                  →    checkDesign -netlist
timing lib（.lib，MMMC 视角）   →    checkDesign -timingLibrary
physical lib（LEF：tech + cell）→   checkDesign -physicalLibrary
```

三类地基各管一件事：网表管「连接对不对」、时序库管「timing 算不算得动」、物理库管「摆不摆得下、布不布得通」——任何一类缺东西，后面 floorplan / placement 全是空中楼阁。

实操里 **memory macro 的 LEF 最容易漏**：网表里有 instantiation 但 LEF 没给全，`-physicalLibrary` 直接报 missing，`init_design` 就起不来。


## 注意事项（查看结果）

注意会不会有 multi driver、io port 的问题

上面这两类正是 `checkDesign -netlist` 的典型输出，展开见 [checkDesign -netlist 检查什么：多驱动与悬空端口](../2026_08_20/checkdesign-netlist-checks.md)。

还要看 SDC的时钟定义、Timing相关约束

### 结果判读

- **ERROR 必须修**：import 阶段的 ERROR 往往让 `init_design` 直接起不来，或者埋雷到后面某一步爆；
- WARNING 逐条看过再决定——有些是无害的缺省提示，有些是缺数据的先兆；
- 三类问题的**修法都在源头**，P&R 工具只报不修：

| 问题类别 | 回哪改 |
|----------|--------|
| netlist（multi-driver / 悬空 / assign） | 回综合或前端改网表 |
| timingLibrary | 查 MMMC 的 lib 给全没有、库版本配套没有 |
| physicalLibrary | LEF 补全（std cell / macro / tech LEF 一套都不能少） |

- log 里重点搜关键字：`multi driver`、`no driver`、`no load`、`missing`、`not found`。

---

## 相关笔记

- [checkDesign -netlist 检查什么：多驱动与悬空端口](../2026_08_20/checkdesign-netlist-checks.md) —— netlist 类违例的深挖篇
- [init_design 输入与输出](../floorplan/init-design-输入输出.md) —— init_design 吃什么、吐什么
- [Course：FPR/work 目录](../2026_08_08/course.md) —— 含设计导入的流程脚本案例

 