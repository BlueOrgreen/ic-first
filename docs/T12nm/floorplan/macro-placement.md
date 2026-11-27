# Macro 摆放

> 日期：2026-09-16  
> 来源：课件截图整理（吾爱IC · TSMC12nm A55 后端训练营）  
> 阶段：T12nm · Floorplan  
> 设计：`ananke_core`（课件页 i-60）

---

## 原图

![Macro 摆放：Module Highlight + ToolBox](./images/macro-placement.jpg)

---

## 一句话

> Macro **靠边摆**、**出 pin 朝 core**、**Poly 方向一致**；GUI 里走 **Floorplan → ToolBox** 做对齐 / 定距 / 翻转。

---

## Module Highlight（课件例）

| Module | 颜色（课件） |
|--------|----------------|
| `u_vcpu/u_cpu/u_ananke_ifu` | 深蓝 |
| `u_vcpu/u_cpu/u_ananke_dcu` | 粉 / 品红 |
| `u_vcpu/u_cpu/u_ananke_tlb` | 浅蓝 |
| `u_vcpu/u_cpu/u_ananke_l2` | 黄 |

用于按层次模块上色，对照 Macro 归属（IFU / DCU / TLB / L2）。

---

## ToolBox 用法（课件标注）

入口：**Floorplan → ToolBox**

| 功能区 | 课件说法 | 用途 |
|--------|----------|------|
| 方向移动 | 整体往某个方向移动 | 往 Core Box / Die Box 某一侧推 |
| 对齐 + Space | 设定好参考距离，根据确定 space 来摆放 | 对齐边 / 中心，按间距排 |
| 翻转 | 翻转 object | 镜像 / 旋转，调整 pin 朝向与 Poly 方向 |

---

## 摆放原则（课件红字）

1. **Macro 靠边摆放** — 大块贴 die/core 边，中间留给 std cell 与布线通道  
2. **Macro 出 pin 朝向 core 那侧** — 信号 pin 朝内，方便连 std cell  
3. **Macro Poly 方向一致** — 各 Macro 的 poly 取向统一，降低工艺/DRC 风险  

外部教程（课件链接）：[手动摆放 macro 教程（钉钉文档）](https://alidocs.dingtalk.com/i/team/QqWXw0n4YVY3gm31/docs/QqWXwVLoBvl6oz31#)

---

## 和项目的关系

| 项 | 对应 |
|----|------|
| 设计 | T12nm **A55 `ananke_core`** |
| 尺寸 / CutBox / PD_PSO | [Floorplan 大小指定](./floorplan-size-cutbox-pd-pso.md) |
| L 形初始化 | [任意多边形 Floorplan 初始化](./rectilinear-floorplan-init.md) |
| Placement Blockage / Halo | [Block Halo：Floorplan 就要加](./block-halo-placement-blockage.md) |
| TCD / ICOVL | [TCD / ICOVL Cell（12FFC）](./tcd-icovl-cell.md) |
| 保存 | [保存 Floorplan：saveFPlan / defOut](./save-floorplan.md) |
| 总览图注（四周 Memory） | [sum.md · Floorplan](../sum.md) |
| 通用 FP 笔记 | [Floorplan 要做哪些事情](../../吾爱ic知识笔记/floorplan/floorplan-tasks.md) |

---

## 面试速答

**Q：Floorplan 里 Macro 怎么摆？**  
> 靠边摆、pin 朝 core、Poly 方向一致；Innovus 用 Floorplan → ToolBox 做推边、对齐定距和翻转。
