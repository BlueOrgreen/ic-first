# 为什么有 DRC 加不上 Power Via

> 日期：2026-08-08  
> 来源：学习问答整理  
> 阶段：Powerplan

---

## 问题

为什么有 DRC 加不上 power via？

---

## 解答

**常见情况不是「有 DRC 所以工具故意不加 via」，而是：按现有几何/规则打下去会违例，工具找不到合法位置，于是 power via 加不上（或加很少）。**

---

## 1. DRC 是什么（顺带）

**DRC** = Design Rule Check（设计规则检查）：查线宽、间距、via 包边等**工艺几何规则**是否满足。

---

## 2. Power Via 在做什么

Power via 要把 **高层 Stripe/Ring** 连到 **低层 Rail/Pin**。  
Innovus 插 via 时会查 spacing、enclosure、重叠、blockage 等；任一不满足 → **拒插 / 跳过**，界面或 log 里常和 DRC 一起出现。

---

## 3. 常见原因

| 原因 | 说明 |
|------|------|
| **1. 金属本身已 DRC** | Stripe/Ring 线宽、间距、短接已违例，交叉点不合法，via 无处可打 |
| **2. Via enclosure / spacing** | 交叉处金属太窄、via 太大，包不住或 via 间距不够 |
| **3. Blockage / OBS** | Macro OBS、routing blockage、halo 挡住了该打 via 的格子 |
| **4. 层方向/叠对不齐** | 上下层没真正重叠（错网、错层、跟错 pin） |
| **5. 已有 via/金属冲突** | 原位置已有别的 via/shape，再打会 short 或 spacing 爆 |
| **6. 规则过严 / 模式不对** | Via Generation 选项、allow stacking、on-grid 等导致合法候选为 0 |
| **7. 先有 DRC 后想补 via** | 根因在 **PDN 几何**；只猛点 add via 往往仍加不上，要先改 stripe/宽度/间距 |

---

## 4. 典型因果

```
Stripe/Ring 几何不合法 或 交叉区被挡
        ↓
工具算：这里打 via → 必出 DRC
        ↓
拒绝插入 → 「加不上 power via」
        ↓
层间不通 → 又报 open / 供电问题
```

所以：**DRC 和加不上 via 经常是同一类问题的两面**，不是两个无关故障。

---

## 5. 建议怎么查

1. 看失败点坐标：是 **spacing**、**enclosure**、还是 **short**
2. 打开 blockage/OBS，看交叉点是否被挡
3. 查 stripe 宽度、间距是否满足 via 规则
4. 确认上下层是同一 power net（VDD 对 VDD）且有重叠
5. 必要时：**加宽 stripe / 挪位置 / 删冲突金属 / 清 blockage**，再 `addVia` / SRoute Via Generation

---

## 6. 一句话总结

> **加不上 power via，多半是打下去会 DRC（或被 blockage 挡住），工具找不到合法落点。**  
> 先修 PDN 几何与障碍，再打 via；不要指望在已违例的交叉点上硬插。

---

## 相关文档

- [Course：FPR/work](./course.md)
- [Powerplan 任务](../floorplan/powerplan-tasks.md)
- [Follow Pin 与 M8/M9](../powerplan/follow-pin-m1-m8-m9.md)
- [Powerplan 查 DRC](../powerplan/powerplan-drc-purpose.md)
- [verify_drc](../../命令集合/verify-drc.md)
