# Powerplan

> 日期：2026-07-28  
> 来源：学习 / 项目脚本整理

---

## 做什么事情

| 步骤 | 内容 |
|------|------|
| 1 | 做 **Powerplan**（VDD/VSS、Via、Follow pin） |
| 2 | **Verify** 检查连接（open / short） |
| 3 | **Calibre DRC**：streamOut → `make merge` → `calibredrc` → 开 merged + layerprops → nmDRC → Innovus **start RVE** |

---

> 重点： 怎么拿到电、路线图、macro怎么供到电、memory怎么供到电、画出各种电源网络

（）

## 执行步骤

### 1. 做 Powerplan -》 形成 power mesh

设置 **VDD / VSS**、打 **Via**、设置 **Follow pin**（通常 M1 横向，接纵向高层 stripe）。

相关：[Follow Pin 与 M8/M9](./follow-pin-m1-m8-m9.md)、[物理供电路径](./physical-power-path.md)

### 2. Verify 验证

检查电源/地是否有 **open** 或 **short**（如 `verifyConnectivity`、`verify_PG_short` 等）。

相关：[Net Floating](./net-floating.md)、[命令集合 · verify](../../命令集合/verify-connectivity-special-vdd.md)

### 3. Floorplan / Powerplan 后用 Calibre 查 DRC（怎么检查）

整体顺序（按项目目录）：

```
工作目录脚本 streamOut → GDS
        ↓
calibre/merge：make merge → innovus/data 下 merged
        ↓
calibre/drc：make clean（可选）→ calibredrv
        ↓
打开 Calibre：Open Layout = merged；Load layerprops
        ↓
Verification → nmDRC（选 encrypt rule）
        ↓
Innovus Calibre 菜单 → start RVE，加载 results
```

#### 逐步操作

| # | 做什么 | 说明 |
|---|--------|------|
| **1** | 在**工作目录**用脚本先输出 **GDS** | Innovus 侧 `streamOut`（见下 3.1），得到未 merge 的 GDS |
| **2** | 去 **`calibre/merge`** 目录，执行 **`make merge`** | 在 **`innovus/data`**（或项目约定的 data）下生成 **merged** 文件 |
| **3** | 去 **`calibre/drc`** 目录（可先 **`make clean`** 清缓存），终端输入 **`calibredrc`** | 启动 / 进入 Calibre DRC 相关环境 |
| **4** | 打开 Calibre 软件后，**Open layout file** | 加载 **`innovus/data`** 下刚 merge 好的文件 |
| **5** | **Load layer property** | 加载根目录 **`/data/tech/drc`** 下的 **`forDRV.layerprops`**（层显示属性） |
| **6** | 菜单 **Verification → nmDRC** | 选择 **`calibre/drc`** 下面的 **encrypt** 规则文件 |
| **7** | 回到 **Innovus**，Calibre 菜单下点 **start RVE** | 加载 **`calibre/drc`** 目录下的 **results** 文件，在 PR 里看违例 |

要点：

- **streamOut 的 GDS ≠ 最终 DRC 输入**；要先 **merge** 成完整版图再 DRC  
- `make clean` 避免旧 results / 缓存干扰重跑  
- RVE = 在 Innovus 里浏览 Calibre 结果，便于对着版图改  

在 Innovus 里加载 Calibre 集成脚本见：[powerplan-commnad.md §C](../../命令集合/powerplan-commnad.md)

#### 3.1 输出未 merge 的 GDS2：`streamOut`

Innovus 里导出的是 **本 block / 当前 design 的 GDS**，一般是 **未与其它 IP/std cell 库 merge** 的版本。

> 注：`streamOut` 属于流程末段导出版图，常接在 route / chipfinish 之后；不一定属于 Powerplan 本体，但项目脚本里常放在同一套实现脚本中。Floorplan/Powerplan 阶段若要查 DRC，同样走「先出 GDS → merge → Calibre」这条链。

