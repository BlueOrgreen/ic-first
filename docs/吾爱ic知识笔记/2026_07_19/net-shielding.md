# 走线 Net 有 Shielding 通常指什么

> 日期：2026-07-19  
> 来源：学习问答整理

---

## 问题

走线 net 有 shielding，通常指什么意思？

---

## 现象截图

![read_data 两侧被 VDD 屏蔽线夹住](./images/net-shielding-read-data.png)

| 项 | 内容 |
|----|------|
| 中间信号 | **`read_data`**（白框高亮的水平走线） |
| 上方 / 下方 | 两条斜线填充的 **`VDD`** 水平走线 |
| 结构 | `VDD` — `read_data` — `VDD`（信号被电源网夹在中间） |
| 右侧 | 竖向金属、via（带 X 的方块）、pin（如 A0 / B0） |

这就是版图上真实的 **shielding（屏蔽）**：敏感信号两侧走稳定电源线。

---

## 解答

**Shielding（屏蔽）** 是指：在敏感信号线旁边（常见是两侧）再布一条接 **VDD 或 VSS** 的稳定金属线，把这条信号和邻居隔开，减轻 **串扰（crosstalk）**。

口语说某条 net **有 shielding**，通常指：属性上指定了 `shield_net`，且版图上已真正布出屏蔽金属并接到电源/地。

---

## 1. 直观对比

```
没有 shielding：
  aggressor ════╗
                ║  Cc 大 → 互相「串音」
  victim    ════╝

有 shielding（本图：两侧 VDD）：
  VDD       ════  ← 屏蔽线
  read_data ════  ← 被保护的信号
  VDD       ════  ← 屏蔽线
```

干扰线要「够到」victim，中间多了一道接电源的墙，**有效耦合变小**。

---

## 2. 对照本图怎么读

| 版图元素 | 含义 |
|----------|------|
| 中间 **`read_data`** | 被保护的 victim / 关键信号 |
| 上下两条 **`VDD`** | shield net（稳定电位） |
| 夹心结构 | 典型 **双侧屏蔽（1:1 夹心）** |
| 右侧 via / 竖线 | 换层、接到 cell pin 或电源网 |

与命令侧对应（同一条 `read_data`）：

```tcl
setAttribute -net DTMF_INST/TDSP_CORE_INST/read_data -shield_net VDD
selectNet DTMF_INST/TDSP_CORE_INST/read_data   ;# GUI 里看清这条网
```

先声明用 VDD 屏蔽，route 后再在版图上看到本图这种「VDD–信号–VDD」结构。

---

## 3. 「有 shielding」通常包含两层意思

| 层次 | 含义 |
|------|------|
| **属性** | `shield_net` 已设为 VDD/VSS |
| **版图** | 旁边已布出屏蔽金属并接到 PDN |

只 `setAttribute`、还没布出屏蔽线时，严格说是「已声明要屏蔽」，还不算版图上已经有 shielding。本图属于 **版图已落地** 的状态。

---

## 4. 为什么要做

| 目的 | 说明 |
|------|------|
| 减 **Cc** | 降低与 aggressor 的耦合电容 |
| 抑 **glitch** | 少静态噪声尖峰 |
| 抑 **delta delay** | 少串扰引起的 delay 变化 |
| 保护关键网 | 长总线、SI 热点、易受扰的 data 网 |

---

## 5. 用 VDD 还是 VSS

都可以，看项目规则与布线资源：

| 屏蔽网 | 特点 |
|--------|------|
| **VSS / GND** | 最常见，地电位稳 |
| **VDD** | 也可用（本图与 `setAttribute ... -shield_net VDD` 一致） |

屏蔽线必须接到完整 PDN，不能悬空。

---

## 6. 代价

- 多占 **routing track** → 可能加重 congestion  
- 多用金属 / via → 面积与电源资源  
- 通常只给 **关键 / SI 差** 的 net 加，不全芯片乱 shield  

---

## 7. 面试一句话

> **Net 有 shielding = 该信号旁边（常两侧）走了接 VDD/VSS 的屏蔽线，用来隔离串扰。**  
> 本图中 `read_data` 被上下两条 `VDD` 夹住，就是典型的双侧电源屏蔽。

---

## 延伸阅读

- [本目录 · setAttribute / shield_net](./setattribute-shield-net.md)
- [本目录 · selectNet](./select-net.md)
- [本目录 · DFM 与 SI](./dfm-and-si.md)
- [SI Analysis：Crosstalk](../2026_07_14/si-analysis-crosstalk.md)
- [Powerplan：Ring / Stripe / Pin / Rail](../2026_07_16/powerplan-ring-stripe-pin-rail.md)
