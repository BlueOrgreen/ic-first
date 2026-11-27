# Placement 后 pre-CTS：reg2reg Setup 报告（Launch / Capture）

> 日期：2026-09-04  
> 来源：学习问答 / timing report 截图整理  
> 阶段：Placement 后、CTS 前（`preCTS_0728_reg2reg`）

---

## 截图

![pre-CTS reg2reg setup：slack −0.013](./images/prects-reg2reg-setup-slack.png)

---

## 这条 path 是什么

| 项 | 内容 |
|----|------|
| **Path Group** | **reg2reg**（FF → 组合逻辑 → FF） |
| **阶段** | **pre-CTS**（时钟树未建，clock delay 常接近 0） |
| **Corner / View** | `cortexa7core_view_cmax`（setup 慢角） |
| **Beginpoint** | `…/wbuf_slot_bls_reg_3__6_/Q`（launch FF 的 Q） |
| **Slack** | **−0.013** → **setup 违例**（差约 13 ps） |

---

## Launch 和 Capture 分别指什么

### Launch Path（发射路径）

**“数据从哪出发、时钟怎么到 launch FF”** 合在一起：

```
CLKIN
  → clock 网络（ECO buffer、ICG、clk gate…）
  → launch FF 的 CP（时钟脚）
  → launch FF 的 Q（数据出发）
  → 组合逻辑 + 连线
  → capture FF 的 D（数据到达）
```

本图里能看到 launch **时钟**一段：

- `CLKIN` → `C_0_ECO_PORT_BUF` → 多级 **ICG / clock gate** → `wbuf_slot_bls_reg_3__6_/CP`
- pre-CTS 报告里 launch 到 CP 的 **Arrival ≈ 0.000**（理想/未传播时钟，很常见）

**数据**一段：

- `CP → Q`：**0.115**（clk-to-Q）
- 后面还有组合逻辑，总 **Arrival = 0.856**（到 capture 的 D）

> **Launch = 时钟到 launch FF + 数据从 Q 走到 capture 的 D。**

### Capture Path（捕获路径）

**“capture 端时钟什么时候来采样”**，决定 **Required Time**（数据最晚要在什么时候到 D）。

报告里用汇总项表示：

| 项 | 值 | 含义 |
|----|-----|------|
| **Other End Arrival Time** | **0.000** | capture 时钟到 endpoint 时钟脚的时间（pre-CTS 常为 0） |
| **Phase Shift** | **1.000** | 一个时钟周期 |
| **Setup** | **0.007** | 库 setup 时间 |
| **Uncertainty** | **0.150** | 时钟不确定性 margin |
| **CPPR** | **0.000** | 公共路径 pessimism 移除（本例为 0） |

**Required Time**（报告公式）：

```
Required = (Capture时钟到达 + 周期 + CPPR) − (Setup + Uncertainty)
         = (0.000 + 1.000 + 0.000) − (0.007 + 0.150)
         = 0.843
```

> **Capture 侧 = 下一拍时钟边沿 − setup − uncertainty；数据必须在这之前到 D。**

---

## Setup 与 Slack

| 量 | 值 | 含义 |
|----|-----|------|
| **Arrival** | **0.856** | 数据实际到 D 的时间 |
| **Required** | **0.843** | 最晚允许到达的时间 |
| **Slack** | **0.843 − 0.856 = −0.013** | **setup 违例** |

Setup 口语：**数据要在 capture 时钟沿之前稳定足够久**；这里数据来得 **稍晚**（0.856 > 0.843），差 **0.013**。

---

## pre-CTS 这份报告的特点

1. **Launch / Capture 时钟 delay 都是 0.000** → 还没真实 CTS，clock 基本是 ideal；**Skew ≈ 0**。  
2. **违例主要来自 data path + uncertainty**  
   - Data path 累计 **0.856** 偏大  
   - **Uncertainty 0.150** 把 Required 从 1.0 拉到 **0.843**，很吃 margin  
3. **路径里经过 ICG**（`u_ca7cell_clkgate`、`u_inter_clkgate_wbuf` 等）— gated clock 路径。

---

## 补充：高亮 path 后看 layout 是否合理、buf/inv 是否太多

