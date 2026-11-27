# hold 报告里的 Beginpoint / Endpoint 分别指什么

> 日期：2026-08-27  
> 来源：学习问答整理  
> 阶段：PostCTS / STA（`timeDesign -postCTS -hold` 的 path report）

---

## 问题

> 图中 hold 分析的 EndPoint 和 Beginpoint 分别指什么？

---

## 解答

**一句话概括：** Beginpoint = 这条时序路径的**起点（launch 端，数据出发的引脚）**；Endpoint = **终点（capture 端，数据到达并被检查的引脚）**。setup / hold 检查本质就是在比较这两头的时间。

以一条 reg2mem 违例路径（slack −0.102）为例，报告头两行原文：

```text
Endpoint:   u_ca7caches_tlb_rams/u_idata_bank8_h/D[35]        checked with  leading edge of 'CLKIN'
Beginpoint: u_cortexa7noram/u_ca7icu/..._reg_71_/Q            triggered by  leading edge of 'CLKIN'
```

![同批 reg2mem hold 违例报告](../../踩坑记录/images/cts-memory-holdbuf-clock-eco-report.jpg)

---

## 1. Beginpoint：launch 端（发数据）

| 要点 | 说明 |
|------|------|
| 是什么 | **发射 FF 的 Q 输出引脚**——注意单位是**引脚**（`.../Q`），不是 FF 实例 |
| `triggered by leading edge of 'CLKIN'` | CLKIN 上升沿打到 launch FF 的 CK，新数据从 Q 弹出去 |
| 报告字段 | **Beginpoint Arrival Time −0.232** = launch 时钟沿到达该 FF CK 的时刻（Source Insertion Delay −0.239 + Drive Adj 0.007） |

> 在 Innovus GUI 里 `select_obj ..._reg_71_/Q` 高亮的对象就是 beginpoint。

---

## 2. Endpoint：capture 端（收数据、做检查）

| 要点 | 说明 |
|------|------|
| 是什么 | **接收单元的数据引脚**（本例 memory 的 `D[35]`），hold 检查就发生在这个脚上 |
| `checked with leading edge of 'CLKIN'` | 用 memory/CLK 的上升沿检查该脚上的数据稳不稳 |
| 报告字段 | **Other End Arrival Time 0.040** = capture 时钟沿到达 memory/CLK 的时刻。叫 "Other End" 是因为报告从 beginpoint 视角展开 launch 路径，终点那头就叫"另一头" |

---

## 3. 串起来：一条路径、两头、各自一份时钟

```
     Beginpoint（launch 端）                              Endpoint（capture 端）
CLKIN ──► CK ┐                                         ┌── CLK ◄── CLKIN
             │ 时钟到达 −0.232                           │ 时钟到达 0.040
             └──► Q ──数据路径 0.287──► …组合逻辑… ──► D[35] ┘
                  新数据 0.055 到这（太早）               Required 0.157（此前数据不许变）
                                                        → slack −0.102
```

| 报告字段 | 属于哪头 | 含义 |
|----------|----------|------|
| Beginpoint Arrival Time −0.232 | Beginpoint 侧 | launch 时钟到达时刻 |
| + 数据路径 ≈0.287 | 中间 | Q → D[35] 的组合逻辑 + 连线 |
| = Arrival Time 0.055 | 到达 Endpoint | 新数据到达 D[35] 的时刻 |
| Other End Arrival Time 0.040 | Endpoint 侧 | capture 时钟到达时刻 |
| + Hold 0.083 + CPPR 0.017 + Unc 0.050 | Endpoint 侧 | 数据**不得早于**此时刻变化（Required 0.157） |

---

## 4. 四个引申

1. **引脚类型决定 path group**：beginpoint 是 reg 的 Q、endpoint 是 memory 的 D → `reg2mem`。换成输入端口出发就是 `in2reg`，终点是输出端口就是 `reg2out`——分组名 = "beginpoint 类型 2 endpoint 类型"。
2. **两边都是 leading edge、Phase Shift 0.000 是 hold 检查的签名**：launch 和 capture 用**同一个时钟沿**（零周期检查），两头时钟到达差（skew 0.272）直接吃进 slack；setup 则对下一拍沿（Phase Shift = 周期）。
3. **术语对照**：Innovus 报告写 **Beginpoint**/Endpoint，PrimeTime 写 **Startpoint**/Endpoint，同一个东西。
4. **与修 hold 的对应**：**拖长 beginpoint** 动的是左端（launch FF 的时钟路径）；**做短 capture 树** 动的是右端（memory 的时钟路径）——同一个 hold 公式的两个旋钮，见[踩坑记录 · clock ECO 做短树](../../踩坑记录/cts-memory-holdbuf-clock-eco.md)。

---

## 相关笔记

- [Clock Path 与 Data Path](../2026_08_04/clock-path-and-data-path.md) —— launch/capture clock path 的定义与 setup/hold 公式
- [Launch/Capture Path 入门](../../14-launch-capture-path-入门.md) —— 两端路径的基础概念
- [hold 时序排查](../2026_07_19/hold-wns-tns-optdesign.md) —— CTS 后 hold 修复实战
- [CTS hold 排查经验（§3.4）](../cts/cts-task.md) —— hold 大的原因清单与 200ps 经验线
- [踩坑记录 · memory 周围 hold buf 插太多 → clock ECO](../../踩坑记录/cts-memory-holdbuf-clock-eco.md) —— 本图所在报告的完整解读（含"拖长 beginpoint"分析）
