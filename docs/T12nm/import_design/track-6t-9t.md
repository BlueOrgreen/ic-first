# 6Track / 9Track 是什么、优缺点

> 日期：2026-09-16  
> 来源：学习问答整理 + [sum.md](../sum.md) 课件口径  
> 阶段：T12nm · 标准单元库 / Design Import（选库）

---

## 问题

6Track、9Track 分别是什么？它们之间有什么优缺点？

课件速记：

```text
6T: 6track 384
9T: 9track 576    （576 / 64 = 9）
```

---

## 一句话

> **6Track / 9Track** = 标准单元 **行高档位**（一个 cell 高度里大约能放几条水平 routing track）。数字越大 cell 越高：性能与可布性更好，但更吃面积。课件里常写成 **H384（6T）** / **H576（9T）**。

---

## 分别是什么

| | **6Track（6T）** | **9Track（9T）** |
|--|------------------|------------------|
| 含义 | 行高约合 **6** 条 track | 行高约合 **9** 条 track |
| 课件命名 | `…_UTRDL_`**H384** | `…_UTRDL_`**H576** |
| 高度码记忆 | 384 | 576；**576 ÷ 64 = 9**（对应 9T） |
| 直觉 | **矮、密、省面积** | **高、松、性能友好** |
| 本专题 | 对照 / 如 maia 可走 6T | **ananke_core 主用 9T** |

> `384` / `576` 是 foundry 对该 **cell / site 高度** 的编码，不是「有 384 层金属」。

```
Row 高度示意（概念）：

6T:  |====|====|====|====|====|====|                    ← 矮 · H384
9T:  |====|====|====|====|====|====|====|====|====|      ← 高 · H576
        ↑ 水平 track 可走线的“槽位”
```

与 [sum.md](../sum.md) 对照：

| | ananke_core 主配置 | 对照 |
|--|-------------------|------|
| Track | **9Track** | 6Track |
| UTRDL 高度码 | **H576** | H384 |
| Metal stack 示例 | `11M_2Xa1Xd3Xe2Y2R_UTRDL_H576` | `…_H384` |

---

## 优缺点

| | **6Track** | **9Track** |
|--|------------|------------|
| **面积 / 密度** | 优：同样逻辑更省硅面积 | 劣：同样门数占更大 die |
| **性能 / 驱动** | 劣：管与电源轨空间紧，高频更吃力 | 优：更易上高频、驱动更强 |
| **绕线 / pin access** | 劣：轨道少，congestion、pin 进出更难 | 优：层内 track 余量更大 |
| **适用** | 面积敏感、中等频率、控制/低成本块 | CPU 核等高性能块（A55 @2.5GHz 选 9T） |

口诀：**6T 换面积，9T 换速度和可布性。**

---

## 和 Design Import 的关系

导入实现前选的 **Physical / Timing Libraries** 就绑定了 Track 档：

- 选 **9T H576** 库 → Floorplan 的 **SITE / Row 高度**、可布性、PPA 目标都按 9T 走  
- 同一工艺可有多套 cell height（6T / 9T），**不能混用不同 track 的 std cell 进同一套 row**（除非项目特殊 multi-height 流程）

输入文件总览见：[设计导入](./design-import.md)。

---

## 面试速答

**Q：6Track 和 9Track 是什么？怎么选？**  
> Track 数是 std cell 高度按 routing track 计的档。6T（如 H384）省面积但绕线/性能紧；9T（如 H576，576/64=9）面积大但利于高频与布线。高性能 CPU 核常用 9T，面积敏感块可用 6T。

---

## 相关文档

- [T12nm sum · ananke_core 规格](../sum.md)
- [设计导入：Innovus 输入文件](./design-import.md)
- [简历：T12nm 6Track maia_cpu](../../吾爱ic知识笔记/jl/t12nm-maia-cpu-project.md)
- [Row / Site 入门](../../37-row-site-入门.md)
- [Metal Stack 入门](../../53-metal-stack-入门.md)