报告只告诉你 **数字上违例**；要判断 **实现上合不合理**，需要把这条 path **高亮到版图**上（Innovus 选中 path / Highlight Path）。

### 1. 在 layout 上看这条 path 是否合理

高亮后看：

| 看什么 | 合理 | 不合理（常见） |
|--------|------|----------------|
| **Launch ↔ Capture 距离** | 两个 FF 相对近，连线不绕远 | 对角穿越、绕 macro、绕 core 半圈 |
| **走线形态** | 大致直线 / 少量折 | 来回折返、穿过拥塞带 |
| **与时钟/ICG 关系** | 时钟门控层次清楚 | 数据绕一大圈才到邻近 FF |
| **拥塞/密度** | 通道够走 | 卡在红区，线被挤得很长 |

Placement 后 setup 差一点，经常是：**逻辑级数本身不多，但两个 FF 摆远了 / 线绕远了**。  
高亮能直接验证是不是「摆放问题」而不是「纯逻辑太慢」。

### 2. 这条 path 上的 BUF / INV 是不是太多

对照 **timing 报告点名表** + **layout 高亮**：

| 判断 | 说明 |
|------|------|
| **太多** | 一串 `BUF`/`INV`/`ECO` buffer 只为「接力」，级数多、每级 delay 小但累计吃周期 |
| **该有** | 长线必须分段（tran/DRV）；少插反而 max_tran 爆 |
| **位置差** | buffer 挤在一端，中间仍是超长线 → 等于没分段好 |

操作建议：

1. 报告里数 **data path 上 BUF/INV/ECO 的个数**  
2. 高亮后看它们是 **沿线均匀** 还是 **堆在一处**  
3. 若 buf/inv 很多且 layout 绕远 → 优先 **拉近两个 FF / 改摆放**，而不是再插 buffer  
4. 若线确实长、buf 少、tran 差 → 才考虑 **中间加点 repeater**（见 [Interactive ECO 插 Buffer](../innovus/interactive-eco-insert-buffer-gui.md)）

### 3. 和本报告的关系

本例 Slack 只差 **0.013**，pre-CTS 时钟还是 0：

- 高亮若发现 **两点很近、buf 很少** → 可能是 **组合逻辑/cell delay** 略大，sizing 即可  
- 高亮若发现 **绕很远或一串 ECO buffer** → 根因更像 **placement / 过度插 buffer**，opt 或手动挪 cell 更对症  

---

## 修法方向（placement / pre-CTS）

1. **缩短 data path**：换快 cell、减逻辑级数、改善摆放（减线长）  
2. **高亮确认**：绕远 → 挪 cell；buf/inv 过多 → 删多余 repeater 或重摆  
3. CTS 后 skew 会变，需 **post-CTS 再报**  
4. **Uncertainty 0.150** 是实现 margin，不要靠改小 uncertainty 混过  

---

## 和 hold 报告对比

| | **本图（setup / reg2reg）** | [Hold / reg2mem](./hold-reg2mem-clock-skew.md) |
|--|---------------------------|-------------------------|
| 检查 | **Setup（max）** | **Hold（min）** |
| Slack | Required − Arrival = **−0.013** | Arrival − Required = **−0.030** |
| Clock | pre-CTS，delay≈0，Skew≈0 | propagated，Skew = 0.265−0.217 |
| Layout 高亮 | 看是否绕远、buf 是否过多 | 看 data 是否太短、capture 时钟是否偏晚 |

---

## 一句话

> **Launch = 时钟到 launch FF + 数据走到 capture D（Arrival 0.856）；Capture 决定 Required（0.843）；pre-CTS setup 差 0.013。高亮 path 后看 layout 是否绕远、buf/inv 是否过多，才能判断是摆放问题还是逻辑/缓冲过多。**

---

## 相关笔记

- [Hold：reg2mem 与 Clock Skew](./hold-reg2mem-clock-skew.md)
- [Clock Path 与 Data Path](../吾爱ic知识笔记/2026_08_04/clock-path-and-data-path.md)
- [Launch / Capture](../14-launch-capture-path-入门.md)
- [Interactive ECO 插 Buffer](../innovus/interactive-eco-insert-buffer-gui.md)
- [timeDesign -preCTS](../命令集合/timedesign-prects.md)
