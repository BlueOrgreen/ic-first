# 37 - Row 与 Site 入门（摆放网格）

> 专题入门 · 约 25–35 分钟 · **转行后端必读** · 配合 [16 - Floorplan](./16-floorplan-入门.md)、[36 - 标准单元库](./36-standard-cell-library-入门.md)、[28 - VDD/VSS](./28-vdd-vss-入门.md) 阅读

[← 标准单元命名规则入门](./54-standard-cell-naming-入门.md) | [返回索引](./README.md) | [下一篇：Port/Terminal/Pin 入门 →](./38-port-terminal-pin-入门.md)

---

## 学习目标

- 理解 **Row（行）** 和 **Site（位点）** 是什么、二者什么关系
- 知道 Row 是 **Placement 的基础**，标准单元必须 **snap 到 Row**
- 能读懂 Tech LEF 里的 `SITE` 定义（方向、SIZE）
- 理解相邻 Row **翻转（flip）+ 贴合（abut）** 共用电源线的原理
- 知道 **double / triple height** Row 的用途

---

## 1. 一句话先记牢

| 概念 | 人话 | 类比 |
|------|------|------|
| **Site** | 最小的摆放格子（宽度 × 高度） | 停车位的一个标准车位 |
| **Row** | 由一串 Site 横着拼成的一「排」 | 一整排停车位 |
| **Std Cell** | 必须停进 Row 里的「车」，宽度是 Site 的整数倍 | 车必须停在车位里，不能压线 |

> **Row 是 Floorplan 里横向排列的重要网格，对标准单元摆放起限制约束作用。**

---

## 2. 为什么后端必须懂 Row / Site？

Placement 不是把单元随便丢进芯片里——工具要在 **预先画好的 Row** 上，把每个标准单元 **对齐、贴紧、不重叠** 地摆进去。

```
Floorplan 创建 Row
        ↓
Placement 把 std cell snap 到 Row 上
        ↓
CTS / Route 在已有布局上继续
```

**没有 Row → 没有合法摆放位置 → P&R 无法开始。**

你在 [36 - 标准单元库](./36-standard-cell-library-入门.md) 里学过：标准单元 **等高**、电源在上下边界——Row 就是把这种单元 **一行一行排好** 的物理轨道。

---

## 3. Site：最小布局单位

**Row 由 Site 组成。** Site 定义的是 **最小的布局单位**——宽度和高度是摆放网格的「原子尺寸」。

![Row 由多个 Site 横向组成；单个 Site 是最小布局单位](./assets/row-site-composition.png)

| 要点 | 说明 |
|------|------|
| **横向** | 一个 Row = 许多 Site 首尾相接 |
| **尺寸** | 每个 Site 宽高固定，由工艺库定义 |
| **单元宽度** | Std cell 宽度 = Site 宽度的 **整数倍** |
| **单元高度** | 通常是 Site 高度的 **整数倍**（1×、2×、3×） |

左下角小斜线常表示 **Site 的原点/朝向**，决定单元放进 Row 时怎么对齐（和 flip 有关）。

---

## 4. Tech LEF 里的 SITE 定义

Site 定义在 **Technology LEF（tech LEF / .tlef）** 里，例如：

```
/data/tech/tsmcn28_10lm5X2Y2ZUTRDL.VHV.tlef
```

典型 `SITE` 片段（概念示例）：

```text
SITE core
  CLASS CORE ;
  SYMMETRY X Y R90 ;
  SIZE 0.19 BY 1.4 ;
END core
```

### 4.1 三个关键字段

| 字段 | 含义 | 转行后端需要记什么 |
|------|------|-------------------|
| **SYMMETRY** | 单元可如何翻转/旋转 | `X` 沿 X 轴翻转；`Y` 沿 Y 轴翻转；`R90` 可 90° 旋转 |
| **SIZE** | Site 宽 × 高 | 第一个数是 **宽度**，第二个是 **高度** |
| **CLASS** | Site 类型 | `CORE` = 放标准单元的 core site |

