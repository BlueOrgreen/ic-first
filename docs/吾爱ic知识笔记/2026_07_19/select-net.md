# Innovus：`selectNet` 命令详解

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

输出并解释下面这条指令的含义：

```tcl
selectNet DTMF_INST/TDSP_CORE_INST/read_data
```

---

## 现象截图

![Innovus：selectNet 选中层次化 net](./images/select-net.png)

| 项 | 内容 |
|----|------|
| 命令 | `selectNet DTMF_INST/TDSP_CORE_INST/read_data` |
| 提示符 | `>`（Innovus / Encounter 类交互界面） |

---

## 解答

**`selectNet`** = 在设计数据库里 **选中（select）指定的 net**，通常会在 **GUI 版图窗口高亮** 这条线网，方便目视查看走线路径、所在金属层、与邻居的距离等。

它本身 **不改网表、不改时序、不布线**，只是「把这条网挑出来看 / 供后续命令操作」。

---

## 1. 整句拆解

```tcl
selectNet DTMF_INST/TDSP_CORE_INST/read_data
```

| 部分 | 含义 |
|------|------|
| `selectNet` | 选中一条（或多条）**net（线网）** |
| `DTMF_INST/TDSP_CORE_INST/read_data` | 要选中的 **层次化 net 全名** |

---

## 2. Net 名字怎么读

```
DTMF_INST / TDSP_CORE_INST / read_data
    │              │              │
 顶层实例      子模块实例      信号名
```

| 段 | 含义 |
|----|------|
| `DTMF_INST` | 顶层下的 DTMF 模块实例 |
| `TDSP_CORE_INST` | 其内部 TDSP core 实例 |
| `read_data` | 该层次上的 `read_data` 信号网 |

名字必须与设计/网表中的层次路径一致；写错会选不中或报找不到对象。

与 [setAttribute shield_net](./setattribute-shield-net.md) 用的是 **同一条 net**——常见流程是：先 `selectNet` 在 GUI 里看清它，再设 shielding 等属性。

---

## 3. 这条命令在做什么（用途）

| 用途 | 说明 |
|------|------|
| **GUI 高亮** | 版图上突出显示该 net 的走线 |
| **目视检查** | 看是否长平行、是否靠近 aggressor、层跳是否合理 |
| **配合后续命令** | 有的流程对「当前选中对象」做操作（视脚本/GUI 而定） |
| **SI / timing 调试** | 对 hold/crosstalk 可疑网先定位再分析 |

**不是：**

- 不是 `setAttribute`（不写属性）  
- 不是 `route`（不重新布线）  
- 不是 `report_timing`（不出时序报告）  

---

## 4. 相关命令对照

| 命令 | 作用 |
|------|------|
| `selectNet <net>` | 选中 net |
| `deselectAll` / 清除选择 | 取消当前选择（名称因版本略有差异） |
| `selectInst` / `selectCell` 等 | 选中 instance 等其他对象 |
| `getAttribute -net ...` | 查 net 属性（不依赖是否 select） |
| `setAttribute -net ...` | 给 net 设属性 |

成对调试示例：

```tcl
selectNet DTMF_INST/TDSP_CORE_INST/read_data
# GUI 中观察走线 ...
setAttribute -net DTMF_INST/TDSP_CORE_INST/read_data -shield_net VDD
getAttribute -net DTMF_INST/TDSP_CORE_INST/read_data
```

---

## 5. 面试一句话

> `selectNet <hier_net>` 在 Innovus 中选中并高亮指定层次化线网，用于 GUI 观察与调试；本身不改变设计，常与属性设置、SI 排查配合使用。

---

## 延伸阅读

- [本目录 · setAttribute / shield_net](./setattribute-shield-net.md)
- [本目录 · DFM 与 SI](./dfm-and-si.md)
- [面试汇总 · Instance / Cell / Leaf Name](../../面试汇总/02-instance-cell-leaf-name.md)
