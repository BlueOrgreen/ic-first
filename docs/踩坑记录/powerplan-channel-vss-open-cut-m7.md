# Powerplan：channel 中 VSS Open（VDD 正常）——M7 没下到 M1，切旁边 M7 VSS 补孔

> 日期：2026-08-30  
> 来源：实操踩坑记录  
> 阶段：Powerplan（Stripe / 打孔）  
> 设计：cortexa7core（Innovus 20.16）

---

## 问题

> 原话：做 powerplan 时，在 2 个 memory 之间的 channel，存在 VSS open，但是 VDD 是正常的。经排查是 channel 之间没有高层 M7 到 M1 下来，因此我的解决方案是从旁边的 M7 处切一根 VSS 下来，然后跟高层和 M1 打孔连接起来，从而解决 VSS open 的问题。

一句话：**channel 里 VSS 的 M1 rail 头上没有 M7 竖线下来**（VDD 有）→ VSS 电气开路。

---

## 现象与定位

| 项 | 内容 |
|----|------|
| 位置 | 两个 memory 之间的 channel |
| 症状 | **VSS open，VDD 正常**——同一 channel 一好一坏 |
| 排查结论 | channel 内**没有 M7 下到 M1 的通路**：VSS rail 只在 M1 横穿，上方缺 M7 竖线 |

**「VDD 正常、VSS open」这个不对称本身就是判据**：

| 症状组合 | 指向 |
|----------|------|
| VDD / VSS **都 open** | 先查逻辑绑定——漏 `globalNetConnect`（见相关坑） |
| **一个 open 一个正常** | 物理落位问题——某根 stripe / via 链没到位（本例） |

---

## 原因机理（补充理解）

channel 里 VSS 想上电网，得有这条竖向通路：

```
M8  ════════════════   上层网格（粗条带）
        │ via8
M7  ────┤  VSS 竖向 stripe   ← 本例缺的就是这根（VDD 那根恰好落进了 channel）
        │ via 链 M7→…→M1
M1  ════╧═════════════  VSS rail（follow pin，横穿 channel）
```

- M1 rail（follow pin）只在 row 方向**横**穿 channel，自己不带上去的孔——**竖向 M7 才是把 rail 挂上网格的桥**；
- `addStripe` 是 VDD/VSS **成对等间距**从边上一路铺过来（本项目 M7：`-set_to_set_distance 10`），**不会为 channel 特地对齐**：VDD 那根恰好穿过 channel，VSS 那根恰好落在 memory 上 / 没进来 → 一好一坏；
- memory 自身头顶另有 PG strap 不受影响，唯独这段 channel 的 VSS 成了孤岛 → open。

---

## 修复过程

| 步骤 | 操作 | 要点 |
|------|------|------|
| ① 切 | 从**旁边的 M7** 处切一根 VSS 下来 | `editDelete -shape STRIPE` 切/删段（见 [Powerplan GUI](../innovus/powerplan-gui.md)），或 GUI 选中后切割 |
| ② 引 | 把切下来的 VSS 拉进 channel | GUI 选中拖**端头手柄**拉长；或删了重打 `-nets {VSS}`、`-start_offset` 对准原位、`-extend_to design_boundary` |
| ③ 孔 | 新引的这根**向上接高层（M8）、向下接 M1 rail** | `editPowerVia -top_layer M8 -bottom_layer M7` 补上层，M7→M1 段补齐（选项以 20.16 手册为准） |
| ④ 复查 | 连通性 + PG short | 见下 |

修复后复查（与 [08-27 channel VSS 坑](./powerplan-channel-vss-via.md) 同口径）：

```tcl
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VSS
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VDD
verify_PG_short -no_routing_blkg
```

期望：channel 内 VSS open 清零、无 PG short，GUI 里这根新 VSS 与 M8、M1 都能看到孔。

---

## 经验总结

| 要点 | 内容 |
|------|------|
| 现象 | channel 中 VSS open，**VDD 正常** |
| 根因 | channel 内没有 M7 下到 M1 的竖向通路（VSS 那根 stripe 没落进 channel） |
| 修复 | 从旁边 M7 **切一根 VSS 下来**引进 channel，向上接高层、向下接 M1 打孔闭合 |
| 判据 | VDD/VSS 一个好一个坏 → 物理落位；两个都坏 → 先查 `globalNetConnect` |
| 通用规律 | memory channel 是 stripe 等间距落位的**盲区**——powerplan 后按网分别高亮（VSS 单独过一遍），别只看 violation 总数 |

一句话：

> **channel 里的 rail 靠竖向 stripe 当桥；VDD 正常、VSS open = 落位问题不是逻辑问题——缺哪根补哪根：切旁边同网 stripe 引下来，上下打孔闭合。**

---

## 相关笔记

- [Powerplan：channel 中 VSS 大量 violation（08-27）](./powerplan-channel-vss-via.md) —— 姊妹坑：同是 channel VSS open，根因是打孔被 M8 VDD 挡（M9→M8→M7→M1 分层阶梯下孔）
- [Powerplan VDD Open（漏 globalNetConnect）](../吾爱ic知识笔记/排查记录/powerplan-vdd-open-missed-globalnetconnect.md) —— 「两个网都 open」的另一种根因：逻辑绑定
- [Powerplan 实操命令实录（0830）](../吾爱ic知识笔记/operation/0830/powerplan-commands.md) —— 本次实操的 stripe / sroute 脚本与 M8/M9 未打 via 排查
- [Powerplan GUI](../innovus/powerplan-gui.md) —— `editDelete -shape STRIPE` / `editDelete -shape FOLLOWPIN`
- [verifyConnectivity special VDD](../命令集合/verify-connectivity-special-vdd.md) · [verify_PG_short](../命令集合/verify-pg-short.md)
