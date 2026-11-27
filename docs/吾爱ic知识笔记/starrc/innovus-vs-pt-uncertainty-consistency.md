# 面试：不同工具如何保证 Timing 一致性（Uncertainty）

> 日期：2026-08-11  
> 来源：学习问答 / 面试要点整理  
> 阶段：CTS（Innovus）↔ Signoff（PrimeTime）

---

## 原则

**Innovus 实现阶段要比 PT 签核更严（更悲观）**，这样实现工具里过了，签核 PT 更容易过。

常用手段之一：把 **Innovus / CTS 的 `set_clock_uncertainty` 设得比 PT 更大**（大约多 **10～20 ps**）。

---

## 推荐取值（课件/面试口径）

### Innovus CTS（更严）

```tcl
set_clock_uncertainty -setup 0.12   ;# 常用区间约 0.10 ~ 0.12
set_clock_uncertainty -hold  0.08   ;# 常用区间约 0.06 ~ 0.08
```

### PrimeTime（签核，相对松一点）

```tcl
set_clock_uncertainty -setup 0.09
set_clock_uncertainty -hold  0.05
```

| | **Innovus CTS** | **PT** | 差值（约） |
|--|-----------------|--------|------------|
| setup uncertainty | **0.10～0.12**（例 0.12） | **0.09** | **+10～30 ps** 量级 |
| hold uncertainty | **0.06～0.08**（例 0.08） | **0.05** | **+10～30 ps** 量级 |

口径总结：

> **通过设置 uncertainty：Innovus 的 uncertainty 比 PT 大约 10～20 ps**，让实现比签核更严，两边「一致性」靠 **margin 策略** 对齐，而不是两边数字设成完全一样。

（单位以项目 SDC 为准，上表按 ns：0.01 ns = 10 ps。）

---

## 面试问题与解答

**问：不同工具，怎么保证 timing 的一致性？**

**答：**

实现（Innovus）和签核（PT）延时模型、寄生、OCV/SI 不可能完全同一套数。工程上常用：

1. **Innovus 设更严的 `set_clock_uncertainty`（比 PT 大约 10～20 ps）**  
2. 实现阶段按更紧 margin 收敛 setup/hold  
3. PT 用相对小一点的 uncertainty + 签核 SPEF 做最终验收  

这样：**Innovus 过 → PT 更有余量**；避免「Innovus 刚好过、PT 一堆违例」。

---

## 和「两边 uncertainty 设成一样」的对比

| 做法 | 效果 |
|------|------|
| Innovus = PT（如两边都 0.09/0.05） | 数值一致，但 **Innovus 寄生/模型往往更乐观** → PT 仍可能爆 setup |
| **Innovus 比 PT 大 10～20 ps** | 用额外 uncertainty **预留签核差距**，更符合「实现严、签核收」 |

因此面试强调的是 **策略一致（实现更严）**，不是简单把两个工具的 uncertainty 写成同一个数。

---

## 流程位置

```
Innovus CTS / opt：uncertainty 更大（如 setup 0.12 / hold 0.08）
        ↓
实现侧把 timing 收敛到更紧 margin
        ↓
StarRC → SPEF → PT
        ↓
PT：uncertainty 相对小（如 setup 0.09 / hold 0.05）+ 签核检查
```

相关操作流仍见：[starrc-make-run-bc.md](./starrc-make-run-bc.md)

---

## 一句话（可背）

> **不同工具靠 margin 策略对齐：Innovus uncertainty 比 PT 大约 10～20 ps，实现比签核严，减少 PT 才爆的问题。**

---

## 相关笔记

- [starrc → pt 流程](./starrc-make-run-bc.md)
- [PT 后改 clock uncertainty](../2026_08_04/pt-modify-clock-uncertainty.md)
- [PreCTS 与 PostCTS](../2026_07_14/prects-postcts.md)
