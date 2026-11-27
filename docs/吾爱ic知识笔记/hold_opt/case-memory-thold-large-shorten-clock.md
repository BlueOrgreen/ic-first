# Case：Memory 附近 Hold Buf 多——Skew 不大、Thold 大

> 日期：2026-09-11（增补：ECO 做短路径、不必回 CTS）  
> 来源：学习问答整理（case）  
> 阶段：PostCTS / Hold Opt / Clock ECO / CTS

---

## 问题 / 现象

某个 memory（如 `u_xxx`）**附近插入的 hold buf 比较多**。

进一步看这条（类）路径：

| 观察 | 含义 |
|------|------|
| **Skew 不大** | 不是典型的「capture 树极长、相对 launch 偏晚很多」主导 |
| **Thold 比较大** | 库/单元要求的 hold 时间大 → 数据路径要垫够延迟才能过 |

工具仍会在 data 上狂插 hold buf，造成 memory 周围 buf 扎堆。

---

## 一句话

> Hold buf 多是「垫 data」的果；本 case 根因侧重点是 **Thold 大**（而非大 skew）。除了插 buffer，**优先在 ECO 阶段用 Clock ECO 做短 capture 路径**（再 `ecoRoute` 落地），**不必回 CTS**；只有多处爆或 ECO 改不干净时才回 CTS 重长树。

---

## Hold 在比什么（对照本 case）

```
hold 要大致满足：
  T_launch + T_cq + T_data_min  ≥  T_capture + T_hold + …
```

| 项 | 本 case |
|----|---------|
| Skew（≈ T_capture − T_launch） | **不大** → 不是主因 |
| T_hold | **偏大** → 右边偏紧，左边要更大的 T_data_min |
| 工具默认动作 | 在 data 上插 hold buf → T_data_min ↑ → memory 旁 buf 变多 |

所以：**skew 小 ≠ 一定不违例**；Thold 大时，短数据路径照样 hold fail。

---

## 和「大 skew」踩坑的对比

| | 本 case（Thold 主导） | [Memory + 大 skew 踩坑](../../踩坑记录/cts-memory-holdbuf-clock-eco.md) |
|--|----------------------|------------------------------------------------------------------|
| 表象 | memory 旁 hold buf 多 | 同样：hold buf 多 |
| 主因直觉 | **Thold 大**，skew 不大 | **capture 树太长 → skew 大** |
| 修法共性 | 少硬插 buf，优先动时钟侧 | 同左：做短 capture / clock ECO |

两案表象一样，**报 timing 时先看 skew 与 Hold 数字**，再定策略。

---

## 除了插 Buffer：时钟侧路子（优先 ECO，可不回 CTS）

插 hold buf = 只抬 **T_data_min**（逐条 path、面积/拥塞/伤 setup）。本 case 额外手段：

### ① 推荐：ECO 阶段做短路径（不必回 CTS）

**结论：可以。** 单个 memory（如 `u_xxx`）局部 latency 偏长 / hold buf 扎堆时，**停在 PostCTS/ECO 用 Clock ECO 改挂接即可**，不用重跑整段 CTS。

| 步骤 | 做什么 |
|------|--------|
| 定位 | `report_clock_timing -to <memory>/CLK -type latency -verbose` 看当前挂接与逐级 inv |
| Clock ECO | 把 memory **挂到更前级的 clock inv/buf**（跳级）→ **该 sink 的 capture 路径变短** → T_capture ↓ |
| 合法化 | 新连线/cell 变动后视需要 `refinePlace` |
| 落地 | **`ecoRoute`** 增量布线，把新 clock net 落到金属上 |
| 复查 | hold（是否少插 buf）+ **同 sink 相关 setup**（mem2reg / reg2mem） |

1. 需要查看负载，fanout 多不建议
查看负载的脚本

```
source innv_alias.tcl
load CTS_ccl_a_inv_01678/ZN
```


