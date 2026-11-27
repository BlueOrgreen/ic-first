# 从 path 判断 Macro 摆错

> 日期：2026-09-18  
> 来源：学习问答整理  
> 阶段：Floorplan / Placement / PreCTS

---

## 问题

怎么从 path 判断「摆错了」？打开最差几条后看 Startpoint / Endpoint 名字、Delay 构成、GUI 高亮；以及和总表怎么对照。

---

## 一句话

> 一条 path 就是「谁发给谁」。Macro 摆没摆对，看这「谁→谁」是不是同一座逻辑岛、中间那截是不是被 **距离（net delay）** 撑长了。总表只负责告诉你该打开哪一组。

---

## 打开最差几条

```tcl
report_timing -path_group reg2mem -max_paths 20 -nworst 1
report_timing -path_group mem2reg -max_paths 20 -nworst 1
```

报告头里两行名字就是起点和终点：

```text
Startpoint: u_vcpu/u_cpu/u_ananke_ifu/.../pc_reg_31_/Q
Endpoint:   u_vcpu/u_cpu/u_ananke_dcu/.../u_dcache_ram/A[5]
Path Group: reg2mem
```

| Path group | 方向 | 口语 |
|------------|------|------|
| **reg2mem** | FF 的 Q → SRAM 的地址/数据/写使能 | 写口、地址口 |
| **mem2reg** | SRAM 的 Q → FF 的 D | 读口 |

层次名里的 `ifu`、`dcu`、`tlb`、`l2` 就是模块归属。后面三件事都围着这两行转。

---

## 1. 名字对不对（跟没跟错岛）

把 Startpoint 和 Endpoint 的模块名对一下。

| 起点 | 终点 | 含义 |
|------|------|------|
| `…ifu…_reg/Q` | `…ifu…sram…` | 同岛，Macro 跟对了 |
| `…ifu…_reg/Q` | `…dcu…sram…` | 跨岛：IFU 的触发器在打 DCU 的 Memory |
| 左下角一颗 SRAM | 右上角另一颗 SRAM | `mem2mem`，两块相关 Macro 被拆开了 |

这不是说网表连错了，网表本来就可能跨模块；**Floorplan 的责任是：经常说话的两端，物理上也要挨着。** 名字对不上，就是 Macro 跟错了逻辑团。

对照原则：Macro **靠边**、**pin 朝 core**、同一模块的 SRAM **成组**（IFU 的跟 IFU，DCU 的跟 DCU）。Timing 只是把「谁跟谁该近」量化出来。

---

## 2. Delay 构成：线撑的还是门撑的

打开同一条 path 的点名表，看每一行的 **Incr**：

- 点名是 **cell 输出脚**（`/Q` `/Y` `/ZN`）→ 这一截是 **cell delay**
- 点名是 **net**，或 Incr 很大却几乎没有逻辑门 → 这一截是 **net delay**

| 形态 | 报告里像什么 | 根因 | 修法 |
|------|----------------|------|------|
| **Placement / Floorplan 问题** | FF 和 SRAM 中间几乎没有组合逻辑，却有一截很长的 net | 距离远，或 pin 背对 core | 挪 Macro / 翻 pin |
| **逻辑锥问题** | FF 后面一串 AND/MUX/AOI，每段 net 都很短 | 路径本身深 | sizing / 减逻辑；挪 Macro 治不好 |

pre-CTS 还是理想时钟，clock delay 接近 0，**看到的 Arrival 几乎全是 data path**。这时看 net vs cell 特别干净。

`optDesign` 插 buffer 只是把长线切成几段，根还在 Macro。

---

## 3. GUI 高亮：是不是飞过整个 core

Innovus 里把这条 path Highlight 到版图上：

| 看到什么 | 判断 |
|----------|------|
| 一端是一簇 std cell，另一端是对角的 SRAM，中间一条飞线 | Macro 该挪到那簇 cell 旁，**出 pin 朝那一簇** |
| 两端已经挨着、线还是违例 | 回到第 2 步，多半是 cell delay，不是摆放 |
| SRAM 贴边了，但 pin 朝 die 外、线要绕一圈才进 core | 名字对、距离也近，**朝向错了**，翻转 Macro |

---

## 和总表怎么对照

`timeDesign` 的 Setup 表里，**all 的 WNS 一定等于某一个 path group 的 WNS**（最差那条属于哪一组，all 就显示那一组的值）。先看谁等于 all，再 `report_timing` 打开那一组。

| 若 all WNS 等于 | 这条 path 是 | Macro 摆放？ |
|-----------------|--------------|----------------|
| **reg2mem** | FF → SRAM pin | 是，若 net delay 主导 |
| **mem2reg** | SRAM Q → FF | 是，若 net delay 主导 |
| **mem2mem** | SRAM → SRAM | 是，相关 Macro 太远 |
| **reg2reg** | FF → FF | 否，std cell / 拥塞 |

用 2026-08-04 报告当例子：

| Group | WNS | 它在说什么 |
|-------|-----|------------|
| **all = −0.163** | 等于 **reg2mem** | 全芯片最差一条是 FF→Memory，**先打开 reg2mem 做上面三件事** |
| reg2reg −0.073，TNS −67，四千多条 | 总量在 FF↔FF | 不是 Macro 主因；Macro 即使摆对，std cell 仍可能大面积浅违例 |
| mem2reg +0.013 | 读口过了 | 这块 SRAM 的读侧不用动 |
| mem2mem N/A | 没有这类 path | 不是「已收敛」，是没有 |

对照口诀：

- **WNS 被 mem 组拖住 + 最差 path 是长 net** → 回 Floorplan 挪 Macro / 翻 pin  
- **WNS 浅、TNS 在 reg2reg** → Macro 大体对，去拥塞、sizing、插 buffer  
- **mem 组干净，但 Macro pin 侧 congestion 红** → timing 还没爆，朝向或通道已经有问题，route 后 delay 会再变差  

2026-09-04 placement：`reg2mem` 只有 −0.001，`in2mem` 还是正 slack → **当时 Memory 通路没有摆放问题**；该盯 `reg2reg` / `in2reg` 和 fanout，不是 Macro。

---

## 面试速答

**Q：打开 timing path 怎么判断 Macro 摆错了？**  
> 看 Startpoint/Endpoint 模块名是否同岛；看 Incr 是 net delay 还是一长串 cell；再高亮到版图看是否飞线。总表 all WNS 等于哪一组，就先打开哪一组。

---

## 相关文档

- [Place 后用 timing 验 Macro 摆放](./placement-timing-check-macro.md)
- [摆放与优化 Floorplan](./floorplan-place-and-opt.md)
- [WNS/TNS path group 报告分析](../2026_08_04/wns-tns-pathgroup-report-analysis.md)
- [Placement 后 timeDesign -preCTS（2026-09-04）](../placement/placement-timedesign-prects-0904.md)
- [pre-CTS reg2reg Setup 报告](../../timing分析/prects-reg2reg-setup-launch-capture.md)
- [T12nm：Macro 摆放](../../T12nm/floorplan/macro-placement.md)
