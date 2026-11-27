# Powerplan GUI：打 Power Stripe / Follow Pin

> 工具：Cadence Innovus  
> 来源：GUI 截图整理（Add Stripes / SRoute）

---

## 总览

| 图 | GUI | 做什么 |
|----|-----|--------|
| 图一、图二 | **Add Stripes** | 打 **Power Stripe**（M8 竖直 + M9 水平） |
| 图三～图五 | **SRoute** | 打 **Follow Pin**（Basic / Advanced / Via Generation） |

```
Add Stripes（高层送电）
        ↓
SRoute → Follow Pins（接到 std cell PG pin / rail）
        ↓
verifyConnectivity / verify_PG_short …
```

对应 Tcl 概念：`addStripe`、`sroute`（follow pin）。  
命令侧合集见：[powerplan-commnad.md](../命令集合/powerplan-commnad.md)

---

## 一、打 Power Stripe（图一、图二）

菜单/面板：**Add Stripes — eda**（Main / Basic 页）。

### 图一：M8 竖直 Stripe

![Add Stripes：M8 Vertical](./images/add-stripes-m8-vertical.png)

| 项 | 图中设置 | 含义 |
|----|----------|------|
| **Net(s)** | `VDD VSS` | 电源、地各打 stripe |
| **Layer** | **M8(8)** | 在 Metal8 上 |
| **Directions** | **Vertical** | 竖直条带 |
| **Width** | `6` | 线宽 |
| **Spacing** | `2` | 同一 set 内 VDD–VSS 间距 |
| **Set-to-set distance** | `30` | 相邻一组 stripe 的间距（pitch） |
| **Stripe Boundary** | **Core ring** | 在 core ring 范围内布 |
| **Start from** | **Left** | 从左侧开始排 |
| **Relative … Start** | `1` | 相对 core 起点偏移 1 |

### 图二：M9 水平 Stripe

![Add Stripes：M9 Horizontal](./images/add-stripes-m9-horizontal.png)

| 项 | 图中设置 | 含义 |
|----|----------|------|
| **Net(s)** | `VDD VSS` | 同上 |
| **Layer** | **M9(9)** | 在 Metal9 上 |
| **Directions** | **Horizontal** | 水平条带 |
| **Width / Spacing** | `6` / `2` | 同图一 |
| **Set-to-set distance** | `30` | 同图一 |
| **Stripe Boundary** | **Core ring** | 同图一 |
| **Start from** | **Bottom** | 从底边开始排 |
| **Relative … Start** | `1` | 相对 core 起点偏移 1 |

### Stripe 两图对照

| | **图一** | **图二** |
|--|----------|----------|
| 层 | M8 | M9 |
| 方向 | Vertical | Horizontal |
| 起点 | Left | Bottom |
| 网 / 宽距 / pitch | VDD VSS；W=6 S=2；set-to-set=30 | 相同 |

> 典型 mesh：一层竖 + 一层横，交叉处再靠 via 连通，形成供电网格。

点 **Apply / OK** 生成 stripe（等价于配置好的 `addStripe`）。

---

## 二、打 Follow Pin（图三、图四、图五）

面板：**SRoute — eda**。Follow pin = 把 std cell 的 PG pin 接到行上电源轨 / 接到已有 PG 结构（供电「最后一跳」）。

### 图三：Basic — 勾选 Follow Pins

![SRoute Basic：Follow Pins](./images/sroute-followpin-basic.png)

| 项 | 图中设置 | 含义 |
|----|----------|------|
| **Net(s)** | `VDD VSS` | 对电源地做 special route |
| **Follow Pins** | ✓ | **打开 follow-pin 模式** |
| **Top Layer** | `AP(11)` | 换层上限 |
| **Bottom Layer** | `M1(1)` | 换层下限（常接 M1 rail/pin） |
| **Allow Jogging** | ✓ | 允许拐弯 |
| **Allow Layer Change** | ✓ | 允许换层 |
| **Power Domain** | **All** | 全设计 |
| **Delete Existing Routes** | ✗ | 不先删已有 special route |

其它（Block Pins、Pad Rings…）本图未勾，专注 Follow Pins。

### 图四：Advanced — Follow Pins 细节

![SRoute Advanced：Follow Pins](./images/sroute-followpin-advanced.png)

| 项 | 图中设置 | 含义 |
|----|----------|------|
| **Connect Only to Pins with Width** | ✗（值 0） | 不按宽度过滤 pin |
| **Connect Only to Pins on Layer** | ✗ | 不限定只连某层 pin |
| **Max Via Size at Stripe Crossover** | Scale 100% / Height 100 | stripe 交叉处 via 尺寸比例 |
| **Target Selection** | Ring Pin / Block Pin / Block Ring / Pad Ring / Ring / **Stripes** 均 ✓ | 允许接到这些 PG 目标 |
| **Extension Control** | **None** | 不做额外延伸到边界/pad 等 |

### 图五：Via Generation — 连到 Stripe

![SRoute Via Generation：连 Stripe](./images/sroute-via-generation-stripe.png)

| 项 | 图中设置 | 含义 |
|----|----------|------|
| **Crossover Top / Bottom** | AP(11) / M1(1) | 交叉连通的 via 堆栈层范围 |
| **Target Top / Bottom** | AP(11) / M1(1) | 打到目标时的 via 层范围 |
| **Make Via Connections To → Stripe** | ✓ | **对 Stripe 打 via**（跟电源条连通） |
| Pad Ring / Block Pin / Follow Pin 等 | ✗ | 本页重点在 Stripe |

> 图五配合 follow pin / stripe 流程：在 M1～AP 范围内生成接到 **Stripe** 的 via。

### Follow Pin 三页怎么配合

```
Basic：勾 Follow Pins，定网、换层范围（M1～AP）
        ↓
Advanced：目标含 Stripes/Ring…，Extension=None
        ↓
Via Generation：Make Via → Stripe，层栈 M1～AP
        ↓
OK / Apply → 生成 follow-pin + 相关 via
```

---

## 操作顺序建议

```
1. globalNetConnect（逻辑绑定 VDD/VSS）
2. Add Ring（若流程需要）
3. Add Stripes：图一 M8 竖 + 图二 M9 横
4. SRoute Follow Pin：图三～图五
5. verifyConnectivity / verify_PG_short / verify_drc
```

重做时可先：

```tcl
editDelete -shape STRIPE
editDelete -shape FOLLOWPIN
```

见 [powerplan-commnad.md §B](../命令集合/powerplan-commnad.md)。

---

## 一句话

> **图一图二 Add Stripes = 在 M8 竖、M9 横打 VDD/VSS 电源条；图三～五 SRoute = Follow Pin 接到 PG，并用 Via Generation 打到 Stripe。**

---

## 相关笔记

- [命令集合 · Powerplan](../命令集合/powerplan-commnad.md)
- [sroute](../吾爱ic知识笔记/2026_07_21/sroute-special-route.md)
- [Ring / Stripe / Pin / Rail](../吾爱ic知识笔记/2026_07_16/powerplan-ring-stripe-pin-rail.md)
- [Powerplan 任务](../吾爱ic知识笔记/powerplan/powerplan-task.md)
- [Innovus 快捷键](./shortcuts.md)