机理：右边 `T_capture + T_hold` 里，Thold 改不了，**把 T_capture 做小**，等价于给大 Thold 腾出余量；相对 launch 还会形成 **利 hold 的 useful skew**（即使原先「skew 不大」）。

```
修前：  root ─ inv ─ inv ─ inv ─ inv ─► memory/CLK   ← 路径长，T_capture 大
修后：  root ─ inv ─┬─ … ─► (其余 sink)
                    └──────► memory/CLK              ← ECO 跳级挂靠，路径短
```

> **做短路径的是 Clock ECO（改挂接）**；`ecoRoute` 本身不重建时钟树拓扑，只把 ECO 后的 net **布到版图上**。口语「eco route 把 tree 做短」= **Clock ECO 改树 + ecoRoute 落地**。

实操细节与同主题踩坑见：[CTS 后 memory hold buf / clock ECO](../../踩坑记录/cts-memory-holdbuf-clock-eco.md)。

### ② 备选：回到 CTS 做短 tree

| 何时才回 CTS | 做法 |
|--------------|------|
| **多处** memory 同类问题，或单点 ECO 改不干净 / 树结构整体差 | 回 **CTS**：目标 skew、insertion、`-pin` 的 `insertion_delay`、balance 等，**重长/收短** |
| 代价 | runtime 大、全局扰动大；改完同样 setup/hold 两边查 |

**单个 `u_xxx` → 先走 ① ECO；② 是兜底，不是默认。**

### ECO vs 回 CTS

| | Clock ECO（PostCTS/ECO） | 回 CTS |
|--|-------------------------|--------|
| 范围 | **定点** 一个/几个 sink | 整段树重塑 |
| 代价 | 小、快 | runtime + 全局扰动 |
| 适用 | 本 case 默认首选 | 多处爆、结构问题、ECO 不够 |

---

## 怎么选（本 case 口诀）

```
memory 旁 hold buf 多
        ↓
报 hold：看 skew vs Thold
        ↓
Thold 大 / 或 skew 大？ → 少硬插 buf，优先时钟侧
        ↓
单个 sink？  → 【ECO】Clock ECO 做短 capture + ecoRoute   ← 不必回 CTS
多处 / 结构烂？ → 再回 CTS 重长/收短树
浅 hold、不动时钟？ → 少量 hold buf / 摆 data path
```

| 手段 | 动哪一项 | 代价 | 优先级 |
|------|----------|------|--------|
| Clock ECO 做短 + ecoRoute | T_capture ↓ | 定点；查 setup | **首选（可不回 CTS）** |
| 回 CTS 做短 tree | 整段 latency/skew | 全局扰动大 | 兜底 |
| 插 hold buf | T_data ↑ | 面积、拥塞、伤 setup | 已偏多时慎用 |

---

## 面试速答

**Q：memory 旁 hold buf 很多，但 skew 不大、Thold 大，除了插 buf 还能怎么修？**  
> Thold 大导致 data 要垫很多延迟。时钟侧把 **capture 路径做短**（T_capture ↓）：**优先 ECO——Clock ECO 改挂到更前级 inv，再 ecoRoute 落地，不必回 CTS**；多处或结构差再回 CTS。修完必查 setup。

**Q：能不回 CTS，在 ECO 把路径做短吗？**  
> **能。** 对单个 memory 用 Clock ECO 跳级挂接缩短 latency，再用 ecoRoute 布线；只有 ECO 不够或全局树差时才回 CTS。

---

## 相关文档

- [CTS 后 memory 旁 hold buf 多（大 skew / clock ECO）](../../踩坑记录/cts-memory-holdbuf-clock-eco.md)
- [ecoRoute 是什么](../eco/ecoroute.md)
- [Clock Buffer 与 insertion_delay](../setup_opt/clock-buffer-insertion-delay.md)
- [hold 与 optDesign](../2026_07_19/hold-wns-tns-optdesign.md)
- [hold buf 对 routing 的影响](../routing/hold-buf-impact-on-routing.md)
