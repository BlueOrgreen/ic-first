# Routing：Detour、Congestion 与插 Buffer

> 日期：2026-09-06  
> 来源：学习问答整理  
> 阶段：Placement / Route / PostCTS

---

## 问题

routing detour 和 congestion 和插 buffer 之间的关系和影响是什么？

---

## 一句话

> **Congestion** 让线绕远（**detour**）→ RC/延时变差 → 往往靠**插 buffer** 修 timing/DRV；buffer 又占通道、加 pin/net，反过来加重 congestion，逼出更多 detour——三者是闭环。

---

## 各自是什么

| 概念 | 含义 |
|------|------|
| **Congestion** | 某区域走线需求 > 可用 track（overflow） |
| **Detour** | 线不能直达，被迫绕障碍/绕热点，线长↑、via↑ |
| **插 Buffer** | 把长 net 切开、修 fanout/tran/hold/setup，多 cell、多段短线 |

---

## 关系怎么串起来

```
局部 congestion（通道不够）
        ↓
router 绕路 → detour（线长 / via / 层切换 ↑）
        ↓
net delay、transition、skew 变差
        ↓
opt 插 buffer（修 timing / DRV / hold）
        ↓
多 cell + 多段 net + pin 扎堆
        ↓
更挤 → 更多 detour → 再插 buffer …
```

也可反向：为修长线/fanout **先插 buffer** → 局部更挤 → **detour 变多**。

---

## 互相怎么影响

### 1. Congestion → Detour

资源不够时，global/detail route 只能绕：线长和 via 增加，timing 比理想曼哈顿差一截。路径看起来「绕来绕去」多半是局部热点逼出来的。

### 2. Detour → 更想插 Buffer

绕远后 RC↑、tran↑、setup 紧；长 net / 大 fanout 也常靠 buffer 切开。Detour 本身不是插 buffer 的充分条件，但是常见诱因。

### 3. 插 Buffer → Congestion / Detour

- 一进一出多两段线、多 pin  
- hold buf 常扎在 sink / memory channel 旁——**最窄处最经不起塞**  
- 挤到邻近 net → 别人也 detour → 新的 setup/hold/DRV  

所以：**修时序可能把债转成物理债，routing 是还账处。**

---

## 实操上怎么看

| 现象 | 更可能原因 | 方向 |
|------|------------|------|
| overflow 高 + 路径绕 | 布线资源/密度问题 | 疏密度、加 channel、调 floorplan/place |
| 线直但很长、tran 大 | 真长线 / 少 buffer | 合理插 buffer、NDR、高层 |
| hold 修完 DRC/拥塞爆 | buffer 扎堆 | 控数量与位置、dont_touch、clock ECO 少插 |
| route 后 WNS 变差 | detour 把 RC 做实了 | 修热点，别只堆 buffer |

经验：overflow 大致 **&lt;1%** 多半还能收敛；热点区域 + 大量 hold buf 要优先治物理，而不是继续硬插。

---

## 面试速答

**Q：detour、congestion、插 buffer 什么关系？**  
> Congestion 导致 detour（线绕远、RC 变差）；detour/长线促使插 buffer；buffer 又占通道加重 congestion。三者闭环——既要看时序，也要看 overflow 和 buffer 落点，避免「越修越绕」。

---

## 相关文档

- [hold buf 插多了会影响 routing 吗](../routing/hold-buf-impact-on-routing.md)
- [Routing DRC 按数量分级处理](../routing/routing-drc-count-strategy.md)
- [Placement：congestion / density](../placement/placement-task.md)
- [Congestion：何时看](../../面试汇总/10-congestion-when-to-check.md)
