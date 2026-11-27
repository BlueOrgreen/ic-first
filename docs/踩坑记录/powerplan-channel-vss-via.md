# Powerplan：channel 中 VSS 大量 violation——M9 与 M1 打孔被 M8 VDD 挡住

> 日期：2026-08-27  
> 来源：实操踩坑记录  
> 阶段：Powerplan（Stripe / 打孔）  
> 设计：cortexa7core（Innovus 20.16，`floorplan_new.enc.dat`）

---

## 问题

做 Powerplan 时，**channel（两个 macro 之间的通道）中的 VSS 存在大量 violation**。

根因：**PG 的 M1 与高层 M9 之间没有打孔**——高层金属画了、M1 rail 也在，中间没连通，VSS 在该 channel 电气开路。

---

## 现象

![channel 中 VSS violation：红色 X 沿 rail 成排分布](./images/powerplan-channel-vss-via.jpg)

| 项 | 内容 |
|----|------|
| 位置 | `u_ca7caches_tlb_rams` 两个 TLB RAM bank（bank10 / bank11）之间的 **channel** |
| 版图形态 | channel 中一条纵向 **VSS** 条带，与多条横向 VDD/VSS rail 交叉 |
| 违例标记 | 每条 rail 与条带交界处 **成排红色 X**（violation marker），数量很多 |
| 已有连接 | 交叉点可见蓝色 X 的 via 阵列（部分位置已打上） |

→ 红色 X **沿 rail 成排出现** = 系统性缺孔 / 开路，不是零星几何 DRC。

---

## 排查与修复过程

| 步骤 | 操作 | 结果 |
|------|------|------|
| ① 发现 | channel 中 VSS violation 很多 | 定位到该 channel |
| ② 定位根因 | 查层间连接 | **M1 与高层 M9 之间没打孔** |
| ③ 第一次修复 | 在 channel 靠**右侧**切一条高层 VSS，与 M1 **直接打孔**（想一柱到底） | 部分位置打上了，**又出现部分没跟高层连上** |
| ④ 再排查 | 看没打上的位置 | **被 M8 的 VDD 挡住了**——整柱 via 下到 M8 层时落在 VDD 金属上（异网），打了就短路，工具不打 → 残留 open |
| ⑤ 最终修复 | **分层下孔：M9 → M8 → M7 → M1**（逐段落孔） | violation 消除 |

---

## 原因机理（补充理解）

### 为什么"一柱到底"会失败

从高层直接对 M1 打 stack via，要求 **这条垂直通路上每一层在该位置都是干净的**：

```
M9   VSS stripe
 ↓   via
M8   ★ 被异网 VDD 金属占据 → 通柱下不去（打 = VDD/VSS 短路）
 ↓
M7   …
 ↓   via
M1   VSS rail / follow pin
```

- 只要中间任何一层（本例 **M8 的 VDD**）在该坐标有异网金属，整柱 stack via 就落不下去 → 工具跳过 → **open / violation 残留**。
- 这正是 ③ 打完后"部分没连上"的原因：**没被挡的位置打上了，被挡的位置全漏**。

### 为什么分层下孔能绕开

```
M9 ──via──► M8（在没被 VDD 占据的位置落孔，或借 M8 金属横移错位）
                │ via
                ▼
               M7 ──via──► … ──► M1 rail
```

- 阶梯式（M9→M8→M7→M1）**每一段 via 的落点可以各找各的空位**，不要求一根垂直通柱；
- 被异网金属挡住时，**错位 / 换层再落**，绕开 M8 的 VDD。

> 补充：高层 stripe 用哪几层、纵横方向以项目 metal stack 为准，本文 M9/M8/M7/M1 为本例实际所用。

---

## 修复后复查

PG 连通性按惯例口径再验一遍（同 [排查记录 · VDD Open](../吾爱ic知识笔记/排查记录/powerplan-vdd-open-missed-globalnetconnect.md)）：

```tcl
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VSS
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VDD
verify_PG_short -no_routing_blkg
```

期望：channel 中红色 X 清零、无 PG short。

---

## 经验总结

| 要点 | 内容 |
|------|------|
| 现象 | channel 中 VSS violation 数量很多（沿 rail 成排红 X） |
| 根因 | **M1 与高层 M9 没打孔** → VSS 在 channel 开路 |
| 第一次踩坑 | 切一条高层 VSS 与 M1 直接打孔（一柱到底），**被中间层 M8 的 VDD 挡住**，被挡位置全部漏打 |
| 正确姿势 | **分层阶梯下孔 M9→M8→M7→M1**，逐段找空位落孔 |
| 通用规律 | 高层→M1 的 stack via 必须 **逐层检查路径上有无异网金属**；有遮挡就错位 / 换层，别硬怼一根柱 |

一句话：

> **高层 PG 往 M1 落孔不是"打了就有"——通路中间每层都得干净；被异网（M8 VDD）挡住时，分层错位下孔（M9→M8→M7→M1）绕过去。**

---

## 相关笔记

- [Follow Pin 为何接纵向 M8 而非横向 M9](../吾爱ic知识笔记/powerplan/follow-pin-m1-m8-m9.md) —— M1 / M8 / M9 的层方向与供电路径
- [物理供电路径](../吾爱ic知识笔记/powerplan/physical-power-path.md) —— Ring → Stripe → Via → Rail → pin 全链路
- [排查记录 · Powerplan VDD Open（漏 globalNetConnect）](../吾爱ic知识笔记/排查记录/powerplan-vdd-open-missed-globalnetconnect.md) —— 姊妹篇：同是 PG open，根因不同（逻辑绑定 vs 物理打孔）
- [踩坑 · channel VSS Open，M7 没下到 M1（08-30）](./powerplan-channel-vss-open-cut-m7.md) —— 姊妹坑：VDD 正常 VSS 开路 = stripe 落位问题，切旁边 M7 VSS 引下来补孔
- [命令集合 · Powerplan 检查命令合集](../命令集合/powerplan-commnad.md)
- [verifyConnectivity special VDD](../命令集合/verify-connectivity-special-vdd.md)
- [verify_PG_short](../命令集合/verify-pg-short.md)
