# CTS 阶段的 Analysis View：Place 用多 View，CTS 用少而精

> 日期：2026-08-24  
> 来源：学习问答整理

---

## 核心结论

- **Place 阶段：用更多的 view**。此时时序还不确定，用更多 PVT / RC 组合的 analysis view 来做优化，保证设计在各种条件下都能收敛，先「广撒网」兜底。
- **后续阶段（比如 CTS）：用少一点的 view**。挑最关键的少数 view 做精细优化，省运行时间、聚焦真正的瓶颈。
- **例子（CTS）**：

```tcl
set_analysis_view -setup {cortexa7core_view_cmax} \
                  -hold  {cortexa7core_view_cmin}
```

  - **setup** 用 `cmax`（worst / max-delay 角）
  - **hold** 用 `cmin`（best / min-delay 角）

---

## 命令拆解

```tcl
set_analysis_view \
    -setup {cortexa7core_view_cmax} \
    -hold  {cortexa7core_view_cmin}
```

| 选项 | 含义 |
|------|------|
| `set_analysis_view` | 指定某个阶段里 **setup / hold** 各用哪个 view 做时序分析（view = mode × corner 的组合） |
| `-setup <view>` | 建立时间（setup）检查用哪个 view —— 取 **worst / max delay** 角 |
| `-hold <view>` | 保持时间（hold）检查用哪个 view —— 取 **best / min delay** 角 |
| `cortexa7core_view_cmax` | `…_cmax` = corner max，**最差延迟角**，给 setup |
| `cortexa7core_view_cmin` | `…_cmin` = corner min，**最好延迟角**，给 hold |

---

## Setup / Hold 各看哪个角

| 检查 | 用哪个角 | 为什么 |
|------|----------|--------|
| **Setup（建立）** | **max-delay 角**（`cmax` / slow / worst RC） | 数据路径延迟**最大**才最危险，要把「信息来得及到」算在最坏情况 |
| **Hold（保持）** | **min-delay 角**（`cmin` / fast / best RC） | 数据路径延迟**最小**才最危险（数据太早到 capture），按最快情况查 |

---

## Setup 角里的 PVT 与 RC

对 setup 用**最坏的延迟**：

- **PVT**：慢工艺（slow process，cell 驱动弱、delay 大）。本项目的 setup 角做 **慢工艺 + 低温 + 高压**（温度/电压的具体取值以工艺库 corner 定义为准——不同库是否有 temperature inversion，最差温度点可能相反）。
- **RC**：用 **worst RC** —— `cworst125` / `rcworst125`（worst 寄生 + 125°C）。这是为了**考虑设置里的长线情况**：线越长、寄生 RC 越大、连线 delay 越大，正是 setup 需要覆盖的最坏情形。

> 标准 STA 习惯：**setup 用最差延迟角（慢工艺 + worst RC），hold 用最佳延迟角（快工艺 + best RC）**。温度 / 电压组合由工艺库的 corner 决定，不是每个库都一样。

---

## 为什么 Place 用多 view、后面用少 view

| 阶段 | view 数量 | 原因 |
|------|-----------|------|
| **Place** | **多** | 时序最不确定，用更多视角把所有可能爆的角都暴露出来，先兜底 |
| **CTS 及之后** | **少** | 时序收敛得更准，聚焦关键 `cmax` / `cmin` 两个角做精细优化，省时间、聚焦瓶颈 |

> 各阶段不是固定一个数，而是随流程推进逐步收窄：从「广撒网」到「两点精修」。

---

## 相关笔记

- [MMMC：Multi-Mode Multi-Corner](../2026_07_26/multi_mode_multi_corner.md) —— view / corner / mode 概念
- [CTS：clock inv 长树 / vs buffer / 为何 LVT](./clock-inverter-lvt-cts.md) —— inv 极性、LVT cell delay、非 net RC
- [CTS 概念串讲](./basic.md) —— Clock Domain / Skew Group / Useful Skew
- [后端做 CTS 时会做哪些事情](./cts-task.md) —— CTS 流程、优化与验证
- [CTS 脚本实录（CCOpt）](./cts-ccopt-script.md) —— 两张截图命令转录
- [CTS 脚本（CCOpt 建树 · 带解析）](./cts-command.md) —— 同脚本 + target_skew / clustering / 四步拆解
