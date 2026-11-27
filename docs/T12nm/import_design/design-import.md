# 设计导入：Innovus Implementation 输入文件

> 日期：2026-09-15  
> 来源：课件截图整理  
> 阶段：T12nm · Data Setup / Design Import  
> 工具：Cadence Innovus Implementation System

---

## 原图

![设计导入：Input Files for Implementation](./images/innovus-input-files-design-import.jpg)

---

## 一句话

> 进 Innovus 实现前，要备齐 **网表 + SDC + LIB + Tech/Cell LEF + Cap/QRC +（常有）MMMC**；本课程主走 **LEF/DEF**，不主讲 OpenAccess。

---

## 总览：进 Innovus 什么、出什么

```
输入：
  Verilog / OpenAccess（设计网表）
  + SDC · I/O · Floorplan · Clock Tree Spec · Power Intent
  + Timing Libraries · Physical Libraries · Cap Tables / QRC TechFiles
        ↓
  Innovus Implementation System
        ↓
输出：
  Verilog + DEF / OA / GDSII
```

课件右侧速记：

| # | 中文 | 英文 / 文件 |
|---|------|-------------|
| 1 | 设计网表 | Netlist |
| 2 | 时序约束 | SDC |
| 3 | 时序库 | LIB（`.lib`） |
| 4 | 工艺 | Tech LEF |
| 5 | 物理库 | LEF |
| 6 | 寄生模型 | Cap Table 或 QRC |
| 7 | 多模多角 | MMMC 文件 |

---

## 输入文件明细（课件左栏）

| 类别 | 说明 / 格式 |
|------|-------------|
| **Netlist** | Design Netlist — **Verilog** 或 **OpenAccess** |
| **Floorplan File** | Innovus **`.fp`**，或 **DEF** |
| **Clock Tree Spec** | Clock Tree Specification（可由 **`.ctstch`** 自动生成） |
| **Scan Information** | Scan chain — **Tcl** 或 **DEF** |
| **I/O Information** | I/O Pad file（pads / pins） |
| **GDS Layer Map** | GDS Layer Map（若走 GDS 格式时需要） |
| **Timing Constraints** | **SDC**（所有 mode） |
| **Timing Libraries** | **`.lib`**（各 set、各 Vt） |
| **Physical Libraries** | **LEF** 或 OpenAccess |
| **Technology Files** | **Cap Tables** 或 **Quantus QRC** TechFiles |
| **Power Intent File** | **CPF** 或 **IEEE 1801（UPF）** |

图中圆柱 / 总线还标了：Timing Libraries、Physical Libraries、Cap Tables or Quantus QRC TechFiles 等与网表一并灌入 Innovus。

---

## Note（课件绿框）

> This course focuses on the **LEF/DEF** flow and the **Innovus database** format and **not** on the **OpenAccess (OA)** database format, which is mainly used for **mixed-signal** designs.

| 本课主用 | 本课不主讲 |
|----------|------------|
| LEF / DEF + Innovus DB | OpenAccess（多用于数模混合） |

---

## 和已有笔记的对应

| 本页输入 | 仓库相关 |
|----------|----------|
| Netlist / SDC / LIB / LEF | [面试 · 输入文件 / LEF / GDS](../../面试汇总/23-input-lef-gds.md)、[LEF/.lib/DEF](../../吾爱ic知识笔记/基本概念/lef-lib-techlef.md) |
| Cap / QRC → 后续抽 SPEF | [StarRC 任务](../../吾爱ic知识笔记/starrc/starrc-task.md) |
| Power Intent（UPF） | [低功耗 / Power Domain](../../面试汇总/22-low-power-design-power-domain.md) |
| T12nm 项目总览 | [sum.md](../sum.md)、[工艺 gongyi](../gongyi.md) |
| **6T / 9T 标准单元行高** | [6Track / 9Track 含义与优缺点](./track-6t-9t.md) |

---

## 面试速答

**Q：Innovus 设计导入要准备哪些输入？**  
> 网表（Verilog）、SDC、各 corner/Vt 的 `.lib`、Tech LEF + Cell LEF、Cap Table 或 QRC，以及常见的 MMMC；另可有 floorplan（`.fp`/DEF）、IO、CTS spec、UPF/CPF、scan。本课主讲 LEF/DEF flow，不是 OA。