```tcl
#===== output gds2 =====
setStreamOutMode -version 600
setStreamOutMode -textSize 0.1
setStreamOutMode -virtualConnection true
setStreamOutMode -uniquifyCellNamesPrefix true
setStreamOutMode -SEviaNames true

streamOut ../data/cortexa7core.gds2 \
  -mapFile /data/tech/gdsout_5X2Y2Z_innovus.map \
  -libName DesignLib \
  -units 1000 \
  -mode ALL
```

**先设导出模式 `setStreamOutMode`：**

| 命令 | 含义 |
|------|------|
| `-version 600` | 输出 GDSII 版本（6.00） |
| `-textSize 0.1` | GDS 里文字标注大小 |
| `-virtualConnection true` | 导出 **虚连接**（便于 LVS 看逻辑连通） |
| `-uniquifyCellNamesPrefix true` | cell 名加前缀去重，避免冲突 |
| `-SEviaNames true` | 按 SE via 命名规则写出 via 名 |

**再执行 `streamOut`：**

| 参数 | 含义 |
|------|------|
| `../data/cortexa7core.gds2` | 输出路径与文件名 |
| `-mapFile …/gdsout_…_innovus.map` | **层映射**：Innovus 层名 ↔ Foundry GDS layer/datatype |
| `-libName DesignLib` | GDS 库名 |
| `-units 1000` | 通常 **1000 DBU = 1 μm**（1 DBU = 1 nm） |
| `-mode ALL` | 导出全部对象 |

一句话：配好 mode 后，用 map 文件把 design 写出为 `cortexa7core.gds2`（**未 merge**）。

#### 3.2 结果查看与常见修复（via 包边等）

![Calibre DRC Results：cortexa7core，共 2260 条](./images/calibre-drc-cortexa7core-results.png)

图中颜色标注的是不需要看的指标（带 S 的、带 DN 的、带 PO.W 都可忽略）。

排查出：**VIA 包边（enclosure）问题** 时，常见原因之一是 **打孔太密**（via 过密 → 金属包不住 / 间距不够）。

##### 办法 A：执行 via 定义脚本，让打孔不再密集（优先尝试）

![source innovus_via_defint.tcl](./images/innovus-via-defint-source.png)

在 Innovus 里执行项目提供的 via 定义脚本，调整可用 via / 打孔策略，使后续打 power via **不再过于密集**：

```tcl
source /data/scripts/innovus_via_defint/innovus_via_defint.tcl
```

| 项 | 说明 |
|----|------|
| 脚本路径 | `/data/scripts/innovus_via_defint/innovus_via_defint.tcl`（以机房实际路径为准） |
| 作用 | 加载 / 重定义 via 规则（via definition），改善 **打孔密度**，减轻包边类 DRC |
| 时机 | Powerplan 打 via / 重打 power **之前**，或清掉旧 STRIPE/FOLLOWPIN 之后、重新打孔之前 |

> 同目录下常有 `innovus_hilite/` 等辅助脚本；本步核心是 **`source …/innovus_via_defint.tcl`**。

##### 办法 B：删除旧 power 后重打

若仍有包边违例，可 **清掉再重建** PG 几何：

```tcl
editDelete -shape STRIPE      # 删除 power stripe
editDelete -shape FOLLOWPIN   # 删除 follow pin
```

再按 GUI/脚本重打 Stripe、Follow pin、via（见 [Powerplan GUI](../../innovus/powerplan-gui.md)）。建议在 **source via_defint 脚本之后** 再重打，避免又打得过密。

相关：[26 - GDS 入门](../../26-gds-入门.md)、[Powerplan 查 DRC 的目的](./powerplan-drc-purpose.md)、[ChipFinish 是什么](../chipFinish/what-is-chipfinish.md)、[25 - Physical Verification](../../25-physical-verification-入门.md)、[命令集合 · editDelete](../../命令集合/powerplan-commnad.md)

---

## Tips：钉钉延伸阅读

Powerplan / Calibre DRC 排查与修复，建议在钉钉阅读下列文章：

1. **Innovus Powerplan DRC 问题及其修复教程**
2. **Calibre DRC 全面解析及修复方法**
3. **A7 修复 DRC 方法介绍**
4. **怎么在pr工具中打开calibre**

