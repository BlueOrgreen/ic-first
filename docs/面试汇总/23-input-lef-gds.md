# 23 - 输入文件、LEF 与 GDS 分别是什么、差别在哪

> 面试向 · 配合 [08 - Lib 与 LEF](./08-libs-and-lef.md)、[LEF/.lib/DEF 详解](../吾爱ic知识笔记/基本概念/lef-lib-techlef.md)、[FEOL/BEOL](../吾爱ic知识笔记/2026_07_13/feol-beol-basic-concepts.md)、[26 - GDS 入门](../26-gds-入门.md)

[← 面试汇总目录](./README.md) | [上一篇：低功耗与 Power Domain](./22-low-power-design-power-domain.md) | [下一篇：CTS 前约束 / Shielding / 串扰](./24-cts-pre-constraints-shielding-crosstalk.md) | [返回文档索引](../README.md)

---

## 题目 / 常问题法

1. **输入文件、LEF、GDS 分别是什么？**
2. **它们之间的差别是什么？**
3. （常连带）**LEF 和 GDS 为什么不能混用？P&R 用哪个？**

一句话答案（可背）：

> **输入文件**多半指本设计喂给工具的数据（网表、SDC 等）；**LEF** 是单元/工艺的**物理抽象**（给 P&R）；**GDS** 是**完整版图几何**（给制造 / DRC·LVS）。口诀：输入 = 这颗设计带什么进工具；LEF = 积木外观；GDS = 真图纸。

---

## 考查点

- 分清 **设计侧输入** vs **库/工艺模型** vs **制造交付物**
- LEF = Abstract View；GDS = Full Layout
- P&R 主用 LEF；流片 / Calibre 主用 GDS（常 merge）
- 能顺带说到 `.lib`（时序）与 **DEF**（本设计物理快照），不和 LEF/GDS 搅在一起

---

## 解答：分别是什么

| | 是什么 | 典型内容 | 主要给谁用 |
|--|--------|----------|------------|
| **输入文件**（口语，设计侧） | 进综合 / P&R / STA 时 **本芯片** 带进来的设计数据 | **网表 `.v`**、**SDC**、UPF；过程中还可能有 DEF/SPEF | Genus、Innovus、PT… |
| **LEF** | 库/工艺的 **Abstract View** | **Tech LEF**：层、via、site、track；**Cell/Macro LEF**：SIZE、PIN、OBS | **P&R**（摆放、绕线） |
| **GDS**（GDSII） | 掩膜级 **完整版图** | 晶体管层 + 金属/via 等真实几何 | **Foundry / Calibre DRC·LVS**、tape-out、merge |

库侧常见还有 **`.lib`**（时序/功耗/功能）——与 LEF 成对描述同一套单元，但管的是「多快、耗多少电」，不是外形。详见 [08](./08-libs-and-lef.md)。

---

## 解答：差别对照

```
本设计「输入」          库 / 工艺模型              制造交付
─────────────          ──────────────            ────────
.netlist / SDC    +    LEF（外形抽象）     →     P&R 做完写出 DEF/GDS
                       .lib（快慢）
                                              GDS = 真画出来的版图
```

| 对比点 | 输入文件（设计） | LEF | GDS |
|--------|------------------|-----|-----|
| **说谁** | 你的逻辑/约束/实现进度 | 单元长什么样、工艺怎么布 | 几何画成什么样 |
| **细节度** | 逻辑 + 约束（或 DEF 的实例级摆线） | 只够 P&R：框、pin、挡线区 | **全层**，含 FEOL 管子 |
| **P&R 阶段** | 读入设计 | **主用 LEF** 摆与绕 | 一般不拿整库 GDS 去绕线 |
| **Signoff / 流片** | 网表对照 LVS | 不够做完整 DRC | **主用 GDS**（常 merge 库 GDS） |

### LEF vs GDS（高频考点）

| | LEF | GDS |
|--|-----|-----|
| 视图 | Abstract | Full layout |
| 内部管子细节 | **没有**（黑盒/抽象） | **有** |
| 用途 | Place & Route | 制造验证、tape-out |
| 体量 | 小、快 | 大 |

结合 FEOL/BEOL：P&R 阶段 LEF 主要给 **BEOL 抽象**（pin、OBS、外形）；GDS 才是 **FEOL + BEOL 全貌**。

### 别和 DEF 混

| 文件 | 角色 |
|------|------|
| **LEF** | 「能摆什么、能怎么绕」（库/工艺说明书） |
| **DEF** | 「本设计已经摆了什么、绕成什么样」（实现快照） |
| **GDS** | 「掩膜级真几何」（制造与 PV） |

---

## 面试口述模板（约 30 秒）

> 输入文件一般指网表、SDC 这类**本设计**进工具的数据。LEF 是物理抽象：Tech LEF 管工艺层和 site，Cell LEF 管单元多大、pin 在哪、哪里不能走线，给 P&R 用。GDS 是完整版图，含晶体管和金属，给 DRC/LVS 和流片。所以 P&R 读 LEF 不读整库 GDS；ChipFinish 后再导 GDS，往往还要和库 GDS merge。

---

## 相关文档

- [08 - Lib 与 LEF](./08-libs-and-lef.md)
- [LEF / .lib / Tech LEF / DEF](../吾爱ic知识笔记/基本概念/lef-lib-techlef.md)
- [FEOL / BEOL 与 LEF·GDS](../吾爱ic知识笔记/2026_07_13/feol-beol-basic-concepts.md)
- [26 - GDS 入门](../26-gds-入门.md)
- [Calibre merge GDS](../吾爱ic知识笔记/calibre/merge-tcl-filemerge.md)
- [ChipFinish 与导出](../吾爱ic知识笔记/chipFinish/what-is-chipfinish.md)
