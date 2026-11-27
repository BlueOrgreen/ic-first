# hold buf 插多了会影响 routing 吗

> 日期：2026-08-28  
> 来源：学习问答整理  
> 阶段：PostCTS（hold 修复）→ Route

---

## 问题

> 当插入的 hold buf 多，会影响 routing 吗？

---

## 一句话

**会。hold buf 单个很小，但"多"本身就是物理负担**——占布线资源、占绕线通道、推高 congestion 与 DRC，最后还会反噬时序闭环：**它是把时序债转成了物理债，routing 是还账的地方**。

---

## 1. 直接影响：吃布线资源

| 影响路径 | 机理 |
|----------|------|
| **绕线需求 ×N** | 每插一个 hold buf = net 被**劈成两段** + buf 自己的输入/输出 pin 连线；几百上千个 buf 就是多出几千段短线，全要挤进本已布满的区域 |
| **扎堆落在窄区** | hold buf 倾向插在 **sink 附近**（修的本来就是 reg2mem 这类短路径），而 memory 这类大 macro 旁边往往是 channel / 空隙——**最窄的地方最经不起塞** |
| **congestion 恶化** | 局部布线资源供不应求 → router 被迫绕路、换层、多打 via → 又挤到邻近 net → spacing / short 类 DRC 概率上升 |
| **DRV 连带** | buf 若插得离 driver 远，输入那段 net 变长 → max_tran / max_cap；输出是短 net 一般没事 |

```
hold buf 多（sink 旁扎堆）
   ↓
channel / 局部绕线资源被吃光
   ↓
router 绕路 + 换层 + via 增多
   ↓
局部 congestion → DRC（spacing / short）
   → 轻则手工修，重则上几百条要上报
```

对应 [Routing DRC 按数量分级处理](./routing-drc-count-strategy.md)：「违例集中在某个区域」= 局部资源被吃这一档——memory 间 channel 就是典型（实测实例见[踩坑记录](../../踩坑记录/routing-channel-holdbuf-dont-touch.md)）。

---

## 2. 间接影响：反噬时序闭环

1. **挤到别人**：congestion 不只坑 hold buf 自己的 net，会把**邻近的 net** 挤得绕路 → route 后 RC 真实化，别的路径 setup / hold 反而变差——**修 hold 修出新的 setup**；
2. **白修风险**：postCTS 阶段插的 hold buf，到 route / route_opt 阶段可能被重排甚至拆掉——占过资源、添过乱，最后还可能白干（200ps 经验线里"不让工具硬插"的原因之一）；
3. **面积 / 功耗纯开销**：hold buf 对功能零贡献，纯垫延迟，插多了是死重。

---

## 3. 为什么工具明知道还会插多

`optDesign -postCTS -hold` 是**时序驱动**的：目标是把 slack 修正，placement 拥挤度和布线余量不是它的第一优化目标（除非显式开 congestion-aware）。

所以"插多少、插哪"工具说了算，**位置是否合理要人看**——这是「memory 周围 hold buf 扎堆」两个坑的共同教训。

---

## 4. 对应的四种手段

| 手段 | 动哪 | 笔记 |
|------|------|------|
| **治本**：clock ECO 把树做短 → hold 自愈，buf 根本不用插 | 时钟侧 | [踩坑记录 · clock ECO 做短树](../../踩坑记录/cts-memory-holdbuf-clock-eco.md) |
| **堵**：memory D/Z pin 设 dont_touch → buf 挡出 channel | 约束 | [踩坑记录 · channel 里 hold buf 塞太多](../../踩坑记录/routing-channel-holdbuf-dont-touch.md) |
| **控**：`-holdFixingCells` 只许小驱动 buf、`-holdSlackFixingThreshold` 圈硬修范围 | 工具选项 | [PostCTS 脚本（命令集合）](../../命令集合/postcts-command.md) |
| **疏**：place 阶段给 memory 周围留 channel 余量 / keepout，别让 sink 旁空地成为唯一落脚点 | 上游预防 | [Placement 都做什么](../placement/placement-task.md) |

---

## 相关笔记

- [踩坑记录 · memory 周围 hold buf 插太多 → clock ECO](../../踩坑记录/cts-memory-holdbuf-clock-eco.md) —— 治本路线
- [踩坑记录 · channel 里 hold buf 塞太多 → D/Z pin 设 dont_touch](../../踩坑记录/routing-channel-holdbuf-dont-touch.md) —— 堵路线（本篇机理的实测实例）
- [Routing DRC 按数量分级处理](./routing-drc-count-strategy.md) —— 资源被吃之后 DRC 怎么分档处理
- [CTS hold 排查经验 §3.4](../cts/cts-task.md) —— 200ps 经验线与两条路线
