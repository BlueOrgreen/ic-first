# M1.EN.9：Via 包边不够 → Place 前拉大 cell edge spacing

> 日期：2026-09-17  
> 来源：吾爱IC 课件 Calibre DRC（I-186）+ 学习问答整理（TSMC12nm）  
> 阶段：Place 前约束 / Physical DRC  
> 对应掌握点：place 前定义 **cell edge type** 与 **cell edge spacing**

---

## 问题

`M1.EN.9` 这类 DRC 是什么？本质卡在哪？怎么用 Innovus 对指定 cell 拉大间距来修？

---

## 一句话

> **本质是 VIA 到包边 M1 的 enclosure 不够（不是 via space）。**  
> 相邻 std cell 贴太近时，via 落在金属长边旁，侧向包边被吃掉。Place 前给危险边定义 **edge type**，再用 **`specifyCellEdgeSpacing`** 把相邻 cell 拉开。

---

## 1. 这条 DRC 是什么

课件完整页（Calibre 版图 + RVE + 规则示意）：

![Calibre DRC：M1.EN.9（课件 I-186）](./images/calibre-drc-m1-en9-slide.png)

三栏对照：

| 位置 | 看什么 |
|------|--------|
| **左** | Calibre 版图：红/紫金属、via；黄线标出违例处（via 贴着 M1 长边） |
| **中** | RVE Results：`Check M1.EN.9` 被点开；本例 **Results = 1**（这一条 enclosure） |
| **右** | 规则卡通：只查 via **#2、#3** 被 M1 **PRL 长边** 包住 |

规则示意（右栏放大）：

![M1.EN.9：via 阵列与 M1 PRL 包边](./images/m1-en9-via-enclosure-prl.png)

规则名 **`M1.EN.9`**：Metal1 对 via 的 **enclosure（包边）**，而且是带 **PRL（Parallel Run Length）** 的那一档。

图在说：一条宽 `W1`、长 `L` 的 M1 里打了 `#1～#4` 四颗 via。

| 符号 | 含义 |
|------|------|
| **D1 / D1'** | via 到 M1 **上下长边** 的金属余量 |
| **PRL 边** | 金属与 via 阵列平行走的那两条长边 |
| **只查 #2、#3** | 阵列**内部** via 的侧向包边；两头 `#1、#4` 归 EOL / 别的 `M1.EN.*` |
| **P** | `#4` 线尾小凸起，端头几何可以不规则 |

**DRC checks VIA (only #2, #3) enclosure by the metal PRL edge** = 只查中间 via 有没有被 M1 长边包够。

和邻近规则的差别：

| 规则 | 查什么 |
|------|--------|
| **M1.EN.9（本图）** | 中间 via → M1 **长边** 包边 |
| Via space / Cut_EOL | via↔via、via↔线尾 **间距** |
| 普通 enclosure | 每颗 via **四周** 最小 overlap |

---

## 2. 本质：VIA 到包边 metal 间距不够

先进节点 cell 很矮、M1 很挤。两颗 std cell **abut（贴边）** 时：

```
cell A 里的 VIA  ──距离太近──►  cell B（或邻行）的 M1 长边
                 enclosure < D1
```

不是 via 和 via 撞了，是 **via 贴着金属边**，包边 `D1` 不够。把 **相邻 cell 间距拉大**，中间多出一截金属/空隙，enclosure 就能满足。

典型场景：via 阵列打在 M1 stripe / pin 上，cell 对贴或邻行翻转后，中间那颗 via（图里 #2、#3）最容易中招。

---

## 3. 修法：Place 前做 cell edge 约束

Innovus 可以对任意 cell 定义 **cell edge type**，再对 **不同 type 的边** 设 spacing。必须在 **place 前** 设好，placer 才会按约束留缝；place 完再加，已经贴死，只能 ECO 硬挪。

### 命令模板

```tcl
specifyCellEdgeSpacing GROUP1 GROUP2 2

specifyCellEdgeType -cell A -top    GROUP1 -range 0 0.2
specifyCellEdgeType -cell A -bottom GROUP2 -range 0.4 0.6
specifyCellEdgeType -cell B -top    GROUP2 -range 0.4 0.6
specifyCellEdgeType -cell B -bottom GROUP1 -range 0 0.2
```

### 两条命令分别干什么

| 命令 | 作用 |
|------|------|
| **`specifyCellEdgeType`** | 给某颗 cell 的某一边（top/bottom/left/right）打上 **GROUP 名**；`-range start end` 只标这条边上 **via 贴边的那一段**（不必整条边都拉开） |
| **`specifyCellEdgeSpacing GROUP1 GROUP2 2`** | 当 **GROUP1 边对着 GROUP2 边** 时，最小间距为 **2**（设计单位，常见 μm） |

例中分组：

```
        A.top    = GROUP1  (range 0～0.2)     ← via 靠近这段边
        A.bottom = GROUP2  (range 0.4～0.6)
        B.top    = GROUP2  (range 0.4～0.6)
        B.bottom = GROUP1  (range 0～0.2)
```

邻行 std cell 常 **MY 翻转**，A 的 top(GROUP1) 会对上 B 翻转后的 top(GROUP2)，于是吃到 `GROUP1–GROUP2` 的 spacing=2，placer 不会把这两段危险边贴死。

`-range` 的意义：只约束 **via 所在的窗口**，避免整颗 cell 四周无谓留白、浪费面积。

### 建议顺序

```
标定哪些 cell / 哪段边 via 贴边（对照 M1.EN.9 违例坐标）
        ↓
specifyCellEdgeType（GROUP 名 + range）
        ↓
specifyCellEdgeSpacing GROUP1 GROUP2 <间距>
        ↓
place_opt_design
        ↓
Calibre / verify_drc 复查 M1.EN.*
```

| 注意 | 说明 |
|------|------|
| **place 前** | 与 [项目要点 #12](../jl/t12nm-maia-cpu-project.md) 一致 |
| **对症 cell** | 按违例里的 cell 名（或同类 lib cell）设，不要无差别给全库加很大 spacing |
| **间距取值** | `2` 是示例；以 rule deck 的 `D1` / 实测 enclosure 缺口为准 |
| **place 后仍有零星** | 再局部挪 cell + `ecoRoute`，与普通 via enclosure ECO 相同 |

---

## 面试速答

**Q：M1.EN.9 是什么？怎么修？**  
> 是 M1 对 via 阵列**内部颗**的长边包边（PRL enclosure），本质是 **VIA 到包边 metal 不够**。相邻 cell 贴太近会触发。Place 前 `specifyCellEdgeType` 给危险边分段打 GROUP，再用 `specifyCellEdgeSpacing` 拉开，比事后一条条 ECO 干净。

---

## 相关笔记

- [简历：T12nm 掌握要点 #12 cell edge](../jl/t12nm-maia-cpu-project.md)
- [Floorplan：Base Layer DRC 与 checkPlace](./floorplan-base-layer-drc-checkplace.md)
- [Block Halo / Placement Blockage](../../T12nm/floorplan/block-halo-placement-blockage.md) —— 另一种「place 前先留空」，对象是 Macro 通道
- [T12nm 总览](../../T12nm/sum.md)
- [Via enclosure 与加不上 Power Via](../2026_08_08/drc-cannot-add-power-via.md)
