# Macro 的定义是什么

> 日期：2026-07-16  
> 来源：学习问答整理

---

## 问题

Macro 的定义是什么？

---

## 解答

**Macro（宏单元 / 宏块）**：一块已经设计好、以固定物理外形交付的大块 IP，在 PnR 里当作矩形「黑盒」使用。

术语速查中的定义：

> **Macro / Block**：由逻辑与物理组成的封装单元，可复用。含 Memory、第三方 IP、自研子模块。Innovus 中 Macro 与 Block 同义。

---

## 1. 相对标准单元怎么记

| | Standard Cell | Macro |
|--|---------------|-------|
| 规模 | 小、数量多 | 大、数量少 |
| 摆放 | 自动放进 Row | Floorplan 阶段先摆定 |
| 外形 | 等高、可变宽 | 固定矩形，不进 row 网格 |
| 例子 | INV、NAND、DFF、BUF | SRAM、ROM、PLL、ADC/DAC、Hard IP |
| 输入 | Std cell LEF | Macro LEF + 网表实例 |

---

## 2. 实务含义

1. **物理上**：有固定 `SIZE`、pin 位置、内部 obstruction；工具一般不拆成 std cell 重摆。
2. **流程上**：Floorplan 先定 macro 位置 → 周围设 Halo → std cell 填在 macro 之间的空隙。
3. **常见细分**：
   - **Hard Macro**：版图已定，不可拆（SRAM、PLL 等）
   - **Soft Macro**：多为层次化模块，还可继续做子模块 PnR（有时也叫 block）

一句话：**Macro = 预先做好的大块 IP 黑盒；Halo / Blockage 多半就是围着这些黑盒留走线空间。**

---

## 3. 为什么 Floorplan 要单独规划 Macro

Macro 通常：

- **面积大**，占掉大量布线通道
- **引脚在边缘**，信号要从 macro 边界进出
- **时序敏感**（如 SRAM 读端口到逻辑的路径）
- 摆放不当会制造 **布线瓶颈**

摆放原则（实操高频）：

| 原则 | 原因 |
|------|------|
| **Pin 朝向逻辑** | macro 的 pin 面朝需要通信的标准单元区域 |
| **避免通道堵死** | 不要把 macro 摆成「墙」，挡住东西向/南北向走线 |
| **对称 / 成对** | 双 port SRAM 常对称放，均衡线长 |
| **留 Halo（保护区）** | macro 周围留空，禁止放标准单元，专供布线 |
| **模拟与数字分离** | 减少噪声干扰 |
| **考虑电源** | 大 macro 附近要加强供电 |

---

## 延伸阅读

- [16 - Floorplan 入门 · Macro Placement](../../16-floorplan-入门.md)
- [32 - Data Setup · Macro（宏单元）](../../32-data-setup-入门.md)
- [51 - 后端术语速查 · Macro / Block](../../51-backend-glossary-入门.md)
- [本目录 · Placement Blockage 和 Halo](./placement-blockage-and-halo.md)
