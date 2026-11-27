# 保存 Floorplan + Floorplan QA

> 日期：2026-09-17  
> 来源：课件截图整理（吾爱IC · TSMC12nm A55 后端训练营）  
> 阶段：T12nm · Floorplan  
> 设计：`ananke_core`

---

## 原图

![保存 Floorplan：saveFPlan / defOut](./images/save-floorplan.jpg)

课件要点：

- **`saveFPlan`（`loadFPlan`）**
- **`defOut`**
- 写出 **macro 位置** 以及 **IO port 位置**

【思考题】**Def 文件包含哪些数据信息？**

---

## 一句话

> Floorplan 做完先 **存盘**（`saveFPlan` / `defOut`），再做 **QA**：Tap Cell Verify + **Base Layer Calibre DRC**。没过不要往下 powerplan / place。

---

## 1. 两种保存

| 命令 | 干什么 | 谁用 |
|------|--------|------|
| **`saveFPlan` / `loadFPlan`** | 把当前 **Floorplan 数据库**写成工具内部格式，之后 **`loadFPlan`** 原样加载 | 同一套 Innovus 会话 / 脚本接着做 powerplan、place |
| **`defOut`** | 写成 **DEF**（Design Exchange Format） | 交接、备份 Macro/IO、给 StarRC 等下游；别的工具也能读 |

课件蓝线划在 `saveFPlan(loadFPlan)`：日常断点用这一对；对外交出物理位置用 `defOut`。

Floorplan 阶段 `defOut` 至少要能还原：

- **Macro 位置**（坐标 + 朝向）
- **IO port 位置**（die 边 pin）

```tcl
saveFPlan floorplan.fp
# 下次
loadFPlan floorplan.fp

defOut -floorplan floorplan.def
```

选项以现场脚本为准；带 PG 时常加 `-allLayers`，带线再加 `-routing`。见 [术语速查 · DEF 写出](../../51-backend-glossary-入门.md)。

---

## 2. 【思考题】DEF 里有什么

**DEF = 这一版设计的物理图纸**（设计级），不是 LEF 那种库说明书。

| 字段 | 描述什么 |
|------|----------|
| **DIEAREA** | Die / 芯片外形 |
| **ROWS** | 标准单元行（SITE 在本设计上展开） |
| **COMPONENTS** | 每个 instance（Macro / std cell）的名字、类型、**坐标、方向** |
| **PINS / PORTS** | **IO port** 在 die 边上的位置 |
| **NETS** | 信号网：连哪些 pin；（route 后）走线几何 |
| **SPECIALNETS** | 电源/地（stripe / follow-pin 等） |
| **BLOCKAGES / GROUPS 等** | 阻挡、分组（视写出阶段而定） |

Floorplan 刚做完、还没 place/route 时，DEF 里主要是 **die/core、row、Macro、IO pin、blockage**；std cell 坐标和详细 routing 要等后面阶段再 `defOut` 才完整。

课件「写出 macro 位置以及 IO port 位置」= 此时 DEF 的核心就是 **COMPONENTS（Macro）+ PINS**。

LEF vs DEF：LEF 是积木说明书；DEF 是拼好的成品。详见 [LEF / DEF](../../吾爱ic知识笔记/基本概念/lef-lib-techlef.md)。

---

## 3. Floorplan QA（存完要查）

![Floorplan QA：Tap Cell Verify + Base Layer Calibre DRC](./images/floorplan-qa-calibre-drc.jpg)

课件两条 + 手写 **Calibre DRC**：

| 检查 | 查什么 |
|------|--------|
| **Tap Cell Verify** | Well tap 有没有按规则插够、间距/覆盖是否合法（Innovus 里常见 `verifyWellTap`） |
| **Floorplan Base Layer DRC** | 前道几何：OD / Poly / Well / implant，Macro 靠太近、tap 间距等。用 **Calibre DRC**，不是 Innovus 金属 DRC |

此时还几乎没有信号金属，QA 盯的是 **地基**。Macro、tap、endcap、TCD 都已落位，base layer 已经能违例。

```
saveFPlan / defOut
        ↓
Tap Cell Verify（verifyWellTap）
        ↓
Calibre DRC（Base Layer）
        ↓
过了再 powerplan / place
```

展开：[Base Layer DRC 与 checkPlace](../../吾爱ic知识笔记/drc/floorplan-base-layer-drc-checkplace.md)、[`addWellTap` / `verifyWellTap`](../../命令集合/floorplan.md)。

---

## 和项目的关系

| 项 | 对应 |
|----|------|
| Macro 怎么摆 | [Macro 摆放](./macro-placement.md) |
| L 形初始化 | [任意多边形 Floorplan](./rectilinear-floorplan-init.md) |
| 选中 Macro 再 defOut | [`defOut -selected`](../../命令集合/select-block-defout-selected.md) |
| Base Layer DRC | [Floorplan Base Layer DRC](../../吾爱ic知识笔记/drc/floorplan-base-layer-drc-checkplace.md) |
| 总览 | [sum.md](../sum.md) |

---

## 面试速答

**Q：Floorplan 怎么保存？存完查什么？DEF 里有什么？**  
> `saveFPlan`/`loadFPlan` 给 Innovus 回读；`defOut` 出 DEF（重点 Macro + IO）。QA：**Tap Cell Verify** + **Base Layer Calibre DRC**。DEF 含 DIEAREA、ROW、COMPONENTS、PINS、NETS/SPECIALNETS、blockage 等。