**SYMMETRY 方向参数：**

| 参数 | 含义 |
|------|------|
| **X** | 可沿 X 轴翻转（左右镜像） |
| **Y** | 可沿 Y 轴翻转（上下镜像） |
| **R90** | 可 90° 旋转，摆放更灵活 |

> 初学不必背语法，能在 LEF 里 **找到 SITE、读出 SIZE** 即可。详见 [31 - 后端关键文件](./31-backend-file-formats-入门.md)、[32 - Data Setup](./32-data-setup-入门.md)。

---

## 5. 从 Site 生成 Row

有了 SITE 定义，Floorplan 阶段在 **Core Area** 内 **批量创建 Row**——相当于在芯片里画出一排排「停车道」。

![多行 Row 创建示意：相邻 Row 箭头方向交替](./assets/row-flip-abut.png)

| 步骤 | 做什么 |
|------|--------|
| 1 | 读 tech LEF，得到 site 宽高 |
| 2 | 在 core 区域内按 site 高度逐行生成 Row |
| 3 | 相邻 Row 设置 **abut + flip** |
| 4 | Placement 只能在 Row 上摆单元 |

Innovus 概念命令（了解即可）：

```tcl
floorPlan -site core -r <util> <aspect> ...
# 或 createRow / addRow 等，依 flow 脚本而定
```

---

## 6. Row 的方向：abut + flip（重要）

**每个 Row 都有自己的方向**（图中左侧小箭头）。工程上最常见规则：

> **相邻 Row 相互 abut（贴合）并且 flip（翻转）。**

![相邻 Row 翻转后共用电源轨，节省功耗资源](./assets/row-flip-abut.png)

### 6.1 为什么要 flip？

标准单元 **VDD 在上、VSS 在下**（或反之，取决于库定义）。翻转相邻 Row 后：

```
Row 0:  VDD ═══ [cells] ═══ VSS
Row 1:  VDD ═══ [cells] ═══ VSS   ← 翻转后，与 Row 0 的 VSS 可共用一条轨
Row 2:  VDD ═══ [cells] ═══ VSS
```

| 好处 | 说明 |
|------|------|
| **共用电源线** | 相邻行共享一根 VDD 或 VSS，省面积 |
| **节省 Power 资源** | 少铺重复电源轨，IR Drop 设计更简单 |
| **符合工艺习惯** | 与标准单元库电源在上下边界的定义一致 |

