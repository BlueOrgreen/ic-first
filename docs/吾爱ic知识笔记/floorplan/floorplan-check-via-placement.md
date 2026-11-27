# Floorplan 好坏为何靠 Placement 检验？能否先摆再建电网？

> 日期：2026-08-18  
> 来源：学习问答整理

---

## 问题

1. 为什么说看 floorplan 摆得好不好，实际操作是先做 placement 后再来检查？
2. 那能不能跑完 floorplan 后，暂时不做 powerplan，先做 placement 来看 floorplan 摆得好不好？

---

## 解答

### 1. 为什么先做 placement 再检查

本质：**floorplan 的评分项全都是下游结果，不是它自己的属性**。

#### Floorplan 本身没有"好坏读数"

Floorplan 阶段定下的只有：die/core 尺寸、macro 位置、IO/pin、Halo/Blockage、PG 网格、Row 和 utilization 预估。每一项单独看都谈不上好坏——macro 放左边还是右边、channel 留 5 μm 还是 8 μm，只有放到后面的 placement/routing 里才知道够不够用。**Floorplan 是"出题"，placement/route 是"答题"，分数是答完才出来的。**

#### 评价 floorplan 的核心指标，全要等 cell 落位才暴露

| 指标 | 为什么 floorplan 阶段看不出来 |
|------|------------------------------|
| **Congestion（拥塞）** | 拥塞 = 某 GCell 区域的绕线需求 vs 轨道供给。std cell 还没摆、net 怎么走完全未知，只能估个全局 utilization；**局部热点（hotspot）必须等 cell 落位才显现** |
| **Timing** | 摆放前的线延迟是虚拟估的（virtual route），不准；放了之后才知道 macro↔macro、macro↔IO 的 detour 有多严重、setup 能不能收敛 |
| **Density / Pin access** | 某块区域 cell 挤不挤、macro pin 附近通道够不够出线，都是放置结果 |
| **IR Drop** | 电流分布取决于实际 cell 位置和开关活动，摆完才准 |

Floorplan 阶段能做的只有**静态预估**（utilization 是否超标、channel 宽度是否小于绕线规则、macro 间距/对齐检查），只能过滤掉明显错误，挡不住真正的拥塞热点。

#### 实操是一个"以终为始"的迭代闭环

```
floorplan → (试)placement → 检查 congestion map / setup timing / density
    ↑                                          │
    └── 发现问题回头改：挪 macro、加宽 channel、
        调 Halo/Blockage、改 PG 密度、甚至改 die 大小
```

典型判断逻辑：

- 某个 macro 周围 congestion 爆了 → macro 摆错位置 / Halo 太大 / channel 太窄
- 两块 macro 之间 detour 严重、setup 差 → 间距 / channel 不合理
- placement 之后整体 overflow 很低、timing 一次到位 → floorplan 摆得好

工具也专门为此提供快速评估手段：Innovus 的 **proto placement（试摆放）+ trialRoute（试绕线）**，就是在 floorplan 阶段快速拉一次"粗放置 + 粗绕线"，用生成的 **congestion map** 给 floorplan 打分，比跑完整 place_opt 快得多。

一句话：**floorplan 摆得好不好，标准不在 floorplan 上，而在它给 placement/routing 留出的空间够不够——只能先跑 placement 拿到 congestion 和 timing 这份"成绩单"再回头打分。** Macro 挡路、电源太弱、die 太小这些问题后期很难靠局部优化救回来，正因为救不回来，才要在 placement 检查环节尽早暴露。

---

### 2. 能否先做 placement、暂缓 powerplan

**可以，而且这正是评估 floorplan 的标准打法**——但要分清"评估用的试摆"和"正式要往下走的 placement"这两件事。

#### 为什么跑得起来

Placement 的合法性和时序驱动只依赖：**Row、macro 位置、blockage/halo、逻辑上的 PG 绑定（globalNetConnect）**。物理电源网（ring/stripe/mesh/sroute）并不是 placer 的前置条件：

- std cell 的供电在绕线阶段才通过 M1 followpin rail 真正接上，摆放阶段只需逻辑网表知道谁是 VDD/VSS
- M1 rail 本来就和 Row 对齐，后补 PG 不影响已摆 cell 的合法性

#### 但要清楚两个代价

| 问题 | 影响 |
|------|------|
| **Congestion 偏乐观** | PG mesh 会占掉高层金属（M6/M7/M8…）的绕线轨道。没建 mesh 时 trial route 可用的资源比真实情况多，**看到的拥塞地图比将来实际 route 时好**。做相对比较（A 摆法 vs B 摆法）没问题，绝对数值要留 margin |
| **看不到电学问题** | IR Drop、EM、power-aware 的考虑都不在这次评估里；不过 floorplan 评估本来也不看这些，属于 powerplan 自己的验收项 |

另一个现实点：如果评估完发现 floorplan 要改（挪 macro、改 die），powerplan 反正要重做——所以"先摆再建电网"在迭代期反而省时间。

#### 推荐实操顺序（Innovus / T28 项目）

```
floorplan（macro + welltap/endcap + halo/blockage）   ← tapcell 属于这一步，别漏
  ↓
globalNetConnect（逻辑绑定，很便宜，漏了就是 VDD Open）
  ↓
快速试摆（proto placement / 粗放置）→ 看 congestion map、setup、density
  ↓  不满意 → 回头改 floorplan，循环
满意后 → powerplan（ring + stripe mesh + sroute）→ 正式 place_opt 往下走
```

两个实用技巧：

1. **评估口径留余量**：没有 mesh 时把拥塞合格线定严一点（overflow 阈值收紧），或把计划中的 stripe 位置粗略画成 routing blockage 再试摆，逼近平真实情况
2. **正式 placement 一定在最终 PG 环境下跑**：place_opt 的优化（cell 挪位、size 变更）是在当时的绕线环境假设下做的，带 mesh 跑出来的结果才是后面 CTS/route 真正接得住的

一句话：**"裸摆"看相对好坏完全可以，甚至更快；但要往下签核的那次 placement，必须等 powerplan 建完再跑。评估和签核是两个口径，别把试摆的 congestion 数字当最终结论。**

---

## 相关笔记

- [Floorplan 要做哪些事情](./floorplan-tasks.md)
- [Powerplan 要做哪些事情](./powerplan-tasks.md)
- [Innovus 怎么摆 Macro / IP / Memory](./innovus-macro-ip-memory-placement.md)
- [Powerplan VDD Open×25（漏 globalNetConnect）](../排查记录/powerplan-vdd-open-missed-globalnetconnect.md)
- [Placement 检查出 max_cap / max_transition 违例：原因与修复](../placement/placement-drv-max-tran-cap.md)
