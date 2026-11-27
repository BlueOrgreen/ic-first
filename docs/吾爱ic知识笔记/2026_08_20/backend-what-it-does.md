# 芯片后端做什么事情

> 日期：2026-08-20  
> 来源：学习笔记整理（持续补充中）

---

## 总述

**基于综合后的 netlist 文件，实现从逻辑连接到物理连接。**

其做的事情分为以下几个阶段：

---

## 1. Import Design

通过 **netlist 文件和 SDC 文件**导入设计：

```tcl
init_design ...      # 完成设计初始化
checkDesign -netlist # 检查导入是否存在问题
```

`checkDesign -netlist` 检查的典型问题：

- **多驱动（multi-driver）**：一个 net 被多个 driver 驱动
- **悬空端口**：port 没有连接

详解：[checkDesign -netlist 检查什么：多驱动与悬空端口](./checkdesign-netlist-checks.md)

> **import design 阶段** = 设计导入、网表检查、设计规模查看，详见 [import_design](../import_design/index.md)

相关：[init_design 输入与输出](../floorplan/init-design-输入输出.md)

---

## 2. Floorplan

1. **定义芯片/模块的尺寸大小**：（std cell Area / 0.65）+（macro Area / 0.82）
2. **把设计的 memory 摆放到 core 区域中**
3. **把设计的 IP port 摆放到顶层要求的位置**
4. **添加 endcap 和 tapcell**
5. **添加 power switch cell**（可选）

> 尺寸公式含义：std cell 面积按 **65% utilization** 反推（要给绕线、buffer 插入、拥塞留空间，利用率低）；macro 面积按 **82% utilization** 反推（macro 是实心块，占多少算多少，只需在周围留少量通道，利用率高）。

相关：[Floorplan 要做哪些事情](../floorplan/floorplan-tasks.md)（含 Halo/Blockage 的完整清单）

---

## 3. Powerplan

1. **打上高层 M8 和 M9 的 power stripe**
2. **sroute 铺 power rail**
3. **设置 via rule 对 power rail 和 power stripe 打孔，形成 power mesh**

```
M9 / M8 stripe（高层金属，横向 + 纵向）
        ↕  via（via rule 打孔）
M1 follow-pin rail（sroute 铺，贴着 std cell row）
```

### 建完之后检查 violation

**1. 检查 powerplan 是否存在 pg floating**（VDD、VSS 各查一遍）：

```tcl
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VDD
verifyConnectivity -noAntenna -noSoftPGConnect -noUnroutedNet -error 1000000 -net VSS
```

**2. 检查 powerplan 是否存在 short 和 open**：

```tcl
verify_PG_short -no_routing_blkg
```

**3. 检查 floorplan 和 powerplan 的 DRC**：

```tcl
verify_drc -limit 10000
```

相关：[Powerplan 要做哪些事情](../floorplan/powerplan-tasks.md)、[M1/M8/M9 电源层次](../powerplan/follow-pin-m1-m8-m9.md)、[PG net floating](../powerplan/net-floating.md)、[Powerplan 后 verify / DRC](../powerplan/powerplan-drc-purpose.md)

---

## 4. 待补充

（placement / CTS / route / chip finish … 后续补充）

---

## 相关笔记

- 04 - 后端流程与签核
- [35 - 数字 IC 设计全流程](../../35-digital-ic-design-flow-入门.md)
- [Floorplan 要做哪些事情](../floorplan/floorplan-tasks.md)
- [import_design 阶段做什么](../import_design/index.md)