深入电源连接见 [28 - VDD 与 VSS §3](./28-vdd-vss-入门.md#3-标准单元里的-vdd--vss)。

---

## 7. 最基本 Place 规则：Snap to Row

> **所有 std cell 都必须 snap 到 Row 上面。**

| 规则 | 含义 |
|------|------|
| **Snap** | 单元原点对齐 Site 网格，不能「漂」在 Row 外 |
| **同 Row 等高** | 单倍高单元占 1 行；双倍高单元占 2 行 |
| **宽度整数倍** | 单元宽度 = N × site 宽度 |
| **不重叠** | 同行单元横向紧挨，不能压在一起 |

### 7.1 实际布局长什么样

Placement 完成后，在版图工具里能看到：一条条水平 Row，里面是宽度不一、**高度对齐** 的紫色标准单元块。

![Placement 后标准单元沿 Row 整齐排列](./assets/placement-rows-layout.png)

| 图中现象 | 含义 |
|----------|------|
| 水平条带 | Row |
| 竖线分割的矩形 | 各个 std cell（宽度不同 = 占不同个数 Site） |
| 高度完全一致（同行内） | 满足 snap 规则 |
| 宽度参差 | INV 窄、复杂门宽——都占整数个 Site |

---

## 8. 单倍高 vs 多倍高 Row

最常见的是 **单倍高（single height）Row**，对应库里大多数标准单元。

实际设计中还会遇到：

| 类型 | 高度 | 用途 |
|------|------|------|
| **Single height** | 1 × site 高 | 绝大多数组合逻辑、DFF |
| **Double height** | 2 × site 高 | 摆 2 倍高的 cell（复杂门、大驱动） |
| **Triple height** | 3 × site 高 | 摆 3 倍高的 cell |

![双倍高 cell 跨两行 Row；单倍高 cell 占一行](./assets/row-double-height-cell.png)

| 要点 | 说明 |
|------|------|
| **只创建整数倍高 Row** | 一般不允许 1.5 倍这种高度 |
| **双倍高 cell** | 纵向跨 2 行 Row，宽仍对齐 Site |
| **Floorplan 要预留** | Core 高度需能整除 row 高度，否则浪费面积 |

---

## 9. Row / Site / Cell 关系一图速记

```mermaid
flowchart TB
    TLEF["Tech LEF<br/>SITE 定义 SIZE / SYMMETRY"]
    ROW["Row 行<br/>Floorplan 创建"]
    SITE["Site 位点<br/>最小格子"]
    CELL["Std Cell<br/>snap 到 Row"]
    PL["Placement"]

    TLEF --> ROW
    SITE --> ROW
    ROW --> PL
    CELL --> PL
    PL -->|"宽度 = N × site 宽<br/>高度 = M × site 高"| ROW
```

```
Tech LEF:  SITE core  SIZE 0.19 × 1.4
              ↓
Floorplan:  ══ Row ══ Row ══ Row ══  （相邻 flip）
              ↓
Placement:  [INV][NAND2][  DFF  ][AOI21]…  （snap 对齐）
```

---

## 10. 初学者主次清单

### 必须掌握

- [ ] Site = 最小格子，Row = 一排 Site
- [ ] Row 是 Placement 基础，要先创建
- [ ] 所有 std cell 必须 **snap to row**
- [ ] 相邻 Row **abut + flip** 是为了共用电源轨
- [ ] Site 定义在 **tech LEF** 里

### 知道即可

- SYMMETRY 的 X / Y / R90 含义
- double / triple height row 的存在
- Innovus `floorPlan -site core` 里的 `site` 参数

### 暂不深究

- 手工写 LEF 创建 Row 的每条语法
- 不同工艺 site 名的命名规则

---

## 11. 面试速记

**Q：Row 和 Site 是什么关系？**

> Site 是最小布局单位，定义宽和高；Row 由一串 Site 横向组成，是标准单元摆放的「轨道」。单元宽度必须是 site 宽度的整数倍。

**Q：为什么 Placement 前要先有 Row？**

> Row 规定了单元能摆在哪、多高、多宽对齐。没有 Row，工具无法合法放置标准单元。Floorplan 阶段创建 Row，Placement 阶段往 Row 上 snap cell。

**Q：相邻 Row 为什么要 flip？**

> 标准单元电源在上下边界。翻转相邻行后，可共用 VDD/VSS 电源轨，节省面积和功耗布线资源。

**Q：Tech LEF 里 SITE 看什么？**

> 看 `SIZE`（宽×高）和 `SYMMETRY`（翻转/旋转对称性）。这是生成 Row 和判断 cell 能否放入的依据。

---

## 12. 延伸阅读

| 文档 | 说明 |
|------|------|
| [16 - Floorplan 入门](./16-floorplan-入门.md) | Row 在 Floorplan 全流程中的位置 |
| [12 - P&R 入门 §2.1](./12-pnr-入门.md#21-标准单元standard-cell) | 标准单元与 Row 直觉 |
| [28 - VDD 与 VSS §3](./28-vdd-vss-入门.md#3-标准单元里的-vdd--vss) | Row 与电源轨 |
| [36 - 标准单元库入门 §7](./36-standard-cell-library-入门.md#7-建库物理规则后端重点) | 单元等高、电源在上下 |
| [32 - Data Setup](./32-data-setup-入门.md) | 加载 tech LEF |
| [31 - 后端关键文件](./31-backend-file-formats-入门.md) | LEF 文件结构 |

---

> 参考资料：吾爱IC社区 · IC 后端训练营（Row/Site 专题）
